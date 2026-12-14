export interface PaletteFamily {
  key: string;
  label: string;
  hex: string;
  rgb: [number, number, number];
  pixels: number;
  sharePct: number;
}

export interface PeriodicityEntry {
  observedSharePct: number;
  expectedUniformPct: number;
  enrichmentRatio: number;
}

export interface AnalysisReport {
  generatedAt: string;
  source: {
    path: string;
    format: string;
    width: number;
    height: number;
    channels: number;
    space: string;
    fileBytes: number;
    totalPixels: number;
    uniqueRgbColors: number;
  };
  background: {
    detectedHex: string;
    detectedRgb: [number, number, number];
    exactPixelPct: number;
    withinJpegNoisePct: number;
    jpegNoiseAmplitude: number;
  };
  gridAnalysis: {
    conclusion: string;
    totalHorizontalEdgesSampled: number;
    periodicity: Record<string, PeriodicityEntry>;
  };
  paletteSummary: PaletteFamily[];
}

export interface PreprocessReport {
  generatedAt: string;
  sourceDimensions: { width: number; height: number };
  supersampledDimensions: { width: number; height: number };
  floodFill: {
    targetRgb: [number, number, number];
    tolerancePerChannel: number;
    connectivity: string;
    backdropPixelsCleaned: number;
    backdropCoveragePct: number;
    postNormalizationFidelity: { psnr: number; mae: number };
  };
  resampling: {
    scaleFactor: number;
    kernel: string;
    rationale: string;
  };
  outputs: {
    normalized1x: string;
    supersampled2x: string;
    transparentCutout2x: string;
  };
}

export interface VectorizeJob {
  id: string;
  title: string;
  scale: number;
  inputFile: string;
  outputFile: string;
  elapsedMs: number;
  rawBytes: number;
  rawPathCount: number;
  config: Record<string, number>;
}

export interface VectorizeReport {
  generatedAt: string;
  engine: string;
  jobs: VectorizeJob[];
}

export interface VerifiedArtifact {
  id: string;
  title: string;
  role: 'primary' | 'secondary' | 'cutout' | 'benchmark';
  file: string;
  publicUrl: string;
  rawBytes: number;
  optimizedBytes: number;
  sizeReductionPct: number;
  geometry: {
    pathCount: number;
    uniqueColors: number;
    cubicCurves: number;
    lineSegments: number;
    subpaths: number;
    topColors: Array<{ hex: string; pathCount: number }>;
  };
  fidelity: {
    psnrDb: number;
    ssim: number;
    mae: number;
    rmse: number;
    foregroundRmse: number;
    backgroundRmse: number;
    pixelsWithin8Pct: number;
    pixelsWithin16Pct: number;
    bootOutlineDriftPx: number;
  };
}

export interface VerificationReport {
  generatedAt: string;
  logicalDimensions: { width: number; height: number };
  internalCoordinateSpace: { width: number; height: number };
  deliverables: VerifiedArtifact[];
  benchmarks: VerifiedArtifact[];
  qaArtifacts: {
    rasterizedMaster: string;
    diffHeatmap: string;
  };
}
