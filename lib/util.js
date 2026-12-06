import crypto from 'node:crypto';

export const rid = (n = 6) => crypto.randomBytes(n).toString('hex');
export const clean = (s, max = 200) => String(s ?? '').trim().slice(0, max);
export const isUrl = (s) => /^https?:\/\/\S+$/i.test(s);
export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

export function fail(status, message) {
  const e = new Error(message);
  e.status = status;
  throw e;
}

// Wraps a handler: gives it the database and turns thrown errors into JSON responses.
export function wrap(fn) {
  return async (req, res) => {
    try {
      const { db } = await import('./db.js');
      await fn(req, res, await db());
    } catch (e) {
      if (e.status) return res.status(e.status).json({ error: e.message });
      console.error(e);
      res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
  };
}

export function body(req) {
  const b = req.body;
  if (!b) return {};
  if (typeof b === 'string') { try { return JSON.parse(b); } catch { return {}; } }
  return b;
}

// Loads a professional and checks their private token.
export async function authPro(r, id, token) {
  if (!id || !token) fail(401, 'Missing link details');
  const pro = await r.get(`pro:${id}`);
  if (!pro || pro.token !== token) fail(401, 'This manage link is not valid');
  return pro;
}

export function publicPro(pro) {
  const { token, ...rest } = pro;
  return rest;
}

export function checkAdmin(key) {
  if (!process.env.ADMIN_KEY) fail(503, 'Admin is not set up (add ADMIN_KEY in Vercel)');
  if (key !== process.env.ADMIN_KEY) fail(401, 'Wrong admin key');
}

// Validates and creates slots for a professional.
export async function addSlots(r, proId, starts, duration, cap) {
  const dur = Math.min(60, Math.max(10, parseInt(duration, 10) || 20));
  const capacity = Math.min(6, Math.max(1, parseInt(cap, 10) || 3));
  const existing = await r.smembers(`pro:${proId}:slots`);
  if (existing.length + starts.length > 60) fail(400, 'That is too many time slots (max 60)');
  const made = [];
  for (const s of starts) {
    const t = new Date(s);
    if (isNaN(t.getTime())) fail(400, 'One of the times is not valid');
    if (t.getTime() < Date.now()) fail(400, 'Times must be in the future');
    const id = rid(5);
    await r.set(`slot:${id}`, { id, proId, start: t.toISOString(), duration: dur, cap: capacity });
    await r.sadd(`pro:${proId}:slots`, id);
    made.push(id);
  }
  return made;
}

export async function removeSlot(r, proId, slotId) {
  await r.srem(`pro:${proId}:slots`, slotId);
  await r.del(`slot:${slotId}`);
  await r.del(`slot:${slotId}:book`);
}
