# VectorForge — High-Fidelity Raster-to-SVG Vectorization Pipeline

A reproducible, 4-stage algorithmic pipeline and interactive inspection studio that converts the medieval knight illustration (`768 × 1376` JPEG) into clean, scalable, gap-free cubic Bézier SVGs (`SSIM 0.9625`, `PSNR 30.22 dB`).

| Original Raster (`768×1376` JPEG) | Vectorized Master (`knight_master.svg` QA Render) | 5× Amplified Error Heatmap |
| :---: | :---: | :---: |
| ![Original Knight JPEG](public/assets/aistudio/259708783_1797274844413146_84ccdd5d.jpg) | ![Vectorized Knight Master](public/output/knight_master_rasterized.png) | ![Difference Heatmap](public/output/knight_master_diff_heatmap.png) |

---

## Repository Structure

```text
.
├── README.md                                  # Project overview, directory map & quickstart
├── LICENSE                                    # Apache-2.0 license
├── package.json                               # Dependencies & npm run vectorize / dev / build
├── docs/
│   └── VECTORIZATION_PROCESS.md               # Full methodology, rationale, benchmarks & manual
├── scripts/
│   ├── run_pipeline.mjs                       # Master orchestrator (Stages 01 → 04)
│   ├── 01_analyze_image.mjs                   # Forensics, edge-periodicity test & palette taxonomy
│   ├── 02_preprocess.mjs                      # Border-seeded BFS cleanup, 2× Mitchell & alpha cutout
│   ├── 03_vectorize.mjs                       # VisionCortex VTracer stacked spline tracing + baselines
│   └── 04_optimize_and_verify.mjs             # viewBox normalization, multipass SVGO & PSNR/SSIM QA
├── public/
│   ├── assets/aistudio/
│   │   └── 259708783_1797274844413146_84ccdd5d.jpg  # Source raster artwork (768×1376)
│   └── output/
│       ├── knight_master.svg                  # Primary ultra-detail SVG (2.0 MB, 13,886 paths)
│       ├── knight_clean.svg                   # Balanced web/print SVG (1.45 MB, 7,783 paths)
│       ├── knight_transparent.svg             # Transparent isolated sprite SVG (1.51 MB, 8,010 paths)
│       ├── knight_master_rasterized.png       # librsvg 768×1376 QA render
│       ├── knight_master_diff_heatmap.png     # 5× amplified RGB difference heatmap
│       ├── analysis_report.json               # Stage 01 forensics report
│       ├── preprocess_report.json             # Stage 02 preprocessing report
│       ├── vectorize_report.json              # Stage 03 VTracer run logs
│       ├── verification_report.json           # Stage 04 PSNR/SSIM/MAE & benchmark metrics
│       └── intermediates/
│           ├── 01_bg_normalized_1x.png        # Spotless #4A4A4A backdrop (50.13 dB PSNR)
│           ├── 02_supersampled_2x_mitchell.png# 1536×2752 Mitchell cubic master
│           └── 03_transparent_cutout_2x.png   # 1536×2752 alpha-masked cutout
└── src/                                       # Interactive React + Vite SVG inspection workbench
    ├── App.tsx
    ├── components/
    │   ├── InspectorView.tsx                  # Split-wipe, 800% zoom/pan, presets & heatmap viewer
    │   ├── MethodologyView.tsx                # 4-stage breakdown & empirical benchmark tables
    │   ├── ScriptsView.tsx                    # Live code browser with copy/download actions
    │   └── DeliverablesView.tsx               # Output inventory & direct downloads
    ├── data/scriptsCatalog.ts
    └── types/pipeline.ts
```

---

## Output Deliverables Summary

| Deliverable | File Size | Paths | Cubic Curves | PSNR | SSIM | Best Used For |
| :--- | ---: | ---: | ---: | ---: | ---: | :--- |
| `public/output/knight_master.svg` | 2,000.7 KB | 13,886 | 22,890 | 30.22 dB | 0.9625 | Maximum fidelity, archival artwork, large-format print |
| `public/output/knight_clean.svg` | 1,445.0 KB | 7,783 | 17,650 | 29.57 dB | 0.9563 | Web embedding, Figma/Illustrator editing (−44% paths) |
| `public/output/knight_transparent.svg` | 1,513.2 KB | 8,010 | 19,256 | 29.33 dB | 0.9520 | Game UI, stickers, compositing over light/dark surfaces |

---

## Quickstart & Execution

### Prerequisites
- **Node.js** `v18+` (verified on `v22.23.5`)
- **npm** `v9+`

### 1. Install Dependencies
```bash
npm install
```

### 2. Run the Vectorization Pipeline
```bash
# Run all 4 stages including controlled comparison baselines
npm run vectorize

# Generate production SVGs only (skips baseline benchmarks)
node scripts/run_pipeline.mjs --skip-benchmarks

# Vectorize any custom raster image
node scripts/run_pipeline.mjs path/to/your_image.png
```

### 3. Run Individual Pipeline Stages
```bash
node scripts/01_analyze_image.mjs
node scripts/02_preprocess.mjs
node scripts/03_vectorize.mjs
node scripts/04_optimize_and_verify.mjs
```

### 4. Launch the Interactive SVG Inspector
```bash
npm run dev
```

---

## Documentation

Read **[`docs/VECTORIZATION_PROCESS.md`](docs/VECTORIZATION_PROCESS.md)** for the full step-by-step technical specification, including:
- Stage 01 edge-periodicity forensics proving why pixel-grid `<rect>` conversion is unsuitable.
- Why **Border-Seeded BFS + 2× Mitchell Supersampling + VisionCortex VTracer (`Hierarchical.Stacked` + `Spline`) + Multipass SVGO** outperformed 1× Native tracing, Cutout mode (`ImageTracerJS`-style), Polygon mode, Potrace, and Global K-Means quantization.
- Parameter tuning guidelines for adapting the pipeline to other artwork.
