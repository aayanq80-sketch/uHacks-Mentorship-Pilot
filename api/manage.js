import { wrap, fail, authPro, publicPro } from '../lib/util.js';

// A professional sees their profile, their slots and who booked them.
export default wrap(async (req, res, r) => {
  if (req.method !== 'GET') fail(405, 'Method not allowed');
  const { id, token } = req.query;
  const pro = await authPro(r, id, token);
  const sids = await r.smembers(`pro:${id}:slots`);
  let slots = [];
  if (sids.length) {
    const p = r.pipeline();
    sids.forEach((s) => { p.get(`slot:${s}`); p.hgetall(`slot:${s}:book`); });
    const o = await p.exec();
    slots = sids.map((s, i) => ({ ...o[i * 2], bookings: Object.values(o[i * 2 + 1] || {}) })).filter((s) => s.id);
    slots.sort((a, b) => new Date(a.start) - new Date(b.start));
  }
  res.status(200).json({ pro: publicPro(pro), slots });
});
