import { wrap, fail, body, clean, isUrl, rid, authPro, publicPro } from '../lib/util.js';

// Create a professional profile (needs the invite code), or update one (needs the private token).
export default wrap(async (req, res, r) => {
  if (req.method !== 'POST') fail(405, 'Method not allowed');
  const b = body(req);
  const fields = {
    name: clean(b.name, 80),
    role: clean(b.role, 80),
    company: clean(b.company, 80),
    linkedin: clean(b.linkedin, 200),
    bio: clean(b.bio, 240),
    link: clean(b.link, 300),
  };
  if (!fields.name || !fields.company) fail(400, 'Please add your name and company');
  if (!isUrl(fields.link)) fail(400, 'Please add your Zoom or Meet link (starting with https://)');
  if (fields.linkedin && !isUrl(fields.linkedin)) fail(400, 'LinkedIn should be a full link starting with https://');

  if (b.id) {
    const pro = await authPro(r, b.id, b.token);
    const updated = { ...pro, ...fields };
    await r.set(`pro:${b.id}`, updated);
    return res.status(200).json({ id: b.id, pro: publicPro(updated) });
  }

  const code = process.env.PRO_CODE;
  if (code && clean(b.code, 100) !== code) fail(401, 'That invite code is not right');

  const id = rid(5);
  const token = rid(16);
  await r.set(`pro:${id}`, { id, token, ...fields, created: Date.now() });
  await r.sadd('pros', id);
  res.status(200).json({ id, token });
});
