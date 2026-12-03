import { serve } from '@hono/node-server';
import { createTelegramApi } from './adapter/telegramApi.js';
import { delay } from './adapter/delay.js';
import { createRepeatMessage } from './application/repeatMessage.js';
import { createApp } from './presentation/app.js';
import {
  PUBLIC_URL,
  TELEGRAM_BOT_TOKEN,
  TELEGRAM_WEBHOOK_SECRET,
} from '../secrets.mjs';

const PORT = Number(process.env.PORT) || 3000;

const telegramApi = createTelegramApi(TELEGRAM_BOT_TOKEN);
const repeatMessage = createRepeatMessage({
  sendMessage: telegramApi.sendMessage,
  delay,
});

export const app = createApp({
  telegramApi,
  repeatMessage,
  publicUrl: PUBLIC_URL,
  webhookSecret: TELEGRAM_WEBHOOK_SECRET,
});

export const server = serve(
  {
    fetch: app.fetch,
    port: PORT,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  },
);
