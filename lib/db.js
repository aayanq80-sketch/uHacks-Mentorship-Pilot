// Returns a Redis client. On Vercel this is Upstash Redis (added from the Storage tab).
// Locally (npm run dev) it is an in-memory mock, so you can try everything without setup.
let client;
export async function db() {
  if (client) return client;
  if (process.env.MOCK_REDIS) {
    const { MockRedis } = await import('../dev/mock.js');
    client = new MockRedis();
  } else {
    const { Redis } = await import('@upstash/redis');
    const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
    if (!url || !token) throw new Error('Database env vars missing');
    client = new Redis({ url, token });
  }
  return client;
}
