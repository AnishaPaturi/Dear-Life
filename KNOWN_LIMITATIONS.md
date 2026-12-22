# Known Limitations (`KNOWN_LIMITATIONS.md`)

- **macOS / Xcode**: Windows development environment cannot compile Swift/WidgetKit locally; use `.github/workflows/ci-and-ios.yml` on `macos-15`.
- **Apple Health / HealthKit**: Unavailable in ordinary web browsers; requires Capacitor iOS native build with HealthKit entitlement.
- **Gemini AI**: Requires `GEMINI_API_KEY` configured in Supabase Edge Function secrets; falls back to deterministic local catalogue parsing when offline or unconfigured.
- **Booklynn**: Independent Flutter/Railway/Neon app; Dear, Life receives metadata via `BOOKLYNN_INTEGRATION.md` contract.
