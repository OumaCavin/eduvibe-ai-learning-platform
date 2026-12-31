# EduVibe architecture

Every diagram in this document is also stored as a standalone `.mmd` file in `docs/`.
Those files contain raw Mermaid syntax with no Markdown wrapper, no code fences and no
headers, so they render as diagrams in tools that read Mermaid source directly, and
they stay valid when copied into a document that uses fenced blocks.

| File | Diagram | Question it answers |
| --- | --- | --- |
| [system-context.mmd](system-context.mmd) | C4 context | Who uses EduVibe and what does it depend on? |
| [system-container.mmd](system-container.mmd) | C4 container | Which logical units make up the application? |
| [system-component.mmd](system-component.mmd) | C4 component | Which modules implement each container? |
| [system-deployment.mmd](system-deployment.mmd) | C4 deployment | Where does each piece run? |
| [analysis-pipeline.mmd](analysis-pipeline.mmd) | Flowchart | How does a file become a lesson? |
| [request-sequence.mmd](request-sequence.mmd) | Sequence | What happens during one analysis request? |
| [api-contract.mmd](api-contract.mmd) | Sequence | What exactly is sent to the Gemini API? |
| [upload-state-machine.mmd](upload-state-machine.mmd) | State | What states can the upload workflow be in? |
| [learning-session-state.mmd](learning-session-state.mmd) | State | How does a learner move through a lesson? |
| [data-model.mmd](data-model.mmd) | Entity relationship | What does an analysis contain? |
| [module-dependencies.mmd](module-dependencies.mmd) | Flowchart | Which file depends on which? |
| [security-boundary.mmd](security-boundary.mmd) | Flowchart | Where does the API key live and travel? |
| [project-structure.mmd](project-structure.mmd) | Flowchart | How is the repository laid out? |
| [ci-cd-pipeline.mmd](ci-cd-pipeline.mmd) | Flowchart | How does a commit reach the live site? |
| [user-journey.mmd](user-journey.mmd) | User journey | How does a learner feel along the way? |
| [technology-stack.mmd](technology-stack.mmd) | Mind map | What does the project stand on? |
| [content-type-matrix.mmd](content-type-matrix.mmd) | Quadrant | How do content types map to a presentation emphasis? |
| [analysis-cost-model.mmd](analysis-cost-model.mmd) | Pie | Where does the analysis time go? |
| [requirement-traceability.mmd](requirement-traceability.mmd) | Requirement | Which requirement is met by which element? |
| [roadmap.mmd](roadmap.mmd) | Gantt | What is planned and in what order? |
| [git-workflow.mmd](git-workflow.mmd) | Git graph | How do branches flow into releases? |
| [service-architecture.mmd](service-architecture.mmd) | Flowchart | How does the service split from the browser? |
| [proxy-transport.mmd](proxy-transport.mmd) | Flowchart | Which transport carries a request? |
| [service-data-model.mmd](service-data-model.mmd) | Entity relationship | What does the service store? |
| [service-delivery-pipeline.mmd](service-delivery-pipeline.mmd) | Flowchart | How does the service tier reach Cloudflare Workers? |
| [verification-pipeline.mmd](verification-pipeline.mmd) | Flowchart | How is a published deployment checked and captured? |
| [transport-fallback.mmd](transport-fallback.mmd) | Flowchart | What happens when a transport or a model fails? |
| [offline-strategy.mmd](offline-strategy.mmd) | Flowchart | How does the service worker serve cached resources? |
| [privacy-data-flow.mmd](privacy-data-flow.mmd) | Flowchart | Where does each kind of data live and travel? |
| [accessibility-model.mmd](accessibility-model.mmd) | Mind map | How is the accessibility target met? |

## System context

```mermaid
C4Context
    Person(learner, "Learner", "Uploads material and studies the generated lesson")
    Person(educator, "Educator", "Reviews, shares and exports the lesson material")
    System(eduvibe, "EduVibe", "Browser based platform that turns educational material into personalised interactive lessons using the Gemini API")
    System_Ext(gemini, "Gemini API", "Google multimodal model service used for content analysis and lesson generation")
    System_Ext(hosting, "GitHub Pages", "Static hosting that serves the published application and documentation")

    Rel(learner, eduvibe, "Uploads PDF, image, video or audio material", "HTTPS")
    Rel(educator, eduvibe, "Reviews and exports lesson material", "HTTPS")
    Rel(eduvibe, gemini, "Sends inline media and a structured analysis request", "HTTPS")
    Rel(gemini, eduvibe, "Returns a structured analysis in JSON", "HTTPS")
    Rel(hosting, eduvibe, "Serves the application shell", "HTTPS")
```

## Analysis pipeline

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

## Security boundary

```mermaid
flowchart LR
    subgraph BROWSER["Browser origin"]
        UI["Application code"]
        KEY["API key in sessionStorage"]
        PROG["Progress in localStorage"]
        CACHE["Service worker cache"]
        UI --> KEY
        UI --> PROG
        UI --> CACHE
    end

    subgraph BOUNDARY["Network boundary"]
        TLS["TLS encrypted in transit"]
    end

    subgraph EXTERNAL["Third party services"]
        GEMINI["Gemini API"]
        HOST["GitHub Pages"]
    end

    UI -->|"Key sent in the x-goog-api-key header"| TLS
    TLS --> GEMINI
    UI -->|"Static asset requests"| HOST
    HOST --> UI
```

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

## Service architecture

The service is optional. The browser builds one request body and either sends it directly
with a visitor key or hands it to the service, which owns the key.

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

## Transport policy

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

## Service data model

```mermaid
erDiagram
    USER ||--o{ PROGRESS : owns
    USER ||--o{ LIBRARY_ITEM : saves
    USER }o--o{ CLASSROOM : joins
    CLASSROOM ||--o{ CLASSROOM : "shared by code"

    USER {
        string id PK
        string email UK
        string displayName
        string salt
        string passwordHash
        string createdAt
    }

    PROGRESS {
        string userId PK
        number best
        number sessions
        string last
        object answered
        string updatedAt
    }

    LIBRARY_ITEM {
        string id PK
        string userId FK
        string title
        string summary
        string sourceName
        string model
        object analysis
        string createdAt
    }

    CLASSROOM {
        string code PK
        string name
        string ownerId FK
        string ownerName
        array members
        string createdAt
    }
```

## Delivery pipeline

```mermaid
flowchart LR
    DEV["Maintainer"] -->|"git push"| BRANCH[("main branch")]
    BRANCH --> VALIDATE["Repository validation workflow"]
    VALIDATE -->|"rule violation"| FAIL["Fail the run and report the file"]
    VALIDATE -->|"clean"| DEPLOY["Static deployment workflow"]
    DEPLOY --> ARTIFACT["Upload the Pages artifact"]
    ARTIFACT --> PAGES["Deploy to GitHub Pages"]
    PAGES --> LIVE["Public site"]
    LIVE -->|"issues reported"| DEV
```

## Service delivery pipeline

The static site and the service tier are published by two separate workflows, so a
change to the service never rebuilds the site and a change to the site never
redeploys the worker.

```mermaid
flowchart TD
    PUSH["A push to main that touches service/"] --> CHECKS["Service checks"]
    CHECKS --> UNIT["The service unit checks run"]
    UNIT --> DRY["A wrangler dry run validates the worker configuration"]
    DRY --> CREDS{"Are the Cloudflare credentials set on the repository?"}
    CREDS -- "no" --> NOTE["Report that the service was not published and stop"]
    CREDS -- "yes" --> PUBLISH["Publish the worker"]
    PUBLISH --> HEALTH["Poll the published health endpoint"]
    HEALTH -->|"the service answers"| DONE["The service tier is live"]
    HEALTH -->|"the service stays silent"| WARN["Fail the run and report the address"]
```

## Verification pipeline

Every published address is opened in a real browser and checked before the
gallery is refreshed, so a broken deployment is caught by the pipeline rather
than by a visitor.

```mermaid
flowchart TD
    DEPLOY["The Pages workflow publishes the site"] --> TRIGGER["The verification workflow starts"]
    TRIGGER --> ADDRESS["Resolve the published address"]
    ADDRESS --> BROWSER["Open the address in a real browser"]
    BROWSER --> SURFACE["Check the sections, the manifest and the skip link"]
    SURFACE --> STRUCTURE["Check that the lesson sits before the footer"]
    STRUCTURE --> BEHAVIOUR["Choose a file and produce a lesson"]
    BEHAVIOUR --> FOCUS["Check that the reading position moves onto the lesson"]
    FOCUS --> PRINT["Check that the print view keeps only the lesson"]
    PRINT --> HEALTH{"Did every check pass and did the page stay quiet?"}
    HEALTH -- "yes" --> CAPTURE["Capture the gallery from the live address"]
    HEALTH -- "no" --> FAIL["Fail the run and report the check"]
    CAPTURE --> GALLERY["Write the captures to docs/screenshots"]
    GALLERY --> OPTIN{"Is the gallery update allowed?"}
    OPTIN -- "yes" --> COMMIT["Commit the captures as OumaCavin"]
    OPTIN -- "no" --> KEEP["Keep the captures as a build artifact"]
```

## Transport fallback

The browser never lets a failed request leave the visitor with nothing. Each
transport falls back to the next one, and the lesson always names its source.

```mermaid
flowchart TD
    START["Analyse button pressed"] --> KEY{"Does the visitor supply a Gemini key?"}
    KEY -- "yes" --> DIRECT["Direct transport to the Gemini API"]
    KEY -- "no" --> PROXY{"Is a service configured and does it offer the proxy?"}
    PROXY -- "no" --> DEMO["Bundled demo analysis"]
    PROXY -- "yes" --> SEND["Send the same request body to the service"]
    SEND --> ANSWER{"Did the model answer?"}
    ANSWER -- "yes" --> PARSE["Parse and validate the structured response"]
    ANSWER -- "no, the model was retired" --> NEXT["Ask for the next published model"]
    NEXT --> SEND
    ANSWER -- "no, the request failed" --> FALLBACK["Fall back to the demo analysis and explain why"]
    DIRECT --> PARSE
    DEMO --> PARSE
    FALLBACK --> PARSE
    PARSE --> RESULT["Render the lesson and name where it came from"]
```

## Offline strategy

The service worker keeps the shell available without a network and still picks
up a new deployment on the next visit.

```mermaid
flowchart TD
    REQ["The browser requests a resource"] --> SW["The service worker intercepts the request"]
    SW --> KIND{"What kind of resource is it?"}
    KIND -- "the styles, the scripts and the font" --> CACHEFIRST["Serve from the cache and refresh in the background"]
    KIND -- "the images and the icons" --> CACHEFIRST
    KIND -- "the documents and the navigation" --> NETWORK["Go to the network first"]
    NETWORK -->|"the network answers"| UPDATE["Store the fresh copy and return it"]
    NETWORK -->|"the network is unreachable"| FALLBACK["Return the cached shell"]
    CACHEFIRST --> REFRESH["Refresh the cached copy for the next visit"]
    UPDATE --> DONE["The request is answered"]
    FALLBACK --> DONE
    REFRESH --> DONE
```

## Privacy and data flow

```mermaid
flowchart LR
    subgraph DEVICE["The visitor device"]
        FILES["Uploaded files"]
        KEY["Gemini key in sessionStorage"]
        TOKEN["Bearer token in localStorage"]
        PROGRESS["Progress in localStorage"]
        CACHE["Service worker cache"]
    end

    subgraph EDGE["The published edge"]
        PAGES["GitHub Pages serves the shell"]
    end

    subgraph SERVICE["The optional service"]
        ACC["Accounts and stretched passphrases"]
        LIB["Saved lessons"]
        CLASS["Classrooms and rosters"]
        SERVERKEY["Gemini key held as a Worker secret"]
    end

    FILES -->|"sent only while an analysis runs"| GEMINI["Gemini API"]
    KEY -->|"sent in the x-goog-api-key header"| GEMINI
    PROGRESS -->|"synced when an account exists"| ACC
    TOKEN -->|"sent as a bearer token"| SERVICE
    FILES -->|"handed to the proxy when a service is configured"| SERVICE
    SERVERKEY -->|"never leaves the service"| GEMINI
    EDGE --> CACHE
```

## Accessibility model

```mermaid
mindmap
  root((WCAG 2.2 AA))
    Keyboard
      Skip link to the main region
      Every control reachable and operable
      A visible focus ring on every interactive element
      The reading position moves onto a generated lesson
    Structure
      One page level heading
      Headings in a sensible order
      Sections labelled by their own headings
    Perception
      Contrast above the AA ratio
      Text that does not rely on colour alone
      A theme that follows the system setting
    Motion
      Reduced motion is respected
      Smooth scrolling is switched off when it is asked for
    Assistive technology
      Live regions announce the progress and the toasts
      Dialogs trap the focus and close on Escape
      Every control carries an accessible name
```
