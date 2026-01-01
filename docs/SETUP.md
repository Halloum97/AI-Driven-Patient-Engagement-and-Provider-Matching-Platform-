# SETUP

## Node (macOS + Windows)

### macOS (Terminal / zsh)
Check version:
```bash
node -v
```
Install/upgrade Node 20 with **nvm** (recommended) or Homebrew.

**Using nvm**
```bash
# install nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
export NVM_DIR="$HOME/.nvm"; [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

# use Node 20
nvm install 20
nvm use 20

# verify
node -v
```

**Using Homebrew**
```bash
brew install node@20
echo 'export PATH="/opt/homebrew/opt/node@20/bin:$PATH"' >> ~/.zshrc
exec $SHELL -l
node -v
```

---

### Windows (PowerShell or Git Bash)
Check version:
```powershell
node -v
```

**Option A — nvm for Windows (recommended)**
1) Install **nvm-windows** (Corey Butler) from its releases page.  
2) Then:
```powershell
nvm install 20.19.0
nvm use 20.19.0
node -v
```

**Option B — winget (Node LTS)**
```powershell
winget install OpenJS.NodeJS.LTS
node -v
```
> If you use **winget**, ensure the installed version is >= 20.19.

**Git Bash note:** Husky executes shell scripts via Git Bash. Install **Git for Windows** so `bash` is available.

---

## Environment Files (same on macOS & Windows)
We commit `*.env.example`. Create local `.env` files (ignored by Git).

**API – `api/.env.example`**
```ini
USE_MOCKS=true
PORT=8080
OPENAI_API_KEY=
CORS_ORIGIN=http://localhost:5173
```

**Widget – `widget/.env.example`**
```ini
VITE_PUBLIC_API_BASE=http://localhost:8080
```

Create your local envs:
```bash
cp api/.env.example api/.env
cp widget/.env.example widget/.env
```

---

## Run

**API**
```bash
cd api
npm install
npm run dev
```

Health check:
```bash
curl -s http://localhost:8080/health && echo
# {"ok":true,"mocks":true}
```

**Widget**
```bash
cd widget
npm install
npm run dev
# open the printed URL (usually http://localhost:5173)
# type "insurance" to test /chat
```

---

## CORS & Common fixes
- Multiple Vite ports (5173/5174) → you may have started it twice; close one (`Ctrl+C`).  
- Allow multiple widget ports (in `api/.env`), then **restart API**:
  ```ini
  CORS_ORIGIN=http://localhost:5173,http://localhost:5174
  ```
- `/health` works but `/chat` doesn’t → ensure:
  ```
  widget/.env -> VITE_PUBLIC_API_BASE=http://localhost:8080
  ```
- “Slot unavailable” on `/handoff` → booking is in-memory; don’t double-book the same slot.

---

# Setup notes (options + schema)

## Editing option sets
Widget option sets … via `window.SVT_CHAT_OPTIONS`:
```json
{
  "modalities": ["In-person","Video/Telehealth","Either"],
  "providerGenders": ["No preference","Female","Male","Non-binary"],
  "insurance": ["No insurance / self-pay","Aetna","BCBS","United","Other"],
  "availability": ["Mornings","Afternoons","Evenings","Weekends"]
}

If a key is missing, the widget falls back to defaults.

## Preference schema validation
`src/prefsSchema.js` exports `validatePrefs(payload)` which is used by the Review step before submit. Edit that file to change the rules or fields. The Review UI assembles payload in `PreferenceFlow.jsx::assemblePayload()` and validates it with `validatePrefs`.

## Mock submit
When `window.SVT_CHAT_API_BASE` or `VITE_PUBLIC_API_BASE` is present, the widget POSTs to `${API}/prefs`. If not present, it logs the payload to the browser console. Use DevTools > Application > Local Storage to inspect or reset the saved step/answers.

### Editing Preference Options and Schema
Option sets (e.g. modalities, insurance, gender) can be edited in `widget/src/prefsSchema.js`.
The preference wizard (PreferenceFlow.jsx) automatically uses these values at runtime.
Run `npm run dev` to preview changes locally.


## SVT Chat – Settings & Runtime Flags

**Location:** `WordPress Admin → Settings → SVT Chat`

### Fields
- **API URL (https)**  
  HTTPS endpoint the widget POSTs to (e.g., Cloudflare Tunnel URL). Must be `https://`.
- **Require consent**  
  If ON, the widget should gate chat behind consent.
- **Consent text**  
  Text shown to users when consent is required (max 500 chars recommended).
- **Privacy URL**  
  Optional link to privacy/terms. Must be `https://`.

### How it works
Saving settings injects runtime flags into the page **before** the bundle via `wp_add_inline_script('svt-chat', ..., 'before')`. The widget reads both legacy globals and a namespaced object:

```js
// Legacy globals (still present for compatibility)
window.SVT_CHAT_API_BASE;
window.SVT_CHAT_REQUIRE_CONSENT; // boolean
window.SVT_CHAT_CONSENT_TEXT;    // string
window.SVT_CHAT_PRIVACY_URL;     // string

// Preferred namespaced config
window.SVT_CHAT = {
  API_BASE?: string,
  REQUIRE_CONSENT: boolean,
  CONSENT_TEXT?: string,
  PRIVACY_URL?: string,
  MISSING_API?: boolean
};
