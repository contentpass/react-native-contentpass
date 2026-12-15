---
'@contentpass/react-native-contentpass-ui': patch
---

Fix the UI package failing to bundle from npm. It imported `../../package.json`, which the published package does not contain.
