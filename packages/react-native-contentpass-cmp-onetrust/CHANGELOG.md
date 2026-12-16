# @contentpass/react-native-contentpass-cmp-onetrust

## 0.5.0

### Minor Changes

- [#83](https://github.com/contentpass/react-native-contentpass/pull/83) [`c8ad499`](https://github.com/contentpass/react-native-contentpass/commit/c8ad499623b0a717449d96ac7733a34e0751cdc2) Thanks [@0x7f](https://github.com/0x7f)! - Fix a reject in the second layer sending no event. `CmpAdapter.showSecondLayer()` can now resolve with how the user left it. The OneTrust adapter maps its closing events, and the consent gate sends `wall`/`reject-all`. Adapters without a result keep working.

## 0.4.4

### Patch Changes

- Read local OneTrust consent

## 0.4.3

### Patch Changes

- Fetch Android preference-center data before creating the adapter.

## 0.4.2

### Patch Changes

- Handle OneTrust's short banner-state delay after accepting all consent from either the Contentpass layer or the OneTrust preference center.

## 0.4.1

### Patch Changes

- Handle the short delay before OneTrust clears its banner state after accepting all consent, preventing the Contentpass layer from remaining open on cold start.

## 0.4.0

### Minor Changes

- Harden OneTrust consent status

## 0.3.2

### Patch Changes

- Handle reconsent in OneTrust adapter

## 0.3.1

### Patch Changes

- Improve OneTrust integration and handling of first layer links

## 0.3.0

### Minor Changes

- Bump versions

## 0.2.1

### Patch Changes

- Pin OneTrust SDK version

## 0.2.0

### Minor Changes

- [#52](https://github.com/contentpass/react-native-contentpass/pull/52) [`347e72d`](https://github.com/contentpass/react-native-contentpass/commit/347e72d5bd7cc19e796cb0992f4a1873a6ef11c4) Thanks [@0x7f](https://github.com/0x7f)! - Improve OneTrust integration

## 0.1.1

### Patch Changes

- [#50](https://github.com/contentpass/react-native-contentpass/pull/50) [`ff6233b`](https://github.com/contentpass/react-native-contentpass/commit/ff6233b5cddfba28db12763738c75489c44233e3) Thanks [@0x7f](https://github.com/0x7f)! - Clean up debug logs, fix consent layer theme and SDK version string. Add README documentation for all packages.

## 0.1.0

### Minor Changes

- [#48](https://github.com/contentpass/react-native-contentpass/pull/48) [`9f3eddf`](https://github.com/contentpass/react-native-contentpass/commit/9f3eddfc572bd3db85039aace37d13b304a0963e) Thanks [@0x7f](https://github.com/0x7f)! - Initial release of the OneTrust CMP adapter for Contentpass React Native SDK
