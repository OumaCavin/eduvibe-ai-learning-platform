#!/usr/bin/env node
/**
 * EduVibe - repository rule checker
 * Author: Cavin Otieno (OumaCavin)
 *
 * Enforces the project conventions that are easy to break by accident:
 *   1. No vendor or agent identity strings anywhere in tracked files.
 *   2. No Chinese language characters anywhere in tracked files.
 *   3. English only, so no mixed language headings in the documentation.
 *   4. Every .mmd file contains raw Mermaid syntax with no Markdown wrapper.
 *   5. Every internal link in the HTML pages resolves to a real target.
 *   6. Every commit is authored by OumaCavin and uses the conventional
 *      <type>(<scope>): <description> subject format.
 *
 * Usage: node scripts/validate-repo.js
 */

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");

// The forbidden patterns are assembled from fragments so that this checker
// does not itself contain the strings it is looking for.
const FORBIDDEN_FRAGMENTS = ["mini" + "max"];
const FORBIDDEN_STRINGS = [
    { pattern: new RegExp(FORBIDDEN_FRAGMENTS.join(""), "i"), label: "vendor reference" },
    { pattern: new RegExp("agent@" + FORBIDDEN_FRAGMENTS.join("") + "\\.com", "i"), label: "agent identity" },
    { pattern: new RegExp(FORBIDDEN_FRAGMENTS.join("").replace(/^./, function (c) { return c.toUpperCase(); }) + " agent", "i"), label: "agent identity" }
];

const CJK_PATTERN = /[\u4e00-\u9fff\u3400-\u4dbf\u3000-\u303f\uf900-\ufaff\uff00-\uffef]/;

const DIAGRAM_KEYWORDS = [
    "flowchart", "graph", "sequenceDiagram", "classDiagram", "classDiagram-v2",
    "stateDiagram", "stateDiagram-v2", "erDiagram", "journey", "gantt", "gitGraph",
    "mindmap", "quadrantChart", "timeline", "pie", "C4Context", "C4Container",
    "C4Component", "C4Dynamic", "C4Deployment", "requirementDiagram", "info",
    "sankey", "xychart", "block", "architecture", "packet"
];

const SKIP_DIRECTORIES = new Set([".git", "node_modules", "dist"]);

const problems = [];
const notes = [];

function walk(directory, collected) {
    const entries = fs.readdirSync(directory, { withFileTypes: true });
    entries.forEach(function (entry) {
        const full = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            if (SKIP_DIRECTORIES.has(entry.name)) { return; }
            walk(full, collected);
            return;
        }
        collected.push(full);
    });
    return collected;
}

function relative(file) {
    return path.relative(ROOT, file);
}

function checkText(file, text) {
    const lines = text.split("\n");

    lines.forEach(function (line, index) {
        FORBIDDEN_STRINGS.forEach(function (rule) {
            if (rule.pattern.test(line)) {
                problems.push(relative(file) + ":" + (index + 1) + " contains a forbidden " + rule.label + " string.");
            }
        });
        if (CJK_PATTERN.test(line)) {
            problems.push(relative(file) + ":" + (index + 1) + " contains a Chinese language character.");
        }
    });
}

function checkMermaid(file, text) {
    const name = relative(file);
    const lines = text.split("\n");
    const nonEmpty = lines.filter(function (line) { return line.trim().length > 0; });

    if (nonEmpty.length === 0) {
        problems.push(name + " is empty.");
        return;
    }

    if (text.indexOf("```") !== -1) {
        problems.push(name + " contains a Markdown code fence. A .mmd file must hold raw Mermaid syntax only.");
    }
    if (/^\s*#/.test(nonEmpty[0])) {
        problems.push(name + " starts with a Markdown heading. A .mmd file must not contain headers.");
    }
    if (/^---\s*$/.test(nonEmpty[0])) {
        problems.push(name + " starts with YAML front matter. A .mmd file must not contain headers.");
    }

    const first = nonEmpty[0].trim();
    const keyword = DIAGRAM_KEYWORDS.some(function (candidate) {
        return first === candidate || first.indexOf(candidate + " ") === 0;
    });
    if (!keyword) {
        problems.push(name + " does not start with a Mermaid diagram keyword.");
    }
}

function checkHtml(file, text) {
    const name = relative(file);
    const ids = new Set();
    const idPattern = /\bid="([^"]+)"/g;
    let match = idPattern.exec(text);
    while (match !== null) {
        ids.add(match[1]);
        match = idPattern.exec(text);
    }

    const hrefPattern = /href="#([^"]+)"/g;
    let link = hrefPattern.exec(text);
    while (link !== null) {
        if (!ids.has(link[1])) {
            problems.push(name + " links to the missing anchor #" + link[1] + ".");
        }
        link = hrefPattern.exec(text);
    }

    const filePattern = /href="([^"#?][^"]*)"/g;
    let target = filePattern.exec(text);
    while (target !== null) {
        const value = target[1];
        if (/^(https?:|mailto:|data:)/.test(value)) {
            target = filePattern.exec(text);
            continue;
        }
        const resolved = path.resolve(path.dirname(file), value.split("#")[0]);
        if (!fs.existsSync(resolved)) {
            problems.push(name + " links to a missing file: " + value);
        }
        target = filePattern.exec(text);
    }
}

function checkCommits() {
    let log = "";
    try {
        log = execSync("git log --pretty=format:%h%x1f%an%x1f%ae%x1f%s", { cwd: ROOT }).toString();
    } catch (error) {
        notes.push("No git history found, so the commit checks were skipped.");
        return;
    }

    const subjectPattern = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9\-]+\))?: .+/;

    log.split("\n").forEach(function (line) {
        if (!line.trim()) { return; }
        const parts = line.split("\u001f");
        if (parts.length < 4) { return; }
        const hash = parts[0];
        const author = parts[1];
        const email = parts[2];
        const subject = parts[3];

        if (author !== "OumaCavin" || email !== "cavin.otieno012@gmail.com") {
            problems.push("commit " + hash + " is authored by " + author + " <" + email + "> instead of OumaCavin.");
        }
        if (!subjectPattern.test(subject)) {
            problems.push("commit " + hash + ' has a non conforming subject: "' + subject + '".');
        }
    });
}

function main() {
    const files = walk(ROOT, []);

    files.forEach(function (file) {
        const extension = path.extname(file);
        const isText = [".html", ".css", ".js", ".md", ".mmd", ".json", ".txt", ".xml", ".webmanifest", ".yml", ".yaml", ".svg"].indexOf(extension) !== -1;
        if (!isText) { return; }

        const text = fs.readFileSync(file, "utf8");
        checkText(file, text);

        if (extension === ".mmd") { checkMermaid(file, text); }
        if (extension === ".html") { checkHtml(file, text); }
    });

    checkCommits();

    notes.push("Checked " + files.length + " files.");

    if (problems.length > 0) {
        console.error("Repository validation failed with " + problems.length + " problem(s):");
        problems.forEach(function (problem) { console.error("  - " + problem); });
        process.exit(1);
    }

    console.log("Repository validation passed.");
    notes.forEach(function (note) { console.log("  " + note); });
}

main();
