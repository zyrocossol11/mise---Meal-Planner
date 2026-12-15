import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChefHat,
  Clock,
  Dumbbell,
  Flame,
  Heart,
  Leaf,
  MapPin,
  Minus,
  Plus,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  formatTryWhole,
  getNearbyStores,
  getTurkishRegionLabel,
} from '../domain/planner';
import { DAY_ORDER } from '../domain/recipes';
import {
  ApplianceTag,
  DayKey,
  MoodTag,
  ProteinTag,
  StoreId,
  UserPreferences,
} from '../domain/types';
import { MiseLogo } from './MiseLogo';

const MOOD_OPTIONS: {
  value: MoodTag;
  subtitle: string;
  icon: typeof Clock;
}[] = [
  { value: 'Speedy Meals', subtitle: 'On the table in ≤30m', icon: Clock },
  { value: 'Light & Fresh', subtitle: 'Crisp bowls & bright greens', icon: Leaf },
  { value: 'Family Favs', subtitle: 'Crowd-pleasing staples', icon: Heart },
  { value: 'Budget Friendly', subtitle: 'Lowest cost per plate', icon: Wallet },
  { value: 'Comfort Food', subtitle: 'Warm pastas & hearty bakes', icon: Flame },
  { value: 'Protein Packed', subtitle: '30g+ protein per serving', icon: Dumbbell },
];

const PROTEIN_OPTIONS: { value: ProteinTag; emoji: string }[] = [
  { value: 'Chicken', emoji: '🍗' },
  { value: 'Beef', emoji: '🥩' },
  { value: 'Lamb', emoji: '🍖' },
  { value: 'Fish', emoji: '🐟' },
  { value: 'Plant-Based', emoji: '🌱' },
];

const APPLIANCE_OPTIONS: { value: ApplianceTag; detail: string; emoji: string }[] = [
  { value: 'Stove', detail: 'Skillets & saucepans', emoji: '🍳' },
  { value: 'Oven', detail: 'Sheet pans & roasts', emoji: '🔥' },
  { value: 'Air Fryer', detail: 'Crisp fast proteins', emoji: '💨' },
  { value: 'Slow Cooker', detail: 'Set-and-forget braises', emoji: '🍲' },
  { value: 'Blender', detail: 'Sauces & dressings', emoji: '🥣' },
  { value: 'Microwave', detail: 'Quick grain & veggie prep', emoji: '⚡' },
];

interface OnboardingFlowProps {
  initialPreferences: UserPreferences;
  onComplete: (prefs: UserPreferences) => void;
  onQuickStart: () => void;
}

export function OnboardingFlow({
  initialPreferences,
  onComplete,
  onQuickStart,
}: OnboardingFlowProps) {
  const [step, setStep] = useState(0);
  const [prefs, setPrefs] = useState<UserPreferences>(initialPreferences);
  const [zipError, setZipError] = useState('');

  const nearbyStores = getNearbyStores(prefs.zipCode);
  const regionLabel = getTurkishRegionLabel(prefs.zipCode);
  const totalSteps = 7;

  const toggleDay = (day: DayKey) => {
    setPrefs((prev) => {
      const exists = prev.cookingDays.includes(day);
      const next = exists
        ? prev.cookingDays.filter((d) => d !== day)
        : [...prev.cookingDays, day];
      return { ...prev, cookingDays: next };
    });
  };

  const toggleMood = (mood: MoodTag) => {
    setPrefs((prev) => {
      const exists = prev.moods.includes(mood);
      const next = exists
        ? prev.moods.filter((m) => m !== mood)
        : [...prev.moods, mood];
      return { ...prev, moods: next };
    });
  };

  const toggleProtein = (protein: ProteinTag) => {
    setPrefs((prev) => {
      const exists = prev.proteins.includes(protein);
      const next = exists
        ? prev.proteins.filter((p) => p !== protein)
        : [...prev.proteins, protein];
      return { ...prev, proteins: next };
    });
  };

  const toggleAppliance = (appliance: ApplianceTag) => {
    setPrefs((prev) => {
      const exists = prev.appliances.includes(appliance);
      const next = exists
        ? prev.appliances.filter((a) => a !== appliance)
        : [...prev.appliances, appliance];
      return { ...prev, appliances: next };
    });
  };

  const handleNext = () => {
    if (step === 0) {
      const digits = prefs.zipCode.replace(/\D/g, '');
      if (digits.length < 5) {
        setZipError('Enter a 5-digit Turkish postal code (e.g. 34710).');
        return;
      }
      setZipError('');
    }
    if (step === 2 && prefs.cookingDays.length === 0) {
      return;
    }
    if (step < totalSteps - 1) {
      setStep((s) => s + 1);
    } else {
      onComplete({ ...prefs, onboardingComplete: true });
    }
  };

  const perMealEstimate =
    prefs.weeklyBudget / Math.max(1, prefs.cookingDays.length);

  return (
    <div className="min-h-screen bg-[#FAFBF9] flex flex-col">
      <header className="w-full max-w-5xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <MiseLogo size="md" />
        <div className="flex items-center gap-4">
          <span className="text-xs font-mono tabular-nums text-[#5C675E]">
            Step {step + 1} of {totalSteps}
          </span>
          <button
            type="button"
            onClick={onQuickStart}
            className="text-sm font-medium text-[#174E31] hover:underline whitespace-nowrap shrink-0 min-h-[44px] px-2 cursor-pointer"
          >
            Load sample week
          </button>
        </div>
      </header>

      <div className="w-full max-w-2xl mx-auto px-6">
        <div className="h-1.5 w-full bg-[#E6EAE3] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#9AD92A] transition-all duration-300 rounded-full"
            style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
          />
        </div>
      </div>

      <main className="flex-1 w-full max-w-2xl mx-auto px-6 py-8 flex flex-col justify-between">
        <div>
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C675E] hover:text-[#182019] mb-6 min-h-[44px] pr-3 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          )}

          {step === 0 && (
            <section className="space-y-6">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#182019] tracking-tight text-balance">
                  pinpointing your local market in Turkey
                </h1>
                <p className="text-base text-[#5C675E] mt-2">
                  Enter your 5-digit postal code to compare Migros, BİM, A101, ŞOK, and CarrefourSA prices near you.
                </p>
              </div>

              <div className="bg-white border border-[#E8ECE6] rounded-2xl p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-12 h-12 rounded-full bg-[#EBF5FA] border border-[#D4E8F2] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-[#174E31]" />
                  </div>
                  <div className="flex-1">
                    <label
                      htmlFor="zip-input"
                      className="block text-xs font-medium text-[#5C675E] mb-1"
                    >
                      Posta Kodu (Postal Code)
                    </label>
                    <input
                      id="zip-input"
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      value={prefs.zipCode}
                      onChange={(e) => {
                        setZipError('');
                        setPrefs((p) => ({
                          ...p,
                          zipCode: e.target.value.replace(/\D/g, '').slice(0, 5),
                        }));
                      }}
                      placeholder="34710"
                      className="w-full text-xl font-mono tabular-nums font-semibold text-[#182019] bg-[#FAFBF9] border border-[#DCE2D9] rounded-xl px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-[#9AD92A]"
                    />
                  </div>
                </div>
                <div className="text-xs text-[#5C675E] sm:text-right">
                  {prefs.zipCode.length === 5
                    ? `5 markets near ${prefs.zipCode} · ${regionLabel}`
                    : 'Enter 5 digits (e.g. 34710)'}
                </div>
              </div>

              {zipError && (
                <p role="alert" className="text-sm font-medium text-[#B91C1C]">
                  {zipError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {nearbyStores.map((store) => {
                  const selected = prefs.selectedStoreId === store.id;
                  return (
                    <button
                      key={store.id}
                      type="button"
                      onClick={() =>
                        setPrefs((p) => ({ ...p, selectedStoreId: store.id as StoreId }))
                      }
                      className={`text-left rounded-2xl p-4 border transition-all cursor-pointer min-h-[88px] ${
                        selected
                          ? 'bg-white border-[#174E31] ring-2 ring-[#9AD92A]/50'
                          : 'bg-white border-[#E8ECE6] hover:border-[#C7D0C4]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-display font-semibold text-base text-[#182019]">
                          {store.name}
                        </span>
                        {selected && (
                          <span className="w-5 h-5 rounded-full bg-[#9AD92A] text-[#182019] flex items-center justify-center shrink-0">
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5C675E] mt-1 tabular-nums">
                        {store.distanceKm.toFixed(1)} km · {store.estimatedPickupWindow}
                      </p>
                      <p className="text-xs text-[#174E31] font-medium mt-2">
                        {store.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {step === 1 && (
            <section className="space-y-8 text-center py-6">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#182019] tracking-tight text-balance">
                  how many people are you cooking for?
                </h1>
                <p className="text-base text-[#5C675E] mt-2">
                  we&apos;ll scale your meals and grocery quantities automatically
                </p>
              </div>

              <div className="flex items-center justify-center gap-8 py-6">
                <button
                  type="button"
                  aria-label="Decrease servings"
                  onClick={() =>
                    setPrefs((p) => ({ ...p, servings: Math.max(1, p.servings - 1) }))
                  }
                  disabled={prefs.servings <= 1}
                  className="w-14 h-14 rounded-full bg-white border border-[#DCE2D9] flex items-center justify-center text-[#182019] hover:bg-[#F2F5F0] disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-5 h-5" />
                </button>

                <div className="min-w-[110px]">
                  <div
                    className="font-display text-6xl font-bold tabular-nums text-[#182019]"
                    data-testid="servings-value"
                  >
                    {prefs.servings}
                  </div>
                  <div className="text-sm text-[#5C675E] mt-1">
                    {prefs.servings === 1 ? 'person' : 'people'}
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="Increase servings"
                  onClick={() =>
                    setPrefs((p) => ({ ...p, servings: Math.min(8, p.servings + 1) }))
                  }
                  disabled={prefs.servings >= 8}
                  className="w-14 h-14 rounded-full bg-white border border-[#DCE2D9] flex items-center justify-center text-[#182019] hover:bg-[#F2F5F0] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="space-y-8 text-center py-4">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#182019] tracking-tight text-balance">
                  which days will you be cooking?
                </h1>
                <p className="text-base text-[#5C675E] mt-2">
                  Pick the nights you want dinners scheduled and groceries bundled.
                </p>
              </div>

              <div className="grid grid-cols-7 gap-2 sm:gap-3 max-w-lg mx-auto">
                {DAY_ORDER.map((day) => {
                  const selected = prefs.cookingDays.includes(day.key);
                  return (
                    <button
                      key={day.key}
                      type="button"
                      aria-label={day.label}
                      aria-pressed={selected}
                      onClick={() => toggleDay(day.key)}
                      className={`h-16 sm:h-20 rounded-2xl border flex flex-col items-center justify-center gap-1 font-display font-semibold transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#9AD92A] border-[#82BE1E] text-[#182019] shadow-xs'
                          : 'bg-white border-[#E8ECE6] text-[#5C675E] hover:border-[#C7D0C4]'
                      }`}
                    >
                      <span className="text-lg">{day.short}</span>
                      <span className="text-[11px] font-sans font-medium opacity-80">
                        {day.label.slice(0, 3)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setPrefs((p) => ({
                      ...p,
                      cookingDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
                    }))
                  }
                  className="text-xs font-medium px-3.5 py-2 rounded-xl bg-[#F2F5F0] text-[#182019] hover:bg-[#E6EAE3] whitespace-nowrap cursor-pointer min-h-[40px]"
                >
                  Weeknights (Mon–Fri)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPrefs((p) => ({
                      ...p,
                      cookingDays: DAY_ORDER.map((d) => d.key),
                    }))
                  }
                  className="text-xs font-medium px-3.5 py-2 rounded-xl bg-[#F2F5F0] text-[#182019] hover:bg-[#E6EAE3] whitespace-nowrap cursor-pointer min-h-[40px]"
                >
                  All 7 days
                </button>
              </div>
              {prefs.cookingDays.length === 0 && (
                <p role="alert" className="text-sm text-[#B91C1C]">
                  Select at least one cooking day to continue.
                </p>
              )}
            </section>
          )}

          {step === 3 && (
            <section className="space-y-8 text-center py-6">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#182019] tracking-tight text-balance">
                  what&apos;s your weekly budget?
                </h1>
                <p className="text-base text-[#5C675E] mt-2">
                  We&apos;ll keep your {prefs.cookingDays.length}-night market cart under this TRY limit.
                </p>
              </div>

              <div className="py-4 space-y-6 max-w-md mx-auto">
                <div>
                  <div className="font-display text-6xl font-bold tabular-nums text-[#182019]">
                    {formatTryWhole(prefs.weeklyBudget)}
                  </div>
                  <p className="text-sm text-[#5C675E] mt-2 tabular-nums">
                    ~{formatTryWhole(perMealEstimate)} per dinner for {prefs.servings}{' '}
                    {prefs.servings === 1 ? 'person' : 'people'}
                  </p>
                </div>

                <div className="px-2">
                  <label htmlFor="budget-slider" className="sr-only">
                    Weekly grocery budget in Turkish Lira
                  </label>
                  <input
                    id="budget-slider"
                    type="range"
                    min={1000}
                    max={7500}
                    step={100}
                    value={prefs.weeklyBudget}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        weeklyBudget: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-[#9AD92A] h-2.5 bg-[#E6EAE3] rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-xs font-mono tabular-nums text-[#5C675E] mt-2">
                    <span>₺1,000</span>
                    <span>₺3,000</span>
                    <span>₺7,500</span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {step === 4 && (
            <section className="space-y-6">
              <div className="text-center">
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#182019] tracking-tight text-balance">
                  what are you in the mood for?
                </h1>
                <p className="text-base text-[#5C675E] mt-2">
                  Pick as many vibes as you like for this week&apos;s rotation.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {MOOD_OPTIONS.map((item) => {
                  const Icon = item.icon;
                  const selected = prefs.moods.includes(item.value);
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleMood(item.value)}
                      className={`p-4 rounded-2xl border text-left flex flex-col justify-between min-h-[112px] transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#9AD92A]/20 border-[#174E31] ring-1 ring-[#174E31]'
                          : 'bg-white border-[#E8ECE6] hover:border-[#C7D0C4]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <Icon className="w-5 h-5 text-[#174E31]" />
                        {selected && (
                          <Check className="w-4 h-4 text-[#174E31] stroke-[2.5]" />
                        )}
                      </div>
                      <div className="mt-3">
                        <div className="font-display font-semibold text-sm text-[#182019]">
                          {item.value}
                        </div>
                        <div className="text-xs text-[#5C675E] mt-0.5">
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {step === 5 && (
            <section className="space-y-6">
              <div className="text-center">
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#182019] tracking-tight text-balance">
                  what do you like?
                </h1>
                <p className="text-base text-[#5C675E] mt-2">
                  Choose the proteins you want included in your dinners.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-lg mx-auto">
                {PROTEIN_OPTIONS.map((item) => {
                  const selected = prefs.proteins.includes(item.value);
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleProtein(item.value)}
                      className={`p-5 rounded-2xl border flex flex-col items-center justify-center gap-2.5 min-h-[116px] transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#9AD92A]/20 border-[#174E31] ring-1 ring-[#174E31]'
                          : 'bg-white border-[#E8ECE6] hover:border-[#C7D0C4]'
                      }`}
                    >
                      <span className="text-3xl" aria-hidden="true">
                        {item.emoji}
                      </span>
                      <span className="font-display font-semibold text-sm text-[#182019]">
                        {item.value}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {step === 6 && (
            <section className="space-y-6">
              <div className="text-center">
                <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#182019] tracking-tight text-balance">
                  what appliances do you have?
                </h1>
                <p className="text-base text-[#5C675E] mt-2">
                  We&apos;ll only pick recipes that fit your kitchen setup.
                </p>
              </div>

              <div className="bg-[#F2F5F0] border border-[#E8ECE6] rounded-2xl p-4 flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-white border border-[#E8ECE6] flex items-center justify-center shrink-0">
                  <ChefHat className="w-5 h-5 text-[#174E31]" />
                </div>
                <p className="text-sm text-[#182019]">
                  Selected:{' '}
                  <span className="font-semibold">
                    {prefs.appliances.length > 0
                      ? prefs.appliances.join(', ')
                      : 'All appliances'}
                  </span>
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {APPLIANCE_OPTIONS.map((item) => {
                  const selected = prefs.appliances.includes(item.value);
                  return (
                    <button
                      key={item.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleAppliance(item.value)}
                      className={`p-4 rounded-2xl border text-left min-h-[96px] transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#9AD92A]/20 border-[#174E31] ring-1 ring-[#174E31]'
                          : 'bg-white border-[#E8ECE6] hover:border-[#C7D0C4]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xl" aria-hidden="true">
                          {item.emoji}
                        </span>
                        {selected && (
                          <Check className="w-4 h-4 text-[#174E31] stroke-[2.5]" />
                        )}
                      </div>
                      <div className="font-display font-semibold text-sm text-[#182019] mt-2">
                        {item.value}
                      </div>
                      <div className="text-xs text-[#5C675E]">{item.detail}</div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <div className="pt-8 pb-4">
          <button
            type="button"
            onClick={handleNext}
            disabled={step === 2 && prefs.cookingDays.length === 0}
            className="w-full h-13 rounded-2xl bg-[#9AD92A] hover:bg-[#8ECD20] active:scale-[0.99] text-[#182019] font-display font-semibold text-base flex items-center justify-center gap-2 transition-all disabled:opacity-45 cursor-pointer"
          >
            {step === totalSteps - 1 ? (
              <>
                <Sparkles className="w-4 h-4" />
                generate plan
              </>
            ) : (
              'continue'
            )}
          </button>
        </div>
      </main>
    </div>
  );
}
