import React, { useState } from 'react';
import type { ComputedInventoryRecord } from '../types/inventory';

interface AnalyticsChartsProps {
  records: ComputedInventoryRecord[];
  onSelectSku?: (productId: string) => void;
}

export const AnalyticsCharts: React.FC<AnalyticsChartsProps> = ({ records, onSelectSku }) => {
  const [hoveredProdIdx, setHoveredProdIdx] = useState<number | null>(null);
  const [hoveredStockIdx, setHoveredStockIdx] = useState<number | null>(null);
  const [hoveredLineIdx, setHoveredLineIdx] = useState<number | null>(null);

  if (records.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-10 text-center">
        <p className="text-sm font-medium text-slate-700">No SKU records match your active filter.</p>
        <p className="mt-1 text-xs text-slate-500">Adjust product line or alert filters to view charts.</p>
      </div>
    );
  }

  // 1. Planned vs Actual Production Geometry
  const maxProd = Math.max(100, ...records.map((r) => Math.max(r.plannedProduction, r.actualProduction)));
  const prodChartW = 640;
  const prodChartH = 260;
  const padL = 44;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = prodChartW - padL - padR;
  const innerH = prodChartH - padT - padB;
  const groupW = innerW / records.length;
  const barW = Math.max(6, Math.min(16, groupW * 0.34));

  // 2. Closing Stock vs Reorder Level
  const maxStock = Math.max(100, ...records.map((r) => Math.max(r.closingStock, r.reorderLevel)));

  // 3. Achievement vs Utilization Line Chart
  const lineW = 640;
  const lineH = 250;
  const lineInnerW = lineW - padL - padR;
  const lineInnerH = lineH - padT - padB;
  const stepX = records.length > 1 ? lineInnerW / (records.length - 1) : 0;

  const achPoints = records
    .map((r, i) => {
      const x = padL + (records.length > 1 ? i * stepX : lineInnerW / 2);
      const y = padT + lineInnerH - (Math.min(120, r.productionAchievementPct) / 120) * lineInnerH;
      return `${x},${y}`;
    })
    .join(' ');

  const utilPoints = records
    .map((r, i) => {
      const x = padL + (records.length > 1 ? i * stepX : lineInnerW / 2);
      const y = padT + lineInnerH - (Math.min(120, r.inventoryUtilizationPct) / 120) * lineInnerH;
      return `${x},${y}`;
    })
    .join(' ');

  // 4. Shortage & Delay Risk Items
  const riskItems = records
    .filter((r) => r.materialShortageQty > 0 || r.lowStockAlert)
    .sort((a, b) => b.materialShortageQty - a.materialShortageQty || b.reorderDeficitQty - a.reorderDeficitQty);

  const maxRiskQty = Math.max(
    50,
    ...riskItems.map((r) => Math.max(r.materialShortageQty, r.reorderDeficitQty))
  );

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      {/* Chart 1: Planned vs Actual Production */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Planned vs. Actual Production
            </h3>
            <p className="text-xs text-slate-500">
              Completed units compared against Master Production Schedule
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-slate-300" />
              Planned
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-blue-700" />
              Actual
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-600" />
              Below 85%
            </span>
          </div>
        </div>

        <div className="relative mt-4">
          <svg
            viewBox={`0 0 ${prodChartW} ${prodChartH}`}
            className="w-full overflow-visible"
            role="img"
            aria-label="Planned vs Actual Production Bar Chart"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
              const y = padT + innerH - tick * innerH;
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    x2={prodChartW - padR}
                    y1={y}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeDasharray={tick === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-400 font-mono text-[10px] tabular-nums"
                  >
                    {Math.round(tick * maxProd)}
                  </text>
                </g>
              );
            })}

            {records.map((r, i) => {
              const cx = padL + i * groupW + groupW / 2;
              const hPlan = (r.plannedProduction / maxProd) * innerH;
              const hAct = (r.actualProduction / maxProd) * innerH;
              const isHovered = hoveredProdIdx === i;

              return (
                <g
                  key={r.productId}
                  onMouseEnter={() => setHoveredProdIdx(i)}
                  onMouseLeave={() => setHoveredProdIdx(null)}
                  onClick={() => onSelectSku?.(r.productId)}
                  className="cursor-pointer"
                >
                  {isHovered && (
                    <rect
                      x={padL + i * groupW + 2}
                      y={padT}
                      width={Math.max(4, groupW - 4)}
                      height={innerH}
                      fill="#F1F5F9"
                      rx={3}
                    />
                  )}
                  <rect
                    x={cx - barW - 1}
                    y={padT + innerH - hPlan}
                    width={barW}
                    height={hPlan}
                    fill="#CBD5E1"
                    rx={2}
                  />
                  <rect
                    x={cx + 1}
                    y={padT + innerH - hAct}
                    width={barW}
                    height={hAct}
                    fill={r.productionAchievementPct < 85 ? '#D97706' : '#1D4ED8'}
                    rx={2}
                  />
                  <text
                    x={cx}
                    y={prodChartH - 12}
                    textAnchor="middle"
                    className={`font-mono text-[10px] ${
                      isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                    }`}
                  >
                    {r.productId.replace('PRD-', '')}
                  </text>
                </g>
              );
            })}
          </svg>

          {hoveredProdIdx !== null && records[hoveredProdIdx] && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
              <span className="font-medium text-slate-900">
                {records[hoveredProdIdx].productId} · {records[hoveredProdIdx].productName}
              </span>
              <span className="font-mono tabular-nums">
                Planned {records[hoveredProdIdx].plannedProduction} · Actual{' '}
                {records[hoveredProdIdx].actualProduction} ({records[hoveredProdIdx].productionAchievementPct}%)
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Chart 2: Closing Stock vs Reorder Level */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Closing Stock vs. Reorder Level
            </h3>
            <p className="text-xs text-slate-500">
              Vertical marker indicates safety reorder threshold (ROP)
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-700" />
              Above ROP
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-600" />
              Low Stock
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-red-700" />
              Shortage
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-2">
          {records.map((r, i) => {
            const stockPct = Math.min(100, (r.closingStock / maxStock) * 100);
            const ropPct = Math.min(100, (r.reorderLevel / maxStock) * 100);
            const barColor =
              r.operationalStatus === 'Critical Shortage'
                ? 'bg-red-700'
                : r.lowStockAlert
                  ? 'bg-amber-600'
                  : 'bg-emerald-700';

            return (
              <button
                key={r.productId}
                type="button"
                onMouseEnter={() => setHoveredStockIdx(i)}
                onMouseLeave={() => setHoveredStockIdx(null)}
                onClick={() => onSelectSku?.(r.productId)}
                className={`group flex w-full items-center gap-3 rounded px-1.5 py-0.5 text-left transition-colors ${
                  hoveredStockIdx === i ? 'bg-slate-50' : 'hover:bg-slate-50'
                }`}
              >
                <span className="w-16 shrink-0 font-mono text-[11px] font-medium text-slate-700 tabular-nums">
                  {r.productId}
                </span>
                <div className="relative h-4 flex-1 rounded-xs bg-slate-100">
                  <div
                    className={`h-full rounded-xs transition-all duration-150 ${barColor}`}
                    style={{ width: `${stockPct}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-slate-900"
                    style={{ left: `${ropPct}%` }}
                    title={`Reorder Level: ${r.reorderLevel} ${r.unit}`}
                  />
                </div>
                <span className="w-28 shrink-0 text-right font-mono text-[11px] text-slate-600 tabular-nums">
                  {r.closingStock.toLocaleString()} / {r.reorderLevel.toLocaleString()} {r.unit}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Chart 3: Achievement % vs Inventory Utilization % */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Production Achievement &amp; Inventory Utilization
            </h3>
            <p className="text-xs text-slate-500">
              Schedule attainment vs. period material consumption ratio (%)
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 bg-blue-700" />
              Achievement %
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 bg-teal-600" />
              Utilization %
            </span>
          </div>
        </div>

        <div className="mt-4">
          <svg
            viewBox={`0 0 ${lineW} ${lineH}`}
            className="w-full overflow-visible"
            role="img"
            aria-label="Production Achievement and Inventory Utilization Line Chart"
          >
            {[0, 30, 60, 85, 100, 120].map((val) => {
              const y = padT + lineInnerH - (val / 120) * lineInnerH;
              const isThreshold = val === 85 || val === 100;
              return (
                <g key={val}>
                  <line
                    x1={padL}
                    x2={lineW - padR}
                    y1={y}
                    y2={y}
                    stroke={val === 85 ? '#D97706' : val === 100 ? '#94A3B8' : '#E2E8F0'}
                    strokeDasharray={isThreshold ? '4 4' : undefined}
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    className={`font-mono text-[10px] tabular-nums ${
                      val === 85 ? 'fill-amber-700 font-medium' : 'fill-slate-400'
                    }`}
                  >
                    {val}%
                  </text>
                </g>
              );
            })}

            {records.length > 1 && (
              <>
                <polyline
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth="2.2"
                  points={achPoints}
                />
                <polyline
                  fill="none"
                  stroke="#0D9488"
                  strokeWidth="2.2"
                  points={utilPoints}
                />
              </>
            )}

            {records.map((r, i) => {
              const x = padL + (records.length > 1 ? i * stepX : lineInnerW / 2);
              const yAch =
                padT + lineInnerH - (Math.min(120, r.productionAchievementPct) / 120) * lineInnerH;
              const yUtil =
                padT + lineInnerH - (Math.min(120, r.inventoryUtilizationPct) / 120) * lineInnerH;
              const isHovered = hoveredLineIdx === i;

              return (
                <g
                  key={r.productId}
                  onMouseEnter={() => setHoveredLineIdx(i)}
                  onMouseLeave={() => setHoveredLineIdx(null)}
                  onClick={() => onSelectSku?.(r.productId)}
                  className="cursor-pointer"
                >
                  {isHovered && (
                    <line
                      x1={x}
                      x2={x}
                      y1={padT}
                      y2={padT + lineInnerH}
                      stroke="#CBD5E1"
                      strokeWidth={1}
                    />
                  )}
                  <circle
                    cx={x}
                    cy={yAch}
                    r={isHovered ? 5 : 3.5}
                    fill="#1D4ED8"
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                  <circle
                    cx={x}
                    cy={yUtil}
                    r={isHovered ? 5 : 3.5}
                    fill="#0D9488"
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                  <text
                    x={x}
                    y={lineH - 12}
                    textAnchor="middle"
                    className={`font-mono text-[10px] ${
                      isHovered ? 'fill-slate-900 font-semibold' : 'fill-slate-500'
                    }`}
                  >
                    {r.productId.replace('PRD-', '')}
                  </text>
                </g>
              );
            })}
          </svg>

          {hoveredLineIdx !== null && records[hoveredLineIdx] && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
              <span className="font-medium text-slate-900">
                {records[hoveredLineIdx].productId} · {records[hoveredLineIdx].rawMaterialName}
              </span>
              <span className="font-mono tabular-nums">
                Achievement {records[hoveredLineIdx].productionAchievementPct}% · Utilization{' '}
                {records[hoveredLineIdx].inventoryUtilizationPct}%
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Chart 4: Active Shortages & Reorder Deficits */}
      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Material Shortage &amp; Delay Risk Queue
            </h3>
            <p className="text-xs text-slate-500">
              SKUs facing order material deficits or safety stock breaches
            </p>
          </div>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {riskItems.length} flagged SKUs
          </span>
        </div>

        {riskItems.length === 0 ? (
          <div className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-6 text-center">
            <p className="text-sm font-medium text-emerald-800">
              Zero active material shortages or low-stock alerts
            </p>
            <p className="mt-1 text-xs text-slate-500">
              All filtered SKUs exceed reorder thresholds and cover pending order demand.
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {riskItems.map((r) => {
              const isCritical = r.materialShortageQty > 0;
              const deficit = isCritical ? r.materialShortageQty : r.reorderDeficitQty;
              const widthPct = Math.max(8, Math.min(100, (deficit / maxRiskQty) * 100));

              return (
                <button
                  key={r.productId}
                  type="button"
                  onClick={() => onSelectSku?.(r.productId)}
                  className="flex w-full flex-col gap-1.5 py-2.5 text-left transition-colors hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0 truncate">
                      <span className="font-mono font-semibold text-slate-900">{r.productId}</span>
                      <span className="mx-1.5 text-slate-300">·</span>
                      <span className="font-medium text-slate-700">{r.rawMaterialName}</span>
                    </div>
                    <div className="shrink-0 font-mono text-xs tabular-nums">
                      <span className={isCritical ? 'font-semibold text-red-700' : 'font-semibold text-amber-700'}>
                        {isCritical ? `-${deficit} ${r.unit} order gap` : `-${deficit} ${r.unit} below ROP`}
                      </span>
                      <span className="ml-2 text-slate-500">
                        {r.estimatedDelayDays}d delay risk
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-xs bg-slate-100">
                    <div
                      className={`h-full rounded-xs ${isCritical ? 'bg-red-700' : 'bg-amber-600'}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
