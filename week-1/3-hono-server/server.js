import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import {
  PUBLIC_URL,
  TELEGRAM_BOT_TOKEN,
  TELEGRAM_WEBHOOK_SECRET,
} from './secrets.mjs';

const PORT = Number(process.env.PORT) || 3000;

export const app = new Hono();

app.get('/echo', (c) => {
  const query = Object.create(null);
  const url = new URL(c.req.url);

  for (const [key, value] of url.searchParams) {
    if (query[key] === undefined) {
      query[key] = value;
    } else if (Array.isArray(query[key])) {
      query[key].push(value);
    } else {
      query[key] = [query[key], value];
    }
  }

  return c.json(query);
});

app.get('/technologies', (c) => {
  const technologies = [
    { name: 'JavaScript', category: 'Language' },
    { name: 'Node.js', category: 'Runtime' },
    { name: 'npm', category: 'Package manager' },
    { name: 'HTTP', category: 'Protocol' },
    { name: 'REST API', category: 'Architecture' },
  ];

  return c.json(technologies);
});

app.get('/schedule', (c) => {
  const schedule = [
    { day: 'Monday', time: '18:00', topic: 'Node.js basics' },
    { day: 'Wednesday', time: '18:00', topic: 'HTTP and REST API' },
    { day: 'Friday', time: '18:00', topic: 'Practice' },
  ];

  return c.json(schedule);
});

app.post('/webhook/telegram', async (c) => {
  if (TELEGRAM_WEBHOOK_SECRET) {
    const secret = c.req.header('X-Telegram-Bot-Api-Secret-Token');

    if (secret !== TELEGRAM_WEBHOOK_SECRET) {
      return c.json({ error: 'Forbidden' }, 403);
    }
  }

  const update = await c.req.json().catch(() => null);

  if (!update) {
    return c.json({ error: 'Bad Request' }, 400);
  }

  const message = update.message;

  if (message) {
    const author = message.from?.username ?? message.from?.id ?? 'unknown';
    console.log(`[telegram] ${author}: ${message.text ?? '<no text>'}`);
  } else {
    console.log('[telegram] update:', JSON.stringify(update));
  }

  return c.json({ ok: true });
});

app.post('/webhook/telegram/set', async (c) => {
  if (!TELEGRAM_BOT_TOKEN) {
    return c.json(
      { error: 'TELEGRAM_BOT_TOKEN is not set in secrets.mjs' },
      500,
    );
  }

  const url = `${PUBLIC_URL.replace(/\/+$/, '')}/webhook/telegram`;

  const response = await fetch(
    `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url,
        allowed_updates: ['message'],
        ...(TELEGRAM_WEBHOOK_SECRET
          ? { secret_token: TELEGRAM_WEBHOOK_SECRET }
          : {}),
      }),
    },
  );

  const data = await response.json().catch(() => ({}));

  return c.json(data, response.status);
});

const methodNotAllowed = (c) => {
  c.header('Allow', 'GET');
  return c.json({ error: 'Method Not Allowed' }, 405);
};

app.all('/echo', methodNotAllowed);
app.all('/technologies', methodNotAllowed);
app.all('/schedule', methodNotAllowed);

app.notFound((c) => c.json({ error: 'Not Found' }, 404));

export const server = serve(
  {
    fetch: app.fetch,
    port: PORT,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  },
);
