import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COMPLIMENTS,
  createComplimentCommand,
  pickCompliment,
} from '../src/application/complimentCommand.js';
import {
  buildConversionMessage,
  createConvertCommand,
} from '../src/application/convertCommand.js';
import {
  START_MESSAGE,
  createStartCommand,
} from '../src/application/startCommand.js';
import {
  buildTimeMessage,
  createTimeCommand,
} from '../src/application/timeCommand.js';
import {
  buildWeatherMessage,
  createWeatherCommand,
} from '../src/application/weatherCommand.js';
import { createApp } from '../src/presentation/app.js';

function createFixture({ publicUrl = 'https://example.com', webhookSecret = '' } = {}) {
  const events = [];
  const sentMessages = [];
  const webhookCalls = [];
  const weatherCalls = [];
  const timeCalls = [];
  const rateCalls = [];

  const telegramApi = {
    async setWebhook(payload) {
      webhookCalls.push(payload);
      return { ok: true, result: true };
    },
    async sendMessage(chatId, text) {
      events.push('send');
      sentMessages.push({ chatId, text });
      return { message_id: 1 };
    },
  };

  const weatherApi = {
    async getCurrent(city) {
      weatherCalls.push(city);
      return { tempC: 5.4, condition: 'Облачно' };
    },
    async getLocalTime(city) {
      timeCalls.push(city);
      return { localtime: '2026-12-04 18:42', tzId: 'Europe/Minsk' };
    },
  };

  const exchangeRates = {
    async getRate(base, quote) {
      rateCalls.push({ base, quote });
      return { rate: 1.085 };
    },
  };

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
    random: () => 0,
  });

  const app = createApp({
    telegramApi,
    startCommand,
    weatherCommand,
    timeCommand,
    convertCommand,
    complimentCommand,
    publicUrl,
    webhookSecret,
  });

  return {
    app,
    events,
    sentMessages,
    webhookCalls,
    weatherCalls,
    timeCalls,
    rateCalls,
    telegramApi,
  };
}

function sendUpdate(app, update, { secret, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };

  if (secret !== undefined) {
    headers['X-Telegram-Bot-Api-Secret-Token'] = secret;
  }

  return app.request('/webhook/telegram', {
    method: 'POST',
    headers,
    body: body ?? JSON.stringify(update),
  });
}

test('removed HTTP routes return 404', async () => {
  const { app } = createFixture();

  for (const path of ['/legacy', '/technologies', '/schedule']) {
    const response = await app.request(path);
    assert.equal(response.status, 404);
  }
});

test('validates the Telegram webhook secret', async () => {
  const { app, events } = createFixture({ webhookSecret: 'test-secret' });
  const update = {
    update_id: 1,
    message: { chat: { id: 10 }, text: '/start' },
  };

  const forbidden = await sendUpdate(app, update);
  const wrongSecret = await sendUpdate(app, update, { secret: 'wrong' });
  const accepted = await sendUpdate(app, update, { secret: 'test-secret' });

  assert.equal(forbidden.status, 403);
  assert.equal(wrongSecret.status, 403);
  assert.equal(accepted.status, 200);
  assert.deepEqual(events, ['send']);
});

test('rejects malformed webhook JSON', async () => {
  const { app, events } = createFixture();
  const response = await sendUpdate(app, null, { body: '{' });

  assert.equal(response.status, 400);
  assert.deepEqual(events, []);
});

test('ignores text messages that are not commands', async () => {
  const { app, events, sentMessages } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 2,
    message: {
      from: { username: 'tester' },
      chat: { id: 42 },
      text: 'Hello',
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.deepEqual(events, []);
  assert.deepEqual(sentMessages, []);
});

test('replies to /start immediately with a greeting and command list', async () => {
  const { app, events, sentMessages } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 5,
    message: {
      from: { username: 'tester' },
      chat: { id: 42 },
      text: '/start',
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.deepEqual(events, ['send']);
  assert.deepEqual(sentMessages, [{ chatId: 42, text: START_MESSAGE }]);
  assert.match(START_MESSAGE, /Привет/);
  assert.match(START_MESSAGE, /\/start/);
  assert.match(START_MESSAGE, /\/weather/);
  assert.match(START_MESSAGE, /\/time/);
  assert.match(START_MESSAGE, /\/convert/);
  assert.match(START_MESSAGE, /\/compliment/);
});

test('returns a random compliment from the local list', async () => {
  const { app, events, sentMessages } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 13,
    message: {
      from: { username: 'tester' },
      chat: { id: 42 },
      text: '/compliment',
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(events, ['send']);
  assert.deepEqual(sentMessages, [{ chatId: 42, text: COMPLIMENTS[0] }]);
});

test('picks compliments from the whole list', () => {
  assert.equal(pickCompliment(() => 0), COMPLIMENTS[0]);
  assert.equal(
    pickCompliment(() => 0.999),
    COMPLIMENTS[COMPLIMENTS.length - 1],
  );
});

test('recognizes /start with a bot username and payload', async () => {
  const { app, events, sentMessages } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 6,
    message: {
      from: { username: 'tester' },
      chat: { id: 7 },
      text: '/START@my_bot deep-link-payload',
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(events, ['send']);
  assert.deepEqual(sentMessages, [{ chatId: 7, text: START_MESSAGE }]);
});

test('replies to /weather with current temperature and condition', async () => {
  const { app, events, sentMessages, weatherCalls } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 7,
    message: {
      from: { username: 'tester' },
      chat: { id: 42 },
      text: '/weather Минск',
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(events, ['send']);
  assert.deepEqual(weatherCalls, ['Минск']);
  assert.deepEqual(sentMessages, [
    {
      chatId: 42,
      text: buildWeatherMessage('Минск', {
        tempC: 5.4,
        condition: 'Облачно',
      }),
    },
  ]);
});

test('returns weather usage when the city is missing', async () => {
  const { app, sentMessages, weatherCalls } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 8,
    message: {
      from: { username: 'tester' },
      chat: { id: 42 },
      text: '/weather',
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(weatherCalls, []);
  assert.deepEqual(sentMessages, [
    { chatId: 42, text: 'Использование: /weather <город>' },
  ]);
});

test('replies to /time with the local time and timezone', async () => {
  const { app, events, sentMessages, timeCalls } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 14,
    message: {
      from: { username: 'tester' },
      chat: { id: 42 },
      text: '/time Минск',
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(events, ['send']);
  assert.deepEqual(timeCalls, ['Минск']);
  assert.deepEqual(sentMessages, [
    {
      chatId: 42,
      text: buildTimeMessage('Минск', {
        localtime: '2026-12-04 18:42',
        tzId: 'Europe/Minsk',
      }),
    },
  ]);
});

test('returns time usage when the city is missing', async () => {
  const { app, sentMessages, timeCalls } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 15,
    message: {
      from: { username: 'tester' },
      chat: { id: 42 },
      text: '/time',
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(timeCalls, []);
  assert.deepEqual(sentMessages, [
    { chatId: 42, text: 'Использование: /time <город>' },
  ]);
});

test('reports missing WeatherAPI configuration without failing the webhook', async () => {
  const sentMessages = [];
  const weatherCommand = createWeatherCommand({
    weatherApi: {
      async getCurrent() {
        throw new Error('WEATHER_API_KEY is not set in secrets.mjs');
      },
    },
    sendMessage: async (chatId, text) => {
      sentMessages.push({ chatId, text });
    },
  });

  await weatherCommand({ chatId: 42, city: 'Минск' });

  assert.match(sentMessages[0].text, /WEATHER_API_KEY/);
});

test('converts an amount to USD through Frankfurter', async () => {
  const { app, events, sentMessages, rateCalls } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 9,
    message: {
      from: { username: 'tester' },
      chat: { id: 42 },
      text: '/convert 100 EUR',
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(events, ['send']);
  assert.deepEqual(rateCalls, [{ base: 'EUR', quote: 'USD' }]);
  assert.deepEqual(sentMessages, [
    {
      chatId: 42,
      text: buildConversionMessage(100, 'EUR', 108.5),
    },
  ]);
});

test('returns conversion usage for an invalid command', async () => {
  const { app, sentMessages, rateCalls } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 10,
    message: {
      from: { username: 'tester' },
      chat: { id: 42 },
      text: '/convert 100',
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(rateCalls, []);
  assert.deepEqual(sentMessages, [
    { chatId: 42, text: 'Использование: /convert <сумма> <валюта>' },
  ]);
});

test('reports a rate service failure without failing the webhook', async () => {
  const sentMessages = [];
  const convertCommand = createConvertCommand({
    exchangeRates: {
      async getRate() {
        throw new Error('rate service is unavailable');
      },
    },
    sendMessage: async (chatId, text) => {
      sentMessages.push({ chatId, text });
    },
  });

  await convertCommand({ chatId: 42, amount: '100', currency: 'EUR' });

  assert.match(sentMessages[0].text, /Не удалось получить курс валют/);
});

test('converts USD to USD without calling the rate service', async () => {
  const { app, sentMessages, rateCalls } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 11,
    message: {
      from: { username: 'tester' },
      chat: { id: 42 },
      text: '/convert 100 USD',
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(rateCalls, []);
  assert.deepEqual(sentMessages, [
    {
      chatId: 42,
      text: '100 USD = 100 USD (примерный курс)',
    },
  ]);
});

test('shows the command list for an unknown command', async () => {
  const { app, sentMessages } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 12,
    message: {
      from: { username: 'tester' },
      chat: { id: 42 },
      text: '/unknown',
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(sentMessages, [{ chatId: 42, text: START_MESSAGE }]);
});

test('skips updates without text', async () => {
  const { app, events } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 3,
    message: {
      chat: { id: 42 },
      photo: [{ file_id: 'photo-id' }],
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(events, []);
});

test('rejects a text message without a chat id', async () => {
  const { app, events } = createFixture();
  const response = await sendUpdate(app, {
    update_id: 4,
    message: { text: 'Hello' },
  });

  assert.equal(response.status, 400);
  assert.deepEqual(events, []);
});

test('sets the Telegram webhook through the adapter', async () => {
  const { app, webhookCalls } = createFixture({
    publicUrl: 'https://example.com///',
    webhookSecret: 'test-secret',
  });
  const response = await app.request('/webhook/telegram/set', {
    method: 'POST',
  });

  assert.equal(response.status, 200);
  assert.deepEqual(webhookCalls, [
    {
      url: 'https://example.com/webhook/telegram',
      secretToken: 'test-secret',
    },
  ]);
});

test('returns an error when Telegram rejects webhook setup', async () => {
  const { app, telegramApi } = createFixture();
  telegramApi.setWebhook = async () => {
    throw new Error('Invalid webhook URL');
  };

  const response = await app.request('/webhook/telegram/set', {
    method: 'POST',
  });

  assert.equal(response.status, 502);
  assert.deepEqual(await response.json(), { error: 'Invalid webhook URL' });
});
