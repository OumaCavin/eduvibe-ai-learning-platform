// EduVibe service - test suite
// Author: Cavin Otieno (OumaCavin)
//
// Run with: npm test

import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { MemoryStorage } from "../src/storage.js";
import { createNodeServer } from "../src/node-server.js";

function buildApp(options) {
    return createApp(Object.assign({ storage: new MemoryStorage(), allowedOrigins: ["*"] }, options || {}));
}

async function call(app, method, path, body, token) {
    const headers = { "Content-Type": "application/json" };
    if (token) { headers.Authorization = "Bearer " + token; }
    const request = new Request("https://service.test" + path, {
        method: method,
        headers: headers,
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    const response = await app.fetch(request);
    let parsed = null;
    try { parsed = await response.json(); } catch (error) { parsed = null; }
    return { status: response.status, body: parsed, headers: response.headers };
}

async function makeAccount(app, email) {
    const result = await call(app, "POST", "/api/auth/register", {
        email: email,
        password: "correct horse battery",
        displayName: "Test Learner"
    });
    assert.equal(result.status, 201);
    return result.body;
}

test("health and config describe the service", async function () {
    const app = buildApp();
    const health = await call(app, "GET", "/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.body.status, "ok");

    const config = await call(app, "GET", "/api/config");
    assert.equal(config.body.proxyAvailable, false);
    assert.equal(config.body.features.library, true);
    assert.ok(Array.isArray(config.body.publishedModelIds));
});

test("an account can register, read itself and sign out", async function () {
    const app = buildApp();
    const created = await makeAccount(app, "Learner@Example.com");
    assert.ok(created.token);
    assert.equal(created.user.email, "learner@example.com");

    const me = await call(app, "GET", "/api/auth/me", undefined, created.token);
    assert.equal(me.status, 200);
    assert.equal(me.body.user.displayName, "Test Learner");

    await call(app, "POST", "/api/auth/signout", {}, created.token);
    const after = await call(app, "GET", "/api/auth/me", undefined, created.token);
    assert.equal(after.status, 401);
});

test("registration rejects a duplicate address and a weak passphrase", async function () {
    const app = buildApp();
    await makeAccount(app, "again@example.com");

    const duplicate = await call(app, "POST", "/api/auth/register", {
        email: "again@example.com",
        password: "correct horse battery"
    });
    assert.equal(duplicate.status, 400);

    const weak = await call(app, "POST", "/api/auth/register", {
        email: "weak@example.com",
        password: "short"
    });
    assert.equal(weak.status, 400);
});

test("sign in rejects the wrong passphrase and accepts the right one", async function () {
    const app = buildApp();
    await makeAccount(app, "signin@example.com");

    const wrong = await call(app, "POST", "/api/auth/login", {
        email: "signin@example.com",
        password: "not the passphrase"
    });
    assert.equal(wrong.status, 401);

    const right = await call(app, "POST", "/api/auth/login", {
        email: "signin@example.com",
        password: "correct horse battery"
    });
    assert.equal(right.status, 200);
    assert.ok(right.body.token);
});

test("the password is never stored in the clear", async function () {
    const storage = new MemoryStorage();
    const app = buildApp({ storage: storage });
    await makeAccount(app, "secret@example.com");
    const users = await storage.list("user", "");
    assert.equal(users.length, 1);
    assert.equal(users[0].password.hash.length > 0, true);
    assert.equal(JSON.stringify(users[0]).indexOf("correct horse battery"), -1);
});

test("progress is merged rather than replaced", async function () {
    const app = buildApp();
    const account = await makeAccount(app, "sync@example.com");

    const first = await call(app, "PUT", "/api/progress", {
        progress: {
            best: 60,
            sessions: 2,
            last: "2026-01-01T10:00:00.000Z",
            answered: { "1": { correct: true, at: "2026-01-01T10:00:00.000Z" } }
        }
    }, account.token);
    assert.equal(first.status, 200);
    assert.equal(first.body.progress.best, 60);

    const second = await call(app, "PUT", "/api/progress", {
        progress: {
            best: 40,
            sessions: 5,
            last: "2026-01-02T10:00:00.000Z",
            answered: {
                "1": { correct: false, at: "2026-01-02T10:00:00.000Z" },
                "2": { correct: true, at: "2026-01-02T10:00:00.000Z" }
            }
        }
    }, account.token);
    assert.equal(second.status, 200);
    assert.equal(second.body.progress.best, 60, "the better score survives");
    assert.equal(second.body.progress.sessions, 5, "the larger session count survives");
    assert.equal(second.body.progress.last, "2026-01-02T10:00:00.000Z");
    assert.equal(second.body.progress.answered["1"].correct, false, "the newer answer wins");
    assert.equal(second.body.progress.answered["2"].correct, true, "an answer only seen on one device is kept");

    const read = await call(app, "GET", "/api/progress", undefined, account.token);
    assert.equal(read.body.progress.best, 60);
});

test("the library stores, lists and deletes lessons per account", async function () {
    const app = buildApp();
    const owner = await makeAccount(app, "owner@example.com");
    const other = await makeAccount(app, "other@example.com");

    const saved = await call(app, "POST", "/api/library", {
        title: "Photosynthesis",
        summary: "How plants make energy",
        sourceName: "lecture.pdf",
        model: "gemini-3.1-pro-preview",
        analysis: { contentSummary: "A summary", keyTopics: ["Energy"] }
    }, owner.token);
    assert.equal(saved.status, 201);
    assert.ok(saved.body.item.id);

    const mine = await call(app, "GET", "/api/library", undefined, owner.token);
    assert.equal(mine.body.items.length, 1);

    const theirs = await call(app, "GET", "/api/library", undefined, other.token);
    assert.equal(theirs.body.items.length, 0, "a lesson belongs to the account that saved it");

    const removed = await call(app, "DELETE", "/api/library/" + saved.body.item.id, undefined, owner.token);
    assert.equal(removed.status, 200);

    const emptied = await call(app, "GET", "/api/library", undefined, owner.token);
    assert.equal(emptied.body.items.length, 0);
});

test("a classroom shares a code, takes members and keeps the roster to the teacher", async function () {
    const app = buildApp();
    const teacher = await makeAccount(app, "teacher@example.com");
    const student = await makeAccount(app, "student@example.com");

    const created = await call(app, "POST", "/api/classrooms", { name: "Biology 101" }, teacher.token);
    assert.equal(created.status, 201);
    const code = created.body.classroom.code;
    assert.match(code, /^[A-Z0-9]{6}$/);

    const joined = await call(app, "POST", "/api/classrooms/" + code + "/join", {}, student.token);
    assert.equal(joined.status, 200);

    const roster = await call(app, "GET", "/api/classrooms/" + code + "/roster", undefined, teacher.token);
    assert.equal(roster.status, 200);
    assert.equal(roster.body.students.length, 2);

    const refused = await call(app, "GET", "/api/classrooms/" + code + "/roster", undefined, student.token);
    assert.equal(refused.status, 403, "a student cannot read the roster");

    await call(app, "PUT", "/api/progress", { progress: { best: 75, sessions: 1, answered: {} } }, student.token);
    const withProgress = await call(app, "GET", "/api/classrooms/" + code + "/roster", undefined, teacher.token);
    const learner = withProgress.body.students.find(function (row) { return row.userId === student.user.id; });
    assert.equal(learner.best, 75, "the teacher sees the progress a student made");
});

test("joining with an unknown code fails", async function () {
    const app = buildApp();
    const account = await makeAccount(app, "lost@example.com");
    const joined = await call(app, "POST", "/api/classrooms/ZZZZZZ/join", {}, account.token);
    assert.equal(joined.status, 404);
});

test("endpoints that need an account refuse an anonymous caller", async function () {
    const app = buildApp();
    const checks = [
        ["GET", "/api/progress"],
        ["PUT", "/api/progress"],
        ["GET", "/api/library"],
        ["POST", "/api/library"],
        ["POST", "/api/classrooms"],
        ["GET", "/api/auth/me"]
    ];
    for (const entry of checks) {
        const result = await call(app, entry[0], entry[1], entry[0] === "PUT" || entry[0] === "POST" ? {} : undefined);
        assert.equal(result.status, 401, entry[0] + " " + entry[1] + " must refuse an anonymous caller");
    }
});

test("the analyze proxy is unavailable until a key is configured", async function () {
    const app = buildApp();
    const result = await call(app, "POST", "/api/analyze", { body: { contents: [] } });
    assert.equal(result.status, 503);
});

test("the analyze proxy falls through to the next model when one is retired", async function () {
    const originalFetch = globalThis.fetch;
    const seen = [];

    globalThis.fetch = async function (url, options) {
        seen.push(url);
        if (url.indexOf("gemini-3.1-pro-preview") !== -1) {
            return new Response(JSON.stringify({ error: { message: "model not found" } }), { status: 404 });
        }
        return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "{}" }] } }] }), { status: 200 });
    };

    try {
        const app = buildApp({ geminiApiKey: "service-key" });
        const result = await call(app, "POST", "/api/analyze", {
            models: ["gemini-3.1-pro-preview", "gemini-4-carbon"],
            body: { contents: [{ parts: [{ text: "hello" }] }] }
        });
        assert.equal(result.status, 200);
        assert.equal(result.body.model, "gemini-4-carbon");
        assert.equal(seen.length, 2);
        assert.ok(seen[0].indexOf("gemini-3.1-pro-preview") !== -1);
        assert.ok(seen[1].indexOf("gemini-4-carbon") !== -1);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("the proxy never receives the caller key and uses the service key", async function () {
    const originalFetch = globalThis.fetch;
    let headers = null;

    globalThis.fetch = async function (url, options) {
        headers = options.headers;
        return new Response(JSON.stringify({ candidates: [] }), { status: 200 });
    };

    try {
        const app = buildApp({ geminiApiKey: "service-key" });
        await call(app, "POST", "/api/analyze", { models: ["gemini-4-carbon"], body: { contents: [] } });
        assert.equal(headers["x-goog-api-key"], "service-key");
        assert.equal(headers.Authorization, undefined);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test("a cross origin preflight is answered with the allowed headers", async function () {
    const app = buildApp({ allowedOrigins: ["https://oumacavin.github.io"] });
    const request = new Request("https://service.test/api/library", {
        method: "OPTIONS",
        headers: {
            "Origin": "https://oumacavin.github.io",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "content-type, authorization"
        }
    });
    const response = await app.fetch(request);
    assert.equal(response.status, 204);
    assert.equal(response.headers.get("access-control-allow-origin"), "https://oumacavin.github.io");
    assert.ok(response.headers.get("access-control-allow-headers").indexOf("Authorization") !== -1);
});

test("an unknown origin is refused", async function () {
    const app = buildApp({ allowedOrigins: ["https://oumacavin.github.io"] });
    const request = new Request("https://service.test/api/library", {
        method: "OPTIONS",
        headers: {
            "Origin": "https://evil.example",
            "Access-Control-Request-Method": "GET"
        }
    });
    const response = await app.fetch(request);
    assert.equal(response.status, 403);
});

test("the node adapter serves the same application over http", async function () {
    const instance = createNodeServer({ storage: new MemoryStorage() });
    const port = await instance.listen(0);

    try {
        const response = await fetch("http://127.0.0.1:" + port + "/api/health");
        assert.equal(response.status, 200);
        const body = await response.json();
        assert.equal(body.status, "ok");

        const created = await fetch("http://127.0.0.1:" + port + "/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: "http@example.com", password: "correct horse battery" })
        });
        assert.equal(created.status, 201);
        const payload = await created.json();
        assert.ok(payload.token);
    } finally {
        await instance.close();
    }
});
