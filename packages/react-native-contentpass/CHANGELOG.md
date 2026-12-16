# @contentpass/react-native-contentpass

## 0.11.0

### Minor Changes

- [#83](https://github.com/contentpass/react-native-contentpass/pull/83) [`cb4d973`](https://github.com/contentpass/react-native-contentpass/commit/cb4d97339783386d507167acdeb2d9bbb110a423) Thanks [@0x7f](https://github.com/0x7f)! - Fix `countImpression()` counting the first screen twice. The first call now counts only the paid impression, because the SDK start already counted that screen. Every later call starts a new impression and sends `sdk`/`reload` instead of `tcf-sampled`/`load`.

- [#83](https://github.com/contentpass/react-native-contentpass/pull/83) [`c8ad499`](https://github.com/contentpass/react-native-contentpass/commit/c8ad499623b0a717449d96ac7733a34e0751cdc2) Thanks [@0x7f](https://github.com/0x7f)! - Fix a reject in the second layer sending no event. `CmpAdapter.showSecondLayer()` can now resolve with how the user left it. The OneTrust adapter maps its closing events, and the consent gate sends `wall`/`reject-all`. Adapters without a result keep working.

## 0.10.0

### Minor Changes

- [#82](https://github.com/contentpass/react-native-contentpass/pull/82) [`25b99d9`](https://github.com/contentpass/react-native-contentpass/commit/25b99d9bf0ace8db82f3cbdf2b884ce46fa4b3f7) Thanks [@0x7f](https://github.com/0x7f)! - Add `reportError(error, { msg, tags })` to the SDK instance. It reports to the SDK's own error tracking, and `@contentpass/react-native-contentpass-ui` uses it to report why the consent gate failed open.

## 0.9.1

### Patch Changes

- [#77](https://github.com/contentpass/react-native-contentpass/pull/77) [`82ed4ca`](https://github.com/contentpass/react-native-contentpass/commit/82ed4ca5694d64873950083a0a31dff569e91eb0) Thanks [@0x7f](https://github.com/0x7f)! - Stop disabling the host app's native Sentry SDK. Initialising the Contentpass Sentry client flipped the `enableNative` flag on the bridge object shared by every Sentry client in the app, so the host app's own Sentry integration silently dropped all JavaScript errors from then on.

## 0.9.0

### Minor Changes

- Fire `wall`/`show` when the consent layer becomes visible and `wall`/`accept`/`cmp` when the CMP second layer resolves with full consent, and an `sdk`/`load` event when the Contentpass SDK is constructed, matching the events the web SDK already sends.

## 0.8.2

### Patch Changes

- Harden the Contentpass SDK's lifecycle and network handling: clear the refresh timer on logout/destroy, log out when no refresh token survives a refresh, catch initialisation failures instead of leaving an unhandled rejection, and add a timeout to the SDK's fetch calls so a hung request can no longer hang forever.

## 0.8.1

### Patch Changes

- Fix retrying invalid refresh grants

## 0.8.0

### Minor Changes

- Convert Sentry into a peer dependency

## 0.7.2

### Patch Changes

- Harden OneTrust consent status

## 0.7.1

### Patch Changes

- Improve OneTrust integration and handling of first layer links

## 0.7.0

### Minor Changes

- Bump versions

## 0.6.0

### Minor Changes

- Improve external links in first-layer

## 0.5.0

### Minor Changes

- [#52](https://github.com/contentpass/react-native-contentpass/pull/52) [`347e72d`](https://github.com/contentpass/react-native-contentpass/commit/347e72d5bd7cc19e796cb0992f4a1873a6ef11c4) Thanks [@0x7f](https://github.com/0x7f)! - Improve OneTrust integration

## 0.4.1

### Patch Changes

- [#50](https://github.com/contentpass/react-native-contentpass/pull/50) [`ff6233b`](https://github.com/contentpass/react-native-contentpass/commit/ff6233b5cddfba28db12763738c75489c44233e3) Thanks [@0x7f](https://github.com/0x7f)! - Clean up debug logs, fix consent layer theme and SDK version string. Add README documentation for all packages.

## 0.4.0

### Minor Changes

- [#48](https://github.com/contentpass/react-native-contentpass/pull/48) [`9f3eddf`](https://github.com/contentpass/react-native-contentpass/commit/9f3eddfc572bd3db85039aace37d13b304a0963e) Thanks [@0x7f](https://github.com/0x7f)! - Introduce CMP adapter layer and UI components architecture
