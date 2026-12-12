import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileSpreadsheet, FileText, Image as ImageIcon } from 'lucide-react';
import type { ComputedInventoryRecord, PortfolioSummary } from '../types/inventory';
import { renderDashboardScreenshotDataUrl } from '../utils/screenshotExporter';
import { toCsvString } from '../utils/analyticsEngine';

import appPyRaw from '../../deliverables/app.py?raw';
import analysisPyRaw from '../../deliverables/analysis.py?raw';
import requirementsTxtRaw from '../../deliverables/requirements.txt?raw';
import readmeMdRaw from '../../deliverables/README.md?raw';
import docsMdRaw from '../../deliverables/PROJECT_DOCUMENTATION.md?raw';
import datasetCsvRaw from '../../deliverables/simulated_production_inventory.csv?raw';

interface DeliverablesHubProps {
  records: ComputedInventoryRecord[];
  summary: PortfolioSummary;
}

type DeliverableTab = 'screenshots' | 'python' | 'csv' | 'docs';

function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const DeliverablesHub: React.FC<DeliverablesHubProps> = ({ records, summary }) => {
  const [activeSubTab, setActiveSubTab] = useState<DeliverableTab>('screenshots');
  const [pythonFile, setPythonFile] = useState<'app.py' | 'analysis.py' | 'requirements.txt'>('app.py');
  const [docFile, setDocFile] = useState<'README.md' | 'PROJECT_DOCUMENTATION.md'>('README.md');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const screenshotUrl = useMemo(
    () => renderDashboardScreenshotDataUrl(records, summary),
    [records, summary]
  );

  const activePythonContent =
    pythonFile === 'app.py'
      ? appPyRaw
      : pythonFile === 'analysis.py'
        ? analysisPyRaw
        : requirementsTxtRaw;

  const activeDocContent = docFile === 'README.md' ? readmeMdRaw : docsMdRaw;

  const liveCsv = useMemo(() => toCsvString(records), [records]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  const handleDownloadScreenshot = () => {
    if (!screenshotUrl) return;
    const a = document.createElement('a');
    a.href = screenshotUrl;
    a.download = 'production_inventory_dashboard_screenshot.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white px-5 py-3">
        <div className="flex flex-wrap items-center gap-1 rounded-md bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveSubTab('screenshots')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeSubTab === 'screenshots'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Dashboard Screenshots
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('python')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeSubTab === 'python'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileCode2 className="h-3.5 w-3.5" />
            Python Source Code
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('csv')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeSubTab === 'csv'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Simulated CSV Dataset
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('docs')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeSubTab === 'docs'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            README &amp; Documentation
          </button>
        </div>

        <span className="text-xs text-slate-500">
          Portfolio-ready files · All figures explicitly marked as simulated
        </span>
      </div>

      {/* Screenshots Tab */}
      {activeSubTab === 'screenshots' && (
        <section className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                High-Resolution Dashboard Screenshot Export (1800 × 1120 PNG)
              </h3>
              <p className="text-xs text-slate-500">
                Generated live from your active simulated dataset and KPI metrics for GitHub READMEs and portfolio decks
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadScreenshot}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Download PNG Screenshot
            </button>
          </div>

          <div className="mt-4 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            {screenshotUrl ? (
              <img
                src={screenshotUrl}
                alt="Generated Production Planning and Inventory Management Dashboard Screenshot"
                className="h-auto w-full object-contain"
              />
            ) : (
              <div className="p-12 text-center text-xs text-slate-500">
                Unable to render canvas snapshot in this browser.
              </div>
            )}
          </div>
        </section>
      )}

      {/* Python Source Code Tab */}
      {activeSubTab === 'python' && (
        <section className="rounded-lg border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
              {(['app.py', 'analysis.py', 'requirements.txt'] as const).map((file) => (
                <button
                  key={file}
                  type="button"
                  onClick={() => setPythonFile(file)}
                  className={`rounded px-3 py-1 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                    pythonFile === file
                      ? 'bg-white font-semibold text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {file}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(pythonFile, activePythonContent)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {copiedKey === pythonFile ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Code
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => triggerFileDownload(pythonFile, activePythonContent, 'text/plain')}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Download {pythonFile}
              </button>
            </div>
          </div>

          <pre className="max-h-[580px] overflow-auto bg-slate-950 p-5 font-mono text-xs leading-relaxed text-slate-100">
            <code>{activePythonContent}</code>
          </pre>
        </section>
      )}

      {/* CSV Dataset Tab */}
      {activeSubTab === 'csv' && (
        <section className="rounded-lg border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Simulated Manufacturing Dataset CSV
              </h3>
              <p className="text-xs text-slate-500">
                Download the raw baseline CSV for Python scripts or export your current simulated scenario with calculated KPIs
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload('simulated_production_inventory.csv', datasetCsvRaw, 'text/csv')
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Download Baseline CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload('simulated_production_inventory_computed.csv', liveCsv, 'text/csv')
                }
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Download Computed CSV
              </button>
            </div>
          </div>

          <pre className="max-h-[520px] overflow-auto bg-slate-50 p-5 font-mono text-xs leading-relaxed text-slate-800">
            <code>{datasetCsvRaw}</code>
          </pre>
        </section>
      )}

      {/* README & Documentation Tab */}
      {activeSubTab === 'docs' && (
        <section className="rounded-lg border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
            <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
              {(['README.md', 'PROJECT_DOCUMENTATION.md'] as const).map((file) => (
                <button
                  key={file}
                  type="button"
                  onClick={() => setDocFile(file)}
                  className={`rounded px-3 py-1 font-mono text-xs transition-colors whitespace-nowrap shrink-0 ${
                    docFile === file
                      ? 'bg-white font-semibold text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {file}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy(docFile, activeDocContent)}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {copiedKey === docFile ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Markdown
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => triggerFileDownload(docFile, activeDocContent, 'text/markdown')}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                Download {docFile}
              </button>
            </div>
          </div>

          <pre className="max-h-[580px] overflow-auto bg-slate-50 p-6 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-800">
            {activeDocContent}
          </pre>
        </section>
      )}
    </div>
  );
};
