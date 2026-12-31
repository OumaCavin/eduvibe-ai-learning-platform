# EduVibe production readiness

**Author**: Cavin Otieno (OumaCavin)
**Status**: the four roadmap features are built and the transport seam is in place
**Scope**: what a deployment must do to run the full product, and what is still deliberately unfinished

This document is the operational counterpart to [docs/ARCHITECTURE.md](ARCHITECTURE.md).
The architecture document explains how the pieces fit together; this one explains how to
run them, what has been verified, and where the honest limits are.

## Readiness at a glance

| Capability | State | How it is reached | Evidence |
| --- | --- | --- | --- |
| Multimodal analysis | Shipped | The browser sends the request directly with a visitor supplied key | 23 browser checks, 16 service checks |
| Key isolation | Seam ready | The same request body goes through the service, which owns the key | 16 service checks |
| Accounts | Shipped | Email and passphrase, PBKDF2 stretched, opaque bearer token | 16 service checks |
| Progress across devices | Shipped | The client pushes its record and stores the merged answer | 23 browser checks |
| Lesson library | Shipped | Saved lessons live on the account and follow the learner | 23 browser checks |
| Classroom view | Shipped | A six character code, a roster and a refresh control | 23 browser checks |
| Offline use | Shipped | The service worker caches the shell and falls back to it | The deployment check serves the cached shell with the network down |
| Published deployment | Shipped | The address is opened in a real browser and checked after every publication | 20 deployment checks |

## The transport seam

The client builds the Gemini request body exactly once. Two transports can carry it, and
both parse the answer with the same code, so switching between them cannot change the
result.

```mermaid
flowchart TD
    START["Analyse button pressed"] --> KEY{"The visitor supplied a Gemini key"}
    KEY -- "yes" --> DIRECT["Direct transport - send the built body with x-goog-api-key"]
    KEY -- "no" --> PROXY{"A service is configured and offers the proxy"}
    PROXY -- "no" --> DEMO["Bundled demo lesson"]
    PROXY -- "yes" --> SEND["Send the same body to the service"]
    SEND --> FALLBACK{"The model answered"}
    FALLBACK -- "no, the model is retired" --> NEXT["The service tries the next published model"]
    NEXT --> SEND
    FALLBACK -- "yes" --> PARSE["Parse the answer in the browser"]
    DIRECT --> PARSE
    DEMO --> PARSE
    PARSE --> RESULT["Render the lesson"]
```

The rule, in one line: **a key the visitor supplies always wins, the service proxy is the
fallback, and the bundled demo content is the last resort.** A deployment therefore works
out of the box, and the proxy becomes active the moment a service is configured. Nothing
in the browser has to change to move from the direct transport to the proxy.

### Why the Interactions API is not used

Google's newer Interactions endpoint would be the obvious choice, but it requires an
`Api-Revision` request header. That header turns the browser preflight into a failed
request: the endpoint answers HTTP 403 with no `access-control-allow-origin` header, so a
page served from another origin can never call it. The `generateContent` endpoint accepts
a simple `content-type` and `x-goog-api-key` preflight and works from a browser. The
service can move to Interactions later, behind the same seam, without touching the client.

## The service

`service/` holds one application written against the web `Request` and `Response`
objects. The same code runs on a Node server for development and on a Cloudflare Worker
for production.

```mermaid
flowchart TB
    subgraph BROWSER["Browser"]
        UI["index.html - upload, lesson, library, classrooms"]
        MAIN["scripts/main.js - application controller"]
        CLIENT["scripts/gemini-integration.js - GeminiClient"]
        API["scripts/api-client.js - EduVibeService"]
        STORE[("localStorage - token, progress, service address")]
    end

    subgraph SEAM["One request body, two transports"]
        BODY["buildRequestBody - inline media and schema"]
        PARSE["buildAnalysis - normalise the JSON answer"]
    end

    subgraph DIRECT["Direct transport"]
        KEY["x-goog-api-key - visitor supplied key"]
    end

    subgraph PROXY["Service transport"]
        WORKER["service/src/worker.js - Cloudflare Worker"]
        APP["service/src/app.js - router and CORS"]
        AUTH["service/src/auth.js - PBKDF2 and bearer tokens"]
        MODELS["service/src/models.js - progress, library, classrooms"]
        STOREAD["service/src/storage.js - storage interface"]
    end

    subgraph BACKEND["Backends"]
        KV[("Cloudflare KV")]
        FILE[("JSON file")]
        MEM[("Memory")]
    end

    subgraph EXTERNAL["Third party"]
        GEMINI["Gemini API - generateContent"]
    end

    UI --> MAIN
    MAIN --> CLIENT
    MAIN --> API
    MAIN --> STORE
    CLIENT --> BODY
    BODY --> PARSE
    PARSE --> MAIN

    BODY -->|"direct, with the visitor key"| KEY
    KEY --> GEMINI

    BODY -->|"proxy, without any key"| API
    API --> WORKER
    WORKER --> APP
    APP --> AUTH
    APP --> MODELS
    APP --> STOREAD
    STOREAD --> KV
    STOREAD --> FILE
    STOREAD --> MEM
    APP -->|"server key only"| GEMINI
    APP --> STORE
```

### Endpoints

| Method | Path | Purpose | Authenticated |
| --- | --- | --- | --- |
| GET | `/api/health` | Liveness probe | No |
| GET | `/api/config` | Which features are on, and whether the proxy has a key | No |
| POST | `/api/auth/register` | Create an account | No |
| POST | `/api/auth/login` | Sign in and receive a token | No |
| POST | `/api/auth/signout` | Drop a session | Yes |
| GET | `/api/auth/me` | The current account | Yes |
| GET | `/api/progress` | Read the stored progress | Yes |
| PUT | `/api/progress` | Merge and store the progress | Yes |
| GET | `/api/library` | List the saved lessons | Yes |
| POST | `/api/library` | Save a lesson | Yes |
| DELETE | `/api/library/:id` | Remove a saved lesson | Yes |
| POST | `/api/classrooms` | Create a classroom | Yes |
| GET | `/api/classrooms/:code` | Read a classroom | Yes |
| POST | `/api/classrooms/:code/join` | Join a classroom | Yes |
| GET | `/api/classrooms/:code/roster` | The roster with each learner's progress | Owner only |
| POST | `/api/analyze` | Proxy an analysis through the service key | Yes |

### Security decisions

- **Passwords are stretched, never stored.** A passphrase is run through PBKDF2 with
  SHA-256 and 210,000 iterations against a per account random salt. The stored value is
  compared in constant time, so the comparison itself leaks nothing.
- **Sessions are opaque bearer tokens.** A random 32 byte token is handed out and kept
  server side. Cookies are not used, which avoids credentialed cross origin handling
  between the Pages origin and the service.
- **The origin is checked, not ignored.** The service answers with an allowlist of
  origins and refuses anything else with HTTP 403. A wildcard is available for local
  development only.
- **The proxy never receives the caller's key.** The service builds its own Gemini
  request from the body it was given and attaches only its own key. A caller supplied
  key in the request body is ignored.
- **The client stores the service token in `localStorage`.** It is a bearer token for
  one browser profile, so it is exposed to any script that runs on that origin. That is
  the same trust boundary as the application itself.

### Storage

One interface, three adapters, chosen by configuration:

| Adapter | Used for | Notes |
| --- | --- | --- |
| Memory | The test suite | Fast, discarded between runs |
| JSON file | Local development | One file under `service/data/` |
| Cloudflare KV | Production | Durable, no vendor lock in the application code |

The merge rule for progress lives on the server: the best score is the maximum, the
session count is the maximum, and each answer is kept with the later timestamp. The client
pushes its record and stores the merged answer it gets back, so the rule is never
implemented twice.

## Configuration

There are three ways to tell a browser where the service is, in order of precedence.

1. **The visitor sets it.** The settings dialog has an *EduVibe service URL* field. The
   value is kept in that browser only, under `eduvibe_service_url`.
2. **The deployment sets it.** `config.json` sits next to `index.html` and carries a
   `serviceUrl`. The file is read at start up and is never cached by the service
   worker, so a redeployment takes effect immediately.
   ```json
   {
     "serviceUrl": "https://eduvibe-service.example.workers.dev",
     "serviceNote": "Leave serviceUrl empty to run without a service."
   }
   ```
3. **Nothing.** The application runs on the browser alone, with a visitor key or with
   the bundled demo content.

### Running the service locally

```bash
cd service
npm install

# development server on http://127.0.0.1:8787
GEMINI_API_KEY=your-key ALLOWED_ORIGINS=* node src/node-server.js
```

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | The port for the Node adapter | `8787` |
| `GEMINI_API_KEY` | The service key, which enables the proxy | none |
| `ALLOWED_ORIGINS` | Comma separated origin allowlist | `*` |
| `EDUVIBE_DATA` | The JSON file for the file storage adapter | `service/data/eduvibe.json` |

### Deploying the service to Cloudflare Workers

The service is published by the workflow, so a push to `main` that touches `service/`
is enough. The workflow needs three repository settings:

| Name | Kind | Purpose |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | secret | A token with the Workers and KV edit permissions |
| `CLOUDFLARE_ACCOUNT_ID` | secret | The account that owns the worker |
| `SERVICE_URL` | variable | The published service address, used for the environment link |

Without the two secrets the workflow reports that it could not publish and stops,
so the checks stay green on a fork or on a repository that has not been set up yet.

To publish by hand instead:

```bash
cd service
npx wrangler kv namespace create EDUVIBE
npx wrangler secret put GEMINI_API_KEY
npx wrangler deploy
```

`service/wrangler.toml` points the worker at the shared application. The KV binding
is left commented out in the committed file, because a placeholder namespace
identifier would fail the deployment; the worker runs on in-memory storage until
the real namespace is created and the block is uncommented. The browser never
learns the service key.

## Verification

| Suite | Command | Covers |
| --- | --- | --- |
| Repository rules | `npm run validate` | Naming, language, diagram purity, internal links, commit format |
| Service unit tests | `cd service && npm test` | Accounts, credential rejection, progress merge, library isolation, roster ownership, proxy behaviour, CORS |
| Browser end to end | `node service/test/e2e.js` | The account, the library, the classrooms and the progress sync in a real browser |
| Deployment check | `node service/test/deployment-check.js <url>` | The published address, the lesson workflow, the print view, the offline shell, and the screenshot gallery |

The browser suite needs Playwright with a Chromium build, which is not a project
dependency:

```bash
npm install -g playwright
npx playwright install chromium
node service/test/e2e.js
```

The current run is **16 service checks, 23 browser checks and 20 deployment checks,
all passing**, plus the repository rules over every tracked file. The deployment
check runs in the pipeline after every publication, against the address the
visitor actually reaches.

## Deliberate limits

These are choices, not oversights, and each one has a reason.

1. **The proxy is a seam, not a funded service.** The endpoint exists and works, but
   running it costs money, so the default deployment keeps the visitor supplied key. The
   seam means moving to an owned proxy is a configuration change, not a rewrite.
2. **The Gemini Interactions API is not used from the browser.** Its required
   `Api-Revision` header fails the CORS preflight, which was confirmed against the live
   endpoint with a 403 and no allow header. The service may use it later.
3. **Document parsing is delegated to the model.** PDFs, DOCX, video and audio are sent
   as inline media rather than parsed locally. That keeps the application dependency
   free, and it means large files have to be split into batches.
4. **There is no email verification, password reset or rate limiting.** The service is
   written for a small trusted deployment. Add them before opening it to the public
   internet.
5. **Classroom codes are six characters and are not secret.** Anyone with the code can
   join. That is the intended behaviour for a classroom, but it means the roster is not
   a private channel.
6. **The service worker is network first.** A new deployment is picked up immediately,
   and the cache is only the offline fallback. The runtime configuration is never served
   from the cache.

## Production checklist

- [ ] Deploy the service and note its address.
- [ ] Set `serviceUrl` in `config.json`, or let the visitor set it in the settings dialog.
- [ ] Restrict the service key to the Gemini API, and keep it in the service environment.
- [ ] Set `ALLOWED_ORIGINS` to the real site origins rather than `*`.
- [ ] Add rate limiting and email verification before a public launch.
- [ ] Bind the KV namespace and confirm the storage adapter is the KV one.
- [ ] Run `npm run validate`, `cd service && npm test` and `node service/test/e2e.js`.
