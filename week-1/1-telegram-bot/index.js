'use strict';

const POLL_INTERVAL_MS = 5000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function sendMessage(baseUrl, chatId, text) {
  const res = await fetch(`${baseUrl}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text }),
  });
  const data = await res.json();

  if (!data.ok) {
    throw new Error(data.description || `HTTP ${res.status}`);
  }
}

async function main() {
  // The token is stored in tokens.mjs (the file exports telegramBotToken)
  const { telegramBotToken } = await import('./tokens.mjs');
  const baseUrl = `https://api.telegram.org/bot${telegramBotToken}`;

  let offset = 0;
  console.log('Polling started (every 5s). Press Ctrl+C to stop.');

  while (true) {
    try {
      const res = await fetch(`${baseUrl}/getUpdates?offset=${offset}`);
      const data = await res.json();

      if (!data.ok) {
        throw new Error(data.description || `HTTP ${res.status}`);
      }

      for (const update of data.result) {
        // Confirm the update so it is not received again
        offset = update.update_id + 1;

        const message = update.message;
        const text = message?.text; // may be undefined (photos, stickers, etc.)
        if (!text) continue;

        console.log(`[${new Date().toLocaleString()}] ${text}`);

        // Reply in the same chat with the prefixed text
        await sendMessage(baseUrl, message.chat.id, `I repeat after you 🙂️: ${text}`);
      }
    } catch (err) {
      console.error('Polling error:', err.message);
    }

    await sleep(POLL_INTERVAL_MS);
  }
}

main().catch((err) => {
  console.error('Request failed:', err.message);
  process.exitCode = 1;
});
