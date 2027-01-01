// EduVibe service - request handling
// Author: Cavin Otieno (OumaCavin)
//
// The service is written against the web Request and Response objects, so the
// same application code runs on a Node server for development and on a
// Cloudflare Worker for production.
//
// It exposes four groups of endpoints:
//   /api/auth       register, sign in, sign out and the current account
//   /api/progress   cross device progress synchronisation
//   /api/library    the saved material and analysis library
//   /api/classrooms teacher led classes with a join code
//   /api/analyze    a Gemini proxy that keeps the service key off the client

import { register, login, signOut, resolveSession, publicUser, NAMESPACES } from "./auth.js";
import {
    saveLibraryItem, listLibraryItems, deleteLibraryItem,
    readProgress, writeProgress,
    createClassroom, getClassroom, joinClassroom, classroomRoster
} from "./models.js";

const DEFAULT_MODELS = [
    "gemini-3.1-pro-preview",
    "gemini-4-carbon",
    "gemini-4-neon",
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite"
];

function json(status, body) {
    return { status: status, body: body };
}

function failure(status, message, code) {
    return json(status, { error: { message: message, code: code || "error" } });
}

function readBearer(request) {
    const header = request.headers.get("authorization") || "";
    const match = /^Bearer\s+(.+)$/i.exec(header.trim());
    return match ? match[1].trim() : null;
}

function routeTable() {
    return [
        { method: "GET", path: "/api/health", handler: function () { return json(200, { status: "ok", service: "eduvibe" }); } },
        { method: "GET", path: "/api/config", handler: handleConfig },
        { method: "POST", path: "/api/auth/register", handler: handleRegister },
        { method: "POST", path: "/api/auth/login", handler: handleLogin },
        { method: "POST", path: "/api/auth/signout", handler: handleSignOut },
        { method: "GET", path: "/api/auth/me", handler: handleMe },
        { method: "GET", path: "/api/progress", handler: handleReadProgress },
        { method: "PUT", path: "/api/progress", handler: handleWriteProgress },
        { method: "GET", path: "/api/library", handler: handleListLibrary },
        { method: "POST", path: "/api/library", handler: handleSaveLibrary },
        { method: "DELETE", path: "/api/library/:id", handler: handleDeleteLibrary },
        { method: "POST", path: "/api/classrooms", handler: handleCreateClassroom },
        { method: "GET", path: "/api/classrooms/:code", handler: handleGetClassroom },
        { method: "POST", path: "/api/classrooms/:code/join", handler: handleJoinClassroom },
        { method: "GET", path: "/api/classrooms/:code/roster", handler: handleRoster },
        { method: "POST", path: "/api/analyze", handler: handleAnalyze }
    ];
}

function matchRoute(method, path) {
    for (const route of routeTable()) {
        if (route.method !== method) { continue; }
        const names = [];
        const pattern = route.path.replace(/:([a-zA-Z]+)/g, function (match, name) {
            names.push(name);
            return "([^/]+)";
        });
        const found = new RegExp("^" + pattern + "$").exec(path);
        if (found) {
            const params = {};
            names.forEach(function (name, index) { params[name] = decodeURIComponent(found[index + 1]); });
            return { route: route, params: params };
        }
    }
    return null;
}

/* ---------------------------------------------------------------- handlers */

function handleConfig(context) {
    return json(200, {
        proxyAvailable: Boolean(context.config.geminiApiKey),
        publishedModelIds: context.config.publishedModelIds,
        features: {
            accounts: true,
            progressSync: true,
            library: true,
            classrooms: true,
            analyzeProxy: Boolean(context.config.geminiApiKey)
        }
    });
}

async function handleRegister(context) {
    const payload = await context.request.json().catch(function () { return {}; });
    const result = await register(context.storage, payload);
    if (result.errors) { return failure(400, result.errors[0], "validation"); }
    return json(201, { token: result.token, user: result.user });
}

async function handleLogin(context) {
    const payload = await context.request.json().catch(function () { return {}; });
    const result = await login(context.storage, payload);
    if (result.errors) { return failure(401, result.errors[0], "credentials"); }
    return json(200, { token: result.token, user: result.user });
}

async function handleSignOut(context) {
    const token = readBearer(context.request);
    await signOut(context.storage, token);
    return json(200, { ok: true });
}

async function handleMe(context) {
    if (!context.user) { return failure(401, "Sign in to continue.", "unauthenticated"); }
    return json(200, { user: publicUser(context.user) });
}

async function handleReadProgress(context) {
    if (!context.user) { return failure(401, "Sign in to continue.", "unauthenticated"); }
    const progress = await readProgress(context.storage, context.user.id);
    return json(200, { progress: progress || { best: 0, sessions: 0, last: null, answered: {} } });
}

async function handleWriteProgress(context) {
    if (!context.user) { return failure(401, "Sign in to continue.", "unauthenticated"); }
    const payload = await context.request.json().catch(function () { return {}; });
    const merged = await writeProgress(context.storage, context.user.id, payload.progress || {});
    return json(200, { progress: merged });
}

async function handleListLibrary(context) {
    if (!context.user) { return failure(401, "Sign in to continue.", "unauthenticated"); }
    const items = await listLibraryItems(context.storage, context.user.id);
    return json(200, { items: items });
}

async function handleSaveLibrary(context) {
    if (!context.user) { return failure(401, "Sign in to continue.", "unauthenticated"); }
    const payload = await context.request.json().catch(function () { return {}; });
    if (!payload.analysis) { return failure(400, "An analysis is required.", "validation"); }
    const item = await saveLibraryItem(context.storage, context.user.id, payload);
    return json(201, { item: item });
}

async function handleDeleteLibrary(context) {
    if (!context.user) { return failure(401, "Sign in to continue.", "unauthenticated"); }
    const removed = await deleteLibraryItem(context.storage, context.user.id, context.params.id);
    if (!removed) { return failure(404, "No saved lesson with that identifier.", "not_found"); }
    return json(200, { ok: true });
}

async function handleCreateClassroom(context) {
    if (!context.user) { return failure(401, "Sign in to continue.", "unauthenticated"); }
    const payload = await context.request.json().catch(function () { return {}; });
    const classroom = await createClassroom(context.storage, context.user, payload.name);
    return json(201, { classroom: classroom });
}

async function handleGetClassroom(context) {
    const classroom = await getClassroom(context.storage, context.params.code);
    if (!classroom) { return failure(404, "No classroom uses that code.", "not_found"); }
    const payload = {
        code: classroom.code,
        name: classroom.name,
        ownerName: classroom.ownerName,
        createdAt: classroom.createdAt,
        memberCount: classroom.members.length
    };
    if (context.user) { payload.isOwner = classroom.ownerId === context.user.id; }
    return json(200, { classroom: payload });
}

async function handleJoinClassroom(context) {
    if (!context.user) { return failure(401, "Sign in to continue.", "unauthenticated"); }
    const result = await joinClassroom(context.storage, context.user.id, context.params.code);
    if (result.error) { return failure(404, result.error, "not_found"); }
    return json(200, { classroom: result.classroom });
}

async function handleRoster(context) {
    if (!context.user) { return failure(401, "Sign in to continue.", "unauthenticated"); }
    const classroom = await getClassroom(context.storage, context.params.code);
    if (!classroom) { return failure(404, "No classroom uses that code.", "not_found"); }
    if (classroom.ownerId !== context.user.id) {
        return failure(403, "Only the teacher can see the roster.", "forbidden");
    }
    const roster = await classroomRoster(context.storage, classroom);
    return json(200, { classroom: { code: classroom.code, name: classroom.name }, students: roster });
}

/* ------------------------------------------------------------ analyze proxy */

async function handleAnalyze(context) {
    if (!context.config.geminiApiKey) {
        return failure(503, "This service has no Gemini key configured, so the proxy is unavailable.", "proxy_disabled");
    }

    const payload = await context.request.json().catch(function () { return {}; });
    const candidates = Array.isArray(payload.models) && payload.models.length > 0
        ? payload.models
        : context.config.publishedModelIds;

    if (!payload.body) { return failure(400, "A request body is required.", "validation"); }

    let lastError = null;

    for (const model of candidates) {
        const response = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
            {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-goog-api-key": context.config.geminiApiKey },
                body: JSON.stringify(payload.body)
            }
        );

        if (response.ok) {
            const data = await response.json();
            return json(200, { model: model, response: data });
        }

        let detail = null;
        try { detail = await response.json(); } catch (error) { detail = null; }
        const message = detail && detail.error && detail.error.message
            ? detail.error.message
            : "Gemini returned HTTP " + response.status + ".";
        lastError = { status: response.status, message: message };

        // A retired model is not an error, it is a reason to try the next one.
        if (response.status === 404) { continue; }
        return failure(response.status, message, "gemini_error");
    }

    return failure(502, lastError ? lastError.message : "No available model answered the request.", "no_model");
}

/* -------------------------------------------------------------------- app */

export function createApp(options) {
    const settings = options || {};
    const config = {
        geminiApiKey: settings.geminiApiKey || null,
        allowedOrigins: settings.allowedOrigins || ["*"],
        publishedModelIds: settings.publishedModelIds || DEFAULT_MODELS
    };
    const storage = settings.storage;

    function corsHeaders(request) {
        const origin = request.headers.get("origin");
        const allowAll = config.allowedOrigins.indexOf("*") !== -1;
        const allowed = allowAll || (origin && config.allowedOrigins.indexOf(origin) !== -1);
        const headers = {
            "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization",
            "Access-Control-Max-Age": "86400",
            "Vary": "Origin"
        };
        if (allowed) {
            headers["Access-Control-Allow-Origin"] = allowAll ? "*" : origin;
        }
        return { headers: headers, allowed: Boolean(allowed) };
    }

    return {
        config: config,
        storage: storage,

        async fetch(request) {
            const url = new URL(request.url);
            const cors = corsHeaders(request);

            if (request.method === "OPTIONS") {
                return new Response(null, { status: cors.allowed ? 204 : 403, headers: cors.headers });
            }

            const matched = matchRoute(request.method, url.pathname);

            if (!matched) {
                return new Response(
                    JSON.stringify({ error: { message: "No such endpoint.", code: "not_found" } }),
                    { status: 404, headers: Object.assign({ "Content-Type": "application/json" }, cors.headers) }
                );
            }

            const token = readBearer(request);
            const session = token ? await resolveSession(storage, token) : null;

            const context = {
                request: request,
                params: matched.params,
                config: config,
                storage: storage,
                user: session ? session.user : null,
                session: session ? session.session : null
            };

            let result;
            try {
                result = await matched.route.handler(context);
            } catch (error) {
                // The visitor gets a generic message, but the operator gets the
                // real cause in the worker log, so a fault can be found.
                console.error("EduVibe service error on " + matched.route.method + " " + matched.route.path, error && error.stack ? error.stack : error);
                result = failure(500, "The service could not complete that request.", "server_error");
            }

            const headers = Object.assign({ "Content-Type": "application/json" }, cors.headers);
            return new Response(JSON.stringify(result.body), { status: result.status, headers: headers });
        }
    };
}
