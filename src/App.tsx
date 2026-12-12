import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Camera,
  Download,
  FileCode2,
  Layers,
  Menu,
  RotateCcw,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import baselineCsvRaw from '../deliverables/simulated_production_inventory.csv?raw';
import type { RawProductionRecord, ScenarioPreset } from './types/inventory';
import {
  applyScenarioPreset,
  computeAllRecords,
  computeSummary,
  generateRecommendations,
  parseCsvRecords,
  toCsvString,
} from './utils/analyticsEngine';
import { renderDashboardScreenshotDataUrl } from './utils/screenshotExporter';
import { AnalyticsCharts } from './components/AnalyticsCharts';
import { InventoryLedgerTable } from './components/InventoryLedgerTable';
import { SkuInspectorDrawer } from './components/SkuInspectorDrawer';
import { AlertsAndRecommendationsView } from './components/AlertsAndRecommendationsView';
import { DeliverablesHub } from './components/DeliverablesHub';

type MainTab = 'overview' | 'ledger' | 'alerts' | 'deliverables';

const INITIAL_BASE_RECORDS = parseCsvRecords(baselineCsvRaw, 'SIMULATED');

export default function App() {
  const [baseRecords, setBaseRecords] = useState<RawProductionRecord[]>(INITIAL_BASE_RECORDS);
  const [workingRecords, setWorkingRecords] = useState<RawProductionRecord[]>(INITIAL_BASE_RECORDS);
  const [scenario, setScenario] = useState<ScenarioPreset>('baseline');
  const [activeTab, setActiveTab] = useState<MainTab>('overview');
  const [selectedLine, setSelectedLine] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'alerts' | 'critical' | 'healthy'>('all');
  const [selectedSkuId, setSelectedSkuId] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const computedAll = useMemo(() => computeAllRecords(workingRecords), [workingRecords]);

  const productLines = useMemo(() => {
    const lines = Array.from(new Set(computedAll.map((r) => r.productLine)));
    return ['All', ...lines];
  }, [computedAll]);

  const filteredRecords = useMemo(() => {
    return computedAll.filter((r) => {
      if (selectedLine !== 'All' && r.productLine !== selectedLine) return false;
      if (statusFilter === 'alerts') return r.lowStockAlert || r.materialShortageQty > 0;
      if (statusFilter === 'critical') return r.operationalStatus === 'Critical Shortage';
      if (statusFilter === 'healthy') return r.operationalStatus === 'Healthy';
      return true;
    });
  }, [computedAll, selectedLine, statusFilter]);

  const summary = useMemo(() => computeSummary(filteredRecords), [filteredRecords]);
  const recommendations = useMemo(() => generateRecommendations(filteredRecords), [filteredRecords]);

  const inspectedRecord = useMemo(
    () => computedAll.find((r) => r.productId === selectedSkuId) ?? null,
    [computedAll, selectedSkuId]
  );

  const handleScenarioChange = (preset: ScenarioPreset) => {
    setScenario(preset);
    setWorkingRecords(applyScenarioPreset(baseRecords, preset));
  };

  const handleUpdateSkuField = (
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
  ) => {
    setWorkingRecords((prev) =>
      prev.map((r) => (r.productId === productId ? { ...r, [field]: value } : r))
    );
  };

  const handleSimulatePoReceipt = (productId: string, addQty: number) => {
    setWorkingRecords((prev) =>
      prev.map((r) =>
        r.productId === productId
          ? { ...r, materialReceived: r.materialReceived + addQty }
          : r
      )
    );
  };

  const handleResetSku = (productId: string) => {
    const original = applyScenarioPreset(baseRecords, scenario).find(
      (r) => r.productId === productId
    );
    if (!original) return;
    setWorkingRecords((prev) =>
      prev.map((r) => (r.productId === productId ? original : r))
    );
  };

  const handleResetAll = () => {
    setUploadError(null);
    setBaseRecords(INITIAL_BASE_RECORDS);
    setWorkingRecords(INITIAL_BASE_RECORDS);
    setScenario('baseline');
    setSelectedLine('All');
    setStatusFilter('all');
  };

  const handleCsvUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const parsed = parseCsvRecords(text, 'CUSTOM_UPLOAD');
      if (parsed.length === 0) {
        setUploadError(
          'Could not parse CSV. Ensure standard columns (product_id, opening_stock, material_received, material_consumed, planned_production, actual_production, pending_orders, reorder_level).'
        );
        return;
      }
      setUploadError(null);
      setBaseRecords(parsed);
      setWorkingRecords(parsed);
      setScenario('baseline');
      setSelectedLine('All');
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleExportCsv = () => {
    const csv = toCsvString(filteredRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'production_inventory_analysis.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadScreenshot = () => {
    const url = renderDashboardScreenshotDataUrl(filteredRecords, summary);
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = 'production_inventory_dashboard.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const navItems: { id: MainTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Overview Dashboard', icon: <BarChart3 className="h-4 w-4" /> },
    { id: 'ledger', label: 'Inventory Ledger', icon: <Table2 className="h-4 w-4" /> },
    {
      id: 'alerts',
      label: 'Alerts & Actions',
      icon: <AlertTriangle className="h-4 w-4" />,
      count: summary.lowStockAlertCount + summary.criticalShortageCount,
    },
    { id: 'deliverables', label: 'Python & Deliverables', icon: <FileCode2 className="h-4 w-4" /> },
  ];

  const activeTabTitle = navItems.find((n) => n.id === activeTab)?.label ?? 'Dashboard';

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
          <Layers className="h-5 w-5 text-blue-700 shrink-0" />
          <span className="font-display text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap">
            PlanFlow Ops
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {item.id === 'alerts' && summary.lowStockAlertCount > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-red-700 tabular-nums">
                    {summary.lowStockAlertCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Simulation Controls */}
        <div className="space-y-4 border-t border-slate-200 p-4">
          <div>
            <p className="text-[11px] font-semibold text-slate-500">Simulation Scenario</p>
            <div className="mt-2 space-y-1">
              {(
                [
                  { id: 'baseline', label: 'Baseline Simulated Period' },
                  { id: 'supply_disruption', label: 'Supplier Delay (-45% Receipts)' },
                  { id: 'demand_surge', label: 'Order Surge (+45% Orders)' },
                ] as const
              ).map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleScenarioChange(preset.id)}
                  className={`block w-full rounded px-2.5 py-1.5 text-left text-xs transition-colors ${
                    scenario === preset.id
                      ? 'bg-slate-900 font-medium text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleCsvUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              Import Custom CSV
            </button>
            <button
              type="button"
              onClick={handleResetAll}
              className="flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Simulated Data
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <span className="font-display text-sm font-bold text-slate-900">PlanFlow Ops</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="space-y-1 p-3">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium ${
                    activeTab === item.id ? 'bg-blue-50 text-blue-800' : 'text-slate-600'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb on left, max 2 concise actions on right */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="rounded-md border border-slate-200 p-1.5 text-slate-600 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-xs text-slate-500">
              <span className="hidden sm:inline">Operations</span>
              <span className="hidden sm:inline" aria-hidden="true">/</span>
              <span className="hidden md:inline">Production Planning</span>
              <span className="hidden md:inline" aria-hidden="true">/</span>
              <span className="truncate font-semibold text-slate-900">{activeTabTitle}</span>
              <span className="hidden xl:inline" aria-hidden="true">·</span>
              <span className="hidden xl:inline text-slate-500">
                Simulated Manufacturing Dataset
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleDownloadScreenshot}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Camera className="h-3.5 w-3.5" />
              Download Screenshot
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 space-y-6 p-4 sm:p-6">
          {/* Simulation Notice & Upload Error */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
            <div>
              <strong className="font-semibold text-slate-900">
                Simulated Portfolio Project:
              </strong>{' '}
              All production targets, stock balances, material shortages, and supplier lead times shown here are simulated for analytical demonstration and do not represent live factory deployment.
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by product line"
                value={selectedLine}
                onChange={(e) => setSelectedLine(e.target.value)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
              >
                {productLines.map((line) => (
                  <option key={line} value={line}>
                    Line: {line}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 rounded-md bg-slate-100 p-0.5">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'alerts', label: 'Alerts' },
                    { id: 'critical', label: 'Critical' },
                    { id: 'healthy', label: 'Healthy' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === tab.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {uploadError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              {uploadError}
            </div>
          )}

          {/* 5-Column KPI Strip */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Production Output</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {summary.totalActualProduction.toLocaleString()}
                <span className="text-sm font-normal text-slate-400">
                  {' '}
                  / {summary.totalPlannedProduction.toLocaleString()}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {summary.avgProductionAchievementPct}% avg plan achievement
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Stock Availability</p>
              <p
                className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
                  summary.avgStockAvailabilityPct < 90 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {summary.avgStockAvailabilityPct}%
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                Covering {summary.totalPendingOrders.toLocaleString()} pending orders
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Low-Stock Alerts</p>
              <p
                className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
                  summary.lowStockAlertCount > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {summary.lowStockAlertCount} SKUs
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                Closing stock at or below ROP
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Material Shortage</p>
              <p
                className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
                  summary.totalMaterialShortageQty > 0 ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {summary.totalMaterialShortageQty.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {summary.criticalShortageCount} critical SKUs · max {summary.maxEstimatedDelayDays}d delay
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Inventory Utilization</p>
              <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {summary.avgInventoryUtilizationPct}%
              </p>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                ${summary.totalInventoryValueUsd.toLocaleString()} closing stock value
              </p>
            </div>
          </section>

          {/* Active View */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <AnalyticsCharts
                records={filteredRecords}
                onSelectSku={(id) => setSelectedSkuId(id)}
              />
              <InventoryLedgerTable
                records={filteredRecords}
                onSelectSku={(id) => setSelectedSkuId(id)}
                selectedSkuId={selectedSkuId}
              />
            </div>
          )}

          {activeTab === 'ledger' && (
            <InventoryLedgerTable
              records={filteredRecords}
              onSelectSku={(id) => setSelectedSkuId(id)}
              selectedSkuId={selectedSkuId}
            />
          )}

          {activeTab === 'alerts' && (
            <AlertsAndRecommendationsView
              records={filteredRecords}
              recommendations={recommendations}
              onSimulatePoReceipt={handleSimulatePoReceipt}
              onSelectSku={(id) => setSelectedSkuId(id)}
            />
          )}

          {activeTab === 'deliverables' && (
            <DeliverablesHub records={filteredRecords} summary={summary} />
          )}
        </main>
      </div>

      {/* Right Slide-Over SKU Inspector & What-If Simulator */}
      <SkuInspectorDrawer
        record={inspectedRecord}
        onClose={() => setSelectedSkuId(null)}
        onUpdateField={handleUpdateSkuField}
        onResetSku={handleResetSku}
      />
    </div>
  );
}
