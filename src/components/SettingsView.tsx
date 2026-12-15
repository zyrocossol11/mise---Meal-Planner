import { useEffect, useState } from 'react';
import { Check, MapPin, RotateCcw } from 'lucide-react';
import { getNearbyStores, getTurkishRegionLabel } from '../domain/planner';
import { StoreId, UserPreferences } from '../domain/types';

interface SettingsViewProps {
  preferences: UserPreferences;
  onUpdateStore: (zipCode: string, storeId: StoreId) => void;
  onReplayOnboarding: () => void;
  onResetAllData: () => void;
}

export function SettingsView({
  preferences,
  onUpdateStore,
  onReplayOnboarding,
  onResetAllData,
}: SettingsViewProps) {
  const [zipInput, setZipInput] = useState(preferences.zipCode);

  useEffect(() => {
    setZipInput(preferences.zipCode);
  }, [preferences.zipCode]);

  const effectiveZip = zipInput.length === 5 ? zipInput : preferences.zipCode;
  const stores = getNearbyStores(effectiveZip);
  const regionLabel = getTurkishRegionLabel(zipInput.length >= 2 ? zipInput : effectiveZip);

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#182019] tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-[#5C675E] mt-1">
          Manage your primary Turkish supermarket, postal code, and local planner storage.
        </p>
      </div>

      {/* Store & Postal Code */}
      <div className="bg-white border border-[#E8ECE6] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-[#174E31]" />
            <div>
              <h2 className="font-display font-semibold text-base text-[#182019]">
                Primary Store &amp; Postal Code
              </h2>
              <p className="text-xs text-[#5C675E]">
                Region: {regionLabel}
                {zipInput.length > 0 && zipInput.length < 5 && ' · Enter 5 digits'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="settings-zip" className="text-xs text-[#5C675E]">
              Postal Code
            </label>
            <input
              id="settings-zip"
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={zipInput}
              onChange={(e) => {
                const cleaned = e.target.value.replace(/\D/g, '').slice(0, 5);
                setZipInput(cleaned);
                if (cleaned.length === 5) {
                  onUpdateStore(cleaned, preferences.selectedStoreId);
                }
              }}
              onBlur={() => {
                if (zipInput.length !== 5) {
                  setZipInput(preferences.zipCode);
                }
              }}
              className="w-24 font-mono tabular-nums text-sm font-semibold bg-[#FAFBF9] border border-[#DCE2D9] rounded-xl px-3 py-2 text-[#182019]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {stores.map((store) => {
            const active = store.id === preferences.selectedStoreId;
            return (
              <button
                key={store.id}
                type="button"
                onClick={() => onUpdateStore(effectiveZip, store.id)}
                className={`p-4 rounded-xl border text-left flex items-start justify-between gap-2 cursor-pointer ${
                  active
                    ? 'bg-[#9AD92A]/20 border-[#174E31]'
                    : 'bg-[#FAFBF9] border-[#E8ECE6] hover:border-[#C7D0C4]'
                }`}
              >
                <div>
                  <div className="font-display font-semibold text-sm text-[#182019]">
                    {store.name}
                  </div>
                  <div className="text-xs text-[#5C675E] mt-0.5 tabular-nums">
                    {store.distanceKm.toFixed(1)} km · {store.estimatedPickupWindow}
                  </div>
                </div>
                {active && <Check className="w-4 h-4 text-[#174E31] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Wizard & Reset */}
      <div className="bg-white border border-[#E8ECE6] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-semibold text-base text-[#182019]">
            Guided Setup &amp; Local Storage
          </h2>
          <p className="text-xs text-[#5C675E] mt-1">
            Plans, custom groceries, and checked items are saved directly in your browser.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onReplayOnboarding}
            className="px-4 py-2.5 rounded-xl bg-[#F2F5F0] hover:bg-[#E6EAE3] text-xs font-semibold text-[#182019] whitespace-nowrap cursor-pointer min-h-[44px]"
          >
            Replay onboarding
          </button>
          <button
            type="button"
            onClick={onResetAllData}
            className="px-4 py-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-xs font-semibold text-[#B91C1C] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer min-h-[44px]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset all data
          </button>
        </div>
      </div>
    </div>
  );
}
