// EduVibe - application controller
// Author: Cavin Otieno (OumaCavin)

(function () {
    "use strict";

    const STORAGE_KEY = "eduvibe_api_key";
    const STORAGE_MODEL = "eduvibe_model";
    const STORAGE_PROGRESS = "eduvibe_progress";

    // The upload limits live in the Gemini client module so that the file
    // check and the request builder can never disagree about what fits.
    const LIMITS = (typeof window !== "undefined" && window.EDUVIBE_LIMITS) || {};
    const MAX_FILES = LIMITS.maxFiles || 5;
    const MAX_FILE_BYTES = LIMITS.maxFileBytes || 40 * 1024 * 1024;
    const MAX_REQUEST_BYTES = LIMITS.maxRequestBytes || 40 * 1024 * 1024;
    const TEXT_EXTENSIONS = LIMITS.textExtensions || ["txt", "md", "csv", "json"];
    const ALLOWED_EXTENSIONS = ["pdf", "docx", "txt", "md", "png", "jpg", "jpeg", "mp4", "mp3"];

    const ANALYSIS_STEPS = [
        "Checking your files",
        "Preparing the request",
        "Sending the material to Gemini",
        "Reading the analysis",
        "Building your lesson"
    ];

    const state = {
        files: [],
        analysis: null,
        controller: null,
        running: false,
        lastFocus: null,
        service: null,
        serviceInfo: null,
        user: null,
        syncTimer: null
    };

    const $ = function (selector, root) {
        return (root || document).querySelector(selector);
    };

    const $$ = function (selector, root) {
        return Array.prototype.slice.call((root || document).querySelectorAll(selector));
    };

    const SVG_NS = "http://www.w3.org/2000/svg";

    function makeIcon(id, size) {
        const svg = document.createElementNS(SVG_NS, "svg");
        svg.setAttribute("class", "icon");
        svg.setAttribute("width", size || 18);
        svg.setAttribute("height", size || 18);
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        const use = document.createElementNS(SVG_NS, "use");
        use.setAttribute("href", "#" + id);
        svg.appendChild(use);
        return svg;
    }

    function make(tag, className, text) {
        const node = document.createElement(tag);
        if (className) { node.className = className; }
        if (text !== undefined && text !== null) { node.textContent = text; }
        return node;
    }

    function formatBytes(bytes) {
        if (!bytes) { return "0 KB"; }
        const units = ["B", "KB", "MB", "GB"];
        const index = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
        const value = bytes / Math.pow(1024, index);
        return (value >= 10 || index === 0 ? Math.round(value) : value.toFixed(1)) + " " + units[index];
    }

    function extensionOf(name) {
        const parts = String(name || "").split(".");
        return parts.length > 1 ? parts.pop().toLowerCase() : "";
    }

    /* ----------------------------------------------------------------- toast */
    function toast(message, type) {
        const region = $("#toastRegion");
        if (!region) { return; }

        const kind = type || "info";
        const node = make("div", "toast toast-" + kind);
        node.setAttribute("role", kind === "error" ? "alert" : "status");

        node.appendChild(makeIcon(
            kind === "success" ? "i-check" : kind === "error" ? "i-alert" : "i-info",
            18
        ));
        node.appendChild(make("span", null, message));

        const close = make("button", null, "Dismiss");
        close.setAttribute("aria-label", "Dismiss notification");
        close.addEventListener("click", function () { remove(); });
        node.appendChild(close);

        function remove() {
            node.classList.add("leaving");
            setTimeout(function () {
                if (node.parentNode) { node.parentNode.removeChild(node); }
            }, 250);
        }

        region.appendChild(node);
        setTimeout(remove, kind === "error" ? 7000 : 4200);
    }

    /* ------------------------------------------------------------------ nav */
    function setupNav() {
        const toggle = $("#navToggle") || $("#nav-toggle");
        const links = $("#nav-links");
        if (!toggle || !links) { return; }

        function setOpen(open) {
            links.classList.toggle("open", open);
            toggle.setAttribute("aria-expanded", open ? "true" : "false");
            toggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
        }

        toggle.addEventListener("click", function () {
            setOpen(toggle.getAttribute("aria-expanded") !== "true");
        });

        links.addEventListener("click", function (event) {
            if (event.target.closest("a")) { setOpen(false); }
        });

        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
                setOpen(false);
                toggle.focus();
            }
        });

        window.addEventListener("resize", function () {
            if (window.innerWidth > 768) { setOpen(false); }
        });
    }

    /* -------------------------------------------------------------- settings */
    function readSettings() {
        const key = sessionStorage.getItem(STORAGE_KEY) || "";
        const model = sessionStorage.getItem(STORAGE_MODEL) || (window.GEMINI_MODELS[0] || {}).id;
        return { key: key, model: model };
    }

    // The lesson is analysed live when a Gemini key is present or when a
    // service is configured to proxy the request. Without either, the bundled
    // demo analysis is used, and the upload area says so before the visitor
    // picks a file.
    function hasLiveTransport() {
        if (readSettings().key) { return true; }
        return Boolean(proxyTransport());
    }

    function syncDemoNotice() {
        const notice = $("#demoModeNotice");
        if (!notice) { return; }
        notice.hidden = hasLiveTransport();
    }

    function populateModels(selected) {
        const select = $("#modelSelect");
        if (!select) { return; }
        select.innerHTML = "";
        (window.GEMINI_MODELS || []).forEach(function (model) {
            const option = make("option", null, model.label);
            option.value = model.id;
            if (model.id === selected) { option.selected = true; }
            select.appendChild(option);
        });
    }

    function setupSettings() {
        const modal = $("#settingsModal");
        const keyInput = $("#apiKeyInput");
        const modelSelect = $("#modelSelect");
        const toggleKey = $("#toggleKeyButton");
        const serviceUrlInput = $("#serviceUrlInput");
        if (!modal || !keyInput) { return; }

        populateModels(readSettings().model);
        keyInput.value = readSettings().key;
        if (serviceUrlInput) {
            serviceUrlInput.value = window.EduVibeSession ? window.EduVibeSession.readServiceUrl() : "";
        }

        $$("[data-open-settings]").forEach(function (button) {
            button.addEventListener("click", function () { openSettings(); });
        });

        $$("[data-close-settings]").forEach(function (button) {
            button.addEventListener("click", function () { closeSettings(); });
        });

        if (toggleKey) {
            toggleKey.addEventListener("click", function () {
                const visible = keyInput.type === "text";
                keyInput.type = visible ? "password" : "text";
                toggleKey.setAttribute("aria-pressed", visible ? "false" : "true");
                toggleKey.textContent = visible ? "Show" : "Hide";
            });
        }

        const save = $("#saveSettingsButton");
        if (save) {
            save.addEventListener("click", function () {
                const value = keyInput.value.trim();
                if (value) {
                    sessionStorage.setItem(STORAGE_KEY, value);
                } else {
                    sessionStorage.removeItem(STORAGE_KEY);
                }
                if (modelSelect && modelSelect.value) {
                    sessionStorage.setItem(STORAGE_MODEL, modelSelect.value);
                }

                const serviceUrl = serviceUrlInput ? serviceUrlInput.value.trim() : "";
                if (window.EduVibeSession) {
                    if (serviceUrl) { window.EduVibeSession.writeServiceUrl(serviceUrl); }
                    else { window.EduVibeSession.writeServiceUrl(""); }
                }

                closeSettings();
                toast(value ? "Gemini key saved for this tab." : "Key cleared. EduVibe will use demo content.", "success");
                syncDemoNotice();
                restartService();
            });
        }

        const clear = $("#clearKeyButton");
        if (clear) {
            clear.addEventListener("click", function () {
                sessionStorage.removeItem(STORAGE_KEY);
                keyInput.value = "";
                toast("API key removed from this tab.", "info");
                syncDemoNotice();
            });
        }

        modal.addEventListener("keydown", function (event) {
            if (event.key === "Escape") { closeSettings(); return; }
            if (event.key === "Tab") { trapFocus(event, modal); }
        });
    }

    function openSettings() {
        const modal = $("#settingsModal");
        if (!modal) { return; }
        state.lastFocus = document.activeElement;
        modal.hidden = false;
        document.body.style.overflow = "hidden";
        const keyInput = $("#apiKeyInput");
        if (keyInput) { keyInput.focus(); }
    }

    function closeSettings() {
        const modal = $("#settingsModal");
        if (!modal || modal.hidden) { return; }
        modal.hidden = true;
        document.body.style.overflow = "";
        if (state.lastFocus && typeof state.lastFocus.focus === "function") {
            state.lastFocus.focus();
        }
    }

    function trapFocus(event, container) {
        const focusable = $$("a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex='-1'])", container)
            .filter(function (node) { return node.offsetParent !== null; });
        if (focusable.length === 0) { return; }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    /* ---------------------------------------------------------------- files */
    function validateFile(file) {
        const extension = extensionOf(file.name);
        if (ALLOWED_EXTENSIONS.indexOf(extension) === -1) {
            return file.name + ": unsupported format (" + (extension || "no extension") + ").";
        }
        if (file.size > MAX_FILE_BYTES) {
            return file.name + ": larger than the " + Math.round(MAX_FILE_BYTES / 1024 / 1024) +
                " MB limit (" + formatBytes(file.size) + ").";
        }
        if (state.files.length >= MAX_FILES && !state.files.some(function (item) { return item.name === file.name && item.size === file.size; })) {
            return file.name + ": only " + MAX_FILES + " files can be analysed at once.";
        }
        return null;
    }

    function addFiles(incoming) {
        const errors = [];
        const accepted = [];

        // Text formats are sent as text, so only media counts against the
        // budget that one analysis can carry.
        const mediaBytes = function (file) {
            return TEXT_EXTENSIONS.indexOf(extensionOf(file.name)) === -1 ? file.size : 0;
        };

        let plannedBytes = state.files.reduce(function (total, file) {
            return total + mediaBytes(file);
        }, 0);

        Array.prototype.slice.call(incoming).forEach(function (file) {
            const duplicate = state.files.some(function (item) { return item.name === file.name && item.size === file.size; });
            if (duplicate) { return; }
            const problem = validateFile(file);
            if (problem) { errors.push(problem); return; }
            const bytes = mediaBytes(file);
            if (plannedBytes + bytes > MAX_REQUEST_BYTES) {
                errors.push(file.name + ": one analysis carries at most " +
                    Math.round(MAX_REQUEST_BYTES / 1024 / 1024) + " MB of media, and the selected files already use " +
                    formatBytes(plannedBytes) + ".");
                return;
            }
            plannedBytes += bytes;
            accepted.push(file);
        });

        const errorBox = $("#fileErrors");
        if (errorBox) {
            errorBox.innerHTML = "";
            if (errors.length > 0) {
                errorBox.appendChild(make("strong", null, "Some files were not added:"));
                const list = make("ul");
                errors.forEach(function (message) { list.appendChild(make("li", null, message)); });
                errorBox.appendChild(list);
                errorBox.hidden = false;
            } else {
                errorBox.hidden = true;
            }
        }

        state.files = state.files.concat(accepted).slice(0, MAX_FILES);
        renderFiles();
        if (errors.length > 0) {
            toast(errors.length + " file(s) were rejected.", "error");
        } else if (accepted.length > 0) {
            toast(accepted.length + " file(s) ready to analyse.", "success");
        }
    }

    function renderFiles() {
        const list = $("#fileList");
        const actions = $("#uploadActions");
        if (!list) { return; }

        list.innerHTML = "";
        state.files.forEach(function (file, index) {
            const row = make("div", "file-item");

            const badge = make("span", "file-icon");
            badge.appendChild(makeIcon(extensionOf(file.name) === "pdf" || extensionOf(file.name) === "docx" ? "i-file" : "i-upload", 18));
            row.appendChild(badge);

            const meta = make("div", "file-meta");
            meta.appendChild(make("span", "file-name", file.name));
            meta.appendChild(make("span", "file-size", formatBytes(file.size) + " - " + (file.type || "unknown type")));
            row.appendChild(meta);

            const remove = make("button", "icon-button");
            remove.type = "button";
            remove.setAttribute("aria-label", "Remove " + file.name);
            remove.appendChild(makeIcon("i-close", 18));
            remove.addEventListener("click", function () {
                state.files.splice(index, 1);
                renderFiles();
            });
            row.appendChild(remove);

            list.appendChild(row);
        });

        if (actions) { actions.hidden = state.files.length === 0; }
    }

    function setupUpload() {
        const area = $("#uploadArea");
        const input = $("#fileInput");
        const browse = $("#browseButton");
        if (!area || !input) { return; }

        area.addEventListener("dragover", function (event) {
            event.preventDefault();
            area.classList.add("dragover");
        });

        area.addEventListener("dragleave", function (event) {
            event.preventDefault();
            area.classList.remove("dragover");
        });

        area.addEventListener("drop", function (event) {
            event.preventDefault();
            area.classList.remove("dragover");
            if (state.running) { toast("Wait for the current analysis to finish.", "info"); return; }
            addFiles(event.dataTransfer.files);
        });

        area.addEventListener("click", function (event) {
            // The button and the label are the controls of the zone, so
            // a click on either of them is left to them.
            if (event.target.closest("button, label")) { return; }
            input.click();
        });

        if (browse) {
            browse.addEventListener("click", function (event) {
                event.stopPropagation();
                input.click();
            });
        }

        input.addEventListener("change", function () {
            addFiles(input.files);
            input.value = "";
        });

        const clear = $("#clearFilesButton");
        if (clear) {
            clear.addEventListener("click", function () {
                state.files = [];
                renderFiles();
                const errorBox = $("#fileErrors");
                if (errorBox) { errorBox.hidden = true; }
            });
        }

        const analyze = $("#analyzeButton");
        if (analyze) {
            analyze.addEventListener("click", function () { runAnalysis(); });
        }

        const cancel = $("#cancelButton");
        if (cancel) {
            cancel.addEventListener("click", function () {
                if (state.controller) { state.controller.abort(); }
            });
        }
    }

    /* ------------------------------------------------------------- analysis */
    function setStepState(index) {
        const list = $("#stepList");
        if (!list) { return; }
        $$("li", list).forEach(function (item, position) {
            item.classList.toggle("done", position < index);
            item.classList.toggle("active", position === index);
        });
    }

    function buildStepList() {
        const list = $("#stepList");
        if (!list) { return; }
        list.innerHTML = "";
        ANALYSIS_STEPS.forEach(function (step) {
            list.appendChild(make("li", null, step));
        });
    }

    function setProgress(percent, title, detail) {
        const bar = $("#progressBar");
        const fill = $("#progressFill");
        if (fill) { fill.style.width = percent + "%"; }
        if (bar) { bar.setAttribute("aria-valuenow", String(percent)); }
        if (title) { $("#progressTitle").textContent = title; }
        if (detail) { $("#progressDetail").textContent = detail; }
    }

    function runAnalysis() {
        if (state.running) { return; }
        if (state.files.length === 0) {
            toast("Add at least one file first.", "error");
            return;
        }

        const settings = readSettings();
        const client = new window.GeminiClient(settings.key, settings.model);
        const proxy = proxyTransport();
        const useLive = client.hasKey || Boolean(proxy);

        state.running = true;
        state.controller = new AbortController();

        const panel = $("#processingPanel");
        const uploadArea = $("#uploadArea");
        const actions = $("#uploadActions");
        const analyze = $("#analyzeButton");
        const cancel = $("#cancelButton");

        if (panel) { panel.hidden = false; }
        if (uploadArea) { uploadArea.style.display = "none"; }
        if (actions) { actions.hidden = true; }
        if (analyze) { analyze.disabled = true; }
        if (cancel) { cancel.hidden = false; }

        buildStepList();
        setStepState(0);
        setProgress(8, "Analysing your material", useLive
            ? "Sending files to " + (settings.key ? settings.model : "the EduVibe service")
            : "Building a demo lesson");

        const report = function (message) {
            const index = ANALYSIS_STEPS.findIndex(function (step) { return message.indexOf(step.split(" ")[0]) !== -1; });
            if (index === -1) {
                // A message that does not map to a step still deserves to be shown.
                const detail = $("#progressDetail");
                if (detail) { detail.textContent = message; }
                return;
            }
            setStepState(index);
            setProgress(Math.min(92, 8 + index * 18), "Analysing your material", message);
        };

        const finish = function (analysis) {
            state.running = false;
            state.analysis = analysis;
            if (!analysis.sourceName) {
                analysis.sourceName = state.files.length
                    ? state.files.map(function (file) { return file.name; }).join(", ")
                    : "Demo content";
            }
            setProgress(100, "Analysis complete", "Your lesson is ready");
            setStepState(ANALYSIS_STEPS.length);
            renderLearningStyle(analysis);

            if (panel) { panel.hidden = true; }
            if (uploadArea) { uploadArea.style.display = ""; }
            if (actions) { actions.hidden = false; }
            if (analyze) { analyze.disabled = false; }

            setTimeout(function () {
                renderResults(analysis);
                const results = $("#results");
                if (results) {
                    results.scrollIntoView({ behavior: "smooth", block: "start" });
                }
            }, 650);
        };

        const fail = function (error) {
            state.running = false;
            if (panel) { panel.hidden = true; }
            if (uploadArea) { uploadArea.style.display = ""; }
            if (actions) { actions.hidden = false; }
            if (analyze) { analyze.disabled = false; }

            if (error && error.name === "AbortError") {
                toast("Analysis cancelled.", "info");
                return;
            }
            toast("Live analysis failed: " + (error && error.message ? error.message : "unknown error") + ". Falling back to demo content.", "error");
            finish(JSON.parse(JSON.stringify(window.EduVibeDemo.analysis)));
        };

        if (!useLive) {
            let step = 0;
            const timer = setInterval(function () {
                step += 1;
                setStepState(Math.min(step, ANALYSIS_STEPS.length - 1));
                setProgress(Math.min(92, 10 + step * 16), "Analysing your material", ANALYSIS_STEPS[Math.min(step, ANALYSIS_STEPS.length - 1)]);
                if (step >= 4) {
                    clearInterval(timer);
                    finish(JSON.parse(JSON.stringify(window.EduVibeDemo.analysis)));
                }
            }, 420);
            return;
        }

        const run = proxy
            ? proxyAnalyze(client, proxy, report)
            : client.analyzeFiles(state.files, { signal: state.controller.signal, onStep: report });

        run.then(finish)
            .catch(fail);
    }

    function renderLearningStyle(analysis) {
        const section = $("#learningStyle");
        const grid = $("#styleGrid");
        if (!section || !grid) { return; }

        grid.innerHTML = "";
        const styles = [
            { id: "visual", label: "Visual", icon: "i-chart" },
            { id: "auditory", label: "Auditory", icon: "i-bulb" },
            { id: "kinesthetic", label: "Kinesthetic", icon: "i-user" }
        ];

        styles.forEach(function (style, position) {
            const value = analysis.styleScores[style.id] || 0;
            const card = make("div", "style-card");

            const head = make("div", "style-card-head");
            const label = make("span");
            label.appendChild(makeIcon(style.icon, 16));
            label.appendChild(document.createTextNode(" " + style.label));
            head.appendChild(label);
            head.appendChild(make("span", null, value + "%"));
            card.appendChild(head);

            const track = make("div", "style-track");
            const fill = make("div", "style-fill");
            track.appendChild(fill);
            card.appendChild(track);
            grid.appendChild(card);

            setTimeout(function () { fill.style.width = value + "%"; }, 120 * position);
        });

        section.hidden = false;
    }

    /* -------------------------------------------------------------- results */
    function renderResults(analysis) {
        const body = $("#resultsBody");
        const badge = $("#modeBadge");
        const subtitle = $("#resultsSubtitle");
        // Whatever is on screen is the current lesson, including a lesson
        // that was reopened from the library.
        state.analysis = analysis;
        if (!body) { return; }

        body.innerHTML = "";
        const source = analysis.source || "demo";
        badge.className = "mode-badge " + (source === "live" ? "live" : (source === "library" ? "library" : "demo"));
        badge.textContent = source === "live"
            ? "Live Gemini analysis"
            : (source === "library" ? "Saved lesson" : "Demo content");
        subtitle.textContent = source === "live"
            ? "Generated by " + analysis.model + " from your uploaded material"
            : (source === "library"
                ? "A lesson from your library, saved on " + (analysis.model || "an earlier session")
                : "A worked example - add a Gemini key in settings to analyse your own material");

        const grid = make("div", "result-grid");

        /* Main column */
        const main = make("div");

        const summaryCard = make("div", "result-card");
        const summaryHead = make("h3");
        summaryHead.appendChild(makeIcon("i-bulb", 20));
        summaryHead.appendChild(document.createTextNode(" Summary"));
        summaryCard.appendChild(summaryHead);
        summaryCard.appendChild(make("p", "result-summary", analysis.contentSummary));

        const stats = make("div", "stat-row");
        const statItems = [
            { value: analysis.difficultyLevel, label: "Difficulty" },
            { value: analysis.estimatedReadingTime + " min", label: "Study time" },
            { value: analysis.suggestedLearningStyle, label: "Presentation emphasis" },
            { value: String(analysis.assessmentQuestions.length), label: "Questions" }
        ];
        statItems.forEach(function (item) {
            const box = make("div", "stat-box");
            box.appendChild(make("span", "value", item.value));
            box.appendChild(make("span", "label", item.label));
            stats.appendChild(box);
        });
        summaryCard.appendChild(stats);
        main.appendChild(summaryCard);

        if (analysis.keyTopics.length > 0) {
            const topicsCard = make("div", "result-card");
            const head = make("h3");
            head.appendChild(makeIcon("i-sparkle", 20));
            head.appendChild(document.createTextNode(" Key topics"));
            topicsCard.appendChild(head);
            const list = make("ul", "topic-list");
            analysis.keyTopics.forEach(function (topic) { list.appendChild(make("li", "chip", topic)); });
            topicsCard.appendChild(list);
            main.appendChild(topicsCard);
        }

        if (analysis.learningPath.length > 0) {
            const pathCard = make("div", "result-card");
            const head = make("h3");
            head.appendChild(makeIcon("i-network", 20));
            head.appendChild(document.createTextNode(" Your learning path"));
            pathCard.appendChild(head);
            const list = make("ol", "path-list");
            analysis.learningPath.forEach(function (step) {
                const item = make("li", "path-item");
                item.appendChild(make("strong", null, step.title));
                if (step.description) { item.appendChild(make("p", null, step.description)); }
                list.appendChild(item);
            });
            pathCard.appendChild(list);

            const actions = make("div", "demo-actions");
            const start = make("button", "primary-button");
            start.type = "button";
            start.appendChild(makeIcon("i-play", 18));
            start.appendChild(document.createTextNode(" Start this path"));
            start.addEventListener("click", function () { startSession(); });
            actions.appendChild(start);
            pathCard.appendChild(actions);
            main.appendChild(pathCard);
        }

        if (analysis.assessmentQuestions.length > 0) {
            const quizCard = make("div", "result-card");
            const head = make("h3");
            head.appendChild(makeIcon("i-check", 20));
            head.appendChild(document.createTextNode(" Check your understanding"));
            quizCard.appendChild(head);
            quizCard.appendChild(buildQuiz(analysis.assessmentQuestions));
            main.appendChild(quizCard);
        }

        /* Side column */
        const side = make("div");

        if (analysis.learningObjectives.length > 0) {
            const card = make("div", "result-card");
            const head = make("h3");
            head.appendChild(makeIcon("i-cap", 20));
            head.appendChild(document.createTextNode(" Learning objectives"));
            card.appendChild(head);
            const list = make("ul");
            analysis.learningObjectives.forEach(function (objective) {
                const item = make("li", null, objective);
                item.style.marginBottom = "0.4rem";
                list.appendChild(item);
            });
            card.appendChild(list);
            side.appendChild(card);
        }

        if (analysis.realWorldApplications.length > 0) {
            const card = make("div", "result-card");
            const head = make("h3");
            head.appendChild(makeIcon("i-network", 20));
            head.appendChild(document.createTextNode(" Where this applies"));
            card.appendChild(head);
            const list = make("ul");
            analysis.realWorldApplications.forEach(function (item) {
                const entry = make("li", null, item);
                entry.style.marginBottom = "0.4rem";
                list.appendChild(entry);
            });
            card.appendChild(list);
            side.appendChild(card);
        }

        if (analysis.prerequisiteKnowledge.length > 0) {
            const card = make("div", "result-card");
            const head = make("h3");
            head.appendChild(makeIcon("i-alert", 20));
            head.appendChild(document.createTextNode(" Before you start"));
            card.appendChild(head);
            const list = make("ul");
            analysis.prerequisiteKnowledge.forEach(function (item) {
                const entry = make("li", null, item);
                entry.style.marginBottom = "0.4rem";
                list.appendChild(entry);
            });
            card.appendChild(list);
            side.appendChild(card);
        }

        if (analysis.interactiveElements.length > 0) {
            const card = make("div", "result-card");
            const head = make("h3");
            head.appendChild(makeIcon("i-sparkle", 20));
            head.appendChild(document.createTextNode(" Interactive elements"));
            card.appendChild(head);
            const list = make("ul");
            analysis.interactiveElements.forEach(function (item) {
                const entry = make("li", null, item);
                entry.style.marginBottom = "0.4rem";
                list.appendChild(entry);
            });
            card.appendChild(list);
            side.appendChild(card);
        }

        const actionCard = make("div", "result-card result-actions");
        const download = make("button", "secondary-button");
        download.type = "button";
        download.appendChild(makeIcon("i-download", 18));
        download.appendChild(document.createTextNode(" Download study notes"));
        download.addEventListener("click", function () { downloadMaterials(analysis); });
        actionCard.appendChild(download);

        const print = make("button", "secondary-button");
        print.type = "button";
        print.style.marginLeft = "0.6rem";
        print.appendChild(makeIcon("i-print", 18));
        print.appendChild(document.createTextNode(" Print lesson"));
        print.addEventListener("click", function () { window.print(); });
        actionCard.appendChild(print);

        const saveToLibrary = make("button", "secondary-button");
        saveToLibrary.type = "button";
        saveToLibrary.style.marginLeft = "0.6rem";
        saveToLibrary.appendChild(makeIcon("i-sparkle", 18));
        saveToLibrary.appendChild(document.createTextNode(" Save to library"));
        saveToLibrary.addEventListener("click", function () {
            if (window.EduVibeLibrary) { window.EduVibeLibrary.saveCurrent(serviceContext(), analysis); }
        });
        actionCard.appendChild(saveToLibrary);

        const again = make("button", "secondary-button");
        again.type = "button";
        again.style.marginLeft = "0.6rem";
        again.appendChild(makeIcon("i-refresh", 18));
        again.appendChild(document.createTextNode(" Analyse other files"));
        again.addEventListener("click", function () {
            state.files = [];
            renderFiles();
            $("#results").hidden = true;
            const navLesson = $("#navLessonLink");
            if (navLesson) { navLesson.hidden = true; }
            $("#upload").scrollIntoView({ behavior: "smooth", block: "start" });
        });
        actionCard.appendChild(again);
        side.appendChild(actionCard);

        grid.appendChild(main);
        grid.appendChild(side);
        body.appendChild(grid);

        // The lesson arrives in stages, so the reader watches it build
        // instead of meeting one wall of content.
        const cards = body.querySelectorAll(".result-card");
        Array.prototype.forEach.call(cards, function (card, index) {
            card.classList.add("reveal");
            card.style.animationDelay = (index * 90) + "ms";
        });

        $("#results").hidden = false;

        // Move the reading position onto the new lesson, so a keyboard user
        // and a screen reader both land on it instead of on the top of the page.
        const title = $("#resultsTitle");
        if (title) { title.focus({ preventScroll: true }); }

        // The lesson now exists, so the navigation offers a way back to it.
        const navLesson = $("#navLessonLink");
        if (navLesson) { navLesson.hidden = false; }
    }

    function buildQuiz(questions) {
        const wrapper = make("div", "quiz-block");

        const score = make("div", "quiz-score");
        const scoreText = make("span", null, "0 of " + questions.length + " correct");
        score.appendChild(scoreText);
        const reset = make("button", "secondary-button");
        reset.type = "button";
        reset.style.padding = "0.45rem 0.9rem";
        reset.textContent = "Retry";
        reset.addEventListener("click", function () {
            if (scoreText) { scoreText.textContent = "0 of " + questions.length + " correct"; }
            buildQuizInto(wrapper, questions, scoreText);
        });
        score.appendChild(reset);
        wrapper.appendChild(score);

        buildQuizInto(wrapper, questions, scoreText);
        return wrapper;
    }

    function buildQuizInto(wrapper, questions, scoreText) {
        const existing = $$(".quiz-question", wrapper);
        existing.forEach(function (node) { node.parentNode.removeChild(node); });

        let answered = 0;
        let correct = 0;

        questions.forEach(function (question, index) {
            const block = make("div", "quiz-question");
            block.appendChild(make("h4", null, question.question));

            const options = make("div", "quiz-options");
            question.options.forEach(function (option) {
                const button = make("button", "quiz-choice", option);
                button.type = "button";
                button.addEventListener("click", function () {
                    if (block.dataset.answered === "true") { return; }
                    block.dataset.answered = "true";
                    answered += 1;
                    const isCorrect = option === question.correctAnswer;
                    if (isCorrect) { correct += 1; }
                    $$(".quiz-choice", block).forEach(function (choice) {
                        choice.disabled = true;
                        if (choice.textContent === question.correctAnswer) { choice.classList.add("correct"); }
                    });
                    if (!isCorrect) { button.classList.add("incorrect"); }
                    if (question.explanation) {
                        const note = make("div", "quiz-explanation");
                        note.appendChild(make("strong", null, "Why: "));
                        note.appendChild(document.createTextNode(question.explanation));
                        block.appendChild(note);
                    }
                    if (scoreText) { scoreText.textContent = correct + " of " + questions.length + " correct"; }
                    recordAnswer(question, index, isCorrect);
                    saveProgress(correct, questions.length);
                });
                options.appendChild(button);
            });

            block.appendChild(options);
            wrapper.appendChild(block);
        });
    }

    function startSession() {
        const progress = loadProgress();
        progress.sessions = (progress.sessions || 0) + 1;
        progress.last = new Date().toISOString();
        saveStorage(STORAGE_PROGRESS, progress);
        scheduleSync();
        toast("Session started. Progress is saved on this device.", "success");
        const first = $(".path-item");
        if (first) { first.scrollIntoView({ behavior: "smooth", block: "center" }); }
    }

    // Records one answer with a timestamp so that the service can keep the
    // most recent answer for each question when two devices merge.
    function recordAnswer(question, index, isCorrect) {
        const progress = loadProgress();
        progress.answered = progress.answered || {};
        progress.answered[String(question.id || index + 1)] = {
            correct: isCorrect,
            at: new Date().toISOString()
        };
        saveStorage(STORAGE_PROGRESS, progress);
    }

    function saveProgress(correct, total) {
        const progress = loadProgress();
        progress.best = Math.max(progress.best || 0, Math.round((correct / Math.max(total, 1)) * 100));
        saveStorage(STORAGE_PROGRESS, progress);
        scheduleSync();
    }

    function loadProgress() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_PROGRESS) || "{}") || {};
        } catch (error) {
            return {};
        }
    }

    function saveStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            // Storage can be unavailable in private browsing; progress is optional.
        }
    }

    function downloadMaterials(analysis) {
        downloadAnalysis(analysis, analysis.source === "live" ? analysis.model : "EduVibe demo content");
    }

    function downloadAnalysis(analysis, model) {
        const lines = [];
        lines.push("# EduVibe study notes");
        lines.push("");
        lines.push("Source: " + (model || "EduVibe demo content"));
        lines.push("Difficulty: " + analysis.difficultyLevel);
        lines.push("Estimated study time: " + analysis.estimatedReadingTime + " minutes");
        lines.push("");
        lines.push("## Summary");
        lines.push("");
        lines.push(analysis.contentSummary);
        lines.push("");
        lines.push("## Key topics");
        lines.push("");
        analysis.keyTopics.forEach(function (topic) { lines.push("- " + topic); });
        lines.push("");
        lines.push("## Learning objectives");
        lines.push("");
        analysis.learningObjectives.forEach(function (item) { lines.push("- " + item); });
        lines.push("");
        lines.push("## Learning path");
        lines.push("");
        analysis.learningPath.forEach(function (step, index) {
            lines.push((index + 1) + ". **" + step.title + "** - " + step.description);
        });
        lines.push("");
        lines.push("## Self test");
        lines.push("");
        analysis.assessmentQuestions.forEach(function (question, index) {
            lines.push((index + 1) + ". " + question.question);
            question.options.forEach(function (option) { lines.push("   - " + option); });
            lines.push("");
            lines.push("   Answer: " + question.correctAnswer);
            if (question.explanation) { lines.push("   Why: " + question.explanation); }
            lines.push("");
        });
        if (analysis.realWorldApplications.length > 0) {
            lines.push("## Real world applications");
            lines.push("");
            analysis.realWorldApplications.forEach(function (item) { lines.push("- " + item); });
            lines.push("");
        }
        if (analysis.prerequisiteKnowledge.length > 0) {
            lines.push("## Prerequisites");
            lines.push("");
            analysis.prerequisiteKnowledge.forEach(function (item) { lines.push("- " + item); });
            lines.push("");
        }
        lines.push("---");
        lines.push("Generated by EduVibe - AI-Powered Multimodal Learning Platform");
        lines.push("Copyright (c) 2026 Cavin Otieno");

        const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = make("a");
        link.href = url;
        link.download = "eduvibe-study-notes.md";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        toast("Study notes downloaded.", "success");
    }

    /* ------------------------------------------------------------ demo tabs */
    function setupDemoTabs() {
        const tabs = $$(".demo-tab");
        if (tabs.length === 0) { return; }

        function select(index) {
            tabs.forEach(function (tab, position) {
                const active = position === index;
                tab.classList.toggle("active", active);
                tab.setAttribute("aria-selected", active ? "true" : "false");
                tab.setAttribute("tabindex", active ? "0" : "-1");
                const panel = document.getElementById(tab.getAttribute("aria-controls"));
                if (panel) {
                    panel.hidden = !active;
                    panel.classList.toggle("active", active);
                }
            });
        }

        tabs.forEach(function (tab, index) {
            tab.addEventListener("click", function () { select(index); });
            tab.addEventListener("keydown", function (event) {
                let next = index;
                if (event.key === "ArrowRight") { next = (index + 1) % tabs.length; }
                else if (event.key === "ArrowLeft") { next = (index - 1 + tabs.length) % tabs.length; }
                else if (event.key === "Home") { next = 0; }
                else if (event.key === "End") { next = tabs.length - 1; }
                else { return; }
                event.preventDefault();
                select(next);
                tabs[next].focus();
            });
        });
    }

    /* ------------------------------------------------------------- lifecycle */
    /* -------------------------------------------------------------- service */

    // The transport policy. A key the visitor supplies always wins, the
    // service proxy is the fallback when the deployment offers one, and the
    // bundled demo content is the last resort.
    function proxyTransport() {
        if (!state.service || !state.service.configured) { return null; }
        if (!state.serviceInfo || !state.serviceInfo.proxyAvailable) { return null; }
        return state.service;
    }

    // Sends the request through the service so the visitor never handles a
    // key. The body is the one the direct transport would send, which keeps
    // the two paths identical.
    async function proxyAnalyze(client, service, report) {
        report("Preparing the request");
        const request = await client.buildRequestBody(state.files);
        report("Sending the material to Gemini");
        const result = await service.analyze(request.body, client.candidateModels());
        report("Building your lesson");
        const analysis = client.buildAnalysis(result.response, request.textLength);
        analysis.model = result.model;
        return analysis;
    }

    async function loadRuntimeConfig() {
        try {
            const response = await fetch("config.json", { cache: "no-store" });
            if (!response.ok) { return null; }
            return await response.json();
        } catch (error) {
            return null;
        }
    }

    async function bootstrapService() {
        if (!window.EduVibeService) { return; }

        const service = new window.EduVibeService();
        let url = window.EduVibeSession ? window.EduVibeSession.readServiceUrl() : "";

        if (!url && window.EDUVIBE_CONFIG && window.EDUVIBE_CONFIG.serviceUrl) {
            url = window.EDUVIBE_CONFIG.serviceUrl;
        }

        if (!url) {
            const runtime = await loadRuntimeConfig();
            if (runtime && runtime.serviceUrl) { url = runtime.serviceUrl; }
        }

        if (url) {
            service.setBaseUrl(url);
            try {
                state.serviceInfo = await service.loadConfig();
            } catch (error) {
                state.serviceInfo = null;
            }
        }

        const token = window.EduVibeSession ? window.EduVibeSession.readToken() : "";
        if (token && service.configured) {
            service.setToken(token);
            try {
                state.user = await service.me();
            } catch (error) {
                service.setToken("");
            }
        }

        state.service = service;
    }

    // The service merges the local record with the stored one and returns
    // the result, so the merge rule lives in one place.
    async function syncProgress() {
        if (!state.service || !state.service.signedIn) { return; }
        try {
            const merged = await state.service.saveProgress(loadProgress());
            if (merged) { saveStorage(STORAGE_PROGRESS, merged); }
        } catch (error) {
            // Synchronisation is a convenience and never blocks a lesson.
        }
    }

    function scheduleSync() {
        if (!state.service || !state.service.signedIn) { return; }
        if (state.syncTimer) { clearTimeout(state.syncTimer); }
        state.syncTimer = setTimeout(function () { syncProgress(); }, 1500);
    }

    function serviceContext() {
        return {
            service: state.service,
            user: state.user,
            toast: toast,
            getAnalysis: function () { return state.analysis; },
            renderResults: renderResults,
            downloadAnalysis: downloadAnalysis,
            onSignedIn: async function (user) {
                state.user = user;
                await syncProgress();
                if (window.EduVibeLibrary) { await window.EduVibeLibrary.refresh(serviceContext()); }
            },
            onSignedOut: async function () {
                state.user = null;
                if (window.EduVibeLibrary) { await window.EduVibeLibrary.refresh(serviceContext()); }
            }
        };
    }

    // Re-reads the service address after the visitor changes it in the
    // settings dialog.
    async function restartService() {
        state.service = null;
        state.serviceInfo = null;
        state.user = null;
        await startService();
    }

    async function startService() {
        await bootstrapService();
        syncDemoNotice();
        const context = serviceContext();
        if (window.EduVibeAccount) { window.EduVibeAccount.init(context); }
        if (window.EduVibeLibrary) { window.EduVibeLibrary.init(context); }
        if (window.EduVibeClassroom) { window.EduVibeClassroom.init(context); }
        if (state.user) {
            await syncProgress();
            if (window.EduVibeLibrary) { await window.EduVibeLibrary.refresh(context); }
        }
    }

    function registerServiceWorker() {
        if (!("serviceWorker" in navigator)) { return; }
        if (window.location.protocol !== "http:" && window.location.protocol !== "https:") { return; }
        navigator.serviceWorker.register("sw.js").catch(function (error) {
            console.warn("Service worker registration failed:", error);
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        setupNav();
        setupSettings();
        setupUpload();
        setupDemoTabs();
        renderFiles();
        registerServiceWorker();
        syncDemoNotice();
        startService();
    });

    window.EduVibe = {
        toast: toast,
        renderResults: renderResults,
        getAnalysis: function () { return state.analysis; }
    };
})();
