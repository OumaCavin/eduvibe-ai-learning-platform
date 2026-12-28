// EduVibe service - Cloudflare Worker adapter
// Author: Cavin Otieno (OumaCavin)
//
// The worker owns the Gemini key, the account records, the library, the
// progress and the classrooms. The static site can point at this service to
// use the proxy, or keep calling Gemini directly with a key the visitor
// supplies.

import { createApp } from "./app.js";
import { createStorage } from "./storage.js";

let cached = null;

function build(env) {
    const key = env && env.EDUVIBE_KV ? "kv" : "none";
    if (cached && cached.key === key) { return cached.app; }

    const app = createApp({
        storage: createStorage({ kv: env ? env.EDUVIBE_KV : null }),
        geminiApiKey: (env && env.GEMINI_API_KEY) || null,
        allowedOrigins: ((env && env.ALLOWED_ORIGINS) || "*").split(",").map(function (value) { return value.trim(); })
    });

    cached = { key: key, app: app };
    return app;
}

export default {
    async fetch(request, env) {
        return build(env).fetch(request);
    }
};
