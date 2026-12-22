# Native Widgets (`NATIVE_WIDGETS.md`)

- **Bridge**: `src/platform/widgets/widgetBridge.ts` (`DearLifeWidgetSnapshot` v1, App Group `group.app.dearlife.unified`).
- **SwiftUI Extension**: `ios/App/DearLifeWidgets/DearLifeWidgets.swift` (`systemSmall`, `systemMedium`).
- **Deep Links**: `dearlife://nutrition`, `dearlife://wellness?tab=hydration`, `dearlife://nutrition?tab=fasting`, `dearlife://habits`, `dearlife://finance`, `dearlife://chapters`.
- **Privacy**: Auth secrets, database credentials, and private journal entries are never written to widget snapshots.
- **Limitations**: iOS WidgetKit controls timeline refresh budgets (15-minute intervals); Booklynn-derived widgets reflect the latest snapshot synced to the native app.
