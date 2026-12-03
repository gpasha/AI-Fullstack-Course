import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildRepeatMessage,
  createRepeatMessage,
} from '../src/application/repeatMessage.js';
import { createApp } from '../src/presentation/app.js';

function createFixture({ publicUrl = 'https://example.com', webhookSecret = '' } = {}) {
  const events = [];
  const sentMessages = [];
  const webhookCalls = [];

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

  const repeatMessage = createRepeatMessage({
    sendMessage: telegramApi.sendMessage,
    delay: async (ms) => {
      events.push(`delay:${ms}`);
    },
  });

  const app = createApp({
    telegramApi,
    repeatMessage,
    publicUrl,
    webhookSecret,
  });

  return { app, events, sentMessages, webhookCalls, telegramApi };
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

test('builds the original repeat-message prefix', () => {
  assert.equal(buildRepeatMessage('hello'), 'I repeat after you 🙂️: hello');
});

test('removed HTTP routes return 404', async () => {
  const { app } = createFixture();

  for (const path of ['/echo', '/technologies', '/schedule']) {
    const response = await app.request(path);
    assert.equal(response.status, 404);
  }
});

test('validates the Telegram webhook secret', async () => {
  const { app, events } = createFixture({ webhookSecret: 'test-secret' });
  const update = {
    update_id: 1,
    message: { chat: { id: 10 }, text: 'hello' },
  };

  const forbidden = await sendUpdate(app, update);
  const wrongSecret = await sendUpdate(app, update, { secret: 'wrong' });
  const accepted = await sendUpdate(app, update, { secret: 'test-secret' });

  assert.equal(forbidden.status, 403);
  assert.equal(wrongSecret.status, 403);
  assert.equal(accepted.status, 200);
  assert.deepEqual(events, ['delay:5000', 'send']);
});

test('rejects malformed webhook JSON', async () => {
  const { app, events } = createFixture();
  const response = await sendUpdate(app, null, { body: '{' });

  assert.equal(response.status, 400);
  assert.deepEqual(events, []);
});

test('waits before sending a reply to a text message', async () => {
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
  assert.deepEqual(events, ['delay:5000', 'send']);
  assert.deepEqual(sentMessages, [
    { chatId: 42, text: 'I repeat after you 🙂️: Hello' },
  ]);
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
