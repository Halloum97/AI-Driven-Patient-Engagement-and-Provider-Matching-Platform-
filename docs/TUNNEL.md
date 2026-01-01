# TUNNEL

Expose your local API on HTTPS using Cloudflare Tunnel (no account required).

Pre-reqs
- API running locally on http://localhost:8080

Command
```bash
npx cloudflared tunnel --url http://localhost:8080
```
- Copy the printed https://...trycloudflare.com URL (call it CF_TUNNEL_URL).

CORS
- Set your exact WordPress origin in api/.env and restart the API:
```
CORS_ORIGIN=https://YOUR-WORDPRESS-DOMAIN
```

Note
- If the tunnel URL changes, update window.SVT_CHAT_API_BASE in svt-chat.php and re-upload the plugin.
