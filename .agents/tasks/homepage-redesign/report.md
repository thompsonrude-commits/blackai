# Homepage Redesign — Summary Report

**Task:** Neomorphic homepage redesign, sidebar auto-hide + language shortcuts + plugins, FloatingCalculator, CurrencyConverter, GeneralAssistant chat-active events, App.tsx /bible route and overlay wiring, Oboxa Technologies footer.

**Commit:** `77116d9` — feat: neomorphic homepage + auto-hide sidebar + language shortcuts + calculator + currency converter + Bible reader route + Oboxa footer

---

## 1. What Was Built

### FloatingCalculator (`src/components/FloatingCalculator.tsx`) — new
A draggable floating overlay calculator rendered on top of all content. Triggered by sidebar and homepage plugin buttons via the `blackai:open-plugin { plugin: 'calculator' }` custom event. Uses a neomorphic `#1e1e2e` background with neon green `#00ff88` accents. The `=` button evaluates the expression using a sandboxed `Function` call.

### CurrencyConverter (`src/components/CurrencyConverter.tsx`) — new
A draggable floating overlay currency converter. Triggered by `blackai:open-plugin { plugin: 'currency' }`. Fetches exchange-rate data from the jsDelivr CDN (no new npm dependency). Same neomorphic styling as the calculator.

### HomePage neomorphic redesign (`src/components/HomePage.tsx`) — modified
- Background changed to `#1e1e2e`.
- Feature and plugin cards styled with `#252538` background and `boxShadow: '8px 8px 16px #0d0d1a, -8px -8px 16px #2d2d4a'` for a neomorphic effect.
- Four plugin cards added: Calculator (opens overlay), Currency Converter (opens overlay), Bible Reader (navigates `/bible`), Map / Directions (navigates `/chat`).
- Footer updated to `© 2026 Oboxa Technologies Limited`.
- `onPluginOpen` prop added to `HomePageProps` interface and wired to plugin card buttons.

### MinimalSidebar auto-hide + language shortcuts + plugins (`src/components/MinimalSidebar.tsx`) — modified
- `chatActive` state added.
- `useEffect` listens for `blackai:chat-active` (collapses sidebar) and `blackai:chat-idle` (re-expands sidebar), with cleanup on unmount.
- LANGUAGES section added with four buttons: Edo → `/language/edo`, Igbo → `/language/igbo`, Hausa → `/language/hausa`, Yoruba → `/language/yoruba`.
- PLUGINS section added: Calculator dispatches `blackai:open-plugin { plugin: 'calculator' }`, Currency dispatches `{ plugin: 'currency' }`, Bible navigates `/bible`, Map navigates `/chat`.

### GeneralAssistant chat-active events (`src/components/GeneralAssistant.tsx`) — modified
- On mount: dispatches `blackai:chat-active`.
- On unmount (cleanup): dispatches `blackai:chat-idle`.
- On `sendMessage` call: dispatches `blackai:chat-active`.
- On textarea `onFocus`: dispatches `blackai:chat-active`.

### App.tsx /bible route and overlay wiring (`src/App.tsx`) — modified
- `blackai:open-plugin` event listener registered in `useEffect` with cleanup; sets `activePlugin` state to drive overlay visibility.
- `FloatingCalculator` and `CurrencyConverter` rendered in both the unauthenticated and authenticated layouts.
- `/bible` route added (`<Route path="/bible" element={<NigerianBibleReader />} />`), covered by both layouts via `sharedRoutes`.
- `onPluginOpen` callback passed to the `/home` route.

---

## 2. Files Created / Modified

| File | Status |
|------|--------|
| `src/components/FloatingCalculator.tsx` | **Created** |
| `src/components/CurrencyConverter.tsx` | **Created** |
| `src/components/HomePage.tsx` | Modified |
| `src/components/MinimalSidebar.tsx` | Modified |
| `src/components/GeneralAssistant.tsx` | Modified |
| `src/App.tsx` | Modified |

No new npm packages were added. `NigerianBibleReader` was pre-existing; its pre-existing syntax errors were fixed in this commit.

---

## 3. Review Findings and Verdict

**Verdict: CHANGES_REQUESTED**

The reviewer identified one blocker (B1) and several non-blocking out-of-scope issues.

### B1 — Sidebar does not re-expand on chat-idle (Blocker)

**File:** `src/components/MinimalSidebar.tsx`, lines 80–84.

The `chatActive` state is correctly set to `false` when `blackai:chat-idle` fires, but the second `useEffect` only calls `setIsOpen(false)` in the truthy branch. The else branch (`setIsOpen(true)`) is missing, so the sidebar collapses permanently after first use and never re-expands via idle detection.

**Current code:**
```ts
useEffect(() => {
  if (chatActive) {
    setIsOpen(false);
  }
}, [chatActive]);
```

**Required correction:**
```ts
useEffect(() => {
  if (chatActive) {
    setIsOpen(false);
  } else {
    setIsOpen(true);
  }
}, [chatActive]);
```

### Out-of-Scope / Non-Blocking Observations
- Pre-existing `console.log` and debug banner in `HomePage.tsx` — not part of this change.
- `Function('"use strict"; return (' + expression + ')')()` in FloatingCalculator: expression is constructed only from button clicks, no keyboard path exists, so external injection is not reachable. Not a blocker.
- `=` button's `rowSpan: 2` property is not propagated to its `style` prop, so it does not visually span 2 rows. The spec does not require a specific key layout. Not a blocker.

---

## 4. How to Test

1. **Start the app** (`npm run dev` or `npm start`) and open it in the browser.

2. **Neomorphic homepage**
   - Navigate to `/home`.
   - Confirm the page background is `#1e1e2e` (dark navy/charcoal).
   - Confirm feature and plugin cards have visible inset/raised green-tinted shadows (neomorphic effect).

3. **Sidebar auto-hide**
   - Open the sidebar.
   - Click into the chat input or send a message — the sidebar should collapse.
   - Stop typing / leave the chat idle — the sidebar should re-expand (note: **B1** means this re-expand step is currently broken and requires the correction above).

4. **Language navigation**
   - In the sidebar LANGUAGES section, click **Edo** → confirm navigation to `/language/edo`.
   - Repeat for **Igbo** → `/language/igbo`, **Hausa** → `/language/hausa`, **Yoruba** → `/language/yoruba`.

5. **Calculator overlay**
   - Click the **Calculator** button in the sidebar PLUGINS section or the homepage plugin card.
   - Confirm the floating calculator overlay opens over the page content with neomorphic styling.
   - Enter a calculation (e.g. `2 + 3`) and press `=`; confirm the result displays.

6. **Currency Converter overlay**
   - Click the **Currency Converter** button in the sidebar PLUGINS section or the homepage plugin card.
   - Confirm the floating converter overlay opens.
   - Select currencies and enter an amount; confirm conversion result fetched from CDN.

7. **/bible route**
   - Navigate to `/bible` directly or click the Bible Reader plugin card on the homepage.
   - Confirm `NigerianBibleReader` loads and displays Bible content.

8. **Footer**
   - Scroll to the bottom of the homepage.
   - Confirm the footer reads exactly: `© 2026 Oboxa Technologies Limited`.

---

## 5. Review Document Reference

Full review: `d:\DOWNLOAD\africa language\Edo Language Ai\.agents\tasks\homepage-redesign\review.md`
