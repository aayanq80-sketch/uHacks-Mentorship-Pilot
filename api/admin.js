import { wrap, fail, body, checkAdmin, removeSlot, publicPro } from '../lib/util.js';

// Organizer view. GET lists everything. POST removes a booking, a slot or a professional.
export default wrap(async (req, res, r) => {
  if (req.method === 'GET') {
    checkAdmin(req.query.key);
    const ids = await r.smembers('pros');
    const out = [];
    for (const id of ids) {
      const pro = await r.get(`pro:${id}`);
      if (!pro) continue;
      const sids = await r.smembers(`pro:${id}:slots`);
      const slots = [];
      for (const s of sids) {
        const slot = await r.get(`slot:${s}`);
        if (!slot) continue;
        const bookings = Object.values((await r.hgetall(`slot:${s}:book`)) || {});
        slots.push({ ...slot, bookings });
      }
      slots.sort((a, b) => new Date(a.start) - new Date(b.start));
      out.push({ ...publicPro(pro), token: pro.token, slots });
    }
    out.sort((a, b) => a.name.localeCompare(b.name));
    return res.status(200).json({ pros: out });
  }
  if (req.method === 'POST') {
    const b = body(req);
    checkAdmin(b.key);
    if (b.action === 'removeBooking') {
      await r.hdel(`slot:${b.slotId}:book`, String(b.email).toLowerCase());
    } else if (b.action === 'removeSlot') {
      const slot = await r.get(`slot:${b.slotId}`);
      if (slot) await removeSlot(r, slot.proId, b.slotId);
    } else if (b.action === 'removePro') {
      const sids = await r.smembers(`pro:${b.id}:slots`);
      for (const s of sids) await removeSlot(r, b.id, s);
      await r.del(`pro:${b.id}:slots`);
      await r.del(`pro:${b.id}`);
      await r.srem('pros', b.id);
    } else fail(400, 'Unknown action');
    return res.status(200).json({ ok: true });
  }
  fail(405, 'Method not allowed');
});
