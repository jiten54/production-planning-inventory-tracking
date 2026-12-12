import React from 'react';
import { AlertCircle, AlertTriangle, ArrowRight, CheckCircle2, PackagePlus } from 'lucide-react';
import type { ComputedInventoryRecord, RecommendationItem } from '../types/inventory';

interface AlertsAndRecommendationsViewProps {
  records: ComputedInventoryRecord[];
  recommendations: RecommendationItem[];
  onSimulatePoReceipt: (productId: string, addQty: number) => void;
  onSelectSku: (productId: string) => void;
}

export const AlertsAndRecommendationsView: React.FC<AlertsAndRecommendationsViewProps> = ({
  records,
  recommendations,
  onSimulatePoReceipt,
  onSelectSku,
}) => {
  const alerts = records
    .filter((r) => r.lowStockAlert || r.materialShortageQty > 0 || r.productionAchievementPct < 85)
    .sort((a, b) => b.materialShortageQty - a.materialShortageQty || b.reorderDeficitQty - a.reorderDeficitQty);

  return (
    <div className="space-y-6">
      {/* Low-Stock & Shortage Alert Queue */}
      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Low-Stock Reorder Alerts &amp; Production Delay Risks
            </h3>
            <p className="text-xs text-slate-500">
              Prioritized replenishment queue based on reorder thresholds, pending order BOM requirements, and supplier lead times
            </p>
          </div>
          <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
            {alerts.length} active items
          </span>
        </div>

        {alerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-10 text-center">
            <CheckCircle2 className="h-8 w-8 text-emerald-700" />
            <p className="mt-2 text-sm font-semibold text-slate-900">
              All Monitored SKUs Are Above Safety Thresholds
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              No active reorder level breaches or material shortages detected in the current simulation state.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {alerts.map((r) => {
              const isCritical = r.materialShortageQty > 0;
              const suggestedOrder = Math.max(
                100,
                Math.ceil(r.reorderLevel * 1.6 + r.materialShortageQty - r.closingStock)
              );

              return (
                <div
                  key={r.productId}
                  className="flex flex-col justify-between gap-4 px-5 py-4 lg:flex-row lg:items-center"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {isCritical ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                          <AlertCircle className="h-3.5 w-3.5" />
                          Critical Shortage
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {r.operationalStatus}
                        </span>
                      )}
                      <span className="text-slate-300">·</span>
                      <span className="font-mono font-semibold text-slate-900">{r.productId}</span>
                      <span className="text-slate-300">·</span>
                      <span className="font-medium text-slate-800">{r.rawMaterialName}</span>
                    </div>

                    <p className="text-xs text-slate-600">
                      Closing stock is{' '}
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {r.closingStock.toLocaleString()} {r.unit}
                      </span>{' '}
                      against a reorder level of{' '}
                      <span className="font-mono tabular-nums">
                        {r.reorderLevel.toLocaleString()} {r.unit}
                      </span>
                      . Pending orders ({r.pendingOrders} units) require{' '}
                      <span className="font-mono tabular-nums">
                        {r.pendingOrderMaterialReq.toLocaleString()} {r.unit}
                      </span>
                      {r.materialShortageQty > 0
                        ? `, leaving a ${r.materialShortageQty.toLocaleString()} ${r.unit} shortage (${r.estimatedDelayDays}-day delay exposure).`
                        : `. Production achievement is ${r.productionAchievementPct}%.`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectSku(r.productId)}
                      className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      Inspect BOM
                    </button>
                    <button
                      type="button"
                      onClick={() => onSimulatePoReceipt(r.productId, suggestedOrder)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
                    >
                      <PackagePlus className="h-3.5 w-3.5" />
                      Simulate +{suggestedOrder.toLocaleString()} {r.unit} PO
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Practical Recommendations */}
      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Practical Recommendations for Inventory Control &amp; Production Planning
          </h3>
          <p className="text-xs text-slate-500">
            Actionable analyst playbooks dynamically derived from current stock imbalances and capacity shortfalls
          </p>
        </div>

        <div className="divide-y divide-slate-100">
          {recommendations.map((rec, idx) => (
            <div key={rec.id} className="px-5 py-4">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-mono font-semibold text-slate-400">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span
                  className={`font-semibold ${
                    rec.priority === 'Urgent'
                      ? 'text-red-700'
                      : rec.priority === 'High'
                        ? 'text-amber-700'
                        : rec.priority === 'Medium'
                          ? 'text-blue-700'
                          : 'text-teal-700'
                  }`}
                >
                  {rec.priority} Priority
                </span>
                <span className="text-slate-300">·</span>
                <span className="font-medium text-slate-600">{rec.category}</span>
                <span className="text-slate-300">·</span>
                <span className="font-mono text-slate-500">
                  {rec.affectedSkus.join(', ')}
                </span>
              </div>

              <h4 className="mt-1.5 font-display text-sm font-semibold text-slate-900">
                {rec.title}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">{rec.rationale}</p>

              <div className="mt-2.5 flex items-start gap-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-800">
                <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700" />
                <span>
                  <strong className="font-semibold">Recommended Action:</strong> {rec.action}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
