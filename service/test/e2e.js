// EduVibe - end to end check of the service surfaces
// Author: Cavin Otieno (OumaCavin)
//
// Runs the static site and the service on loopback, drives them with a real
// browser and checks the account, the lesson library, the classrooms and the
// progress sync end to end.
//
// Playwright is not a project dependency, so this file is a separate script
// rather than part of "npm test":
//
//   npm install -g playwright
//   npx playwright install chromium
//   node service/test/e2e.js
//
// The script exits with a non zero status when a check fails.

import { createServer } from "node:http";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createNodeServer } from "../src/node-server.js";
import { launchBrowser } from "./browser.js";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const ROOT = resolve(HERE, "..", "..");

const MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".ico": "image/x-icon",
    ".webmanifest": "application/manifest+json",
    ".txt": "text/plain; charset=utf-8",
    ".xml": "application/xml; charset=utf-8"
};

const results = { passed: 0, failed: 0 };

function check(name, condition, detail) {
    if (condition) {
        results.passed += 1;
        console.log("  ok   " + name);
        return;
    }
    results.failed += 1;
    console.log("  FAIL " + name + (detail ? " -> " + detail : ""));
}

function startStaticServer() {
    const server = createServer(async function (request, response) {
        const requested = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
        let file = join(ROOT, requested === "/" ? "index.html" : requested);
        if (!file.startsWith(ROOT)) {
            response.writeHead(403).end();
            return;
        }
        if (!existsSync(file)) {
            response.writeHead(404).end("not found");
            return;
        }
        // The check owns the service configuration. The repository
        // configuration points at a published service, and the loopback origin
        // is not on its allow list, so the first phase would fail before it
        // starts.
        if (requested === "/config.json") {
            response.writeHead(200, { "Content-Type": MIME[".json"] });
            response.end(JSON.stringify({
                serviceUrl: "",
                serviceNote: "The check runs without a service.",
                author: "Cavin Otieno (OumaCavin)"
            }));
            return;
        }
        const body = await readFile(file);
        response.writeHead(200, { "Content-Type": MIME[extname(file)] || "application/octet-stream" });
        response.end(body);
    });
    return new Promise(function (resolvePromise) {
        server.listen(0, "127.0.0.1", function () { resolvePromise(server); });
    });
}

function portOf(server) {
    return server.address().port;
}

async function main() {
    const dataDirectory = await mkdtemp(join(tmpdir(), "eduvibe-e2e-"));
    const service = createNodeServer({
        filePath: join(dataDirectory, "eduvibe.json"),
        allowedOrigins: ["*"]
    });
    const servicePort = await service.listen(0);
    const serviceUrl = "http://127.0.0.1:" + servicePort;

    const staticServer = await startStaticServer();
    const siteUrl = "http://127.0.0.1:" + portOf(staticServer) + "/index.html";

    const browser = await launchBrowser();
    const consoleErrors = [];

    try {
        const context = await browser.newContext();
        const page = await context.newPage();
        page.on("pageerror", function (error) { consoleErrors.push(String(error)); });

        console.log("\nBrowser checks against " + siteUrl);

        // The page loads and the new surfaces are present.
        await page.goto(siteUrl, { waitUntil: "domcontentloaded" });
        check("the library section exists", await page.locator("#library").count() === 1);
        check("the classroom section exists", await page.locator("#classroom").count() === 1);
        check("the account dialog exists", await page.locator("#accountModal").count() === 1);
        check("the nav has an account button", await page.locator("#accountNavButton").count() === 1);

        // Without a service the account dialog says so and the visitor is a guest.
        await page.click("#accountNavButton");
        await page.waitForSelector("#accountModal:not([hidden])");
        check("the account dialog opens", await page.locator("#accountModal:not([hidden])").count() === 1);
        check("the guest state is shown", (await page.textContent("#accountNavState")).trim() === "Guest");
        await page.keyboard.press("Escape");
        check("the account dialog closes on Escape", await page.locator("#accountModal[hidden]").count() === 1);

        // Point the browser at the service.
        await page.evaluate(function (url) {
            localStorage.setItem("eduvibe_service_url", url);
        }, serviceUrl);
        await page.reload({ waitUntil: "domcontentloaded" });
        await page.waitForFunction(function () {
            return document.getElementById("accountNavState") !== null;
        });

        // Register an account.
        await page.click("#accountNavButton");
        await page.fill("#accountEmail", "teacher@example.com");
        await page.fill("#accountPassword", "correct horse battery");
        await page.fill("#accountDisplayName", "Ms Otieno");
        await page.click("#accountRegisterButton");
        await page.waitForFunction(function () {
            const label = document.getElementById("accountNavState");
            return label && label.textContent.trim() === "Ms Otieno";
        }, null, { timeout: 10000 });
        check("the account registers", (await page.textContent("#accountNavState")).trim() === "Ms Otieno");
        check("the token is stored", await page.evaluate(function () {
            return Boolean(localStorage.getItem("eduvibe_token"));
        }));
        check("the dialog closes after signing in", await page.locator("#accountModal[hidden]").count() === 1);

        // Run the demo lesson, then save it to the library.
        await page.setInputFiles("#fileInput", {
            name: "lesson.txt",
            mimeType: "text/plain",
            buffer: Buffer.from("Photosynthesis explains how plants turn light into food.")
        });
        await page.click("#analyzeButton");
        await page.waitForSelector("#results:not([hidden])", { timeout: 20000 });
        // The lesson scrolls itself into view and moves the reading position
        // onto its heading, so let that settle before clicking anything.
        await page.waitForTimeout(800);
        check("a lesson is produced", await page.locator("#resultsBody .result-card").count() > 0);

        await page.click("#librarySaveCurrent");
        await page.waitForSelector(".library-item", { timeout: 10000 });
        check("the lesson is saved to the library", await page.locator(".library-item").count() === 1);

        // The library survives a reload because it lives on the account.
        await page.reload({ waitUntil: "domcontentloaded" });
        await page.waitForSelector(".library-item", { timeout: 10000 });
        check("the library persists across a reload", await page.locator(".library-item").count() === 1);

        // A classroom, a learner and a roster.
        await page.fill("#classroomName", "Biology 101");
        await page.click("#classroomCreate");
        await page.waitForSelector("#classroomCode:not(:empty)", { timeout: 10000 });
        const code = (await page.textContent("#classroomCode")).trim();
        check("a classroom code is six characters", code.length === 6, code);
        // The roster is fetched over the network, so it arrives a moment after
        // the code. Wait for it rather than racing the request.
        await page.waitForSelector("#classroomRoster .roster-table", { timeout: 10000 }).catch(function () { });
        check("the roster table is rendered", await page.locator("#classroomRoster .roster-table").count() === 1);

        const learnerContext = await browser.newContext();
        const learner = await learnerContext.newPage();
        await learner.goto(siteUrl, { waitUntil: "domcontentloaded" });
        await learner.evaluate(function (url) {
            localStorage.setItem("eduvibe_service_url", url);
        }, serviceUrl);
        await learner.reload({ waitUntil: "domcontentloaded" });
        await learner.click("#accountNavButton");
        await learner.fill("#accountEmail", "learner@example.com");
        await learner.fill("#accountPassword", "correct horse battery");
        await learner.fill("#accountDisplayName", "Amina");
        await learner.click("#accountRegisterButton");
        await learner.waitForFunction(function () {
            const label = document.getElementById("accountNavState");
            return label && label.textContent.trim() === "Amina";
        }, null, { timeout: 10000 });
        check("a second account registers", (await learner.textContent("#accountNavState")).trim() === "Amina");
        check("the learner dialog closes", await learner.locator("#accountModal[hidden]").count() === 1);

        await learner.fill("#classroomJoinCode", code);
        await learner.click("#classroomJoin");
        await learner.waitForSelector("#classroomJoined:not([hidden])", { timeout: 10000 });
        check("the learner joins the classroom", await learner.locator("#classroomJoined:not([hidden])").count() === 1);

        // The teacher refreshes the roster and sees the learner.
        await page.click("#classroomRefresh");
        await page.waitForFunction(function () {
            const roster = document.getElementById("classroomRoster");
            return roster && roster.textContent.indexOf("Amina") !== -1;
        }, null, { timeout: 10000 });
        const rosterText = await page.textContent("#classroomRoster");
        check("the roster lists the learner", rosterText.indexOf("Amina") !== -1, rosterText);
        check("the roster lists the teacher", rosterText.indexOf("Ms Otieno") !== -1, rosterText);

        // The progress of the learner reaches the service.
        const progress = await learner.evaluate(async function (url) {
            const token = localStorage.getItem("eduvibe_token");
            const response = await fetch(url + "/api/progress", {
                headers: { Authorization: "Bearer " + token }
            });
            if (!response.ok) { return null; }
            return response.json();
        }, serviceUrl);
        check("the learner progress is stored on the service", Boolean(progress && progress.progress));

        // The service refuses a request with no token.
        const unauthorised = await fetch(serviceUrl + "/api/library");
        check("the service refuses an anonymous request", unauthorised.status === 401 || unauthorised.status === 403);

        check("the page raised no script errors", consoleErrors.length === 0, consoleErrors.join(" | "));

        await context.close();
        await learnerContext.close();
    } finally {
        await browser.close();
        await service.close();
        await new Promise(function (done) { staticServer.close(done); });
        await rm(dataDirectory, { recursive: true, force: true });
    }

    console.log("\n" + results.passed + " passed, " + results.failed + " failed");
    process.exit(results.failed > 0 ? 1 : 0);
}

await main();
