import React from 'react';
import type {
  AnalysisReport,
  PreprocessReport,
  VectorizeReport,
  VerificationReport,
} from '../types/pipeline';

interface MethodologyViewProps {
  analysis: AnalysisReport;
  preprocess: PreprocessReport;
  vectorize: VectorizeReport;
  verification: VerificationReport;
}

function formatKB(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function MethodologyView({
  analysis,
  preprocess,
  vectorize,
  verification,
}: MethodologyViewProps) {
  const master = verification.deliverables.find((d) => d.id === 'master');
  const clean = verification.deliverables.find((d) => d.id === 'clean');
  const allCompared = [
    ...(master ? [master] : []),
    ...(clean ? [clean] : []),
    ...verification.benchmarks,
  ];

  const stages = [
    {
      index: '01',
      title: 'Source Image Forensics',
      script: 'scripts/01_analyze_image.mjs',
      summary:
        'Measures exact dimensions, tests whether edges align to an integer pixel-art multiplier, detects the exterior backdrop noise floor, and maps the 122,620 RGB pixels into 8 material families.',
      metrics: [
        `${analysis.source.width} × ${analysis.source.height} px (${formatKB(analysis.source.fileBytes)})`,
        `${analysis.source.uniqueRgbColors.toLocaleString()} unique 24-bit RGB colors`,
        `Backdrop ${analysis.background.detectedHex} · ±${analysis.background.jpegNoiseAmplitude} JPEG noise amplitude`,
      ],
    },
    {
      index: '02',
      title: 'Border-Seeded Cleanup & 2× Mitchell Supersampling',
      script: 'scripts/02_preprocess.mjs',
      summary:
        'Runs a 4-connected BFS flood-fill from the four canvas borders to normalize 568,747 noisy backdrop pixels without touching interior dark-gray plate armor, then upsamples 2× using a Mitchell-Netravali cubic kernel so 2px black outlines become robust 4px bands.',
      metrics: [
        `${preprocess.floodFill.backdropPixelsCleaned.toLocaleString()} exterior pixels normalized (${preprocess.floodFill.postNormalizationFidelity.psnr} dB PSNR)`,
        `Supersampled to ${preprocess.supersampledDimensions.width} × ${preprocess.supersampledDimensions.height} px`,
        'Zero Lanczos ringing halos along sharp ink lines',
      ],
    },
    {
      index: '03',
      title: 'VisionCortex Hierarchical Stacked Spline Tracing',
      script: 'scripts/03_vectorize.mjs',
      summary:
        'Traces spatial color clusters in full 8-bit-per-channel color precision using VisionCortex VTracer (@neplex/vectorizer). Stacked containment keeps parent armor fills intact under nested rivets and highlights, eliminating anti-aliasing seams.',
      metrics: [
        `Engine: ${vectorize.engine}`,
        'Mode: Hierarchical.Stacked + PathSimplifyMode.Spline',
        'Color precision: 8-bit/channel · Corner threshold: 55°–60°',
      ],
    },
    {
      index: '04',
      title: 'SVGO Path Compaction & Pixel-Level QA Verification',
      script: 'scripts/04_optimize_and_verify.mjs',
      summary:
        'Normalizes root SVG viewBox to 0 0 1536 2752 at 768×1376 logical scale, executes multipass SVGO with strict paint-order preservation (mergePaths: false), then re-rasterizes via librsvg to verify PSNR, SSIM, and boot-sole drift.',
      metrics: [
        master
          ? `Master SVG reduced by ${master.sizeReductionPct}% (${formatKB(master.rawBytes)} → ${formatKB(master.optimizedBytes)})`
          : 'Multipass SVGO compaction',
        master
          ? `Verified SSIM ${master.fidelity.ssim.toFixed(4)} · PSNR ${master.fidelity.psnrDb.toFixed(2)} dB`
          : 'PSNR & SSIM verified',
        'Generated 5× amplified RGB difference heatmap for visual QA',
      ],
    },
  ];

  const rejectedMethods = [
    {
      name: '1× Native VTracer (No Supersampling)',
      reason:
        'At 1× resolution, thin 2px black outlines like the back boot sole sit right on the hierarchical cluster threshold. Lighter steel highlights bled across the boot outline (471 px >50 RGB drift vs 105 px at 2× Mitchell — a 4.5× reduction in error).',
    },
    {
      name: 'Non-Stacked Cutout Mode (ImageTracerJS-style)',
      reason:
        'Produces non-overlapping mosaic polygons that expose hairline sub-pixel anti-aliasing cracks between adjacent armor plates and discard tiny highlights such as shield rivets and lion pupils (worst PSNR at 27.90 dB and SSIM 0.9424).',
    },
    {
      name: 'Polygon-Only Vectorization (No Bézier Fitting)',
      reason:
        'Emits 0 cubic Bézier curves and relies solely on straight line segments. While 1× raster PSNR appears close (29.71 dB), zooming past 200% reveals jagged faceted steps on the helmet dome, plume curves, and greatsword blade.',
    },
    {
      name: 'Potrace Multi-Layer Color Separation',
      reason:
        'Potrace is strictly monochrome. Extending it to full-color artwork requires external global color quantization and independent binary masks, introducing inter-layer registration gaps and flat posterized armor shading.',
    },
    {
      name: 'Global K-Means / Posterize Quantization (64–128 colors)',
      reason:
        'Pre-tests at 64 and 128 palette colors dropped PSNR to 28.36–28.68 dB by collapsing rare high-value tones (gold rivets, specular glints, warm shadows) into dominant mid-tones while still generating 6,000+ paths.',
    },
    {
      name: 'Rectangular Pixel-Grid SVG (<rect> per pixel)',
      reason:
        'Stage 01 edge-periodicity forensics proved the image is not locked to an integer pixel grid (uniform enrichment ratio ~0.96 across divisors 2–8). Tracing raw pixels as rectangles destroys smooth curves and creates massive uneditable DOM trees.',
    },
  ];

  return (
    <div className="flex flex-col gap-10">
      {/* Intro Header */}
      <section className="max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC] [text-wrap:balance]">
          Pipeline Architecture and Empirical Method Selection
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
          Every stage below was designed specifically around the forensic profile of the 768×1376 medieval
          knight JPEG. Instead of relying on guesswork, we benchmarked our chosen 2× Mitchell + Stacked Spline
          pipeline against controlled baselines and measured exact pixel fidelity via librsvg re-rasterization.
        </p>
      </section>

      {/* 4-Stage Pipeline Walkthrough */}
      <section>
        <h2 className="text-base font-semibold text-[#F8FAFC] mb-4">
          01. Four-Stage Vectorization Pipeline
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {stages.map((stage) => (
            <article
              key={stage.index}
              className="border border-[#1E293B] bg-[#101622] rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-semibold text-[#F8FAFC]">
                    {stage.index}. {stage.title}
                  </h3>
                  <span className="text-xs font-mono text-[#D4A74F] shrink-0">
                    {stage.script}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">{stage.summary}</p>
              </div>
              <ul className="border-t border-[#1E293B] pt-3 space-y-1.5 text-xs font-mono text-[#CBD5E1]">
                {stage.metrics.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* Controlled Benchmark Table */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            02. Controlled Method Benchmarks (Measured on Target Image)
          </h2>
          <span className="text-xs text-[#94A3B8]">
            All SVGs optimized with SVGO and re-rasterized to 768×1376 for comparison
          </span>
        </div>

        <div className="border border-[#1E293B] bg-[#101622] rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#1E293B] bg-[#0E1420] text-[#94A3B8]">
                <th className="py-3 px-4 font-medium">Method / Preset</th>
                <th className="py-3 px-3 font-medium text-right">Paths</th>
                <th className="py-3 px-3 font-medium text-right">Cubic Curves</th>
                <th className="py-3 px-3 font-medium text-right">Opt. Size</th>
                <th className="py-3 px-3 font-medium text-right">PSNR</th>
                <th className="py-3 px-3 font-medium text-right">SSIM</th>
                <th className="py-3 px-3 font-medium text-right">MAE</th>
                <th className="py-3 px-4 font-medium text-right">Boot Drift</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]">
              {allCompared.map((row) => {
                const isWinner = row.role === 'primary' || row.role === 'secondary';
                return (
                  <tr
                    key={row.id}
                    className={
                      isWinner
                        ? 'bg-[#151E30]/70 hover:bg-[#19243A]'
                        : 'hover:bg-[#141C2B]'
                    }
                  >
                    <td className="py-3 px-4">
                      <div className={`font-medium ${isWinner ? 'text-[#F5D38E]' : 'text-[#E2E8F0]'}`}>
                        {row.title}
                      </div>
                      <div className="text-[11px] text-[#94A3B8] mt-0.5">
                        {row.role === 'primary'
                          ? 'Selected · Maximum Fidelity Deliverable'
                          : row.role === 'secondary'
                          ? 'Selected · Balanced Web & Print Deliverable'
                          : 'Controlled Comparison Baseline'}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#E2E8F0]">
                      {row.geometry.pathCount.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#E2E8F0]">
                      {row.geometry.cubicCurves.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#E2E8F0]">
                      {formatKB(row.optimizedBytes)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#F8FAFC]">
                      {row.fidelity.psnrDb.toFixed(2)} dB
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[#F8FAFC]">
                      {row.fidelity.ssim.toFixed(4)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#CBD5E1]">
                      {row.fidelity.mae.toFixed(2)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums ${
                        row.fidelity.bootOutlineDriftPx > 200
                          ? 'text-[#F87171]'
                          : 'text-[#4ADE80]'
                      }`}
                    >
                      {row.fidelity.bootOutlineDriftPx} px
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Why Alternatives Were Not Chosen */}
      <section>
        <h2 className="text-base font-semibold text-[#F8FAFC] mb-4">
          03. Why Alternative Vectorization Methods Were Rejected
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rejectedMethods.map((alt) => (
            <div
              key={alt.name}
              className="border border-[#1E293B] bg-[#101622] rounded-lg p-4"
            >
              <h3 className="text-xs font-semibold text-[#F8FAFC]">{alt.name}</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#94A3B8]">{alt.reason}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Stage 01 Pixel-Grid Periodicity Proof */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            04. Stage 01 Edge-Periodicity Proof
          </h2>
          <span className="text-xs font-mono text-[#94A3B8]">
            {analysis.gridAnalysis.totalHorizontalEdgesSampled.toLocaleString()} horizontal edges sampled
          </span>
        </div>

        <div className="border border-[#1E293B] bg-[#101622] rounded-lg p-5">
          <p className="text-xs leading-relaxed text-[#CBD5E1] mb-4">
            {analysis.gridAnalysis.conclusion}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {Object.entries(analysis.gridAnalysis.periodicity).map(([key, val]) => (
              <div
                key={key}
                className="border border-[#1E293B] bg-[#0B0F17] rounded-md p-3"
              >
                <div className="text-xs font-mono text-[#94A3B8]">{key.replace('_', ' ')}</div>
                <div className="mt-1 text-base font-mono tabular-nums font-semibold text-[#F8FAFC]">
                  {val.enrichmentRatio.toFixed(3)}×
                </div>
                <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#64748B]">
                  {val.observedSharePct}% vs {val.expectedUniformPct}%
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
