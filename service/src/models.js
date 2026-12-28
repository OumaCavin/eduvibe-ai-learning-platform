// EduVibe service - library, progress and classroom records
// Author: Cavin Otieno (OumaCavin)

import { NAMESPACES, randomId } from "./auth.js";

const CLASSROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function classroomCode() {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    let code = "";
    for (const byte of bytes) { code += CLASSROOM_ALPHABET[byte % CLASSROOM_ALPHABET.length]; }
    return code;
}

/* ------------------------------------------------------------------ library */

export async function saveLibraryItem(storage, userId, entry) {
    const item = {
        id: entry.id || randomId(),
        userId: userId,
        title: String(entry.title || "Untitled lesson").slice(0, 160),
        summary: String(entry.summary || "").slice(0, 600),
        sourceName: String(entry.sourceName || "").slice(0, 200),
        model: String(entry.model || "").slice(0, 80),
        createdAt: entry.createdAt || new Date().toISOString(),
        analysis: entry.analysis || null
    };
    await storage.put(NAMESPACES.library, item.id, item);
    return item;
}

export async function listLibraryItems(storage, userId) {
    const items = await storage.list(NAMESPACES.library, "");
    return items
        .filter(function (item) { return item.userId === userId; })
        .sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
}

export async function deleteLibraryItem(storage, userId, id) {
    const item = await storage.get(NAMESPACES.library, id);
    if (!item || item.userId !== userId) { return false; }
    return storage.delete(NAMESPACES.library, id);
}

/* ----------------------------------------------------------------- progress */

function answeredMap(value) {
    return value && typeof value === "object" ? value : {};
}

// Progress is merged rather than replaced so that a device that was offline
// does not lose work that happened on another device. The best score wins,
// the session count takes the larger value because sessions cannot be summed
// meaningfully across devices, and individual answers are kept by timestamp.
export function mergeProgress(local, remote) {
    const left = local || {};
    const right = remote || {};
    const merged = {};

    const leftAnswers = answeredMap(left.answered);
    const rightAnswers = answeredMap(right.answered);
    const keys = Object.keys(leftAnswers).concat(Object.keys(rightAnswers));
    keys.forEach(function (key) {
        const a = leftAnswers[key];
        const b = rightAnswers[key];
        if (!a) { merged[key] = b; return; }
        if (!b) { merged[key] = a; return; }
        merged[key] = String(a.at || "") >= String(b.at || "") ? a : b;
    });

    const leftLast = String(left.last || "");
    const rightLast = String(right.last || "");

    return {
        best: Math.max(Number(left.best) || 0, Number(right.best) || 0),
        sessions: Math.max(Number(left.sessions) || 0, Number(right.sessions) || 0),
        last: leftLast >= rightLast ? leftLast : rightLast,
        answered: merged,
        updatedAt: new Date().toISOString()
    };
}

export async function readProgress(storage, userId) {
    return storage.get(NAMESPACES.progress, userId);
}

export async function writeProgress(storage, userId, incoming) {
    const existing = await readProgress(storage, userId);
    const merged = mergeProgress(existing, incoming);
    await storage.put(NAMESPACES.progress, userId, merged);
    return merged;
}

/* ---------------------------------------------------------------- classroom */

export async function createClassroom(storage, owner, name) {
    let code = classroomCode();
    let attempts = 0;
    while (attempts < 10) {
        const existing = await storage.get(NAMESPACES.classroom, code);
        if (!existing) { break; }
        code = classroomCode();
        attempts += 1;
    }

    const classroom = {
        code: code,
        name: String(name || "Classroom").slice(0, 120),
        ownerId: owner.id,
        ownerName: owner.displayName,
        createdAt: new Date().toISOString(),
        members: [owner.id]
    };
    await storage.put(NAMESPACES.classroom, code, classroom);
    return classroom;
}

export async function getClassroom(storage, code) {
    return storage.get(NAMESPACES.classroom, String(code || "").toUpperCase());
}

export async function joinClassroom(storage, userId, code) {
    const classroom = await getClassroom(storage, code);
    if (!classroom) { return { error: "No classroom uses that code." }; }
    if (classroom.members.indexOf(userId) === -1) {
        classroom.members.push(userId);
        await storage.put(NAMESPACES.classroom, classroom.code, classroom);
    }
    return { classroom: classroom };
}

export async function classroomRoster(storage, classroom) {
    const users = await storage.list(NAMESPACES.users, "");
    const roster = [];

    for (const memberId of classroom.members) {
        const user = users.find(function (candidate) { return candidate.id === memberId; });
        if (!user) { continue; }
        const progress = await storage.get(NAMESPACES.progress, memberId);
        roster.push({
            userId: user.id,
            displayName: user.displayName,
            email: user.email,
            best: progress ? Number(progress.best) || 0 : 0,
            sessions: progress ? Number(progress.sessions) || 0 : 0,
            last: progress ? progress.last || null : null
        });
    }

    return roster.sort(function (a, b) { return String(a.displayName).localeCompare(String(b.displayName)); });
}
