import React, { useState } from 'react';
import { Copy, Check, Download, Terminal, FileCode2, FileText } from 'lucide-react';
import { PIPELINE_SCRIPTS } from '../data/scriptsCatalog';

export function ScriptsView() {
  const [selectedId, setSelectedId] = useState<string>(PIPELINE_SCRIPTS[0].id);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const activeScript =
    PIPELINE_SCRIPTS.find((s) => s.id === selectedId) || PIPELINE_SCRIPTS[0];

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleDownloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const executionSteps = [
    {
      id: 'step-install',
      step: '01. Install Dependencies',
      note: 'Requires Node.js v18+ (verified on v22.23.5). Installs @neplex/vectorizer, sharp, and svgo.',
      cmd: 'npm install',
    },
    {
      id: 'step-run-all',
      step: '02. Run Complete 4-Stage Pipeline',
      note: 'Executes Forensics, 2× Mitchell Preprocessing, VTracer Spline Vectorization, SVGO, and QA Benchmarks.',
      cmd: 'npm run vectorize',
    },
    {
      id: 'step-fast',
      step: '03. Production SVGs Only (Skip Baselines)',
      note: 'Generates knight_master.svg, knight_clean.svg, and knight_transparent.svg without benchmark baselines.',
      cmd: 'node scripts/run_pipeline.mjs --skip-benchmarks',
    },
    {
      id: 'step-custom',
      step: '04. Vectorize Any Custom Image',
      note: 'Pass any PNG/JPEG path to run the exact same pipeline on your own illustration.',
      cmd: 'node scripts/run_pipeline.mjs path/to/your_artwork.png',
    },
  ];

  const lines = activeScript.content.split('\n');

  return (
    <div className="flex flex-col gap-8">
      {/* Execution Quickstart */}
      <section>
        <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC] [text-wrap:balance]">
          Reproducible Pipeline Scripts and Execution Guide
        </h1>
        <p className="mt-2 text-sm text-[#94A3B8] max-w-3xl">
          Every script used to analyze, preprocess, vectorize, optimize, and benchmark this artwork is
          saved in the workspace under <span className="font-mono text-[#E2E8F0]">scripts/</span> and{' '}
          <span className="font-mono text-[#E2E8F0]">docs/</span>. Inspect, copy, or download any file below.
        </p>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {executionSteps.map((item) => (
            <div
              key={item.id}
              className="border border-[#1E293B] bg-[#101622] rounded-lg p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <h2 className="text-xs font-semibold text-[#F8FAFC]">{item.step}</h2>
                <p className="mt-1 text-xs text-[#94A3B8]">{item.note}</p>
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0B0F17] border border-[#1E293B] rounded font-mono text-xs text-[#F5D38E]">
                <div className="flex items-center gap-2 min-w-0">
                  <Terminal className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                  <code className="truncate">{item.cmd}</code>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(item.id, item.cmd)}
                  className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors shrink-0 cursor-pointer"
                  aria-label={`Copy command ${item.cmd}`}
                >
                  {copiedKey === item.id ? (
                    <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Split Script Browser */}
      <section className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] gap-5 items-start">
        {/* File List Sidebar */}
        <nav
          aria-label="Pipeline source files"
          className="border border-[#1E293B] bg-[#101622] rounded-lg overflow-hidden divide-y divide-[#1E293B]"
        >
          {PIPELINE_SCRIPTS.map((script) => {
            const active = script.id === activeScript.id;
            const Icon = script.language === 'markdown' ? FileText : FileCode2;
            return (
              <button
                key={script.id}
                type="button"
                onClick={() => setSelectedId(script.id)}
                className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                  active ? 'bg-[#172033]' : 'hover:bg-[#131B2A]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#D4A74F]' : 'text-[#64748B]'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`text-xs font-mono font-medium truncate ${
                      active ? 'text-[#F5D38E]' : 'text-[#E2E8F0]'
                    }`}
                  >
                    {script.filename}
                  </span>
                </div>
                <div className="mt-1 text-[11px] text-[#94A3B8] pl-6">
                  {script.stage}
                </div>
              </button>
            );
          })}
        </nav>

        {/* Code Viewer Pane */}
        <div className="border border-[#1E293B] bg-[#101622] rounded-lg overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#1E293B] bg-[#0E1420]">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono font-semibold text-[#F8FAFC]">{activeScript.path}</span>
                <span aria-hidden="true" className="text-[#475569]">·</span>
                <span className="font-mono text-[#94A3B8] tabular-nums">{lines.length} lines</span>
              </div>
              <p className="mt-0.5 text-xs text-[#94A3B8]">{activeScript.summary}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopy(activeScript.id, activeScript.content)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-[#1E293B] bg-[#0B0F17] text-[#E2E8F0] hover:border-[#334155] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedKey === activeScript.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Source
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleDownloadFile(activeScript.filename, activeScript.content)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded bg-[#1E293B] text-[#F8FAFC] hover:bg-[#2B3B54] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          </div>

          {/* Individual Stage Execution Command Strip */}
          <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-[#1E293B] bg-[#0B0F17] text-xs font-mono">
            <span className="text-[#94A3B8]">
              Run standalone: <span className="text-[#F5D38E]">{activeScript.command}</span>
            </span>
            <button
              type="button"
              onClick={() => handleCopy(`${activeScript.id}-cmd`, activeScript.command)}
              className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              {copiedKey === `${activeScript.id}-cmd` ? 'Copied' : 'Copy command'}
            </button>
          </div>

          {/* Scrollable Code Block with Line Numbers */}
          <div className="overflow-auto max-h-[620px] bg-[#0B0F17]">
            <pre className="p-4 text-xs leading-5 font-mono text-[#CBD5E1]">
              {lines.map((line, idx) => (
                <div key={idx} className="flex hover:bg-[#131B2A]/60">
                  <span className="select-none w-10 pr-4 text-right text-[#475569] shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="whitespace-pre">{line || ' '}</span>
                </div>
              ))}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
