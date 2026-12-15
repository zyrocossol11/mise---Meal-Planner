import { Clock, Flame, RefreshCw, Users, X } from 'lucide-react';
import { calculateMealCost, formatTry, pluralizeUnit } from '../domain/planner';
import { DayKey, LiveMarketPriceMap, Recipe, StoreId } from '../domain/types';
import { DishThumbnail } from './DishThumbnail';

interface RecipeDetailModalProps {
  dayLabel: string;
  dayKey: DayKey;
  recipe: Recipe;
  servings: number;
  storeId: StoreId;
  livePrices?: LiveMarketPriceMap;
  onClose: () => void;
  onSwap: (dayKey: DayKey) => void;
}

export function RecipeDetailModal({
  dayLabel,
  dayKey,
  recipe,
  servings,
  storeId,
  livePrices,
  onClose,
  onSwap,
}: RecipeDetailModalProps) {
  const cost = calculateMealCost(recipe, servings, storeId, livePrices);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="recipe-modal-title"
    >
      <div className="w-full sm:max-w-2xl max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl border border-[#E8ECE6] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8ECE6] flex items-center justify-between gap-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#5C675E]">
            {dayLabel} Dinner
          </span>
          <button
            type="button"
            aria-label="Close recipe details"
            onClick={onClose}
            className="w-10 h-10 rounded-full hover:bg-[#F2F5F0] flex items-center justify-center text-[#5C675E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div className="flex items-start gap-4">
            <DishThumbnail recipe={recipe} sizeClass="w-20 h-20 sm:w-24 sm:h-24" />
            <div className="flex-1 min-w-0">
              <h2
                id="recipe-modal-title"
                className="font-display text-2xl font-bold text-[#182019] leading-tight"
              >
                {recipe.title}
              </h2>
              <p className="text-sm text-[#5C675E] mt-1.5">{recipe.description}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-[#182019]">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#5C675E]" />
                  {recipe.prepMinutes} mins
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-[#5C675E]" />
                  {servings} servings
                </span>
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-[#5C675E]" />
                  {recipe.caloriesPerServing} kcal · {recipe.proteinGrams}g protein
                </span>
                <span className="font-semibold text-[#174E31]">
                  Est. {formatTry(cost)}
                </span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-[#182019] mb-3">
              Scaled Ingredients ({servings} {servings === 1 ? 'serving' : 'servings'})
            </h3>
            <ul className="divide-y divide-[#EEF2EC] border border-[#E8ECE6] rounded-2xl bg-[#FAFBF9]">
              {recipe.ingredients.map((ing) => {
                const scaled = Number((ing.amountPerServing * servings).toFixed(1));
                const unitLabel = pluralizeUnit(ing.unit, scaled);
                return (
                  <li
                    key={ing.key}
                    className="px-4 py-3 flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="flex items-center gap-2.5 text-[#182019] font-medium">
                      <span aria-hidden="true">{ing.icon}</span>
                      {ing.name}
                    </span>
                    <span className="font-mono tabular-nums text-xs text-[#5C675E]">
                      {scaled} {unitLabel}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-base font-semibold text-[#182019] mb-3">
              Cooking Steps
            </h3>
            <ol className="space-y-3">
              {recipe.steps.map((stepText, idx) => (
                <li key={idx} className="flex gap-3 text-sm text-[#182019]">
                  <span className="w-6 h-6 rounded-full bg-[#F2F5F0] text-[#174E31] font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{stepText}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#E8ECE6] bg-[#FAFBF9] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSwap(dayKey)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#DCE2D9] hover:bg-[#F2F5F0] text-sm font-medium text-[#182019] whitespace-nowrap cursor-pointer min-h-[44px]"
          >
            <RefreshCw className="w-4 h-4" />
            Swap dish
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#9AD92A] hover:bg-[#8ECD20] text-[#182019] text-sm font-semibold whitespace-nowrap cursor-pointer min-h-[44px]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
