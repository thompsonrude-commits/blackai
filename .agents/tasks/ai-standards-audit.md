# BLACK AI — AI Standards Audit

**App:** BLACK AI (blackai.vercel.app) — Nigerian AI assistant
**Stack:** React 19 + Vite frontend, Vercel serverless API (`api/*.js`), Firebase auth, Groq primary LLM with 8-provider fallback, Tavily web search, Pollinations/StableHorde/Craiyon image gen, Groq vision/OCR.
**Scope:** Read-only audit of `api/chat.js`, `api/vision.js`, `api/image.js`, `src/lib/ai.ts`, `src/lib/aiProxy.ts`, `src/lib/fallbackResponses.ts`, `src/lib/systemPrompts.ts`, `src/components/GeneralAssistant.tsx`, `vercel.json`, `package.json`, plus endpoint-existence checks.
**Date:** 2026 (per code's own date injection).

---

## Executive Summary

BLACK AI is a strong, production-shaped assistant with a genuinely complete provider fallback chain, good offline fallbacks, and excellent code-generation instructions. It **fails** the standards audit on two structural points that materially affect user-visible quality: (1) several frontend "intercepts" short-circuit the AI and return canned/raw answers for search, weather, and time, and (2) three advertised features (video generation, voice transcription, visual orchestrator) call backend routes that **do not exist**, so they always fail. A deeper architectural issue underlies both: there are **three divergent system-prompt sources, two of which are dead code** — the production prompt is built solely in `api/chat.js`, which silently discards the elaborate frontend prompts, including one that wrongly says "Edo is not supported."

### Pass/Fail by standard

| # | Standard | Verdict | One-line reason |
|---|----------|---------|-----------------|
| 1 | Conversation (natural, casual=casual, deep knowledge) | **PASS (caveat)** | Backend identity has conversation-first + specialist rules; but search/weather/time intercepts bypass AI. |
| 2 | Language lock (no mixing) | **PARTIAL** | Backend lock (`chat.js:586`) is strong; dead frontend prompt contradicts it (Edo "not supported", force-lock). |
| 3 | API reliability (8-provider fallback, timeouts, search gate) | **PASS** | All 8 providers present with timeouts; `needsWebSearch` gate working; auto-skip on missing key. |
| 4 | Fallback quality (greetings, medical, food, date, news, emotions, maths) | **PASS** | `fallbackResponses.ts` covers all categories with brand-name medical detail, multi-language. |
| 5 | Features (vision/OCR, image gen, voice, web search) | **PARTIAL** | Vision, image, search plumbing present; search intercept shows raw snippets; video/transcribe/visual-orchestrator backends missing. |
| 6 | Code generation (websites, PHP, SMS handlers) | **PASS** | `CTX_WEBSITE` in `chat.js` is comprehensive: PHP/PHPMailer/Nodemailer/Flask + Termii/Twilio/Africa's Talking SMS + combined handlers. |
| 7 | System prompts (6 language prompts strong, conversation-first at top) | **FAIL** | Per-language prompts in `systemPrompts.ts` are **never called**; production uses a single identity in `chat.js`; frontend prompt is discarded. |
| 8 | Bugs — intercepts bypassing the AI | **FAIL** | Search/weather/time/teaching/knowledge intercepts return non-AI answers; search shows raw snippets. |
| 9 | Context size (lean system prompt) | **PARTIAL** | Per-query prompt is lean; but context blocks stack unbounded on compound queries; dead 30KB prompt file adds debt. |
| 10 | Self-upgrade rule in every prompt | **PASS** | `SELF_UPGRADE` injected in both branches of `chat.js:611-612`. |
| 11 | Security (no leaks, debug banners, exposed creds) | **PASS (minor)** | No hardcoded secrets; no user-facing banners; minor client-side full-response `console.log`. |
| 12 | Missing capabilities | **FAIL (High)** | video, transcribe, and visual-orchestrator routes have no backend file or route. |

---

## Detailed Findings (with citations)

### 1. Conversation — PASS (caveat)
The production system prompt puts conversation-first near the top. `api/chat.js:586` opens with `ABSOLUTE RULE #1 — LANGUAGE LOCK`, immediately followed by `CONVERSATION RULE #2: Casual message = casual reply. Greeting = greeting back. NEVER explain or define what a phrase means.` and a `SPECIALIST` block demanding deep, specific answers. This is well-structured.

**Caveat:** the frontend short-circuits several conversational inputs before the AI is ever called (see §8), so for search/weather/time/teaching the user does not get an AI answer at all.

### 2. Language Lock — PARTIAL
- **Live, correct lock:** `api/chat.js:586-593` — per-message language detection, "User writes Pidgin → EVERY reply is 100% Pidgin," "a single English word in a Pidgin message does NOT count as switching." This is the rule that actually reaches the model.
- **Dead, contradictory frontend prompt:** `src/components/GeneralAssistant.tsx:280` — when the selected language is Edo/Bini, the builder emits `EDO LANGUAGE IS NOT SUPPORTED. If user asks in Edo, respond in Nigerian Pidgin English instead.` This directly contradicts standard #2 (Edo must stay Edo). It also contradicts `systemPrompts.ts`'s own Edo prompt ("REPLY ONLY IN EDO (Bini). ZERO Pidgin words").
- **Second contradiction:** `GeneralAssistant.tsx:~187` — `IF USER WRITES IN A DIFFERENT LANGUAGE, STILL RESPOND IN {langName} ONLY`, which would force-lock the conversation language regardless of what the user writes — opposite of the backend's per-message detection.

  Both contradictions are in `buildGeneralSystemPrompt`, which is **discarded by the backend** (see §7), so they do not currently reach the model — but they are real bugs in committed code and a maintenance hazard.

### 3. API Reliability — PASS
- **8-provider chain complete** — `api/chat.js:640-861`: Groq (`openai/gpt-oss-120b` → `gpt-oss-20b` → `gemma2-9b-it`), Gemini, Cerebras, OpenRouter, Mistral, Together, HuggingFace, Cloudflare. Each provider is gated on its env key and auto-skipped when absent; `chat.js:863` logs `All 8 providers failed` and returns a graceful message otherwise.
- **Timeouts set everywhere** — Groq 45s (`chat.js` `callGroq`), Gemini/Cerebras/Mistral/HuggingFace 35s, OpenRouter/Together 40s, Tavily 8s (`tavilySearch`).
- **Search gate working** — `needsWebSearch` (`chat.js` ~line 230) correctly returns `false` for greetings/creative/website requests and `true` for factual/current/version queries, and injects results into the LLM context (`chat.js:611`).

### 4. Fallback Quality — PASS
`src/lib/fallbackResponses.ts` covers every listed category: greetings, thanks, arithmetic (single binary op via regex), weather, news/search, date/time (live `Date`), medical (headache, fever/malaria, cough, stomach/diarrhoea, body/joint pain, BP, diabetes, infection — each with Nigerian brand names + doses), science (photosynthesis/water cycle/heart), food/hunger, emotional/wahala, jokes, money, relationships, "who made you." Responses are localized across `en/pcm/yo/ig/ha/edo/esan` via `detectFallbackLanguageCode`. Minor: maths only evaluates one `a op b`; chained expressions are not parsed (acceptable for offline mode).

### 5. Features — PARTIAL
- **Vision/OCR** — `api/vision.js`: Groq vision models `qwen/qwen3.8-27b` → `llama-4-scout-17b-16e-instruct`, OCR vs. analysis modes, graceful 503. Working.
- **Image gen** — `api/image.js`: Pollinations (FLUX/turbo) → Stable Horde → Craiyon, prompt enhancement by subject type. Working.
- **Voice** — `src/lib/voiceEngine.ts` + `nigerianVoice.ts` + `kokoro-js` dependency; `speakNigerian` is wired into the stream loop (`GeneralAssistant.tsx:~1625`). Plumbing present (audio quality not verifiable in read-only mode).
- **Web search** — Tavily is integrated into the LLM context in `chat.js`, **but** the frontend intercepts search-capability requests (`GeneralAssistant.tsx:1292`) and shows raw snippets via `proxySearch` instead of an AI-synthesized answer — see §8.

### 6. Code Generation — PASS
`api/chat.js` `CTX_WEBSITE` (injected when `getContextBlocks` detects a website request) is thorough: full website types (company/hotel/school/e-commerce/portfolio/restaurant/NGO/government), and complete backend handlers — PHP `mail()`, PHPMailer+SMTP, Nodemailer, Flask `smtplib`, Vercel serverless `/api/contact.js`, and SMS via **Termii, Africa's Talking, Twilio, Vonage**, plus a combined email+SMS+confirmation handler with a setup instructions block. This directly satisfies the user's request for "PHP and other form delivery code that send form content to email or SMS."

### 7. System Prompts — FAIL
There are **three** system-prompt sources; only one reaches the model:

1. **`src/lib/systemPrompts.ts`** — `getSystemPromptFor()` + `UNIVERSAL_KNOWLEDGE` + 11 language-specific `PROMPTS` (pcm, en, yo, ig, ha, edo, esan, efk, tiv, fuv, kan, sw). These prompts are strong and conversation-first. **But `getSystemPromptFor(` is never called anywhere in `src/`** (grep confirms only the definition at `systemPrompts.ts:883`; it is imported in `GeneralAssistant.tsx:11` but never invoked). Entire file is dead in the production chat path.

2. **`src/components/GeneralAssistant.tsx` `buildGeneralSystemPrompt`** (~line 179) — a large prompt built per message and stored as `historyRef.current[0]`. **Discarded:** `api/chat.js:583` does `messages.filter(m => m.role !== 'system').slice(-16)` and rebuilds its own system message at `chat.js:614`. So this ~3KB prompt is built, sent, and thrown away on every turn.

3. **`api/chat.js` `baseIdentity`** (line 586) + conditional `contextBlocks` + `SELF_UPGRADE` — **the only prompt the model sees.** It is a single language-agnostic identity with the lock rule and `CONVERSATION RULE #2` at the top.

**Why this fails the standard:** "All 6 language prompts strong, conversation-first at top" cannot be assessed as satisfied because the 6 per-language prompts are not used; the production model sees one shared identity and is trusted to detect+hold language per message (which the lock rule instructs it to do). The duplication is a real defect: three sources of truth that can and do diverge (see §2 Edo contradiction).

### 8. Bugs — Intercepts bypassing the AI — FAIL
`GeneralAssistant.tsx` returns responses without calling the LLM for several input classes. Verified intercepts that bypass AI for **conversational/knowledge** answers:

- **Search (line 1292)** — `if (classifiedIntent.capability === 'search')` calls `proxySearch` and pastes raw result snippets as the answer. This defeats `chat.js`'s design, where `needsWebSearch` injects Tavily results *into the LLM context* so the AI produces a synthesized natural-language answer. Here the user gets `🔎 Search results for "…" \n 1. Title \n snippet \n url` instead.
- **Weather (line ~1340)** — `weatherQuery` returns `formatWeatherReport()` (local) or `getLocalFallbackResponse` — no AI.
- **Time (line ~1170)** — `timeQuery` returns a canned localized device-time string.
- **Teaching (line 1232) + answer eval (line 1205)** — local `core/teaching` engine.
- **Knowledge/forget (lines 1113/1140)**, **teaching delivery mode (~1190)**, **unavailable-feature (~1355)** — canned strings.

Legitimate widget intercepts (image generation `isImageRequest` line 1543, maps `isMapQuery` line 1479, app commands `parseAppCommand` line 1574) are fine — they render UI, not pretend AI answers. The search/weather/time bypasses are the defect: they look like AI answers but aren't, and they contradict the conversation-first standard.

### 9. Context Size — PARTIAL
- Per single query, the production prompt is lean: `baseIdentity` (~600 chars) plus only the context blocks `getContextBlocks` matches. Good.
- **Risk:** `getContextBlocks` (`chat.js` ~line 200) can stack every matching block — `CTX_WEBSITE` (~5KB), `CTX_CREATIVE_PROMPTS` (~3KB), `CTX_TRANSPORT` (~2KB), `CTX_MEDICINE`, `CTX_LAWS`, `CTX_WORLD` — and there is **no cap on total system-prompt size**; only message history is sliced (`chat.js:583` keeps last 16 non-system messages). A compound query ("build a hotel website with a Suno song about directions and malaria medicine") could inject all blocks plus live search results into a single unbounded system prompt. `gpt-oss-120b` has a large context window, so this is a medium, not critical, risk — but it is uncontrolled.
- The dead `systemPrompts.ts` `UNIVERSAL_KNOWLEDGE` is ~30KB; unused at runtime but a large maintenance surface.

### 10. Self-Upgrade — PASS
`api/chat.js:566-580` defines `SELF_UPGRADE` ("You are NOT static…"), and it is appended in **both** branches of `systemContent` (`chat.js:611-612`). Since `chat.js` is the live prompt path, the self-upgrade rule is in every production prompt. `systemPrompts.ts` also contains a self-upgrade section, but that file is unused.

### 11. Security — PASS (minor)
- **No exposed credentials:** grep across `api/*.js` found no hardcoded keys (`sk-…`, `api_key="…"`, `Bearer …`). All keys come from `process.env.*` and auto-skip when unset. `CTX_WEBSITE` contains *example placeholder* API-key strings (`YOUR_TERMII_API_KEY`) but these are inside code-generation instructions shown to the user, not live secrets.
- **No user-facing debug banners:** `aiProxy.ts` `buildLocalChatResult` explicitly strips the operational status banner and returns the useful local answer; `GeneralAssistant.tsx` `sanitizeVisionResponse` filters technical phrases like "browser session does not have…vision model."
- **Minor:** `aiProxy.ts:~67` logs the full API response (`fullData: data`) to the browser console, which echoes user content into devtools. Low severity, dev-only.
- **CORS `*`** on every endpoint — permissive but typical for a public serverless API.

### 12. Missing Capabilities — FAIL (High)
The frontend calls three endpoints that have **no backing serverless file and no route** in `vercel.json`:

| Frontend call | Route called | Backend file | vercel.json route | Result |
|---|---|---|---|---|
| `proxyVideo` (`aiProxy.ts`) | `/api/v1/video` | none | none | fails → returns `imageDataUrl` passthrough (broken video) |
| `proxyTranscribe` (`aiProxy.ts`) | `/api/v1/transcribe` | none | none | fails → "Local transcription is not available" (voice STT broken) |
| `proxyVisualOrchestrator` (`aiProxy.ts`) | `/api/v1/visual-orchestrator` | none | none | fails → "Image generation is currently unavailable" |

Workspace-wide file search for `visual-orchestrator`, `api/video`, and `transcribe` returned **no files**. The graceful fallbacks mean the app does not crash, but these features are advertised in the sidebar UI (`Video Generation`, `Voice Chat`, visual orchestration) yet cannot function.

**Underutilized, not broken:** `/api/ai/stream` → `api/stream.js` exists and is routed, but the frontend simulates streaming client-side (`ai.ts` `wordStream`, 18ms/word) and never calls the real stream endpoint — so true server streaming is unused.

---

## Prioritised Gap List

### Critical
- **C1 — Search bypasses the AI** (`GeneralAssistant.tsx:1292`). Users asking factual/current questions get raw Tavily snippets instead of a synthesized, conversation-style answer. This breaks standards #1 and #8 and directly undermines the backend's `needsWebSearch`→LLM-context design.

### High
- **H1 — Three features have no backend** (`aiProxy.ts` `proxyVideo` / `proxyTranscribe` / `proxyVisualOrchestrator`). Video generation, voice transcription, and visual orchestration always fail because their routes and serverless functions do not exist. UI advertises them; they cannot work.
- **H2 — Three divergent, partly-dead system prompts.** `systemPrompts.ts` is never called; `GeneralAssistant.tsx:buildGeneralSystemPrompt` is discarded by `chat.js:583`; only `chat.js:baseIdentity` is live. The dead code contains contradictions (Edo "not supported" at `GeneralAssistant.tsx:280`; force-lock at ~187) that will bite the moment someone "wires up" the frontend prompt.

### Medium
- **M1 — Frontend prompt contradictions vs. language lock** (`GeneralAssistant.tsx:280`, `~187`). Fix or remove `buildGeneralSystemPrompt`; reconcile with the backend's per-message lock.
- **M2 — Unbounded system-prompt size on compound queries** (`chat.js` `getContextBlocks` stacks all matching blocks with no total cap). Add a char budget / priority ordering.
- **M3 — Weather/time/teaching intercepts return non-AI answers** (`GeneralAssistant.tsx:~1340`, `~1170`, `1232`). Decide if intentional; weather's local report can be generic. At minimum, route search through the AI (see C1).

### Low
- **L1 — Client-side full-response logging** (`aiProxy.ts:~67`). Remove for production.
- **L2 — Offline maths handles only one binary op** (`fallbackResponses.ts`). Minor.
- **L3 — Doc drift** — `README.md` says "Groq (Llama 3.3 70B)" but the primary model is `openai/gpt-oss-120b` (`chat.js`).

---

## Recommendations (implement nothing — fixes only)

1. **Make search go through the AI.** Remove the `capability === 'search'` short-circuit in `GeneralAssistant.tsx:1292`, or change it to feed `proxySearch` results into `unifiedChatStream` as context. Let `chat.js`'s `needsWebSearch`+Tavily-in-context path produce the synthesized answer. This single change resolves C1 and much of #1/#8.
2. **Back or remove the three missing features.** Either implement `api/video.js`, `api/transcribe.js`, and `api/v1/visual-orchestrator.js` (+ add routes to `vercel.json`), or remove the `proxyVideo`/`proxyTranscribe`/`proxyVisualOrchestrator` calls and their sidebar entries so the app stops advertising broken capability.
3. **Collapse to one system-prompt source.** Since `chat.js:583` already discards frontend system messages, pick one of:
   (a) stop building/sending the frontend system prompt and let `chat.js:baseIdentity` be the single truth (delete or repurpose `buildGeneralSystemPrompt` and the unused `getSystemPromptFor`); or
   (b) change `chat.js` to forward the client system prompt instead of replacing it.
   Either way, delete the Edo "not supported" and force-lock contradictions.
4. **Cap system-prompt size in `getContextBlocks`** (e.g., total budget + drop lowest-priority block when exceeded) to remove the compound-query overflow risk.
5. **Re-evaluate the weather/time/teaching intercepts** — keep only where a local answer is genuinely better than an AI one; otherwise let the AI answer (with device data injected as context, which `chat.js` already does for date/holidays).
6. **Remove production `console.log` of full API responses** in `aiProxy.ts`.
7. **Optionally use the real `/api/ai/stream` endpoint** instead of the 18ms/word client simulation, for true streaming and lower latency.

---

*Audit performed read-only. No code, commits, or servers were modified.*
