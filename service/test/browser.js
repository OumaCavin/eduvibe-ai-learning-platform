// EduVibe - shared browser launcher for the test scripts
// Author: Cavin Otieno (OumaCavin)
//
// Playwright is not a project dependency, so it is looked up in the project
// first and in the global install afterwards. When the bundled browser has
// not been downloaded, a browser that is already installed on the machine is
// used instead, which keeps the checks runnable in a sandbox.
//
// The path can also be forced with EDUVIBE_CHROMIUM_PATH.

import { createRequire } from "node:module";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";

const SYSTEM_BROWSERS = [
    "/usr/local/bin/chromium",
    "/usr/local/bin/chromium-browser",
    "/usr/local/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome"
];

export function loadPlaywright() {
    const require = createRequire(import.meta.url);
    const candidates = [
        "playwright",
        process.env.NODE_PATH ? join(process.env.NODE_PATH, "playwright") : null,
        join(dirname(process.execPath), "..", "lib", "node_modules", "playwright")
    ];

    for (const candidate of candidates) {
        if (!candidate) { continue; }
        try {
            return require(candidate);
        } catch (error) {
            // Try the next location.
        }
    }
    return null;
}

export async function launchBrowser() {
    const playwright = loadPlaywright();
    if (!playwright) {
        throw new Error("Playwright is not installed. Run: npm install -g playwright && npx playwright install chromium");
    }

    const { chromium } = playwright;
    const explicit = process.env.EDUVIBE_CHROMIUM_PATH;
    if (explicit) {
        return chromium.launch({ executablePath: explicit });
    }

    try {
        return await chromium.launch();
    } catch (error) {
        const found = SYSTEM_BROWSERS.find(function (candidate) { return existsSync(candidate); });
        if (!found) { throw error; }
        console.log("Using the system browser at " + found);
        return chromium.launch({ executablePath: found });
    }
}