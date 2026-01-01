# WordPress

Minimal, focused steps to load the widget on a WordPress test site.

1) Build the widget
```bash
cd widget
npm install
npm run build
# -> dist/svt-chat.js (and maybe dist/svt-chat.css)
```

2) Copy build artifacts into the plugin
- Place files into sandbox/wp-plugin/svt-chat/
  - svt-chat.js
  - svt-chat.css (if emitted)

macOS/Linux
```bash
cp widget/dist/*.js sandbox/wp-plugin/svt-chat/svt-chat.js
cp widget/dist/*.css sandbox/wp-plugin/svt-chat/svt-chat.css 2>/dev/null || true
```

Windows (PowerShell)
```powershell
Copy-Item widget/dist/*.js sandbox/wp-plugin/svt-chat/svt-chat.js
if (Test-Path widget/dist/*.css) { Copy-Item widget/dist/*.css sandbox/wp-plugin/svt-chat/svt-chat.css }
```

3) Inject the runtime API base in svt-chat.php
```php
wp_add_inline_script('svt-chat','window.SVT_CHAT_API_BASE="CF_TUNNEL_URL";','before');
```

4) Install and activate the plugin in WordPress
```bash
cd sandbox/wp-plugin
zip -r svt-chat.zip svt-chat
```
- Upload the zip in WP Admin -> Plugins -> Add New -> Upload Plugin -> Activate.

5) Verify
- Open any page, see widget bottom-right. Type "insurance".
- If errors, check DevTools Console and see docs/TROUBLESHOOT.md.
