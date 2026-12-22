# Architecture (`ARCHITECTURE.md`)

Dear, Life is a unified personal life-management PWA and Capacitor-ready native application built with **React 19, TypeScript, Vite, Tailwind CSS, Supabase, and IndexedDB**.

## Core Layers
- **Design System (`src/design-system/tokens.ts`)**: Warm ivory (`#FDFBF9`), parchment (`#F8F2EE`), and deep burgundy/crimson (`#9E1B24`) tokens.
- **Domain Event Bus (`src/events/domainEvents.ts`)**: Typed internal event bus (`food.logged`, `hydration.logged`, `fasting.completed`, `habit.completed`, `reading.session.completed`, etc.) with recursion depth guards.
- **Platform Capability Layer (`src/platform/capabilities.ts`)**: Runtime detection (`web`, `pwa`, `capacitor-ios`, `capacitor-android`) and safe fallbacks for camera, microphone, speech recognition, notifications, and native widgets.
- **Nutrition & Kitty Bites (`src/modules/nutrition/`)**: Food catalogue with regional aliases, exact nutrition scaling (`null` preserved for unknown micronutrients), timestamp-based fasting timer, and server-side Gemini AI proxy (`supabase/functions/gemini-nutrition`).
- **Booklynn Integration (`src/lib/integrations/`)**: Preserved HMAC-signed webhook ingestion and polling/realtime client; Booklynn remains an independent Flutter app.
- **Native Widgets (`src/platform/widgets/widgetBridge.ts`, `ios/App/DearLifeWidgets/DearLifeWidgets.swift`)**: Versioned snapshot bridge over iOS App Group (`group.app.dearlife.unified`).
