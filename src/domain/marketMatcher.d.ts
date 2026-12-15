export interface IngredientPricingSpec {
  key: string;
  name: string;
  packUnit: string;
  fallbackPrice: number;
}

export interface SearchPlan {
  query: string;
  fallbackQuery?: string;
  preferredCategories: string[];
  excludeWords: string[];
}

export function getTurkishCoordinates(zipCode: string): {
  latitude: number;
  longitude: number;
};

export function getSearchPlanForIngredient(spec: IngredientPricingSpec): SearchPlan;

export function parsePackMeasure(
  rawText: string
): { amount: number; kind: 'weight' | 'volume' | 'count' } | null;

export function selectBestStorePricesForItem(
  content: unknown[],
  spec: IngredientPricingSpec,
  searchPlan: SearchPlan
): {
  prices: Partial<Record<'migros' | 'bim' | 'a101' | 'sok' | 'carrefoursa', number>>;
  matchedTitle: string | null;
  indexTime: string | null;
};
