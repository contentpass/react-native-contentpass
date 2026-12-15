---
'@contentpass/react-native-contentpass': minor
'@contentpass/react-native-contentpass-ui': minor
'@contentpass/react-native-contentpass-cmp-onetrust': minor
---

Fix a reject in the second layer sending no event. `CmpAdapter.showSecondLayer()` can now resolve with how the user left it. The OneTrust adapter maps its closing events, and the consent gate sends `wall`/`reject-all`. Adapters without a result keep working.
