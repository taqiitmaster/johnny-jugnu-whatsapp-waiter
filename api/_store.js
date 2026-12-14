// Tiny client for Upstash Redis over HTTPS (Vercel → Storage → Upstash for Redis).
// Vercel adds the URL and token as environment variables when you connect the database.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';

const ready = Boolean(URL_ && TOKEN);

async function cmd(...args) {
  if (!ready) throw new Error('Database not connected');
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(args.map(String)),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error('Database error: ' + (j.error || r.status));
  return j.result;
}

module.exports = { ready, cmd };
