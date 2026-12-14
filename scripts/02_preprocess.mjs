/**
 * Stage 02 — Edge-Preserving Preprocessing & 2x Mitchell Supersampling
 *
 * Prepares clean raster inputs for high-precision spline vectorization:
 *   1. Border-seeded 4-connected BFS flood-fill normalizes JPEG DCT ringing in
 *      the uniform #4A4A4A backdrop without touching interior dark-gray plate armor.
 *   2. 2x Mitchell-Netravali cubic supersampling (768x1376 -> 1536x2752) doubles
 *      thin 2px black ink outlines (boot sole, lion eye, visor slits) to robust 4px
 *      topological bands while providing 4x sub-pixel spatial resolution for spline fitting.
 *   3. Produces a transparent-background RGBA cutout (alpha = 0 on border-connected backdrop)
 *      for isolating the knight sprite + ground patch onto any web or print surface.
 *
 * Usage:
 *   node scripts/02_preprocess.mjs [inputPath]
 */

import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const INPUT_PATH = process.argv[2] || 'public/assets/aistudio/259708783_1797274844413146_84ccdd5d.jpg';
const INTERMEDIATE_DIR = 'public/output/intermediates';
const REPORT_PATH = 'public/output/preprocess_report.json';

const BG_RGB = [74, 74, 74]; // #4A4A4A detected in Stage 01
const BG_TOLERANCE = 9;      // Absorbs JPEG 8x8 DCT noise floor without crossing ink boundaries

function computePsnrMae(bufA, bufB, pixelCount) {
  let mse = 0, mae = 0;
  for (let i = 0; i < pixelCount * 4; i += 4) {
    const dr = Math.abs(bufA[i] - bufB[i]);
    const dg = Math.abs(bufA[i + 1] - bufB[i + 1]);
    const db = Math.abs(bufA[i + 2] - bufB[i + 2]);
    mse += (dr * dr + dg * dg + db * db) / 3;
    mae += (dr + dg + db) / 3;
  }
  mse /= pixelCount;
  mae /= pixelCount;
  const psnr = mse === 0 ? 99.99 : 10 * Math.log10((255 * 255) / mse);
  return { psnr: +psnr.toFixed(2), mae: +mae.toFixed(3) };
}

/**
 * 4-connected Breadth-First Search flood-fill seeded strictly from the 4 image borders.
 * Only pixels reachable from the exterior within BG_TOLERANCE of #4A4A4A are marked
 * as backdrop, guaranteeing zero leakage into interior metallic gray armor.
 */
function buildBackdropMask(raw, W, H, bgRgb = BG_RGB, tol = BG_TOLERANCE) {
  const mask = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  let head = 0, tail = 0;

  const isBg = (idx) => {
    const p = idx * 4;
    return (
      Math.abs(raw[p] - bgRgb[0]) <= tol &&
      Math.abs(raw[p + 1] - bgRgb[1]) <= tol &&
      Math.abs(raw[p + 2] - bgRgb[2]) <= tol
    );
  };

  // Seed top and bottom borders
  for (let x = 0; x < W; x++) {
    if (isBg(x)) { mask[x] = 1; queue[tail++] = x; }
    const bot = (H - 1) * W + x;
    if (!mask[bot] && isBg(bot)) { mask[bot] = 1; queue[tail++] = bot; }
  }
  // Seed left and right borders
  for (let y = 0; y < H; y++) {
    const left = y * W;
    if (!mask[left] && isBg(left)) { mask[left] = 1; queue[tail++] = left; }
    const right = y * W + (W - 1);
    if (!mask[right] && isBg(right)) { mask[right] = 1; queue[tail++] = right; }
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % W;
    const y = (idx / W) | 0;

    if (x > 0 && !mask[idx - 1] && isBg(idx - 1)) { mask[idx - 1] = 1; queue[tail++] = idx - 1; }
    if (x < W - 1 && !mask[idx + 1] && isBg(idx + 1)) { mask[idx + 1] = 1; queue[tail++] = idx + 1; }
    if (y > 0 && !mask[idx - W] && isBg(idx - W)) { mask[idx - W] = 1; queue[tail++] = idx - W; }
    if (y < H - 1 && !mask[idx + W] && isBg(idx + W)) { mask[idx + W] = 1; queue[tail++] = idx + W; }
  }

  return { mask, bgPixelCount: tail };
}

export async function runPreprocess(inputPath = INPUT_PATH) {
  fs.mkdirSync(INTERMEDIATE_DIR, { recursive: true });

  const meta = await sharp(inputPath).metadata();
  const { width: W, height: H } = meta;
  const origRaw = await sharp(inputPath).ensureAlpha().raw().toBuffer();

  // Step 2a: Border-seeded flood-fill background normalization
  const { mask, bgPixelCount } = buildBackdropMask(origRaw, W, H);
  const normalizedRaw = Buffer.from(origRaw);
  const transparentRaw = Buffer.from(origRaw);

  for (let i = 0; i < W * H; i++) {
    if (mask[i] === 1) {
      const p = i * 4;
      normalizedRaw[p] = BG_RGB[0];
      normalizedRaw[p + 1] = BG_RGB[1];
      normalizedRaw[p + 2] = BG_RGB[2];
      normalizedRaw[p + 3] = 255;

      // Fully transparent backdrop for isolated cutout variant
      transparentRaw[p] = 0;
      transparentRaw[p + 1] = 0;
      transparentRaw[p + 2] = 0;
      transparentRaw[p + 3] = 0;
    }
  }

  const norm1xPath = path.join(INTERMEDIATE_DIR, '01_bg_normalized_1x.png');
  const super2xPath = path.join(INTERMEDIATE_DIR, '02_supersampled_2x_mitchell.png');
  const cutout2xPath = path.join(INTERMEDIATE_DIR, '03_transparent_cutout_2x.png');

  await sharp(normalizedRaw, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(norm1xPath);

  // Step 2b: 2x Mitchell-Netravali cubic supersampling
  // Preserves sharp outlines without ringing overshoot (B=1/3, C=1/3)
  await sharp(normalizedRaw, { raw: { width: W, height: H, channels: 4 } })
    .resize(W * 2, H * 2, { kernel: 'mitchell' })
    .png({ compressionLevel: 9 })
    .toFile(super2xPath);

  // Step 2c: 2x Transparent Cutout (alpha-aware Mitchell resize + crisp alpha threshold cleanup)
  const cutout2xRaw = await sharp(transparentRaw, { raw: { width: W, height: H, channels: 4 } })
    .resize(W * 2, H * 2, { kernel: 'mitchell' })
    .raw()
    .toBuffer();

  // Clean semi-transparent halo fringe along the outer silhouette
  for (let i = 0; i < cutout2xRaw.length; i += 4) {
    if (cutout2xRaw[i + 3] < 128) {
      cutout2xRaw[i] = 0; cutout2xRaw[i + 1] = 0; cutout2xRaw[i + 2] = 0; cutout2xRaw[i + 3] = 0;
    } else {
      cutout2xRaw[i + 3] = 255;
    }
  }

  await sharp(cutout2xRaw, { raw: { width: W * 2, height: H * 2, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(cutout2xPath);

  const fidelity = computePsnrMae(origRaw, normalizedRaw, W * H);

  const report = {
    generatedAt: new Date().toISOString(),
    sourceDimensions: { width: W, height: H },
    supersampledDimensions: { width: W * 2, height: H * 2 },
    floodFill: {
      targetRgb: BG_RGB,
      tolerancePerChannel: BG_TOLERANCE,
      connectivity: '4-connected border-seeded BFS',
      backdropPixelsCleaned: bgPixelCount,
      backdropCoveragePct: +((bgPixelCount / (W * H)) * 100).toFixed(2),
      postNormalizationFidelity: fidelity,
    },
    resampling: {
      scaleFactor: 2,
      kernel: 'Mitchell-Netravali cubic (B=1/3, C=1/3)',
      rationale: 'Eliminates thin-line dropout (2px black outlines become 4px bands) without Lanczos ringing halos.',
    },
    outputs: {
      normalized1x: norm1xPath,
      supersampled2x: super2xPath,
      transparentCutout2x: cutout2xPath,
    },
  };

  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`[Stage 02] Preprocessing complete -> ${REPORT_PATH}`);
  console.log(`           Cleaned ${bgPixelCount.toLocaleString()} backdrop pixels (PSNR ${fidelity.psnr} dB) & generated 2x Mitchell inputs`);
  return report;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runPreprocess().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
