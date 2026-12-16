# Fontify — Creative Typography Studio

> **Your Imagination. Your Letters. Your Font.**  
> An AI-powered custom font creation studio and Canva-like typography editor built with React, Vite, Fabric.js, OpenType.js, and Google Gemini.

[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Fabric.js](https://img.shields.io/badge/Fabric.js-6-8B5CF6)](http://fabricjs.com/)
[![OpenType.js](https://img.shields.io/badge/OpenType.js-TTF_Export-30234A)](https://opentype.js.org/)

---

- **Live Frontend**: [https://fontify-beige.vercel.app/](https://fontify-beige.vercel.app/)
- **Repository**: [https://github.com/rutvii893/Fontify](https://github.com/rutvii893/Fontify)
- **Status**: Frontend is deployed on Vercel. AI font generation requires the Express backend to be deployed on Render and connected via `VITE_AI_FONT_API_URL`.

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [AI Font Generation Workflow](#ai-font-generation-workflow)
- [Manual Glyph Drawing Workflow](#manual-glyph-drawing-workflow)
- [TTF Font Generation](#ttf-font-generation)
- [Technology Stack](#technology-stack)
- [Architecture & Folder Structure](#architecture--folder-structure)
- [Local Development Setup](#local-development-setup)
- [Environment Variables](#environment-variables)
- [Production Deployment (Netlify + Render/Railway)](#production-deployment-netlify--renderrailway)
- [Security Considerations](#security-considerations)
- [Future Improvements](#future-improvements)
- [Author](#author)

---

## Overview

Fontify is a web-based typography design studio that lets creators **invent their own original fonts**—either by describing them to AI or drawing glyphs by hand—compile them into **real `.ttf` font files**, and immediately use them inside a multi-layer **Canva-like typography editor**.

---

## Features

- **WebGL Shader Hero & Theme System**: Cursor-reactive WebGL shader background with Light/Dark mode and 5 configurable colour palettes (`Royal Purple` default).
- **AI Font Creator**: Describe a font in natural language, choose from 11 styles (`Handwritten`, `Calligraphy`, `Cute`, `Bold`, `Minimal`, `Retro`, `Futuristic`, `Elegant`, `Cartoon`, `Gothic`, `Experimental`), tune thickness/roundness/personality, and generate vector glyphs for `A–Z`, `a–z`, `0–9`, and punctuation.
- **Draw Your Own Font**: Interactive pointer/touch/stylus glyph canvas with cap-height, baseline, and descender guides, brush size, eraser, undo/redo, and grid controls.
- **Real `.TTF` Font Export**: Compiles vector glyph outlines into genuine TrueType (`.ttf`) files via `opentype.js` and loads them into `document.fonts` via the `FontFace` API.
- **My Fonts Library**: Preview, rename, edit, duplicate, delete, download `.ttf`, or open any custom font in the Editor.
- **Typography Editor**: Fabric.js v6 canvas with custom dimensions, Instagram Post/Story/Landscape/Poster presets, solid/gradient/transparent backgrounds, undo/redo, alignment guides, shadows, outlines, 2× PNG export, and live CSS generation.
- **Templates & Saved Designs**: Curated editable templates and `localStorage` persistence for designs.

---

## AI Font Generation Workflow

1. User enters a font description, style, and parameters in **Custom Font Studio** (`FontStudioPage.jsx`).
2. Frontend calls `POST /api/ai/generate-font` on the Express backend (`server/index.js`).
3. Backend calls **Google Gemini (`gemini-2.5-flash`)** with `GEMINI_API_KEY` and requests structured vector stroke polylines in Fontify's `400×400` glyph coordinate system.
4. Generated glyphs are displayed in the character grid where users can **approve, reject, edit, or regenerate individual characters**.

---

## Manual Glyph Drawing Workflow

1. Select any character from `A–Z`, `a–z`, `0–9`, or punctuation.
2. Draw strokes on `GlyphCanvas.jsx` with mouse, finger, or stylus.
3. Strokes are stored as lightweight vector coordinates (`{ strokes: [{ points, size }] }`) in `localStorage`.

---

## TTF Font Generation

`src/services/fontGeneratorService.js` converts each character's vector strokes into closed `opentype.Path` outlines (`unitsPerEm: 1000`, `ascender: 800`, `descender: -200`), maps them to their Unicode code points, includes `.notdef` and `space` glyphs, and outputs a binary `.ttf` `ArrayBuffer` for download or browser `FontFace` loading.

---

## Technology Stack

- **Frontend**: React 18, Vite 6, React Router 7, Fabric.js 6, OpenType.js, Lucide React, WebGL
- **Backend**: Node.js, Express 4, CORS, dotenv, Google Gemini API (`gemini-2.5-flash`)
- **Storage**: Browser `localStorage` (designs & custom font projects)

---

## Architecture & Folder Structure

```text
Fontify/
├── public/
│   └── _redirects              # Netlify SPA fallback
├── server/
│   ├── index.js                # Express API for Gemini AI font generation
│   ├── package.json
│   └── .env.example            # Backend env template
├── src/
│   ├── components/
│   │   ├── editor/             # ExportModal (PNG & CSS)
│   │   ├── font-studio/        # GlyphCanvas
│   │   ├── Navbar.jsx
│   │   └── ShaderBackground.jsx
│   ├── context/
│   │   └── ThemeContext.jsx    # Light/Dark theme & 5-palette system
│   ├── data/                   # Fonts, glyph sets, presets, templates
│   ├── hooks/                  # useFabricHistory
│   ├── pages/                  # Landing, Editor, FontStudio, MyFonts, Templates, MyDesigns
│   ├── services/               # aiFontService, fontGeneratorService, fontStorageService, storageService, exportService
│   └── styles/global.css
├── .env.example                # Frontend env template
├── netlify.toml
└── package.json
```

---

## Local Development Setup

### 1. Frontend Setup
```bash
npm install
npm run dev
```
The frontend runs at `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:3001`.

### 2. Backend Setup (for AI Font Generation)
```bash
cd server
npm install
cp .env.example .env
# Add your GEMINI_API_KEY to server/.env
npm run dev
```
Get a `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/).

---

## Environment Variables

### Frontend (`.env`)
| Variable | Description |
| --- | --- |
| `VITE_AI_FONT_API_URL` | Production backend URL (e.g. `https://fontify-ai.onrender.com`). Leave empty locally to use Vite's `/api` proxy. |

### Backend (`server/.env`)
| Variable | Description |
| --- | --- |
| `GEMINI_API_KEY` | Google Gemini API key (kept strictly on the server). |
| `FRONTEND_URL` | Allowed CORS origin (e.g. `https://your-site.netlify.app`). |
| `PORT` | Server port (default `3001`). |

---

## Production Deployment (Vercel + Render)

### Frontend Deployment – Vercel
1. Import `https://github.com/rutvii893/Fontify` into Vercel.
2. **Framework Preset**: Vite
3. **Build Command**: `npm run build`
4. **Output Directory**: `dist`
5. Add Environment Variable:
   - `VITE_AI_FONT_API_URL=https://YOUR-RENDER-BACKEND-URL`
6. Redeploy after saving environment variables. SPA routing is handled by `vercel.json`.

### Backend Deployment – Render
1. Create a **Web Service** on Render connected to `https://github.com/rutvii893/Fontify`.
2. **Root Directory**: `server`
3. **Runtime**: Node.js
4. **Build Command**: `npm install`
5. **Start Command**: `npm start`
6. Add Environment Variables:
   - `GEMINI_API_KEY=your_actual_gemini_api_key`
   - `FRONTEND_URL=https://fontify-beige.vercel.app`
   - `PORT=3001`
7. Copy your Render service URL (e.g. `https://fontify-ai.onrender.com`) into Vercel's `VITE_AI_FONT_API_URL`.
8. Verify health endpoint: `GET /api/health`.

---

## CI/CD (GitHub Actions)

- **Workflow**: `.github/workflows/ci.yml` triggers on `push` and `pull_request` to `main`.
- **Frontend Job**: Runs `npm ci` and `npm run build` on Node.js 20 LTS.
- **Backend Job**: Runs `npm ci`, `node --check index.js`, and `npm test` in `server/` without requiring live Gemini API keys.
- **Automatic Deployments**: Vercel automatically deploys `main` (and PR previews), and Render auto-deploys `server/` from `main`. Check workflow status under the **Actions** tab on GitHub.

---

## Security Considerations

- `GEMINI_API_KEY` is stored **only** on the Express backend (`server/.env`) and is never exposed in Vite `VITE_*` variables.
- `.gitignore` excludes `.env`, `server/.env`, `node_modules/`, `server/node_modules/`, and `dist/`.

---

## Future Improvements

- OTF / WOFF2 export options.
- Kerning pair editor and Bézier curve handle editing.
- Cloud sync for designs and custom fonts.

---

## Author

- **GitHub**: [@rutvii893](https://github.com/rutvii893)
- **Repository**: [https://github.com/rutvii893/Fontify](https://github.com/rutvii893/Fontify)
