# EduVibe - AI-Powered Multimodal Learning Platform

<p align="center">
  <img src="assets/og-image.svg" alt="EduVibe - AI-Powered Multimodal Learning Platform" width="640">
</p>

<p align="center">
  <a href="https://developer.mozilla.org/en-US/docs/Web/HTML"><img alt="HTML5" src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white"></a>
  <a href="https://developer.mozilla.org/en-US/docs/Web/CSS"><img alt="CSS3" src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white"></a>
  <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript"><img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black"></a>
  <a href="https://nodejs.org"><img alt="Node.js" src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white"></a>
  <a href="https://ai.google.dev/gemini-api"><img alt="Gemini API" src="https://img.shields.io/badge/Gemini%20API-8E75B2?style=flat-square&logo=google&logoColor=white"></a>
  <a href="https://workers.cloudflare.com"><img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare%20Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white"></a>
  <a href="https://github.com/features/actions"><img alt="GitHub Actions" src="https://img.shields.io/badge/GitHub%20Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white"></a>
  <a href="https://pages.github.com"><img alt="GitHub Pages" src="https://img.shields.io/badge/GitHub%20Pages-111827?style=flat-square&logo=github&logoColor=white"></a>
  <a href="https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps"><img alt="PWA" src="https://img.shields.io/badge/PWA-5A0FC8?style=flat-square"></a>
  <a href="https://playwright.dev"><img alt="Playwright" src="https://img.shields.io/badge/Playwright-2EAD33?style=flat-square&logo=playwright&logoColor=white"></a>
  <a href="LICENSE"><img alt="MIT License" src="https://img.shields.io/badge/License-MIT-blue?style=flat-square"></a>
</p>

<p align="center">
  <a href="https://github.com/OumaCavin/eduvibe-ai-learning-platform/actions/workflows/pages.yml"><img alt="Pages deploy" src="https://github.com/OumaCavin/eduvibe-ai-learning-platform/actions/workflows/pages.yml/badge.svg"></a>
  <a href="https://github.com/OumaCavin/eduvibe-ai-learning-platform/actions/workflows/ci.yml"><img alt="Repository rules" src="https://github.com/OumaCavin/eduvibe-ai-learning-platform/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/OumaCavin/eduvibe-ai-learning-platform/actions/workflows/service-deploy.yml"><img alt="Service deploy" src="https://github.com/OumaCavin/eduvibe-ai-learning-platform/actions/workflows/service-deploy.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-blue.svg"></a>
</p>

## Live deployments

| Deployment | Address | Published by | State |
| --- | --- | --- | --- |
| GitHub Pages, canonical | <https://oumacavin.github.io/eduvibe-ai-learning-platform/> | [pages.yml](.github/workflows/pages.yml) | Current. Every push to `main` is published here. |
| GitHub Pages, interactive demo | <https://oumacavin.github.io/eduvibe-ai-learning-platform/demo.html> | [pages.yml](.github/workflows/pages.yml) | Current. The sample lesson needs no key and no network. |
| Cloudflare Workers, service tier | <https://eduvibe-service.cavin-otieno012.workers.dev/> | [service-deploy.yml](.github/workflows/service-deploy.yml) | Current. Accounts, lesson library, progress sync and classrooms. |
| Cloudflare Workers, static mirror | <https://eduvibe-ai-learning-platform.cavin-otieno012.workers.dev/> | [mirror-deploy.yml](.github/workflows/mirror-deploy.yml) | Current. The same build as Pages, served from the Cloudflare edge. |

**Architecture:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
**Production readiness:** [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md)
**Screenshots:** [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md)

The static site is the canonical deployment. It is a static build with no
server component, so GitHub Pages serves it directly. The service tier is
separate and optional: it adds accounts, the lesson library, cross device
progress, classrooms and a Gemini proxy that keeps the key off the client.

EduVibe turns any educational material into a personalised, interactive lesson. Upload a
PDF, an image, a video or an audio file and the platform analyses it with the Gemini API,
works out how that material should best be presented, and builds a learning path, a concept map, a quiz with
explanations and an exportable study sheet.

The whole client is static: HTML, CSS and vanilla JavaScript. There is no build step
required to run it. An optional service in `service/` adds accounts, a lesson library,
progress that follows a learner between devices, a classroom view and a key isolated
analysis proxy. Everything works without it.

## What it does

| Capability | Detail |
| --- | --- |
| Multimodal upload | PDF, DOCX, TXT, MD, PNG, JPG, MP4 and MP3, up to 40 MB each, 40 MB of media per analysis and five files per session |
| Structured analysis | A JSON schema constrains the model response into topics, objectives, a path and assessment questions |
| Presentation emphasis | The model judges how visual, auditory and hands-on the material should be, and the scores are rendered as animated bars |
| Interactive lesson | Summary, key topics, learning path, quiz with explanations, real world applications and prerequisites |
| Export | The full analysis downloads as a markdown study sheet, and the print view keeps only the lesson |
| Honest fallbacks | The upload area says when a demo lesson will be used and offers the one action that changes it |
| Reading position | A finished lesson takes the focus, so a keyboard user and a screen reader land on it |
| Offline capable | A service worker caches the shell and the typeface, and a web app manifest makes the site installable |
| Demo mode | The bundled sample lesson works with no API key and no network |
| Accounts | Email and passphrase, stretched with PBKDF2, an opaque bearer token and no cookies |
| Lesson library | Saved lessons live on the account, are searchable and can be reopened or exported |
| Progress across devices | The client pushes its record and stores the merged answer the service returns |
| Classroom view | A teacher creates a classroom, shares a six character code and watches the roster |
| Key isolated proxy | The same request body can be sent through the service, which owns the Gemini key |
| Accessible | Built against WCAG 2.2 AA: keyboard operation, visible focus, live regions, labelled controls, reduced motion |
| Self-hosted font | The typeface is served from the repository and preloaded, so the first paint does not wait on a third party |
| Deployable | Published to GitHub Pages by a GitHub Actions workflow |

### What the emphasis is, and what it is not

The visual, auditory and kinesthetic scores describe the **material**, not the reader.
The model reads the uploaded content and judges how it should be presented - a diagram
heavy topic, a discussion heavy topic, a worked example heavy topic - and the lesson
structure follows that emphasis.

This is deliberately not presented as a learning style diagnosis. The matching
hypothesis, that teaching to a detected learning style improves outcomes, has no
adequate evidence base: the review commissioned for the American Psychological
Association concluded that there was no adequate evidence to justify learning style
assessments in general educational practice, and a later analysis of the research
found that the more methodologically sound studies tend to refute it. What the
evidence does support is giving a learner more than one representation of the same
content, which is what the generated path, quiz and concept map do.

Sources: [Cuevas, 2015](https://journals.sagepub.com/doi/10.1177/1477878515606621),
[Educational Psychology Review, 2025](https://link.springer.com/content/pdf/10.1007/s10648-025-10002-w),
[the APA panel conclusion summarised by Aeon](https://aeon.co/essays/the-evidence-is-clear-learning-styles-theory-doesnt-work)
and the multi representation study in
[Frontiers in Artificial Intelligence, 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13008931/).

## Screenshots

![Landing page](docs/screenshots/01-landing-hero.png)

![The upload area says plainly that a demo lesson will be used](docs/screenshots/03-upload-section.png)

![A generated lesson with a learning path and a quiz](docs/screenshots/07-results-summary.png)

![A wrong answer marked with the explanation shown](docs/screenshots/09-results-quiz-wrong.png)

![Printing keeps only the lesson, so the print dialog gives a study sheet](docs/screenshots/21-print-study-sheet.png)

![The mobile navigation panel](docs/screenshots/19-mobile-navigation.png)

The full set of twenty-five captures, including the dark theme, the small screen
layouts, the library, the classrooms, the account and settings dialogs, the
custom error page, the offline shell and the print view, is published in
[docs/SCREENSHOTS.md](docs/SCREENSHOTS.md). Every capture was taken against the
live site with a real browser by
[`service/test/deployment-check.js`](service/test/deployment-check.js), which
checks the published address while it captures.

## Quick start

```bash
git clone https://github.com/OumaCavin/eduvibe-ai-learning-platform.git
cd eduvibe-ai-learning-platform

# build the artifact and serve it
npm start

# or serve the sources with live reload
npm run dev
```

Open <http://localhost:8080>. The app works immediately in demo mode.

To analyse your own material, open **Settings**, paste a Gemini API key from
[Google AI Studio](https://aistudio.google.com/apikey), choose a model and save.

## How it works

```mermaid
flowchart TD
    A["Material selected"] --> B{"Validation passed"}
    B -- "no" --> C["Reject the file with a reason"]
    B -- "yes" --> D["Read the file into an inline media part"]
    D --> E{"An API key is present"}
    E -- "no" --> F["Use the bundled demo analysis"]
    E -- "yes" --> G["Send the structured request to the Gemini API"]
    G --> H{"The response succeeded"}
    H -- "no" --> I{"The chosen model is still served"}
    I -- "yes" --> J["Retry with exponential backoff up to three attempts"]
    J --> H
    I -- "no" --> K["Continue with the next published model"]
    K --> G
    H -- "yes" --> L["Normalise and validate the JSON analysis"]
    F --> M["Render the lesson"]
    L --> M
    M --> N["Render the suggested emphasis"]
    N --> O["Export the study notes"]
    O --> P["Store the progress on the device"]
```

The client calls the Gemini REST endpoint directly:

```http
POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent
x-goog-api-key: <your key>
Content-Type: application/json
```

The key travels in a header rather than a query string, so it never reaches the URL, the
browser history or an access log.

## The optional service

The browser builds the Gemini request body once and can carry it in one of two ways: it
sends it directly with a key the visitor supplies, or it hands it to the service, which
owns the key. A visitor supplied key always wins, the proxy is the fallback, and the
bundled demo content is the last resort. Switching a deployment from the first to the
second is a configuration change, not a rewrite.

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

Point a browser at a service in three ways, in order of precedence:

1. the settings dialog, which keeps the address in that browser only;
2. `config.json` next to `index.html`, which is the deployment default;
3. nothing, which leaves the application running on the browser alone.

```bash
cd service
npm test                       # 16 service checks
node src/node-server.js        # development service on http://127.0.0.1:8787
node test/e2e.js               # 23 browser checks, needs Playwright

# from the repository root, against a published address
node service/test/deployment-check.js https://oumacavin.github.io/eduvibe-ai-learning-platform/
```

The full operational detail is in [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md).

## Project structure

```mermaid
flowchart TD
    ROOT["eduvibe-ai-learning-platform"]
    ROOT --> HTML["index.html - landing page, upload workflow, library, classrooms and results"]
    ROOT --> DEMOPAGE["demo.html - interactive sample lesson"]
    ROOT --> NOTFOUND["404.html - custom error page"]
    ROOT --> STYLES["styles"]
    STYLES --> MAINCSS["main.css - base tokens, layout and sections"]
    STYLES --> COMPCSS["components.css - upload, results, quiz, dialogs"]
    STYLES --> SERVCSS["service.css - library, classrooms, account dialog"]
    STYLES --> FONTCSS["fonts.css - the self hosted typeface"]
    ROOT --> SCRIPTS["scripts"]
    SCRIPTS --> MAINJS["main.js - application controller"]
    SCRIPTS --> GEMJS["gemini-integration.js - Gemini client"]
    SCRIPTS --> APICJS["api-client.js - service client"]
    SCRIPTS --> ACCTJS["account.js - account dialog"]
    SCRIPTS --> LIBJS["library.js - lesson library"]
    SCRIPTS --> CLASSJS["classroom.js - classroom view"]
    SCRIPTS --> DEMOJS["demo-data.js - sample analysis content"]
    SCRIPTS --> BUILDJS["build.js - assembles the static artifact"]
    SCRIPTS --> VALIDJS["validate-repo.js - enforces the repository rules"]
    ROOT --> SERVICE["service"]
    SERVICE --> WORKER["src/worker.js - Cloudflare Worker"]
    SERVICE --> APPJS["src/app.js - router, CORS and handlers"]
    SERVICE --> AUTHJS["src/auth.js - accounts and tokens"]
    SERVICE --> MODELSJS["src/models.js - progress, library, classrooms"]
    SERVICE --> STORAGEJS["src/storage.js - memory, file and KV adapters"]
    SERVICE --> NODESERVER["src/node-server.js - the development adapter"]
    SERVICE --> TESTS["test - unit checks, browser checks and the deployment check"]
    ROOT --> WORKFLOWS[".github/workflows"]
    WORKFLOWS --> CIYML["ci.yml - repository rules and diagram rendering"]
    WORKFLOWS --> PAGESYML["pages.yml - the static deployment"]
    WORKFLOWS --> SERVICEYML["service-deploy.yml - the Cloudflare Workers deployment"]
    WORKFLOWS --> VERIFYYML["verify-deployment.yml - the published deployment check"]
    ROOT --> DOCS["docs"]
    DOCS --> ARCH["ARCHITECTURE.md - diagram index"]
    DOCS --> PROD["PRODUCTION_READINESS.md - how to run it"]
    DOCS --> SHOTS["SCREENSHOTS.md - the captured gallery"]
    ROOT --> ASSETS["assets - icons and social image"]
    ROOT --> CONFIG["package.json, config.json, manifest.webmanifest, sw.js, robots.txt, sitemap.xml, LICENSE"]
```

## Repository rules

The project is checked automatically on every push:

- every commit is authored by **OumaCavin <cavin.otieno012@gmail.com>** and uses the
  `<type>(<scope>): <description>` subject format;
- no vendor or agent identity strings appear in any tracked file;
- no Chinese language characters appear in any tracked file;
- every `.mmd` file holds raw Mermaid syntax with no Markdown wrapper, fences or headers;
- every internal link and anchor in the HTML resolves to a real target;
- every diagram is rendered during the build, so a diagram that cannot be drawn fails the run.

```bash
npm run validate
```

## Deployment

Three workflows cover the delivery, and each one owns a single job.

| Workflow | Trigger | Job |
| --- | --- | --- |
| [ci.yml](.github/workflows/ci.yml) | Every push and pull request | Enforces the repository rules, runs the service checks and renders every Mermaid diagram |
| [pages.yml](.github/workflows/pages.yml) | Every push to `main` | Validates the rules, assembles `dist/` and publishes the artifact to GitHub Pages |
| [service-deploy.yml](.github/workflows/service-deploy.yml) | Every push to `main` that touches `service/` | Publishes the service tier to Cloudflare Workers and checks that it answers |
| [mirror-deploy.yml](.github/workflows/mirror-deploy.yml) | Every push to `main` that touches the static build | Publishes the static build to the Cloudflare edge and checks that it answers |
| [verify-deployment.yml](.github/workflows/verify-deployment.yml) | After the Pages workflow succeeds | Opens the published address in a real browser, checks it, and captures the screenshot gallery |

The service and mirror workflows need two repository secrets and one
repository variable:

| Name | Kind | Purpose |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | secret | A token with the Workers and KV edit permissions. It does not expire and is not rotated, so it is the credential the pipeline prefers. |
| `CLOUDFLARE_REFRESH_TOKEN` | secret | The refresh token of a local Cloudflare session, used when no API token is set. Cloudflare rotates it on every use, so it serves one deployment and then needs a new session. |
| `CLOUDFLARE_ACCOUNT_ID` | secret | The account that owns the worker |
| `SERVICE_URL` | variable | The published service address, used for the environment link |
| `UPDATE_SCREENSHOTS` | variable | Set to `true` to let the verification workflow commit a refreshed gallery |

Without the Cloudflare secrets the workflows report that they could not publish
and stop, so the checks stay green on a fork or on a repository that has not
been set up yet. The static site is unaffected.

Both Cloudflare workflows share one concurrency group, so a deployment never
runs beside another and the session is never used twice at the same time.

See [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md) for the worker
setup, the key value namespace and the production checklist.

## Models

The previously configured `gemini-3-pro-preview` model has been retired by Google. The
settings dialog now offers the current model identifiers:

| Model | Notes |
| --- | --- |
| `gemini-3.1-pro-preview` | Default. The current Pro tier preview model |
| `gemini-4-carbon` | Strongest reasoning model for complex software engineering and multimodal knowledge work |
| `gemini-4-neon` | Frontier level intelligence with fast end to end task completion |
| `gemini-3.8-flash` | Fast, stable and multimodal |
| `gemini-3.6-flash` | Stable general purpose model |
| `gemini-3.5-flash-lite` | Lowest cost |

If the model you pick is no longer served, the Gemini API answers with HTTP 404 and the
client continues with the next published model instead of failing the request. The
results panel always names the model that actually answered.

## Security note

Google advises against shipping API keys in browser code. This project is a static,
client-side application, so the key is held in `sessionStorage` for the lifetime of the
tab and is never written to the repository or to a URL. Before using a key on a public
deployment, restrict it in AI Studio to the Gemini API and to the deployment origin.

If you run the optional service, the key stays on the server instead and the browser
never holds it at all.

## Author

Cavin Otieno ([OumaCavin](https://github.com/OumaCavin)) - built for the Google DeepMind
Gemini hackathon.

## License

[MIT](LICENSE) - Copyright (c) 2026 Cavin Otieno.
