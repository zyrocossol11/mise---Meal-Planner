/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ClipboardList,
  Settings,
  ShoppingBasket,
  SlidersHorizontal,
  UtensilsCrossed,
} from 'lucide-react';
import { GroceryListView } from './components/GroceryListView';
import { MealsCatalogView } from './components/MealsCatalogView';
import { MiseLogo } from './components/MiseLogo';
import { OnboardingFlow } from './components/OnboardingFlow';
import { PlanBuilderOverlay } from './components/PlanBuilderOverlay';
import { PreferencesView } from './components/PreferencesView';
import { RecipeDetailModal } from './components/RecipeDetailModal';
import { SettingsView } from './components/SettingsView';
import { ShopIngredientsModal } from './components/ShopIngredientsModal';
import { WeeklyPlanView } from './components/WeeklyPlanView';
import {
  calculatePlanTotalCost,
  collectIngredientSpecsForPricing,
  consolidateGroceryList,
  generateWeeklyPlan,
  getStoreById,
  getTurkishRegionLabel,
  pickSwapRecipe,
} from './domain/planner';
import {
  BASE_STORES,
  DAY_ORDER,
  DEFAULT_PREFERENCES,
  RECIPE_CATALOG,
} from './domain/recipes';
import {
  DayKey,
  LivePricingState,
  Recipe,
  StoreId,
  UserPreferences,
  WeeklyPlan,
} from './domain/types';

type ActiveView = 'plan' | 'groceries' | 'meals' | 'preferences' | 'settings';

const PREFS_STORAGE_KEY = 'mise.tr.preferences.v1';
const PLAN_STORAGE_KEY = 'mise.tr.weeklyPlan.v1';

function loadSavedPreferences(autostart: boolean): UserPreferences {
  if (autostart) {
    return { ...DEFAULT_PREFERENCES, onboardingComplete: true };
  }
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserPreferences>;
      const validStore = BASE_STORES.some((s) => s.id === parsed.selectedStoreId);
      return {
        ...DEFAULT_PREFERENCES,
        ...parsed,
        selectedStoreId: validStore
          ? (parsed.selectedStoreId as StoreId)
          : DEFAULT_PREFERENCES.selectedStoreId,
      };
    }
  } catch {
    // ignore storage read error
  }
  return DEFAULT_PREFERENCES;
}

function loadSavedPlan(prefs: UserPreferences, autostart: boolean): WeeklyPlan {
  if (autostart) {
    return generateWeeklyPlan(prefs, RECIPE_CATALOG);
  }
  try {
    const raw = localStorage.getItem(PLAN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WeeklyPlan;
      if (parsed && parsed.dayAssignments) {
        return parsed;
      }
    }
  } catch {
    // ignore storage read error
  }
  return generateWeeklyPlan(prefs, RECIPE_CATALOG);
}

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    loadSavedPreferences(autostart)
  );
  const [plan, setPlan] = useState<WeeklyPlan>(() =>
    loadSavedPlan(preferences, autostart)
  );
  const [activeView, setActiveView] = useState<ActiveView>('plan');
  const [isBuilding, setIsBuilding] = useState(false);
  const [inspectTarget, setInspectTarget] = useState<{
    day: DayKey;
    recipe: Recipe;
  } | null>(null);
  const [showShopModal, setShowShopModal] = useState(false);
  const [livePricing, setLivePricing] = useState<LivePricingState>({
    status: 'idle',
    checkedAt: null,
    pricesByStore: {},
    sources: [],
    errorMessage: null,
  });

  const priceAbortRef = useRef<AbortController | null>(null);
  const didInitialFetchRef = useRef(false);

  const refreshLivePrices = useCallback(
    async (
      targetAssignments: Partial<Record<DayKey, Recipe>>,
      targetZipCode: string
    ) => {
      const specs = collectIngredientSpecsForPricing(targetAssignments, RECIPE_CATALOG);
      if (specs.length === 0) return;

      priceAbortRef.current?.abort();
      const controller = new AbortController();
      priceAbortRef.current = controller;

      setLivePricing((prev) => ({
        ...prev,
        status: 'loading',
        errorMessage: null,
      }));

      try {
        const res = await fetch('/api/markets/live-prices', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            zipCode: targetZipCode,
            region: getTurkishRegionLabel(targetZipCode),
            items: specs,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Could not fetch current market prices.');
        }

        const safeSources = Array.isArray(data.sources)
          ? data.sources.filter(
              (src: unknown): src is { title: string; uri: string } => {
                if (!src || typeof src !== 'object') return false;
                const rec = src as { title?: unknown; uri?: unknown };
                if (typeof rec.uri !== 'string' || typeof rec.title !== 'string') {
                  return false;
                }
                try {
                  const parsed = new URL(rec.uri);
                  return parsed.protocol === 'https:' || parsed.protocol === 'http:';
                } catch {
                  return false;
                }
              }
            )
          : [];

        setLivePricing({
          status: 'live',
          checkedAt: typeof data.checkedAt === 'string' ? data.checkedAt : new Date().toISOString(),
          pricesByStore: data.pricesByStore ?? {},
          sources: safeSources,
          errorMessage: null,
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof Error ? err.message : 'Live market price check failed.';
        setLivePricing((prev) => ({
          ...prev,
          status: 'error',
          errorMessage: message,
        }));
      }
    },
    []
  );

  // Persist preferences & weekly plan to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // ignore storage quota errors
    }
  }, [preferences]);

  useEffect(() => {
    try {
      localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
    } catch {
      // ignore storage quota errors
    }
  }, [plan]);

  // Expose top-level state for accessibility & verification
  useEffect(() => {
    const stateName = !preferences.onboardingComplete
      ? 'onboarding'
      : isBuilding
        ? 'building'
        : activeView;
    document.body.setAttribute('data-state', stateName);
  }, [preferences.onboardingComplete, isBuilding, activeView]);

  // Check live market prices on initial app load when already onboarded
  useEffect(() => {
    if (preferences.onboardingComplete && !didInitialFetchRef.current) {
      didInitialFetchRef.current = true;
      void refreshLivePrices(plan.dayAssignments, preferences.zipCode);
    }
  }, [preferences.onboardingComplete, plan.dayAssignments, preferences.zipCode, refreshLivePrices]);

  // Re-check live market prices whenever navigating to the grocery list
  useEffect(() => {
    if (preferences.onboardingComplete && activeView === 'groceries') {
      void refreshLivePrices(plan.dayAssignments, preferences.zipCode);
    }
  }, [activeView, preferences.onboardingComplete]);

  // Re-check live market prices whenever opening the Shop Ingredients modal
  useEffect(() => {
    if (preferences.onboardingComplete && showShopModal) {
      void refreshLivePrices(plan.dayAssignments, preferences.zipCode);
    }
  }, [showShopModal, preferences.onboardingComplete]);

  const groceryItems = useMemo(
    () =>
      consolidateGroceryList(
        plan.dayAssignments,
        preferences.servings,
        preferences.selectedStoreId,
        plan.customGroceries,
        plan.checkedKeys,
        livePricing.pricesByStore
      ),
    [
      plan.dayAssignments,
      plan.customGroceries,
      plan.checkedKeys,
      preferences.servings,
      preferences.selectedStoreId,
      livePricing.pricesByStore,
    ]
  );

  const estimatedTotalCost = useMemo(
    () =>
      calculatePlanTotalCost(
        plan.dayAssignments,
        preferences.servings,
        preferences.selectedStoreId,
        plan.customGroceries,
        livePricing.pricesByStore
      ),
    [
      plan.dayAssignments,
      plan.customGroceries,
      preferences.servings,
      preferences.selectedStoreId,
      livePricing.pricesByStore,
    ]
  );

  const checkedCount = groceryItems.filter((i) => i.checked).length;
  const activeStore = getStoreById(preferences.selectedStoreId);

  const handleCompleteOnboarding = (nextPrefs: UserPreferences) => {
    didInitialFetchRef.current = true;
    setPreferences(nextPrefs);
    const nextPlan = generateWeeklyPlan(
      nextPrefs,
      RECIPE_CATALOG,
      plan.customGroceries,
      livePricing.pricesByStore
    );
    setPlan(nextPlan);
    setIsBuilding(true);
    setActiveView('plan');
    void refreshLivePrices(nextPlan.dayAssignments, nextPrefs.zipCode);
  };

  const handleQuickStart = () => {
    didInitialFetchRef.current = true;
    const readyPrefs = { ...DEFAULT_PREFERENCES, onboardingComplete: true };
    const nextPlan = generateWeeklyPlan(
      readyPrefs,
      RECIPE_CATALOG,
      [],
      livePricing.pricesByStore
    );
    setPreferences(readyPrefs);
    setPlan(nextPlan);
    setIsBuilding(false);
    setActiveView('plan');
    void refreshLivePrices(nextPlan.dayAssignments, readyPrefs.zipCode);
  };

  const handleRebuildWeek = (overridePrefs?: UserPreferences) => {
    const targetPrefs = overridePrefs ?? preferences;
    if (overridePrefs) setPreferences(overridePrefs);
    const nextPlan = generateWeeklyPlan(
      targetPrefs,
      RECIPE_CATALOG,
      plan.customGroceries,
      livePricing.pricesByStore
    );
    setPlan(nextPlan);
    setActiveView('plan');
    void refreshLivePrices(nextPlan.dayAssignments, targetPrefs.zipCode);
  };

  const handleSwapDay = (dayKey: DayKey) => {
    const current = plan.dayAssignments[dayKey];
    const replacement = pickSwapRecipe(
      current,
      plan.dayAssignments,
      preferences,
      RECIPE_CATALOG
    );

    const nextAssignments = {
      ...plan.dayAssignments,
      [dayKey]: replacement,
    };

    setPlan((prev) => ({
      ...prev,
      dayAssignments: nextAssignments,
    }));

    if (inspectTarget && inspectTarget.day === dayKey) {
      setInspectTarget({ day: dayKey, recipe: replacement });
    }

    void refreshLivePrices(nextAssignments, preferences.zipCode);
  };

  const handleAssignToDay = (dayKey: DayKey, recipe: Recipe) => {
    setPreferences((prev) =>
      prev.cookingDays.includes(dayKey)
        ? prev
        : { ...prev, cookingDays: [...prev.cookingDays, dayKey] }
    );
    const nextAssignments = {
      ...plan.dayAssignments,
      [dayKey]: recipe,
    };
    setPlan((prev) => ({
      ...prev,
      dayAssignments: nextAssignments,
    }));
    setActiveView('plan');
    void refreshLivePrices(nextAssignments, preferences.zipCode);
  };

  const handleAiCustomizeDay = async (dayKey: DayKey, prompt: string) => {
    const dayMeta = DAY_ORDER.find((d) => d.key === dayKey);
    const currentRecipe = plan.dayAssignments[dayKey];
    const perMealBudget =
      preferences.weeklyBudget / Math.max(1, preferences.cookingDays.length);

    const response = await fetch('/api/ai/customize-meal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        dayLabel: dayMeta?.label ?? dayKey,
        currentRecipeTitle: currentRecipe?.title,
        servings: preferences.servings,
        budgetTarget: Math.round(perMealBudget),
        proteins: preferences.proteins,
        appliances: preferences.appliances,
        storeName: activeStore.name,
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to customize meal.');
    }
    if (!data.recipe) {
      throw new Error('Server did not return a recipe.');
    }

    const nextAssignments = {
      ...plan.dayAssignments,
      [dayKey]: data.recipe as Recipe,
    };

    setPlan((prev) => ({
      ...prev,
      dayAssignments: nextAssignments,
    }));

    void refreshLivePrices(nextAssignments, preferences.zipCode);
  };

  const handleToggleGrocery = (key: string) => {
    setPlan((prev) => {
      const exists = prev.checkedKeys.includes(key);
      return {
        ...prev,
        checkedKeys: exists
          ? prev.checkedKeys.filter((k) => k !== key)
          : [...prev.checkedKeys, key],
      };
    });
  };

  const handleAddCustomGrocery = (
    name: string,
    quantityLabel: string,
    estimatedPrice: number
  ) => {
    const id = `custom-${Date.now()}`;
    setPlan((prev) => ({
      ...prev,
      customGroceries: [
        ...prev.customGroceries,
        { id, name, quantityLabel, estimatedPrice, aisle: 'Custom Items' },
      ],
    }));
  };

  const handleRemoveCustomGrocery = (key: string) => {
    setPlan((prev) => ({
      ...prev,
      customGroceries: prev.customGroceries.filter((c) => c.id !== key),
      checkedKeys: prev.checkedKeys.filter((k) => k !== key),
    }));
  };

  const handleUpdateStore = (zipCode: string, storeId: StoreId) => {
    setPreferences((prev) => ({ ...prev, zipCode, selectedStoreId: storeId }));
    setPlan((prev) => ({ ...prev, storeId }));
    void refreshLivePrices(plan.dayAssignments, zipCode);
  };

  const handleResetAllData = () => {
    priceAbortRef.current?.abort();
    didInitialFetchRef.current = false;
    setLivePricing({
      status: 'idle',
      checkedAt: null,
      pricesByStore: {},
      sources: [],
      errorMessage: null,
    });
    try {
      localStorage.removeItem(PREFS_STORAGE_KEY);
      localStorage.removeItem(PLAN_STORAGE_KEY);
    } catch {
      // ignore
    }
    setPreferences(DEFAULT_PREFERENCES);
    setPlan(generateWeeklyPlan(DEFAULT_PREFERENCES, RECIPE_CATALOG));
    setActiveView('plan');
  };

  if (!preferences.onboardingComplete) {
    return (
      <OnboardingFlow
        initialPreferences={preferences}
        onComplete={handleCompleteOnboarding}
        onQuickStart={handleQuickStart}
      />
    );
  }

  if (isBuilding) {
    return (
      <PlanBuilderOverlay
        storeName={activeStore.name}
        onComplete={() => setIsBuilding(false)}
      />
    );
  }

  const navItems: {
    id: ActiveView;
    label: string;
    icon: typeof ClipboardList;
  }[] = [
    { id: 'plan', label: 'Plan', icon: ClipboardList },
    { id: 'meals', label: 'Meals', icon: UtensilsCrossed },
    { id: 'preferences', label: 'Preferences', icon: SlidersHorizontal },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const inspectDayMeta = inspectTarget
    ? DAY_ORDER.find((d) => d.key === inspectTarget.day)
    : null;

  return (
    <div className="min-h-screen bg-[#FAFBF9] flex flex-col lg:flex-row">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-[#E8ECE6] px-4 py-6 justify-between">
        <div className="space-y-8">
          <div className="px-2">
            <MiseLogo size="md" />
          </div>

          <nav aria-label="Primary navigation" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer min-h-[44px] ${
                    active
                      ? 'bg-[#9AD92A]/25 text-[#174E31] font-semibold'
                      : 'text-[#5C675E] hover:bg-[#F2F5F0] hover:text-[#182019]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setActiveView('groceries')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer min-h-[44px] ${
                activeView === 'groceries'
                  ? 'bg-[#174E31] text-white font-semibold'
                  : 'text-[#5C675E] hover:bg-[#F2F5F0] hover:text-[#182019]'
              }`}
            >
              <span className="flex items-center gap-3">
                <ShoppingBasket className="w-4 h-4 shrink-0" />
                <span>Grocery list</span>
              </span>
              <span className="font-mono tabular-nums text-xs">
                {checkedCount}/{groceryItems.length}
              </span>
            </button>
          </nav>
        </div>

        <div className="bg-[#FAFBF9] border border-[#E8ECE6] rounded-2xl p-4 space-y-1">
          <div className="text-xs font-medium text-[#5C675E]">Active Store</div>
          <div className="text-sm font-semibold text-[#182019] truncate">
            {activeStore.name}
          </div>
          <div className="text-xs font-mono tabular-nums text-[#5C675E]">
            {preferences.zipCode} {getTurkishRegionLabel(preferences.zipCode)} · {preferences.servings} servings
          </div>
        </div>
      </aside>

      {/* Mobile Compact Sticky Top Bar (<15% combined with bottom tab bar) */}
      <header className="lg:hidden sticky top-0 z-30 h-13 bg-white/95 backdrop-blur-md border-b border-[#E8ECE6] px-4 flex items-center justify-between">
        <MiseLogo size="sm" />
        <button
          type="button"
          onClick={() => setActiveView('groceries')}
          className="text-xs font-semibold text-[#174E31] font-mono tabular-nums inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EAF4F6] min-h-[36px] cursor-pointer"
        >
          <ShoppingBasket className="w-3.5 h-3.5" />
          {checkedCount}/{groceryItems.length}
        </button>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activeView === 'plan' && (
            <WeeklyPlanView
              preferences={preferences}
              dayAssignments={plan.dayAssignments}
              estimatedTotalCost={estimatedTotalCost}
              totalGroceryCount={groceryItems.length}
              checkedGroceryCount={checkedCount}
              livePricing={livePricing}
              onRefreshLivePrices={() =>
                void refreshLivePrices(plan.dayAssignments, preferences.zipCode)
              }
              onOpenGroceries={() => setActiveView('groceries')}
              onSelectRecipe={(day, recipe) => setInspectTarget({ day, recipe })}
              onSwapDay={handleSwapDay}
              onAiCustomizeDay={handleAiCustomizeDay}
              onRebuildWeek={() => handleRebuildWeek()}
            />
          )}

          {activeView === 'groceries' && (
            <GroceryListView
              items={groceryItems}
              storeId={preferences.selectedStoreId}
              zipCode={preferences.zipCode}
              livePricing={livePricing}
              onRefreshLivePrices={() =>
                void refreshLivePrices(plan.dayAssignments, preferences.zipCode)
              }
              onBack={() => setActiveView('plan')}
              onToggleItem={handleToggleGrocery}
              onAddCustomItem={handleAddCustomGrocery}
              onRemoveCustomItem={handleRemoveCustomGrocery}
              onOpenShopCart={() => setShowShopModal(true)}
              onClearChecked={() => setPlan((p) => ({ ...p, checkedKeys: [] }))}
            />
          )}

          {activeView === 'meals' && (
            <MealsCatalogView
              recipes={RECIPE_CATALOG}
              servings={preferences.servings}
              storeId={preferences.selectedStoreId}
              activeDays={preferences.cookingDays}
              livePrices={livePricing.pricesByStore}
              onInspectRecipe={(day, recipe) => setInspectTarget({ day, recipe })}
              onAssignToDay={handleAssignToDay}
            />
          )}

          {activeView === 'preferences' && (
            <PreferencesView
              preferences={preferences}
              onSaveAndRebuild={handleRebuildWeek}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              preferences={preferences}
              onUpdateStore={handleUpdateStore}
              onReplayOnboarding={() =>
                setPreferences((p) => ({ ...p, onboardingComplete: false }))
              }
              onResetAllData={handleResetAllData}
            />
          )}
        </div>
      </main>

      {/* Mobile Fixed 4-Tab Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#E8ECE6] grid grid-cols-4 items-center"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            activeView === item.id ||
            (item.id === 'plan' && activeView === 'groceries');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveView(item.id)}
              className={`flex flex-col items-center justify-center h-full gap-1 cursor-pointer ${
                active ? 'text-[#174E31]' : 'text-[#5C675E]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium tracking-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Recipe Detail Modal */}
      {inspectTarget && (
        <RecipeDetailModal
          dayLabel={inspectDayMeta?.label ?? 'Dinner'}
          dayKey={inspectTarget.day}
          recipe={inspectTarget.recipe}
          servings={preferences.servings}
          storeId={preferences.selectedStoreId}
          livePrices={livePricing.pricesByStore}
          onClose={() => setInspectTarget(null)}
          onSwap={handleSwapDay}
        />
      )}

      {/* Shop Ingredients Store Cart Breakdown Modal */}
      {showShopModal && (
        <ShopIngredientsModal
          items={groceryItems}
          dayAssignments={plan.dayAssignments}
          servings={preferences.servings}
          weeklyBudget={preferences.weeklyBudget}
          selectedStoreId={preferences.selectedStoreId}
          zipCode={preferences.zipCode}
          customGroceries={plan.customGroceries}
          livePricing={livePricing}
          onRefreshLivePrices={() =>
            void refreshLivePrices(plan.dayAssignments, preferences.zipCode)
          }
          onSwitchStore={(storeId) => handleUpdateStore(preferences.zipCode, storeId)}
          onClose={() => setShowShopModal(false)}
        />
      )}
    </div>
  );
}
