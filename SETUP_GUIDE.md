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

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| The analysis never finishes | The key is invalid or the request keeps failing. Open the browser console, check the error and confirm the key works in AI Studio |
| `Failed to fetch` | The browser blocked the request. Check the console and confirm the API endpoint is reachable |
| The key is missing after a refresh | Expected. The key lives in `sessionStorage` and is cleared with the tab |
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
    ROOT --> STYLES["styles"]
    ROOT --> DOCS["docs"]
    DOCS --> ARCH["ARCHITECTURE.md"]
    ROOT --> BUILD["scripts/build.js - assembles dist/"]
    ROOT --> CHECK["scripts/validate-repo.js - enforces the repository rules"]
```
