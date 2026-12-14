import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { InspectorView } from './components/InspectorView';
import { MethodologyView } from './components/MethodologyView';
import { ScriptsView } from './components/ScriptsView';
import { DeliverablesView } from './components/DeliverablesView';
import type {
  AnalysisReport,
  PreprocessReport,
  VectorizeReport,
  VerificationReport,
} from './types/pipeline';

type TabId = 'inspector' | 'methodology' | 'scripts' | 'deliverables';

interface PipelineReports {
  analysis: AnalysisReport;
  preprocess: PreprocessReport;
  vectorize: VectorizeReport;
  verification: VerificationReport;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('inspector');
  const [activeVariantId, setActiveVariantId] = useState<string>('master');
  const [reports, setReports] = useState<PipelineReports | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadReports() {
      try {
        const [aRes, pRes, vRes, verRes] = await Promise.all([
          fetch('/output/analysis_report.json'),
          fetch('/output/preprocess_report.json'),
          fetch('/output/vectorize_report.json'),
          fetch('/output/verification_report.json'),
        ]);
        if (!aRes.ok || !pRes.ok || !vRes.ok || !verRes.ok) {
          throw new Error('Could not load pipeline JSON reports from /output/.');
        }
        const [analysis, preprocess, vectorize, verification] = await Promise.all([
          aRes.json(),
          pRes.json(),
          vRes.json(),
          verRes.json(),
        ]);
        if (!cancelled) {
          setReports({ analysis, preprocess, vectorize, verification });
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load verification reports.');
        }
      }
    }
    loadReports();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleInspectFromDeliverables = (variantId: string) => {
    setActiveVariantId(variantId);
    setActiveTab('inspector');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: Array<{ id: TabId; label: string }> = [
    { id: 'inspector', label: 'Inspector' },
    { id: 'methodology', label: 'Methodology' },
    { id: 'scripts', label: 'Scripts' },
    { id: 'deliverables', label: 'Deliverables' },
  ];

  const master = reports?.verification.deliverables.find((d) => d.id === 'master');

  return (
    <div className="min-h-screen bg-[#0B0F17] text-[#E6EDF5] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#1E293B] bg-[#0B0F17]/95 backdrop-blur">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('inspector')}
            className="text-base font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer"
          >
            VectorForge
          </button>

          {/* Zone 2: 4 clean single-line text nav links */}
          <nav aria-label="Primary sections" className="flex items-center gap-6 overflow-x-auto">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#D4A74F] text-[#F8FAFC]'
                      : 'border-transparent text-[#94A3B8] hover:text-[#E2E8F0]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary CTA */}
          <a
            href="/output/knight_master.svg"
            download="knight_master.svg"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#D4A74F] text-[#0B0F17] hover:bg-[#E2B864] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download Master SVG
          </a>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-7">
        {/* Quiet Unboxed Context Summary Line (Zero-Pill Metadata) */}
        {reports && activeTab === 'inspector' && master && (
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-[#F8FAFC] [text-wrap:balance]">
                Medieval Knight Raster-to-SVG Vectorization
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#94A3B8] font-mono tabular-nums">
                <span>768 × 1376 logical px</span>
                <span aria-hidden="true">·</span>
                <span>2× Mitchell + VisionCortex Stacked Splines</span>
                <span aria-hidden="true">·</span>
                <span>{master.geometry.pathCount.toLocaleString()} paths</span>
                <span aria-hidden="true">·</span>
                <span>{master.geometry.cubicCurves.toLocaleString()} cubic curves</span>
                <span aria-hidden="true">·</span>
                <span>SSIM {master.fidelity.ssim.toFixed(4)}</span>
                <span aria-hidden="true">·</span>
                <span>PSNR {master.fidelity.psnrDb.toFixed(2)} dB</span>
              </div>
            </div>
          </div>
        )}

        {/* Loading, Error, and Populated States */}
        {error ? (
          <div className="border border-[#7F1D1D] bg-[#1F1215] rounded-lg p-6 text-sm text-[#FCA5A5]">
            <p className="font-semibold">Unable to load vectorization reports</p>
            <p className="mt-1 text-xs text-[#FECACA]">{error}</p>
          </div>
        ) : !reports ? (
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6">
            <div className="h-[720px] rounded-lg border border-[#1E293B] bg-[#101622] animate-pulse" />
            <div className="space-y-4">
              <div className="h-44 rounded-lg border border-[#1E293B] bg-[#101622] animate-pulse" />
              <div className="h-64 rounded-lg border border-[#1E293B] bg-[#101622] animate-pulse" />
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'inspector' && (
              <InspectorView
                analysis={reports.analysis}
                verification={reports.verification}
                activeVariantId={activeVariantId}
                onSelectVariant={setActiveVariantId}
              />
            )}
            {activeTab === 'methodology' && (
              <MethodologyView
                analysis={reports.analysis}
                preprocess={reports.preprocess}
                vectorize={reports.vectorize}
                verification={reports.verification}
              />
            )}
            {activeTab === 'scripts' && <ScriptsView />}
            {activeTab === 'deliverables' && (
              <DeliverablesView
                verification={reports.verification}
                onInspectVariant={handleInspectFromDeliverables}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#1E293B] mt-12">
        <div className="max-w-[1440px] mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B]">
          <span>
            Reproducible Node.js pipeline · scripts/run_pipeline.mjs · docs/VECTORIZATION_PROCESS.md
          </span>
          <div className="flex items-center gap-5">
            <a
              href="/output/knight_master.svg"
              download="knight_master.svg"
              className="hover:text-[#CBD5E1] transition-colors"
            >
              knight_master.svg
            </a>
            <a
              href="/output/knight_clean.svg"
              download="knight_clean.svg"
              className="hover:text-[#CBD5E1] transition-colors"
            >
              knight_clean.svg
            </a>
            <a
              href="/output/knight_transparent.svg"
              download="knight_transparent.svg"
              className="hover:text-[#CBD5E1] transition-colors"
            >
              knight_transparent.svg
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
