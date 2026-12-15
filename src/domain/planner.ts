import { BASE_STORES, DAY_ORDER, RECIPE_CATALOG } from './recipes';
import {
  AisleCategory,
  CustomGroceryInput,
  DayKey,
  GroceryListItem,
  LiveMarketPriceMap,
  Recipe,
  StoreComparisonSummary,
  StoreId,
  StoreProfile,
  UserPreferences,
  WeeklyPlan,
} from './types';

const AISLE_ORDER: AisleCategory[] = [
  'Fruit & Veg',
  'Meat & Seafood',
  'Dairy & Eggs',
  'Bakery & Grains',
  'Pantry & Spices',
  'Custom Items',
];

const INVARIANT_UNITS = new Set([
  'g',
  'kg',
  'ml',
  'l',
  'L',
  'tbsp',
  'tsp',
  'adet',
  'demet',
  'paket',
  'kutu',
  'kavanoz',
  'diş',
  'baş',
]);

export function formatTry(amount: number): string {
  return `₺${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatTryWhole(amount: number): string {
  return `₺${Math.round(amount).toLocaleString('en-US')}`;
}

export function getTurkishRegionLabel(zipCode: string): string {
  const digits = zipCode.replace(/\D/g, '').slice(0, 5);
  if (digits.length < 2) return 'Türkiye';
  const prefix = digits.slice(0, 2);
  switch (prefix) {
    case '34':
      return 'İstanbul';
    case '06':
      return 'Ankara';
    case '35':
      return 'İzmir';
    case '16':
      return 'Bursa';
    case '07':
      return 'Antalya';
    case '01':
      return 'Adana';
    case '41':
      return 'Kocaeli';
    case '42':
      return 'Konya';
    case '27':
      return 'Gaziantep';
    case '26':
      return 'Eskişehir';
    default:
      return 'Türkiye';
  }
}

export function getStoreById(storeId: StoreId): StoreProfile {
  return BASE_STORES.find((s) => s.id === storeId) ?? BASE_STORES[0];
}

export function getNearbyStores(zipCode: string): StoreProfile[] {
  const cleaned = zipCode.replace(/\D/g, '').slice(0, 5) || '34710';
  const seed = cleaned.split('').reduce((acc, ch) => acc + Number(ch), 0);
  return BASE_STORES.map((store, idx) => ({
    ...store,
    distanceKm: Number((store.distanceKm + ((seed + idx) % 4) * 0.2).toFixed(1)),
  }));
}

export function resolveIngredientPackPrice(
  ingredientKey: string,
  fallbackPackPrice: number,
  storeId: StoreId,
  livePrices?: LiveMarketPriceMap
): number {
  const live = livePrices?.[storeId]?.[ingredientKey];
  if (typeof live === 'number' && Number.isFinite(live) && live > 0) {
    return Number(live.toFixed(2));
  }
  const store = getStoreById(storeId);
  return Number((fallbackPackPrice * store.priceMultiplier).toFixed(2));
}

export function collectIngredientSpecsForPricing(
  dayAssignments: Partial<Record<DayKey, Recipe>>,
  catalog: Recipe[] = RECIPE_CATALOG
): { key: string; name: string; packUnit: string; fallbackPrice: number }[] {
  const seen = new Map<
    string,
    { key: string; name: string; packUnit: string; fallbackPrice: number }
  >();
  for (const day of DAY_ORDER) {
    const recipe = dayAssignments[day.key];
    if (!recipe) continue;
    for (const ing of recipe.ingredients) {
      if (!seen.has(ing.key)) {
        seen.set(ing.key, {
          key: ing.key,
          name: ing.name,
          packUnit: ing.storePackUnit,
          fallbackPrice: ing.packPrice,
        });
      }
    }
  }
  for (const recipe of catalog) {
    if (seen.size >= 45) break;
    for (const ing of recipe.ingredients) {
      if (seen.size >= 45) break;
      if (!seen.has(ing.key)) {
        seen.set(ing.key, {
          key: ing.key,
          name: ing.name,
          packUnit: ing.storePackUnit,
          fallbackPrice: ing.packPrice,
        });
      }
    }
  }
  return Array.from(seen.values());
}

export function calculateMealCost(
  recipe: Recipe,
  servings: number,
  storeId: StoreId,
  livePrices?: LiveMarketPriceMap
): number {
  const safeServings = Math.max(1, servings);
  const totalCost = recipe.ingredients.reduce((sum, ing) => {
    const needed = ing.amountPerServing * safeServings;
    const packsNeeded = Math.max(needed / ing.storePackSize, 0.25);
    const effectivePackPrice = resolveIngredientPackPrice(
      ing.key,
      ing.packPrice,
      storeId,
      livePrices
    );
    return sum + packsNeeded * effectivePackPrice;
  }, 0);
  return Number(totalCost.toFixed(2));
}

export function scoreRecipeForPreferences(
  recipe: Recipe,
  prefs: UserPreferences,
  livePrices?: LiveMarketPriceMap
): number {
  let score = 0;

  if (prefs.proteins.length === 0 || prefs.proteins.includes(recipe.protein)) {
    score += 40;
  } else {
    score -= 30;
  }

  if (prefs.moods.includes(recipe.mood)) {
    score += 25;
  }

  const hasAppliance =
    prefs.appliances.length === 0 ||
    recipe.appliances.some((a) => prefs.appliances.includes(a));
  if (hasAppliance) {
    score += 20;
  } else {
    score -= 40;
  }

  const mealCost = calculateMealCost(
    recipe,
    prefs.servings,
    prefs.selectedStoreId,
    livePrices
  );
  const targetPerMeal = prefs.weeklyBudget / Math.max(1, prefs.cookingDays.length);
  if (mealCost <= targetPerMeal * 1.15) {
    score += 15;
  } else {
    score -= Math.min(25, Math.round((mealCost - targetPerMeal) * 0.08));
  }

  if (recipe.imageUrl) {
    score += 6;
  }

  return score;
}

export function pluralizeUnit(unit: string, amount: number): string {
  if (INVARIANT_UNITS.has(unit)) return unit;
  if (amount <= 1) return unit;
  if (unit.endsWith('s')) return unit;
  if (unit === 'potato' || unit === 'tomato') return `${unit}es`;
  if (unit === 'bunch' || unit === 'box') return `${unit}es`;
  return `${unit}s`;
}

export function consolidateGroceryList(
  dayAssignments: Partial<Record<DayKey, Recipe>>,
  servings: number,
  storeId: StoreId,
  customGroceries: CustomGroceryInput[] = [],
  checkedKeys: string[] = [],
  livePrices?: LiveMarketPriceMap
): GroceryListItem[] {
  const store = getStoreById(storeId);
  const safeServings = Math.max(1, servings);
  const checkedSet = new Set(checkedKeys);

  interface Bucket {
    key: string;
    name: string;
    aisle: AisleCategory;
    icon: string;
    neededAmount: number;
    neededUnit: string;
    storePackSize: number;
    storePackUnit: string;
    packPrice: number;
    usedInDays: DayKey[];
  }

  const buckets = new Map<string, Bucket>();

  for (const day of DAY_ORDER) {
    const recipe = dayAssignments[day.key];
    if (!recipe) continue;

    for (const ing of recipe.ingredients) {
      const existing = buckets.get(ing.key);
      const addedAmount = ing.amountPerServing * safeServings;
      if (existing) {
        existing.neededAmount += addedAmount;
        if (!existing.usedInDays.includes(day.key)) {
          existing.usedInDays.push(day.key);
        }
      } else {
        buckets.set(ing.key, {
          key: ing.key,
          name: ing.name,
          aisle: ing.aisle,
          icon: ing.icon,
          neededAmount: addedAmount,
          neededUnit: ing.unit,
          storePackSize: ing.storePackSize,
          storePackUnit: ing.storePackUnit,
          packPrice: ing.packPrice,
          usedInDays: [day.key],
        });
      }
    }
  }

  const items: GroceryListItem[] = [];

  for (const bucket of buckets.values()) {
    const roundedNeeded = Number(bucket.neededAmount.toFixed(1));
    const displayAmount = Number.isInteger(roundedNeeded)
      ? String(roundedNeeded)
      : String(roundedNeeded);
    const unitLabel = pluralizeUnit(bucket.neededUnit, roundedNeeded);
    const neededLabel = `(${displayAmount} ${unitLabel} needed)`;

    const packCount = Math.max(1, Math.ceil(bucket.neededAmount / bucket.storePackSize));
    const packLabel =
      packCount === 1
        ? bucket.storePackUnit
        : `${packCount} × ${bucket.storePackUnit}`;

    const effectivePackPrice = resolveIngredientPackPrice(
      bucket.key,
      bucket.packPrice,
      storeId,
      livePrices
    );
    const estimatedPrice = Number((packCount * effectivePackPrice).toFixed(2));

    items.push({
      ingredientKey: bucket.key,
      name: bucket.name,
      aisle: bucket.aisle,
      icon: bucket.icon,
      neededAmount: roundedNeeded,
      neededUnit: bucket.neededUnit,
      neededLabel,
      packCount,
      packLabel,
      estimatedPrice,
      checked: checkedSet.has(bucket.key),
      isCustom: false,
      usedInDays: bucket.usedInDays,
    });
  }

  for (const custom of customGroceries) {
    items.push({
      ingredientKey: custom.id,
      name: custom.name,
      aisle: custom.aisle ?? 'Custom Items',
      icon: '🛒',
      neededAmount: 1,
      neededUnit: 'adet',
      neededLabel: custom.quantityLabel ? `(${custom.quantityLabel})` : '(ek ürün)',
      packCount: 1,
      packLabel: custom.quantityLabel || '1 adet',
      estimatedPrice: Number((custom.estimatedPrice * store.priceMultiplier).toFixed(2)),
      checked: checkedSet.has(custom.id),
      isCustom: true,
      usedInDays: [],
    });
  }

  return items.sort((a, b) => {
    const aisleDiff = AISLE_ORDER.indexOf(a.aisle) - AISLE_ORDER.indexOf(b.aisle);
    if (aisleDiff !== 0) return aisleDiff;
    return a.name.localeCompare(b.name);
  });
}

export function calculatePlanTotalCost(
  dayAssignments: Partial<Record<DayKey, Recipe>>,
  servings: number,
  storeId: StoreId,
  customGroceries: CustomGroceryInput[] = [],
  livePrices?: LiveMarketPriceMap
): number {
  const items = consolidateGroceryList(
    dayAssignments,
    servings,
    storeId,
    customGroceries,
    [],
    livePrices
  );
  const sum = items.reduce((acc, item) => acc + item.estimatedPrice, 0);
  return Number(sum.toFixed(2));
}

export function generateWeeklyPlan(
  prefs: UserPreferences,
  catalog: Recipe[] = RECIPE_CATALOG,
  existingCustomGroceries: CustomGroceryInput[] = [],
  livePrices?: LiveMarketPriceMap
): WeeklyPlan {
  const activeDays = DAY_ORDER.map((d) => d.key).filter((k) =>
    prefs.cookingDays.includes(k)
  );

  const ranked = [...catalog]
    .map((recipe) => ({
      recipe,
      score: scoreRecipeForPreferences(recipe, prefs, livePrices),
      cost: calculateMealCost(recipe, prefs.servings, prefs.selectedStoreId, livePrices),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.cost - b.cost;
    });

  const dayAssignments: Partial<Record<DayKey, Recipe>> = {};
  const usedIds = new Set<string>();

  for (const dayKey of activeDays) {
    let pick = ranked.find((entry) => !usedIds.has(entry.recipe.id));
    if (!pick) {
      pick = ranked[0];
    }
    if (pick) {
      dayAssignments[dayKey] = pick.recipe;
      usedIds.add(pick.recipe.id);
    }
  }

  let currentTotal = calculatePlanTotalCost(
    dayAssignments,
    prefs.servings,
    prefs.selectedStoreId,
    existingCustomGroceries,
    livePrices
  );

  if (currentTotal > prefs.weeklyBudget && activeDays.length > 0) {
    const cheapPool = [...catalog]
      .filter((r) => !usedIds.has(r.id))
      .sort(
        (a, b) =>
          calculateMealCost(a, prefs.servings, prefs.selectedStoreId, livePrices) -
          calculateMealCost(b, prefs.servings, prefs.selectedStoreId, livePrices)
      );

    for (const cheaper of cheapPool) {
      if (currentTotal <= prefs.weeklyBudget) break;
      let priciestDay: DayKey | null = null;
      let highestCost = -1;
      for (const dayKey of activeDays) {
        const assigned = dayAssignments[dayKey];
        if (!assigned) continue;
        const c = calculateMealCost(
          assigned,
          prefs.servings,
          prefs.selectedStoreId,
          livePrices
        );
        if (c > highestCost) {
          highestCost = c;
          priciestDay = dayKey;
        }
      }
      if (!priciestDay) break;
      const replacementCost = calculateMealCost(
        cheaper,
        prefs.servings,
        prefs.selectedStoreId,
        livePrices
      );
      if (replacementCost < highestCost) {
        dayAssignments[priciestDay] = cheaper;
        usedIds.add(cheaper.id);
        currentTotal = calculatePlanTotalCost(
          dayAssignments,
          prefs.servings,
          prefs.selectedStoreId,
          existingCustomGroceries,
          livePrices
        );
      } else {
        break;
      }
    }
  }

  return {
    id: `plan-${Date.now()}`,
    createdAt: new Date().toISOString(),
    storeId: prefs.selectedStoreId,
    dayAssignments,
    estimatedTotalCost: currentTotal,
    customGroceries: existingCustomGroceries,
    checkedKeys: [],
  };
}

export function pickSwapRecipe(
  current: Recipe | undefined,
  dayAssignments: Partial<Record<DayKey, Recipe>>,
  prefs: UserPreferences,
  catalog: Recipe[] = RECIPE_CATALOG
): Recipe {
  const usedIds = new Set(
    Object.values(dayAssignments)
      .filter((r): r is Recipe => Boolean(r))
      .map((r) => r.id)
  );
  const matchesProtein = (r: Recipe) =>
    prefs.proteins.length === 0 || prefs.proteins.includes(r.protein);
  const matchesAppliance = (r: Recipe) =>
    prefs.appliances.length === 0 ||
    r.appliances.some((a) => prefs.appliances.includes(a));

  const others = catalog.filter((r) => r.id !== current?.id);
  const bothMatch = others.filter((r) => matchesProtein(r) && matchesAppliance(r));
  const proteinMatch = others.filter(matchesProtein);
  const applianceMatch = others.filter(matchesAppliance);

  const pool =
    bothMatch.length > 0
      ? bothMatch
      : proteinMatch.length > 0
        ? proteinMatch
        : applianceMatch.length > 0
          ? applianceMatch
          : others.length > 0
            ? others
            : catalog;

  const unused = pool.find((r) => !usedIds.has(r.id));
  if (unused) return unused;

  const currentIndex = pool.findIndex((r) => r.id === current?.id);
  return pool[(currentIndex + 1) % pool.length] ?? catalog[0];
}

export function buildStoreComparison(
  dayAssignments: Partial<Record<DayKey, Recipe>>,
  servings: number,
  weeklyBudget: number,
  customGroceries: CustomGroceryInput[] = [],
  livePrices?: LiveMarketPriceMap
): StoreComparisonSummary[] {
  return BASE_STORES.map((store) => {
    const items = consolidateGroceryList(
      dayAssignments,
      servings,
      store.id,
      customGroceries,
      [],
      livePrices
    );
    const total = Number(
      items.reduce((sum, item) => sum + item.estimatedPrice, 0).toFixed(2)
    );
    return {
      store,
      totalEstimatedCost: total,
      deltaFromBudget: Number((weeklyBudget - total).toFixed(2)),
      itemCount: items.length,
    };
  }).sort((a, b) => a.totalEstimatedCost - b.totalEstimatedCost);
}

export function formatGroceryCsv(
  items: GroceryListItem[],
  storeName: string
): string {
  const escapeCsv = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };
  const header = [
    'Store',
    'Aisle',
    'Item',
    'Recipe Need',
    'Store Qty',
    'Est. Price (TRY)',
    'Checked',
  ];
  const rows = items.map((item) => [
    escapeCsv(storeName),
    escapeCsv(item.aisle),
    escapeCsv(item.name),
    escapeCsv(item.neededLabel),
    escapeCsv(item.packLabel),
    item.estimatedPrice.toFixed(2),
    item.checked ? 'Yes' : 'No',
  ]);
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function formatGroceryClipboardText(
  items: GroceryListItem[],
  storeName: string
): string {
  const grouped = new Map<AisleCategory, GroceryListItem[]>();
  for (const item of items) {
    const list = grouped.get(item.aisle) ?? [];
    list.push(item);
    grouped.set(item.aisle, list);
  }
  const lines: string[] = [`Mise Grocery List — ${storeName}`, ''];
  for (const [aisle, aisleItems] of grouped.entries()) {
    lines.push(`${aisle.toUpperCase()}`);
    for (const item of aisleItems) {
      const box = item.checked ? '[x]' : '[ ]';
      lines.push(`${box} ${item.name} — ${item.packLabel} (${formatTry(item.estimatedPrice)})`);
    }
    lines.push('');
  }
  const total = items.reduce((s, i) => s + i.estimatedPrice, 0);
  lines.push(`Estimated Total: ${formatTry(total)}`);
  return lines.join('\n');
}
