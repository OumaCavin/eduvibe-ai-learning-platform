// EduVibe service - Node adapter for development and tests
// Author: Cavin Otieno (OumaCavin)

import { createServer } from "node:http";
import { createApp } from "./app.js";
import { createStorage } from "./storage.js";

export function createNodeServer(options) {
    const settings = options || {};

    const app = createApp({
        storage: settings.storage || createStorage({ filePath: settings.filePath }),
        geminiApiKey: settings.geminiApiKey || null,
        allowedOrigins: settings.allowedOrigins || ["*"],
        publishedModelIds: settings.publishedModelIds
    });

    const server = createServer(function (request, response) {
        (async function () {
            const chunks = [];
            for await (const chunk of request) { chunks.push(chunk); }
            const body = Buffer.concat(chunks);

            const headers = {};
            Object.keys(request.headers).forEach(function (key) {
                headers[key] = request.headers[key];
            });

            const hasBody = request.method !== "GET" && request.method !== "HEAD";
            const webRequest = new Request("http://" + (request.headers.host || "localhost") + request.url, {
                method: request.method,
                headers: headers,
                body: hasBody && body.length > 0 ? body : undefined
            });

            const webResponse = await app.fetch(webRequest);
            const payload = Buffer.from(await webResponse.arrayBuffer());

            const out = {};
            webResponse.headers.forEach(function (value, key) { out[key] = value; });
            response.writeHead(webResponse.status, out);
            response.end(payload);
        })().catch(function (error) {
            response.writeHead(500, { "Content-Type": "application/json" });
            response.end(JSON.stringify({ error: { message: "The server could not handle that request." } }));
        });
    });

    return {
        app: app,
        server: server,
        listen: function (port) {
            return new Promise(function (resolve) {
                server.listen(port, "127.0.0.1", function () { resolve(server.address().port); });
            });
        },
        close: function () {
            return new Promise(function (resolve) { server.close(function () { resolve(); }); });
        }
    };
}

// Run directly with: node src/node-server.js
if (process.argv[1] && process.argv[1].indexOf("node-server.js") !== -1) {
    const port = Number(process.env.PORT || 8787);
    const instance = createNodeServer({
        filePath: process.env.EDUVIBE_DATA || new URL("../data/eduvibe.json", import.meta.url).pathname,
        geminiApiKey: process.env.GEMINI_API_KEY || null,
        allowedOrigins: (process.env.ALLOWED_ORIGINS || "*").split(",").map(function (value) { return value.trim(); })
    });
    instance.listen(port).then(function (actual) {
        console.log("EduVibe service listening on http://127.0.0.1:" + actual);
    });
}
