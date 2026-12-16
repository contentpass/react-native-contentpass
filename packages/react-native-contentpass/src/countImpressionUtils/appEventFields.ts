import { AppState, Dimensions } from 'react-native';
import { VERSION } from '../version';

// The analytics service keeps the first 25 characters of `cpv`, so the
// version stays short: `rn0.10.0`, or `rn0.10.0-ui0.11.0` for an event of the
// UI package.
export function formatSdkVersion(uiVersion?: string): string {
  return uiVersion ? `rn${VERSION}-ui${uiVersion}` : `rn${VERSION}`;
}

// The window size in density-independent pixels, which match the CSS pixels
// of the viewport size that the web SDK sends.
export function getViewportSize(): string | undefined {
  const { width, height } = Dimensions.get('window');
  if (!width || !height) {
    return undefined;
  }

  return `${Math.round(width)}x${Math.round(height)}`;
}

// The app counterpart of the document visibility that the web SDK sends.
export function getVisibilityState(): boolean | undefined {
  switch (AppState.currentState) {
    case 'active':
      return true;
    case 'background':
      return false;
    default:
      return undefined;
  }
}
