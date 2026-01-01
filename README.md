# SER401 Group Project — MVP + WordPress Integration

This repo contains a mock end-to-end slice:
- API (Node/Express, JS) with mock /chat and health check
- Widget (React/Vite, JS) tested locally and built as a single embeddable JS file
- Tiny WordPress plugin to enqueue the built widget on a test site
- Fixtures in data/ (FAQs, providers, appointment slots)

Goal: show the basic chat working on the non-HIPAA WordPress test site.

---

## Requirements
- Node 20+ (Vite 7 requires it). Example: `nvm install 20 && nvm use 20`
- WordPress test site URL (HTTPS)
- Temporary public URL for the API (Cloudflare Tunnel or similar)

---
# Team Setup & Workflow

## Quick Start (Local Dev)

API
```bash
cd api
cp .env.example .env
# set CORS_ORIGIN to your local widget ports if needed:
# CORS_ORIGIN=http://localhost:5173,http://localhost:5174
npm install
npm run dev
# -> http://localhost:8080
```
Health check:
```bash
curl -s http://localhost:8080/health && echo
```

Widget
```bash
cd widget
cp .env.example .env
npm install
npm run dev
# -> http://localhost:5173
```
Type "insurance" -> expect the mock reply.

---

## WordPress Test Integration (Minimal Demo)

For full steps, see docs/WORDPRESS.md. Summary below.

0) Expose the API (HTTPS)
- Keep API running on :8080
- Use Cloudflare Tunnel (no account required): see docs/TUNNEL.md
- Copy the https://...trycloudflare.com URL as CF_TUNNEL_URL
- In api/.env set the exact WP origin (HTTPS), then restart API:
  ```
  CORS_ORIGIN=https://YOUR-WORDPRESS-DOMAIN
  ```

1) Widget: self-mount + runtime API URL
- src/main.jsx mounts on #root (dev) or creates #svt-chat-root (WordPress)
- src/App.jsx reads window.SVT_CHAT_API_BASE first, then falls back to .env

2) Build one embeddable file (IIFE)
```bash
cd widget
npm run build
# -> dist/svt-chat.js (and maybe dist/svt-chat.css)
```

3) Tiny WordPress plugin
- Folder: sandbox/wp-plugin/svt-chat/
- Files:
  - svt-chat.php enqueues svt-chat.js and sets:
    ```php
    wp_add_inline_script('svt-chat','window.SVT_CHAT_API_BASE="CF_TUNNEL_URL";','before');
    ```
  - Copy build files into the same folder:
    - svt-chat.js
    - svt-chat.css (if emitted)

- Zip & upload:
```bash
cd sandbox/wp-plugin
zip -r svt-chat.zip svt-chat
```
- WP Admin -> Plugins -> Add New -> Upload Plugin -> Activate

4) Verify
- Open any page on the WP test site -> widget appears (bottom-right)
- Type "insurance" -> reply comes from your API

If it fails
- Mixed content: both API and WP must be HTTPS
- CORS: CORS_ORIGIN must match your WP origin exactly; restart API
- Tunnel changed: update SVT_CHAT_API_BASE in svt-chat.php and re-upload

---

## Repo Structure (relevant files)
```
api/
  src/index.js
  .env.example
widget/
  src/App.jsx
  src/main.jsx
  vite.config.js
  .env.example
data/
  faqs.json
  providers.json
  appointmentSlots.json
sandbox/
  wp-plugin/
    svt-chat/
      svt-chat.php
      svt-chat.js
      svt-chat.css (optional)
docs/
  OVERVIEW.md
  SETUP.md
  WORKFLOW.md
  WORDPRESS.md
  TUNNEL.md
  TROUBLESHOOT.md
```

---

## Docs (Index)
- [docs/OVERVIEW.md](./docs/OVERVIEW.md)
- [docs/SETUP.md](./docs/SETUP.md)
- [docs/WORKFLOW.md](./docs/WORKFLOW.md)
- [docs/WORDPRESS.md](./docs/WORDPRESS.md)
- [docs/TUNNEL.md](./docs/TUNNEL.md)
- [docs/TROUBLESHOOT.md](./docs/TROUBLESHOOT.md)

---

## Key Files
- API
  - [api/src/index.js](./api/src/index.js)
  - [api/.env.example](./api/.env.example)
- Widget
  - [widget/src/App.jsx](./widget/src/App.jsx)
  - [widget/src/main.jsx](./widget/src/main.jsx)
  - [widget/vite.config.js](./widget/vite.config.js)
  - [widget/.env.example](./widget/.env.example)
- WordPress plugin
  - [sandbox/wp-plugin/svt-chat/svt-chat.php](./sandbox/wp-plugin/svt-chat/svt-chat.php)
  - Built artifacts (after build):
    - [sandbox/wp-plugin/svt-chat/svt-chat.js](./sandbox/wp-plugin/svt-chat/svt-chat.js)
    - [sandbox/wp-plugin/svt-chat/svt-chat.css](./sandbox/wp-plugin/svt-chat/svt-chat.css) (optional)

---

## Data Fixtures
- [data/faqs.json](./data/faqs.json)
- [data/providers.json](./data/providers.json)
- [data/appointmentSlots.json](./data/appointmentSlots.json)

---

## Branching & PRs (short)
- Base work: feature/sprint2-js-skeleton -> PR into sprint/2 (or dev)
- WP work: feature/wp-widget-integration -> PR into feature/sprint2-js-skeleton (stacked PR)

---

## What’s Done (this branch)
- Widget self-mounts and reads window.SVT_CHAT_API_BASE
- Vite emits single IIFE bundle: dist/svt-chat.js
- Tiny WP plugin enqueues the bundle and sets runtime API base
- API CORS guidance and Cloudflare Tunnel flow documented

---

## Next Up
- Add a simple Settings page in the WP plugin for API URL (no PHP edits)
- Preference Q&A in widget -> call /match (mock)
- Show provider cards + basic slot pick -> /handoff (mock)
- Later: host API on Render/Railway for a stable HTTPS URL

---

## Troubleshooting Cheatsheet (short)
- Vite requires Node 20+ -> `nvm install 20 && nvm use 20`
- CORS blocked -> fix CORS_ORIGIN in api/.env and restart API
- No replies -> check Network tab; ensure SVT_CHAT_API_BASE points to your tunnel/hosted API
- Two widget ports -> include both in CORS (5173,5174) or close one dev server
- See docs/TROUBLESHOOT.md for details