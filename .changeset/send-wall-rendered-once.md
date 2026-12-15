---
'@contentpass/react-native-contentpass-ui': patch
---

Fix `wall`/`rendered` being sent twice per layer. The first layer already sends it, so the UI no longer sends a second one on `FIRST_LAYER_READY`.
