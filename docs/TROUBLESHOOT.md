# TROUBLESHOOT

Quick fixes for common issues.

Node/Vite
- Error: Vite requires Node 20+
  - Fix: nvm install 20 && nvm use 20; remove node_modules and npm install

CORS
- Symptom: Browser blocks requests to /chat or /health
  - Fix: set CORS_ORIGIN in api/.env to your exact site origins (comma-separated), then restart API

HTTPS / Mixed Content
- Symptom: Requests blocked on HTTPS WP site
  - Fix: API must be served over HTTPS (use a tunnel or deploy)

Runtime API base
- Symptom: Widget loads but no replies
  - Fix: Ensure window.SVT_CHAT_API_BASE points to your tunnel/hosted API

Multiple dev ports
- Symptom: One port works, another is blocked
  - Fix: include both 5173 and 5174 in CORS_ORIGIN or close the extra dev server
