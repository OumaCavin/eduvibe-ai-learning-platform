# EduVibe - AI-Powered Multimodal Learning Platform

[![Pages deploy](https://github.com/OumaCavin/eduvibe-ai-learning-platform/actions/workflows/pages.yml/badge.svg)](https://github.com/OumaCavin/eduvibe-ai-learning-platform/actions/workflows/pages.yml)
[![Repository rules](https://github.com/OumaCavin/eduvibe-ai-learning-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/OumaCavin/eduvibe-ai-learning-platform/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## Live deployments

| Deployment | Address |
| --- | --- |
| GitHub Pages (canonical) | <https://oumacavin.github.io/eduvibe-ai-learning-platform/> |
| Cloudflare Workers | <https://eduvibe-ai-learning-platform.cavin-otieno012.workers.dev/> |
| Demo tunnel (temporary) | <https://828d-217-199-144-58.ngrok-free.app/> |

**Interactive demo:** <https://oumacavin.github.io/eduvibe-ai-learning-platform/demo.html>
**Architecture:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
**Screenshots:** [docs/SCREENSHOTS.md](docs/SCREENSHOTS.md)

All three addresses serve the same build. GitHub Pages is published by the
[deployment workflow](.github/workflows/pages.yml) on every push to `main`.

EduVibe turns any educational material into a personalised, interactive lesson. Upload a
PDF, an image, a video or an audio file and the platform analyses it with the Gemini API,
works out how that material should best be presented, and builds a learning path, a concept map, a quiz with
explanations and an exportable study sheet.

The whole application is static: HTML, CSS and vanilla JavaScript. There is no server,
no database and no build step required to run it.

## What it does

| Capability | Detail |
| --- | --- |
| Multimodal upload | PDF, DOCX, TXT, MD, PNG, JPG, MP4 and MP3, up to 40 MB each, 40 MB of media per analysis and five files per session |
| Structured analysis | A JSON schema constrains the model response into topics, objectives, a path and assessment questions |
| Presentation emphasis | The model judges how visual, auditory and hands-on the material should be, and the scores are rendered as animated bars |
| Interactive lesson | Summary, key topics, learning path, quiz with explanations, real world applications and prerequisites |
| Export | The full analysis downloads as a markdown study sheet |
| Offline capable | A service worker caches the shell, and a web app manifest makes the site installable |
| Demo mode | The bundled sample lesson works with no API key and no network |
| Accessible | Built against WCAG 2.2 AA: keyboard operation, visible focus, live regions, labelled controls, reduced motion |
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

![A generated lesson with a learning path and a quiz](docs/screenshots/07-results-summary.png)

![A wrong answer marked with the explanation shown](docs/screenshots/09-results-quiz-wrong.png)

![The mobile navigation panel](docs/screenshots/19-mobile-navigation.png)

The full set of twenty-four captures, including the dark theme, the small screen
layouts and both mirror deployments, is published in
[docs/SCREENSHOTS.md](docs/SCREENSHOTS.md).

## Quick start

```bash
git clone https://github.com/OumaCavin/eduvibe-ai-learning-platform.git
cd eduvibe-ai-learning-platform

# serve locally
npx serve . -l 8080

# or with live reload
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

## Project structure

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

## Repository rules

The project is checked automatically on every push:

- every commit is authored by **OumaCavin <cavin.otieno012@gmail.com>** and uses the
  `<type>(<scope>): <description>` subject format;
- no vendor or agent identity strings appear in any tracked file;
- no Chinese language characters appear in any tracked file;
- every `.mmd` file holds raw Mermaid syntax with no Markdown wrapper, fences or headers;
- every internal link and anchor in the HTML resolves to a real target.

```bash
npm run validate
```

## Deployment

The repository is public and GitHub Pages serves the project site at
<https://oumacavin.github.io/eduvibe-ai-learning-platform/>. A push to `main` runs
[the deployment workflow](.github/workflows/pages.yml): it validates the repository
rules, assembles `dist/` and publishes the artifact to the `github-pages` environment.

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

## Author

Cavin Otieno ([OumaCavin](https://github.com/OumaCavin)) - built for the Google DeepMind
Gemini hackathon.

## License

[MIT](LICENSE) - Copyright (c) 2026 Cavin Otieno.
