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
