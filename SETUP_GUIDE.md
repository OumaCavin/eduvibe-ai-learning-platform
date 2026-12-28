# EduVibe setup guide

## Run it locally

```bash
git clone https://github.com/OumaCavin/eduvibe-ai-learning-platform.git
cd eduvibe-ai-learning-platform

npm install          # optional, only needed for the local server helpers
npm run dev          # live reload server on http://localhost:8080
```

Any static server works. The application is plain files, so this is enough:

```bash
python3 -m http.server 8080
npx serve . -l 8080
```

Opening `index.html` directly from the file system also works, but the service worker
and the install prompt need `http` or `https`.

## Use the live Gemini API

1. Create a key in [Google AI Studio](https://aistudio.google.com/apikey).
2. In the application, open **Settings**.
3. Paste the key, pick a model and save.

The key is stored in `sessionStorage`, so it lives for the current tab only and
disappears when the tab closes. It is sent in the `x-goog-api-key` header.

### Restrict the key before using it publicly

Google advises against exposing API keys in client side code. If you deploy this
project publicly, restrict the key in AI Studio:

1. Open the **API Keys** page and add restrictions to the key.
2. Choose **Restrict to Gemini API only**.
3. Add an application restriction for the deployment origin.

### Models

| Model | Notes |
| --- | --- |
| `gemini-3.1-pro-preview` | Default. The current Pro tier preview model |
| `gemini-4-carbon` | Strongest reasoning model for complex software engineering and multimodal knowledge work |
| `gemini-4-neon` | Frontier level intelligence with fast end to end task completion |
| `gemini-3.8-flash` | Fast, stable and multimodal |
| `gemini-3.6-flash` | Stable general purpose model |
| `gemini-3.5-flash-lite` | Lowest cost |

The previously used `gemini-3-pro-preview` identifier has been retired by Google, so it
is no longer offered. If the selected model is no longer served, the client continues
with the next published model instead of failing the request.

### Limits

- One analysis carries at most 40 MB of inline media. Google documents an inline limit
  of 100 MB per request payload, and 50 MB for a single PDF; the project keeps a smaller
  budget because the browser holds the encoded bytes in memory before sending them.
- Rate limits are applied per project and per model tier, and are visible in AI Studio.

## Run the service

The service is optional. Without it the application works exactly as above, with a
visitor key or with the bundled demo content. With it, the browser gains accounts, a
lesson library, progress that follows the learner between devices, a classroom view and
a key isolated analysis proxy.

### Locally

```bash
cd service
npm install

# development service on http://127.0.0.1:8787
GEMINI_API_KEY=your-key ALLOWED_ORIGINS=* node src/node-server.js
```

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | The port for the Node adapter | `8787` |
| `GEMINI_API_KEY` | The service key, which enables the proxy | none |
| `ALLOWED_ORIGINS` | Comma separated origin allowlist | `*` |
| `EDUVIBE_DATA` | The JSON file for the file storage adapter | `service/data/eduvibe.json` |

The development server keeps its data in `service/data/eduvibe.json`. Delete that file
to start from an empty service.

### Point the browser at it

Three ways, in order of precedence:

1. **The settings dialog.** Open **Settings** and put the address in the *EduVibe
   service URL* field. The value is kept in that browser only.
2. **The deployment default.** Put the address in `config.json` next to
   `index.html`:

   ```json
   {
     "serviceUrl": "http://127.0.0.1:8787",
     "serviceNote": "Leave serviceUrl empty to run without a service."
   }
   ```

3. **Nothing.** The application runs on the browser alone.

### On Cloudflare Workers

```bash
cd service
npx wrangler kv namespace create EDUVIBE
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

Then set the returned worker address in `config.json` and push. The browser never
learns the service key.

### Tests

```bash
cd service
npm test            # 16 service checks, no dependencies

# 23 browser checks, needs Playwright with a Chromium build
npm install -g playwright
npx playwright install chromium
node test/e2e.js
```

The browser suite starts the site and the service on loopback and drives them with a
real browser: it registers two accounts, saves a lesson, reloads the page, creates a
classroom, joins it from a second browser context, checks the roster and confirms the
progress reached the service.

## Supported files

| Type | Extensions |
| --- | --- |
| Documents | `.pdf`, `.docx`, `.txt`, `.md` |
| Images | `.png`, `.jpg`, `.jpeg` |
| Video | `.mp4` |
| Audio | `.mp3` |

Maximum 40 MB per file, 40 MB of media per analysis and five files per session.

## Project commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Live reload server on port 8080 |
| `npm start` | Static server on port 8080 |
| `npm run build` | Assemble the published site into `dist/` |
| `npm run validate` | Check the naming, language, diagram and link rules |
| `cd service && npm test` | Run the service checks |

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| The analysis never finishes | The key is invalid or the request keeps failing. Open the browser console, check the error and confirm the key works in AI Studio |
| `Failed to fetch` | The browser blocked the request. Check the console and confirm the API endpoint is reachable |
| The key is missing after a refresh | Expected. The key lives in `sessionStorage` and is cleared with the tab |
| The library is empty | The library needs an account and a service. Sign in, and check the service address in **Settings** |
| The classrooms say they are unavailable | No service is configured for that browser. Set the address in **Settings** or in `config.json` |
| A request from the page is refused with HTTP 403 | The service origin allowlist does not include the page origin. Set `ALLOWED_ORIGINS` to the site address |
| The diagram is not rendering | Check that the `.mmd` file starts with a Mermaid keyword and has no code fence |
| The deployment workflow fails | The validation job runs first. Read its output, it names the file and the rule that failed |

## Repository layout

```mermaid
flowchart TD
    ROOT["eduvibe-ai-learning-platform"]
    ROOT --> HTML["index.html"]
    ROOT --> DEMOPAGE["demo.html"]
    ROOT --> SCRIPTS["scripts"]
    SCRIPTS --> MAINJS["main.js"]
    SCRIPTS --> GEMJS["gemini-integration.js"]
    SCRIPTS --> APICJS["api-client.js"]
    SCRIPTS --> ACCTJS["account.js"]
    SCRIPTS --> LIBJS["library.js"]
    SCRIPTS --> CLASSJS["classroom.js"]
    ROOT --> STYLES["styles"]
    ROOT --> SERVICE["service"]
    SERVICE --> APPJS["src/app.js"]
    SERVICE --> WORKER["src/worker.js"]
    ROOT --> DOCS["docs"]
    DOCS --> ARCH["ARCHITECTURE.md"]
    DOCS --> PROD["PRODUCTION_READINESS.md"]
    ROOT --> BUILD["scripts/build.js - assembles dist/"]
    ROOT --> CHECK["scripts/validate-repo.js - enforces the repository rules"]
```
