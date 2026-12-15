import uuid from 'react-native-uuid';
import OidcAuthStateStorage, {
  type OidcAuthState,
} from './OidcAuthStateStorage';
import {
  type ContentpassState,
  ContentpassStateType,
} from './types/ContentpassState';
import {
  authorize,
  type AuthorizeResult,
  refresh,
} from 'react-native-app-auth';
import {
  isNonRetryableRefreshError,
  REFRESH_TOKEN_RETRIES,
  SCOPES,
} from './consts/oidcConsts';
import { RefreshTokenStrategy } from './types/RefreshTokenStrategy';
import fetchContentpassToken from './contentpassTokenUtils/fetchContentpassToken';
import validateSubscription from './contentpassTokenUtils/validateSubscription';
import type { ContentpassConfig } from './types/ContentpassConfig';
import {
  initSentry,
  reportError,
  type ReportErrorOptions,
} from './sentryIntegration';
import sendStats from './countImpressionUtils/sendStats';
import sendPageViewEvent from './countImpressionUtils/sendPageViewEvent';
import {
  formatSdkVersion,
  getViewportSize,
  getVisibilityState,
} from './countImpressionUtils/appEventFields';
import logger, { enableLogger } from './logger';

const DEFAULT_SAMPLING_RATE = 0.05;

export type ContentpassObserver = (state: ContentpassState) => void;

export type EventOptions = {
  // Set by the Contentpass UI package, so its events carry its version too
  uiVersion?: string;
};

interface ContentpassInterface {
  authenticate: (route?: 'login' | 'signup') => Promise<void>;
  countImpression: () => Promise<void>;
  destroy: () => void;
  event: (
    eventCategory: string,
    eventAction: string,
    eventLabel?: string,
    samplingRate?: number,
    options?: EventOptions
  ) => Promise<void>;
  logout: () => Promise<void>;
  registerObserver: (observer: ContentpassObserver) => void;
  recoverFromError: () => Promise<void>;
  reportError: (error: Error, options?: ReportErrorOptions) => void;
  unregisterObserver: (observer: ContentpassObserver) => void;
}

export default class Contentpass implements ContentpassInterface {
  private authStateStorage: OidcAuthStateStorage;
  private readonly config: ContentpassConfig;
  private readonly samplingRate: number;
  private _instanceId: string;
  private impressionCount = 0;

  get instanceId(): string {
    return this._instanceId;
  }

  private contentpassState: ContentpassState = {
    state: ContentpassStateType.INITIALISING,
  };
  private contentpassStateObservers: ContentpassObserver[] = [];
  private oidcAuthState: OidcAuthState | null = null;
  private refreshTimer: NodeJS.Timeout | null = null;

  constructor(config: ContentpassConfig) {
    if (config.logLevel) {
      enableLogger(config.logLevel);
    }

    this.config = config;
    this._instanceId = uuid.v4();
    logger.debug('Contentpass initialised with config', config);
    if (
      config.samplingRate &&
      (config.samplingRate < 0 || config.samplingRate > 1)
    ) {
      logger.error('Sampling rate must be between 0 and 1');
      throw new Error('Sampling rate must be between 0 and 1');
    }
    this.samplingRate = config.samplingRate || DEFAULT_SAMPLING_RATE;
    this.authStateStorage = new OidcAuthStateStorage(config.propertyId);
    initSentry({ propertyId: config.propertyId });
    this.event('sdk', 'load');
    this.initialiseAuthState().catch((err: any) => {
      reportError(err, { msg: 'Failed to initialise auth state' });
      this.changeContentpassState({
        state: ContentpassStateType.ERROR,
        error: err,
      });
    });
  }

  public destroy = () => {
    logger.info('Destroying Contentpass instance');
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  };

  public authenticate = async (route?: 'login' | 'signup'): Promise<void> => {
    logger.info('Starting authentication flow');
    let result: AuthorizeResult;

    try {
      result = await authorize({
        clientId: this.config.propertyId,
        redirectUrl: this.config.redirectUrl,
        issuer: this.config.issuer,
        scopes: SCOPES,
        additionalParameters: {
          cp_route: route || 'login',
          prompt: 'consent',
          cp_property: this.config.propertyId,
          cp_plan: this.config.planId,
        },
      });
    } catch (err: any) {
      reportError(err, { msg: 'Failed to authorize' });
      this.changeContentpassState({
        state: ContentpassStateType.ERROR,
        error: err,
      });

      throw err;
    }
    logger.info('Authentication flow finished, checking subscription...');

    await this.onNewAuthState(result);
  };

  public event = async (
    eventCategory: string,
    eventAction: string,
    eventLabel?: string,
    samplingRate?: number,
    options?: EventOptions
  ) => {
    const generatedSample = Math.random();
    const activeSamplingRate = samplingRate ?? this.samplingRate;
    if (generatedSample >= activeSamplingRate) {
      return;
    }

    logger.info('Sending event', {
      eventCategory,
      eventAction,
      eventLabel,
      samplingRate: activeSamplingRate,
    });

    const publicId = this.config.propertyId.slice(0, 8);

    const payload = {
      ea: eventAction,
      ec: eventCategory,
      el: eventLabel,
      cpabid: this._instanceId,
      cppid: publicId,
      cpsr: activeSamplingRate,
      cpv: formatSdkVersion(options?.uiVersion),
      vp: getViewportSize(),
      cpdvs: getVisibilityState(),
    };

    try {
      await sendStats(this.config.apiUrl, payload);
    } catch (err: any) {
      reportError(err, { msg: 'Failed to send event' });
    }
  };

  // Lets the Contentpass UI packages report their own failures to the SDK's
  // Sentry project, which they have no client for.
  public reportError = (error: Error, options?: ReportErrorOptions) => {
    reportError(error, options);
  };

  public registerObserver(observer: ContentpassObserver) {
    logger.info('Registering observer');
    if (this.contentpassStateObservers.includes(observer)) {
      return;
    }

    observer(this.contentpassState);
    this.contentpassStateObservers.push(observer);
  }

  public unregisterObserver(observer: ContentpassObserver) {
    logger.info('Unregistering observer');
    this.contentpassStateObservers = this.contentpassStateObservers.filter(
      (o) => o !== observer
    );
  }

  public logout = async () => {
    logger.info('Logging out and clearing auth state');
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
    this.oidcAuthState = null;
    await this.authStateStorage.clearOidcAuthState();
    this.changeContentpassState({
      state: ContentpassStateType.UNAUTHENTICATED,
      hasValidSubscription: false,
    });
  };

  public recoverFromError = async () => {
    logger.info('Recovering from error');
    this.changeContentpassState({
      state: ContentpassStateType.INITIALISING,
    });

    await this.initialiseAuthState();
  };

  // Works like `cp('impression')` of the web SDK in SPA mode: the `sdk`/`load`
  // of the SDK start already counts the first content view, so the first call
  // counts only the paid impression. Every later call is a further content
  // view, with a new instance and an `sdk`/`reload` event.
  public countImpression = async () => {
    this.impressionCount += 1;
    const isFurtherContentView = this.impressionCount > 1;

    if (isFurtherContentView) {
      this._instanceId = uuid.v4();
    }

    await Promise.all([
      this.countPaidImpressionWhenUserHasValidSub(),
      isFurtherContentView ? this.event('sdk', 'reload') : undefined,
    ]);
  };

  private countPaidImpressionWhenUserHasValidSub = async () => {
    if (!this.hasValidSubscriptionAndAccessToken()) {
      return;
    }

    logger.info('Counting paid impression');

    try {
      await sendPageViewEvent(this.config.apiUrl, {
        propertyId: this.config.propertyId,
        impressionId: this._instanceId,
        accessToken: this.oidcAuthState!.accessToken,
      });
    } catch (err: any) {
      reportError(err, { msg: 'Failed to count paid impression' });
    }
  };

  private initialiseAuthState = async () => {
    const authState = await this.authStateStorage.getOidcAuthState();
    if (authState) {
      logger.debug('Found auth state in storage, initialising with it');
      await this.onNewAuthState(authState);
      return;
    }

    logger.debug(
      'No auth state found in storage, initialising unauthenticated'
    );
    this.changeContentpassState({
      state: ContentpassStateType.UNAUTHENTICATED,
      hasValidSubscription: false,
    });
  };

  private onNewAuthState = async (authState: OidcAuthState) => {
    logger.debug('New auth state received');
    this.oidcAuthState = authState;
    await this.authStateStorage.storeOidcAuthState(authState);

    const strategy = this.setupRefreshTimer();
    // if instant refresh, no need to check subscription as it will happen in the refresh
    if (strategy === RefreshTokenStrategy.INSTANTLY) {
      logger.debug('Instant refresh, skipping subscription check');
      return;
    }

    try {
      logger.info('Checking subscription');
      const contentpassToken = await fetchContentpassToken({
        issuer: this.config.issuer,
        propertyId: this.config.propertyId,
        idToken: this.oidcAuthState.idToken,
      });
      const hasValidSubscription = validateSubscription(contentpassToken);
      logger.info({ hasValidSubscription }, 'Subscription check successful');
      this.changeContentpassState({
        state: ContentpassStateType.AUTHENTICATED,
        hasValidSubscription,
      });
    } catch (err: any) {
      reportError(err, {
        msg: 'Failed to fetch contentpass token and validate subscription',
      });
      this.changeContentpassState({
        state: ContentpassStateType.ERROR,
        error: err,
      });
    }
  };

  private setupRefreshTimer = (): RefreshTokenStrategy => {
    const accessTokenExpirationDate =
      this.oidcAuthState?.accessTokenExpirationDate;

    if (!accessTokenExpirationDate) {
      logger.warn('No access token expiration date provided');
      return RefreshTokenStrategy.NO_REFRESH;
    }

    const now = new Date();
    const expirationDate = new Date(accessTokenExpirationDate);
    const timeDiff = expirationDate.getTime() - now.getTime();
    if (timeDiff <= 0) {
      logger.debug('Access token expired, refreshing instantly');
      this.refreshToken(0);
      return RefreshTokenStrategy.INSTANTLY;
    }

    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
    }

    logger.debug({ timeDiff }, 'Setting up refresh timer');
    this.refreshTimer = setTimeout(async () => {
      await this.refreshToken(0);
    }, timeDiff);

    return RefreshTokenStrategy.TIMER_SET;
  };

  private refreshToken = async (counter: number) => {
    if (!this.oidcAuthState?.refreshToken) {
      reportError(new Error('No Refresh Token in oidcAuthState provided'));
      // Without a refresh token we can never recover on our own; stop
      // pretending to be authenticated with a token that will just expire.
      await this.logout();
      return;
    }

    try {
      logger.info('Refreshing token');
      const refreshResult = await refresh(
        {
          clientId: this.config.propertyId,
          redirectUrl: this.config.redirectUrl,
          issuer: this.config.issuer,
          scopes: SCOPES,
        },
        {
          refreshToken: this.oidcAuthState.refreshToken,
        }
      );
      await this.onNewAuthState(refreshResult);
      logger.info('Token refreshed successfully');
    } catch (err: any) {
      await this.onRefreshTokenError(counter, err);
    }
  };

  private onRefreshTokenError = async (counter: number, err: Error) => {
    if (isNonRetryableRefreshError(err)) {
      logger.warn({ err }, 'Refresh token rejected, logging out');
      reportError(err, {
        msg: 'Failed to refresh token with a non-retryable error',
      });
      await this.logout();
      return;
    }

    if (counter < REFRESH_TOKEN_RETRIES) {
      logger.warn({ err, counter }, 'Failed to refresh token, retrying');
      const delay = counter * 1000 * 10;
      await new Promise((resolve) => setTimeout(resolve, delay));
      await this.refreshToken(counter + 1);
      return;
    }

    reportError(err, {
      msg: `Failed to refresh token after ${counter} retries`,
    });

    await this.logout();
  };

  private changeContentpassState = (state: ContentpassState) => {
    this.contentpassState = state;
    this.contentpassStateObservers.forEach((observer) => observer(state));
  };

  private hasValidSubscriptionAndAccessToken = () => {
    return (
      this.contentpassState.state === ContentpassStateType.AUTHENTICATED &&
      this.contentpassState.hasValidSubscription &&
      this.oidcAuthState?.accessToken
    );
  };
}
