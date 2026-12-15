import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStoreComparison,
  calculateMealCost,
  collectIngredientSpecsForPricing,
  consolidateGroceryList,
  formatGroceryCsv,
  formatTry,
  generateWeeklyPlan,
  getNearbyStores,
  getTurkishRegionLabel,
  pickSwapRecipe,
  pluralizeUnit,
  resolveIngredientPackPrice,
} from './planner';
import {
  getSearchPlanForIngredient,
  getTurkishCoordinates,
  parsePackMeasure,
  selectBestStorePricesForItem,
} from './marketMatcher.mjs';
import { DEFAULT_PREFERENCES, RECIPE_CATALOG } from './recipes';

test('pluralizeUnit preserves metric and Turkish units without adding s', () => {
  assert.equal(pluralizeUnit('g', 500), 'g');
  assert.equal(pluralizeUnit('adet', 4), 'adet');
  assert.equal(pluralizeUnit('demet', 2), 'demet');
  assert.equal(pluralizeUnit('diş', 10), 'diş');
  assert.equal(pluralizeUnit('potato', 4), 'potatoes');
});

test('getNearbyStores returns 5 Turkish supermarkets with positive km distances', () => {
  const stores = getNearbyStores('34710');
  assert.equal(stores.length, 5);
  assert.equal(stores[0].id, 'migros');
  assert.ok(stores.some((s) => s.id === 'bim'));
  assert.ok(stores.some((s) => s.id === 'a101'));
  assert.ok(stores.some((s) => s.id === 'sok'));
  assert.ok(stores.some((s) => s.id === 'carrefoursa'));
  assert.ok(stores.every((s) => s.distanceKm > 0));
  assert.equal(getTurkishRegionLabel('34710'), 'İstanbul');
  assert.equal(getTurkishRegionLabel('06420'), 'Ankara');
});

test('generateWeeklyPlan assigns unique meals for selected days under TRY budget', () => {
  const prefs = { ...DEFAULT_PREFERENCES, servings: 4, weeklyBudget: 3000 };
  const plan = generateWeeklyPlan(prefs);
  const assignedDays = Object.keys(plan.dayAssignments);
  assert.equal(assignedDays.length, 5);
  const ids = Object.values(plan.dayAssignments).map((r) => r?.id);
  assert.equal(new Set(ids).size, 5);
  assert.ok(plan.estimatedTotalCost > 0);
  assert.ok(plan.estimatedTotalCost <= prefs.weeklyBudget);
});

test('consolidateGroceryList merges duplicate garlic cloves across meals and rounds to whole bulbs', () => {
  const curry = RECIPE_CATALOG.find((r) => r.id === 'thai-red-chicken-curry')!;
  const steak = RECIPE_CATALOG.find((r) => r.id === 'smoky-steak-burrito-bowls')!;
  const items = consolidateGroceryList({ mon: curry, thu: steak }, 4, 'migros');
  const garlic = items.find((i) => i.ingredientKey === 'garlic');
  assert.ok(garlic);
  // Curry: 1.5*4 = 6 diş, Steak: 1*4 = 4 diş => 10 diş -> ceil(10/8) = 2 × 1 baş
  assert.equal(garlic.neededAmount, 10);
  assert.equal(garlic.packCount, 2);
  assert.equal(garlic.packLabel, '2 × 1 baş');
  assert.equal(garlic.neededLabel, '(10 diş needed)');
  assert.deepEqual(garlic.usedInDays, ['mon', 'thu']);
});

test('calculateMealCost scales with serving count and Turkish store multiplier', () => {
  const curry = RECIPE_CATALOG[0];
  const migros2 = calculateMealCost(curry, 2, 'migros');
  const migros4 = calculateMealCost(curry, 4, 'migros');
  const bim4 = calculateMealCost(curry, 4, 'bim');
  assert.ok(migros4 > migros2);
  assert.ok(bim4 < migros4);
});

test('buildStoreComparison ranks BİM as lowest cost and includes all 5 Turkish supermarkets', () => {
  const plan = generateWeeklyPlan(DEFAULT_PREFERENCES);
  const comparison = buildStoreComparison(
    plan.dayAssignments,
    DEFAULT_PREFERENCES.servings,
    DEFAULT_PREFERENCES.weeklyBudget
  );
  assert.equal(comparison.length, 5);
  assert.equal(comparison[0].store.id, 'bim');
  assert.ok(comparison[0].totalEstimatedCost <= comparison[1].totalEstimatedCost);
  assert.ok(formatTry(comparison[0].totalEstimatedCost).startsWith('₺'));
});

test('formatGroceryCsv escapes commas and outputs TRY header', () => {
  const items = consolidateGroceryList(
    { mon: RECIPE_CATALOG[0] },
    2,
    'migros',
    [{ id: 'c1', name: 'Zeytinyağı, Sızma', quantityLabel: '1 litre', estimatedPrice: 285 }]
  );
  const csv = formatGroceryCsv(items, 'Migros');
  assert.ok(csv.startsWith('Store,Aisle,Item,Recipe Need,Store Qty,Est. Price (TRY),Checked'));
  assert.ok(csv.includes('"Zeytinyağı, Sızma"'));
});

test('pickSwapRecipe prefers unused recipes matching protein and appliance preferences', () => {
  const curry = RECIPE_CATALOG.find((r) => r.id === 'thai-red-chicken-curry')!;
  const swapped = pickSwapRecipe(curry, { mon: curry }, {
    ...DEFAULT_PREFERENCES,
    proteins: ['Chicken'],
    appliances: ['Oven'],
  });
  assert.notEqual(swapped.id, curry.id);
  assert.equal(swapped.protein, 'Chicken');
  assert.ok(swapped.appliances.includes('Oven'));
});

test('live market price overrides apply cleanly across stores and fall back when absent', () => {
  const curry = RECIPE_CATALOG[0];
  const firstIng = curry.ingredients[0];
  const livePrices = {
    migros: { [firstIng.key]: 250 },
    a101: { [firstIng.key]: 195 },
  };
  assert.equal(resolveIngredientPackPrice(firstIng.key, firstIng.packPrice, 'migros', livePrices), 250);
  assert.equal(resolveIngredientPackPrice(firstIng.key, firstIng.packPrice, 'a101', livePrices), 195);
  const baseline = calculateMealCost(curry, 4, 'migros');
  const updated = calculateMealCost(curry, 4, 'migros', livePrices);
  assert.notEqual(updated, baseline);
  const items = consolidateGroceryList({ mon: curry }, 4, 'migros', [], [], livePrices);
  const item = items.find((i) => i.ingredientKey === firstIng.key);
  assert.ok(item);
  assert.equal(item.estimatedPrice, Number((item.packCount * 250).toFixed(2)));
  const specs = collectIngredientSpecsForPricing({ mon: curry });
  assert.ok(specs.length >= curry.ingredients.length && specs.length <= 45);
});

test('marketMatcher maps Turkish zip codes, parses units, filters false matches, and scales pack prices', () => {
  const istanbul = getTurkishCoordinates('34710');
  const ankara = getTurkishCoordinates('06420');
  assert.notEqual(istanbul.latitude, ankara.latitude);

  assert.deepEqual(parsePackMeasure('1 Kg'), { amount: 1000, kind: 'weight' });
  assert.deepEqual(parsePackMeasure('600 g'), { amount: 600, kind: 'weight' });
  assert.deepEqual(parsePackMeasure('250 ml'), { amount: 250, kind: 'volume' });
  assert.deepEqual(parsePackMeasure('1 adet'), { amount: 1, kind: 'count' });

  const chickenSpec = { key: 'chicken_breast', name: 'Tavuk Göğsü', packUnit: '600 g', fallbackPrice: 175 };
  const chickenPlan = getSearchPlanForIngredient(chickenSpec);
  const chickenMatch = selectBestStorePricesForItem(
    [
      {
        title: 'Dr. Oetker Tavuk Göğsü Tatlısı 140 g',
        main_category: 'Tatlılar',
        refinedVolumeOrWeight: '140 g',
        productDepotInfoList: [{ marketAdi: 'migros', price: 32.5 }],
      },
      {
        title: 'Erpiliç Piliç Bonfile 1 Kg',
        main_category: 'Beyaz Et',
        refinedVolumeOrWeight: '1 Kg',
        productDepotInfoList: [
          { marketAdi: 'migros', price: 250 },
          { marketAdi: 'bim', price: 220 },
        ],
      },
    ],
    chickenSpec,
    chickenPlan
  );
  // 1 Kg = 250 TRY scaled to 600 g = 150 TRY; BİM 220 * 0.6 = 132 TRY; Dr. Oetker excluded
  assert.equal(chickenMatch.prices.migros, 150);
  assert.equal(chickenMatch.prices.bim, 132);
  assert.ok((chickenMatch.prices.a101 ?? 0) > 0);
  assert.equal(chickenMatch.matchedTitle, 'Erpiliç Piliç Bonfile 1 Kg');

  const cucumberSpec = { key: 'cucumbers', name: 'Salatalık', packUnit: '1 adet', fallbackPrice: 12 };
  const cucumberPlan = getSearchPlanForIngredient(cucumberSpec);
  const cucumberMatch = selectBestStorePricesForItem(
    [
      {
        title: 'Berrak Salatalık Turşusu 680 g',
        main_category: 'Turşular',
        refinedVolumeOrWeight: '680 g',
        productDepotInfoList: [{ marketAdi: 'a101', price: 65 }],
      },
      {
        title: 'Çengelköy Salatalık 1 Kg',
        main_category: 'Sebze',
        refinedVolumeOrWeight: '1 Kg',
        productDepotInfoList: [{ marketAdi: 'migros', price: 80 }],
      },
    ],
    cucumberSpec,
    cucumberPlan
  );
  // 1 adet cucumber approx 150g out of 1 Kg at 80 TRY = 12 TRY (never picking Turşu)
  assert.equal(cucumberMatch.prices.migros, 12);
  assert.equal(cucumberMatch.matchedTitle, 'Çengelköy Salatalık 1 Kg');
});
