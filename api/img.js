// Shows a picture a customer sent on WhatsApp (e.g. a payment screenshot). Kept for 14 days.
const db = require('./_store');

module.exports = async (req, res) => {
  const id = String((req.query && req.query.id) || new URL(req.url, 'http://x').searchParams.get('id') || '');
  if (!/^\w{12,40}$/.test(id) || !db.ready) return res.status(404).send('Not found');
  const data = await db.cmd('GET', 'orda:img:' + id).catch(() => null);
  const m = /^data:(image\/[\w.+-]+);base64,(.+)$/.exec(data || '');
  if (!m) return res.status(404).send('Not found');
  res.setHeader('Content-Type', m[1]);
  res.setHeader('Cache-Control', 'private, max-age=86400');
  return res.status(200).send(Buffer.from(m[2], 'base64'));
};
