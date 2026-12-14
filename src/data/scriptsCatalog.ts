import runPipelineSrc from '../../scripts/run_pipeline.mjs?raw';
import analyzeSrc from '../../scripts/01_analyze_image.mjs?raw';
import preprocessSrc from '../../scripts/02_preprocess.mjs?raw';
import vectorizeSrc from '../../scripts/03_vectorize.mjs?raw';
import optimizeVerifySrc from '../../scripts/04_optimize_and_verify.mjs?raw';
import processDocSrc from '../../docs/VECTORIZATION_PROCESS.md?raw';
import readmeSrc from '../../README.md?raw';

export interface ScriptEntry {
  id: string;
  filename: string;
  path: string;
  stage: string;
  summary: string;
  command: string;
  language: 'javascript' | 'markdown';
  content: string;
}

export const PIPELINE_SCRIPTS: ScriptEntry[] = [
  {
    id: 'run_pipeline',
    filename: 'run_pipeline.mjs',
    path: 'scripts/run_pipeline.mjs',
    stage: 'Orchestrator',
    summary: 'Runs Stages 01 through 04 sequentially with unified timing and optional --skip-benchmarks flag.',
    command: 'npm run vectorize',
    language: 'javascript',
    content: runPipelineSrc,
  },
  {
    id: 'stage_01',
    filename: '01_analyze_image.mjs',
    path: 'scripts/01_analyze_image.mjs',
    stage: 'Stage 01 · Forensics',
    summary: 'Inspects source JPEG dimensions, edge-grid periodicity, backdrop noise floor, and 8 semantic color families.',
    command: 'node scripts/01_analyze_image.mjs',
    language: 'javascript',
    content: analyzeSrc,
  },
  {
    id: 'stage_02',
    filename: '02_preprocess.mjs',
    path: 'scripts/02_preprocess.mjs',
    stage: 'Stage 02 · Preprocessing',
    summary: 'Performs border-seeded 4-connected BFS backdrop cleanup, 2x Mitchell cubic supersampling, and alpha cutout.',
    command: 'node scripts/02_preprocess.mjs',
    language: 'javascript',
    content: preprocessSrc,
  },
  {
    id: 'stage_03',
    filename: '03_vectorize.mjs',
    path: 'scripts/03_vectorize.mjs',
    stage: 'Stage 03 · Spline Tracing',
    summary: 'Executes VisionCortex VTracer (@neplex/vectorizer) in Stacked Cubic Spline mode across 3 deliverables + 3 baselines.',
    command: 'node scripts/03_vectorize.mjs',
    language: 'javascript',
    content: vectorizeSrc,
  },
  {
    id: 'stage_04',
    filename: '04_optimize_and_verify.mjs',
    path: 'scripts/04_optimize_and_verify.mjs',
    stage: 'Stage 04 · SVGO & QA',
    summary: 'Normalizes viewBox, optimizes paths via multipass SVGO (-75.4% size), rasterizes via librsvg, and computes PSNR/SSIM + diff heatmap.',
    command: 'node scripts/04_optimize_and_verify.mjs',
    language: 'javascript',
    content: optimizeVerifySrc,
  },
  {
    id: 'documentation',
    filename: 'VECTORIZATION_PROCESS.md',
    path: 'docs/VECTORIZATION_PROCESS.md',
    stage: 'Documentation',
    summary: 'Complete technical specification, method comparison rationale, output file guide, and local execution manual.',
    command: 'cat docs/VECTORIZATION_PROCESS.md',
    language: 'markdown',
    content: processDocSrc,
  },
  {
    id: 'readme',
    filename: 'README.md',
    path: 'README.md',
    stage: 'Repository Home',
    summary: 'GitHub repository landing page with visual preview table, directory layout, deliverables summary, and quickstart.',
    command: 'cat README.md',
    language: 'markdown',
    content: readmeSrc,
  },
];
