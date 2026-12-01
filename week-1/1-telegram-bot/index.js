'use strict';

const POLL_INTERVAL_MS = 5000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

        const text = update.message?.text; // may be undefined (photos, stickers, etc.)
        if (text) {
          console.log(`[${new Date().toLocaleString()}] ${text}`);
        }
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
