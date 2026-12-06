import { wrap, fail } from '../lib/util.js';

// Public list of professionals and their open time slots. No student data, no meeting links.
export default wrap(async (req, res, r) => {
  if (req.method !== 'GET') fail(405, 'Method not allowed');
  const ids = await r.smembers('pros');
  if (!ids.length) return res.status(200).json({ pros: [] });

  let p = r.pipeline();
  ids.forEach((id) => { p.get(`pro:${id}`); p.smembers(`pro:${id}:slots`); });
  const out = await p.exec();

  const pros = [];
  const slotIds = [];
  ids.forEach((id, i) => {
    const pro = out[i * 2];
    const sids = out[i * 2 + 1] || [];
    if (!pro) return;
    pros.push({ id, pro, sids });
    slotIds.push(...sids);
  });

  const slots = {};
  if (slotIds.length) {
    p = r.pipeline();
    slotIds.forEach((s) => { p.get(`slot:${s}`); p.hlen(`slot:${s}:book`); });
    const o = await p.exec();
    slotIds.forEach((s, i) => { slots[s] = { slot: o[i * 2], taken: o[i * 2 + 1] || 0 }; });
  }

  const now = Date.now();
  const result = pros
    .map(({ id, pro, sids }) => ({
      id,
      name: pro.name,
      role: pro.role,
      company: pro.company,
      linkedin: pro.linkedin,
      bio: pro.bio,
      slots: sids
        .map((s) => slots[s])
        .filter((x) => x && x.slot && new Date(x.slot.start).getTime() > now)
        .map(({ slot, taken }) => ({
          id: slot.id, start: slot.start, duration: slot.duration, left: Math.max(0, slot.cap - taken),
        }))
        .sort((a, b) => new Date(a.start) - new Date(b.start)),
    }))
    .filter((p) => p.slots.length)
    .sort((a, b) => a.name.localeCompare(b.name));

  res.status(200).json({ pros: result });
});
