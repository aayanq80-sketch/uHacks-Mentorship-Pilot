import { wrap, fail, body, clean, isEmail } from '../lib/util.js';

// A student books a slot. Returns the meeting link only after a successful booking.
export default wrap(async (req, res, r) => {
  if (req.method !== 'POST') fail(405, 'Method not allowed');
  const b = body(req);
  const name = clean(b.name, 80);
  const email = clean(b.email, 120).toLowerCase();
  const school = clean(b.school, 80);
  if (!name) fail(400, 'Please add your name');
  if (!isEmail(email)) fail(400, 'Please add a valid email');

  const slot = await r.get(`slot:${clean(b.slotId, 40)}`);
  if (!slot) fail(404, 'That time is no longer available');
  if (new Date(slot.start).getTime() < Date.now()) fail(400, 'That time has passed');
  const pro = await r.get(`pro:${slot.proId}`);
  if (!pro) fail(404, 'That professional is no longer available');

  const key = `slot:${slot.id}:book`;
  const added = await r.hsetnx(key, email, { name, email, school, at: Date.now() });
  if (!added) fail(409, 'You already booked this time');
  const count = await r.hlen(key);
  if (count > slot.cap) {
    await r.hdel(key, email);
    fail(409, 'Sorry, that time just filled up. Please pick another.');
  }
  res.status(200).json({
    link: pro.link,
    start: slot.start,
    duration: slot.duration,
    pro: { name: pro.name, role: pro.role, company: pro.company },
  });
});
