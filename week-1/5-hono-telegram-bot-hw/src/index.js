import { serve } from '@hono/node-server';
import { createTelegramApi } from './adapter/telegramApi.js';
import { createFrankfurterApi } from './adapter/frankfurterApi.js';
import { createWeatherApi } from './adapter/weatherApi.js';
import { createConvertCommand } from './application/convertCommand.js';
import { createComplimentCommand } from './application/complimentCommand.js';
import { createStartCommand } from './application/startCommand.js';
import { createTimeCommand } from './application/timeCommand.js';
import { createWeatherCommand } from './application/weatherCommand.js';
import { createApp } from './presentation/app.js';
import {
  PUBLIC_URL,
  TELEGRAM_BOT_TOKEN,
  TELEGRAM_WEBHOOK_SECRET,
  WEATHER_API_KEY,
} from '../secrets.mjs';

const PORT = Number(process.env.PORT) || 3000;

const telegramApi = createTelegramApi(TELEGRAM_BOT_TOKEN);
const weatherApi = createWeatherApi(WEATHER_API_KEY);
const exchangeRates = createFrankfurterApi();
const startCommand = createStartCommand({
  sendMessage: telegramApi.sendMessage,
});
const weatherCommand = createWeatherCommand({
  weatherApi,
  sendMessage: telegramApi.sendMessage,
});
const timeCommand = createTimeCommand({
  weatherApi,
  sendMessage: telegramApi.sendMessage,
});
const convertCommand = createConvertCommand({
  exchangeRates,
  sendMessage: telegramApi.sendMessage,
});
const complimentCommand = createComplimentCommand({
  sendMessage: telegramApi.sendMessage,
});

export const app = createApp({
  telegramApi,
  startCommand,
  weatherCommand,
  timeCommand,
  convertCommand,
  complimentCommand,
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
