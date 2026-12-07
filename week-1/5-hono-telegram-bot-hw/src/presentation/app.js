import { Hono } from 'hono';
import { createTelegramWebhookHandler } from './telegramWebhook.js';

export function createApp({
  telegramApi,
  startCommand,
  weatherCommand,
  timeCommand,
  convertCommand,
  complimentCommand,
  publicUrl = '',
  webhookSecret = '',
}) {
  const app = new Hono();

  app.post(
    '/webhook/telegram',
    createTelegramWebhookHandler({
      startCommand,
      weatherCommand,
      timeCommand,
      convertCommand,
      complimentCommand,
      webhookSecret,
    }),
  );

  app.post('/webhook/telegram/set', async (c) => {
    if (!publicUrl) {
      return c.json(
        { error: 'PUBLIC_URL is not set in secrets.mjs' },
        500,
      );
    }

    const url = `${publicUrl.replace(/\/+$/, '')}/webhook/telegram`;

    try {
      const result = await telegramApi.setWebhook({
        url,
        secretToken: webhookSecret,
      });

      return c.json(result);
    } catch (err) {
      console.error('[telegram] Webhook setup error:', err.message);
      return c.json({ error: err.message }, 502);
    }
  });

  app.notFound((c) => c.json({ error: 'Not Found' }, 404));

  return app;
}
