# Homepage Redesign — Code Review

**Commit:** `77116d9` — feat: neomorphic homepage + auto-hide sidebar + language shortcuts + calculator + currency converter + Bible reader route + Oboxa footer  
**Files reviewed:** FloatingCalculator.tsx (new), CurrencyConverter.tsx (new), HomePage.tsx (modified), MinimalSidebar.tsx (modified), GeneralAssistant.tsx (modified), App.tsx (modified)

---

## Evidence Summary

### TypeScript / Build correctness
Commit message records: `tsc --noEmit` passed with pre-existing errors in `systemPrompts.ts` only; `npm run build` succeeded (54s, 3122 modules). No new TS errors were introduced by these changes. All new files use correct TypeScript syntax (interfaces, typed props, explicit types on state). Import order in `App.tsx` (new component imports before the React import) is non-standard but harmless under Vite/ESM. The `FloatingCalculator` import is not lazy — it is a static import — which is consistent with the description's intent.

### Neomorphic theme
- `HomePage.tsx` background changed to `bg-[#1e1e2e]` (line 48). ✅
- Feature card `className` changed to `bg-[#252538]` with `boxShadow: '8px 8px 16px #0d0d1a, -8px -8px 16px #2d2d4a'` (lines 162–166). ✅
- Plugin card buttons carry the same shadow style (line 197). ✅
- Both floating overlays use `#1e1e2e` background with matching neomorphic box-shadow. ✅
- Neon green `#00ff88` used consistently for accents; `=` button background is `#00ff88`. ✅

### Footer text
`src/components/HomePage.tsx` line 241: `<p>© 2026 Oboxa Technologies Limited</p>` — exact match to requirement. ✅

### Free Plugins section (HomePage)
All four cards present at lines 185–188: Calculator (`onPluginOpen('calculator')`), Currency Converter (`onPluginOpen('currency')`), Bible Reader (`navigate('/bible')`), Map / Directions (`navigate('/chat')`). ✅

### onPluginOpen prop
Added to `HomePageProps` interface (line 15) and destructured (line 19). Present on the `/home` route in `sharedRoutes` (App.tsx line 208). ✅

### /bible route
`<Route path="/bible" element={<NigerianBibleReader />} />` present in `sharedRoutes` (App.tsx line 209), covered by both the unauthenticated and authenticated layouts. ✅

### MinimalSidebar — auto-collapse on chat active
- `chatActive` state added (line 50).
- `useEffect` listening for `blackai:chat-active` → `setChatActive(true)` and `blackai:chat-idle` → `setChatActive(false)`, with correct cleanup (lines 64–78). ✅
- Second `useEffect` calls `setIsOpen(false)` when `chatActive` becomes `true` (lines 80–84). ✅
- Re-expand on `blackai:chat-idle`: `chatActive` is set to `false` on that event, but `setIsOpen(true)` is NOT called in the second effect — the sidebar collapses but does not re-expand. The task description says "listens for `blackai:chat-idle` to re-expand", which is not implemented. This is a **functional gap** relative to the stated spec. See Blockers.

### MinimalSidebar — LANGUAGES and PLUGINS sections
Languages: Edo → `/language/edo`, Igbo → `/language/igbo`, Hausa → `/language/hausa`, Yoruba → `/language/yoruba` (lines 228–231). ✅  
Plugins: Calculator dispatches `blackai:open-plugin {plugin:'calculator'}`, Currency dispatches `{plugin:'currency'}`, Bible navigates `/bible`, Map navigates `/chat` (lines 250–253). ✅

### GeneralAssistant — event dispatches
- On mount: `window.dispatchEvent(new CustomEvent('blackai:chat-active'))` (line 975). ✅
- On unmount (cleanup return): `window.dispatchEvent(new CustomEvent('blackai:chat-idle'))` (line 977). ✅
- On `sendMessage` call: dispatch `blackai:chat-active` (line 1138). ✅
- On textarea `onFocus`: dispatch `blackai:chat-active` (line 2132). ✅

### App.tsx — event listener and overlay rendering
`blackai:open-plugin` handler registered in `useEffect` with cleanup (lines 153–164). ✅  
`FloatingCalculator` and `CurrencyConverter` rendered in both the unauthenticated layout (lines 233–234) and the authenticated layout (lines 300–301). ✅

### No new npm packages
`git diff HEAD~1..HEAD -- package.json` returned empty — no new dependencies. CurrencyConverter fetches directly from the jsDelivr CDN URL, no npm install needed. ✅

### Broken imports
No broken imports found. All new component files are present in `src/components/`. `NigerianBibleReader` was already present and had pre-existing syntax errors that were fixed in this commit. ✅

---

## Blockers

### B1 — Sidebar does not re-expand on chat-idle

**File:** `src/components/MinimalSidebar.tsx`, lines 80–84.

**Code:**
```ts
useEffect(() => {
  if (chatActive) {
    setIsOpen(false);
  }
}, [chatActive]);
```

The task description states: "listens for `blackai:chat-idle` to re-expand". The `chatActive` state is correctly set to `false` on `blackai:chat-idle`, but the effect only calls `setIsOpen(false)` for the truthy branch. When `chatActive` becomes `false`, `setIsOpen(true)` is never called, so the sidebar stays collapsed permanently after first use.

**Consequence:** Once a user focuses the chat or sends a message, the sidebar collapses and can never be reopened via idle detection (only via manual toggle, if one exists). The intended UX of "sidebar comes back when user is idle" is completely absent.

**Correction:**
```ts
useEffect(() => {
  if (chatActive) {
    setIsOpen(false);
  } else {
    setIsOpen(true);
  }
}, [chatActive]);
```

---

## Out-of-Scope Pre-existing Issues (not blocking)
- `console.log` and debug banner in `HomePage.tsx` (pre-existing, identified in prior audit, not part of this change's requirements).
- `Function('"use strict"; return (' + expression + ')')()` in FloatingCalculator: the expression is constructed exclusively from button click handlers (no keyboard input path exists in the component), so external code injection is not reachable. Not a blocker.
- `rowSpan: 2` on the `=` button object is not propagated to the button's `style` prop, so the `=` key does not span 2 rows visually. The task spec does not require a specific key layout. Not a blocker.
