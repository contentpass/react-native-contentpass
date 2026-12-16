// How the user left the second layer of the CMP.
export type SecondLayerResult =
  | 'accept-all'
  | 'reject-all'
  | 'confirm-choices'
  | 'dismissed';

export type CmpAdapter = {
  acceptAll: () => Promise<void>;
  denyAll: () => Promise<void>;
  getCustomPurposes?: (
    supportedLanguages: string[]
  ) => Promise<Map<string, string>>;
  getNumberOfVendors: () => Promise<number>;
  getRequiredPurposes: () => Promise<string[]>;
  hasFullConsent: () => Promise<boolean>;
  onConsentStatusChange: (
    callback: (fullConsent: boolean) => void
  ) => void | (() => void);
  onAdapterEvent?: (
    eventName: string,
    callback: (data?: any) => void
  ) => () => void;
  onEvent?: (callback: (eventName: string, data?: any) => void) => () => void;
  // Resolves when the second layer closes. An adapter that cannot tell how the
  // user left it resolves without a result.
  showSecondLayer: (
    view: 'vendor' | 'purpose'
  ) => Promise<SecondLayerResult | void>;
  waitForInit: () => Promise<void>;
};
