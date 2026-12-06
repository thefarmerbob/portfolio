// Claude Vision at maradumitru.com/claude-vision/api/ask.
// Takes a picture of the page + a zoom around the gaze point + the sign's instruction, asks Claude,
// and streams the answer back as newline-separated JSON: {"text": "..."} pieces, or {"error": "..."}.
// Uses the site's ANTHROPIC_API_KEY, so it only accepts this one shape of request (no free-form proxy),
// and caps how many questions one visitor, and the whole site, can ask per day.
//
// Plain fetch rather than the Anthropic SDK: this site has no build step or package.json, and the
// one Claude call here is a single streamed request.

const MODEL = 'claude-opus-5-5';
const MAX_TOKENS = 4000;           // answers go in a small bubble; includes thinking
const PER_VISITOR_PER_DAY = 15;
const SITE_PER_DAY = 200;          // per Cloudflare data centre (the counters live in its cache)
const MAX_PROMPT = 500;
const MAX_IMAGE_B64 = 3_000_000;   // ~2.2 MB of JPEG each; the page sends ~1568 px images
const ALLOWED_ORIGINS = [/^https:\/\/(www\.)?maradumitru\.com$/, /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/];

const SYSTEM = 'You answer questions about what the user is looking at on their screen. '
  + 'Your answer appears in a small floating bubble, so be brief and plain: a few sentences, no headings.';

const MOCK = 'This is a placeholder answer: the site has no Claude API key set up yet, so real answers are switched off.';

const json = (body, status, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
});

export async function onRequestPost(context) {
  try {
    return await handle(context);
  } catch (err) {
    console.error('claude-vision ask failed', err);
    return json({ error: 'Something went wrong on the server' }, 500);
  }
}

async function handle(context) {
  const { request, env } = context;
  const waitUntil = (p) => context.waitUntil(p); // keep it bound to the context
  const origin = request.headers.get('Origin') ?? '';
  if (!ALLOWED_ORIGINS.some((re) => re.test(origin))) return json({ error: 'Not allowed from this site' }, 403);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Bad request' }, 400);
  }
  const { prompt, full, crop, gaze } = body ?? {};
  const isImage = (s) => typeof s === 'string' && s.length > 100 && s.length <= MAX_IMAGE_B64 && /^[A-Za-z0-9+/=]+$/.test(s.slice(0, 200));
  const isInt = (n) => Number.isInteger(n) && n >= 0 && n < 20000;
  if (typeof prompt !== 'string' || !prompt.trim() || prompt.length > MAX_PROMPT || !isImage(full) || !isImage(crop)
      || !gaze || !isInt(gaze.x) || !isInt(gaze.y) || !isInt(gaze.width) || !isInt(gaze.height)) {
    return json({ error: 'Bad request' }, 400);
  }

  // Daily limits, counted before asking so a burst can't slip past them.
  const day = new Date().toISOString().slice(0, 10);
  const visitor = await hash(request.headers.get('CF-Connecting-IP') ?? 'unknown');
  const mine = await counter(`visitor/${visitor}/${day}`);
  if (mine.count >= PER_VISITOR_PER_DAY) return json({ error: 'That’s all the questions for today from here. Come back tomorrow.' }, 429);
  const site = await counter(`site/${day}`);
  if (site.count >= SITE_PER_DAY) return json({ error: 'The site has used up today’s questions. Come back tomorrow.' }, 429);
  // Only questions Claude actually takes count against the limits.
  const count = () => {
    waitUntil(mine.save(mine.count + 1));
    waitUntil(site.save(site.count + 1));
    return { 'X-Questions-Left': String(PER_VISITOR_PER_DAY - mine.count - 1) };
  };

  if (!env.ANTHROPIC_API_KEY) return stream(mockAnswer(), count());

  const text = `${prompt.trim()}\n\nImage 1 is my whole screen (${gaze.width}×${gaze.height} px). I'm looking at roughly `
    + `(${gaze.x}, ${gaze.y}) in it — webcam eye tracking, so it can be off by a few centimetres. `
    + 'Image 2 is a zoom of that area. Answer about what I am looking at.';
  const image = (data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } });

  let upstream;
  try {
    upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2026-10-21',
        'anthropic-beta': 'server-side-fallback-2026-07-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        stream: true,
        fallbacks: 'default', // if a safety check declines, the API retries on a suitable model
        output_config: { effort: 'low' }, // quick answers for the bubble
        system: SYSTEM,
        messages: [{ role: 'user', content: [image(full), image(crop), { type: 'text', text }] }],
      }),
    });
  } catch {
    return json({ error: 'Can’t reach Claude right now' }, 500);
  }
  // Not 502/503/504: Cloudflare replaces those with its own page and the message is lost.
  if (!upstream.ok) {
    const detail = await upstream.json().then((b) => b?.error?.message).catch(() => null);
    console.error('claude-vision upstream', upstream.status, detail);
    return json({ error: describeStatus(upstream.status, detail) }, 500);
  }
  return stream(relay(upstream.body), count());
}

function describeStatus(status, detail) {
  if (status === 401 || status === 403) return 'The site’s API key isn’t working';
  if (status === 429) return 'Claude is busy, try again in a moment';
  if (status === 529 || status >= 500) return 'Claude is overloaded, try again in a moment';
  return `Claude said ${status}${detail ? `: ${detail}` : ''}`;
}

// Reads Claude's server-sent events and passes on just the answer text.
async function* relay(body) {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    const events = buf.split('\n\n');
    buf = events.pop();
    for (const event of events) {
      const data = event.split('\n').find((l) => l.startsWith('data:'));
      if (!data) continue;
      let msg;
      try {
        msg = JSON.parse(data.slice(5));
      } catch {
        continue;
      }
      if (msg.type === 'content_block_delta' && msg.delta?.type === 'text_delta') yield { text: msg.delta.text };
      else if (msg.type === 'message_delta' && msg.delta?.stop_reason === 'refusal') yield { text: '\n(Claude declined to answer this one.)' };
      else if (msg.type === 'error') yield { error: msg.error?.type === 'overloaded_error' ? 'Claude is overloaded, try again in a moment' : 'Claude stopped partway, try again' };
    }
  }
}

async function* mockAnswer() {
  for (const word of MOCK.split(' ')) {
    yield { text: `${word} ` };
    await new Promise((r) => setTimeout(r, 40));
  }
}

function stream(messages, headers) {
  const enc = new TextEncoder();
  const out = new ReadableStream({
    async start(controller) {
      try {
        for await (const m of messages) controller.enqueue(enc.encode(`${JSON.stringify(m)}\n`));
      } catch {
        controller.enqueue(enc.encode(`${JSON.stringify({ error: 'The answer got cut off, try again' })}\n`));
      }
      controller.close();
    },
  });
  return new Response(out, { headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
}

// Visitors are counted by a hash of their IP address; the address itself isn't kept.
async function hash(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`claude-vision:v2:${text}`));
  return [...new Uint8Array(digest)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}

// A counter kept in Cloudflare's cache for a day. Best effort: it is per data centre and two requests
// landing at the same instant can both read the same count.
async function counter(key) {
  const cache = caches.default;
  const url = `https://claude-vision.counters/${key}`;
  const hit = await cache.match(url);
  const count = hit ? Number(await hit.text()) || 0 : 0;
  return { count, save: (n) => cache.put(url, new Response(String(n), { headers: { 'Cache-Control': 'max-age=86400' } })) };
}
