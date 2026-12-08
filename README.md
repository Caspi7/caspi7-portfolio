# Caspi7 Portfolio v1.1.0

- **Live URL:** [https://caspi7-portfolio.vercel.app](https://caspi7-portfolio.vercel.app)
- **GitHub Repository:** [https://github.com/Caspi7/caspi7-portfolio](https://github.com/Caspi7/caspi7-portfolio)

## Overview

Caspi7 Portfolio v1.1.0 is a Vite + TypeScript static portfolio showcasing Caspi7's GitHub repositories, desktop utilities, and releases. Built in Fluent Web Showcase Mode with 4 persisted themes (`System`, `Light`, `Dark`, `Dark Blue`), live GitHub API sync, and bundled static fallback snapshot (`public/data/repos.json`).

## Local Commands

- `npm install` — Install dependencies.
- `npm run dev` — Start local development server.
- `npm run build` — Typecheck and build for production (`tsc --noEmit && vite build`).
- `npm test` — Run unit tests (`vitest run`).
- `node scripts/sync-github.mjs` — Refresh static GitHub snapshot (`public/data/repos.json`).

## Deployment

Automatic deployments on Vercel via `vercel.json` (Vite SPA rewrite + strict CSP allowing `api.github.com` and `avatars.githubusercontent.com`).

## License

This project is licensed under the **Elastic License 2.0 (ELv2)**. See the [LICENSE](LICENSE) file for details.
