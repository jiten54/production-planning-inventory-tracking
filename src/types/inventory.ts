export type OperationalStatus =
  | 'Critical Shortage'
  | 'Low Stock Alert'
  | 'Production Delay'
  | 'Healthy';

export interface RawProductionRecord {
  productId: string;
  productName: string;
  productLine: string;
  rawMaterialName: string;
  unit: string;
  openingStock: number;
  materialReceived: number;
  materialConsumed: number;
  closingStock: number;
  plannedProduction: number;
  actualProduction: number;
  pendingOrders: number;
  reorderLevel: number;
  materialPerUnit: number;
  maxStockCapacity: number;
  supplierLeadTimeDays: number;
  unitCostUsd: number;
  dataOrigin: 'SIMULATED' | 'CUSTOM_UPLOAD';
}

export interface ComputedInventoryRecord extends RawProductionRecord {
  totalAvailableMaterial: number;
  inventoryBalance: number;
  expectedConsumption: number;
  consumptionVariance: number;
  pendingOrderMaterialReq: number;
  producibleUnitsRemaining: number;
  stockAvailabilityPct: number;
  productionAchievementPct: number;
  productionGapUnits: number;
  materialShortageQty: number;
  reorderDeficitQty: number;
  inventoryUtilizationPct: number;
  warehouseCapacityPct: number;
  lowStockAlert: boolean;
  operationalStatus: OperationalStatus;
  estimatedDelayDays: number;
  closingInventoryValueUsd: number;
  shortageRiskValueUsd: number;
}

export interface PortfolioSummary {
  totalSkus: number;
  totalPlannedProduction: number;
  totalActualProduction: number;
  totalPendingOrders: number;
  avgProductionAchievementPct: number;
  avgStockAvailabilityPct: number;
  avgInventoryUtilizationPct: number;
  lowStockAlertCount: number;
  criticalShortageCount: number;
  productionDelayCount: number;
  totalMaterialShortageQty: number;
  totalInventoryValueUsd: number;
  maxEstimatedDelayDays: number;
}

export interface RecommendationItem {
  id: string;
  priority: 'Urgent' | 'High' | 'Medium' | 'Optimization';
  category: string;
  title: string;
  rationale: string;
  action: string;
  affectedSkus: string[];
}

export type ScenarioPreset = 'baseline' | 'supply_disruption' | 'demand_surge';
