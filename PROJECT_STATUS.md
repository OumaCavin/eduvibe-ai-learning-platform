# EduVibe project status

**Project**: EduVibe - AI-Powered Multimodal Learning Platform
**Repository**: <https://github.com/OumaCavin/eduvibe-ai-learning-platform>
**Live site**: <https://oumacavin.github.io/eduvibe-ai-learning-platform/>
**Mirror**: <https://eduvibe-ai-learning-platform.cavin-otieno012.workers.dev/>
**Service**: <https://eduvibe-service.cavin-otieno012.workers.dev/>
**Screenshots**: [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md)
**Production readiness**: [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md)
**Author**: Cavin Otieno (OumaCavin)
**License**: MIT
**Status**: public release with the service layer built and verified

## What is shipped

### Platform

- [x] **Static single page application** - HTML, CSS and vanilla JavaScript, no framework and no server
- [x] **Responsive interface** - a mobile navigation panel replaces the previous hidden menu, and every section reflows for small screens
- [x] **Drag and drop and keyboard upload** - the drop zone responds to Enter and Space as well as pointer input
- [x] **Per file validation** - unsupported formats, oversized files and the five file limit are reported with a reason
- [x] **File preview list** - selected files are listed with size and type and can be removed individually
- [x] **Cancellable analysis** - the progress panel exposes a cancel control that aborts the in flight request
- [x] **Progress reporting** - a named step list, a determinate progress bar and live region announcements
- [x] **Results view** - summary, key topics, learning path, quiz with explanations, applications and prerequisites
- [x] **Export** - the analysis downloads as a markdown study sheet
- [x] **Local progress** - sessions and best quiz scores persist on the device

### Intelligence

- [x] **Gemini REST integration** - the request is sent to the `generateContent` endpoint
- [x] **Header authentication** - the key travels in `x-goog-api-key`, never in a URL
- [x] **Schema constrained output** - `responseMimeType` and `responseSchema` guarantee a parseable JSON analysis
- [x] **Current model identifiers** - the retired `gemini-3-pro-preview` was replaced with the live model list
- [x] **Retry with backoff** - rate limits and server errors are retried up to three times
- [x] **Request size guard** - the 40 MB inline limit is checked before the request is sent
- [x] **Demo fallback** - the bundled sample analysis is used when no key is configured or a request fails
- [x] **One request body, two transports** - the client builds the Gemini body once and either sends it directly or through the service
- [x] **Key isolated proxy** - the service attaches only its own key and never receives a caller key

### Service

- [x] **Accounts** - email and passphrase, PBKDF2 with SHA-256 at 210,000 iterations, a per account salt and a constant time comparison
- [x] **Opaque bearer tokens** - a random session token with no cookies, so there is no credentialed cross origin handling
- [x] **Origin allowlist** - the service refuses an unknown origin with HTTP 403
- [x] **Cross device progress** - the client pushes its record and stores the merged answer, so the merge rule lives in one place
- [x] **Lesson library** - saved lessons live on the account, are searchable and can be reopened, exported or removed
- [x] **Classroom view** - a teacher creates a classroom, shares a six character code, and the roster shows each learner's progress
- [x] **Pluggable storage** - one interface with memory, file and Cloudflare KV adapters
- [x] **Two runtimes** - the same application code runs on a Node server and on a Cloudflare Worker

### Experience

- [x] **WCAG 2.2 AA orientation** - skip link, visible focus, labelled controls, live regions, keyboard dialog handling and reduced motion support
- [x] **Dark mode** - the palette follows the operating system preference
- [x] **Inline icon set** - SVG symbols replace the icon font CDN, removing a render blocking request
- [x] **Installable** - a web app manifest and a service worker make the site installable and usable offline
- [x] **Runtime configuration** - a deployment points the browser at a service with `config.json`, and a visitor can override it in the settings dialog
- [x] **Reading position** - a finished lesson takes the focus, so a keyboard user and a screen reader land on it instead of on the top of the page
- [x] **Honest fallbacks** - the upload area says when a demo lesson will be used and offers the one action that changes it
- [x] **Print study sheet** - printing keeps only the lesson, so the print dialog gives a clean sheet rather than the whole page
- [x] **Navigation to the lesson** - the navigation offers the generated lesson once it exists

### Delivery

- [x] **Public repository** - GitHub Pages is available on public repositories under the free plan
- [x] **Deployment workflow** - validation, build and publish run on every push to `main`
- [x] **Quality workflow** - the repository rules and the service checks run on every push and pull request
- [x] **Diagram suite** - thirty Mermaid diagrams in `docs/`, indexed by [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [x] **Screenshot gallery** - twenty-five captures from the live deployment in [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md)
- [x] **Service deployment pipeline** - a push that touches `service/` publishes the worker to Cloudflare Workers and checks that it answers
- [x] **Deployment verification** - the published address is opened in a real browser and checked on every deployment
- [x] **Diagram rendering in CI** - every Mermaid diagram is drawn during the build, so a diagram that cannot be rendered fails the run
- [x] **Mirror deployment** - the current build is served from Cloudflare Workers at <https://eduvibe-ai-learning-platform.cavin-otieno012.workers.dev/>
- [x] **Search and error pages** - `robots.txt`, `sitemap.xml` and a custom `404.html`

## Repository layout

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
    ROOT --> SCRIPTS["scripts"]
    SCRIPTS --> MAINJS["main.js - application controller"]
    SCRIPTS --> GEMJS["gemini-integration.js - Gemini client"]
    SCRIPTS --> APICJS["api-client.js - service client"]
    SCRIPTS --> ACCTJS["account.js - account dialog"]
    SCRIPTS --> LIBJS["library.js - lesson library"]
    SCRIPTS --> CLASSJS["classroom.js - classroom view"]
    SCRIPTS --> DEMOJS["demo-data.js - sample analysis content"]
    ROOT --> SERVICE["service"]
    SERVICE --> WORKER["src/worker.js - Cloudflare Worker"]
    SERVICE --> APPJS["src/app.js - router, CORS and handlers"]
    SERVICE --> AUTHJS["src/auth.js - accounts and tokens"]
    SERVICE --> MODELSJS["src/models.js - progress, library, classrooms"]
    SERVICE --> STORAGEJS["src/storage.js - memory, file and KV adapters"]
    ROOT --> DOCS["docs"]
    DOCS --> ARCH["ARCHITECTURE.md - diagram index"]
    DOCS --> PROD["PRODUCTION_READINESS.md - how to run it"]
    ROOT --> ASSETS["assets - icons and social image"]
    ROOT --> CONFIG["package.json, config.json, manifest.webmanifest, sw.js, robots.txt, sitemap.xml, LICENSE"]
```

## Honest limitations

These are known and deliberate, not oversights:

1. **The default deployment still uses a browser side key.** Google advises against it.
   The key is scoped to the tab, and the settings dialog explains the mitigation. The
   service exists and isolates the key properly, but running it costs money, so the
   shipped deployment keeps the visitor supplied key.
2. **The service is written for a small trusted deployment.** There is no email
   verification, no password reset and no rate limiting. Add them before opening it to
   the public internet.
3. **Document parsing is delegated to the model.** PDFs, DOCX, video and audio are sent
   as inline media rather than parsed locally, which keeps the app dependency free but
   means large files need splitting into batches.
4. **Classroom codes are not secret.** Anyone with the code can join, which is the
   intended behaviour for a classroom, but it means the roster is not a private channel.
5. **The Gemini Interactions API is not used from the browser.** Its required
   `Api-Revision` header fails the CORS preflight, which was confirmed against the live
   endpoint. The service may use it later.

## Next steps

- [ ] Rate limiting, email verification and password reset in the service
- [ ] An owned proxy with metered quotas, so the shipped deployment can drop the browser key
- [ ] Spaced repetition in the lesson library
- [ ] Move the Gemini call in the service to the Interactions API
- [ ] Classroom assignment: set work, collect the answers and show the class results
