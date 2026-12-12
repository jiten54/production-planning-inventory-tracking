import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import type { ComputedInventoryRecord, OperationalStatus } from '../types/inventory';

interface InventoryLedgerTableProps {
  records: ComputedInventoryRecord[];
  onSelectSku: (productId: string) => void;
  selectedSkuId?: string | null;
}

type SortKey =
  | 'productId'
  | 'closingStock'
  | 'productionAchievementPct'
  | 'stockAvailabilityPct'
  | 'materialShortageQty'
  | 'inventoryUtilizationPct';

export const StatusLabel: React.FC<{ status: OperationalStatus }> = ({ status }) => {
  if (status === 'Critical Shortage') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
        Critical Shortage
      </span>
    );
  }
  if (status === 'Low Stock Alert') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        Low Stock Alert
      </span>
    );
  }
  if (status === 'Production Delay') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        Production Delay
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
      Healthy
    </span>
  );
};

export const InventoryLedgerTable: React.FC<InventoryLedgerTableProps> = ({
  records,
  onSelectSku,
  selectedSkuId,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('productId');
  const [sortAsc, setSortAsc] = useState(true);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? records.filter(
          (r) =>
            r.productId.toLowerCase().includes(q) ||
            r.productName.toLowerCase().includes(q) ||
            r.rawMaterialName.toLowerCase().includes(q) ||
            r.productLine.toLowerCase().includes(q)
        )
      : [...records];

    list.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'string' && typeof bv === 'string') {
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      }
      return sortAsc ? Number(av) - Number(bv) : Number(bv) - Number(av);
    });
    return list;
  }, [records, searchQuery, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(key === 'productId');
    }
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900">
            Production &amp; Raw Material Inventory Ledger
          </h3>
          <p className="text-xs text-slate-500">
            Click any row to inspect BOM balance and simulate stock receipts or order changes
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search SKU, material, or line..."
            className="w-full rounded-md border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {filteredAndSorted.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-medium text-slate-700">No matching manufacturing records</p>
          <p className="mt-1 text-xs text-slate-500">
            Clear your search query or change sidebar filters to restore SKU rows.
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-3 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="px-4 py-3 font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('productId')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Product &amp; Raw Material
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Opening</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Received</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Consumed</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('closingStock')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Closing
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">ROP</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">
                  Plan / Actual
                </th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('productionAchievementPct')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Achieve %
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Pending</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('stockAvailabilityPct')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Avail %
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('materialShortageQty')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Shortage
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('inventoryUtilizationPct')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 whitespace-nowrap"
                  >
                    Util %
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold whitespace-nowrap">Status</th>
                <th className="px-3 py-3 text-right font-semibold whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAndSorted.map((r) => {
                const isSelected = selectedSkuId === r.productId;
                return (
                  <tr
                    key={r.productId}
                    onClick={() => onSelectSku(r.productId)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-slate-900">
                          {r.productId}
                        </span>
                        <span className="text-slate-300">/</span>
                        <span className="font-medium text-slate-800">{r.productName}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {r.rawMaterialName} · {r.productLine}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {r.openingStock.toLocaleString()} {r.unit}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      +{r.materialReceived.toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {r.materialConsumed.toLocaleString()}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                        r.lowStockAlert ? 'text-red-700' : 'text-slate-900'
                      }`}
                    >
                      {r.closingStock.toLocaleString()} {r.unit}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-500 tabular-nums whitespace-nowrap">
                      {r.reorderLevel.toLocaleString()}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {r.plannedProduction} / {r.actualProduction}
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                        r.productionAchievementPct < 85 ? 'text-amber-700' : 'text-slate-900'
                      }`}
                    >
                      {r.productionAchievementPct.toFixed(1)}%
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {r.pendingOrders} u
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                        r.stockAvailabilityPct < 100 ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {r.stockAvailabilityPct.toFixed(1)}%
                    </td>
                    <td
                      className={`px-3 py-2.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                        r.materialShortageQty > 0 ? 'text-red-700' : 'text-slate-400'
                      }`}
                    >
                      {r.materialShortageQty > 0 ? `-${r.materialShortageQty} ${r.unit}` : '0'}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums whitespace-nowrap">
                      {r.inventoryUtilizationPct.toFixed(1)}%
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusLabel status={r.operationalStatus} />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectSku(r.productId);
                        }}
                        className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
                      >
                        <SlidersHorizontal className="h-3 w-3" />
                        Simulate
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
