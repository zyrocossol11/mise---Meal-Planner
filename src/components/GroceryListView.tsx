import { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { formatTry, getStoreById, getTurkishRegionLabel } from '../domain/planner';
import {
  AisleCategory,
  GroceryListItem,
  LivePricingState,
  StoreId,
} from '../domain/types';

interface GroceryListViewProps {
  items: GroceryListItem[];
  storeId: StoreId;
  zipCode: string;
  livePricing: LivePricingState;
  onRefreshLivePrices: () => void;
  onBack: () => void;
  onToggleItem: (key: string) => void;
  onAddCustomItem: (name: string, quantityLabel: string, estimatedPrice: number) => void;
  onRemoveCustomItem: (key: string) => void;
  onOpenShopCart: () => void;
  onClearChecked: () => void;
}

export function GroceryListView({
  items,
  storeId,
  zipCode,
  livePricing,
  onRefreshLivePrices,
  onBack,
  onToggleItem,
  onAddCustomItem,
  onRemoveCustomItem,
  onOpenShopCart,
  onClearChecked,
}: GroceryListViewProps) {
  const [hideChecked, setHideChecked] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customQty, setCustomQty] = useState('1 adet');
  const [customPrice, setCustomPrice] = useState('65');
  const [formError, setFormError] = useState('');

  const store = getStoreById(storeId);
  const region = getTurkishRegionLabel(zipCode);
  const totalCount = items.length;
  const doneCount = items.filter((i) => i.checked).length;
  const totalCost = items.reduce((sum, i) => sum + i.estimatedPrice, 0);
  const progressPct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

  const visibleItems = hideChecked ? items.filter((i) => !i.checked) : items;

  const grouped = new Map<AisleCategory, GroceryListItem[]>();
  for (const item of visibleItems) {
    const bucket = grouped.get(item.aisle) ?? [];
    bucket.push(item);
    grouped.set(item.aisle, bucket);
  }

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) {
      setFormError('Enter an item name.');
      return;
    }
    const parsedPrice = Math.max(5, Number(customPrice) || 65);
    onAddCustomItem(trimmed, customQty.trim() || '1 adet', parsedPrice);
    setCustomName('');
    setCustomQty('1 adet');
    setCustomPrice('65');
    setFormError('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Back to meal plan"
            onClick={onBack}
            className="w-11 h-11 rounded-full bg-white border border-[#E8ECE6] hover:bg-[#F2F5F0] flex items-center justify-center text-[#182019] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#182019] tracking-tight">
              Grocery list
            </h1>
            <p className="text-xs text-[#5C675E] font-mono tabular-nums">
              {store.name} · {zipCode} ({region}) · Est. {formatTry(totalCost)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenShopCart}
          className="h-12 px-6 rounded-full bg-[#174E31] hover:bg-[#123E27] active:scale-[0.98] text-white font-display font-semibold text-sm inline-flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <ShoppingCart className="w-4 h-4" />
          Shop Ingredients
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      <div className="bg-white border border-[#E8ECE6] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-1">
          <div className="w-24 h-2 bg-[#EEF2EC] rounded-full overflow-hidden shrink-0">
            <div
              className="h-full bg-[#9AD92A] rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span
            className="text-sm font-mono tabular-nums font-medium text-[#182019]"
            data-testid="grocery-done-counter"
          >
            {doneCount}/{totalCount} done
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefreshLivePrices}
            disabled={livePricing.status === 'loading'}
            className="px-3.5 py-2 rounded-xl bg-[#F2F5F0] hover:bg-[#E6EAE3] text-xs font-medium text-[#174E31] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50 min-h-[40px]"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                livePricing.status === 'loading' ? 'animate-spin' : ''
              }`}
            />
            {livePricing.status === 'loading'
              ? 'Checking prices...'
              : 'Check live prices'}
          </button>

          <button
            type="button"
            onClick={() => setHideChecked((v) => !v)}
            className="px-3.5 py-2 rounded-xl bg-[#F2F5F0] hover:bg-[#E6EAE3] text-xs font-medium text-[#182019] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            {hideChecked ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            {hideChecked ? 'Show checked' : 'Hide checked'}
          </button>

          {doneCount > 0 && (
            <button
              type="button"
              onClick={onClearChecked}
              className="px-3.5 py-2 rounded-xl bg-[#F2F5F0] hover:bg-[#E6EAE3] text-xs font-medium text-[#182019] whitespace-nowrap cursor-pointer min-h-[40px]"
            >
              Uncheck all
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="px-4 py-2 rounded-xl bg-[#9AD92A]/30 hover:bg-[#9AD92A]/45 text-xs font-semibold text-[#174E31] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer min-h-[40px]"
          >
            <Plus className="w-3.5 h-3.5" />
            Add groceries
          </button>
        </div>
      </div>

      {livePricing.status === 'error' && livePricing.errorMessage && (
        <div
          role="alert"
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#B91C1C]"
        >
          <span>{livePricing.errorMessage}</span>
          <button
            type="button"
            onClick={onRefreshLivePrices}
            className="font-semibold underline whitespace-nowrap cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="bg-white border border-[#D4DFCF] rounded-2xl p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="custom-grocery-name"
                className="block text-xs font-medium text-[#5C675E] mb-1"
              >
                Item name
              </label>
              <input
                id="custom-grocery-name"
                type="text"
                value={customName}
                onChange={(e) => {
                  setFormError('');
                  setCustomName(e.target.value);
                }}
                placeholder="e.g. Ayran, Maden Suyu, Zeytinyağı"
                className="w-full bg-[#FAFBF9] border border-[#DCE2D9] rounded-xl px-3 py-2 text-sm text-[#182019] min-h-[44px]"
              />
            </div>
            <div>
              <label
                htmlFor="custom-grocery-qty"
                className="block text-xs font-medium text-[#5C675E] mb-1"
              >
                Quantity
              </label>
              <input
                id="custom-grocery-qty"
                type="text"
                value={customQty}
                onChange={(e) => setCustomQty(e.target.value)}
                placeholder="1 adet"
                className="w-full bg-[#FAFBF9] border border-[#DCE2D9] rounded-xl px-3 py-2 text-sm text-[#182019] min-h-[44px]"
              />
            </div>
            <div>
              <label
                htmlFor="custom-grocery-price"
                className="block text-xs font-medium text-[#5C675E] mb-1"
              >
                Est. price (₺)
              </label>
              <input
                id="custom-grocery-price"
                type="number"
                step="5"
                min="5"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                className="w-full bg-[#FAFBF9] border border-[#DCE2D9] rounded-xl px-3 py-2 text-sm font-mono tabular-nums text-[#182019] min-h-[44px]"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs font-medium text-[#B91C1C]">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded-xl text-xs font-medium text-[#5C675E] hover:bg-[#F2F5F0] cursor-pointer min-h-[40px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#174E31] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
            >
              Save item
            </button>
          </div>
        </form>
      )}

      {visibleItems.length === 0 ? (
        <div className="bg-white border border-[#E8ECE6] rounded-2xl p-8 text-center">
          <p className="font-display text-lg font-semibold text-[#182019]">
            {totalCount === 0
              ? 'Your grocery list is empty'
              : 'All grocery items are checked off'}
          </p>
          <p className="text-sm text-[#5C675E] mt-1">
            {totalCount === 0
              ? 'Schedule dinners in your weekly plan or add custom items above.'
              : 'Toggle "Show checked" to review bought items.'}
          </p>
        </div>
      ) : (
        <div className="columns-1 lg:columns-2 gap-6 space-y-6">
          {Array.from(grouped.entries()).map(([aisle, aisleItems]) => (
            <section key={aisle} className="break-inside-avoid space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5C675E] px-1">
                {aisle}
              </h2>
              <div className="bg-white border border-[#E8ECE6] rounded-2xl divide-y divide-[#EEF2EC]">
                {aisleItems.map((item) => (
                  <div
                    key={item.ingredientKey}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span
                        className="w-9 h-9 rounded-full bg-[#FAFBF9] border border-[#EEF2EC] flex items-center justify-center text-lg shrink-0"
                        aria-hidden="true"
                      >
                        {item.icon}
                      </span>
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-semibold truncate ${
                            item.checked
                              ? 'line-through text-[#8D968E]'
                              : 'text-[#182019]'
                          }`}
                        >
                          {item.name}
                        </div>
                        <div className="text-xs text-[#5C675E] truncate">
                          {item.neededLabel}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <div className="text-xs font-mono tabular-nums font-medium text-[#182019]">
                          {item.packLabel}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-[#5C675E]">
                          {formatTry(item.estimatedPrice)}
                        </div>
                      </div>

                      {item.isCustom && (
                        <button
                          type="button"
                          aria-label={`Remove ${item.name}`}
                          onClick={() => onRemoveCustomItem(item.ingredientKey)}
                          className="w-9 h-9 rounded-full hover:bg-[#FEF2F2] text-[#8D968E] hover:text-[#B91C1C] flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={item.checked}
                        aria-label={`Mark ${item.name} as ${item.checked ? 'unbought' : 'bought'}`}
                        onClick={() => onToggleItem(item.ingredientKey)}
                        className="w-11 h-11 flex items-center justify-center cursor-pointer"
                      >
                        <span
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                            item.checked
                              ? 'bg-[#9AD92A] text-[#182019]'
                              : 'border-2 border-[#D4DDD1] bg-white hover:border-[#9AD92A]'
                          }`}
                        >
                          {item.checked && <Check className="w-4 h-4 stroke-[2.75]" />}
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
