import { useState } from 'react';
import { Clock, Search, Users } from 'lucide-react';
import { calculateMealCost, formatTry } from '../domain/planner';
import { DAY_ORDER } from '../domain/recipes';
import { DayKey, LiveMarketPriceMap, ProteinTag, Recipe, StoreId } from '../domain/types';
import { DishThumbnail } from './DishThumbnail';

const PROTEIN_FILTERS: ('All' | ProteinTag)[] = [
  'All',
  'Chicken',
  'Beef',
  'Lamb',
  'Fish',
  'Plant-Based',
];

interface MealsCatalogViewProps {
  recipes: Recipe[];
  servings: number;
  storeId: StoreId;
  activeDays: DayKey[];
  livePrices?: LiveMarketPriceMap;
  onInspectRecipe: (day: DayKey, recipe: Recipe) => void;
  onAssignToDay: (day: DayKey, recipe: Recipe) => void;
}

export function MealsCatalogView({
  recipes,
  servings,
  storeId,
  activeDays,
  livePrices,
  onInspectRecipe,
  onAssignToDay,
}: MealsCatalogViewProps) {
  const [query, setQuery] = useState('');
  const [proteinFilter, setProteinFilter] = useState<'All' | ProteinTag>('All');
  const [targetDays, setTargetDays] = useState<Record<string, DayKey>>({});

  const selectableDays = DAY_ORDER.filter((d) =>
    activeDays.length > 0 ? activeDays.includes(d.key) : true
  );
  const defaultDay = selectableDays[0]?.key ?? 'mon';

  const filtered = recipes.filter((r) => {
    const matchesProtein = proteinFilter === 'All' || r.protein === proteinFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.mood.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q);
    return matchesProtein && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#182019] tracking-tight">
          Meals catalog
        </h1>
        <p className="text-sm text-[#5C675E] mt-1">
          Browse every recipe priced for {servings} {servings === 1 ? 'serving' : 'servings'} and assign dishes to any night.
        </p>
      </div>

      {/* Search & protein filter bar */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#5C675E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Search meals catalog"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishes, flavors, or moods..."
            className="w-full bg-white border border-[#E8ECE6] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#182019] focus:outline-none focus:ring-2 focus:ring-[#9AD92A] min-h-[44px]"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F2F5F0] rounded-xl overflow-x-auto">
          {PROTEIN_FILTERS.map((p) => {
            const active = proteinFilter === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setProteinFilter(p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] transition-colors ${
                  active
                    ? 'bg-white text-[#182019] shadow-xs'
                    : 'text-[#5C675E] hover:text-[#182019]'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E8ECE6] rounded-2xl p-8 text-center">
          <p className="font-display text-lg font-semibold text-[#182019]">
            No matching dishes found
          </p>
          <p className="text-sm text-[#5C675E] mt-1">
            Try clearing your search or switching the protein filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((recipe) => {
            const cost = calculateMealCost(recipe, servings, storeId, livePrices);
            const selectedDay = targetDays[recipe.id] ?? defaultDay;
            return (
              <article
                key={recipe.id}
                className="bg-white border border-[#E8ECE6] rounded-2xl p-4 flex flex-col justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onInspectRecipe(selectedDay, recipe)}
                  className="text-left flex items-start gap-3.5 cursor-pointer"
                >
                  <DishThumbnail recipe={recipe} sizeClass="w-16 h-16" />
                  <div className="flex-1 min-w-0">
                    <h2 className="font-display font-semibold text-base text-[#182019] truncate">
                      {recipe.title}
                    </h2>
                    <div className="text-xs text-[#5C675E] mt-0.5">
                      {recipe.mood} · {recipe.protein}
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-xs font-mono tabular-nums text-[#5C675E]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {recipe.prepMinutes}m
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {servings}
                      </span>
                      <span className="font-semibold text-[#182019]">
                        {formatTry(cost)}
                      </span>
                    </div>
                  </div>
                </button>

                <div className="pt-3 border-t border-[#EEF2EC] flex items-center justify-between gap-2">
                  <label htmlFor={`assign-${recipe.id}`} className="sr-only">
                    Select day for {recipe.title}
                  </label>
                  <select
                    id={`assign-${recipe.id}`}
                    value={selectedDay}
                    onChange={(e) =>
                      setTargetDays((prev) => ({
                        ...prev,
                        [recipe.id]: e.target.value as DayKey,
                      }))
                    }
                    className="bg-[#FAFBF9] border border-[#DCE2D9] rounded-xl px-2.5 py-2 text-xs font-medium text-[#182019] min-h-[40px]"
                  >
                    {selectableDays.map((d) => (
                      <option key={d.key} value={d.key}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onAssignToDay(selectedDay, recipe)}
                    className="px-4 py-2 rounded-xl bg-[#9AD92A]/35 hover:bg-[#9AD92A]/55 text-xs font-semibold text-[#174E31] whitespace-nowrap cursor-pointer min-h-[40px]"
                  >
                    Add to day
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
