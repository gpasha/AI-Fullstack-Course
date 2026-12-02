const DEFAULT_POLL_INTERVAL_MS = 5000;

export async function startBot(
  { telegramApi, repeatMessage, delay },
  options = {}
) {
  const { pollIntervalMs = DEFAULT_POLL_INTERVAL_MS } = options;
  let offset = 0;

  console.log(
    `Polling started (every ${pollIntervalMs / 1000}s). Press Ctrl+C to stop.`
  );

  while (true) {
    try {
      const updates = await telegramApi.getUpdates(offset);

      for (const update of updates) {
        // Confirm the update so it is not received again
        offset = update.update_id + 1;

        const message = update.message;
        const text = message?.text; // may be undefined (photos, stickers, etc.)
        if (!text) continue;

        console.log(`[${new Date().toLocaleString()}] ${text}`);

        // Hand the message to the application use case
        await repeatMessage({ chatId: message.chat.id, text });
      }
    } catch (err) {
      console.error('Polling error:', err.message);
    }

    await delay(pollIntervalMs);
  }
}
