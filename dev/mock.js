// Tiny in-memory stand-in for Upstash Redis, used only for local testing.
const clone = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
export class MockRedis {
  constructor() { this.d = new Map(); }
  async get(k) { return this.d.has(k) ? clone(this.d.get(k)) : null; }
  async set(k, v) { this.d.set(k, clone(v)); return 'OK'; }
  async del(k) { return this.d.delete(k) ? 1 : 0; }
  async sadd(k, v) { const s = this.d.get(k) || new Set(); const n = s.has(v) ? 0 : 1; s.add(v); this.d.set(k, s); return n; }
  async srem(k, v) { const s = this.d.get(k); return s && s.delete(v) ? 1 : 0; }
  async smembers(k) { return [...(this.d.get(k) || [])]; }
  async hsetnx(k, f, v) { const h = this.d.get(k) || new Map(); if (h.has(f)) return 0; h.set(f, clone(v)); this.d.set(k, h); return 1; }
  async hlen(k) { return (this.d.get(k) || new Map()).size; }
  async hdel(k, f) { const h = this.d.get(k); return h && h.delete(f) ? 1 : 0; }
  async hgetall(k) { const h = this.d.get(k); if (!h || !h.size) return null; return Object.fromEntries([...h].map(([a, b]) => [a, clone(b)])); }
  pipeline() {
    const calls = []; const self = this;
    const p = new Proxy({}, { get(_, name) {
      if (name === 'exec') return async () => { const out = []; for (const [n, a] of calls) out.push(await self[n](...a)); return out; };
      return (...args) => { calls.push([name, args]); return p; };
    } });
    return p;
  }
}
