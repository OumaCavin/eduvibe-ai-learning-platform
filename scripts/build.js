#!/usr/bin/env node
/**
 * EduVibe - static site assembler
 * Author: Cavin Otieno (OumaCavin)
 *
 * Copies the published surface of the project into dist/ so that the
 * deployment artifact never contains workflow definitions or tooling.
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "dist");

const FILES = [
    "index.html",
    "demo.html",
    "404.html",
    "config.json",
    "favicon.svg",
    "manifest.webmanifest",
    "sw.js",
    "robots.txt",
    "sitemap.xml",
    "LICENSE",
    "README.md",
    "SETUP_GUIDE.md",
    "PROJECT_STATUS.md",
    "DEPLOYMENT_SUCCESS.md",
    "KAGGLE_WRITEUP.md"
];

const DIRECTORIES = ["styles", "scripts", "assets", "docs"];

// The documentation images are not part of the published site. They are
// the gallery of the repository, and they weigh more than the site
// itself, so they stay out of the artifact a visitor downloads.
const SKIPPED = ["screenshots"];

function copyFile(source, target) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
}

function copyDirectory(source, target, skipped) {
    fs.mkdirSync(target, { recursive: true });
    fs.readdirSync(source, { withFileTypes: true }).forEach(function (entry) {
        if (skipped.indexOf(entry.name) !== -1) { return; }
        const from = path.join(source, entry.name);
        const to = path.join(target, entry.name);
        if (entry.isDirectory()) {
            copyDirectory(from, to, []);
        } else {
            copyFile(from, to);
        }
    });
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

FILES.forEach(function (name) {
    const source = path.join(ROOT, name);
    if (fs.existsSync(source)) {
        copyFile(source, path.join(OUT, name));
    }
});

DIRECTORIES.forEach(function (name) {
    const source = path.join(ROOT, name);
    if (fs.existsSync(source)) {
        copyDirectory(source, path.join(OUT, name), SKIPPED);
    }
});

console.log("Built the static site into " + path.relative(ROOT, OUT) + "/");
