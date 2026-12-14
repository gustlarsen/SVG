import React from 'react';
import { Download, Eye } from 'lucide-react';
import type { VerificationReport } from '../types/pipeline';

interface DeliverablesViewProps {
  verification: VerificationReport;
  onInspectVariant: (id: string) => void;
}

function formatKB(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function DeliverablesView({
  verification,
  onInspectVariant,
}: DeliverablesViewProps) {
  const deliverableNotes: Record<string, { audience: string; explanation: string }> = {
    master: {
      audience: 'Archival Artwork & Large-Format Print',
      explanation:
        'Highest-precision 2× Mitchell Stacked Spline trace (layerDifference=12, filterSpeckle=6). Preserves every specular steel highlight, both golden lions, shield rivets, feathered plume tips, and exact #4A4A4A studio backdrop.',
    },
    clean: {
      audience: 'Web UI, Vector Editing & Scalable Graphics',
      explanation:
        'Balanced 2× Stacked Spline trace (layerDifference=16, filterSpeckle=8). Cuts path count by 44% and shrinks optimized SVG size by 28% while keeping razor-sharp black lineart, the lion eye, and smooth cubic Bézier curves.',
    },
    transparent: {
      audience: 'Compositing, Game UI & Transparent Overlays',
      explanation:
        'Removes the #4A4A4A backdrop via 4-connected border-seeded BFS alpha masking while keeping the knight, tattered cloak, and dirt/grass patch cleanly isolated so it sits naturally on light, dark, or textured backgrounds.',
    },
  };

  const supportingFiles = [
    {
      path: 'public/output/intermediates/01_bg_normalized_1x.png',
      url: '/output/intermediates/01_bg_normalized_1x.png',
      role: 'Stage 02 Intermediate (1× PNG)',
      description: '768×1376 raster with 568,747 exterior JPEG-noisy gray pixels normalized to exact #4A4A4A (50.13 dB PSNR).',
    },
    {
      path: 'public/output/intermediates/02_supersampled_2x_mitchell.png',
      url: '/output/intermediates/02_supersampled_2x_mitchell.png',
      role: 'Stage 02 Intermediate (2× PNG)',
      description: '1536×2752 Mitchell-Netravali cubic upsample fed into VTracer to eliminate thin-line dropout on the boot sole and lion eye.',
    },
    {
      path: 'public/output/intermediates/03_transparent_cutout_2x.png',
      url: '/output/intermediates/03_transparent_cutout_2x.png',
      role: 'Stage 02 Intermediate (2× RGBA)',
      description: '1536×2752 alpha-keyed sprite with clean perimeter anti-aliasing fringe removal for transparent vectorization.',
    },
    {
      path: 'public/output/knight_master_rasterized.png',
      url: '/output/knight_master_rasterized.png',
      role: 'Stage 04 QA Render',
      description: '768×1376 PNG rendered directly from knight_master.svg via librsvg/sharp for exact pixel comparison against the source JPEG.',
    },
    {
      path: 'public/output/knight_master_diff_heatmap.png',
      url: '/output/knight_master_diff_heatmap.png',
      role: 'Stage 04 QA Heatmap',
      description: '5× amplified per-pixel RGB difference visualization verifying zero backdrop noise and clean edge fidelity.',
    },
    {
      path: 'public/output/analysis_report.json',
      url: '/output/analysis_report.json',
      role: 'Stage 01 JSON Report',
      description: 'Raw forensics output: source metadata, 122,620 unique colors, edge-periodicity ratios, and 8 semantic color families.',
    },
    {
      path: 'public/output/preprocess_report.json',
      url: '/output/preprocess_report.json',
      role: 'Stage 02 JSON Report',
      description: 'BFS flood-fill coverage statistics, channel tolerance, normalization PSNR, and Mitchell resampling metadata.',
    },
    {
      path: 'public/output/vectorize_report.json',
      url: '/output/vectorize_report.json',
      role: 'Stage 03 JSON Report',
      description: 'Exact VTracer hyperparameters, execution timings, and pre-SVGO path counts for all deliverables and baselines.',
    },
    {
      path: 'public/output/verification_report.json',
      url: '/output/verification_report.json',
      role: 'Stage 04 JSON Report',
      description: 'Full quantitative verification suite: PSNR, SSIM, MAE, RMSE, cubic Bézier curve counts, and SVGO compression ratios.',
    },
  ];

  return (
    <div className="flex flex-col gap-10">
      <section className="max-w-3xl">
        <h1 className="text-2xl font-semibold tracking-tight text-[#F8FAFC] [text-wrap:balance]">
          Output Files and Artifact Explanation
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">
          All three production SVG files share a standardized{' '}
          <span className="font-mono text-[#E2E8F0]">width="768" height="1376" viewBox="0 0 1536 2752"</span>{' '}
          coordinate system so design tools open them at 1:1 logical dimensions while preserving half-pixel
          Bézier precision.
        </p>
      </section>

      {/* Primary SVG Deliverables */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {verification.deliverables.map((item) => {
          const note = deliverableNotes[item.id];
          const filename = item.publicUrl.split('/').pop() || `${item.id}.svg`;
          return (
            <article
              key={item.id}
              className="border border-[#1E293B] bg-[#101622] rounded-lg overflow-hidden flex flex-col justify-between"
            >
              <div>
                {/* Preview Thumbnail */}
                <div
                  className={`h-56 w-full flex items-center justify-center p-4 border-b border-[#1E293B] ${
                    item.id === 'transparent' ? 'checkerboard-bg' : 'bg-[#4A4A4A]'
                  }`}
                >
                  <img
                    src={item.publicUrl}
                    alt={`${item.title} preview`}
                    referrerPolicy="no-referrer"
                    className="h-full w-auto object-contain"
                  />
                </div>

                {/* Details */}
                <div className="p-5">
                  <div className="text-xs text-[#D4A74F] font-medium">
                    {note?.audience}
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-[#F8FAFC]">{item.title}</h2>
                  <p className="mt-1 text-xs font-mono text-[#94A3B8]">{item.file}</p>
                  <p className="mt-3 text-xs leading-relaxed text-[#CBD5E1]">
                    {note?.explanation}
                  </p>

                  <dl className="mt-4 pt-4 border-t border-[#1E293B] grid grid-cols-2 gap-y-2 text-xs">
                    <div>
                      <dt className="text-[#64748B]">Optimized Size</dt>
                      <dd className="font-mono tabular-nums text-[#F8FAFC]">
                        {formatKB(item.optimizedBytes)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">Paths / Curves</dt>
                      <dd className="font-mono tabular-nums text-[#F8FAFC]">
                        {item.geometry.pathCount.toLocaleString()} / {item.geometry.cubicCurves.toLocaleString()}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">PSNR / SSIM</dt>
                      <dd className="font-mono tabular-nums text-[#F8FAFC]">
                        {item.fidelity.psnrDb} dB · {item.fidelity.ssim}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B]">SVGO Reduction</dt>
                      <dd className="font-mono tabular-nums text-[#4ADE80]">
                        −{item.sizeReductionPct}%
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Action Bar */}
              <div className="px-5 py-3.5 border-t border-[#1E293B] bg-[#0E1420] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onInspectVariant(item.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded border border-[#1E293B] bg-[#0B0F17] text-[#E2E8F0] hover:border-[#334155] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  Inspect
                </button>
                <a
                  href={item.publicUrl}
                  download={filename}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded bg-[#D4A74F] text-[#0B0F17] hover:bg-[#E2B864] transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Download SVG
                </a>
              </div>
            </article>
          );
        })}
      </section>

      {/* Supporting Pipeline Artifacts Table */}
      <section>
        <h2 className="text-base font-semibold text-[#F8FAFC] mb-4">
          Intermediate Rasters, QA Verification Renders & Telemetry Reports
        </h2>
        <div className="border border-[#1E293B] bg-[#101622] rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#1E293B] bg-[#0E1420] text-[#94A3B8]">
                <th className="py-3 px-4 font-medium">File Path</th>
                <th className="py-3 px-4 font-medium">Stage & Type</th>
                <th className="py-3 px-4 font-medium">Role in Pipeline</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]">
              {supportingFiles.map((file) => (
                <tr key={file.path} className="hover:bg-[#141C2B]">
                  <td className="py-3 px-4 font-mono text-[#E2E8F0] whitespace-nowrap">
                    {file.path}
                  </td>
                  <td className="py-3 px-4 text-[#94A3B8] whitespace-nowrap">
                    {file.role}
                  </td>
                  <td className="py-3 px-4 text-[#CBD5E1] max-w-md">
                    {file.description}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <a
                      href={file.url}
                      download={file.path.split('/').pop()}
                      className="inline-flex items-center gap-1 text-[#F5D38E] hover:underline font-medium"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Download
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
