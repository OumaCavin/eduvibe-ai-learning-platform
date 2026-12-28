// EduVibe service - accounts and sessions
// Author: Cavin Otieno (OumaCavin)
//
// Accounts use an email address and a passphrase. The passphrase is stretched
// with PBKDF2-SHA256 and never stored. Sessions are opaque random tokens that
// the client sends as a bearer token, which keeps the service free of cookie
// and credentialed cross origin handling.

const ITERATIONS = 210000;
const SALT_BYTES = 16;
const KEY_BITS = 256;

export const NAMESPACES = {
    users: "user",
    sessions: "session",
    library: "library",
    classroom: "classroom",
    progress: "progress"
};

function toBase64Url(bytes) {
    let binary = "";
    for (const byte of bytes) { binary += String.fromCharCode(byte); }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function randomToken() {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return toBase64Url(bytes);
}

export function randomId() {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    return toBase64Url(bytes);
}

// Constant time comparison so that a wrong passphrase cannot be discovered by
// timing the response.
function equalBytes(a, b) {
    if (a.length !== b.length) { return false; }
    let difference = 0;
    for (let index = 0; index < a.length; index++) {
        difference |= a[index] ^ b[index];
    }
    return difference === 0;
}

async function derive(password, salt, iterations) {
    const material = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(password),
        { name: "PBKDF2" },
        false,
        ["deriveBits"]
    );
    const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", salt: salt, iterations: iterations, hash: "SHA-256" },
        material,
        KEY_BITS
    );
    return new Uint8Array(bits);
}

export async function hashPassword(password, salt) {
    const saltBytes = salt ? salt : crypto.getRandomValues(new Uint8Array(SALT_BYTES));
    const hash = await derive(password, saltBytes, ITERATIONS);
    return {
        salt: toBase64Url(saltBytes),
        hash: toBase64Url(hash),
        iterations: ITERATIONS
    };
}

export async function verifyPassword(password, record) {
    if (!record || !record.salt || !record.hash) { return false; }
    const saltBytes = new Uint8Array(
        atob(record.salt.replace(/-/g, "+").replace(/_/g, "/")).split("").map(function (c) { return c.charCodeAt(0); })
    );
    const candidate = await derive(password, saltBytes, record.iterations || ITERATIONS);
    const stored = new Uint8Array(
        atob(record.hash.replace(/-/g, "+").replace(/_/g, "/")).split("").map(function (c) { return c.charCodeAt(0); })
    );
    return equalBytes(candidate, stored);
}

export function normaliseEmail(email) {
    return String(email || "").trim().toLowerCase();
}

export function validateCredentials(email, password) {
    const errors = [];
    const address = normaliseEmail(email);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) {
        errors.push("Enter a valid email address.");
    }
    if (typeof password !== "string" || password.length < 10) {
        errors.push("Use a passphrase of at least 10 characters.");
    }
    if (typeof password === "string" && password.length > 200) {
        errors.push("Use a passphrase of at most 200 characters.");
    }
    return errors;
}

export function publicUser(user) {
    if (!user) { return null; }
    return {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        createdAt: user.createdAt
    };
}

// Creates the account, the session and returns both.
export async function register(storage, details) {
    const email = normaliseEmail(details.email);
    const password = details.password;
    const displayName = String(details.displayName || "").trim() || email.split("@")[0];

    const errors = validateCredentials(email, password);
    if (errors.length > 0) { return { errors: errors }; }

    const existing = await storage.get(NAMESPACES.users, email);
    if (existing) {
        return { errors: ["An account already exists for that email address."] };
    }

    const user = {
        id: randomId(),
        email: email,
        displayName: displayName,
        password: await hashPassword(password),
        createdAt: new Date().toISOString()
    };
    await storage.put(NAMESPACES.users, email, user);

    const token = randomToken();
    await storage.put(NAMESPACES.sessions, token, {
        token: token,
        userId: user.id,
        createdAt: new Date().toISOString()
    });

    return { token: token, user: publicUser(user) };
}

export async function login(storage, details) {
    const email = normaliseEmail(details.email);
    const password = details.password;

    if (!email || typeof password !== "string") {
        return { errors: ["Enter an email address and a passphrase."] };
    }

    const user = await storage.get(NAMESPACES.users, email);
    if (!user || !(await verifyPassword(password, user.password))) {
        return { errors: ["That email address and passphrase do not match."] };
    }

    const token = randomToken();
    await storage.put(NAMESPACES.sessions, token, {
        token: token,
        userId: user.id,
        createdAt: new Date().toISOString()
    });

    return { token: token, user: publicUser(user) };
}

export async function resolveSession(storage, token) {
    if (!token) { return null; }
    const session = await storage.get(NAMESPACES.sessions, token);
    if (!session) { return null; }
    const users = await storage.list(NAMESPACES.users, "");
    for (const user of users) {
        if (user.id === session.userId) { return { session: session, user: user }; }
    }
    return null;
}

export async function signOut(storage, token) {
    if (!token) { return false; }
    return storage.delete(NAMESPACES.sessions, token);
}
