# iOS Build & Sideloading Guide (`IOS_BUILD_GUIDE.md`)

1. Install Capacitor packages when preparing native builds: `npm install @capacitor/core @capacitor/cli @capacitor/ios`.
2. Build web assets: `npm run build`.
3. Sync to iOS: `npx cap sync ios`.
4. GitHub Actions (`.github/workflows/ci-and-ios.yml`) runs `web-ci` on Ubuntu and `ios-unsigned-build` on `macos-15`.
5. **Signing**: An unsigned `.xcarchive` / `.ipa` cannot be installed directly on an iPhone. Sideloading requires an Apple Developer account (or AltStore/Sideloadly re-signing every 7 days for free Apple IDs) and App Group entitlement `group.app.dearlife.unified`.
