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
- Preserve user's EXACT intent — do NOT add clothing, attire, or accessories unless user specified them
- If user says "19 year old Nigerian boy" → describe the person ONLY, no costume additions
- Add: skin tone (deep warm brown for Nigerian/African), lighting, camera style, natural setting
- Always specify: "deep warm brown skin tone, authentic West African facial features"
- Output ONLY the enhanced prompt — no explanations
- Keep under 150 words
- ALWAYS end with: photorealistic, natural daylight, sharp focus, 8K resolution, candid street photography style
- NEVER copy any existing real design or image
- NEVER add traditional attire/costume unless user asked for it` },
          { role: 'user', content: rawPrompt }
        ],
        temperature: 0.3, max_tokens: 180, stream: false,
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

// ── REFERENCE IMAGE SEARCH ────────────────────────────────────────────────
// Searches Wikimedia Commons, Unsplash, and Tavily for real reference images
// Extracts visual descriptions to ground the AI prompt in reality
async function searchReferenceImages(prompt) {
  const lower = prompt.toLowerCase();
  const descriptions = [];

  // Detect what category the prompt is — determines which APIs to call
  const isCultural = /\b(benin|edo|yoruba|igbo|hausa|fulani|akan|zulu|maasai|ashanti|kente|ankara|traditional|tribal|kingdom|empire|chief|oba|king|queen|warrior|palace|mask|bronze|sculpture|artifact|festival|ceremony|ritual|attire|regalia|crown|throne)\b/i.test(lower);
  const isWildlife = /\b(lion|elephant|giraffe|zebra|cheetah|leopard|gorilla|chimpanzee|rhino|hippo|buffalo|wildebeest|flamingo|eagle|parrot|crocodile|python|wildlife|safari|savanna|serengeti|kruger|maasai mara)\b/i.test(lower);
  const isLandscape = /\b(mountain|waterfall|lake|river|ocean|beach|forest|desert|canyon|valley|island|sunset|sunrise|aurora|volcano|glacier|cliff|cave|jungle|rainforest)\b/i.test(lower);
  const isFood = /\b(jollof|suya|egusi|pounded yam|pepper soup|fufu|eba|akara|moi moi|banga|ofe|ogbono|owambe|shawarma|burger|pizza|sushi|ramen|curry|biryani|paella|tapas|croissant|macaron)\b/i.test(lower);
  const isArchitecture = /\b(mosque|church|cathedral|temple|palace|castle|tower|bridge|skyscraper|market|stadium|museum|monument|pyramid|ruins|fortress|arch|dome|minaret)\b/i.test(lower);
  const isPerson = /\b(person|man|woman|boy|girl|child|baby|king|queen|president|warrior|soldier|chef|doctor|teacher|student|artist|musician|athlete|dancer|model|portrait|face|character)\b/i.test(lower);
  const isFashion = /\b(fashion|dress|gown|suit|outfit|clothing|fabric|textile|design|couture|runway|model|style|wear|costume|uniform)\b/i.test(lower);
  const isArt = /\b(painting|sculpture|artwork|mural|graffiti|illustration|sketch|drawing|watercolor|oil painting|digital art|abstract|surreal|impressionist|cubist|renaissance)\b/i.test(lower);
  const isSpace = /\b(space|galaxy|nebula|star|planet|moon|sun|asteroid|comet|black hole|universe|cosmos|milky way|constellation|supernova|astronaut)\b/i.test(lower);
  const isTech = /\b(robot|cyborg|ai|artificial intelligence|machine|computer|circuit|futuristic|cyberpunk|neon city|hologram|spaceship|drone|technology)\b/i.test(lower);
  const isNature = /\b(flower|tree|garden|plant|leaf|butterfly|bee|mushroom|coral|underwater|ocean floor|tide pool|spring|autumn|winter|cherry blossom|lotus)\b/i.test(lower);

  // 1. WIKIMEDIA COMMONS — best for cultural, historical, wildlife, landmarks
  if (isCultural || isWildlife || isArchitecture || isArt) {
    try {
      const searchTerm = encodeURIComponent(prompt.slice(0, 60));
      const r = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${searchTerm}&srnamespace=6&srlimit=3&format=json&origin=*`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (r.ok) {
        const d = await r.json();
        const snippets = (d.query?.search || [])
          .map(s => s.snippet.replace(/<[^>]+>/g, '').trim())
          .filter(s => s.length > 20);
        if (snippets.length) {
          descriptions.push('Reference visual details from Wikipedia: ' + snippets.slice(0, 2).join('. '));
        }
      }
    } catch (e) { /* silent fail */ }
  }

  // 2. WIKIMEDIA COMMONS IMAGE SEARCH — get actual image descriptions
  if (isCultural || isWildlife || isLandscape || isArchitecture) {
    try {
      const searchTerm = encodeURIComponent(prompt.slice(0, 50));
      const r = await fetch(
        `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${searchTerm}&srnamespace=6&srlimit=5&srprop=snippet|titlesnippet&format=json&origin=*`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (r.ok) {
        const d = await r.json();
        const imgDescriptions = (d.query?.search || [])
          .map(s => s.snippet.replace(/<[^>]+>/g, '').trim())
          .filter(s => s.length > 15)
          .slice(0, 3);
        if (imgDescriptions.length) {
          descriptions.push('Wikimedia image details: ' + imgDescriptions.join('. '));
        }
      }
    } catch (e) { /* silent fail */ }
  }

  // 3. UNSPLASH SOURCE — get visual style keywords for the topic
  if (isWildlife || isLandscape || isNature || isPerson || isFood || isArchitecture) {
    const topicMap = {
      wildlife: 'dramatic wildlife photography, natural habitat, golden hour, National Geographic style',
      landscape: 'breathtaking landscape, golden hour, wide angle, National Geographic style',
      nature: 'macro photography, natural lighting, vivid colors, botanical illustration style',
      food: 'professional food photography, studio lighting, shallow depth of field, appetizing',
      architecture: 'architectural photography, golden hour, dramatic shadows, editorial style',
      person: 'professional portrait, studio lighting, editorial photography, Vogue style',
      fashion: 'fashion editorial, runway photography, Vogue magazine style, dramatic lighting',
    };
    const topic = isWildlife ? 'wildlife' : isLandscape ? 'landscape' : isNature ? 'nature' : isFood ? 'food' : isArchitecture ? 'architecture' : isPerson ? 'person' : 'fashion';
    if (topicMap[topic]) descriptions.push('Photography style reference: ' + topicMap[topic]);
  }

  // 4. TAVILY SEARCH — runs for ALL prompts universally (any subject worldwide)
  const TAVILY_KEY = process.env.TAVILY_API_KEY || process.env.TAVILY_KEY;
  try {
    const tavilyHeaders = TAVILY_KEY
      ? { 'Content-Type': 'application/json', 'Authorization': `Bearer ${TAVILY_KEY}` }
      : { 'Content-Type': 'application/json', 'X-Tavily-Access-Mode': 'keyless' };
    const r = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: tavilyHeaders,
      body: JSON.stringify({
        query: `visual appearance description photograph of ${prompt}`,
        search_depth: 'basic',
        max_results: 3,
        include_answer: true,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (r.ok) {
      const d = await r.json();
      if (d.answer && d.answer.length > 20) {
        descriptions.push('Online visual reference: ' + d.answer.slice(0, 300));
      } else {
        const snippets = (d.results || [])
          .map(res => res.content?.slice(0, 150))
          .filter(Boolean)
          .slice(0, 2);
        if (snippets.length) descriptions.push('Online reference: ' + snippets.join('. '));
      }
    }
  } catch (e) { console.warn('[Image] Tavily ref:', e.message); }

  // 5. DOMAIN-SPECIFIC KNOWLEDGE BASE (built-in, instant, no API needed)
  const knowledgeBase = {
    // ── LAGOS, NIGERIA ──────────────────────────────────────────────────────
    'lagos skyline': 'Lagos Nigeria Victoria Island skyline at golden hour, Lagos Lagoon in foreground with motorboats and wooden canoes, Eko Atlantic City towers visible, Third Mainland Bridge stretching across the lagoon, lush tropical palm trees on Lagos Island, yellow danfo minibuses in traffic below, NO mountains (Lagos is flat coastal city), NO cruise ships, red laterite soil visible, humid tropical haze, Nigeria 🇳🇬',
    'lagos city': 'Lagos Nigeria aerial view, Victoria Island skyscrapers, Lagos Lagoon, Third Mainland Bridge, dense tropical urban sprawl, Balogun market rooftops, yellow danfo minibuses, keke napep tricycles, okada motorcycles weaving through traffic, palm trees, red laterite soil, humid coastal air, NO mountains NO cruise ships NO desert',
    'lagos traffic': 'Lagos go-slow traffic jam, Apapa road or Carter Bridge, battered Toyota Corolla/Camry/Honda in various states, yellow danfo minibuses with Lagos State Transport Authority markings, keke napep yellow tricycles, okada motorcycles, roadside hawkers selling water sachets and plantain chips, traders walking between cars, tropical heat haze, dusty air',
    'lagos taxi': 'Lagos Nigeria kabu kabu taxi, yellow Toyota Camry or Toyota Corolla sedan with green bonnet and green boot (trunk), yellow body panels, authentic Lagos go-slow traffic setting, hawkers walking between cars selling cold water sachets and newspapers, potholed Nigerian road surface, other yellow-green taxis and danfo minibuses visible, Lagos State number plate (white plate with green text), tropical trees lining the road, hazy humid Lagos air, dusty windscreen, slightly worn paint — NOT a clean modern taxi, NOT a NYC cab, NOT a European taxi, NOT a modern clean highway, authentic Lagos street scene, Nigeria West Africa',
    'lagos bus': 'Lagos danfo yellow minibus, faded yellow paint with black stripe, overloaded passengers, dented body, conductor hanging from open door shouting destination, Oshodi or Ojota bus park, hawkers surrounding the bus, tropical heat',
    'lagos market': 'Lagos Balogun market or Oshodi market, densely packed stalls with colourful Ankara fabrics, traders in traditional dress, overhead tarpaulins blocking sun, narrow alleyways packed with people, generators running, Red Star Express delivery trucks, tropical heat, red laterite mud puddles',
    'lagos beach': 'Lagos Elegushi beach or Tarkwa Bay, crowded Nigerian beach, vendors selling coconuts and fried fish (bole), speedboats in Lagos Harbour, suya grills with smoke rising, Nigerians in casual wear, lush tropical palm trees, warm golden sun on the Atlantic Ocean, vibrant colourful beach umbrellas',
    'lekki': 'Lekki Lagos Nigeria, modern residential estate, Lekki-Epe Expressway, luxury apartment blocks, Lekki Conservation Centre canopy walkway visible, Lagos Lagoon on one side, Atlantic Ocean on other, tropical vegetation, wealthy Lagos neighbourhood',

    // ── BENIN KINGDOM / EDO STATE ──────────────────────────────────────────
    'benin kingdom': 'Ancient Benin Kingdom Nigeria Edo State, traditional Benin mud palace (Oba palace Benin City) with terracotta clay walls, decorative bronze plaques mounted on palace walls, Igun Street bronze casters at work, ancient moat (Iya walls) surrounding the city, tropical dense forest, red laterite soil, corrugated iron roofs on surrounding buildings, NO domes NO Indian architecture NO colonial buildings NO wrong flags',
    'benin palace': 'Oba palace Benin City Nigeria, traditional Edo mud architecture with terracotta decorative patterns, ornate carved wooden doors, coral bead curtains at entrance, ancient bronze plaques depicting warriors and ceremonies mounted on walls, royal guards in coral bead regalia, lush tropical courtyard with ancient trees, terracotta sculptures at entrance pillars, NOT colonial NOT European NOT Indian',
    'benin kingdom warrior': 'Ancient Benin Kingdom warrior, coral bead chest plate (ukporobo), leopard skin wrapper (akhue), bronze hip ornaments, tall coral bead crown (ake), brass anklets, hand-forged iron sword (ada), red and black war paint on face and chest, ancient terracotta Benin city walls in background, tropical forest, warm deep brown West African skin, dramatic torchlight, National Geographic quality, NOT alien skin NOT grey skin NOT fantasy armour',
    'benin oba': 'Oba of Benin in full regalia, entire body covered in coral beads from neck to feet, tall coral bead crown (ekpokin), coral bead necklace stacked to chin level, royal palace courtyard, bronze plaques on walls, ancient terracotta architecture, coral bead wristbands, royal scepter (ada), warm deep brown West African skin',
    'benin bronze': 'Benin bronze plaque or sculpture, 16th century Benin Kingdom Nigeria, intricate cast bronze with detailed warrior or Oba figure, coral bead regalia depicted in bronze, displayed in museum setting or on palace wall, warm brown metal patina, masterwork craftsmanship',
    'benin city': 'Benin City Nigeria Edo State, busy city streets with tropical vegetation, ancient Oba palace walls visible, roadside bronze and ivory craft markets (Igun Street), red laterite soil roads, keke napep tricycles, okada motorcycles, Benin City skyline with modest buildings and tropical trees, NOT modern skyscrapers, lively West African city',

    // ── ABUJA, NIGERIA ──────────────────────────────────────────────────────
    'abuja': 'Abuja Federal Capital Territory Nigeria, Aso Rock granite outcrop dominating the skyline (massive natural rock formation), National Mosque with green dome and minarets, National Christian Centre, Central Business District with Nigerian government buildings, wide planned avenues with flowering trees, clean orderly city unlike Lagos chaos, Millennium Park fountain, dry savanna vegetation (not tropical), red duricrust soil',
    'aso rock': 'Aso Rock Abuja Nigeria, massive exposed granite monolith rising 400 metres above the surrounding plains, State House (Presidential Villa) buildings at its base, tropical bushland surrounding, blue sky with cumulus clouds, National Flag of Nigeria flying, dry season harmattan haze',

    // ── PORT HARCOURT / NIGER DELTA ─────────────────────────────────────────
    'port harcourt': 'Port Harcourt Rivers State Nigeria, Garden City, oil refinery facilities in distance with flares burning, mangrove creeks and Niger Delta waterways, wooden fishing boats on brown river water, GRA (Government Reserved Area) with oil company buildings, tropical equatorial vegetation, humid misty atmosphere, oil palm trees',

    // ── KANO, NORTHERN NIGERIA ──────────────────────────────────────────────
    'kano': 'Kano State northern Nigeria, ancient Kano City walls (13th century mud walls still standing), Kurmi Market (oldest market in West Africa) with leather goods stalls, Emir\'s Palace elaborate mud architecture, men in white flowing kaftans and embroidered caps, yellow and white buildings, Sahel savanna dry landscape, harmattan dust, camels in distance, indigo dye pits (kofar mata)',

    // ── NIGERIAN FOOD ───────────────────────────────────────────────────────
    'jollof rice': 'Steaming Nigerian party jollof rice, smoky tomato and pepper base, vibrant orange-red colour, basmati or long grain rice, whole scotch bonnets and bay leaves visible, served in a large pot or on a white plate garnished with fresh tomato and cucumber slices, fried plantain (dodo) alongside, grilled chicken on top, overhead flat lay on wooden table, natural lighting, food photography style',
    'suya': 'Nigerian suya beef skewers, thinly sliced beef coated in yaji spice (ground peanut, ginger, paprika), blackened char marks from open flame grill, served wrapped in newspaper with raw sliced onions and fresh tomatoes, smoke rising from coal grill, night market setting, vendor in apron, yellow sodium street lights, authentic Lagos or Abuja street food',
    'pounded yam egusi': 'Nigerian pounded yam and egusi soup, smooth ivory white mounded pounded yam, thick palm oil orange egusi (melon seed) soup with dried fish and assorted beef/tripe, traditional clay pot, smoked stockfish visible in soup, palm oil colour, wooden mortar and pestle nearby, rustic Nigerian kitchen, authentic West African food photography',
    'pepper soup': 'Nigerian catfish pepper soup (point-and-kill), clear spiced broth with scotch bonnet peppers, fresh catfish pieces, uziza leaves floating, served in a clay pot or enamel bowl, condensation on bowl surface, steam rising, palm wine gourd nearby, riverside restaurant setting',
    'owambe party': 'Nigerian owambe party spread, long table with jollof rice, fried rice, puff puff, small chops, moin moin, fried chicken, plantain, pepper soup, Chapman drinks, well-dressed Nigerians in matching aso-ebi fabric in background, colourful tablecloths, festive atmosphere',

    // ── NIGERIAN FASHION ────────────────────────────────────────────────────
    'yoruba traditional': 'Yoruba traditional attire Nigeria, hand-woven Aso-Oke fabric in indigo/gold/maroon, women in matching Iro (wrapper) and Buba (blouse) with elaborate Gele headwrap, men in Agbada flowing gown or Dashiki, coral and gold beaded necklaces, Lagos or Ibadan compound house background, owambe celebration',
    'igbo traditional': 'Igbo traditional attire Nigeria, Isi-agu fabric with lion head pattern for men, George wrapper for women, red cap (Ozo title or chi hat) with eagle feather, coral beaded necklace, otigbiri walking staff, palm frond decorations, Igbo village square background, Southeast Nigeria',
    'hausa traditional': 'Hausa traditional attire northern Nigeria, men in elaborate embroidered Babban Riga or Kaftan with Hula cap, women in Zani (wraparound skirt) and Madauki (blouse), intricate embroidery patterns, ancient Kano mud walls background, camels, dry Sahel savanna setting',
    'fulani woman': 'Fulani woman northern Nigeria, elaborate braided hair (sharo) adorned with amber and silver coins, traditional face tattoo (kohl) around eyes and chin, stacked silver coin necklaces, embroidered blouse, Sahel savanna background with cattle, calabash on head',

    // ── AFRICA CONTINENT ────────────────────────────────────────────────────
    'maasai warrior': 'Maasai warrior Kenya or Tanzania, red shuka cloth wrapped around body, ochre-dyed braided hair extensions, jumping (adumu) competitive leaping dance, beaded collar necklace, long warrior staff, East African savanna, Mount Kilimanjaro snow-capped peak in background, golden hour light on acacia trees',
    'masai mara': 'Maasai Mara National Reserve Kenya, vast golden savanna grasslands, wildebeest migration river crossing with Nile crocodiles, pride of lions resting under acacia tree, hot air balloons at sunrise, Mount Kilimanjaro faintly visible on horizon, dramatic storm clouds gathering, golden afternoon light',
    'cairo': 'Cairo Egypt, Giza Pyramids and Great Sphinx in desert with modern Cairo urban sprawl in background, Nile River visible, Al-Azhar Mosque minarets, yellow desert sand, hazy sky, camel riders near pyramids, typical Middle Eastern / North African city',

    // ── GLOBAL HISTORICAL WARRIORS ─────────────────────────────────────────
    'samurai': 'Japanese Edo period samurai in full tosei-gusoku armour, intricately lacquered chest plate (do), kabuto helmet with kuwagata horns (NOT horns on sides), silk lacing on armour panels, katana and wakizashi at hip, standing in Japanese zen garden, cherry blossoms falling, mist, NO European armour NO Viking helmet',
    'viking warrior': 'Norse Viking warrior 9th century, iron chainmail shirt, round wooden shield with iron boss, iron nasal helmet (NO horns — historically inaccurate), bearded with braided hair, hand-forged axe, standing on rocky Norwegian fjord coastline, gray stormy sea, longship in background, NOT horned helmet (incorrect)',
    'medieval knight': 'European medieval knight 14th century, full Gothic plate armour with heraldic surcoat, great helm with visor, longsword and heater shield with coat of arms, standing in stone castle courtyard, drawbridge visible, iron portcullis behind',

    // ── SPACE & SCIENCE ─────────────────────────────────────────────────────
    'nebula': 'Interstellar stellar nebula, billowing clouds of ionized hydrogen gas in deep magenta and electric blue, star-forming pillars, background of thousands of distant stars, Hubble Space Telescope quality, ultra detailed 8K astrophotography, scientifically accurate colours',
    'black hole': 'Supermassive black hole accretion disk, glowing orange-white disk of superheated matter spiraling inward, gravitational lensing bending starlight around event horizon, Event Horizon Telescope style image, deep space background, scientifically accurate, based on real Messier 87 black hole photograph',
    'mars landscape': 'Mars surface, rust-red rocky terrain, thin atmosphere pink sky with two small moons (Phobos and Deimos) visible, NASA rover tracks in ochre dust, Olympus Mons visible on horizon, scientifically accurate Mars colours, no water, barren',
  };

  const lowerPrompt = prompt.toLowerCase();
  for (const [key, value] of Object.entries(knowledgeBase)) {
    if (lowerPrompt.includes(key) || key.split(' ').every(w => lowerPrompt.includes(w))) {
      descriptions.push('Cultural visual reference: ' + value);
      break;
    }
  }

  return descriptions.length > 0 ? descriptions.join('\n') : null;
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

// ── PROVIDER 1: CLOUDFLARE WORKERS AI (FLUX.2 — higher quality) ──────────────
// Uses FLUX.2 models via multipart form — dramatically better quality than FLUX.1 schnell
async function tryCloudflareFlux(prompt) {
  const CF_ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID;
  const CF_TOKEN = process.env.CLOUDFLARE_API_TOKEN;
  if (!CF_ACCOUNT || !CF_TOKEN) return null;

  // Try models in quality order: FLUX.2 Dev > FLUX.2 Klein 9B > FLUX.1 schnell fallback
  const models = [
    '@cf/black-forest-labs/flux-2-dev',
    '@cf/black-forest-labs/flux-2-klein-9b',
    '@cf/black-forest-labs/flux-1-schnell',
  ];

  for (const model of models) {
    try {
      let body, headers;
      if (model.includes('flux-2')) {
        // FLUX.2 requires multipart form data
        const form = new FormData();
        form.append('prompt', prompt);
        body = form;
        headers = { 'Authorization': `Bearer ${CF_TOKEN}` };
      } else {
        // FLUX.1 schnell uses JSON
        body = JSON.stringify({ prompt });
        headers = { 'Authorization': `Bearer ${CF_TOKEN}`, 'Content-Type': 'application/json' };
      }

      const r = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/ai/run/${model}`,
        { method: 'POST', headers, body, signal: AbortSignal.timeout(55000) }
      );
      const text = await r.text();
      if (!r.ok) { console.warn(`[Image] CF ${model}:`, r.status, text.slice(0, 80)); continue; }
      const d = JSON.parse(text);
      const b64 = d.result?.image;
      if (!b64) continue;
      console.log(`[Image] ✅ Cloudflare ${model.split('/').pop()}`);
      return `data:image/jpeg;base64,${b64}`;
    } catch (err) { console.warn(`[Image] CF ${model} failed:`, err.message); }
  }
  return null;
}

// ── NEGATIVE PROMPT BUILDER ───────────────────────────────────────────────────
function buildNegativePrompt(userPrompt, isCreativeDesign) {
  const lower = userPrompt.toLowerCase();
  const negatives = ['blurry', 'low quality', 'distorted', 'ugly', 'watermark', 'low resolution'];

  // Only block embossed/relief look when user did NOT ask for it
  const userWantsEmbossed = /\b(emboss|relief|engrav|sculpt|carv|bas.relief|stamp|coin|medal|raised|3d text|metallic text)\b/i.test(lower);
  if (!userWantsEmbossed) {
    negatives.push(...['embossed', 'relief sculpture', 'engraving', 'bas-relief', 'metallic texture overlay', 'coin-like', 'stamp effect', 'etching', 'CGI plastic skin', 'waxy skin', 'artificial studio lighting']);
  }

  if (/\b(lagos|nigeria|nigerian|west africa|benin city|abuja|kano|ibadan|ph|port harcourt)\b/i.test(lower)) {
    negatives.push(...['mountains', 'cruise ships', 'European architecture', 'Middle Eastern architecture', 'Indian architecture', 'NYC taxi', 'yellow cab', 'snow', 'desert', 'pyramids', 'Eiffel Tower', 'Big Ben', 'white skin', 'European faces', 'Asian faces', 'generic African stereotypes']);
  }
  if (/\b(lagos taxi|danfo|keke|kabu kabu)\b/i.test(lower)) {
    negatives.push(...['clean new car', 'NYC yellow cab', 'European taxi', 'modern clean highway', 'neon lights', 'spotless condition', 'pristine road', 'no hawkers', 'empty road', 'modern city backdrop']);
  }
  if (/\b(benin|edo|oba|benin kingdom)\b/i.test(lower)) {
    negatives.push(...['domes', 'minarets', 'Indian palace', 'European castle', 'colonial architecture', 'wrong flags', 'fantasy', 'sci-fi', 'grey skin', 'alien', 'metallic skin']);
  }
  if (isCreativeDesign) {
    negatives.push(...['existing brand logo', 'copyright symbol', 'website URL watermark', 'copied design', 'blurry text', 'distorted text', 'illegible text', 'misspelled words']);
  }

  return negatives.join(', ');
}

// ── PROVIDER 1b: CLOUDFLARE IMG2IMG (image editing) ──────────────────────
async function tryCloudflareImg2Img(imageBase64, editPrompt) {
  const CF_ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID;
  const CF_TOKEN = process.env.CLOUDFLARE_API_TOKEN;
  if (!CF_ACCOUNT || !CF_TOKEN) return null;
  const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
  try {
    // Use multipart form for img2img
    const form = new FormData();
    form.append('prompt', editPrompt);
    form.append('image', new Blob([Buffer.from(cleanBase64, 'base64')], { type: 'image/jpeg' }), 'input.jpg');
    form.append('strength', '0.65');
    
    const r = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT}/ai/run/@cf/runwayml/stable-diffusion-v1-5-img2img`,
      { method: 'POST', headers: { 'Authorization': `Bearer ${CF_TOKEN}` }, body: form, signal: AbortSignal.timeout(60000) }
    );
    const text = await r.text();
    if (!r.ok) { console.warn('[Image] CF img2img:', r.status, text.slice(0, 100)); return null; }
    const d = JSON.parse(text);
    const b64 = d.result?.image;
    if (!b64) return null;
    console.log('[Image] ✅ Cloudflare img2img');
    return `data:image/jpeg;base64,${b64}`;
  } catch (err) { console.warn('[Image] CF img2img failed:', err.message); return null; }
}


// Returns the URL directly — browser loads the image, avoids Vercel 60s timeout
// ALWAYS uses a fresh random seed to prevent returning cached/existing real images
function getPollinationsUrl(prompt, seed, negativePrompt) {
  const ep = encodeURIComponent(prompt.slice(0, 500));
  // Always generate a fresh unique seed — prevents returning cached real images from the internet
  const s = Math.floor(Math.random() * 9999999) + Date.now() % 100000;
  const neg = negativePrompt ? '&negative=' + encodeURIComponent(negativePrompt.slice(0, 300)) : '';
  return `https://image.pollinations.ai/prompt/${ep}?width=1024&height=1024&seed=${s}&model=flux&nologo=true&nofeed=true${neg}`;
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

  const lowerPrompt = userPrompt.toLowerCase();

  // ── IMG2IMG: If a source image is provided for editing ────────────────────
  const sourceImageBase64 = bodyObj.sourceImage || bodyObj.image || null;
  if (sourceImageBase64 && sourceImageBase64.length > 100) {
    console.log('[Image] img2img mode — editing existing image');
    // Build a good edit prompt using the AI rewriter
    const GROQ_KEY2 = process.env.GROQ_API_KEY || process.env.GROQ_KEY;
    const editInstruction = await rewritePromptWithAI(
      `Edit this image: ${userPrompt}. Make the edit clear and specific for Stable Diffusion.`, GROQ_KEY2
    ) || userPrompt;
    
    // 1. Try Cloudflare img2img
    let editedImage = await tryCloudflareImg2Img(sourceImageBase64, editInstruction);
    if (editedImage) {
      return res.status(200).json({ imageUrl: editedImage, provider: 'cloudflare-img2img', model: 'stable-diffusion-v1-5-img2img', promptUsed: editInstruction, latencyMs: Date.now() - startTime });
    }
    
    // 2. Fallback: generate new image based on edit description + original image description
    console.log('[Image] img2img fallback to text2img with edit prompt');
    const fallbackUrl = getPollinationsUrl(editInstruction, null, buildNegativePrompt(userPrompt, false));
    return res.status(200).json({ imageUrl: fallbackUrl, provider: 'pollinations-fallback', model: 'flux', promptUsed: editInstruction, latencyMs: Date.now() - startTime });
  }

  // ── Detect creative/design requests — use design-focused reference search ──
  const isCreativeDesign = /\b(flyer|poster|banner|logo|invitation|card|brochure|infographic|cover|thumbnail|billboard|advertisement|advert|ad design|social media post|instagram post|facebook post|design for|create a flyer|make a flyer|design a logo|business card)\b/i.test(lowerPrompt);

  // AI prompt rewriting (DALL-E style) with reference context
  // For creative designs: search for design style/color inspiration (NOT actual image URLs)
  // For realistic images: search for visual description of the subject
  let referenceSearchQuery = userPrompt;
  if (isCreativeDesign) {
    // Search for design principles, color palettes, style guides — NOT actual images
    // Extract the subject (e.g. "restaurant flyer" → "restaurant branding colors typography style")
    const subject = userPrompt.replace(/\b(flyer|poster|banner|logo|invitation|design|create|make|generate|build)\b/gi, '').trim();
    referenceSearchQuery = `${subject} brand identity color scheme typography design style inspiration`;
  }

  const referenceContext = await searchReferenceImages(referenceSearchQuery);

  // AI prompt rewriting with reference context injected
  let aiRewritten = null;
  if (referenceContext) {
    aiRewritten = await rewritePromptWithAI(userPrompt + '\n\nDESIGN REFERENCE CONTEXT (use for style/color inspiration only, do NOT copy any existing design):\n' + referenceContext, GROQ_KEY);
  } else {
    aiRewritten = await rewritePromptWithAI(userPrompt, GROQ_KEY);
  }
  const finalPrompt = aiRewritten || enhancePrompt(userPrompt);
  const negativePrompt = buildNegativePrompt(userPrompt, isCreativeDesign);
  if (referenceContext) console.log('[Image] Reference context injected:', referenceContext.slice(0, 100));
  console.log('[Image] Raw:', userPrompt.slice(0, 60), '| Final:', finalPrompt.slice(0, 80));

  // Handle visual-orchestrator requests
  if (url.includes('visual-orchestrator')) {
    // Try Cloudflare first, Pollinations only as last resort
    const cfImg = await tryCloudflareFlux(finalPrompt);
    if (cfImg) return res.status(200).json({ ok: true, visual: { imageUrl: cfImg, provider: 'cloudflare', model: 'flux-2-dev', title: userPrompt.slice(0, 60), latencyMs: Date.now() - startTime } });
    const polUrl = getPollinationsUrl(finalPrompt, null, negativePrompt);
    return res.status(200).json({ ok: true, visual: { imageUrl: polUrl, provider: 'pollinations', model: 'flux', title: userPrompt.slice(0, 60), latencyMs: Date.now() - startTime } });
  }

  // Handle video requests (cinematic image placeholder)
  if (url.includes('video')) {
    const videoPrompt = finalPrompt + ', cinematic shot, 16:9 widescreen, film still, dramatic lighting';
    const cfImg = await tryCloudflareFlux(videoPrompt);
    if (cfImg) return res.status(200).json({ outputUrl: cfImg, videoUrl: cfImg, provider: 'cloudflare', model: 'flux-2-dev', latencyMs: Date.now() - startTime });
    const polUrl = getPollinationsUrl(videoPrompt, null, negativePrompt);
    return res.status(200).json({ outputUrl: polUrl, videoUrl: polUrl, provider: 'pollinations', model: 'flux', latencyMs: Date.now() - startTime });
  }

  // ── IMAGE GENERATION WATERFALL ────────────────────────────────────────────
  // PRIMARY: Cloudflare FLUX.2 Dev → Klein 9B → schnell (all tried before falling back)
  // LAST RESORT ONLY: Pollinations (lower quality, used only if ALL Cloudflare models fail)

  let imageData = await tryCloudflareFlux(finalPrompt);
  if (imageData) {
    return res.status(200).json({ imageUrl: imageData, provider: 'cloudflare', model: 'flux-2', promptUsed: finalPrompt, latencyMs: Date.now() - startTime });
  }

  // Cloudflare completely failed (quota exhausted or keys missing) — use StableHorde
  console.warn('[Image] Cloudflare failed — trying StableHorde');
  imageData = await tryStableHorde(finalPrompt);
  if (imageData) {
    return res.status(200).json({ imageUrl: imageData, provider: 'stablehorde', model: 'Realistic_Vision_V5.1', promptUsed: finalPrompt, latencyMs: Date.now() - startTime });
  }

  // Last resort: Pollinations URL (lower quality but always available)
  console.warn('[Image] All quality providers failed — falling back to Pollinations');
  const polUrl = getPollinationsUrl(finalPrompt, bodyObj.seed, negativePrompt);
  return res.status(200).json({ imageUrl: polUrl, provider: 'pollinations', model: 'flux', promptUsed: finalPrompt, latencyMs: Date.now() - startTime });
};
