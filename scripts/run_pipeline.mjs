/**
 * Master Vectorization Pipeline Runner
 *
 * Executes all four stages sequentially:
 *   Stage 01: Image forensics, background detection, grid periodicity & color taxonomy
 *   Stage 02: Border-seeded backdrop normalization, 2x Mitchell supersampling & alpha cutout
 *   Stage 03: VisionCortex VTracer hierarchical spline vectorization (+ comparative baselines)
 *   Stage 04: SVG viewBox normalization, multipass SVGO optimization & PSNR/SSIM verification
 *
 * Usage:
 *   npm run vectorize
 *   node scripts/run_pipeline.mjs [optional_input_image_path] [--skip-benchmarks]
 */

import { runAnalysis } from './01_analyze_image.mjs';
import { runPreprocess } from './02_preprocess.mjs';
import { runVectorize } from './03_vectorize.mjs';
import { runOptimizeAndVerify } from './04_optimize_and_verify.mjs';

const args = process.argv.slice(2);
const skipBenchmarks = args.includes('--skip-benchmarks');
const inputArg = args.find((a) => !a.startsWith('--'));

async function main() {
  const start = performance.now();
  console.log('=== Knight Raster-to-SVG Vectorization Pipeline ===');

  await runAnalysis(inputArg);
  await runPreprocess(inputArg);
  await runVectorize({ skipBenchmarks });
  await runOptimizeAndVerify(inputArg);

  const totalSec = ((performance.now() - start) / 1000).toFixed(2);
  console.log(`=== Pipeline completed cleanly in ${totalSec}s ===`);
}

main().catch((err) => {
  console.error('Pipeline failed:', err);
  process.exit(1);
});
