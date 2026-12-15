export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type StoreId = 'migros' | 'bim' | 'a101' | 'sok' | 'carrefoursa';

export type MoodTag =
  | 'Family Favs'
  | 'Speedy Meals'
  | 'Protein Packed'
  | 'Budget Friendly'
  | 'Light & Fresh'
  | 'Comfort Food';

export type ProteinTag = 'Chicken' | 'Beef' | 'Lamb' | 'Fish' | 'Plant-Based';

export type ApplianceTag =
  | 'Stove'
  | 'Oven'
  | 'Air Fryer'
  | 'Slow Cooker'
  | 'Blender'
  | 'Microwave';

export type AisleCategory =
  | 'Fruit & Veg'
  | 'Meat & Seafood'
  | 'Dairy & Eggs'
  | 'Bakery & Grains'
  | 'Pantry & Spices'
  | 'Custom Items';

export interface StoreProfile {
  id: StoreId;
  name: string;
  shortName: string;
  tagline: string;
  priceMultiplier: number;
  distanceKm: number;
  estimatedPickupWindow: string;
}

export interface IngredientSpec {
  key: string;
  name: string;
  aisle: AisleCategory;
  icon: string;
  amountPerServing: number;
  unit: string;
  storePackSize: number;
  storePackUnit: string;
  packPrice: number;
}

export interface Recipe {
  id: string;
  title: string;
  mood: MoodTag;
  protein: ProteinTag;
  appliances: ApplianceTag[];
  prepMinutes: number;
  caloriesPerServing: number;
  proteinGrams: number;
  imageUrl?: string;
  motifEmoji: string;
  motifBg: string;
  description: string;
  ingredients: IngredientSpec[];
  steps: string[];
  isAiCustom?: boolean;
}

export interface UserPreferences {
  zipCode: string;
  selectedStoreId: StoreId;
  servings: number;
  cookingDays: DayKey[];
  weeklyBudget: number;
  moods: MoodTag[];
  proteins: ProteinTag[];
  appliances: ApplianceTag[];
  onboardingComplete: boolean;
}

export interface CustomGroceryInput {
  id: string;
  name: string;
  quantityLabel: string;
  estimatedPrice: number;
  aisle?: AisleCategory;
}

export interface GroceryListItem {
  ingredientKey: string;
  name: string;
  aisle: AisleCategory;
  icon: string;
  neededAmount: number;
  neededUnit: string;
  neededLabel: string;
  packCount: number;
  packLabel: string;
  estimatedPrice: number;
  checked: boolean;
  isCustom: boolean;
  usedInDays: DayKey[];
}

export interface WeeklyPlan {
  id: string;
  createdAt: string;
  storeId: StoreId;
  dayAssignments: Partial<Record<DayKey, Recipe>>;
  estimatedTotalCost: number;
  customGroceries: CustomGroceryInput[];
  checkedKeys: string[];
}

export interface StoreComparisonSummary {
  store: StoreProfile;
  totalEstimatedCost: number;
  deltaFromBudget: number;
  itemCount: number;
}

export type LiveMarketPriceMap = Partial<Record<StoreId, Record<string, number>>>;

export interface LivePricingSource {
  title: string;
  uri: string;
}

export interface LivePricingState {
  status: 'idle' | 'loading' | 'live' | 'error';
  checkedAt: string | null;
  pricesByStore: LiveMarketPriceMap;
  sources: LivePricingSource[];
  errorMessage: string | null;
}
