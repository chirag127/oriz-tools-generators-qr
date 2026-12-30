# oriz-qr — QR studio

> Generate and scan QR codes entirely in your browser — links, text, Wi-Fi, vCard, UPI, email and SMS — restyle, add a logo, export PNG/SVG, or decode with your camera.

[![License](https://img.shields.io/github/license/chirag127/oriz-qr?style=flat-square)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/chirag127/oriz-qr?style=flat-square)](https://github.com/chirag127/oriz-qr/stargazers)
[![Last commit](https://img.shields.io/github/last-commit/chirag127/oriz-qr?style=flat-square)](https://github.com/chirag127/oriz-qr/commits)
[![Built with Astro](https://img.shields.io/badge/built%20with-Astro-BC52EE?style=flat-square&logo=astro&logoColor=white)](https://astro.build)

**Live app:** https://oriz.in/apps/qr/ · **GHP landing:** https://chirag127.github.io/oriz-qr/ · **Repo:** https://github.com/chirag127/oriz-qr

If this is useful, please ⭐ [star the repo](https://github.com/chirag127/oriz-qr) — it helps others find it.

**Manual generation and scanning stay on-device — no signup, free.** Optional AI auto-fill sends the prompt you enter to external AI providers. Do not include passwords or personal information in that prompt.

## How it works

```mermaid
flowchart LR
  subgraph Generate
    P[Pick payload type<br/>URL · Text · Wi-Fi · vCard<br/>UPI · Email · SMS] --> B[Build payload string]
    B --> S[Style: ink/paper colors,<br/>logo overlay, EC level L/M/Q/H]
    S --> Q[qrcode → canvas + SVG]
    Q --> E[Export PNG or SVG]
  end
  subgraph Scan
    C[Camera getUserMedia<br/>or dropped image] --> J[jsQR decode]
    J --> R[Decoded text / action]
  end
  AI[oz-ai g4f<br/>describe → fields] -. optional .-> B
```

## Features

- **7 payload types** — URL, text, Wi-Fi, contact (vCard 3.0), UPI, email, SMS.
- **Restyle** — pick any ink + paper color, add a logo overlay, choose error-correction (L/M/Q/H).
- **Export** — download as PNG (canvas) or crisp SVG (vector).
- **Scan** — live camera decode (`getUserMedia` + `jsQR`) or decode a dropped/picked image.
- **AI describe (optional)** — type "a URL code for https://example.com" and it fills the right fields. Sends that prompt through the shared `@chirag127/oz-ai` client to external AI providers. Do not include passwords or personal information. If AI is down, manual entry still works.
- **PWA-installable**, offline-capable after first load. The updated app removes its former AI response cache when it loads or reconnects, while preserving offline app assets. An offline client cannot receive that update, and an older open tab may recreate the cache until its service worker updates.

## Tech stack

- **Astro 6** (static output) + **React 19** islands
- **Tailwind CSS v4** via `@tailwindcss/vite`
- **qrcode** (generate) + **jsQR** (decode) — dynamically imported only on use, so first paint is instant
- **@vite-pwa/astro** for the installable PWA
- Shared `@chirag127/oz-*` atomic packages: `oz-ai` (keyless g4f client), `oz-file` (file helpers), `oz-tokens-base` (design tokens), `oz-chrome` (oriz.in header/footer shell)
- Deployed on **Cloudflare Pages**; the GHP landing is served from GitHub Pages

## Repo structure

```
oriz-qr/
├── src/
│   ├── components/Studio.tsx   # main React island — generate + scan UI
│   ├── lib/payload.ts          # pure builders for the 7 payload types
│   ├── lib/ai.ts               # optional oz-ai describe → field parser
│   ├── layouts/Base.astro      # page shell (oz-chrome)
│   ├── pages/index.astro       # single-page entry
│   └── styles/theme.css        # --oz-* token overrides
├── astro.config.mjs            # Astro + PWA + sitemap config
├── tests/                      # vitest — payload + AI-parser logic
└── package.json
```

## Quick start

```bash
npm install --legacy-peer-deps
npm run dev        # http://localhost:4321
npm test           # vitest — pure payload + AI-parser logic
npm run build      # static dist/
npm run deploy     # build + wrangler pages deploy
```

## Configuration

No configuration is required for manual generation or scanning. Optional AI auto-fill uses the shared `@chirag127/oz-ai` client and sends your entered prompt to external AI providers; it is not an on-device AI feature.

## Part of the oriz family

oriz-qr is one of ~80 small, single-purpose tools in the [oriz](https://blog.oriz.in) family — each doing one thing well and running **$0 on the Cloudflare free tier**. Start at the hub, [oriz-home](https://oriz.in), or try a sibling like [oriz-md](https://md.oriz.in) (Markdown studio) or [oriz-dev](https://dev.oriz.in) (developer multitool).

## Contributing

Issues and PRs welcome. Keep it client-side and dependency-light; add a vitest case for any new payload/parser logic. Conventional commits are the changelog.

## Status

Stable and live at https://oriz.in/apps/qr/.

## License

MIT © Chirag Singhal — chirag@oriz.in
