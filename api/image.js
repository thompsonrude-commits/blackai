// BLACK AI — Image generation endpoint
// Also handles /api/v1/video and /api/v1/visual-orchestrator (merged to stay within 12 function limit)
// Provider chain: Gemini → Cloudflare FLUX → Pollinations FLUX → Stable Horde → Craiyon

// ── AI-POWERED PROMPT REWRITER (DALL-E style) ─────────────────────────────
// Uses Groq to rewrite simple prompts into rich, detailed image generation prompts
// This is the core of what makes DALL-E feel so much smarter than raw diffusion
async function rewritePromptWithAI(rawPrompt, groqKey) {
  if (!groqKey) return null;
  if (rawPrompt.length > 400) return null; // Already detailed enough
  try {
    const systemPrompt = `You are an expert image prompt engineer for AI image generation (like DALL-E 3, Midjourney, FLUX). 
Your job is to rewrite simple user requests into rich, detailed, technically precise image prompts that produce stunning results.

RULES:
1. Preserve the user's exact intent — never change what they asked for
2. Add: composition, lighting, camera settings, style, mood, color palette, detail level
3. For Nigerian/African subjects: add authentic cultural details (fabrics, hairstyles, settings, skin tones)
4. For portraits: add camera lens, photography style, lighting setup
5. For landscapes: add time of day, weather, atmosphere, perspective
6. For logos/icons: add design style, color scheme, clean/minimal
7. Output ONLY the enhanced prompt — no explanations, no quotes, just the prompt
8. Keep it under 150 words
9. End with quality boosters appropriate to the style

EXAMPLES:
Input: "Nigerian woman"
Output: Beautiful Nigerian woman, natural kinky afro hair adorned with gold jewelry, wearing vibrant Ankara fabric wrapper, warm deep brown skin with radiant glow, confident smile, photographed on Sony A7III 85mm f/1.4, soft bokeh background of Lagos marketplace at golden hour, Vogue Africa editorial style, photorealistic, 8K

Input: "lion in Africa"  
Output: Majestic male African lion resting on a termite mound, Serengeti savanna at sunset, golden mane catching warm orange light, intense amber eyes, dry grass stretching to the horizon, dramatic storm clouds gathering behind, shot on Canon 600mm telephoto lens, National Geographic wildlife photography, photorealistic, ultra detailed, 8K

Input: "jollof rice"
Output: Steaming plate of perfectly cooked Nigerian party jollof rice, smoky tomato base with whole peppers and spices, garnished with fried plantain and grilled chicken, vibrant orange-red color, shot overhead on rustic wooden table, Ewa's Kitchen food photography style, natural window light, shallow depth of field, food magazine quality, ultra detailed`;

    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${groqKey}` },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: rawPrompt }
        ],
        temperature: 0.7,
        max_tokens: 200,
        stream: false,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return null;
    const d = await r.json();
    const rewritten = d.choices?.[0]?.message?.content?.trim();
    if (!rewritten || rewritten.length < 10) return null;
    console.log('[Image] Prompt rewritten:', rawPrompt, '→', rewritten.slice(0, 80) + '...');
    return rewritten;
  } catch (err) {
    console.warn('[Image] Prompt rewrite failed:', err.message);
    return null;
  }
}


function enhancePrompt(raw) {
  const cleaned = (raw || 'beautiful African scenery').trim();
  if (/\b(photorealistic|ultra detailed|8k|masterpiece|cinematic|hyperrealistic)\b/i.test(cleaned)) return cleaned;

  const lower = cleaned.toLowerCase();

  // Style detection
  const isCartoon = /\b(cartoon|anime|animated|pixar|disney|illustration|comic|art style|drawing|sketch|watercolor|oil painting|digital art)\b/i.test(lower);
  const isPortrait = /\b(person|man|woman|boy|girl|child|people|human|portrait|face|selfie|character|king|queen|president|warrior|soldier|chef|doctor|teacher|student)\b/i.test(lower);
  const isLandscape = /\b(landscape|forest|mountain|beach|sunset|sunrise|nature|river|ocean|lake|savanna|desert|city|street|building|skyline|village|market|church|mosque)\b/i.test(lower);
  const isAnimal = /\b(animal|dog|cat|lion|elephant|bird|wildlife|horse|cow|goat|fish|snake|eagle|parrot|cheetah|gorilla|monkey)\b/i.test(lower);
  const isFood = /\b(food|meal|dish|jollof|suya|egusi|pounded yam|pepper soup|rice|chicken|fish|burger|pizza|bread|cake|fruit)\b/i.test(lower);
  const isLogo = /\b(logo|icon|brand|symbol|emblem|badge|seal)\b/i.test(lower);
  const isDiagram = /\b(diagram|chart|infographic|map|blueprint|plan|flow|graph)\b/i.test(lower);

  // Location/cultural context
  const isNigerian = /\b(nigeria|nigerian|lagos|abuja|yoruba|igbo|hausa|edo|benin|nollywood|ankara|aso-oke|agbada|gele|suya|jollof|naija)\b/i.test(lower);
  const isAfrican = /\b(africa|african|ghana|kenya|south africa|ethiopia|egypt|senegal|mali|tribal|traditional|kente|dashiki|savanna|wildlife)\b/i.test(lower);

  let suffix = ', highly detailed, professional quality';

  if (isCartoon) suffix = ', vibrant colors, clean linework, professional illustration, high resolution';
  else if (isLogo) suffix = ', vector style, clean modern design, professional, minimal, sharp edges, white background';
  else if (isDiagram) suffix = ', clean professional diagram, high contrast, clear typography, white background, educational';
  else if (isFood) suffix = ', professional food photography, appetizing, vibrant colors, studio lighting, high detail';
  else if (isPortrait && isNigerian) suffix = ', professional portrait photography, Nigerian cultural setting, authentic, photorealistic, studio quality, 8k';
  else if (isPortrait && isAfrican) suffix = ', professional portrait photography, African cultural setting, authentic, photorealistic, dramatic lighting, 8k';
  else if (isPortrait) suffix = ', professional portrait photography, photorealistic, studio lighting, ultra high detail, 8k';
  else if (isAnimal && isAfrican) suffix = ', award-winning African wildlife photography, photorealistic, golden light, National Geographic style, 8k';
  else if (isAnimal) suffix = ', award-winning wildlife photography, photorealistic, natural habitat, dramatic lighting, 8k';
  else if (isLandscape && isNigerian) suffix = ', breathtaking Nigerian landscape photography, photorealistic, golden hour, vibrant colors, 8k';
  else if (isLandscape && isAfrican) suffix = ', breathtaking African landscape photography, photorealistic, National Geographic style, 8k';
  else if (isLandscape) suffix = ', breathtaking landscape photography, photorealistic, golden hour, 8k';

  return cleaned + suffix;
}

async function fetchAsDataUrl(url, timeoutMs = 20000) {
  const resp = await fetch(url, { method: 'GET', headers: { 'User-Agent': 'BlackAI/2.0' }, signal: AbortSignal.timeout(timeoutMs) });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  const contentType = (resp.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
  if (!contentType.startsWith('image/')) throw new Error(`Non-image: ${contentType}`);
  const buffer = Buffer.from(await resp.arrayBuffer());
  if (!buffer.length) throw new Error('Empty body');
  return `data:${contentType};base64,${buffer.toString('base64')}`;
}

async function tryPollinations(prompt, seed) {
  const ep = encodeURIComponent(prompt);
  const s = seed || Math.floor(Math.random() * 1000000);
  // Return direct URL first (fastest — no download needed, browser loads it directly)
  const directUrls = [
    `https://image.pollinations.ai/prompt/${ep}?width=1024&height=1024&seed=${s}&model=flux&nologo=true&nofeed=true`,
    `https://image.pollinations.ai/prompt/${ep}?width=1024&height=1024&seed=${s}&model=flux-realism&nologo=true&nofeed=true`,
    `https://image.pollinations.ai/prompt/${ep}?width=512&height=512&seed=${s}&nologo=true&nofeed=true`,
  ];
  for (const url of directUrls) {
    try {
      // Quick HEAD check to see if provider is up
      const check = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(35000) });
      if (check.ok) {
        const ct = check.headers.get('content-type') || '';
        if (ct.startsWith('image/')) {
          // Convert to base64 for consistent handling
          const buffer = Buffer.from(await check.arrayBuffer());
          if (buffer.length > 1000) return `data:${ct.split(';')[0]};base64,${buffer.toString('base64')}`;
        }
      }
    } catch (err) { console.warn('[Image] Pollinations failed:', err.message); }
  }
  return null;
}

async function tryStableHorde(prompt) {
  try {
    const sub = await fetch('https://stablehorde.net/api/v2/generate/async', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': '0000000000' },
      body: JSON.stringify({ prompt, params: { n: 1, width: 768, height: 768, steps: 25, cfg_scale: 7, sampler_name: 'k_dpmpp_2m', karras: true }, nsfw: false, trusted_workers: false, slow_workers: true, models: ['Realistic_Vision_V5.1', 'Deliberate', 'DreamShaper'], r2: true }),
      signal: AbortSignal.timeout(8000),
    });
    if (!sub.ok) return null;
    const { id } = await sub.json();
    if (!id) return null;
    for (let i = 0; i < 8; i++) {
      await new Promise(r => setTimeout(r, 5000));
      try {
        const chk = await fetch(`https://stablehorde.net/api/v2/generate/check/${id}`, { signal: AbortSignal.timeout(4000) });
        if (!chk.ok) continue;
        const st = await chk.json();
        if (!st.done) continue;
        const res2 = await fetch(`https://stablehorde.net/api/v2/generate/status/${id}`, { signal: AbortSignal.timeout(4000) });
        if (!res2.ok) return null;
        const r = await res2.json();
        const img = r.generations?.[0]?.img;
        if (!img) return null;
        if (img.startsWith('http')) { try { return await fetchAsDataUrl(img, 10000); } catch { return `data:image/webp;base64,${img}`; } }
        return `data:image/webp;base64,${img}`;
      } catch (e) { console.warn('[Image] Horde poll error:', e.message); }
    }
    return null;
  } catch (err) { console.warn('[Image] StableHorde failed:', err.message); return null; }
}

async function tryCraiyon(prompt) {
  try {
    const r = await fetch('https://api.craiyon.com/v3', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, model: 'none', negative_prompt: 'blurry, low quality, ugly', version: '35s5hfwn9n78gb06' }), signal: AbortSignal.timeout(55000) });
    if (!r.ok) return null;
    const d = await r.json();
    const f = d.images?.[0];
    return f ? `data:image/png;base64,${f}` : null;
  } catch (err) { console.warn('[Image] Craiyon failed:', err.message); return null; }
}

async function tryGeminiImage(prompt) {
  const GEMINI_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_KEY;
  if (!GEMINI_KEY) return null;
  // Try image models in order: Nano Banana 3 (latest) → Nano Banana 2 → Nano Banana
  const imageModels = [
    'gemini-nano-banana-3',
    'gemini-3.1-flash-image',
    'gemini-2.5-flash-image',
    'gemini-3-pro-image',
  ];
  for (const model of imageModels) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseModalities: ['IMAGE', 'TEXT'] }
          }),
          signal: AbortSignal.timeout(45000),
        }
      );
      if (!r.ok) { const e = await r.json().catch(()=>{}); console.warn(`[Image] Gemini ${model}:`, r.status, e?.error?.message); continue; }
      const d = await r.json();
      const parts = d.candidates?.[0]?.content?.parts || [];
      for (const part of parts) {
        if (part.inlineData?.mimeType?.startsWith('image/')) {
          console.log(`[Image] ✅ Gemini ${model}`);
          return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    } catch (err) { console.warn(`[Image] Gemini ${model} threw:`, err.message); }
  }
  return null;
}

async function tryCloudflareFlux(prompt) {
  const CF_ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID;
  const CF_TOKEN = process.env.CLOUDFLARE_API_TOKEN;
  if (!CF_ACCOUNT || !CF_TOKEN) return null;
  try {
    const r = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${CF_TOKEN}`,
          'Content-Type': 'application/json',
          'X-Auth-Email': '',
        },
        body: JSON.stringify({ prompt, num_steps: 4, guidance: 3.5 }),
        signal: AbortSignal.timeout(45000),
      }
    );
    const text = await r.text();
    if (!r.ok) { console.warn('[Image] CloudflareFlux status:', r.status, text.slice(0,100)); return null; }
    const d = JSON.parse(text);
    const b64 = d.result?.image;
    if (!b64) return null;
    return `data:image/jpeg;base64,${b64}`;
  } catch (err) { console.warn('[Image] CloudflareFlux failed:', err.message); return null; }
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).send('');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  // Parse body
  let bodyObj = req.body || {};
  if (!bodyObj.prompt) {
    try {
      const raw = await new Promise((resolve, reject) => {
        let d = ''; req.on('data', c => { d += c.toString(); }); req.on('end', () => resolve(d)); req.on('error', reject);
      });
      if (raw) bodyObj = JSON.parse(raw);
    } catch (_) {}
  }

  const startTime = Date.now();
  const url = req.url || '';

  // Handle visual-orchestrator requests (merged here to stay under 12-function limit)
  if (url.includes('visual-orchestrator')) {
    const vp = bodyObj.prompt || (bodyObj.messages && bodyObj.messages[bodyObj.messages.length - 1]?.content) || 'visual concept';
    const vi = await tryGeminiImage(enhancePrompt(vp)) || await tryPollinations(enhancePrompt(vp), null);
    if (vi) return res.status(200).json({ ok: true, visual: { imageUrl: vi, provider: 'pollinations', model: 'flux', title: vp.slice(0, 60), latencyMs: Date.now() - startTime } });
    return res.status(503).json({ ok: false, error: 'Visual generation unavailable.' });
  }

  // Handle video requests (returns cinematic image as placeholder)
  if (url.includes('video')) {
    const vp = bodyObj.prompt || 'cinematic scene';
    const vi = await tryGeminiImage(enhancePrompt(vp + ', cinematic shot, 16:9, film still')) || await tryPollinations(enhancePrompt(vp + ', cinematic shot, 16:9, film still'), null);
    if (vi) return res.status(200).json({ outputUrl: vi, videoUrl: vi, provider: 'pollinations', model: 'flux', latencyMs: Date.now() - startTime });
    return res.status(503).json({ error: 'Video generation unavailable.' });
  }

  // Regular image generation
  const userPrompt = (bodyObj.prompt || 'beautiful African scenery').trim();
  const GROQ_KEY = process.env.GROQ_API_KEY || process.env.GROQ_KEY || process.env.VITE_GROQ_KEY;

  // ── AI Prompt Rewriter (DALL-E style) ──────────────────────────────────
  // Uses Groq LLM to rewrite the user's simple prompt into a rich, detailed
  // image generation prompt — same technique DALL-E 3 uses internally
  let finalPrompt;
  const aiRewritten = await rewritePromptWithAI(userPrompt, GROQ_KEY);
  if (aiRewritten) {
    finalPrompt = aiRewritten; // AI-rewritten prompt — best quality
    console.log('[Image] Using AI-rewritten prompt');
  } else {
    finalPrompt = enhancePrompt(userPrompt); // Fallback to rule-based enhancement
    console.log('[Image] Using rule-based enhanced prompt');
  }

  console.log('[Image] Raw prompt:', userPrompt.slice(0, 80));
  console.log('[Image] Final prompt:', finalPrompt.slice(0, 120));

  // 1. Gemini (best quality, free with existing key)
  let imageData = await tryGeminiImage(finalPrompt);
  if (imageData) { console.log('[Image] ✅ Gemini'); return res.status(200).json({ imageUrl: imageData, provider: 'gemini', model: 'gemini-2.0-flash-image', promptUsed: finalPrompt, latencyMs: Date.now() - startTime }); }

  // 2. Cloudflare FLUX schnell (free tier, needs CF key)
  imageData = await tryCloudflareFlux(finalPrompt);
  if (imageData) { console.log('[Image] ✅ CloudflareFlux'); return res.status(200).json({ imageUrl: imageData, provider: 'cloudflare', model: 'flux-1-schnell', promptUsed: finalPrompt, latencyMs: Date.now() - startTime }); }

  // 3. Pollinations (always free, no key)
  imageData = await tryPollinations(finalPrompt, bodyObj.seed);
  if (imageData) { console.log('[Image] ✅ Pollinations'); return res.status(200).json({ imageUrl: imageData, provider: 'pollinations', model: 'flux', promptUsed: finalPrompt, latencyMs: Date.now() - startTime }); }

  // 4. StableHorde (community GPU, slow but free)
  imageData = await tryStableHorde(finalPrompt);
  if (imageData) { console.log('[Image] ✅ StableHorde'); return res.status(200).json({ imageUrl: imageData, provider: 'stablehorde', model: 'Realistic_Vision_V5.1', promptUsed: finalPrompt, latencyMs: Date.now() - startTime }); }

  // 5. Craiyon (last resort)
  imageData = await tryCraiyon(finalPrompt);
  if (imageData) { console.log('[Image] ✅ Craiyon'); return res.status(200).json({ imageUrl: imageData, provider: 'craiyon', model: 'dall-e-mini', promptUsed: finalPrompt, latencyMs: Date.now() - startTime }); }

  console.error('[Image] All providers failed');
  return res.status(503).json({ error: 'All image providers are currently unavailable. Please try again in a few minutes.', attempted: ['gemini', 'cloudflare', 'pollinations', 'stablehorde', 'craiyon'], latencyMs: Date.now() - startTime });
