import { useEffect, useState } from 'react';
import { Check, Minus, Plus, Sparkles } from 'lucide-react';
import { formatTryWhole } from '../domain/planner';
import { DAY_ORDER } from '../domain/recipes';
import {
  ApplianceTag,
  DayKey,
  MoodTag,
  ProteinTag,
  UserPreferences,
} from '../domain/types';

const ALL_MOODS: MoodTag[] = [
  'Family Favs',
  'Speedy Meals',
  'Protein Packed',
  'Budget Friendly',
  'Light & Fresh',
  'Comfort Food',
];

const ALL_PROTEINS: ProteinTag[] = [
  'Chicken',
  'Beef',
  'Lamb',
  'Fish',
  'Plant-Based',
];

const ALL_APPLIANCES: ApplianceTag[] = [
  'Stove',
  'Oven',
  'Air Fryer',
  'Slow Cooker',
  'Blender',
  'Microwave',
];

interface PreferencesViewProps {
  preferences: UserPreferences;
  onSaveAndRebuild: (nextPrefs: UserPreferences) => void;
}

export function PreferencesView({
  preferences,
  onSaveAndRebuild,
}: PreferencesViewProps) {
  const [draft, setDraft] = useState<UserPreferences>(preferences);

  useEffect(() => {
    setDraft(preferences);
  }, [preferences]);

  const toggleItem = <T extends string>(arr: T[], value: T): T[] =>
    arr.includes(value) ? arr.filter((item) => item !== value) : [...arr, value];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#182019] tracking-tight">
          Preferences
        </h1>
        <p className="text-sm text-[#5C675E] mt-1">
          Adjust household size, cooking days, budget, and kitchen preferences to rebuild your week.
        </p>
      </div>

      {/* Servings & Budget */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E8ECE6] rounded-2xl p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5C675E]">
            People cooking for
          </h2>
          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              aria-label="Decrease servings"
              onClick={() =>
                setDraft((p) => ({ ...p, servings: Math.max(1, p.servings - 1) }))
              }
              className="w-11 h-11 rounded-full border border-[#DCE2D9] flex items-center justify-center hover:bg-[#F2F5F0] cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="font-display text-3xl font-bold tabular-nums text-[#182019]">
              {draft.servings}
            </span>
            <button
              type="button"
              aria-label="Increase servings"
              onClick={() =>
                setDraft((p) => ({ ...p, servings: Math.min(8, p.servings + 1) }))
              }
              className="w-11 h-11 rounded-full border border-[#DCE2D9] flex items-center justify-center hover:bg-[#F2F5F0] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#E8ECE6] rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5C675E]">
              Weekly Budget
            </h2>
            <span className="font-display text-2xl font-bold tabular-nums text-[#174E31]">
              {formatTryWhole(draft.weeklyBudget)}
            </span>
          </div>
          <label htmlFor="pref-budget-slider" className="sr-only">
            Weekly budget
          </label>
          <input
            id="pref-budget-slider"
            type="range"
            min={1000}
            max={7500}
            step={100}
            value={draft.weeklyBudget}
            onChange={(e) =>
              setDraft((p) => ({ ...p, weeklyBudget: Number(e.target.value) }))
            }
            className="w-full mt-5 accent-[#9AD92A] h-2 bg-[#E6EAE3] rounded-lg cursor-pointer"
          />
        </div>
      </div>

      {/* Cooking days */}
      <div className="bg-white border border-[#E8ECE6] rounded-2xl p-5 space-y-3">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5C675E]">
          Cooking Days
        </h2>
        <div className="grid grid-cols-7 gap-2">
          {DAY_ORDER.map((day) => {
            const active = draft.cookingDays.includes(day.key);
            return (
              <button
                key={day.key}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    cookingDays: toggleItem<DayKey>(p.cookingDays, day.key),
                  }))
                }
                className={`h-12 rounded-xl border font-display font-semibold text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#9AD92A] border-[#82BE1E] text-[#182019]'
                    : 'bg-[#FAFBF9] border-[#E8ECE6] text-[#5C675E]'
                }`}
              >
                {day.label.slice(0, 3)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Moods, Proteins, Appliances */}
      <div className="bg-white border border-[#E8ECE6] rounded-2xl p-5 space-y-5">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5C675E] mb-2.5">
            Meal Moods
          </h2>
          <div className="flex flex-wrap gap-2">
            {ALL_MOODS.map((mood) => {
              const active = draft.moods.includes(mood);
              return (
                <button
                  key={mood}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setDraft((p) => ({ ...p, moods: toggleItem(p.moods, mood) }))
                  }
                  className={`px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer min-h-[40px] ${
                    active
                      ? 'bg-[#9AD92A]/25 border-[#174E31] text-[#182019]'
                      : 'bg-[#FAFBF9] border-[#E8ECE6] text-[#5C675E]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 text-[#174E31]" />}
                  {mood}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5C675E] mb-2.5">
            Proteins
          </h2>
          <div className="flex flex-wrap gap-2">
            {ALL_PROTEINS.map((protein) => {
              const active = draft.proteins.includes(protein);
              return (
                <button
                  key={protein}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      proteins: toggleItem(p.proteins, protein),
                    }))
                  }
                  className={`px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer min-h-[40px] ${
                    active
                      ? 'bg-[#9AD92A]/25 border-[#174E31] text-[#182019]'
                      : 'bg-[#FAFBF9] border-[#E8ECE6] text-[#5C675E]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 text-[#174E31]" />}
                  {protein}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5C675E] mb-2.5">
            Appliances
          </h2>
          <div className="flex flex-wrap gap-2">
            {ALL_APPLIANCES.map((app) => {
              const active = draft.appliances.includes(app);
              return (
                <button
                  key={app}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      appliances: toggleItem(p.appliances, app),
                    }))
                  }
                  className={`px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer min-h-[40px] ${
                    active
                      ? 'bg-[#9AD92A]/25 border-[#174E31] text-[#182019]'
                      : 'bg-[#FAFBF9] border-[#E8ECE6] text-[#5C675E]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 text-[#174E31]" />}
                  {app}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={draft.cookingDays.length === 0}
        onClick={() => onSaveAndRebuild({ ...draft, onboardingComplete: true })}
        className="w-full sm:w-auto px-6 h-12 rounded-2xl bg-[#9AD92A] hover:bg-[#8ECD20] text-[#182019] font-display font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
      >
        <Sparkles className="w-4 h-4" />
        Save &amp; rebuild week
      </button>
    </div>
  );
}
