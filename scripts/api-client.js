// EduVibe - service client
// Author: Cavin Otieno (OumaCavin)
//
// One place that knows how to talk to the EduVibe service. Every method
// returns a plain object and throws an Error with a readable message when
// the service refuses a request, so the interface never has to parse a
// response body.
//
// The service is optional. When it is not configured, or when it is not
// reachable, the application keeps working from the browser alone.

const TOKEN_KEY = "eduvibe_token";
const SERVICE_URL_KEY = "eduvibe_service_url";

function readStoredToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (error) { return ""; }
}

function writeStoredToken(token) {
    try {
        if (token) { localStorage.setItem(TOKEN_KEY, token); }
        else { localStorage.removeItem(TOKEN_KEY); }
    } catch (error) {
        // Storage can be unavailable in private browsing.
    }
}

function readStoredServiceUrl() {
    try { return localStorage.getItem(SERVICE_URL_KEY) || ""; } catch (error) { return ""; }
}

function writeStoredServiceUrl(url) {
    try {
        if (url) { localStorage.setItem(SERVICE_URL_KEY, url); }
        else { localStorage.removeItem(SERVICE_URL_KEY); }
    } catch (error) {
        // Storage can be unavailable in private browsing.
    }
}

class EduVibeService {
    constructor(baseUrl, token) {
        this.baseUrl = (baseUrl || "").replace(/\/+$/, "");
        this.token = token || "";
        this.info = null;
    }

    get configured() {
        return this.baseUrl.length > 0;
    }

    get signedIn() {
        return this.token.length > 0;
    }

    setBaseUrl(url) {
        this.baseUrl = String(url || "").replace(/\/+$/, "");
    }

    setToken(token) {
        this.token = token || "";
        writeStoredToken(this.token);
    }

    async request(path, options) {
        if (!this.configured) {
            throw new Error("The EduVibe service is not configured for this deployment.");
        }

        const settings = options || {};
        const headers = { "Content-Type": "application/json" };
        if (this.token) { headers.Authorization = "Bearer " + this.token; }

        let response;
        try {
            response = await fetch(this.baseUrl + path, {
                method: settings.method || "GET",
                headers: headers,
                body: settings.body === undefined ? undefined : JSON.stringify(settings.body)
            });
        } catch (error) {
            throw new Error("The EduVibe service could not be reached.");
        }

        let payload = null;
        try { payload = await response.json(); } catch (error) { payload = null; }

        if (!response.ok) {
            const message = payload && payload.error && payload.error.message
                ? payload.error.message
                : "The service returned HTTP " + response.status + ".";
            throw new Error(message);
        }

        return payload;
    }

    async loadConfig() {
        if (!this.configured) { return null; }
        this.info = await this.request("/api/config");
        return this.info;
    }

    async register(email, password, displayName) {
        const result = await this.request("/api/auth/register", {
            method: "POST",
            body: { email: email, password: password, displayName: displayName }
        });
        this.setToken(result.token);
        return result.user;
    }

    async login(email, password) {
        const result = await this.request("/api/auth/login", {
            method: "POST",
            body: { email: email, password: password }
        });
        this.setToken(result.token);
        return result.user;
    }

    async signOut() {
        if (this.token) {
            try { await this.request("/api/auth/signout", { method: "POST", body: {} }); }
            catch (error) { /* the token is dropped locally either way */ }
        }
        this.setToken("");
    }

    async me() {
        const result = await this.request("/api/auth/me");
        return result.user;
    }

    async fetchProgress() {
        const result = await this.request("/api/progress");
        return result.progress;
    }

    async saveProgress(progress) {
        const result = await this.request("/api/progress", { method: "PUT", body: { progress: progress } });
        return result.progress;
    }

    async listLibrary() {
        const result = await this.request("/api/library");
        return result.items || [];
    }

    async saveLibrary(entry) {
        const result = await this.request("/api/library", { method: "POST", body: entry });
        return result.item;
    }

    async deleteLibrary(id) {
        await this.request("/api/library/" + encodeURIComponent(id), { method: "DELETE" });
        return true;
    }

    async createClassroom(name) {
        const result = await this.request("/api/classrooms", { method: "POST", body: { name: name } });
        return result.classroom;
    }

    async getClassroom(code) {
        const result = await this.request("/api/classrooms/" + encodeURIComponent(code));
        return result.classroom;
    }

    async joinClassroom(code) {
        const result = await this.request("/api/classrooms/" + encodeURIComponent(code) + "/join", { method: "POST", body: {} });
        return result.classroom;
    }

    async getRoster(code) {
        const result = await this.request("/api/classrooms/" + encodeURIComponent(code) + "/roster");
        return result;
    }

    // Sends the analysis request through the service so the caller never
    // handles a key. The body is the one the direct transport would send.
    async analyze(body, models) {
        return this.request("/api/analyze", {
            method: "POST",
            body: { body: body, models: models }
        });
    }
}

if (typeof window !== "undefined") {
    window.EduVibeService = EduVibeService;
    window.EduVibeSession = {
        readToken: readStoredToken,
        writeToken: writeStoredToken,
        readServiceUrl: readStoredServiceUrl,
        writeServiceUrl: writeStoredServiceUrl
    };
}
