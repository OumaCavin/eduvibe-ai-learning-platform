// EduVibe service - storage adapters
// Author: Cavin Otieno (OumaCavin)
//
// Every adapter implements the same small interface so the application code
// never depends on where the records live:
//
//   get(namespace, key)      -> record or null
//   put(namespace, key, value)
//   delete(namespace, key)
//   list(namespace, prefix)  -> array of records
//
// Namespaces keep unrelated collections apart without a real database.

export class MemoryStorage {
    constructor() {
        this.records = new Map();
    }

    namespace(namespace) {
        const key = namespace + ":";
        if (!this.records.has(key)) { this.records.set(key, new Map()); }
        return this.records.get(key);
    }

    async get(namespace, key) {
        const bucket = this.namespace(namespace);
        const value = bucket.get(key);
        return value === undefined ? null : JSON.parse(JSON.stringify(value));
    }

    async put(namespace, key, value) {
        this.namespace(namespace).set(key, JSON.parse(JSON.stringify(value)));
        return value;
    }

    async delete(namespace, key) {
        return this.namespace(namespace).delete(key);
    }

    async list(namespace, prefix) {
        const bucket = this.namespace(namespace);
        const results = [];
        bucket.forEach(function (value, key) {
            if (!prefix || key.indexOf(prefix) === 0) {
                results.push(JSON.parse(JSON.stringify(value)));
            }
        });
        return results;
    }
};

// A JSON file on disk. Writes are serialised so that two concurrent requests
// cannot interleave and lose a record.
export class FileStorage {
    constructor(filePath) {
        this.filePath = filePath;
        this.state = null;
        this.queue = Promise.resolve();
    }

    async load() {
        if (this.state) { return this.state; }
        const fs = await import("node:fs/promises");
        try {
            const raw = await fs.readFile(this.filePath, "utf8");
            this.state = JSON.parse(raw);
        } catch (error) {
            this.state = {};
        }
        return this.state;
    }

    async save() {
        const fs = await import("node:fs/promises");
        const path = await import("node:path");
        await fs.mkdir(path.dirname(this.filePath), { recursive: true });
        await fs.writeFile(this.filePath, JSON.stringify(this.state, null, 2), "utf8");
    }

    async run(action) {
        const result = this.queue.then(async () => {
            await this.load();
            const value = await action(this.state);
            await this.save();
            return value;
        });
        this.queue = result.catch(function () { return null; });
        return result;
    }

    async get(namespace, key) {
        return this.run(function (state) {
            const bucket = state[namespace] || {};
            const value = bucket[key];
            return value === undefined ? null : JSON.parse(JSON.stringify(value));
        });
    }

    async put(namespace, key, value) {
        return this.run(function (state) {
            if (!state[namespace]) { state[namespace] = {}; }
            state[namespace][key] = JSON.parse(JSON.stringify(value));
            return value;
        });
    }

    async delete(namespace, key) {
        return this.run(function (state) {
            const bucket = state[namespace] || {};
            const existed = Object.prototype.hasOwnProperty.call(bucket, key);
            delete bucket[key];
            return existed;
        });
    }

    async list(namespace, prefix) {
        return this.run(function (state) {
            const bucket = state[namespace] || {};
            const results = [];
            Object.keys(bucket).forEach(function (key) {
                if (!prefix || key.indexOf(prefix) === 0) {
                    results.push(JSON.parse(JSON.stringify(bucket[key])));
                }
            });
            return results;
        });
    }
}

// Cloudflare KV. The namespace is a single KV binding and the collection name
// is folded into the key.
export class KvStorage {
    constructor(binding) {
        this.binding = binding;
    }

    key(namespace, key) {
        return namespace + ":" + key;
    }

    async get(namespace, key) {
        const raw = await this.binding.get(this.key(namespace, key), "json");
        return raw === null || raw === undefined ? null : raw;
    }

    async put(namespace, key, value) {
        await this.binding.put(this.key(namespace, key), JSON.stringify(value));
        return value;
    }

    async delete(namespace, key) {
        await this.binding.delete(this.key(namespace, key));
    }

    async list(namespace, prefix) {
        const results = [];
        let cursor = null;

        do {
            const page = await this.binding.list({ prefix: this.key(namespace, prefix || ""), cursor: cursor });
            page.keys.forEach(function (entry) {
                results.push({ __key: entry.name });
            });
            cursor = page.list_complete ? null : page.cursor;
        } while (cursor);

        const records = [];
        for (const entry of results) {
            const name = entry.__key.slice(this.key(namespace, "").length);
            const value = await this.get(namespace, name);
            if (value) { records.push(value); }
        }
        return records;
    }
}

// Chooses the adapter that matches the environment the service runs in.
export function createStorage(options) {
    const settings = options || {};

    if (settings.kv) { return new KvStorage(settings.kv); }
    if (settings.filePath) { return new FileStorage(settings.filePath); }
    return new MemoryStorage();
}
