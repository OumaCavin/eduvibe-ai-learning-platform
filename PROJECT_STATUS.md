# EduVibe project status

**Project**: EduVibe - AI-Powered Multimodal Learning Platform
**Repository**: <https://github.com/OumaCavin/eduvibe-ai-learning-platform>
**Live site**: <https://oumacavin.github.io/eduvibe-ai-learning-platform/>
**Mirror**: <https://eduvibe-ai-learning-platform.cavin-otieno012.workers.dev/>
**Screenshots**: [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md)
**Author**: Cavin Otieno (OumaCavin)
**License**: MIT
**Status**: Public release, deployed through GitHub Pages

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
- [x] **Request size guard** - the 20 MB inline limit is checked before the request is sent
- [x] **Demo fallback** - the bundled sample analysis is used when no key is configured or a request fails

### Experience

- [x] **WCAG 2.2 AA orientation** - skip link, visible focus, labelled controls, live regions, keyboard dialog handling and reduced motion support
- [x] **Dark mode** - the palette follows the operating system preference
- [x] **Inline icon set** - SVG symbols replace the icon font CDN, removing a render blocking request
- [x] **Installable** - a web app manifest and a service worker make the site installable and usable offline

### Delivery

- [x] **Public repository** - GitHub Pages is available on public repositories under the free plan
- [x] **Deployment workflow** - validation, build and publish run on every push to `main`
- [x] **Quality workflow** - the repository rules run on every push and pull request
- [x] **Diagram suite** - twenty one Mermaid diagrams in `docs/`, indexed by [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [x] **Screenshot gallery** - twenty four captures from the live deployments in [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md)
- [x] **Mirror deployment** - the same build served from Cloudflare Workers at <https://eduvibe-ai-learning-platform.cavin-otieno012.workers.dev/>
- [x] **Search and error pages** - `robots.txt`, `sitemap.xml` and a custom `404.html`

## Repository layout

```mermaid
flowchart TD
    ROOT["eduvibe-ai-learning-platform"]
    ROOT --> HTML["index.html - landing page, upload workflow and results"]
    ROOT --> DEMOPAGE["demo.html - interactive sample lesson"]
    ROOT --> NOTFOUND["404.html - custom error page"]
    ROOT --> STYLES["styles"]
    STYLES --> MAINCSS["main.css - base tokens, layout and sections"]
    STYLES --> COMPCSS["components.css - upload, results, quiz, dialogs"]
    ROOT --> SCRIPTS["scripts"]
    SCRIPTS --> MAINJS["main.js - application controller"]
    SCRIPTS --> GEMJS["gemini-integration.js - Gemini client"]
    SCRIPTS --> DEMOJS["demo-data.js - sample analysis content"]
    ROOT --> DOCS["docs"]
    DOCS --> ARCH["ARCHITECTURE.md - diagram index"]
    ROOT --> ASSETS["assets - icons and social image"]
    ROOT --> CONFIG["package.json, manifest.webmanifest, sw.js, robots.txt, sitemap.xml, LICENSE"]
```

## Honest limitations

These are known and deliberate, not oversights:

1. **The API key is browser side.** Google advises against it. The key is scoped to the
   tab, and the settings dialog explains the mitigation. A server side proxy is the
   correct long term answer and is the first item on the roadmap.
2. **Document parsing is delegated to the model.** PDFs, DOCX, video and audio are sent
   as inline media rather than parsed locally, which keeps the app dependency free but
   means large files need splitting into batches.
3. **Progress is per device.** Progress lives in `localStorage`, so it does not follow
   the learner to another machine.
4. **There is no account system.** Anyone with the URL can use the app.

## Next steps

- [ ] Server side proxy so the key never reaches the browser
- [ ] Progress synchronisation across devices
- [ ] Source material library with spaced repetition
- [ ] Classroom view for educators
