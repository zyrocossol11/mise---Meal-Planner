import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  RefreshCw,
  Store,
  X,
} from 'lucide-react';
import {
  buildStoreComparison,
  formatGroceryClipboardText,
  formatGroceryCsv,
  formatTry,
  getStoreById,
  getTurkishRegionLabel,
} from '../domain/planner';
import {
  CustomGroceryInput,
  DayKey,
  GroceryListItem,
  LivePricingState,
  Recipe,
  StoreId,
} from '../domain/types';

interface ShopIngredientsModalProps {
  items: GroceryListItem[];
  dayAssignments: Partial<Record<DayKey, Recipe>>;
  servings: number;
  weeklyBudget: number;
  selectedStoreId: StoreId;
  zipCode: string;
  customGroceries: CustomGroceryInput[];
  livePricing: LivePricingState;
  onRefreshLivePrices: () => void;
  onSwitchStore: (storeId: StoreId) => void;
  onClose: () => void;
}

export function ShopIngredientsModal({
  items,
  dayAssignments,
  servings,
  weeklyBudget,
  selectedStoreId,
  zipCode,
  customGroceries,
  livePricing,
  onRefreshLivePrices,
  onSwitchStore,
  onClose,
}: ShopIngredientsModalProps) {
  const [copied, setCopied] = useState(false);

  const activeStore = getStoreById(selectedStoreId);
  const regionLabel = getTurkishRegionLabel(zipCode);
  const comparison = buildStoreComparison(
    dayAssignments,
    servings,
    weeklyBudget,
    customGroceries,
    livePricing.pricesByStore
  );
  const currentTotal = items.reduce((sum, i) => sum + i.estimatedPrice, 0);

  const handleCopy = async () => {
    const text = formatGroceryClipboardText(
      items,
      `${activeStore.name} (${zipCode} ${regionLabel})`
    );
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadCsv = () => {
    const csv = formatGroceryCsv(items, activeStore.name);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mise-grocery-list-${activeStore.id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-cart-title"
    >
      <div className="w-full sm:max-w-2xl max-h-[90vh] bg-white rounded-t-3xl sm:rounded-3xl border border-[#E8ECE6] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8ECE6] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Store className="w-5 h-5 text-[#174E31]" />
            <h2
              id="shop-cart-title"
              className="font-display text-xl font-bold text-[#182019]"
            >
              Store Cart Breakdown
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close store cart breakdown"
            onClick={onClose}
            className="w-10 h-10 rounded-full hover:bg-[#F2F5F0] flex items-center justify-center text-[#5C675E] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Active Store Summary */}
          <div className="bg-[#FAFBF9] border border-[#E8ECE6] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-[#5C675E]">
                Selected Pickup Store · Postal Code {zipCode} ({regionLabel})
              </div>
              <div className="font-display text-lg font-bold text-[#182019] mt-0.5">
                {activeStore.name}
              </div>
              <div className="text-xs text-[#5C675E] mt-0.5">
                {activeStore.estimatedPickupWindow} · {items.length} pack items
              </div>
            </div>
            <div className="sm:text-right">
              <div className="text-xs text-[#5C675E]">Estimated Cart</div>
              <div className="font-display text-3xl font-bold tabular-nums text-[#174E31]">
                {formatTry(currentTotal)}
              </div>
            </div>
          </div>

          {/* Nearby Store Comparison */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h3 className="font-display text-sm font-semibold text-[#182019]">
                Compare Nearby Turkish Supermarkets
              </h3>
              <button
                type="button"
                onClick={onRefreshLivePrices}
                disabled={livePricing.status === 'loading'}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#174E31] hover:underline disabled:opacity-45 cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    livePricing.status === 'loading' ? 'animate-spin' : ''
                  }`}
                />
                {livePricing.status === 'loading'
                  ? 'Checking live prices...'
                  : 'Re-check live prices'}
              </button>
            </div>
            {livePricing.status === 'error' && livePricing.errorMessage && (
              <p role="alert" className="text-xs font-medium text-[#B91C1C] mb-2.5">
                {livePricing.errorMessage}
              </p>
            )}
            <div className="border border-[#E8ECE6] rounded-2xl divide-y divide-[#EEF2EC] overflow-hidden">
              {comparison.map((entry) => {
                const isSelected = entry.store.id === selectedStoreId;
                return (
                  <div
                    key={entry.store.id}
                    className={`px-4 py-3 flex items-center justify-between gap-3 ${
                      isSelected ? 'bg-[#9AD92A]/15' : 'bg-white'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold text-[#182019]">
                        {entry.store.name}
                      </div>
                      <div className="text-xs text-[#5C675E] tabular-nums">
                        {entry.deltaFromBudget >= 0
                          ? `${formatTry(entry.deltaFromBudget)} under budget`
                          : `${formatTry(Math.abs(entry.deltaFromBudget))} over budget`}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono tabular-nums text-sm font-semibold text-[#182019]">
                        {formatTry(entry.totalEstimatedCost)}
                      </span>
                      {isSelected ? (
                        <span className="text-xs font-semibold text-[#174E31] inline-flex items-center gap-1 whitespace-nowrap">
                          <Check className="w-3.5 h-3.5" />
                          Active
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSwitchStore(entry.store.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#F2F5F0] hover:bg-[#E6EAE3] text-xs font-medium text-[#182019] whitespace-nowrap cursor-pointer min-h-[36px]"
                        >
                          Switch
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Itemized pack preview */}
          <div>
            <h3 className="font-display text-sm font-semibold text-[#182019] mb-2.5">
              Itemized Store Packs ({items.length})
            </h3>
            <div className="border border-[#E8ECE6] rounded-2xl divide-y divide-[#EEF2EC] max-h-60 overflow-y-auto">
              {items.map((item) => (
                <div
                  key={item.ingredientKey}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <span className="text-[#182019] truncate">
                    <span aria-hidden="true" className="mr-2">
                      {item.icon}
                    </span>
                    {item.name}
                  </span>
                  <span className="font-mono tabular-nums text-xs text-[#5C675E] shrink-0">
                    {item.packLabel} · {formatTry(item.estimatedPrice)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {livePricing.sources.length > 0 && (
            <div>
              <h3 className="font-display text-sm font-semibold text-[#182019] mb-2">
                Live Market Price Sources
              </h3>
              <ul className="border border-[#E8ECE6] rounded-2xl divide-y divide-[#EEF2EC] bg-[#FAFBF9]">
                {livePricing.sources
                  .filter((src) => {
                    try {
                      const u = new URL(src.uri);
                      return u.protocol === 'https:' || u.protocol === 'http:';
                    } catch {
                      return false;
                    }
                  })
                  .map((src) => (
                    <li key={src.uri}>
                      <a
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#174E31] hover:bg-[#F2F5F0]"
                      >
                        <span className="truncate font-medium">{src.title}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </div>

        {/* Export actions */}
        <div className="px-6 py-4 border-t border-[#E8ECE6] bg-[#FAFBF9] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#DCE2D9] hover:bg-[#F2F5F0] text-xs font-semibold text-[#182019] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer min-h-[44px]"
            >
              {copied ? <Check className="w-4 h-4 text-[#174E31]" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy list'}
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#DCE2D9] hover:bg-[#F2F5F0] text-xs font-semibold text-[#182019] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer min-h-[44px]"
            >
              <Download className="w-4 h-4" />
              Download CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#DCE2D9] hover:bg-[#F2F5F0] text-xs font-semibold text-[#182019] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer min-h-[44px]"
            >
              <Printer className="w-4 h-4" />
              Print
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#174E31] text-white text-xs font-semibold whitespace-nowrap cursor-pointer min-h-[44px]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
