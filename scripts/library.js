// EduVibe - lesson library
// Author: Cavin Otieno (OumaCavin)
//
// The library keeps the analyses a learner wants to come back to. Entries
// live on the account so they follow the learner between devices.

(function () {
    "use strict";

    let items = [];
    let query = "";
    let wired = false;

    function make(tag, className, text) {
        const node = document.createElement(tag);
        if (className) { node.className = className; }
        if (text !== undefined && text !== null) { node.textContent = text; }
        return node;
    }

    function matches(item) {
        if (!query) { return true; }
        const haystack = [item.title, item.summary, item.sourceName].join(" ").toLowerCase();
        return haystack.indexOf(query.toLowerCase()) !== -1;
    }

    function visible() {
        return items.filter(matches);
    }

    function render(context) {
        const list = document.getElementById("libraryList");
        const empty = document.getElementById("libraryEmpty");
        if (!list) { return; }

        list.innerHTML = "";
        const rows = visible();

        if (empty) {
            empty.hidden = rows.length > 0;
            if (rows.length === 0) {
                empty.textContent = items.length === 0
                    ? "No saved lessons yet. Analyse a file and save the lesson to keep it here."
                    : "No saved lesson matches that search.";
            }
        }

        rows.forEach(function (item) {
            const row = make("div", "library-item");

            const main = make("div", "library-item-main");
            main.appendChild(make("h4", null, item.title || "Untitled lesson"));
            if (item.summary) { main.appendChild(make("p", "library-item-summary", item.summary)); }
            const meta = make("p", "library-item-meta");
            meta.textContent = [item.sourceName, item.model, formatDate(item.createdAt)].filter(Boolean).join(" - ");
            main.appendChild(meta);
            row.appendChild(main);

            const actions = make("div", "library-item-actions");

            const open = make("button", "secondary-button", "Open");
            open.type = "button";
            open.addEventListener("click", function () {
                const analysis = Object.assign({}, item.analysis, { source: "library", model: item.model });
                context.renderResults(analysis);
                context.toast("Opened a saved lesson.", "success");
            });
            actions.appendChild(open);

            const download = make("button", "secondary-button", "Export");
            download.type = "button";
            download.addEventListener("click", function () { context.downloadAnalysis(item.analysis, item.model); });
            actions.appendChild(download);

            const remove = make("button", "secondary-button", "Delete");
            remove.type = "button";
            remove.addEventListener("click", async function () {
                try {
                    await context.service.deleteLibrary(item.id);
                    items = items.filter(function (candidate) { return candidate.id !== item.id; });
                    render(context);
                    context.toast("Removed from the library.", "info");
                } catch (error) {
                    context.toast(error.message, "error");
                }
            });
            actions.appendChild(remove);

            row.appendChild(actions);
            list.appendChild(row);
        });
    }

    function formatDate(value) {
        if (!value) { return ""; }
        const date = new Date(value);
        if (isNaN(date.getTime())) { return ""; }
        return date.toISOString().slice(0, 10);
    }

    async function refresh(context) {
        if (!context.service.configured || !context.service.signedIn) {
            items = [];
            render(context);
            return;
        }
        try {
            items = await context.service.listLibrary();
            render(context);
        } catch (error) {
            items = [];
            render(context);
        }
    }

    async function saveCurrent(context, analysis) {
        if (!analysis) {
            context.toast("Analyse a file first, then save the lesson.", "error");
            return;
        }
        if (!context.service.configured || !context.service.signedIn) {
            context.toast("Sign in to keep lessons in the library.", "error");
            return;
        }
        try {
            await context.service.saveLibrary({
                title: analysis.contentSummary ? analysis.contentSummary.slice(0, 80) : "Lesson",
                summary: analysis.contentSummary || "",
                sourceName: analysis.sourceName || "",
                model: analysis.model || "",
                analysis: analysis
            });
            await refresh(context);
            context.toast("Saved to your library.", "success");
        } catch (error) {
            context.toast(error.message, "error");
        }
    }

    function init(context) {
        const search = document.getElementById("librarySearch");
        const saveButton = document.getElementById("librarySaveCurrent");

        if (wired) { return; }
        wired = true;

        if (search) {
            search.addEventListener("input", function () {
                query = search.value.trim();
                render(context);
            });
        }

        if (saveButton) {
            saveButton.addEventListener("click", function () { saveCurrent(context, context.getAnalysis()); });
        }

        render(context);
    }

    window.EduVibeLibrary = {
        init: init,
        refresh: refresh,
        saveCurrent: saveCurrent,
        render: render
    };
})();
