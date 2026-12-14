import React, { useState, useRef, useCallback } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  Copy,
  Check,
  Move,
  Columns2,
  SlidersHorizontal,
  Layers,
  Flame,
} from 'lucide-react';
import type { AnalysisReport, VerificationReport } from '../types/pipeline';

const ORIGINAL_SRC = '/assets/aistudio/259708783_1797274844413146_84ccdd5d.jpg';

type ViewMode = 'wipe' | 'side-by-side' | 'svg-only' | 'heatmap';
type SurfaceMode = 'studio' | 'checker' | 'dark' | 'light';

interface FocusPreset {
  id: string;
  label: string;
  zoom: number;
  // Normalized anchor point (0..1) on the 768x1376 image
  nx: number;
  ny: number;
}

const FOCUS_PRESETS: FocusPreset[] = [
  { id: 'full', label: 'Full Knight', zoom: 1, nx: 0.5, ny: 0.5 },
  { id: 'helmet', label: 'Helmet & Plume', zoom: 3.2, nx: 0.48, ny: 0.21 },
  { id: 'shield', label: 'Shield Lion', zoom: 3.8, nx: 0.74, ny: 0.45 },
  { id: 'sword', label: 'Sword & Gauntlet', zoom: 3.4, nx: 0.43, ny: 0.59 },
  { id: 'boot', label: 'Boot Sole & Grass', zoom: 4.0, nx: 0.65, ny: 0.79 },
];

interface InspectorViewProps {
  analysis: AnalysisReport;
  verification: VerificationReport;
  activeVariantId: string;
  onSelectVariant: (id: string) => void;
}

function formatKB(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function InspectorView({
  analysis,
  verification,
  activeVariantId,
  onSelectVariant,
}: InspectorViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('wipe');
  const [surface, setSurface] = useState<SurfaceMode>('studio');
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [splitPct, setSplitPct] = useState<number>(50);
  const [activePreset, setActivePreset] = useState<string>('full');
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [imgError, setImgError] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const draggingPanRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const draggingSplitRef = useRef<boolean>(false);

  const activeDeliverable =
    verification.deliverables.find((d) => d.id === activeVariantId) ||
    verification.deliverables[0];

  // Logical display baseline height at 100% zoom (fits neatly in 1440px desktop viewport)
  const BASE_H = 620;
  const ASPECT = 768 / 1376;
  const BASE_W = Math.round(BASE_H * ASPECT);

  const applyPreset = useCallback(
    (preset: FocusPreset) => {
      setActivePreset(preset.id);
      setZoom(preset.zoom);
      if (preset.zoom === 1) {
        setPan({ x: 0, y: 0 });
      } else {
        const w = BASE_W * preset.zoom;
        const h = BASE_H * preset.zoom;
        setPan({
          x: Math.round((0.5 - preset.nx) * w),
          y: Math.round((0.5 - preset.ny) * h),
        });
      }
    },
    [BASE_W, BASE_H]
  );

  const adjustZoom = useCallback((delta: number) => {
    setActivePreset('');
    setZoom((prev) => {
      const next = Math.min(8, Math.max(0.75, +(prev + delta).toFixed(2)));
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const step = e.deltaY < 0 ? 0.35 : -0.35;
    setActivePreset('');
    setZoom((prev) => {
      const next = Math.min(8, Math.max(0.75, +(prev + step).toFixed(2)));
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingSplitRef.current) return;
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    draggingPanRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingSplitRef.current && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.min(98, Math.max(2, pct)));
      return;
    }
    if (draggingPanRef.current) {
      setActivePreset('');
      setPan({
        x: draggingPanRef.current.origX + (e.clientX - draggingPanRef.current.startX),
        y: draggingPanRef.current.origY + (e.clientY - draggingPanRef.current.startY),
      });
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingPanRef.current) {
      draggingPanRef.current = null;
      try {
        (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }
    }
    draggingSplitRef.current = false;
  };

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1400);
  };

  const surfaceClass =
    surface === 'studio'
      ? 'bg-[#4A4A4A]'
      : surface === 'checker'
      ? 'checkerboard-bg'
      : surface === 'dark'
      ? 'bg-[#0B0F17]'
      : 'bg-[#F8FAFC]';

  const renderedW = Math.round(BASE_W * zoom);
  const renderedH = Math.round(BASE_H * zoom);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
      {/* Left Main Visual Stage */}
      <section className="flex flex-col border border-[#1E293B] bg-[#101622] rounded-lg overflow-hidden">
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#1E293B] bg-[#0E1420]">
          {/* View Mode Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-[#0B0F17] border border-[#1E293B] rounded-md">
            {(
              [
                { id: 'wipe', label: 'Split Wipe', Icon: SlidersHorizontal },
                { id: 'side-by-side', label: 'Side by Side', Icon: Columns2 },
                { id: 'svg-only', label: 'Vector Only', Icon: Layers },
                { id: 'heatmap', label: 'Diff Heatmap', Icon: Flame },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === id
                    ? 'bg-[#1E293B] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          {/* Zoom & Backdrop Controls */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Surface Switcher */}
            <div className="flex items-center gap-1 p-1 bg-[#0B0F17] border border-[#1E293B] rounded-md">
              {(
                [
                  { id: 'studio', label: '#4A4A4A' },
                  { id: 'checker', label: 'Alpha Grid' },
                  { id: 'dark', label: 'Dark' },
                  { id: 'light', label: 'Light' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSurface(s.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    surface === s.id
                      ? 'bg-[#1E293B] text-[#F8FAFC]'
                      : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Zoom Buttons */}
            <div className="flex items-center gap-1 bg-[#0B0F17] border border-[#1E293B] rounded-md p-1">
              <button
                type="button"
                onClick={() => adjustZoom(-0.5)}
                aria-label="Zoom out"
                className="p-1.5 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E293B] rounded transition-colors cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-xs font-mono tabular-nums text-[#E2E8F0] min-w-[52px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => adjustZoom(0.5)}
                aria-label="Zoom in"
                className="p-1.5 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E293B] rounded transition-colors cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => applyPreset(FOCUS_PRESETS[0])}
                aria-label="Reset zoom and pan"
                className="p-1.5 text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E293B] rounded transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Viewport Canvas */}
        <div
          ref={stageRef}
          onWheel={handleWheel}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          className={`relative h-[660px] w-full overflow-hidden select-none cursor-grab active:cursor-grabbing flex items-center justify-center ${surfaceClass}`}
        >
          {imgError ? (
            <div className="flex flex-col items-center justify-center gap-2 text-center p-8 bg-[#0B0F17]/90 border border-[#1E293B] rounded-lg">
              <p className="text-sm font-medium text-[#F8FAFC]">Preview asset could not be loaded</p>
              <p className="text-xs text-[#94A3B8]">Run npm run vectorize to regenerate SVG outputs in public/output.</p>
            </div>
          ) : viewMode === 'side-by-side' ? (
            <div className="grid grid-cols-2 w-full h-full divide-x divide-[#1E293B]">
              {/* Left Pane: Original JPEG */}
              <div className="relative overflow-hidden flex items-center justify-center">
                <div
                  style={{
                    width: renderedW,
                    height: renderedH,
                    transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
                  }}
                  className="shrink-0 will-change-transform"
                >
                  <img
                    src={ORIGINAL_SRC}
                    alt="Original 768x1376 JPEG knight illustration"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() => setImgError(true)}
                    className="w-full h-full block"
                    style={{ imageRendering: zoom >= 2.5 ? 'pixelated' : 'auto' }}
                  />
                </div>
                <div className="absolute top-3 left-3 px-2.5 py-1 bg-[#0B0F17]/85 border border-[#1E293B] rounded text-xs font-medium text-[#E2E8F0]">
                  Original Raster · JPEG 768×1376
                </div>
              </div>

              {/* Right Pane: Vectorized SVG */}
              <div className="relative overflow-hidden flex items-center justify-center">
                <div
                  style={{
                    width: renderedW,
                    height: renderedH,
                    transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
                  }}
                  className="shrink-0 will-change-transform"
                >
                  <img
                    src={activeDeliverable.publicUrl}
                    alt={`${activeDeliverable.title} vectorized output`}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() => setImgError(true)}
                    className="w-full h-full block"
                  />
                </div>
                <div className="absolute top-3 left-3 px-2.5 py-1 bg-[#0B0F17]/85 border border-[#1E293B] rounded text-xs font-medium text-[#F5D38E]">
                  {activeDeliverable.title} · Infinite Vector SVG
                </div>
              </div>
            </div>
          ) : viewMode === 'svg-only' ? (
            <>
              <div
                style={{
                  width: renderedW,
                  height: renderedH,
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
                }}
                className="shrink-0 will-change-transform"
              >
                <img
                  src={activeDeliverable.publicUrl}
                  alt={`${activeDeliverable.title} full vector preview`}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() => setImgError(true)}
                  className="w-full h-full block"
                />
              </div>
              <div className="absolute top-3 left-3 px-2.5 py-1 bg-[#0B0F17]/85 border border-[#1E293B] rounded text-xs font-medium text-[#F5D38E]">
                {activeDeliverable.title} · {activeDeliverable.geometry.pathCount.toLocaleString()} SVG paths
              </div>
            </>
          ) : (
            /* Split Wipe (Original vs SVG or Original vs Diff Heatmap) */
            <>
              {/* Underlayer: Right side (Vector SVG or Error Heatmap) */}
              <div
                style={{
                  width: renderedW,
                  height: renderedH,
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
                }}
                className="absolute shrink-0 will-change-transform pointer-events-none"
              >
                <img
                  src={
                    viewMode === 'heatmap'
                      ? verification.qaArtifacts.diffHeatmap
                      : activeDeliverable.publicUrl
                  }
                  alt={
                    viewMode === 'heatmap'
                      ? '5x amplified RGB difference heatmap'
                      : `${activeDeliverable.title} SVG`
                  }
                  referrerPolicy="no-referrer"
                  draggable={false}
                  onError={() => setImgError(true)}
                  className="w-full h-full block"
                />
              </div>

              {/* Overlayer: Left side clipped at splitPct (Original Raster) */}
              <div
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
                style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
              >
                <div
                  style={{
                    width: renderedW,
                    height: renderedH,
                    transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
                  }}
                  className="shrink-0 will-change-transform"
                >
                  <img
                    src={ORIGINAL_SRC}
                    alt="Original 768x1376 JPEG knight illustration"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() => setImgError(true)}
                    className="w-full h-full block"
                    style={{ imageRendering: zoom >= 2.5 ? 'pixelated' : 'auto' }}
                  />
                </div>
              </div>

              {/* Draggable Split Divider */}
              <div
                style={{ left: `${splitPct}%` }}
                className="absolute top-0 bottom-0 w-px bg-[#D4A74F] z-20 pointer-events-none"
              >
                <button
                  type="button"
                  aria-label="Drag comparison split handle"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    draggingSplitRef.current = true;
                  }}
                  className="pointer-events-auto absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#0B0F17] border border-[#D4A74F] text-[#F5D38E] flex items-center justify-center shadow-lg cursor-ew-resize hover:bg-[#162033] transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              </div>

              {/* Corner Labels */}
              <div className="absolute top-3 left-3 px-2.5 py-1 bg-[#0B0F17]/85 border border-[#1E293B] rounded text-xs font-medium text-[#E2E8F0] pointer-events-none">
                Original JPEG
              </div>
              <div className="absolute top-3 right-3 px-2.5 py-1 bg-[#0B0F17]/85 border border-[#1E293B] rounded text-xs font-medium text-[#F5D38E] pointer-events-none">
                {viewMode === 'heatmap'
                  ? '5× Amplified Error Heatmap'
                  : `${activeDeliverable.title} (SVG)`}
              </div>
            </>
          )}

          {/* Subtle Pan Hint */}
          <div className="absolute bottom-3 left-3 px-2.5 py-1 bg-[#0B0F17]/80 border border-[#1E293B] rounded text-xs text-[#94A3B8] flex items-center gap-1.5 pointer-events-none">
            <Move className="w-3 h-3" aria-hidden="true" />
            <span>Scroll to zoom · Drag canvas to pan</span>
          </div>
        </div>

        {/* Bottom Focus Region Presets Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-[#1E293B] bg-[#0E1420]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-[#94A3B8] mr-1">Inspect Detail:</span>
            {FOCUS_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activePreset === preset.id
                    ? 'bg-[#D4A74F]/15 border-[#D4A74F]/60 text-[#F5D38E]'
                    : 'bg-[#0B0F17] border-[#1E293B] text-[#CBD5E1] hover:border-[#334155]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-[#94A3B8] font-mono tabular-nums">
            viewBox 0 0 {verification.internalCoordinateSpace.width} {verification.internalCoordinateSpace.height}
          </span>
        </div>
      </section>

      {/* Right Inspection Sidebar */}
      <aside className="flex flex-col gap-6">
        {/* Variant Selector */}
        <div className="border border-[#1E293B] bg-[#101622] rounded-lg p-4">
          <h2 className="text-sm font-semibold text-[#F8FAFC] mb-3">Active SVG Output</h2>
          <div className="flex flex-col gap-2">
            {verification.deliverables.map((item) => {
              const selected = item.id === activeDeliverable.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectVariant(item.id);
                    if (item.id === 'transparent') setSurface('checker');
                    else if (surface === 'checker') setSurface('studio');
                  }}
                  className={`text-left p-3 rounded-md border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#172033] border-[#D4A74F]/70'
                      : 'bg-[#0B0F17] border-[#1E293B] hover:border-[#334155]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-semibold ${selected ? 'text-[#F5D38E]' : 'text-[#E2E8F0]'}`}>
                      {item.title}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-[#94A3B8]">
                      {formatKB(item.optimizedBytes)}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-[#94A3B8] font-mono tabular-nums">
                    {item.geometry.pathCount.toLocaleString()} paths · SSIM {item.fidelity.ssim.toFixed(4)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Measured Verification Metrics */}
        <div className="border border-[#1E293B] bg-[#101622] rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Measured Fidelity</h2>
            <span className="text-xs font-mono text-[#94A3B8]">librsvg 768×1376</span>
          </div>

          <dl className="divide-y divide-[#1E293B] text-xs">
            <div className="py-2 flex items-center justify-between">
              <dt className="text-[#94A3B8]">Structural Similarity (SSIM)</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#F8FAFC]">
                {activeDeliverable.fidelity.ssim.toFixed(4)}
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between">
              <dt className="text-[#94A3B8]">Peak Signal-to-Noise (PSNR)</dt>
              <dd className="font-mono tabular-nums font-semibold text-[#F8FAFC]">
                {activeDeliverable.fidelity.psnrDb.toFixed(2)} dB
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between">
              <dt className="text-[#94A3B8]">Mean Absolute Error (MAE)</dt>
              <dd className="font-mono tabular-nums text-[#E2E8F0]">
                {activeDeliverable.fidelity.mae.toFixed(2)} / 255
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between">
              <dt className="text-[#94A3B8]">Pixels Within ±16 RGB</dt>
              <dd className="font-mono tabular-nums text-[#E2E8F0]">
                {activeDeliverable.fidelity.pixelsWithin16Pct.toFixed(2)}%
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between">
              <dt className="text-[#94A3B8]">Cubic Bézier Curves</dt>
              <dd className="font-mono tabular-nums text-[#E2E8F0]">
                {activeDeliverable.geometry.cubicCurves.toLocaleString()}
              </dd>
            </div>
            <div className="py-2 flex items-center justify-between">
              <dt className="text-[#94A3B8]">SVGO Size Reduction</dt>
              <dd className="font-mono tabular-nums text-[#4ADE80]">
                −{activeDeliverable.sizeReductionPct.toFixed(1)}% ({formatKB(activeDeliverable.optimizedBytes)})
              </dd>
            </div>
          </dl>

          <a
            href={activeDeliverable.publicUrl}
            download={activeDeliverable.publicUrl.split('/').pop()}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#D4A74F] text-[#0B0F17] hover:bg-[#E2B864] transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download {activeDeliverable.publicUrl.split('/').pop()}
          </a>
        </div>

        {/* Semantic Palette Forensics */}
        <div className="border border-[#1E293B] bg-[#101622] rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Dominant Palette</h2>
            <span className="text-xs text-[#94A3B8]">Click hex to copy</span>
          </div>
          <div className="divide-y divide-[#1E293B]">
            {analysis.paletteSummary.map((swatch) => (
              <div key={swatch.key} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-4 h-4 rounded-sm border border-white/15 shrink-0"
                    style={{ backgroundColor: swatch.hex }}
                    aria-hidden="true"
                  />
                  <span className="text-[#CBD5E1] truncate">{swatch.label}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono tabular-nums text-[#94A3B8]">
                    {swatch.sharePct.toFixed(1)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyHex(swatch.hex)}
                    className="inline-flex items-center gap-1 font-mono text-[#E2E8F0] hover:text-[#F5D38E] transition-colors cursor-pointer"
                    title={`Copy ${swatch.hex}`}
                  >
                    {swatch.hex}
                    {copiedHex === swatch.hex ? (
                      <Check className="w-3 h-3 text-[#4ADE80]" />
                    ) : (
                      <Copy className="w-3 h-3 opacity-60" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
