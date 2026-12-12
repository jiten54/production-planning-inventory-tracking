import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { ComputedInventoryRecord, RawProductionRecord } from '../types/inventory';
import { StatusLabel } from './InventoryLedgerTable';

interface SkuInspectorDrawerProps {
  record: ComputedInventoryRecord | null;
  onClose: () => void;
  onUpdateField: (
    productId: string,
    field: keyof Pick<
      RawProductionRecord,
      | 'materialReceived'
      | 'materialConsumed'
      | 'plannedProduction'
      | 'actualProduction'
      | 'pendingOrders'
      | 'reorderLevel'
    >,
    value: number
  ) => void;
  onResetSku: (productId: string) => void;
}

export const SkuInspectorDrawer: React.FC<SkuInspectorDrawerProps> = ({
  record,
  onClose,
  onUpdateField,
  onResetSku,
}) => {
  if (!record) return null;

  const suggestedPoQty = Math.max(
    0,
    Math.ceil(record.reorderLevel * 1.6 + record.materialShortageQty - record.closingStock)
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-900">{record.productId}</span>
              <span aria-hidden="true">·</span>
              <span>{record.productLine}</span>
              <span aria-hidden="true">·</span>
              <span>{record.dataOrigin}</span>
            </div>
            <h2 className="mt-1 truncate font-display text-lg font-bold text-slate-900">
              {record.productName}
            </h2>
            <p className="text-xs text-slate-600">{record.rawMaterialName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="rounded-md border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Status & Lead Time */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <StatusLabel status={record.operationalStatus} />
            <div className="font-mono text-xs text-slate-600 tabular-nums">
              Lead time {record.supplierLeadTimeDays}d · Est. delay {record.estimatedDelayDays}d
            </div>
          </div>

          {/* Calculated MRP Breakdown */}
          <div>
            <h3 className="font-display text-xs font-semibold tracking-wide text-slate-500">
              Calculated Inventory &amp; Production Metrics
            </h3>
            <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
              <div className="flex items-center justify-between px-4 py-2.5 text-xs">
                <span className="text-slate-600">Inventory Balance (Closing Stock)</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {record.closingStock.toLocaleString()} {record.unit}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 text-xs">
                <span className="text-slate-600">
                  BOM Requirement ({record.materialPerUnit} {record.unit}/unit × {record.pendingOrders} orders)
                </span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {record.pendingOrderMaterialReq.toLocaleString()} {record.unit}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 text-xs">
                <span className="text-slate-600">Stock Availability Coverage</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    record.stockAvailabilityPct < 100 ? 'text-red-700' : 'text-emerald-700'
                  }`}
                >
                  {record.stockAvailabilityPct.toFixed(1)}% ({record.producibleUnitsRemaining} units buildable)
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 text-xs">
                <span className="text-slate-600">Material Shortage (Order Deficit)</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    record.materialShortageQty > 0 ? 'text-red-700' : 'text-slate-700'
                  }`}
                >
                  {record.materialShortageQty > 0
                    ? `${record.materialShortageQty.toLocaleString()} ${record.unit} ($${record.shortageRiskValueUsd.toLocaleString()})`
                    : 'None'}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 text-xs">
                <span className="text-slate-600">Production Achievement</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {record.productionAchievementPct.toFixed(1)}% ({record.actualProduction} /{' '}
                  {record.plannedProduction})
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 text-xs">
                <span className="text-slate-600">Consumption / Capacity Utilization</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {record.inventoryUtilizationPct.toFixed(1)}% burn · {record.warehouseCapacityPct.toFixed(1)}% bin cap
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 text-xs">
                <span className="text-slate-600">BOM Consumption Variance (Scrap/Yield)</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {record.consumptionVariance >= 0 ? '+' : ''}
                  {record.consumptionVariance} {record.unit}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive What-If Controls */}
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xs font-semibold tracking-wide text-slate-500">
                Interactive What-If Simulator
              </h3>
              <button
                type="button"
                onClick={() => onResetSku(record.productId)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3 w-3" />
                Reset SKU
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="block rounded-md border border-slate-200 p-3">
                <span className="block text-[11px] font-medium text-slate-600">
                  Material Received ({record.unit})
                </span>
                <input
                  type="number"
                  min={0}
                  value={record.materialReceived}
                  onChange={(e) =>
                    onUpdateField(record.productId, 'materialReceived', Math.max(0, Number(e.target.value)))
                  }
                  className="mt-1 w-full rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block rounded-md border border-slate-200 p-3">
                <span className="block text-[11px] font-medium text-slate-600">
                  Material Consumed ({record.unit})
                </span>
                <input
                  type="number"
                  min={0}
                  value={record.materialConsumed}
                  onChange={(e) =>
                    onUpdateField(record.productId, 'materialConsumed', Math.max(0, Number(e.target.value)))
                  }
                  className="mt-1 w-full rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block rounded-md border border-slate-200 p-3">
                <span className="block text-[11px] font-medium text-slate-600">
                  Planned Production (units)
                </span>
                <input
                  type="number"
                  min={1}
                  value={record.plannedProduction}
                  onChange={(e) =>
                    onUpdateField(record.productId, 'plannedProduction', Math.max(1, Number(e.target.value)))
                  }
                  className="mt-1 w-full rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block rounded-md border border-slate-200 p-3">
                <span className="block text-[11px] font-medium text-slate-600">
                  Actual Production (units)
                </span>
                <input
                  type="number"
                  min={0}
                  value={record.actualProduction}
                  onChange={(e) =>
                    onUpdateField(record.productId, 'actualProduction', Math.max(0, Number(e.target.value)))
                  }
                  className="mt-1 w-full rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block rounded-md border border-slate-200 p-3">
                <span className="block text-[11px] font-medium text-slate-600">
                  Pending Orders (units)
                </span>
                <input
                  type="number"
                  min={0}
                  value={record.pendingOrders}
                  onChange={(e) =>
                    onUpdateField(record.productId, 'pendingOrders', Math.max(0, Number(e.target.value)))
                  }
                  className="mt-1 w-full rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block rounded-md border border-slate-200 p-3">
                <span className="block text-[11px] font-medium text-slate-600">
                  Reorder Level ({record.unit})
                </span>
                <input
                  type="number"
                  min={0}
                  value={record.reorderLevel}
                  onChange={(e) =>
                    onUpdateField(record.productId, 'reorderLevel', Math.max(0, Number(e.target.value)))
                  }
                  className="mt-1 w-full rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-sm text-slate-900 tabular-nums focus:border-blue-600 focus:bg-white focus:outline-none"
                />
              </label>
            </div>

            {suggestedPoQty > 0 && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50/60 px-4 py-3">
                <div className="text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">Recommended Replenishment:</span>{' '}
                  +{suggestedPoQty.toLocaleString()} {record.unit}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateField(
                      record.productId,
                      'materialReceived',
                      record.materialReceived + suggestedPoQty
                    )
                  }
                  className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                >
                  Simulate PO Receipt
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
