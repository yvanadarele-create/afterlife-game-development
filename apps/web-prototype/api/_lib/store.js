// Storage behind the API. Production uses a private Vercel Blob store (nothing in it is
// publicly readable). Tests and the local dev server use an in-memory store instead.

export class MemoryStore {
  constructor() { this.items = new Map(); this.kind = 'memory'; }
  async put(path, text) { this.items.set(path, { text, at: new Date() }); }
  async get(path) { const v = this.items.get(path); return v ? v.text : null; }
  async del(path) { this.items.delete(path); }
  async list(prefix) { return [...this.items.keys()].filter((k) => k.startsWith(prefix)); }
}

export class BlobStore {
  constructor() { this.kind = 'blob'; this.sdk = null; }
  async lib() { return (this.sdk ??= await import('@vercel/blob')); }
  async put(path, text) {
    const { put } = await this.lib();
    await put(path, text, { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' });
  }
  async get(path) {
    const { get } = await this.lib();
    const r = await get(path, { access: 'private', useCache: false });
    if (!r || r.statusCode !== 200) return null;
    return await new Response(r.stream).text();
  }
  async del(path) { const { del } = await this.lib(); await del(path); }
  async list(prefix) { const { list } = await this.lib(); const r = await list({ prefix, limit: 1000 }); return r.blobs.map((b) => b.pathname); }
}

let current;
/** Returns the configured store, or null when no storage is connected (the API then says so). */
export function getStore() {
  if (globalThis.__afterlifeStore) return globalThis.__afterlifeStore;
  if (current !== undefined) return current;
  const env = globalThis.process?.env ?? {};
  current = env.BLOB_READ_WRITE_TOKEN || (env.BLOB_STORE_ID && env.VERCEL_OIDC_TOKEN) ? new BlobStore() : null;
  return current;
}
