export const MARKET_STORE_MAP = {
  migros: 'migros',
  bim: 'bim',
  a101: 'a101',
  sok: 'sok',
  carrefour: 'carrefoursa',
};

export const STORE_PRICE_MULTIPLIERS = {
  migros: 1.0,
  bim: 0.89,
  a101: 0.92,
  sok: 0.94,
  carrefoursa: 1.06,
};

const CITY_COORDS = {
  '34': { latitude: 40.988, longitude: 29.029 }, // İstanbul (Kadıköy)
  '06': { latitude: 39.9208, longitude: 32.8541 }, // Ankara
  '35': { latitude: 38.4192, longitude: 27.1287 }, // İzmir
  '16': { latitude: 40.1828, longitude: 29.0665 }, // Bursa
  '07': { latitude: 36.8841, longitude: 30.7056 }, // Antalya
  '01': { latitude: 37.0, longitude: 35.3213 }, // Adana
  '41': { latitude: 40.7654, longitude: 29.9408 }, // Kocaeli
  '42': { latitude: 37.8715, longitude: 32.4846 }, // Konya
  '27': { latitude: 37.0662, longitude: 37.3833 }, // Gaziantep
  '26': { latitude: 39.7767, longitude: 30.5206 }, // Eskişehir
};

export function getTurkishCoordinates(zipCode) {
  const digits = String(zipCode || '').replace(/\D/g, '').slice(0, 5);
  const prefix = digits.slice(0, 2);
  return CITY_COORDS[prefix] || CITY_COORDS['34'];
}

const INGREDIENT_SEARCH_CONFIG = {
  chicken_breast: {
    query: 'piliç bonfile',
    preferredCategories: ['Beyaz Et'],
    excludeWords: ['tatlı', 'oetker', 'puding', 'dondurulmuş', 'nugget', 'pane'],
  },
  chicken_thighs: {
    query: 'piliç but',
    preferredCategories: ['Beyaz Et'],
    excludeWords: ['dondurulmuş'],
  },
  red_curry_paste: {
    query: 'köri',
    preferredCategories: ['Tuz Baharat ve Harçlar', 'Ketçap Mayonez Sos ve Sirkeler'],
    excludeWords: ['noodle', 'cips', 'çorba'],
  },
  coconut_milk: {
    query: 'hindistan cevizi sütü',
    preferredCategories: ['Diğer Süt Ürünleri'],
    excludeWords: ['çikolata', 'gofret'],
  },
  bell_peppers: {
    query: 'kapya biber',
    fallbackQuery: 'biber',
    preferredCategories: ['Sebze'],
    excludeWords: ['salça', 'turşu', 'sos', 'cips'],
  },
  garlic: {
    query: 'sarımsak',
    preferredCategories: ['Sebze'],
    excludeWords: ['toz', 'sos', 'turşu', 'granül', 'cips', 'ekmek'],
  },
  limes: {
    query: 'limon',
    preferredCategories: ['Meyve'],
    excludeWords: ['suyu', 'kolonya', 'sos', 'çay', 'deterjan', 'bulaşık'],
  },
  lemons: {
    query: 'limon',
    preferredCategories: ['Meyve'],
    excludeWords: ['suyu', 'kolonya', 'sos', 'çay', 'deterjan', 'bulaşık'],
  },
  jasmine_rice: {
    query: 'baldo pirinç',
    preferredCategories: ['Bakliyat'],
    excludeWords: ['un', 'sütlaç', 'patlağı'],
  },
  dana_sucuk: {
    query: 'dana sucuk',
    preferredCategories: ['Şarküteri', 'Kırmızı Et'],
    excludeWords: ['yumurta', 'tost'],
  },
  butter_beans: {
    query: 'fasulye konserve',
    preferredCategories: ['Konserve'],
    excludeWords: ['barbunya'],
  },
  baking_potatoes: {
    query: 'patates 1 kg',
    preferredCategories: ['Sebze'],
    excludeWords: ['cips', 'püre', 'nişasta', 'dondurulmuş'],
  },
  crushed_tomatoes: {
    query: 'domates püresi',
    preferredCategories: ['Salça', 'Konserve'],
    excludeWords: ['çorba'],
  },
  parsley: {
    query: 'maydanoz',
    preferredCategories: ['Sebze'],
    excludeWords: ['çay', 'köfte', 'kurusu'],
  },
  romaine_lettuce: {
    query: 'marul',
    preferredCategories: ['Sebze'],
    excludeWords: ['salata sosu'],
  },
  cucumbers: {
    query: 'salatalık',
    preferredCategories: ['Sebze'],
    excludeWords: ['turşu', 'turşusu'],
  },
  cherry_tomatoes: {
    query: 'kokteyl domates',
    fallbackQuery: 'domates salkım',
    preferredCategories: ['Sebze'],
    excludeWords: ['salça', 'kurutulmuş', 'çorba'],
  },
  suzme_yogurt: {
    query: 'süzme yoğurt',
    preferredCategories: ['Yoğurt', 'Diğer Süt Ürünleri'],
    excludeWords: ['meyveli'],
  },
  red_onion: {
    query: 'kuru soğan',
    fallbackQuery: 'soğan',
    preferredCategories: ['Sebze'],
    excludeWords: ['cips', 'toz', 'halkası', 'ekmek'],
  },
  beef_antrikot: {
    query: 'dana biftek',
    fallbackQuery: 'dana kuşbaşı',
    preferredCategories: ['Kırmızı Et'],
    excludeWords: ['pastırma', 'sucuk', 'salam'],
  },
  avocados: {
    query: 'avokado',
    preferredCategories: ['Meyve', 'Sebze'],
    excludeWords: ['krem', 'şampuan', 'sabun'],
  },
  black_beans: {
    query: 'fasulye konserve',
    preferredCategories: ['Konserve'],
    excludeWords: [],
  },
  sweet_corn: {
    query: 'mısır konserve',
    preferredCategories: ['Konserve'],
    excludeWords: ['un', 'cips', 'yağı'],
  },
  rigatoni: {
    query: 'penne makarna',
    preferredCategories: ['Makarna'],
    excludeWords: ['sos'],
  },
  smoked_beef: {
    query: 'dana füme',
    preferredCategories: ['Şarküteri'],
    excludeWords: [],
  },
  cooking_cream: {
    query: 'krema',
    preferredCategories: ['Diğer Süt Ürünleri'],
    excludeWords: ['ekşi', 'şanti', 'çikolata', 'el', 'yüz', 'vücut', 'bisküvi'],
  },
  aged_kasar: {
    query: 'eski kaşar',
    preferredCategories: ['Peynir'],
    excludeWords: [],
  },
  salmon_fillets: {
    query: 'somon',
    preferredCategories: ['Deniz Ürünleri', 'Balık'],
    excludeWords: ['kedi', 'köpek', 'mama'],
  },
  edamame: {
    query: 'bezelye',
    preferredCategories: ['Dondurulmuş', 'Konserve', 'Sebze'],
    excludeWords: [],
  },
  soy_sauce: {
    query: 'soya sosu',
    preferredCategories: ['Ketçap Mayonez Sos ve Sirkeler'],
    excludeWords: [],
  },
  ground_beef: {
    query: 'dana kıyma',
    preferredCategories: ['Kırmızı Et'],
    excludeWords: ['dondurulmuş'],
  },
  lavas: {
    query: 'lavaş',
    preferredCategories: ['Ekmek'],
    excludeWords: ['cips', 'dürüm'],
  },
  bulgur: {
    query: 'pilavlık bulgur',
    preferredCategories: ['Bakliyat'],
    excludeWords: [],
  },
  lamb_cubes: {
    query: 'kuzu kuşbaşı',
    preferredCategories: ['Kırmızı Et'],
    excludeWords: [],
  },
  baby_spinach: {
    query: 'ıspanak',
    preferredCategories: ['Sebze'],
    excludeWords: ['börek', 'makarna', 'çorba'],
  },
  chickpeas: {
    query: 'nohut konserve',
    fallbackQuery: 'nohut',
    preferredCategories: ['Konserve', 'Bakliyat'],
    excludeWords: ['cips', 'leblebi'],
  },
  beyaz_peynir: {
    query: 'beyaz peynir',
    preferredCategories: ['Peynir'],
    excludeWords: ['sos'],
  },
  raw_shrimp: {
    query: 'karides',
    preferredCategories: ['Deniz Ürünleri', 'Balık', 'Dondurulmuş'],
    excludeWords: ['cips', 'kraker'],
  },
  broccoli: {
    query: 'brokoli',
    preferredCategories: ['Sebze'],
    excludeWords: ['çorba'],
  },
  basil_pesto: {
    query: 'fesleğen pesto',
    preferredCategories: ['Ketçap Mayonez Sos ve Sirkeler'],
    excludeWords: ['cips'],
  },
};

export function getSearchPlanForIngredient(spec) {
  const mapped = INGREDIENT_SEARCH_CONFIG[spec.key];
  if (mapped) return mapped;
  const cleanName = String(spec.name || spec.key || '')
    .replace(/\([^)]*\)/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .join(' ');
  return {
    query: cleanName,
    preferredCategories: [],
    excludeWords: ['cips', 'mama', 'şampuan', 'deterjan'],
  };
}

export function parsePackMeasure(rawText) {
  const text = String(rawText || '').toLowerCase().replace(',', '.');
  const kgMatch = text.match(/(\d+(?:\.\d+)?)\s*kg\b/);
  if (kgMatch) {
    return { amount: Number(kgMatch[1]) * 1000, kind: 'weight' };
  }
  const grMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:gr|g)\b/);
  if (grMatch) {
    return { amount: Number(grMatch[1]), kind: 'weight' };
  }
  const ltMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:lt|l)\b/);
  if (ltMatch) {
    return { amount: Number(ltMatch[1]) * 1000, kind: 'volume' };
  }
  const mlMatch = text.match(/(\d+(?:\.\d+)?)\s*ml\b/);
  if (mlMatch) {
    return { amount: Number(mlMatch[1]), kind: 'volume' };
  }
  const countMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:adet|demet|baş|kangal)\b/);
  if (countMatch) {
    return { amount: Number(countMatch[1]), kind: 'count' };
  }
  return null;
}

export function normalizeDepotPriceToPack(depot, itemMeasure, targetPackUnit, ingredientKey) {
  const rawPrice = Number(depot?.price);
  if (!Number.isFinite(rawPrice) || rawPrice <= 0) return null;

  const targetMeasure = parsePackMeasure(targetPackUnit);
  if (!targetMeasure || !itemMeasure) {
    return Number(rawPrice.toFixed(2));
  }

  if (targetMeasure.kind === itemMeasure.kind && itemMeasure.amount > 0) {
    // Handle produce sold per kg when our recipe buys a 1-count piece or head
    const ratio = targetMeasure.amount / itemMeasure.amount;
    if (ratio >= 0.05 && ratio <= 4) {
      return Number((rawPrice * ratio).toFixed(2));
    }
  }

  // Produce conversions: 1 adet lemon ~125g, 1 adet avocado ~180g, 1 baş garlic ~55g
  if (targetMeasure.kind === 'count' && itemMeasure.kind === 'weight' && itemMeasure.amount > 0) {
    let approxGramsPerUnit = 150;
    if (ingredientKey === 'garlic') approxGramsPerUnit = 55;
    if (ingredientKey === 'limes' || ingredientKey === 'lemons') approxGramsPerUnit = 125;
    if (ingredientKey === 'avocados') approxGramsPerUnit = 180;
    if (ingredientKey === 'broccoli') approxGramsPerUnit = 400;
    const scaled = rawPrice * ((targetMeasure.amount * approxGramsPerUnit) / itemMeasure.amount);
    return Number(Math.max(2, scaled).toFixed(2));
  }

  return Number(rawPrice.toFixed(2));
}

/**
 * @param {unknown[]} content
 * @param {{ key: string; name: string; packUnit: string; fallbackPrice?: number }} spec
 * @param {{ query: string; fallbackQuery?: string; preferredCategories?: string[]; excludeWords?: string[] }} searchPlan
 * @returns {{ prices: Partial<Record<'migros' | 'bim' | 'a101' | 'sok' | 'carrefoursa', number>>; matchedTitle: string | null; indexTime: string | null }}
 */
export function selectBestStorePricesForItem(content, spec, searchPlan) {
  if (!Array.isArray(content) || content.length === 0) {
    return { prices: {}, matchedTitle: null, indexTime: null };
  }

  const excludeWords = (searchPlan.excludeWords || []).map((w) => w.toLowerCase());
  const preferredCats = new Set((searchPlan.preferredCategories || []).map((c) => c.toLowerCase()));

  const filtered = content.filter((item) => {
    const title = String(item?.title || '').toLowerCase();
    if (!title) return false;
    return !excludeWords.some((bad) => title.includes(bad));
  });

  const catMatched =
    preferredCats.size > 0
      ? filtered.filter((item) => {
          const mc = String(item?.main_category || '').toLowerCase();
          return preferredCats.has(mc);
        })
      : [];

  const pool = catMatched.length > 0 ? catMatched : filtered;
  if (pool.length === 0) {
    return { prices: {}, matchedTitle: null, indexTime: null };
  }

  const targetMeasure = parsePackMeasure(spec.packUnit);
  const storeBest = {};
  let matchedTitle = null;
  let latestIndexTime = null;

  for (const product of pool) {
    const itemMeasure = parsePackMeasure(
      product?.refinedVolumeOrWeight || product?.title || ''
    );
    const depots = Array.isArray(product?.productDepotInfoList)
      ? product.productDepotInfoList
      : [];

    for (const depot of depots) {
      const storeId = MARKET_STORE_MAP[String(depot?.marketAdi || '').toLowerCase()];
      if (!storeId) continue;

      const normalized = normalizeDepotPriceToPack(
        depot,
        itemMeasure,
        spec.packUnit,
        spec.key
      );
      if (!normalized || normalized < 1 || normalized > 25000) continue;

      // Score candidate closeness to target pack size, preferring exact/small packs over 5kg bulk
      let sizePenalty = 0;
      if (targetMeasure && itemMeasure && targetMeasure.kind === itemMeasure.kind) {
        const ratio = Math.max(
          itemMeasure.amount / targetMeasure.amount,
          targetMeasure.amount / itemMeasure.amount
        );
        sizePenalty = Math.abs(ratio - 1);
      }

      const existing = storeBest[storeId];
      if (!existing || sizePenalty < existing.sizePenalty - 0.1 || (Math.abs(sizePenalty - existing.sizePenalty) <= 0.1 && normalized < existing.price)) {
        storeBest[storeId] = {
          price: normalized,
          sizePenalty,
          title: product.title,
          indexTime: depot.indexTime || null,
        };
      }
    }
  }

  const prices = {};
  for (const [storeId, info] of Object.entries(storeBest)) {
    prices[storeId] = info.price;
    if (!matchedTitle) matchedTitle = info.title;
    if (!latestIndexTime && info.indexTime) latestIndexTime = info.indexTime;
  }

  // If at least one supermarket returned a real live price for this ingredient,
  // estimate any missing chain's price proportionally from the live anchor so
  // store-to-store basket comparison remains apples-to-apples on live market data.
  const matchedStores = Object.keys(prices);
  if (matchedStores.length > 0 && matchedStores.length < 5) {
    const anchorStore = matchedStores[0];
    const anchorMult = STORE_PRICE_MULTIPLIERS[anchorStore] || 1.0;
    const baseLive = prices[anchorStore] / anchorMult;
    for (const [storeId, mult] of Object.entries(STORE_PRICE_MULTIPLIERS)) {
      if (prices[storeId] === undefined) {
        prices[storeId] = Number((baseLive * mult).toFixed(2));
      }
    }
  }

  return { prices, matchedTitle, indexTime: latestIndexTime };
}
