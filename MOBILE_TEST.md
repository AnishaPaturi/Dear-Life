# Mobile verification
Run npm ci, npm run typecheck, npm run build, then npm run dev -- --hostname 0.0.0.0. On the same Wi-Fi, open http://<PC IPv4 address>:3000 on your phone. Check 320, 375, 390, 430, 768 and desktop widths. Verify cover overview/enlargement and aspiration navigation, contents page turning, note entry and persistence, individual cherries, habit matrix horizontal scrolling, book editing and colors, lamp, keyboard and rotation. Mobile quick navigation duplicates artwork links for accessibility; desktop artwork unchanged. Native device testing has not been performed.

## Illustrated contents page turns
- At phone width, open contents: only the first illustrated leaf is visible, no duplicate chapter index or turn buttons.
- Tap blank right half to turn forward, blank left half on second leaf to return; chapter links take priority.
- Swipe left/right, including over chapter rows; a swipe must not open a chapter.
- Browser back remains available; desktop spread remains unchanged.
- Enable reduced motion and confirm no page-turn animation or hydration warning.
