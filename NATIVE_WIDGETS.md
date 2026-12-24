# Native widgets — current implementation status

- TypeScript bridge: `src/platform/widgets/widgetBridge.ts`, snapshot v1, App Group `group.app.dearlife.unified`.
- Swift reference sources: `native-widget-reference/App/` and `native-widget-reference/DearLifeWidgets/`. Reference files alone do not establish an embedded WidgetKit extension or registered Capacitor plugin.
- Fitness deep link: `dearlife://fitness`; device routing requires verification.
- Fitness publishing is opt-in and account-scoped; snapshot contains aggregate movement metrics, not credentials or journal content. Sign-out/disable requests clearing; actual native clearing is unverified.
- Web localStorage is not shared with WidgetKit or Scriptable. No Dear Life Scriptable endpoint or script is present in the reviewed repository tree.
- The current IPA workflow builds an unsigned App scheme; it does not explicitly verify an embedded widget extension, signed App Group entitlements or installed widget behavior. Do not claim native widgets work from IPA build success alone.
- WidgetKit refresh is system-controlled; no guaranteed 15-minute refresh.
- Fitness reminders are browser notification requests while the app is running; no verified native scheduled notification or closed-app push delivery.

## Xcode integration audit
The checked-in project.pbxproj has one PBXNativeTarget (App), no WidgetKit extension target, no extension embedding phase and no CODE_SIGN_ENTITLEMENTS setting. AppDelegate is the standard Capacitor delegate. Reference bridge implements CAPBridgedPlugin but is not included in the target. Required next steps: add bridge source and explicit registration, add WidgetKit target and embed dependency, configure matching App Group entitlements, compile on macOS, inspect IPA PlugIns and verify signed installation with matching provisioning. Keep the existing unsigned IPA workflow usable. Do not assume sideload signing preserves App Groups. Scriptable is a separate architecture and not a substitute for verifying native integration.
