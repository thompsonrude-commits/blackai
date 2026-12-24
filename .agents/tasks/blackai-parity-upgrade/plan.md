# BLACK AI Parity Upgrade — Implementation Plan

Grounded in code actually read in this repo. All paths are absolute under
`d:/DOWNLOAD/africa language/Edo Language Ai` (path has spaces — quote in shell).

## Resolved design decisions (read this first)

### Real-streaming approach (the big one)
- `api/stream.js` today does NOT stream. It calls Groq with `stream: false` and
  returns one JSON blob (`{ text, provider, model }`). It also does NOT build the
  production system prompt — it just passes `messages` straight through. So it is
  effectively a second, weaker copy of the chat endpoint. Verified by reading it.
- `api/chat.js` is the ONLY production system-prompt source. It strips any
  frontend `system` messages (`messages.filter(m => m.role !== 'system')`) and
  builds its own `systemContent` (baseIdentity + SELF_UPGRADE + context blocks +
  optional Tavily search results), then calls an 8-provider fallback chain.
  The helper functions `getHolidayNote`, `getContextBlocks`, `getWorldTimeNote`,
  `needsWebSearch`, `tavilySearch` and the `CTX_*` / `TIMEZONE_MAP` constants all
  live at module scope in `api/chat.js`.
- Decision: keep `api/chat.js` as the single source. Extract the prompt assembly
  into a module-scope function `buildSystemContent(...)` inside `api/chat.js` and
  export a `module.exports.chatCore = { getHolidayNote, getContextBlocks,
  getWorldTimeNote, needsWebSearch, tavilySearch, buildSystemContent }` object
  (attached to the handler function, same pattern as the existing
  `module.exports.config`). `api/stream.js` then `require('./chat.js').chatCore`
  and rebuilds the SAME `finalMessages` chat.js builds. This reuses the one
  production prompt with zero duplication and a minimal, behavior-preserving
  refactor of chat.js (extract-method + one export line). It does NOT add a 12th
  Vercel function — `api/stream.js` already exists and the require just bundles
  chat.js's helpers into it.
- Provider for streaming: stream from **Gemini first when `GEMINI_API_KEY` is
  present, else Groq** (mirrors change #2). Both speak the OpenAI-compatible
  chat-completions API and support `stream: true` with SSE deltas
  (`choices[0].delta.content`). Gemini model id: **`gemini-2.5-flash`** — this is
  the id `api/chat.js` already uses on
  `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`
  (confirmed current; Google's price/perf Flash model). The `@google/generative-ai`
  SDK is installed but chat.js uses raw fetch to the OpenAI-compatible endpoint —
  keep that path (do not introduce the SDK) so streaming matches the proven
  non-streaming call. Optional: pass a low/zero thinking budget if the endpoint
  accepts it to cut first-token latency, but default behavior is acceptable.
- SSE wire format the backend emits (simplified, decoupled from upstream):
  `data: {"token":"..."}\n\n` per delta, terminator `data: [DONE]\n\n`. stream.js
  parses the upstream OpenAI SSE (`choices[0].delta.content`) and re-emits the
  simplified shape. The frontend parses `data:` lines, JSON.parse, reads `.token`,
  treats `[DONE]` as end.
- Vercel supports streaming responses in Node.js serverless functions (stable),
  so `res.write`/SSE works within the 60s `maxDuration` set in `vercel.json`.
- Frontend streaming URL: **`/api/ai/stream`** (the vercel.json route that maps to
  `api/stream.js`). Do NOT use `/api/v1/stream` — there is no production route
  for it (it would fall through to `index.html`). Build the URL with
  `window.location.origin + '/api/ai/stream'` (same pattern as `proxyChat`'s
  `/api/v1/chat`). The Vite dev proxy already covers `/api/ai/stream`.
- Graceful degradation: `unifiedChatStream` gains an OPT-IN `options` param
  `{ stream?: boolean; onLive?: (live: boolean) => void }`. Only GeneralAssistant
  passes `stream: true`. When streaming yields ≥1 token, yield raw tokens and
  call `onLive(true)` (StreamingBubble renders them directly, bypassing the
  typewriter for sub-second appearance). If the stream errors with 0 tokens, or
  the fetch fails / response not ok / `response.body` missing /
  `ReadableStream` undefined, call `onLive(false)` and fall through to the
  EXISTING path: `_proxyChat` (non-streaming `/api/v1/chat`) + `wordStream`
  (the 18ms/word typewriter-paced generator). If the stream delivered some tokens
  then broke, keep the partial text and return (do NOT re-run the non-stream
  path — that would duplicate). All other `unifiedChatStream` callers
  (`aiAgents.ts`, `creativeContentGenerator.ts`, `LanguageAssistant.tsx`,
  `SuperEcosystem.tsx`, `discoverLanguage`, `translateAndSpeak`, `getEdoChat`,
  `multimodalProcessor.ts`) pass no options → unchanged behavior.

### Gemini primary reorder (change #2)
- Surgical edit of the fallback chain in `api/chat.js`: when
  `process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_KEY` is present, try
  `callGemini()` FIRST (quality), then the Groq trio as the fast fallback, then
  the rest unchanged. Remove the now-redundant middle Gemini block so Gemini is
  not called twice. When the key is absent, behavior is exactly today (Groq
  trio first; Gemini block absent because no key). No provider is removed.

### Scroll-to-bottom fix (change #3)
- `userScrolledUpRef` and `showScrollArrow` state already exist. The bug: the
  scroll-to-bottom button's visibility is driven by
  `style={{ display: userScrolledUpRef.current ? 'flex':'none' }}` (a ref read
  in JSX — never re-renders) AND a second `useEffect` toggles it via
  `document.getElementById('scroll-to-bottom-btn')` (DOM-id hack). The
  `showScrollArrow` state IS already set correctly in the inline `onScroll`
  (`setShowScrollArrow(scrolledUp && (isStreaming || isBusy))`) but is unused for
  rendering. Fix: delete the DOM-id `useEffect`; render the scroll-to-bottom
  button and the floating "AI is typing" pill conditionally on `showScrollArrow`
  (remove their `id` attributes and inline `display` style); keep
  `userScrolledUpRef` for the pinned-auto-scroll logic in `scrollToBottom`. The
  inline `onScroll` already sets both `userScrolledUpRef.current` and
  `showScrollArrow` — keep it. Button onClick: `userScrolledUpRef.current=false;
  setShowScrollArrow(false); scrollToBottom(true);`.

### Google Maps button (change #4)
- `InteractiveMap` already has an "open in OpenStreetMap" footer button — the
  Google Maps button is additive (different target), rendered in
  `GeneralAssistant.tsx` next to `<InteractiveMap>` in the `msg.imgType === 'map'`
  branch, using `msg.mapMode`, `msg.mapPlace`, `msg.mapFrom`, `msg.mapTo`.
  - search: `https://www.google.com/maps/search/?api=1&query=<encodeURIComponent(mapPlace)>`
  - directions: `https://www.google.com/maps/dir/?api=1&origin=<encodeURIComponent(mapFrom)>&destination=<encodeURIComponent(mapTo)>`
  - `target="_blank" rel="noopener noreferrer"`, styled like the existing
    `#00ff88` action buttons (e.g. ImageBubble's `px-2 py-1 text-[10px] font-bold
    text-[#00ff88] border border-[#00ff88]/30 rounded-lg hover:bg-[#00ff88]/10`).

### Bundle splitting (change #5)
- `vite.config.ts` already has `manualChunks` (react-vendor, motion, firebase,
  lucide). Extend it. Verified imports in src: `react`/`react-dom`/
  `react-router-dom`; `react-markdown`+`remark-gfm` (GeneralAssistant bubbles);
  `motion/react` (most components) AND `framer-motion` (PWAInstallBanner — in the
  initial bundle via GeneralAssistant); `leaflet` (InteractiveMap, MapViewer);
  `firebase/app`+`firebase/auth`+`firebase/firestore`+`firebase/storage`
  (firebase.ts imports storage too — add it); `lucide-react`. Final grouping:
  - `react-vendor`: react, react-dom, react-router-dom
  - `markdown`: react-markdown, remark-gfm
  - `animation`: motion/react, framer-motion
  - `leaflet`: leaflet
  - `firebase`: firebase/app, firebase/auth, firebase/firestore, firebase/storage
  - `lucide`: lucide-react
- Router file is `src/App.tsx` (all route components are statically imported at
  the top today → all in the initial bundle). Lazy-load with `React.lazy` +
  `<Suspense>` the heavy/rarely-used route components; KEEP `GeneralAssistant`
  (chat at `/`, `/chat`, `/assistant`) and the home/chat eager. Lazy-load list
  (convert their top-of-file imports to `React.lazy`, wrap sharedRoutes/admin
  Routes content in Suspense): `SearchLanguage`, `LanguageExplorer`,
  `AdminRepository`, `AdminTraining`, `WordTablePage`, `SmartAIPaste`,
  `URLExtract`, `StructuredPaste`, `FreeformPaste`, `AgentManagement`,
  `TeamManagement`, `LanguagesMenu`, `AfricanLanguages`, `AfricanLanguagePage`,
  `Utilities`, `Profile`, `SuperEcosystem`, `AdminLogin`, `AdminPage`,
  `UserLibrary`. Keep eager: `GeneralAssistant`, `MinimalSidebar`,
  `PlatformStatus`, `LoginPage` (cheap, used early), `HomePage` (imported but
  not routed — leave as-is, do not lazy-load dead import). `LanguagePage` is a
  local wrapper that renders `LanguageExplorer` (lazy) — wrap its usage in
  Suspense or render the lazy component inside a Suspense boundary.

## Constraints honored
- 11 serverless functions, no new one (stream.js reused; chat.js require does not
  add a function). No `api/admin-auth.js` or `src/lib/firebase.ts` changes. No
  new npm deps, free-tier only. `api/chat.js` remains the sole production prompt
  source (stream.js borrows via require). Non-streaming path stays the automatic
  fallback and is unchanged for non-opt-in callers.

## Verification commands (path has spaces — quote it)
- Typecheck: `cd "d:/DOWNLOAD/africa language/Edo Language Ai" && npm run lint`
  (tsc --noEmit). Must be clean. NOTE: this only typechecks `src/`; `/api/*.js`
  is plain CommonJS and NOT covered by lint/build.
- Build: `cd "d:/DOWNLOAD/africa language/Edo Language Ai" && npm run build`
  (vite build). Must succeed. Vite prints a chunk-size table — confirm the
  main/app chunk is materially smaller than ~2.5MB and vendor code is split
  (react-vendor, markdown, animation, leaflet, firebase, lucide as separate
  files in `dist/assets/`).
- /api smoke test (since lint/build don't cover /api):
  `cd "d:/DOWNLOAD/africa language/Edo Language Ai" && node -e "const c=require('./api/chat.js').chatCore; console.log(typeof c.buildSystemContent, typeof c.getContextBlocks, typeof c.tavilySearch)"`
  must print `function function function` (confirms chatCore exports load).
  Then `node -e "require('./api/stream.js'); console.log('stream ok')"` must
  print `stream ok` (confirms stream.js loads and its `require('./chat.js')`
  resolves). Full runtime SSE behavior requires a Vercel deploy — the implementer
  must flag this; the reviewer should request a deployed smoke test or accept
  the manual trace.
- Manual trace (streaming fallback): with the app running, confirm a normal
  chat still works; if `/api/ai/stream` errors/returns empty, the frontend must
  transparently fall back to `/api/v1/chat` + typewriter. Confirm the scroll
  arrow appears (React-state driven) when scrolling up during a streamed answer
  and clicking it scrolls to bottom + resumes auto-scroll. Confirm a map/
  direction result shows the Google Maps button with a well-formed URL.

---

# Implementation steps (ordered by dependency)

- [ ] 1. `api/chat.js` — export `chatCore` and make Gemini primary (foundation for streaming + change #2).
      Extract the inline `baseIdentity` + `SELF_UPGRADE` + `systemContent` assembly
      (the block starting `const baseIdentity = ...` through the
      `searchResults ? ... : ...` ternary that builds `systemContent`) into a new
      module-scope function `buildSystemContent({ today, holidayNote,
      worldTimeNote, contextBlocks, searchResults })` returning `systemContent`.
      The handler calls it in place of the inline assembly (behavior identical).
      After the handler assignment, add
      `module.exports.chatCore = { getHolidayNote, getContextBlocks,
      getWorldTimeNote, needsWebSearch, tavilySearch, buildSystemContent };`
      (these are all existing module-scope functions + the new one). Then reorder
      the fallback chain for change #2: at the top of the chain, if
      `process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_KEY` is set, run
      `text = await callGemini();` first; then keep the Groq trio
      (`openai/gpt-oss-120b` → `openai/gpt-oss-20b` → `gemma2-9b-it`) as the fast
      fallback; then delete the now-redundant middle
      `if (!text?.trim()) { ... text = await callGemini(); }` block so Gemini is
      not retried; leave Cerebras → OpenRouter → Mistral → Together → HuggingFace
      → Cloudflare exactly as-is. When the Gemini key is absent, nothing changes.
      Files: `d:/DOWNLOAD/africa language/Edo Language Ai/api/chat.js`
      Verify: `cd "d:/DOWNLOAD/africa language/Edo Language Ai" && node -e "const c=require('./api/chat.js').chatCore; console.log(typeof c.buildSystemContent, typeof c.getContextBlocks, typeof c.tavilySearch)"` prints `function function function`. Re-read the diff to confirm `buildSystemContent` is a verbatim move of the inline assembly and the handler still builds the same `finalMessages`. Confirm the Gemini-first block is gated on the key and the middle Gemini block is removed.

- [ ] 2. `api/stream.js` — rewrite to stream real tokens (depends on item 1).
      Replace the whole body. Keep CORS/OPTIONS/POST guard. Parse `req.body`
      (default Vercel JSON parsing — do NOT add `bodyParser:false`). Destructure
      `{ messages, temperature=0.7, maxTokens=2048 }`. Require chatCore:
      `const { getHolidayNote, getContextBlocks, getWorldTimeNote, needsWebSearch,
      tavilySearch, buildSystemContent } = require('./chat.js').chatCore;`.
      Build `finalMessages` exactly like chat.js: `userQuery =
      messages[messages.length-1]?.content||''; today = new
      Date().toISOString().split('T')[0]; holidayNote=getHolidayNote(today);
      contextBlocks=getContextBlocks(userQuery);
      worldTimeNote=getWorldTimeNote(userQuery); searchResults =
      needsWebSearch(userQuery) ? await tavilySearch(userQuery) : null;
      systemContent=buildSystemContent({today,holidayNote,worldTimeNote,
      contextBlocks,searchResults}); convMessages=messages.filter(m=>m.role!=='system').slice(-16);
      finalMessages=[{role:'system',content:systemContent},...convMessages];`.
      Then set SSE headers: `res.setHeader('Content-Type','text/event-stream');
      res.setHeader('Cache-Control','no-cache, no-transform');
      res.setHeader('Connection','keep-alive'); res.setHeader('X-Accel-Buffering','no');`
      and call `res.flushHeaders?.()`. Define an async relay that, given a
      provider `url`, `headers`, `bodyJson`, streams the upstream response: read
      `response.body` with `getReader()` + `TextDecoder`, split on `\n`, for each
      line starting `data: ` strip the prefix; if `[DONE]` → done; else
      `JSON.parse`, read `choices?.[0]?.delta?.content`, and if non-empty
      `res.write('data: '+JSON.stringify({token:content})+'\n\n')`. Provider
      order: if Gemini key present → try Gemini
      (`https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`,
      `Bearer <GEMINI_API_KEY|GOOGLE_AI_KEY>`, model `gemini-2.5-flash`,
      `stream:true`) first; else/next try Groq
      (`https://api.groq.com/openai/v1/chat/completions`, models
      `openai/gpt-oss-120b`→`openai/gpt-oss-20b`→`gemma2-9b-it`, `stream:true`).
      On `[DONE]` emit `res.write('data: [DONE]\n\n')` and `res.end()`. If both
      streaming providers fail (non-ok, no body, throw, or zero tokens), do a
      final NON-streaming Groq call (`stream:false`) and emit the full text as a
      single `data: {"token":"<fullText>"}\n\n` then `data: [DONE]\n\n` then
      `res.end()` — so the endpoint always speaks SSE when reachable. If even that
      fails, `res.status(503)` JSON error (lets the frontend fall back to
      `/api/v1/chat`). Keep `module.exports = async (req,res) => {...}`. Do NOT add
      `module.exports.config` (let Vercel parse the body as JSON).
      Files: `d:/DOWNLOAD/africa language/Edo Language Ai/api/stream.js`
      Verify: `cd "d:/DOWNLOAD/africa language/Edo Language Ai" && node -e "require('./api/stream.js'); console.log('stream ok')"` prints `stream ok`. Re-read to confirm SSE format is `data: {"token":...}\n\n` + `data: [DONE]\n\n`, the Gemini-else-Groq order, the non-stream fallback, and that `finalMessages` matches chat.js exactly.

- [ ] 3. `src/lib/aiProxy.ts` — add real SSE parser `proxyChatStreamTokens` and rewire `proxyChatStream`.
      Add `export async function* proxyChatStreamTokens(options: ProxyChatOptions): AsyncGenerator<string>`: `const headers = await getHeaders(options.sessionId); const apiUrl = window.location.origin + '/api/ai/stream';` fetch POST with the same body shape `proxyChat` sends (`task:'chat', messages, temperature, maxTokens, preferredProviders, sessionId, targetLanguage`), `signal: AbortSignal.timeout(180000)`, `cache:'no-store'`. Guard: if `!response.ok` throw `new Error('stream '+response.status)`; if `!response.body` or `typeof ReadableStream==='undefined'` or `typeof response.body.getReader!=='function'` throw `new Error('no readable stream')`. Then `const reader=response.body.getReader(); const decoder=new TextDecoder(); let buffer='';` loop `reader.read()`: `buffer+=decoder.decode(value,{stream:true});` split on `\n`; for each trimmed line starting `data:` → `data=line.slice(5).trim();` if `data==='[DONE]'` return; `JSON.parse` → `token = json.token ?? json.choices?.[0]?.delta?.content ?? ''`; if `token` yield `token`. On loop end return. Then rewrite the existing `proxyChatStream(options: ProxyStreamOptions)` to delegate: `for await (const t of proxyChatStreamTokens(options)) options.onChunk(t); options.onDone?.({...})` wrapped in try/catch → `options.onError?.(err.message)`. Keep the `ProxyStreamOptions` interface as-is.
      Files: `d:/DOWNLOAD/africa language/Edo Language Ai/src/lib/aiProxy.ts`
      Verify: `cd "d:/DOWNLOAD/africa language/Edo Language Ai" && npm run lint` is clean.

- [ ] 4. `src/lib/ai.ts` — opt-in real streaming in `unifiedChatStream` (depends on item 3).
      Change signature to `export async function* unifiedChatStream(messages: ChatMessageLike[], temperature = 0.7, options?: { stream?: boolean; onLive?: (live: boolean) => void }): AsyncGenerator<string>`. After the training-check block and after `const boundedMessages = buildBoundedContext(messages);`, add an opt-in real-streaming attempt:
      `if (options?.stream) { let received = 0; try { for await (const token of proxyChatStreamTokens({ messages: boundedMessages, temperature, maxTokens: 2048, targetLanguage: conversationLanguage })) { received++; if (received===1) options.onLive?.(true); yield token; } if (received>0) return; options.onLive?.(false); } catch (err) { if (received>0) return; options.onLive?.(false); } }`
      then the EXISTING code continues unchanged (`const result = await _proxyChat({...}); ... yield* wordStream(sanitizeUserFacingText(result.text));` and the catch → local fallback). Import `proxyChatStreamTokens` from `./aiProxy` alongside `_proxyChat`. Because this only runs when `options.stream` is true, every other caller is unchanged.
      Files: `d:/DOWNLOAD/africa language/Edo Language Ai/src/lib/ai.ts`
      Verify: `cd "d:/DOWNLOAD/africa language/Edo Language Ai" && npm run lint` is clean.

- [ ] 5. `src/components/GeneralAssistant.tsx` — wire live streaming, fix scroll arrow, add Google Maps button (depends on items 3–4). Three sub-edits in this one file:
      (a) Live streaming: add `const [liveStreaming, setLiveStreaming] = useState(false);` and `const liveStreamingRef = useRef(false);` near `streamingContent`. In `sendMessage`'s streaming setup reset both (`setLiveStreaming(false); liveStreamingRef.current=false;`) alongside `setIsStreaming(true); setStreamingContent('');`. In the streaming loop call
      `for await (const chunk of unifiedChatStream(historyRef.current, 0.7, { stream: true, onLive: (live) => { liveStreamingRef.current = live; setLiveStreaming(live); } })) { ... }`.
      Modify `StreamingBubble` to accept `live?: boolean`: when `live`, render the content directly with `<ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>` (keep the TypingIndicator only while `isGenerating && !content`), and add `useEffect(() => { if (live && !isGenerating && content) onComplete?.(); }, [live, isGenerating, content]);` so `onComplete` (which does `setStreamingContent('')`) fires when the stream ends in live mode. When not `live`, keep the existing `usePacedTypewriter` path unchanged. Pass `live={liveStreaming}` to the `<StreamingBubble>` in the render. (When `liveStreaming` is true the typewriter is bypassed → sub-second tokens; when the stream fails `onLive(false)` flips it back to typewriter + the non-stream `_proxyChat`/`wordStream` fallback.)
      (b) Scroll-to-bottom fix: delete the `useEffect` that does
      `document.getElementById('scroll-to-bottom-btn')...` and
      `document.getElementById('typing-indicator-floating')...` (the DOM-id hack). Keep the inline `onScroll` on the scroll container (it already sets `userScrolledUpRef.current` and `setShowScrollArrow(scrolledUp && (isStreaming||isBusy))`). Change the scroll-to-bottom `<button>` to render conditionally `{showScrollArrow && (isStreaming || isBusy) && (<button ...>)}` — remove `id="scroll-to-bottom-btn"` and `style={{display:...}}`. Its `onClick` becomes `() => { userScrolledUpRef.current = false; setShowScrollArrow(false); scrollToBottom(true); }`. Change the floating "AI is typing" pill the same way: render `{showScrollArrow && (isStreaming||isBusy) && (<div ...>)}` and remove `id="typing-indicator-floating"`. (`scrollToBottom` already respects `userScrolledUpRef` for pinned auto-scroll — leave it.)
      (c) Google Maps button: add a helper `function googleMapsUrl(m): string` that returns the search URL when `m.mapMode === 'directions'` is false (`https://www.google.com/maps/search/?api=1&query=` + `encodeURIComponent(m.mapPlace||'')`) and the directions URL when true (`https://www.google.com/maps/dir/?api=1&origin=` + `encodeURIComponent(m.mapFrom||'')` + `&destination=` + `encodeURIComponent(m.mapTo||'')`). In the render branch `msg.imgType === 'map' ? ...`, render the `<InteractiveMap ...>` followed by an `<a href={googleMapsUrl(msg)} target="_blank" rel="noopener noreferrer" className="...">` "Open in Google Maps" button styled like the existing green action buttons, only when `m.mapPlace` (search) or `m.mapFrom && m.mapTo` (directions) are present.
      Files: `d:/DOWNLOAD/africa language/Edo Language Ai/src/components/GeneralAssistant.tsx`
      Verify: `cd "d:/DOWNLOAD/africa language/Edo Language Ai" && npm run lint` clean and `npm run build` succeeds. Manual: send a chat message (tokens stream live), scroll up mid-answer (arrow appears, auto-scroll stops; click arrow → scrolls down + resumes), ask for a map/directions result (Google Maps button present, URL well-formed).

- [ ] 6. `vite.config.ts` — extend `manualChunks` to split the big vendor libs.
      Replace the `manualChunks` object with the final grouping from the design
      decisions above: `react-vendor` (react, react-dom, react-router-dom),
      `markdown` (react-markdown, remark-gfm), `animation` (motion/react,
      framer-motion), `leaflet` (leaflet), `firebase` (firebase/app,
      firebase/auth, firebase/firestore, firebase/storage), `lucide`
      (lucide-react). Keep `chunkSizeWarningLimit: 600` and the rest of the config.
      Files: `d:/DOWNLOAD/africa language/Edo Language Ai/vite.config.ts`
      Verify: `cd "d:/DOWNLOAD/africa language/Edo Language Ai" && npm run build` succeeds; the printed chunk table shows separate `react-vendor`, `markdown`, `animation`, `leaflet`, `firebase`, `lucide` files in `dist/assets/` and a smaller main/app chunk than before.

- [ ] 7. `src/App.tsx` — lazy-load heavy/rarely-used route components (depends on nothing; do with item 6).
      Convert the imports listed in the design decisions (SearchLanguage,
      LanguageExplorer, AdminRepository, AdminTraining, WordTablePage,
      SmartAIPaste, URLExtract, StructuredPaste, FreeformPaste, AgentManagement,
      TeamManagement, LanguagesMenu, AfricanLanguages, AfricanLanguagePage,
      Utilities, Profile, SuperEcosystem, AdminLogin, AdminPage, UserLibrary) from
      static `import X from './components/X'` to
      `const X = React.lazy(() => import('./components/X'))`. Keep `GeneralAssistant`,
      `MinimalSidebar`, `PlatformStatus`, `LoginPage` as static imports. Wrap the
      route trees (both the `sharedRoutes` fragment and the admin routes, plus the
      `UserLibrary` AnimatePresence usage) in a single
      `<Suspense fallback={<div className="flex-1 flex items-center justify-center text-[#00ff88]">Loading…</div>}>` boundary (or per-route Suspense) so lazy components have a fallback. For `LanguagePage` (local wrapper using the now-lazy `LanguageExplorer`), render `<Suspense>` around the `<LanguageExplorer>` usage. Confirm no static import of a lazy component remains.
      Files: `d:/DOWNLOAD/africa language/Edo Language Ai/src/App.tsx`
      Verify: `cd "d:/DOWNLOAD/africa language/Edo Language Ai" && npm run lint` clean and `npm run build` succeeds; the main/app chunk in `dist/assets/` is materially smaller than ~2.5MB and admin/super/utilities/etc. are emitted as separate lazy chunks.

- [ ] 8. Final verification (after all above).
      - `cd "d:/DOWNLOAD/africa language/Edo Language Ai" && npm run lint` — clean.
      - `cd "d:/DOWNLOAD/africa language/Edo Language Ai" && npm run build` — succeeds; confirm main chunk smaller than ~2.5MB and vendor split into separate chunks; confirm admin/super/etc. are lazy chunks.
      - `/api` smoke: `node -e "const c=require('./api/chat.js').chatCore; console.log(typeof c.buildSystemContent)"` → `function`; `node -e "require('./api/stream.js'); console.log('ok')"` → `ok`.
      - Manual trace: non-streaming chat still works; streaming falls back to `/api/v1/chat` + typewriter if `/api/ai/stream` errors/empty; scroll arrow is React-state-driven and appears when scrolling up during a streamed answer; Google Maps button present on a map/direction result with a well-formed URL.
      - Note any /api runtime behavior that could only be confirmed by a Vercel deploy and flag it for the reviewer.

## File-by-file change checklist

- `api/chat.js` — extract `buildSystemContent`; export `module.exports.chatCore`;
  reorder chain: Gemini-first when key present, remove redundant middle Gemini
  block; no provider removed.
- `api/stream.js` — full rewrite: require `./chat.js`.chatCore; build identical
  `finalMessages`; SSE headers; Gemini-else-Groq streaming relay emitting
  `data: {"token":...}`; non-stream Groq fallback emitting full text as one token;
  `data: [DONE]` terminator; 503 on total failure.
- `src/lib/aiProxy.ts` — add `proxyChatStreamTokens` async generator (fetch
  `/api/ai/stream`, guard ok/ReadableStream, parse SSE `data:` lines, yield
  `.token`, stop on `[DONE]`); rewire `proxyChatStream` to delegate to it.
- `src/lib/ai.ts` — `unifiedChatStream` gains optional `{ stream?, onLive? }`;
  opt-in real-stream attempt + onLive signal + fall-through to existing
  `_proxyChat`/`wordStream` path; other callers unchanged.
- `src/components/GeneralAssistant.tsx` — `liveStreaming` state/ref; pass
  `{stream:true,onLive}` and `live={liveStreaming}` to `StreamingBubble`;
  `StreamingBubble` renders content directly when `live` and fires `onComplete`
  when stream ends; delete DOM-id scroll `useEffect`; render scroll arrow +
  typing pill on `showScrollArrow`; add `googleMapsUrl` helper + "Open in Google
  Maps" anchor in the map branch.
- `vite.config.ts` — extend `manualChunks` (add `markdown`, `animation`,
  `leaflet`; add `firebase/storage` to firebase; keep react-vendor, lucide).
- `src/App.tsx` — `React.lazy` the heavy/rarely-used route components; add
  `<Suspense>`; keep `GeneralAssistant`/`MinimalSidebar`/`PlatformStatus`/
  `LoginPage` static.
