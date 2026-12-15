---
'@contentpass/react-native-contentpass': minor
---

Fix `countImpression()` counting the first screen twice. The first call now counts only the paid impression, because the SDK start already counted that screen. Every later call starts a new impression and sends `sdk`/`reload` instead of `tcf-sampled`/`load`.
