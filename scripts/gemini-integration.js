// EduVibe - Gemini API integration
// Author: Cavin Otieno (OumaCavin)
//
// Authentication uses the documented x-goog-api-key header rather than a
// query string parameter, so the key never lands in URLs, browser history or
// server access logs. See https://ai.google.dev/api for the endpoint contract.

const GEMINI_API_ROOT = "https://generativelanguage.googleapis.com/v1beta/models";

const GEMINI_MODELS = [
    { id: "gemini-3.1-pro-preview", label: "Gemini 3.1 Pro Preview - current Pro tier model" },
    { id: "gemini-4-carbon", label: "Gemini 4 Carbon - strongest reasoning model" },
    { id: "gemini-4-neon", label: "Gemini 4 Neon - balanced reasoning model" },
    { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash - fast, stable, multimodal" },
    { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash - stable general model" },
    { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite - lowest cost" }
];

// The Gemini API caps a single request at 20 MB. Base64 encoding expands the
// payload by roughly a third, so the app keeps the raw budget below that.
const MAX_INLINE_BYTES = 14 * 1024 * 1024;

const TEXT_EXTENSIONS = ["txt", "md", "csv", "json"];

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
        this.model = model || GEMINI_MODELS[0].id;
        this.maxAttempts = 3;
        this.baseDelay = 900;
    }

    get hasKey() {
        return typeof this.apiKey === "string" && this.apiKey.trim().length > 0;
    }

    async analyzeFiles(files, options) {
        const settings = options || {};
        const signal = settings.signal;
        const onStep = typeof settings.onStep === "function" ? settings.onStep : function () {};

        onStep("Preparing the request");
        const parts = await this.buildParts(files);
        const body = {
            contents: [{ role: "user", parts: parts.parts }],
            generationConfig: {
                temperature: 0.4,
                topP: 0.95,
                maxOutputTokens: 4096,
                responseMimeType: "application/json",
                responseSchema: ANALYSIS_SCHEMA
            }
        };

        onStep("Sending the material to Gemini");
        const raw = await this.requestWithRetry(body, signal, onStep);
        const text = this.extractText(raw);

        onStep("Building your lesson");
        return this.normalize(this.parseJson(text), parts.textLength);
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

            if (inlineBytes + file.size > MAX_INLINE_BYTES) {
                throw new Error(
                    "The combined size of the selected files is too large for a single Gemini request. " +
                    "Analyse them in smaller batches."
                );
            }

            inlineBytes += file.size;
            const base64 = await this.readAsBase64(file);
            parts.push({ inline_data: { mime_type: file.type || "application/octet-stream", data: base64 } });
            parts.push({ text: "The previous part is the file " + file.name + ". Treat it as educational material." });
        }

        parts.push({
            text: [
                "Analyse the educational material above.",
                "Return a learning analysis: a summary, key topics, learning objectives, difficulty,",
                "estimated reading time, a suggested learning style with visual/auditory/kinesthetic scores,",
                "an ordered learning path, suggested interactive elements, assessment questions with options,",
                "correct answers and explanations, real world applications and prerequisite knowledge."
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

    async requestWithRetry(body, signal, onStep) {
        const url = GEMINI_API_ROOT + "/" + encodeURIComponent(this.model) + ":generateContent";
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
        cleaned = cleaned.replace(/^[```]jsons*/i, "").replace(/[```]$/, "").trim();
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
}
