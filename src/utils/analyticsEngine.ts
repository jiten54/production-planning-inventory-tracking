import type {
  ComputedInventoryRecord,
  OperationalStatus,
  PortfolioSummary,
  RawProductionRecord,
  RecommendationItem,
  ScenarioPreset,
} from '../types/inventory';

function roundTo(val: number, decimals = 1): number {
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

export function parseCsvRecords(
  csvText: string,
  origin: 'SIMULATED' | 'CUSTOM_UPLOAD' = 'SIMULATED'
): RawProductionRecord[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    return [];
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const idx = (name: string) => headers.indexOf(name);

  const records: RawProductionRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    if (cols.length < 10) continue;

    const getStr = (name: string, fallback = '') => {
      const colIdx = idx(name);
      return colIdx >= 0 && cols[colIdx] !== undefined ? cols[colIdx] : fallback;
    };
    const getNum = (name: string, fallback = 0) => {
      const colIdx = idx(name);
      if (colIdx < 0 || cols[colIdx] === undefined) return fallback;
      const parsed = Number(cols[colIdx]);
      return Number.isFinite(parsed) ? parsed : fallback;
    };

    const openingStock = Math.max(0, getNum('opening_stock'));
    const materialReceived = Math.max(0, getNum('material_received'));
    const materialConsumed = Math.max(0, getNum('material_consumed'));
    const closingStock = Math.max(0, openingStock + materialReceived - materialConsumed);

    records.push({
      productId: getStr('product_id', `PRD-${100 + i}`),
      productName: getStr('product_name', `Assembly ${i}`),
      productLine: getStr('product_line', 'General Manufacturing'),
      rawMaterialName: getStr('raw_material_name', 'Raw Material'),
      unit: getStr('unit', 'kg'),
      openingStock,
      materialReceived,
      materialConsumed,
      closingStock,
      plannedProduction: Math.max(1, getNum('planned_production', 100)),
      actualProduction: Math.max(0, getNum('actual_production')),
      pendingOrders: Math.max(0, getNum('pending_orders')),
      reorderLevel: Math.max(0, getNum('reorder_level')),
      materialPerUnit: Math.max(0.1, getNum('material_per_unit', 1)),
      maxStockCapacity: Math.max(100, getNum('max_stock_capacity', 2000)),
      supplierLeadTimeDays: Math.max(1, Math.round(getNum('supplier_lead_time_days', 7))),
      unitCostUsd: Math.max(0.1, getNum('unit_cost_usd', 10)),
      dataOrigin: origin,
    });
  }

  return records;
}

export function computeRecord(raw: RawProductionRecord): ComputedInventoryRecord {
  const totalAvailableMaterial = raw.openingStock + raw.materialReceived;
  const inventoryBalance = Math.max(0, totalAvailableMaterial - raw.materialConsumed);
  const expectedConsumption = roundTo(raw.actualProduction * raw.materialPerUnit, 1);
  const consumptionVariance = roundTo(raw.materialConsumed - expectedConsumption, 1);

  const pendingOrderMaterialReq = roundTo(raw.pendingOrders * raw.materialPerUnit, 1);
  const producibleUnitsRemaining = Math.floor(inventoryBalance / raw.materialPerUnit);

  const stockAvailabilityPct =
    pendingOrderMaterialReq > 0
      ? roundTo(Math.min(100, (inventoryBalance / pendingOrderMaterialReq) * 100), 1)
      : 100;

  const productionAchievementPct =
    raw.plannedProduction > 0
      ? roundTo((raw.actualProduction / raw.plannedProduction) * 100, 1)
      : 0;

  const productionGapUnits = Math.max(0, raw.plannedProduction - raw.actualProduction);
  const materialShortageQty = roundTo(
    Math.max(0, pendingOrderMaterialReq - inventoryBalance),
    1
  );
  const reorderDeficitQty = roundTo(
    Math.max(0, raw.reorderLevel - inventoryBalance),
    1
  );

  const inventoryUtilizationPct =
    totalAvailableMaterial > 0
      ? roundTo((raw.materialConsumed / totalAvailableMaterial) * 100, 1)
      : 0;

  const warehouseCapacityPct =
    raw.maxStockCapacity > 0
      ? roundTo((inventoryBalance / raw.maxStockCapacity) * 100, 1)
      : 0;

  const lowStockAlert = inventoryBalance <= raw.reorderLevel;

  let operationalStatus: OperationalStatus = 'Healthy';
  if (materialShortageQty > 0) {
    operationalStatus = 'Critical Shortage';
  } else if (lowStockAlert) {
    operationalStatus = 'Low Stock Alert';
  } else if (productionAchievementPct < 85) {
    operationalStatus = 'Production Delay';
  }

  const estimatedDelayDays =
    materialShortageQty > 0
      ? raw.supplierLeadTimeDays
      : lowStockAlert
        ? Math.ceil(raw.supplierLeadTimeDays * 0.5)
        : productionAchievementPct < 85
          ? 2
          : 0;

  return {
    ...raw,
    closingStock: inventoryBalance,
    totalAvailableMaterial,
    inventoryBalance,
    expectedConsumption,
    consumptionVariance,
    pendingOrderMaterialReq,
    producibleUnitsRemaining,
    stockAvailabilityPct,
    productionAchievementPct,
    productionGapUnits,
    materialShortageQty,
    reorderDeficitQty,
    inventoryUtilizationPct,
    warehouseCapacityPct,
    lowStockAlert,
    operationalStatus,
    estimatedDelayDays,
    closingInventoryValueUsd: roundTo(inventoryBalance * raw.unitCostUsd, 2),
    shortageRiskValueUsd: roundTo(materialShortageQty * raw.unitCostUsd, 2),
  };
}

export function computeAllRecords(records: RawProductionRecord[]): ComputedInventoryRecord[] {
  return records.map(computeRecord);
}

export function computeSummary(records: ComputedInventoryRecord[]): PortfolioSummary {
  const count = records.length;
  if (count === 0) {
    return {
      totalSkus: 0,
      totalPlannedProduction: 0,
      totalActualProduction: 0,
      totalPendingOrders: 0,
      avgProductionAchievementPct: 0,
      avgStockAvailabilityPct: 0,
      avgInventoryUtilizationPct: 0,
      lowStockAlertCount: 0,
      criticalShortageCount: 0,
      productionDelayCount: 0,
      totalMaterialShortageQty: 0,
      totalInventoryValueUsd: 0,
      maxEstimatedDelayDays: 0,
    };
  }

  const totalPlannedProduction = records.reduce((s, r) => s + r.plannedProduction, 0);
  const totalActualProduction = records.reduce((s, r) => s + r.actualProduction, 0);
  const totalPendingOrders = records.reduce((s, r) => s + r.pendingOrders, 0);
  const avgProductionAchievementPct = roundTo(
    records.reduce((s, r) => s + r.productionAchievementPct, 0) / count,
    1
  );
  const avgStockAvailabilityPct = roundTo(
    records.reduce((s, r) => s + r.stockAvailabilityPct, 0) / count,
    1
  );
  const avgInventoryUtilizationPct = roundTo(
    records.reduce((s, r) => s + r.inventoryUtilizationPct, 0) / count,
    1
  );

  return {
    totalSkus: count,
    totalPlannedProduction,
    totalActualProduction,
    totalPendingOrders,
    avgProductionAchievementPct,
    avgStockAvailabilityPct,
    avgInventoryUtilizationPct,
    lowStockAlertCount: records.filter((r) => r.lowStockAlert).length,
    criticalShortageCount: records.filter((r) => r.operationalStatus === 'Critical Shortage').length,
    productionDelayCount: records.filter((r) => r.estimatedDelayDays > 0).length,
    totalMaterialShortageQty: roundTo(
      records.reduce((s, r) => s + r.materialShortageQty, 0),
      1
    ),
    totalInventoryValueUsd: roundTo(
      records.reduce((s, r) => s + r.closingInventoryValueUsd, 0),
      2
    ),
    maxEstimatedDelayDays: Math.max(...records.map((r) => r.estimatedDelayDays)),
  };
}

export function generateRecommendations(
  records: ComputedInventoryRecord[]
): RecommendationItem[] {
  const recs: RecommendationItem[] = [];

  const critical = records.filter((r) => r.operationalStatus === 'Critical Shortage');
  if (critical.length > 0) {
    const totalShort = roundTo(
      critical.reduce((sum, r) => sum + r.materialShortageQty, 0),
      0
    );
    const maxLead = Math.max(...critical.map((r) => r.supplierLeadTimeDays));
    recs.push({
      id: 'rec-expedite',
      priority: 'Urgent',
      category: 'Shortage Mitigation',
      title: `Expedite raw material replenishment for ${critical.length} stockout-risk SKUs`,
      rationale: `${critical.map((r) => r.productId).join(', ')} show a combined deficit of ${totalShort.toLocaleString()} raw material units against confirmed pending orders, creating up to ${maxLead}-day shipment delays.`,
      action:
        'Issue split-lot expedited purchase orders covering immediate 7-day order demand and qualify secondary regional suppliers for long-lead alloys and elastomers.',
      affectedSkus: critical.map((r) => r.productId),
    });
  }

  const lowStockOnly = records.filter(
    (r) => r.lowStockAlert && r.materialShortageQty === 0
  );
  if (lowStockOnly.length > 0) {
    recs.push({
      id: 'rec-reorder',
      priority: 'High',
      category: 'Safety Stock Control',
      title: `Trigger standard replenishment for ${lowStockOnly.length} SKUs below reorder point`,
      rationale: `${lowStockOnly.map((r) => r.productId).join(', ')} currently cover open orders but have breached safety thresholds, leaving zero buffer for demand spikes or supplier transit variance.`,
      action:
        'Release scheduled replenishment POs immediately and recalibrate reorder levels using Lead Time × Daily Burn + 20% safety buffer.',
      affectedSkus: lowStockOnly.map((r) => r.productId),
    });
  }

  const delayedLines = records.filter((r) => r.productionAchievementPct < 85);
  if (delayedLines.length > 0) {
    const avgAch = roundTo(
      delayedLines.reduce((s, r) => s + r.productionAchievementPct, 0) / delayedLines.length,
      1
    );
    const healthyLines = records
      .filter((r) => r.operationalStatus === 'Healthy')
      .slice(0, 3)
      .map((r) => r.productId);

    recs.push({
      id: 'rec-schedule',
      priority: 'Medium',
      category: 'Production Scheduling',
      title: `Rebalance shop-floor capacity away from material-constrained work centers`,
      rationale: `${delayedLines.length} lines averaged ${avgAch}% plan achievement, risking idle machine hours while awaiting inbound materials.`,
      action:
        healthyLines.length > 0
          ? `Temporarily reallocate CNC and assembly shift hours to Healthy SKUs (${healthyLines.join(', ')}) until constrained material lots clear receiving inspection.`
          : 'Re-sequence daily work orders to prioritize SKUs with >100% pending order material coverage.',
      affectedSkus: delayedLines.map((r) => r.productId),
    });
  }

  const overstocked = records.filter((r) => r.warehouseCapacityPct > 70);
  if (overstocked.length > 0) {
    recs.push({
      id: 'rec-working-capital',
      priority: 'Optimization',
      category: 'Inventory Utilization',
      title: `Reduce holding costs on ${overstocked.length} high-capacity warehouse items`,
      rationale: `${overstocked.map((r) => `${r.productId} (${r.warehouseCapacityPct}% cap)`).join(', ')} occupy significant bin capacity while maintaining comfortable lead times.`,
      action:
        'Reduce next-cycle batch PO sizes by 20–25% or negotiate staggered Vendor-Managed Inventory (VMI) deliveries to free working capital and rack space.',
      affectedSkus: overstocked.map((r) => r.productId),
    });
  }

  const highScrap = records.filter((r) => r.consumptionVariance > 40);
  if (highScrap.length > 0) {
    recs.push({
      id: 'rec-yield',
      priority: 'Medium',
      category: 'Material Yield & Scrap',
      title: `Audit BOM consumption variance on ${highScrap.length} SKUs`,
      rationale: `${highScrap.map((r) => `${r.productId} (+${r.consumptionVariance} ${r.unit})`).join(', ')} consumed more raw material than theoretical BOM output.`,
      action:
        'Review tooling wear, bar-end remnant losses, and first-article scrap logs on these lines to tighten material yield.',
      affectedSkus: highScrap.map((r) => r.productId),
    });
  }

  return recs;
}

export function applyScenarioPreset(
  baseRecords: RawProductionRecord[],
  preset: ScenarioPreset
): RawProductionRecord[] {
  if (preset === 'baseline') {
    return baseRecords.map((r) => ({ ...r }));
  }

  if (preset === 'supply_disruption') {
    return baseRecords.map((r) => {
      const delayedReceipt = Math.round(r.materialReceived * 0.55);
      const consumed = Math.min(r.openingStock + delayedReceipt, r.materialConsumed);
      const closing = Math.max(0, r.openingStock + delayedReceipt - consumed);
      const actualProd = Math.round(
        r.actualProduction * (closing < r.reorderLevel ? 0.84 : 0.96)
      );
      return {
        ...r,
        materialReceived: delayedReceipt,
        materialConsumed: consumed,
        closingStock: closing,
        actualProduction: actualProd,
        supplierLeadTimeDays: r.supplierLeadTimeDays + 4,
      };
    });
  }

  // demand_surge
  return baseRecords.map((r) => ({
    ...r,
    pendingOrders: Math.round(r.pendingOrders * 1.45),
    plannedProduction: Math.round(r.plannedProduction * 1.25),
  }));
}

export function toCsvString(records: ComputedInventoryRecord[]): string {
  const headers = [
    'product_id',
    'product_name',
    'product_line',
    'raw_material_name',
    'unit',
    'opening_stock',
    'material_received',
    'material_consumed',
    'closing_stock',
    'planned_production',
    'actual_production',
    'pending_orders',
    'reorder_level',
    'material_per_unit',
    'max_stock_capacity',
    'supplier_lead_time_days',
    'unit_cost_usd',
    'stock_availability_pct',
    'production_achievement_pct',
    'material_shortage_qty',
    'inventory_utilization_pct',
    'operational_status',
    'data_origin',
  ];

  const rows = records.map((r) =>
    [
      r.productId,
      `"${r.productName.replace(/"/g, '""')}"`,
      `"${r.productLine.replace(/"/g, '""')}"`,
      `"${r.rawMaterialName.replace(/"/g, '""')}"`,
      r.unit,
      r.openingStock,
      r.materialReceived,
      r.materialConsumed,
      r.closingStock,
      r.plannedProduction,
      r.actualProduction,
      r.pendingOrders,
      r.reorderLevel,
      r.materialPerUnit,
      r.maxStockCapacity,
      r.supplierLeadTimeDays,
      r.unitCostUsd,
      r.stockAvailabilityPct,
      r.productionAchievementPct,
      r.materialShortageQty,
      r.inventoryUtilizationPct,
      r.operationalStatus,
      r.dataOrigin,
    ].join(',')
  );

  return [headers.join(','), ...rows].join('\n');
}
