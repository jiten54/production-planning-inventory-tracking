import type { ComputedInventoryRecord, PortfolioSummary } from '../types/inventory';

/**
 * Renders a crisp, publication-grade 1800x1120 PNG dashboard screenshot directly
 * in the browser via HTML5 Canvas so users can download portfolio screenshots
 * matching their live filtered/simulated data.
 */
export function renderDashboardScreenshotDataUrl(
  records: ComputedInventoryRecord[],
  summary: PortfolioSummary
): string {
  const width = 1800;
  const height = 1120;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, width, height);

  // Header Strip
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, width, 96);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Production Planning & Inventory Management Dashboard', 48, 48);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 15px "Public Sans", system-ui, sans-serif';
  ctx.fillText(
    'SIMULATED MANUFACTURING DATASET  ·  MATERIAL BALANCE, REORDER ALERTS & CAPACITY ANALYTICS',
    48,
    74
  );

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 14px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`SKUs Monitored: ${summary.totalSkus}  |  Generated Snapshot`, width - 48, 56);
  ctx.textAlign = 'left';

  // KPI Strip (5 boxes)
  const kpis = [
    {
      label: 'PLANNED vs ACTUAL',
      value: `${summary.totalActualProduction.toLocaleString()} / ${summary.totalPlannedProduction.toLocaleString()}`,
      sub: `${summary.avgProductionAchievementPct}% avg achievement`,
      color: '#1D4ED8',
    },
    {
      label: 'PENDING ORDERS',
      value: `${summary.totalPendingOrders.toLocaleString()} units`,
      sub: `${summary.avgStockAvailabilityPct}% avg stock availability`,
      color: '#0F172A',
    },
    {
      label: 'LOW-STOCK ALERTS',
      value: `${summary.lowStockAlertCount} SKUs`,
      sub: 'Closing stock <= reorder level',
      color: summary.lowStockAlertCount > 0 ? '#B45309' : '#15803D',
    },
    {
      label: 'MATERIAL SHORTAGE',
      value: `${summary.totalMaterialShortageQty.toLocaleString()} units`,
      sub: `${summary.criticalShortageCount} critical order gaps`,
      color: summary.criticalShortageCount > 0 ? '#B91C1C' : '#15803D',
    },
    {
      label: 'INVENTORY UTILIZATION',
      value: `${summary.avgInventoryUtilizationPct}%`,
      sub: `$${summary.totalInventoryValueUsd.toLocaleString()} closing stock value`,
      color: '#0D9488',
    },
  ];

  const cardY = 124;
  const cardH = 112;
  const gap = 20;
  const cardW = (width - 96 - gap * 4) / 5;

  kpis.forEach((kpi, i) => {
    const x = 48 + i * (cardW + gap);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, cardY, cardW, cardH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '600 12px "Public Sans", system-ui, sans-serif';
    ctx.fillText(kpi.label, x + 20, cardY + 30);

    ctx.fillStyle = kpi.color;
    ctx.font = 'bold 26px "IBM Plex Mono", monospace';
    ctx.fillText(kpi.value, x + 20, cardY + 66);

    ctx.fillStyle = '#475569';
    ctx.font = '400 13px "Public Sans", system-ui, sans-serif';
    ctx.fillText(kpi.sub, x + 20, cardY + 92);
  });

  // Helper to draw chart panels
  const drawPanel = (x: number, y: number, w: number, h: number, title: string, subtitle: string) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(title, x + 24, y + 36);

    ctx.fillStyle = '#64748B';
    ctx.font = '400 13px "Public Sans", system-ui, sans-serif';
    ctx.fillText(subtitle, x + 24, y + 58);
  };

  const panelW = (width - 96 - 24) / 2;
  const panelH = 396;
  const row1Y = 260;
  const row2Y = row1Y + panelH + 24;

  // Panel 1: Planned vs Actual Production
  drawPanel(
    48,
    row1Y,
    panelW,
    panelH,
    'Planned vs. Actual Production Output',
    'Finished units produced compared against Master Production Schedule targets'
  );
  const subset = records.slice(0, 14);
  if (subset.length > 0) {
    const plotX = 96;
    const plotY = row1Y + 96;
    const plotW = panelW - 128;
    const plotH = panelH - 156;
    const maxVal = Math.max(
      100,
      ...subset.map((r) => Math.max(r.plannedProduction, r.actualProduction))
    );

    // Gridlines
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const gy = plotY + plotH - (g / 4) * plotH;
      ctx.beginPath();
      ctx.moveTo(plotX, gy);
      ctx.lineTo(plotX + plotW, gy);
      ctx.stroke();
      ctx.fillStyle = '#64748B';
      ctx.font = '400 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(String(Math.round((g / 4) * maxVal)), plotX - 8, gy + 4);
    }
    ctx.textAlign = 'left';

    const groupW = plotW / subset.length;
    const barW = Math.max(6, Math.min(18, groupW * 0.34));
    subset.forEach((r, idx) => {
      const cx = plotX + idx * groupW + groupW / 2;
      const hPlan = (r.plannedProduction / maxVal) * plotH;
      const hAct = (r.actualProduction / maxVal) * plotH;

      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(cx - barW - 1, plotY + plotH - hPlan, barW, hPlan);

      ctx.fillStyle = r.productionAchievementPct < 85 ? '#D97706' : '#1D4ED8';
      ctx.fillRect(cx + 1, plotY + plotH - hAct, barW, hAct);

      ctx.fillStyle = '#475569';
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(r.productId.replace('PRD-', ''), cx, plotY + plotH + 18);
    });
    ctx.textAlign = 'left';

    // Legend
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(48 + panelW - 220, row1Y + 26, 12, 12);
    ctx.fillStyle = '#334155';
    ctx.font = '500 12px "Public Sans", sans-serif';
    ctx.fillText('Planned', 48 + panelW - 202, row1Y + 36);

    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(48 + panelW - 130, row1Y + 26, 12, 12);
    ctx.fillStyle = '#334155';
    ctx.fillText('Actual', 48 + panelW - 112, row1Y + 36);
  }

  // Panel 2: Closing Stock vs Reorder Level
  const p2X = 48 + panelW + 24;
  drawPanel(
    p2X,
    row1Y,
    panelW,
    panelH,
    'Closing Stock vs. Reorder Thresholds',
    'Red/Amber bars indicate SKUs at or below reorder points'
  );
  if (subset.length > 0) {
    const plotX = p2X + 90;
    const plotY = row1Y + 86;
    const plotW = panelW - 132;
    const plotH = panelH - 116;
    const maxStock = Math.max(100, ...subset.map((r) => Math.max(r.closingStock, r.reorderLevel)));
    const rowH = plotH / subset.length;

    subset.forEach((r, idx) => {
      const y = plotY + idx * rowH;
      const barLen = (r.closingStock / maxStock) * plotW;
      const reorderX = plotX + (r.reorderLevel / maxStock) * plotW;

      ctx.fillStyle = '#334155';
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(r.productId, plotX - 10, y + rowH * 0.65);

      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(plotX, y + 3, plotW, Math.max(8, rowH - 6));

      ctx.fillStyle =
        r.operationalStatus === 'Critical Shortage'
          ? '#B91C1C'
          : r.lowStockAlert
            ? '#D97706'
            : '#15803D';
      ctx.fillRect(plotX, y + 3, barLen, Math.max(8, rowH - 6));

      // Reorder marker
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(reorderX - 1.5, y + 1, 3, rowH - 2);
    });
    ctx.textAlign = 'left';
  }

  // Panel 3: Production Achievement % & Inventory Utilization %
  drawPanel(
    48,
    row2Y,
    panelW,
    panelH,
    'Achievement % vs. Inventory Utilization %',
    'Operational efficiency & period material conversion rate'
  );
  if (subset.length > 1) {
    const plotX = 96;
    const plotY = row2Y + 96;
    const plotW = panelW - 128;
    const plotH = panelH - 156;
    const stepX = plotW / (subset.length - 1);

    for (let g = 0; g <= 4; g++) {
      const pct = g * 30;
      const gy = plotY + plotH - (pct / 120) * plotH;
      ctx.strokeStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(plotX, gy);
      ctx.lineTo(plotX + plotW, gy);
      ctx.stroke();
      ctx.fillStyle = '#64748B';
      ctx.font = '400 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${pct}%`, plotX - 8, gy + 4);
    }
    ctx.textAlign = 'left';

    // Draw Achievement line
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    subset.forEach((r, idx) => {
      const px = plotX + idx * stepX;
      const py = plotY + plotH - (Math.min(120, r.productionAchievementPct) / 120) * plotH;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    // Draw Utilization line
    ctx.strokeStyle = '#0D9488';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    subset.forEach((r, idx) => {
      const px = plotX + idx * stepX;
      const py = plotY + plotH - (Math.min(120, r.inventoryUtilizationPct) / 120) * plotH;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    subset.forEach((r, idx) => {
      const px = plotX + idx * stepX;
      const py1 = plotY + plotH - (Math.min(120, r.productionAchievementPct) / 120) * plotH;
      const py2 = plotY + plotH - (Math.min(120, r.inventoryUtilizationPct) / 120) * plotH;

      ctx.fillStyle = '#1D4ED8';
      ctx.beginPath();
      ctx.arc(px, py1, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0D9488';
      ctx.beginPath();
      ctx.arc(px, py2, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#475569';
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(r.productId.replace('PRD-', ''), px, plotY + plotH + 18);
    });
    ctx.textAlign = 'left';
  }

  // Panel 4: Material Shortage & Delay Exposure
  drawPanel(
    p2X,
    row2Y,
    panelW,
    panelH,
    'Active Material Shortages & Lead-Time Exposure',
    'Raw material deficits blocking confirmed pending orders'
  );
  const shortages = records
    .filter((r) => r.materialShortageQty > 0 || r.lowStockAlert)
    .sort((a, b) => b.materialShortageQty - a.materialShortageQty)
    .slice(0, 7);

  if (shortages.length > 0) {
    const plotX = p2X + 180;
    const plotY = row2Y + 94;
    const plotW = panelW - 280;
    const plotH = panelH - 130;
    const maxShort = Math.max(100, ...shortages.map((r) => Math.max(r.materialShortageQty, r.reorderDeficitQty)));
    const rowH = plotH / shortages.length;

    shortages.forEach((r, idx) => {
      const y = plotY + idx * rowH;
      const qty = r.materialShortageQty > 0 ? r.materialShortageQty : r.reorderDeficitQty;
      const len = (qty / maxShort) * plotW;

      ctx.fillStyle = '#0F172A';
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${r.productId}`, plotX - 12, y + rowH * 0.45);
      ctx.fillStyle = '#64748B';
      ctx.font = '400 11px "Public Sans", sans-serif';
      ctx.fillText(r.rawMaterialName.slice(0, 22), plotX - 12, y + rowH * 0.78);

      ctx.fillStyle = r.materialShortageQty > 0 ? '#B91C1C' : '#D97706';
      ctx.fillRect(plotX, y + 6, Math.max(6, len), rowH - 14);

      ctx.fillStyle = '#334155';
      ctx.textAlign = 'left';
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      const label =
        r.materialShortageQty > 0
          ? `-${r.materialShortageQty} ${r.unit} (${r.estimatedDelayDays}d delay)`
          : `-${r.reorderDeficitQty} ${r.unit} below ROP`;
      ctx.fillText(label, plotX + Math.max(6, len) + 8, y + rowH * 0.62);
    });
  } else {
    ctx.fillStyle = '#15803D';
    ctx.font = '600 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('All pending orders covered by closing stock.', p2X + 24, row2Y + 120);
  }

  return canvas.toDataURL('image/png');
}
