// EduVibe - deployment verification and screenshot capture
// Author: Cavin Otieno (OumaCavin)
//
// Opens a published deployment in a real browser, checks that it loads and
// behaves the way the repository describes, and captures the screenshot
// gallery from the live address.
//
// Usage:
//
//   node service/test/deployment-check.js [baseUrl] [outputDirectory] [serviceUrl]
//
// The base address defaults to the canonical GitHub Pages deployment, the
// output directory to docs/screenshots and the service address to none. When
// a service address is given the browser is pointed at it, so the account,
// library and classroom surfaces are captured against a working service.
//
// The script exits with a non zero status when a check fails.

import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { launchBrowser } from "./browser.js";

const DEFAULT_URL = "https://oumacavin.github.io/eduvibe-ai-learning-platform/";
const DEFAULT_OUTPUT = "docs/screenshots";

const baseUrl = (process.argv[2] || DEFAULT_URL).replace(/\/*$/, "/");
const outputDirectory = resolve(process.argv[3] || DEFAULT_OUTPUT);
const serviceUrl = process.argv[4] || "";

const results = { passed: 0, failed: 0 };
const captured = [];

function check(name, condition, detail) {
    if (condition) {
        results.passed += 1;
        console.log("  ok   " + name);
        return true;
    }
    results.failed += 1;
    console.log("  FAIL " + name + (detail ? " -> " + detail : ""));
    return false;
}

async function capture(page, name) {
    const file = join(outputDirectory, name);
    await page.screenshot({ path: file });
    captured.push(name);
    console.log("  shot " + name);
}

async function captureFull(page, name) {
    const file = join(outputDirectory, name);
    await page.screenshot({ path: file, fullPage: true });
    captured.push(name);
    console.log("  shot " + name);
}

// Scrolls an element into view and waits for the scroll to settle.
async function reveal(page, selector) {
    await page.evaluate(function (target) {
        const node = document.querySelector(target);
        if (node) { node.scrollIntoView({ block: "center" }); }
    }, selector);
    await page.waitForTimeout(600);
}

async function main() {
    await mkdir(outputDirectory, { recursive: true });

    const browser = await launchBrowser();
    const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1
    });
    const page = await context.newPage();

    const scriptErrors = [];
    const failedRequests = [];
    page.on("pageerror", function (error) { scriptErrors.push(String(error)); });
    page.on("console", function (message) {
        if (message.type() === "error") { scriptErrors.push("console: " + message.text()); }
    });
    page.on("requestfailed", function (request) {
        failedRequests.push(request.url());
    });

    console.log("\nDeployment checks against " + baseUrl);

    const response = await page.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
    check("the deployment answers with HTTP 200", response && response.status() === 200,
        response ? String(response.status()) : "no response");

    await page.waitForLoadState("networkidle", { timeout: 30000 }).catch(function () { });
    await page.waitForTimeout(800);

    const surface = await page.evaluate(function () {
        const ids = ["upload", "features", "workflow", "demo", "library", "classroom", "architecture", "results"];
        const missing = ids.filter(function (id) { return !document.getElementById(id); });
        return {
            title: document.title,
            heading: (document.querySelector("h1") || {}).textContent || "",
            missingSections: missing,
            hasAccountButton: !!document.getElementById("accountNavButton"),
            hasSettingsButton: document.querySelectorAll("[data-open-settings]").length > 0,
            manifest: !!document.querySelector('link[rel="manifest"]'),
            skipLink: !!document.querySelector(".skip-link"),
            resultsBeforeFooter: (function () {
                const results = document.getElementById("results");
                const footer = document.querySelector("footer");
                if (!results || !footer) { return false; }
                return !!(results.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING);
            })()
        };
    });

    check("the page carries the EduVibe title", /EduVibe/.test(surface.title), surface.title);
    check("the hero heading is rendered", surface.heading.length > 0, surface.heading);
    check("every documented section is present", surface.missingSections.length === 0, surface.missingSections.join(", "));
    check("the account entry is in the navigation", surface.hasAccountButton);
    check("the settings entry is available", surface.hasSettingsButton);
    check("the web app manifest is linked", surface.manifest);
    check("the skip link is present", surface.skipLink);
    check("the lesson region sits before the footer", surface.resultsBeforeFooter);

    const serviceWorker = await page.evaluate(function () {
        return "serviceWorker" in navigator;
    });
    check("the service worker is supported", serviceWorker);

    await capture(page, "01-landing-hero.png");
    await captureFull(page, "02-landing-full-page.png");

    // The upload surface, with the demo notice that explains the fallback.
    await reveal(page, "#upload");
    await capture(page, "03-upload-section.png");

    await page.setInputFiles("#fileInput", {
        name: "photosynthesis-notes.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("Photosynthesis explains how plants turn light into chemical energy.")
    });
    await page.waitForTimeout(400);
    await capture(page, "04-file-selected.png");

    await page.click("#analyzeButton");
    await page.waitForTimeout(700);
    await capture(page, "05-analysing-progress.png");

    await page.waitForSelector("#results:not([hidden])", { timeout: 30000 });
    await page.waitForTimeout(1600);

    const lesson = await page.evaluate(function () {
        const active = document.activeElement;
        return {
            cards: document.querySelectorAll("#resultsBody .result-card").length,
            questions: document.querySelectorAll("#resultsBody .quiz-question").length,
            focusId: active ? active.id : "",
            navLessonVisible: (function () {
                const link = document.getElementById("navLessonLink");
                return !!link && !link.hidden;
            })(),
            emphasisVisible: !document.getElementById("learningStyle").hidden
        };
    });

    check("the lesson renders its cards", lesson.cards >= 5, String(lesson.cards));
    check("the lesson carries quiz questions", lesson.questions >= 1, String(lesson.questions));
    check("the reading position moves onto the lesson", lesson.focusId === "resultsTitle", lesson.focusId);
    check("the navigation offers the generated lesson", lesson.navLessonVisible);
    check("the presentation emphasis is shown", lesson.emphasisVisible);

    await reveal(page, "#learningStyle");
    await capture(page, "06-learning-emphasis.png");

    await page.evaluate(function () {
        const node = document.getElementById("results");
        if (node) { node.scrollIntoView({ block: "start" }); }
    });
    await page.waitForTimeout(500);
    await capture(page, "07-results-summary.png");

    await reveal(page, ".result-grid");
    await page.evaluate(function () {
        const cards = document.querySelectorAll("#resultsBody .result-card");
        if (cards[2]) { cards[2].scrollIntoView({ block: "center" }); }
    });
    await page.waitForTimeout(500);
    await capture(page, "08-results-learning-path.png");

    // Answer the first question wrongly, then the second one, so the gallery
    // shows both the marked wrong answer and the explanation.
    const firstChoices = page.locator("#resultsBody .quiz-question").first().locator(".quiz-choice");
    const firstCount = await firstChoices.count();
    check("the first quiz question offers answers", firstCount > 1, String(firstCount));
    if (firstCount > 1) {
        await firstChoices.first().click();
        await page.waitForTimeout(600);
        await capture(page, "09-results-quiz-wrong.png");
    }

    const secondChoices = page.locator("#resultsBody .quiz-question").nth(1).locator(".quiz-choice");
    const secondCount = await secondChoices.count();
    if (secondCount > 1) {
        await secondChoices.nth(1).click();
        await page.waitForTimeout(600);
        await capture(page, "10-results-quiz-correct.png");
    }

    await reveal(page, "#resultsBody");
    await page.evaluate(function () {
        const headings = [...document.querySelectorAll("#resultsBody h3")];
        const target = headings.find(function (h) { return /applies/i.test(h.textContent); });
        if (target) { target.scrollIntoView({ block: "center" }); }
    });
    await page.waitForTimeout(500);
    await capture(page, "11-results-applications.png");

    // The dialogs.
    await page.evaluate(function () { window.scrollTo(0, 0); });
    await page.waitForTimeout(400);
    await page.click("[data-open-settings]");
    await page.waitForSelector("#settingsModal:not([hidden])");
    await page.waitForTimeout(500);
    await capture(page, "12-settings-dialog.png");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);

    await page.click("#accountNavButton");
    await page.waitForSelector("#accountModal:not([hidden])");
    await page.waitForTimeout(500);
    await capture(page, "13-account-dialog.png");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);

    // The library and the classrooms.
    await reveal(page, "#library");
    await capture(page, "14-library-section.png");
    await reveal(page, "#classroom");
    await capture(page, "15-classrooms-section.png");

    // The print study sheet.
    await page.emulateMedia({ media: "print" });
    await page.waitForTimeout(400);
    const printState = await page.evaluate(function () {
        const hidden = function (selector) {
            const node = document.querySelector(selector);
            if (!node) { return true; }
            return getComputedStyle(node).display === "none";
        };
        return {
            header: hidden("header"),
            footer: hidden("footer"),
            main: hidden("main"),
            results: !hidden("#results"),
            actions: hidden(".result-actions")
        };
    });
    check("the print view keeps only the lesson",
        printState.header && printState.footer && printState.main && printState.results && printState.actions,
        JSON.stringify(printState));
    await capture(page, "21-print-study-sheet.png");
    await page.emulateMedia({ media: "screen" });

    check("the page raised no script errors", scriptErrors.length === 0, scriptErrors.join(" | "));
    check("no request failed", failedRequests.length === 0, failedRequests.slice(0, 4).join(" | "));

    await context.close();

    // The demo page and the dark theme.
    const darkContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: "dark" });
    const darkPage = await darkContext.newPage();
    await darkPage.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
    await darkPage.waitForTimeout(1200);
    await capture(darkPage, "17-dark-mode-landing.png");
    await darkPage.goto(baseUrl + "demo.html", { waitUntil: "domcontentloaded", timeout: 60000 });
    await darkPage.waitForTimeout(1200);
    await captureFull(darkPage, "16-demo-page.png");

    // The interactive tabs of the sample lesson.
    const quizTab = await darkPage.locator("#tab-quiz").count();
    if (quizTab) {
        await darkPage.click("#tab-quiz");
        await darkPage.waitForTimeout(700);
        await capture(darkPage, "23-demo-interactive-quiz.png");
    }
    await darkContext.close();

    // The small screen layouts.
    const mobileContext = await browser.newContext({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        deviceScaleFactor: 2
    });
    const mobilePage = await mobileContext.newPage();
    await mobilePage.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
    await mobilePage.waitForTimeout(1200);
    await capture(mobilePage, "18-mobile-landing.png");

    await mobilePage.click("#nav-toggle");
    await mobilePage.waitForTimeout(500);
    await capture(mobilePage, "19-mobile-navigation.png");

    await mobilePage.keyboard.press("Escape");
    await mobilePage.evaluate(function () { window.scrollTo(0, 0); });
    await mobilePage.waitForTimeout(300);
    await mobilePage.evaluate(function () {
        const node = document.getElementById("upload");
        if (node) { node.scrollIntoView({ block: "start" }); }
    });
    await mobilePage.waitForTimeout(600);
    await capture(mobilePage, "20-mobile-upload.png");
    await mobileContext.close();

    // The custom error page and the offline shell.
    const errorContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const errorPage = await errorContext.newPage();
    await errorPage.goto(baseUrl + "a-page-that-does-not-exist", { waitUntil: "domcontentloaded", timeout: 60000 });
    await errorPage.waitForTimeout(900);
    await capture(errorPage, "24-custom-404-page.png");

    // The service worker keeps the shell available without a network.
    await errorPage.goto(baseUrl, { waitUntil: "networkidle", timeout: 60000 });
    await errorPage.waitForTimeout(2000);
    await errorContext.setOffline(true);
    await errorPage.reload({ waitUntil: "domcontentloaded", timeout: 60000 }).catch(function () { });
    await errorPage.waitForTimeout(1200);
    const offline = await errorPage.evaluate(function () {
        return (document.querySelector("h1") || {}).textContent || "";
    });
    check("the cached shell is served while offline", offline.length > 0, offline);
    await capture(errorPage, "25-offline-shell.png");
    await errorContext.close();

    // The published address itself.
    const addressContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const addressPage = await addressContext.newPage();
    await addressPage.goto(baseUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
    await addressPage.waitForTimeout(1000);
    await capture(addressPage, "22-deployment-address.png");
    await addressContext.close();

    await browser.close();

    console.log("\n" + results.passed + " passed, " + results.failed + " failed");
    console.log(captured.length + " captures written to " + outputDirectory);
    process.exit(results.failed > 0 ? 1 : 0);
}

await main();