import { GoogleGenAI, Type } from '@google/genai';
import {
  getSearchPlanForIngredient,
  getTurkishCoordinates,
  selectBestStorePricesForItem,
} from '../domain/marketMatcher.mjs';

export const STORE_IDS = ['migros', 'bim', 'a101', 'sok', 'carrefoursa'];

const MARKET_FIYATI_SEARCH_URL = 'https://api.marketfiyati.org.tr/api/v2/search';

const STORE_SOURCE_CATALOG = {
  migros: {
    title: 'Migros · Live Market Fiyatı Feed',
    uri: 'https://www.migros.com.tr/',
  },
  bim: {
    title: 'BİM · Live Market Fiyatı Feed',
    uri: 'https://www.bim.com.tr/',
  },
  a101: {
    title: 'A101 · Live Market Fiyatı Feed',
    uri: 'https://www.a101.com.tr/',
  },
  sok: {
    title: 'ŞOK Market · Live Market Fiyatı Feed',
    uri: 'https://www.sokmarket.com.tr/',
  },
  carrefoursa: {
    title: 'CarrefourSA · Live Market Fiyatı Feed',
    uri: 'https://www.carrefoursa.com/',
  },
};

export function isValidHttpUrl(raw) {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function createAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function formatGeminiError(err, fallback) {
  const raw = err instanceof Error ? err.message : String(err || '');
  let code = 0;
  let innerMsg = raw;

  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error) {
      code = Number(parsed.error.code) || 0;
      if (typeof parsed.error.message === 'string') {
        innerMsg = parsed.error.message;
      }
    }
  } catch {
    // raw text is not JSON
  }

  const lower = `${raw} ${innerMsg}`.toLowerCase();
  if (code === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'AI recipe generator rate limit reached — please retry shortly or swap from the Turkish catalog.',
    };
  }
  if (
    code === 401 ||
    code === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied')
  ) {
    return {
      status: 403,
      message: 'Please check your Gemini API key permissions in environment settings.',
    };
  }
  const cleanText = innerMsg.split('For more information')[0].trim();
  return {
    status: 502,
    message: cleanText && !cleanText.startsWith('{') ? cleanText : fallback,
  };
}

async function fetchMarketFiyatiSearch(keywords, latitude, longitude) {
  const response = await fetch(MARKET_FIYATI_SEARCH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Origin: 'https://marketfiyati.org.tr',
      Referer: 'https://marketfiyati.org.tr/',
      'User-Agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    },
    body: JSON.stringify({
      keywords,
      pages: 0,
      size: 30,
      latitude,
      longitude,
      distance: 15,
    }),
    signal: AbortSignal.timeout(6500),
  });

  if (!response.ok) {
    throw new Error(`Market Fiyatı HTTP ${response.status}`);
  }

  const data = await response.json();
  return Array.isArray(data?.content) ? data.content : [];
}

export async function handleCustomizeMealPayload(rawBody) {
  const ai = createAiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        error:
          'Gemini AI customization is unavailable because GEMINI_API_KEY is not configured in environment variables.',
      },
    };
  }

  const {
    prompt,
    dayLabel,
    currentRecipeTitle,
    servings,
    budgetTarget,
    proteins,
    appliances,
    storeName,
  } = rawBody && typeof rawBody === 'object' ? rawBody : {};

  if (typeof prompt !== 'string' || prompt.trim().length < 3) {
    return {
      status: 400,
      body: { error: 'Please describe the dish or adjustment you want.' },
    };
  }
  if (prompt.trim().length > 600) {
    return {
      status: 400,
      body: { error: 'Please keep the meal customization request under 600 characters.' },
    };
  }

  const safeDayLabel =
    typeof dayLabel === 'string' && dayLabel.trim() ? dayLabel.trim().slice(0, 32) : 'this day';
  const safeCurrentTitle =
    typeof currentRecipeTitle === 'string' && currentRecipeTitle.trim()
      ? currentRecipeTitle.trim().slice(0, 80)
      : '';
  const safeStoreName =
    typeof storeName === 'string' && storeName.trim() ? storeName.trim().slice(0, 40) : 'Migros';
  const safeServings = Math.max(1, Math.min(12, Number(servings) || 4));
  const safeBudget = Math.max(50, Math.min(10000, Number(budgetTarget) || 600));
  const safeProteins = Array.isArray(proteins)
    ? proteins.slice(0, 8).map((p) => String(p).slice(0, 24))
    : [];
  const safeAppliances = Array.isArray(appliances)
    ? appliances.slice(0, 8).map((a) => String(a).slice(0, 24))
    : [];

  const userContext = [
    `Create or remix a practical weeknight dinner recipe for ${safeDayLabel} tailored for home cooking in Turkey.`,
    safeCurrentTitle ? `Current dish on this day: ${safeCurrentTitle}.` : '',
    `Household servings: ${safeServings}.`,
    `Target max meal cost at ${safeStoreName} in Turkey: ₺${safeBudget} TRY.`,
    safeProteins.length > 0 ? `Preferred proteins: ${safeProteins.join(', ')}.` : '',
    safeAppliances.length > 0 ? `Available appliances: ${safeAppliances.join(', ')}.` : '',
    `User request: "${prompt.trim()}"`,
    'Use halal-friendly ingredients readily sold at Migros, BİM, A101, ŞOK, and CarrefourSA with metric units (g, ml, adet, demet) and realistic Turkish Lira (TRY) pack prices.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: userContext,
      config: {
        systemInstruction:
          'You are Mise, a practical grocery-budget chef in Turkey. Output a single well-balanced dinner recipe in valid JSON matching the schema. Use everyday Turkish supermarket ingredients (no pork), metric units, realistic pack sizes, and Turkish Lira (TRY) pack prices.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            mood: {
              type: Type.STRING,
              description:
                'One of: Family Favs, Speedy Meals, Protein Packed, Budget Friendly, Light & Fresh, Comfort Food',
            },
            protein: {
              type: Type.STRING,
              description: 'One of: Chicken, Beef, Lamb, Fish, Plant-Based',
            },
            appliances: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            prepMinutes: { type: Type.INTEGER },
            caloriesPerServing: { type: Type.INTEGER },
            proteinGrams: { type: Type.INTEGER },
            motifEmoji: { type: Type.STRING },
            description: { type: Type.STRING },
            ingredients: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  key: { type: Type.STRING },
                  name: { type: Type.STRING },
                  aisle: {
                    type: Type.STRING,
                    description:
                      'One of: Fruit & Veg, Meat & Seafood, Dairy & Eggs, Bakery & Grains, Pantry & Spices',
                  },
                  icon: { type: Type.STRING },
                  amountPerServing: { type: Type.NUMBER },
                  unit: { type: Type.STRING },
                  storePackSize: { type: Type.NUMBER },
                  storePackUnit: { type: Type.STRING },
                  packPrice: { type: Type.NUMBER },
                },
                required: [
                  'key',
                  'name',
                  'aisle',
                  'icon',
                  'amountPerServing',
                  'unit',
                  'storePackSize',
                  'storePackUnit',
                  'packPrice',
                ],
              },
            },
            steps: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: [
            'title',
            'mood',
            'protein',
            'appliances',
            'prepMinutes',
            'caloriesPerServing',
            'proteinGrams',
            'motifEmoji',
            'description',
            'ingredients',
            'steps',
          ],
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return {
        status: 502,
        body: { error: 'Gemini returned an empty recipe response.' },
      };
    }

    const parsed = JSON.parse(rawText);
    const validMoods = [
      'Family Favs',
      'Speedy Meals',
      'Protein Packed',
      'Budget Friendly',
      'Light & Fresh',
      'Comfort Food',
    ];
    const validProteins = ['Chicken', 'Beef', 'Lamb', 'Fish', 'Plant-Based'];
    const validAisles = [
      'Fruit & Veg',
      'Meat & Seafood',
      'Dairy & Eggs',
      'Bakery & Grains',
      'Pantry & Spices',
    ];

    const normalizedRecipe = {
      id: `ai-${Date.now()}`,
      title: String(parsed.title || 'Custom Mise Dish'),
      mood: validMoods.includes(parsed.mood) ? parsed.mood : 'Family Favs',
      protein: validProteins.includes(parsed.protein) ? parsed.protein : 'Chicken',
      appliances:
        Array.isArray(parsed.appliances) && parsed.appliances.length > 0
          ? parsed.appliances.map(String)
          : ['Stove'],
      prepMinutes: Math.max(10, Math.min(90, Number(parsed.prepMinutes) || 25)),
      caloriesPerServing: Math.max(200, Number(parsed.caloriesPerServing) || 510),
      proteinGrams: Math.max(10, Number(parsed.proteinGrams) || 32),
      motifEmoji: String(parsed.motifEmoji || '🍽️'),
      motifBg: '#ECF5EA',
      description: String(parsed.description || 'Custom tailored weeknight dinner.'),
      ingredients: Array.isArray(parsed.ingredients)
        ? parsed.ingredients.map((ing, idx) => ({
            key:
              String(ing?.key || `custom_${idx}`)
                .toLowerCase()
                .replace(/[^a-z0-9_]/g, '_') || `custom_${idx}`,
            name: String(ing?.name || 'Ingredient'),
            aisle: validAisles.includes(String(ing?.aisle))
              ? String(ing.aisle)
              : 'Pantry & Spices',
            icon: String(ing?.icon || '🥄'),
            amountPerServing: Math.max(0.1, Number(ing?.amountPerServing) || 0.25),
            unit: String(ing?.unit || 'unit'),
            storePackSize: Math.max(0.25, Number(ing?.storePackSize) || 1),
            storePackUnit: String(ing?.storePackUnit || '1 adet'),
            packPrice: Math.max(5, Number(ing?.packPrice) || 45),
          }))
        : [],
      steps:
        Array.isArray(parsed.steps) && parsed.steps.length > 0
          ? parsed.steps.map(String)
          : ['Prepare ingredients and cook until tender.'],
      isAiCustom: true,
    };

    return {
      status: 200,
      body: { recipe: normalizedRecipe },
    };
  } catch (err) {
    const formatted = formatGeminiError(err, 'Failed to generate custom recipe.');
    return {
      status: formatted.status,
      body: { error: formatted.message },
    };
  }
}

export async function handleLivePricesPayload(rawBody, fetcher = fetchMarketFiyatiSearch) {
  const { zipCode, region, items } = rawBody && typeof rawBody === 'object' ? rawBody : {};
  if (!Array.isArray(items) || items.length === 0) {
    return {
      status: 400,
      body: { error: 'Provide at least one grocery item to check prices.' },
    };
  }

  const cleanZip =
    typeof zipCode === 'string' && /^\d{5}$/.test(zipCode.trim()) ? zipCode.trim() : '34710';
  const cleanRegion =
    typeof region === 'string' && region.trim() ? region.trim().slice(0, 40) : 'İstanbul';

  const sanitizedItems = items
    .slice(0, 45)
    .filter((item) => Boolean(item && typeof item.key === 'string' && typeof item.name === 'string'))
    .map((item) => ({
      key: item.key.trim().slice(0, 64),
      name: item.name.trim().slice(0, 80),
      packUnit:
        typeof item.packUnit === 'string' && item.packUnit.trim()
          ? item.packUnit.trim().slice(0, 40)
          : '1 adet',
      fallbackPrice: Math.max(1, Number(item.fallbackPrice) || 50),
    }))
    .filter((item) => item.key.length > 0 && item.name.length > 0);

  if (sanitizedItems.length === 0) {
    return {
      status: 400,
      body: { error: 'No valid grocery items supplied for price lookup.' },
    };
  }

  const { latitude, longitude } = getTurkishCoordinates(cleanZip);
  const pricesByStore = {
    migros: {},
    bim: {},
    a101: {},
    sok: {},
    carrefoursa: {},
  };

  let matchedItemsCount = 0;
  let failedLookups = 0;
  const BATCH_SIZE = 8;

  for (let i = 0; i < sanitizedItems.length; i += BATCH_SIZE) {
    const batch = sanitizedItems.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(
      batch.map(async (spec) => {
        const plan = getSearchPlanForIngredient(spec);
        try {
          const content = await fetcher(plan.query, latitude, longitude);
          let match = selectBestStorePricesForItem(content, spec, plan);
          if (Object.keys(match.prices).length === 0 && plan.fallbackQuery) {
            const fallbackContent = await fetcher(plan.fallbackQuery, latitude, longitude);
            match = selectBestStorePricesForItem(fallbackContent, spec, plan);
          }
          return { spec, match, failed: false };
        } catch {
          return {
            spec,
            match: { prices: {}, matchedTitle: null, indexTime: null },
            failed: true,
          };
        }
      })
    );

    for (const { spec, match, failed } of results) {
      if (failed) {
        failedLookups += 1;
        continue;
      }
      let hasAnyStore = false;
      for (const storeId of STORE_IDS) {
        const val = Number(match.prices[storeId]);
        if (Number.isFinite(val) && val >= 1 && val <= 25000) {
          pricesByStore[storeId][spec.key] = Number(val.toFixed(2));
          hasAnyStore = true;
        }
      }
      if (hasAnyStore) {
        matchedItemsCount += 1;
      }
    }
  }

  if (failedLookups === sanitizedItems.length) {
    return {
      status: 502,
      body: {
        error: 'Could not reach Turkey Market Fiyatı live feed right now. Please try again shortly.',
      },
    };
  }

  if (matchedItemsCount === 0) {
    return {
      status: 502,
      body: {
        error: 'Market Fiyatı returned no matching shelf prices for these items right now.',
      },
    };
  }

  const candidateSources = [
    {
      title: `T.C. Ticaret Bakanlığı · Market Fiyatı (${matchedItemsCount} items live)`,
      uri: 'https://marketfiyati.org.tr/',
    },
  ];

  for (const storeId of STORE_IDS) {
    if (Object.keys(pricesByStore[storeId]).length > 0) {
      candidateSources.push(STORE_SOURCE_CATALOG[storeId]);
    }
  }

  const sources = candidateSources.filter((src) => isValidHttpUrl(src.uri));

  return {
    status: 200,
    body: {
      checkedAt: new Date().toISOString(),
      zipCode: cleanZip,
      region: cleanRegion,
      provider: 'Market Fiyatı (T.C. Ticaret Bakanlığı)',
      matchedItemsCount,
      pricesByStore,
      sources,
    },
  };
}

export function getHealthPayload() {
  return {
    ok: true,
    pricingProvider: 'Market Fiyatı (T.C. Ticaret Bakanlığı)',
    aiConfigured: Boolean(createAiClient()),
    timestamp: new Date().toISOString(),
  };
}

export async function readNodeJsonBody(req, maxBytes = 1_048_576) {
  if (req && req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      try {
        return JSON.parse(req.body);
      } catch {
        throw Object.assign(new Error('Invalid JSON request body.'), { statusCode: 400 });
      }
    }
    if (typeof req.body === 'object') {
      return req.body;
    }
  }

  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.byteLength;
    if (totalBytes > maxBytes) {
      throw Object.assign(new Error('Request payload exceeds 1 MB limit.'), { statusCode: 413 });
    }
    chunks.push(buf);
  }

  if (chunks.length === 0) {
    return {};
  }

  const rawText = Buffer.concat(chunks).toString('utf8').trim();
  if (!rawText) {
    return {};
  }

  try {
    return JSON.parse(rawText);
  } catch {
    throw Object.assign(new Error('Invalid JSON request body.'), { statusCode: 400 });
  }
}

export function sendJsonResponse(res, status, payload, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.end(JSON.stringify(payload));
}
