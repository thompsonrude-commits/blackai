// BLACK AI — Image generation endpoint
// Also handles /api/v1/video and /api/v1/visual-orchestrator
// Provider chain: Cloudflare FLUX → Pollinations (URL) → StableHorde → Craiyon
// Gemini removed (requires paid billing) — will be re-added when billing is set up

// ── AI PROMPT REWRITER (DALL-E style) ────────────────────────────────────────
// Uses Groq to rewrite simple prompts into rich detailed prompts
async function rewritePromptWithAI(rawPrompt, groqKey) {
  if (!groqKey || rawPrompt.length > 400) return null;
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${groqKey}` },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: `You are an expert image prompt engineer specialising in Nigerian and African culture, history, and aesthetics. Your job is to rewrite simple prompts into rich, culturally accurate, visually detailed image generation prompts.

CULTURAL KNOWLEDGE — USE THIS WHEN RELEVANT:

BENIN KINGDOM (Edo people, Nigeria):
- Warriors wear: coral bead chest plates (ukporobo), leopard skin wrapper (akhue), bronze hip ornaments, tall coral bead crown (ake), brass anklets, hand-forged iron sword (ada), woven raffia waist belt, red and black war paint on face/chest
- Benin Kingdom setting: ancient city walls (Iya), bronze plaques on palace walls, tropical forest background, terracotta sculptures
- Skin tone: warm deep brown, West African features
- Reference: Benin bronze sculptures from 16th century

YORUBA PEOPLE:
- Traditional dress: Agbada (flowing robe), Aso-Oke fabric (hand-woven), Gele headwrap (women), Fila cap (men), coral beads, Adire tie-dye
- Settings: compound houses, baobab trees, Oduduwa mythology

IGBO PEOPLE:
- Traditional dress: Isi-agu fabric (lion head pattern), George wrapper, Ozo title holder with eagle feather, Otigbiri staff
- Nze na Ozo regalia: white chalk on face, red cap, ivory tusk

HAUSA/FULANI:
- Embroidered Babban Riga robe, Hula cap, leather sandals, Sahel savanna background, ancient Kano city walls

GENERAL AFRICAN RULES:
- Always use warm deep brown to dark brown skin tones for Nigerian/African subjects — NEVER grey/metallic/alien skin
- Authentic West African facial features: broad nose, full lips, strong jaw
- Nigerian settings: lush tropical vegetation, red laterite soil, palm trees
- Photo style: National Geographic, editorial photography, NOT fantasy/sci-fi

OUTPUT RULES:
- Preserve user's exact intent completely
- Add cultural accuracy details based on above knowledge
- Add: lighting, camera style, mood
- Output ONLY the enhanced prompt — no explanations
- Keep under 200 words` },
          { role: 'user', content: rawPrompt }
        ],
        temperature: 0.7, max_tokens: 200, stream: false,
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return null;
    const d = await r.json();
    const rewritten = d.choices?.[0]?.message?.content?.trim();
    if (!rewritten || rewritten.length < 10) return null;
    console.log('[Image] Prompt rewritten:', rewritten.slice(0, 80) + '...');
    return rewritten;
  } catch (err) {
    console.warn('[Image] Prompt rewrite failed:', err.message);
    return null;
  }
}

// ── SMART PROMPT ENHANCEMENT (rule-based fallback) ───────────────────────────
function enhancePrompt(raw) {
  const cleaned = (raw || 'beautiful African scenery').trim();
  if (/\b(photorealistic|ultra detailed|8k|masterpiece|cinematic|hyperrealistic)\b/i.test(cleaned)) return cleaned;
  const lower = cleaned.toLowerCase();
  const isCartoon = /\b(cartoon|anime|animated|pixar|disney|illustration|comic|art style|drawing|sketch|watercolor|oil painting|digital art)\b/i.test(lower);
  const isPortrait = /\b(person|man|woman|boy|girl|child|people|human|portrait|face|character|king|queen|president|warrior|soldier|chef|doctor|teacher|student)\b/i.test(lower);
  const isLandscape = /\b(landscape|forest|mountain|beach|sunset|sunrise|nature|river|ocean|lake|savanna|desert|city|street|building|skyline|village|market)\b/i.test(lower);
  const isAnimal = /\b(animal|dog|cat|lion|elephant|bird|wildlife|horse|cow|goat|fish|snake|eagle|parrot|cheetah|gorilla|monkey)\b/i.test(lower);
  const isFood = /\b(food|meal|dish|jollof|suya|egusi|pounded yam|pepper soup|rice|chicken|fish|burger|pizza|bread|cake|fruit)\b/i.test(lower);
  const isLogo = /\b(logo|icon|brand|symbol|emblem|badge|seal)\b/i.test(lower);
  const isDiagram = /\b(diagram|chart|infographic|map|blueprint|plan|flow|graph)\b/i.test(lower);
  const isNigerian = /\b(nigeria|nigerian|lagos|abuja|yoruba|igbo|hausa|edo|benin|nollywood|ankara|aso-oke|agbada|gele|suya|jollof|naija)\b/i.test(lower);
  const isAfrican = /\b(africa|african|ghana|kenya|south africa|ethiopia|egypt|senegal|tribal|traditional|kente|dashiki|savanna|wildlife)\b/i.test(lower);
  const isBeninWarrior = /\b(benin|edo).{0,20}(warrior|soldier|king|oba|chief|royal|palace|kingdom)\b/i.test(lower) || /\b(warrior|soldier|chief|royal).{0,20}(benin|edo)\b/i.test(lower);
  const isYoruba = /\b(yoruba|ife|oyo|agbada|gele|aso-oke|aso ebi)\b/i.test(lower);
  const isIgbo = /\b(igbo|ibo|ozo|nze|isi-agu|george wrapper|igbo traditional)\b/i.test(lower);
  let suffix = ', highly detailed, professional quality, 8k';
  if (isCartoon) suffix = ', vibrant colors, clean linework, professional illustration, high resolution';
  else if (isLogo) suffix = ', vector style, clean modern design, professional, minimal, sharp edges, white background';
  else if (isDiagram) suffix = ', clean professional diagram, high contrast, clear typography, white background';
  else if (isFood) suffix = ', professional food photography, appetizing, vibrant colors, studio lighting, high detail';
  else if (isBeninWarrior) suffix = ', Benin Kingdom warrior, coral bead chest plate (ukporobo), leopard skin wrapper, bronze hip ornaments, tall coral bead crown, iron sword (ada), red and black war paint on face, warm deep brown West African skin, ancient Benin city walls background, dramatic torchlight, National Geographic editorial photography, photorealistic, ultra detailed, 8K';
  else if (isYoruba && isPortrait) suffix = ', traditional Yoruba attire, Aso-Oke fabric, Gele headwrap (women) or Fila cap (men), coral bead necklace, warm deep brown West African skin, compound house background, golden hour lighting, Vogue Africa style, photorealistic, 8K';
  else if (isIgbo && isPortrait) suffix = ', traditional Igbo attire, Isi-agu fabric, George wrapper, coral beads, warm deep brown West African skin, tropical village background, natural lighting, photorealistic, 8K';
  else if (isPortrait && isNigerian) suffix = ', warm deep brown West African skin, authentic Nigerian features, professional portrait photography, Nigerian cultural setting, Vogue Africa editorial style, photorealistic, studio quality, 8K';
  else if (isPortrait && isAfrican) suffix = ', warm deep brown African skin, authentic African features, professional portrait photography, dramatic natural lighting, National Geographic style, photorealistic, 8K';
  else if (isPortrait) suffix = ', professional portrait photography, photorealistic, studio lighting, ultra high detail, 8K';
  else if (isAnimal && isAfrican) suffix = ', award-winning African wildlife photography, photorealistic, golden light, National Geographic style, 8K';
  else if (isAnimal) suffix = ', award-winning wildlife photography, photorealistic, natural habitat, dramatic lighting, 8K';
  else if (isLandscape && isNigerian) suffix = ', breathtaking Nigerian landscape, tropical vegetation, red laterite soil, palm trees, golden hour, photorealistic, 8K';
  else if (isLandscape) suffix = ', breathtaking landscape photography, photorealistic, golden hour, 8K';
  return cleaned + suffix;
}

// ── PROVIDER 1: CLOUDFLARE WORKERS AI (FLUX.1 schnell — 173 free/day) ────────
async function tryCloudflareFlux(prompt) {
  const CF_ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID;
  const CF_TOKEN = process.env.CLOUDFLARE_API_TOKEN;
  if (!CF_ACCOUNT || !CF_TOKEN) return null;
  try {
    const r = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${CF_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
        signal: AbortSignal.timeout(50000),
      }
    );
    const text = await r.text();
    if (!r.ok) { console.warn('[Image] CF status:', r.status, text.slice(0, 100)); return null; }
    const d = JSON.parse(text);
    const b64 = d.result?.image;
    if (!b64) return null;
    return `data:image/jpeg;base64,${b64}`;
  } catch (err) { console.warn('[Image] CloudflareFlux failed:', err.message); return null; }
}

// ── PROVIDER 2: POLLINATIONS.AI (free, no key, returns URL directly) ─────────
// Returns the URL directly — browser loads the image, avoids Vercel 60s timeout
function getPollinationsUrl(prompt, seed) {
  const ep = encodeURIComponent(prompt.slice(0, 500));
  const s = seed || Math.floor(Math.random() * 999999);
  return `https://image.pollinations.ai/prompt/${ep}?width=1024&height=1024&seed=${s}&model=flux&nologo=true&nofeed=true`;
}

// ── PROVIDER 3: STABLE HORDE (community GPUs, free) ──────────────────────────
async function tryStableHorde(prompt) {
  try {
    const sub = await fetch('https://stablehorde.net/api/v2/generate/async', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'apikey': '0000000000' },
      body: JSON.stringify({
        prompt,
        params: { n: 1, width: 768, height: 768, steps: 20, cfg_scale: 7, sampler_name: 'k_dpmpp_2m', karras: true },
        nsfw: false, trusted_workers: false, slow_workers: true,
        models: ['Realistic_Vision_V5.1', 'Deliberate', 'DreamShaper'], r2: true
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!sub.ok) return null;
    const { id } = await sub.json();
    if (!id) return null;
    for (let i = 0; i < 10; i++) {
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
        if (img.startsWith('http')) {
          try {
            const imgR = await fetch(img, { signal: AbortSignal.timeout(10000) });
            if (!imgR.ok) return null;
            const buf = Buffer.from(await imgR.arrayBuffer());
            return `data:image/webp;base64,${buf.toString('base64')}`;
          } catch { return null; }
        }
        return `data:image/webp;base64,${img}`;
      } catch (e) { console.warn('[Image] Horde poll:', e.message); }
    }
    return null;
  } catch (err) { console.warn('[Image] StableHorde failed:', err.message); return null; }
}

// ── PROVIDER 4: CRAIYON (last resort, free) ───────────────────────────────────
async function tryCraiyon(prompt) {
  try {
    const r = await fetch('https://api.craiyon.com/v3', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, model: 'none', negative_prompt: 'blurry, low quality, ugly', version: '35s5hfwn9n78gb06' }),
      signal: AbortSignal.timeout(55000),
    });
    if (!r.ok) return null;
    const d = await r.json();
    const f = d.images?.[0];
    return f ? `data:image/png;base64,${f}` : null;
  } catch (err) { console.warn('[Image] Craiyon failed:', err.message); return null; }
}

// ── MAIN HANDLER ──────────────────────────────────────────────────────────────
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).send('');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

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
  const GROQ_KEY = process.env.GROQ_API_KEY || process.env.GROQ_KEY || process.env.VITE_GROQ_KEY;

  // Extract prompt
  const userPrompt = (
    bodyObj.prompt ||
    (bodyObj.messages && bodyObj.messages[bodyObj.messages.length - 1]?.content) ||
    'beautiful African scenery'
  ).trim();

  // AI prompt rewriting (DALL-E style)
  const aiRewritten = await rewritePromptWithAI(userPrompt, GROQ_KEY);
  const finalPrompt = aiRewritten || enhancePrompt(userPrompt);
  console.log('[Image] Raw:', userPrompt.slice(0, 60), '| Final:', finalPrompt.slice(0, 80));

  // Handle visual-orchestrator requests
  if (url.includes('visual-orchestrator')) {
    const polUrl = getPollinationsUrl(finalPrompt, null);
    return res.status(200).json({ ok: true, visual: { imageUrl: polUrl, provider: 'pollinations', model: 'flux', title: userPrompt.slice(0, 60), latencyMs: Date.now() - startTime } });
  }

  // Handle video requests (cinematic image placeholder)
  if (url.includes('video')) {
    const videoPrompt = finalPrompt + ', cinematic shot, 16:9 widescreen, film still, dramatic lighting';
    const polUrl = getPollinationsUrl(videoPrompt, null);
    return res.status(200).json({ outputUrl: polUrl, videoUrl: polUrl, provider: 'pollinations', model: 'flux', latencyMs: Date.now() - startTime });
  }

  // ── IMAGE GENERATION WATERFALL ────────────────────────────────────────────
  // 1. Cloudflare FLUX schnell (best free quality, needs CF keys)
  let imageData = await tryCloudflareFlux(finalPrompt);
  if (imageData) {
    console.log('[Image] ✅ Cloudflare FLUX');
    return res.status(200).json({ imageUrl: imageData, provider: 'cloudflare', model: 'flux-1-schnell', promptUsed: finalPrompt, latencyMs: Date.now() - startTime });
  }

  // 2. Pollinations — return URL directly (browser loads image, no server timeout)
  const polUrl = getPollinationsUrl(finalPrompt, bodyObj.seed);
  console.log('[Image] ✅ Pollinations URL');
  return res.status(200).json({ imageUrl: polUrl, provider: 'pollinations', model: 'flux', promptUsed: finalPrompt, latencyMs: Date.now() - startTime });

  // Note: StableHorde and Craiyon kept as async fallbacks but not used in main path
  // because they exceed Vercel's 60s timeout. Enable when moving to longer timeout hosting.
};
