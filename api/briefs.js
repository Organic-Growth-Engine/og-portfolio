// Runs only on Vercel. Never expose SUPABASE_SECRET_KEY to the browser.
const LIMITS = { name: 60, brand: 80, service: 60, timeline: 60, email: 254 };

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ error: 'Invalid request.' });
  }
  // The hidden "website" field is only ever filled in by bots.
  if (body?.website) return res.status(200).json({ success: true });

  const brief = {};
  for (const [field, limit] of Object.entries(LIMITS)) {
    const value = typeof body?.[field] === 'string' ? body[field].trim() : '';
    if (!value || value.length > limit) {
      return res.status(400).json({ error: `Please check the ${field} field.` });
    }
    brief[field] = value;
  }
  brief.email = brief.email.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(brief.email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return res.status(503).json({ error: 'Service unavailable. Please try again later.' });
  try {
    const response = await fetch(`${url.replace(/\/$/, '')}/rest/v1/project_briefs`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(brief),
      signal: AbortSignal.timeout(10000),
    });
    if (response.ok) return res.status(200).json({ success: true });
    console.error('Project brief insert failed:', response.status);
  } catch {
    console.error('Project briefs service unreachable');
  }
  return res.status(502).json({ error: "Your brief didn't send. Please try again." });
};
