// EduVibe - Gemini API integration
// Author: Cavin Otieno (OumaCavin)
//
// Authentication uses the documented x-goog-api-key header rather than a
// query string parameter, so the key never lands in URLs, browser history or
// server access logs. See https://ai.google.dev/api for the endpoint contract.

const GEMINI_API_ROOT = "https://generativelanguage.googleapis.com/v1beta/models";

// Model identifiers and the descriptions published by Google. The list is
// ordered from the strongest reasoning model down to the lowest cost one, and
// it doubles as the fallback order when a model is retired.
const GEMINI_MODELS = [
    { id: "gemini-3.1-pro-preview", label: "Gemini 3.1 Pro Preview - the current Pro tier preview model" },
    { id: "gemini-4-carbon", label: "Gemini 4 Carbon - strongest reasoning model for complex software engineering and multimodal knowledge work" },
    { id: "gemini-4-neon", label: "Gemini 4 Neon - frontier level intelligence with fast end to end task completion" },
    { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash - fast, stable and multimodal" },
    { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash - stable general purpose model" },
    { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite - lowest cost" }
];

// Google documents an inline media limit of 100 MB per request payload, and
// 50 MB for a single PDF. The browser carries the encoded bytes through memory
// before they are sent, so this project keeps a smaller working budget of
// 40 MB of raw material per analysis and rejects anything larger up front
// rather than failing after the upload.
const MAX_FILE_BYTES = 40 * 1024 * 1024;
const MAX_REQUEST_BYTES = 40 * 1024 * 1024;
const MAX_FILES = 5;

// Text formats are inlined as text rather than as media, so they do not count
// against the media budget.
const TEXT_EXTENSIONS = ["txt", "md", "csv", "json"];

const EDUVIBE_LIMITS = {
    maxFileBytes: MAX_FILE_BYTES,
    maxRequestBytes: MAX_REQUEST_BYTES,
    maxFiles: MAX_FILES,
    textExtensions: TEXT_EXTENSIONS
};

const ANALYSIS_SCHEMA = {
    type: "OBJECT",
    properties: {
        contentSummary: { type: "STRING", description: "Two or three sentences summarising the material." },
        keyTopics: { type: "ARRAY", items: { type: "STRING" } },
        learningObjectives: { type: "ARRAY", items: { type: "STRING" } },
        difficultyLevel: { type: "STRING", enum: ["beginner", "intermediate", "advanced"] },
        estimatedReadingTime: { type: "INTEGER" },
        suggestedLearningStyle: { type: "STRING", enum: ["visual", "auditory", "kinesthetic", "mixed"] },
        styleScores: {
            type: "OBJECT",
            properties: {
                visual: { type: "INTEGER" },
                auditory: { type: "INTEGER" },
                kinesthetic: { type: "INTEGER" }
            }
        },
        learningPath: {
            type: "ARRAY",
            items: {
                type: "OBJECT",
                properties: {
                    title: { type: "STRING" },
                    description: { type: "STRING" }
                },
                required: ["title"]
            }
        },
        interactiveElements: { type: "ARRAY", items: { type: "STRING" } },
        assessmentQuestions: {
            type: "ARRAY",
            items: {
                type: "OBJECT",
                properties: {
                    question: { type: "STRING" },
                    options: { type: "ARRAY", items: { type: "STRING" } },
                    correctAnswer: { type: "STRING" },
                    explanation: { type: "STRING" }
                },
                required: ["question"]
            }
        },
        realWorldApplications: { type: "ARRAY", items: { type: "STRING" } },
        prerequisiteKnowledge: { type: "ARRAY", items: { type: "STRING" } }
    },
    required: ["contentSummary", "keyTopics", "learningPath", "assessmentQuestions"]
};

class GeminiClient {
    constructor(apiKey, model) {
        this.apiKey = apiKey || "";
        this.preferredModel = model || GEMINI_MODELS[0].id;
        this.activeModel = null;
        this.maxAttempts = 3;
        this.baseDelay = 900;
    }

    get hasKey() {
        return typeof this.apiKey === "string" && this.apiKey.trim().length > 0;
    }

    // The model that actually answered the request. It can differ from the
    // preferred model when the preferred one is no longer served.
    get model() {
        return this.activeModel || this.preferredModel;
    }

    // The preferred model first, then the remaining published models. If the
    // preferred model is retired the request moves on instead of failing.
    candidateModels() {
        const ids = GEMINI_MODELS.map(function (model) { return model.id; });
        const ordered = [this.preferredModel].concat(ids.filter(function (id) {
            return id !== this.preferredModel;
        }.bind(this)));
        return ordered.filter(function (id) { return ids.indexOf(id) !== -1; });
    }

    // Builds the request body. The direct transport and the service proxy
    // both send this same body, which is what keeps the two paths identical.
    async buildRequestBody(files) {
        const parts = await this.buildParts(files);
        return {
            body: {
                contents: [{ role: "user", parts: parts.parts }],
                generationConfig: {
                    temperature: 0.4,
                    topP: 0.95,
                    maxOutputTokens: 4096,
                    responseMimeType: "application/json",
                    responseSchema: ANALYSIS_SCHEMA
                }
            },
            textLength: parts.textLength
        };
    }

    // Turns a Gemini response into the analysis object the interface renders.
    buildAnalysis(raw, textLength) {
        const text = this.extractText(raw);
        return this.normalize(this.parseJson(text), textLength);
    }

    async analyzeFiles(files, options) {
        const settings = options || {};
        const signal = settings.signal;
        const onStep = typeof settings.onStep === "function" ? settings.onStep : function () {};

        onStep("Preparing the request");
        const request = await this.buildRequestBody(files);

        onStep("Sending the material to Gemini");
        const raw = await this.requestWithFallback(request.body, signal, onStep);

        onStep("Building your lesson");
        return this.buildAnalysis(raw, request.textLength);
    }

    async buildParts(files) {
        const parts = [];
        let inlineBytes = 0;
        let textLength = 0;

        for (const file of files) {
            const extension = (file.name.split(".").pop() || "").toLowerCase();

            if (TEXT_EXTENSIONS.indexOf(extension) !== -1) {
                const text = await file.text();
                textLength += text.length;
                parts.push({ text: "Source document: " + file.name + "\n\n" + text.slice(0, 12000) });
                continue;
            }

            if (inlineBytes + file.size > MAX_REQUEST_BYTES) {
                throw new Error(
                    "The selected files add up to more than the " + Math.round(MAX_REQUEST_BYTES / 1024 / 1024) +
                    " MB that one analysis can carry. Analyse them in smaller batches."
                );
            }

            inlineBytes += file.size;
            const base64 = await this.readAsBase64(file);
            parts.push({ inlineData: { mimeType: file.type || "application/octet-stream", data: base64 } });
            parts.push({ text: "The previous part is the file " + file.name + ". Treat it as educational material." });
        }

        parts.push({
            text: [
                "Analyse the educational material above.",
                "Return a learning analysis: a summary, key topics, learning objectives, difficulty,",
                "estimated reading time, a suggested learning style with visual/auditory/kinesthetic scores,",
                "an ordered learning path, suggested interactive elements, assessment questions with options,",
                "correct answers and explanations, real world applications and prerequisite knowledge.",
                "The learning style and the style scores describe how the material itself should be presented,",
                "for example a diagram heavy topic or a discussion heavy topic. They are a presentation",
                "recommendation for this content, not a judgement about the reader."
            ].join(" ")
        });

        return { parts: parts, textLength: textLength };
    }

    readAsBase64(file) {
        return new Promise(function (resolve, reject) {
            const reader = new FileReader();
            reader.onload = function () {
                const result = String(reader.result || "");
                resolve(result.indexOf(",") !== -1 ? result.split(",")[1] : result);
            };
            reader.onerror = function () { reject(new Error("Could not read " + file.name)); };
            reader.readAsDataURL(file);
        });
    }

    // Tries the preferred model and, when that model is no longer served,
    // continues with the other published models instead of failing the request.
    async requestWithFallback(body, signal, onStep) {
        const candidates = this.candidateModels();
        let lastError = null;

        for (let index = 0; index < candidates.length; index++) {
            const model = candidates[index];

            if (index > 0) {
                onStep("Switching to " + model + " because the previous model is unavailable");
            }

            try {
                const raw = await this.requestWithRetry(body, model, signal, onStep);
                this.activeModel = model;
                return raw;
            } catch (error) {
                lastError = error;
                const status = error && error.cause ? error.cause.status : null;

                if (status === 404) {
                    continue;
                }

                throw error;
            }
        }

        throw lastError || new Error("No available Gemini model answered the request.");
    }

    async requestWithRetry(body, model, signal, onStep) {
        const url = GEMINI_API_ROOT + "/" + encodeURIComponent(model) + ":generateContent";
        let lastError = null;

        for (let attempt = 1; attempt <= this.maxAttempts; attempt++) {
            if (signal && signal.aborted) {
                throw new DOMException("The analysis was cancelled.", "AbortError");
            }

            try {
                const response = await fetch(url, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "x-goog-api-key": this.apiKey
                    },
                    body: JSON.stringify(body),
                    signal: signal || null
                });

                if (!response.ok) {
                    const detail = await this.readError(response);
                    const retryable = response.status === 429 || response.status === 500 || response.status === 503;
                    throw new Error(detail.message, { cause: { retryable: retryable, status: response.status } });
                }

                return await response.json();
            } catch (error) {
                if (error && error.name === "AbortError") { throw error; }
                lastError = error;

                const status = error && error.cause ? error.cause.status : null;
                const retryable = error && error.cause ? error.cause.retryable : (status === 429 || status >= 500);

                if (attempt < this.maxAttempts && retryable) {
                    const wait = this.baseDelay * attempt + Math.floor(Math.random() * 400);
                    onStep("Gemini is busy, retrying in " + Math.ceil(wait / 1000) + "s");
                    await this.delay(wait, signal);
                    continue;
                }

                throw error;
            }
        }

        throw lastError || new Error("The request to Gemini failed.");
    }

    async readError(response) {
        let message = "Gemini returned HTTP " + response.status + ".";
        try {
            const body = await response.json();
            if (body && body.error && body.error.message) {
                message = body.error.message;
            }
        } catch (error) {
            message = "Gemini returned HTTP " + response.status + ".";
        }
        return { message: message };
    }

    extractText(raw) {
        const candidates = raw && raw.candidates ? raw.candidates : [];
        for (const candidate of candidates) {
            const content = candidate.content || candidate;
            const parts = content.parts || [];
            for (const part of parts) {
                if (part.text) { return part.text; }
            }
        }
        if (raw && raw.output_text) { return raw.output_text; }
        throw new Error("Gemini returned no text content.");
    }

    parseJson(text) {
        let cleaned = String(text || "").trim();
        cleaned = cleaned.replace(/^[\x60\x60\x60]jsons*/i, "").replace(/[\x60\x60\x60]$/, "").trim();
        const start = cleaned.indexOf("{");
        const end = cleaned.lastIndexOf("}");
        if (start !== -1 && end > start) {
            cleaned = cleaned.slice(start, end + 1);
        }
        try {
            return JSON.parse(cleaned);
        } catch (error) {
            throw new Error("The analysis response was not valid JSON.");
        }
    }

    normalize(parsed, textLength) {
        const source = parsed || {};
        const styleScores = source.styleScores || {};
        const questions = Array.isArray(source.assessmentQuestions) ? source.assessmentQuestions : [];

        const analysis = {
            source: "live",
            model: this.model,
            contentSummary: source.contentSummary || "No summary was returned for this material.",
            keyTopics: this.toStringArray(source.keyTopics),
            learningObjectives: this.toStringArray(source.learningObjectives),
            difficultyLevel: ["beginner", "intermediate", "advanced"].indexOf(source.difficultyLevel) !== -1
                ? source.difficultyLevel
                : "intermediate",
            estimatedReadingTime: Number(source.estimatedReadingTime) || (textLength ? Math.ceil(textLength / 900) : 10),
            suggestedLearningStyle: source.suggestedLearningStyle || "mixed",
            styleScores: {
                visual: this.toPercent(styleScores.visual),
                auditory: this.toPercent(styleScores.auditory),
                kinesthetic: this.toPercent(styleScores.kinesthetic)
            },
            learningPath: this.normalizePath(source.learningPath),
            interactiveElements: this.toStringArray(source.interactiveElements),
            assessmentQuestions: questions.map(function (question, index) {
                return {
                    id: index + 1,
                    question: question.question || "Question " + (index + 1),
                    options: Array.isArray(question.options) ? question.options : [],
                    correctAnswer: question.correctAnswer || "",
                    explanation: question.explanation || ""
                };
            }).filter(function (question) { return question.options.length > 0; }),
            realWorldApplications: this.toStringArray(source.realWorldApplications),
            prerequisiteKnowledge: this.toStringArray(source.prerequisiteKnowledge)
        };

        if (analysis.styleScores.visual + analysis.styleScores.auditory + analysis.styleScores.kinesthetic === 0) {
            analysis.styleScores = { visual: 70, auditory: 55, kinesthetic: 45 };
        }

        return analysis;
    }

    normalizePath(path) {
        const list = Array.isArray(path) ? path : [];
        const mapped = list.map(function (step) {
            if (typeof step === "string") {
                return { title: step, description: "" };
            }
            return { title: step.title || "Next step", description: step.description || "" };
        });
        if (mapped.length > 0) { return mapped; }
        return [
            { title: "Orient yourself", description: "Skim the source material and note the headings." },
            { title: "Work through the core ideas", description: "Read the main sections and pause to restate each idea in your own words." },
            { title: "Check your understanding", description: "Answer the generated questions and revisit the explanations you missed." },
            { title: "Apply it", description: "Use the real world applications to connect the material to something you already do." }
        ];
    }

    toStringArray(value) {
        if (!Array.isArray(value)) { return []; }
        return value.filter(function (item) { return typeof item === "string" && item.trim().length > 0; });
    }

    toPercent(value) {
        const number = Number(value);
        if (!isFinite(number) || number <= 0) { return 0; }
        if (number <= 1) { return Math.round(number * 100); }
        return Math.min(100, Math.round(number));
    }

    delay(ms, signal) {
        return new Promise(function (resolve, reject) {
            const timer = setTimeout(function () {
                if (signal) { signal.removeEventListener("abort", onAbort); }
                resolve();
            }, ms);
            function onAbort() {
                clearTimeout(timer);
                reject(new DOMException("The analysis was cancelled.", "AbortError"));
            }
            if (signal) {
                if (signal.aborted) { onAbort(); return; }
                signal.addEventListener("abort", onAbort);
            }
        });
    }
}

if (typeof window !== "undefined") {
    window.GeminiClient = GeminiClient;
    window.GEMINI_MODELS = GEMINI_MODELS;
    window.EDUVIBE_LIMITS = EDUVIBE_LIMITS;
}
