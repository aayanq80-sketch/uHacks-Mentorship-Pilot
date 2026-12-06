import { wrap, fail, body, authPro, addSlots, removeSlot } from '../lib/util.js';

// POST adds time slots. DELETE removes one. Both need the professional's private token.
export default wrap(async (req, res, r) => {
  const b = body(req);
  const pro = await authPro(r, b.id, b.token);
  if (req.method === 'POST') {
    const starts = Array.isArray(b.starts) ? b.starts : [];
    if (!starts.length) fail(400, 'Add at least one time');
    await addSlots(r, pro.id, starts, b.duration, b.cap);
    return res.status(200).json({ ok: true });
  }
  if (req.method === 'DELETE') {
    const owned = await r.smembers(`pro:${pro.id}:slots`);
    if (!owned.includes(b.slotId)) fail(404, 'Slot not found');
    await removeSlot(r, pro.id, b.slotId);
    return res.status(200).json({ ok: true });
  }
  fail(405, 'Method not allowed');
});
