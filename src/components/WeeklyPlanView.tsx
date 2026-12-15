import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Clock,
  RefreshCw,
  ShoppingBasket,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  calculateMealCost,
  formatTry,
  formatTryWhole,
  getStoreById,
  getTurkishRegionLabel,
} from '../domain/planner';
import { DAY_ORDER } from '../domain/recipes';
import {
  DayKey,
  LivePricingState,
  MoodTag,
  Recipe,
  UserPreferences,
} from '../domain/types';
import { DishThumbnail } from './DishThumbnail';

function moodTextColor(mood: MoodTag): string {
  switch (mood) {
    case 'Family Favs':
      return 'text-[#9A5B13]';
    case 'Speedy Meals':
      return 'text-[#6D3D8E]';
    case 'Protein Packed':
      return 'text-[#A63453]';
    case 'Budget Friendly':
      return 'text-[#174E31]';
    case 'Light & Fresh':
      return 'text-[#2D6A4F]';
    case 'Comfort Food':
      return 'text-[#8C3B2B]';
  }
}

interface WeeklyPlanViewProps {
  preferences: UserPreferences;
  dayAssignments: Partial<Record<DayKey, Recipe>>;
  estimatedTotalCost: number;
  totalGroceryCount: number;
  checkedGroceryCount: number;
  livePricing: LivePricingState;
  onRefreshLivePrices: () => void;
  onOpenGroceries: () => void;
  onSelectRecipe: (day: DayKey, recipe: Recipe) => void;
  onSwapDay: (day: DayKey) => void;
  onAiCustomizeDay: (day: DayKey, prompt: string) => Promise<void>;
  onRebuildWeek: () => void;
}

export function WeeklyPlanView({
  preferences,
  dayAssignments,
  estimatedTotalCost,
  totalGroceryCount,
  checkedGroceryCount,
  livePricing,
  onRefreshLivePrices,
  onOpenGroceries,
  onSelectRecipe,
  onSwapDay,
  onAiCustomizeDay,
  onRebuildWeek,
}: WeeklyPlanViewProps) {
  const activeDays = DAY_ORDER.filter((d) => preferences.cookingDays.includes(d.key));
  const [aiDay, setAiDay] = useState<DayKey>(activeDays[0]?.key ?? 'mon');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    if (activeDays.length > 0 && !activeDays.some((d) => d.key === aiDay)) {
      setAiDay(activeDays[0].key);
    }
  }, [activeDays, aiDay]);

  const effectiveAiDay = activeDays.some((d) => d.key === aiDay)
    ? aiDay
    : (activeDays[0]?.key ?? 'mon');

  const store = getStoreById(preferences.selectedStoreId);
  const region = getTurkishRegionLabel(preferences.zipCode);
  const budgetPct = Math.min(
    100,
    Math.round((estimatedTotalCost / Math.max(1, preferences.weeklyBudget)) * 100)
  );
  const overBudget = estimatedTotalCost > preferences.weeklyBudget;

  const handleAiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiPrompt.trim() || aiLoading || activeDays.length === 0) return;
    setAiError('');
    setAiLoading(true);
    try {
      await onAiCustomizeDay(effectiveAiDay, aiPrompt.trim());
      setAiPrompt('');
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Could not customize meal right now.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top 2-card summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E8ECE6] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="block text-xs font-medium tracking-wider uppercase text-[#5C675E]">
                Est. Cost
              </span>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 tabular-nums">
                <span
                  className={`font-display text-2xl sm:text-3xl font-bold whitespace-nowrap ${
                    overBudget ? 'text-[#B91C1C]' : 'text-[#182019]'
                  }`}
                  data-testid="est-total-cost"
                >
                  {formatTry(estimatedTotalCost)}
                </span>
                <span className="text-sm font-mono text-[#5C675E] whitespace-nowrap">
                  / {formatTryWhole(preferences.weeklyBudget)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onRebuildWeek}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F2F5F0] hover:bg-[#E6EAE3] text-xs font-medium text-[#182019] whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Rebuild week
            </button>
          </div>

          <div className="mt-4">
            <div className="h-2 w-full bg-[#EEF2EC] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  overBudget ? 'bg-[#DC2626]' : 'bg-[#9AD92A]'
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>
            <p className="text-xs text-[#5C675E] mt-2">
              {store.name} · {preferences.zipCode} ({region}) ·{' '}
              {overBudget
                ? `${formatTry(estimatedTotalCost - preferences.weeklyBudget)} over budget`
                : `${formatTry(preferences.weeklyBudget - estimatedTotalCost)} under budget`}
            </p>
            <div className="mt-2.5 pt-2.5 border-t border-[#EEF2EC] flex items-center justify-between gap-2 text-xs">
              {livePricing.status === 'loading' ? (
                <span className="inline-flex items-center gap-1.5 text-[#174E31] font-medium">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                  Checking live market prices...
                </span>
              ) : livePricing.status === 'error' ? (
                <span role="alert" className="text-[#B91C1C] font-medium leading-snug">
                  {livePricing.errorMessage || 'Live price check unavailable.'}
                </span>
              ) : livePricing.status === 'live' && livePricing.checkedAt ? (
                <span className="text-[#174E31] font-medium tabular-nums">
                  Market Fiyatı live ·{' '}
                  {new Date(livePricing.checkedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              ) : (
                <span className="text-[#5C675E]">Catalog baseline prices</span>
              )}
              <button
                type="button"
                onClick={onRefreshLivePrices}
                disabled={livePricing.status === 'loading'}
                className="text-xs font-semibold text-[#174E31] hover:underline whitespace-nowrap shrink-0 disabled:opacity-45 cursor-pointer min-h-[28px]"
              >
                {livePricing.status === 'error' ? 'Retry check' : 'Check prices'}
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenGroceries}
          className="text-left bg-[#EAF4F6] hover:bg-[#DFEEF2] border border-[#D4E6EA] rounded-2xl p-5 flex items-center justify-between gap-4 transition-colors cursor-pointer min-h-[120px]"
        >
          <div>
            <span className="block text-xs font-medium tracking-wider uppercase text-[#4B6369]">
              Tap to view
            </span>
            <span className="block font-display text-2xl font-bold text-[#182019] mt-1">
              Grocery list
            </span>
            <span
              className="block text-sm font-mono tabular-nums text-[#355259] mt-1"
              data-testid="grocery-summary-count"
            >
              {checkedGroceryCount}/{totalGroceryCount} items bought
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/80 border border-[#CFE2E7] flex items-center justify-center shrink-0 text-[#174E31]">
            <ShoppingBasket className="w-6 h-6" />
          </div>
        </button>
      </div>

      {/* Optional Gemini AI Meal Customizer */}
      <form
        onSubmit={handleAiSubmit}
        className="bg-white border border-[#E8ECE6] rounded-2xl p-4 sm:p-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <Sparkles className="w-4 h-4 text-[#174E31]" />
            <label
              htmlFor="ai-day-select"
              className="text-sm font-semibold text-[#182019] whitespace-nowrap"
            >
              AI Meal Customizer
            </label>
          </div>

          <div className="flex flex-1 flex-col sm:flex-row gap-2.5">
            <select
              id="ai-day-select"
              value={effectiveAiDay}
              onChange={(e) => setAiDay(e.target.value as DayKey)}
              disabled={activeDays.length === 0}
              className="bg-[#FAFBF9] border border-[#DCE2D9] rounded-xl px-3 py-2.5 text-sm font-medium text-[#182019] min-h-[44px]"
            >
              {activeDays.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.label}
                </option>
              ))}
            </select>

            <input
              type="text"
              aria-label="Describe meal customization for AI"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="e.g. Swap for creamy pasta under ₺450"
              className="flex-1 bg-[#FAFBF9] border border-[#DCE2D9] rounded-xl px-3.5 py-2.5 text-sm text-[#182019] placeholder:text-[#7B867D] focus:outline-none focus:ring-2 focus:ring-[#9AD92A] min-h-[44px]"
            />

            <button
              type="submit"
              disabled={aiLoading || aiPrompt.trim().length < 3 || activeDays.length === 0}
              className="px-4 py-2.5 rounded-xl bg-[#174E31] hover:bg-[#123E27] text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-45 cursor-pointer min-h-[44px]"
            >
              {aiLoading ? 'Generating...' : 'Customize'}
              {!aiLoading && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {aiError && (
          <p role="alert" className="mt-2.5 text-xs font-medium text-[#B91C1C]">
            {aiError}
          </p>
        )}
      </form>

      {/* Daily meal schedule */}
      {activeDays.length === 0 ? (
        <div className="bg-white border border-[#E8ECE6] rounded-2xl p-8 text-center">
          <p className="font-display text-lg font-semibold text-[#182019]">
            No cooking days selected
          </p>
          <p className="text-sm text-[#5C675E] mt-1">
            Open Preferences to pick which nights you want dinners planned.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {activeDays.map((day) => {
            const recipe = dayAssignments[day.key];
            if (!recipe) return null;
            const mealCost = calculateMealCost(
              recipe,
              preferences.servings,
              preferences.selectedStoreId,
              livePricing.pricesByStore
            );

            return (
              <div key={day.key} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-semibold tracking-wider uppercase text-[#5C675E]">
                    {day.label}
                  </h2>
                  <button
                    type="button"
                    aria-label={`Swap ${day.label} meal`}
                    onClick={() => onSwapDay(day.key)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#5C675E] hover:text-[#174E31] px-2 py-1 rounded-lg hover:bg-[#F2F5F0] cursor-pointer min-h-[32px]"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Swap
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectRecipe(day.key, recipe)}
                  data-testid={`meal-card-${day.key}`}
                  className="w-full text-left bg-white hover:bg-[#FCFDFA] border border-[#E8ECE6] hover:border-[#C7D0C4] rounded-2xl p-4 flex items-center gap-4 transition-all cursor-pointer min-h-[104px]"
                >
                  <DishThumbnail recipe={recipe} sizeClass="w-18 h-18 sm:w-20 sm:h-20" />

                  <div className="flex-1 min-w-0">
                    <div className="font-display font-semibold text-base sm:text-lg text-[#182019] leading-snug truncate">
                      {recipe.title}
                    </div>

                    <div className="mt-1 flex items-center gap-2 text-xs font-medium">
                      <span className={moodTextColor(recipe.mood)}>{recipe.mood}</span>
                      <span aria-hidden="true" className="text-[#CBD3C9]">
                        ·
                      </span>
                      <span className="text-[#5C675E]">{recipe.protein}</span>
                      {recipe.isAiCustom && (
                        <>
                          <span aria-hidden="true" className="text-[#CBD3C9]">
                            ·
                          </span>
                          <span className="text-[#174E31]">AI Remix</span>
                        </>
                      )}
                    </div>

                    <div className="mt-2 flex items-center gap-3 text-xs text-[#5C675E] font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {recipe.prepMinutes}m
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" aria-hidden="true" />
                        {preferences.servings}
                      </span>
                      <span className="font-semibold text-[#182019]">
                        {formatTry(mealCost)}
                      </span>
                    </div>
                  </div>
                </button>
              </div>
            );
          })}

          {activeDays.length % 2 === 1 && (
            <div className="hidden lg:flex flex-col justify-end space-y-2">
              <div className="text-xs font-semibold tracking-wider uppercase text-[#5C675E] px-1">
                Week Snapshot
              </div>
              <div className="bg-[#F2F5F0] border border-[#E8ECE6] rounded-2xl p-4 min-h-[104px] flex items-center justify-between gap-4">
                <div>
                  <div className="font-display font-semibold text-base text-[#182019]">
                    Ready to shop for {activeDays.length} dinners?
                  </div>
                  <div className="text-xs text-[#5C675E] mt-1 font-mono tabular-nums">
                    {totalGroceryCount} consolidated items · Avg{' '}
                    {formatTry(estimatedTotalCost / Math.max(1, activeDays.length))}/night
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenGroceries}
                  className="px-4 py-2.5 rounded-xl bg-[#174E31] hover:bg-[#123E27] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                >
                  Open checklist
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
