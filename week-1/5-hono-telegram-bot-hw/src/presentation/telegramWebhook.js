function parseCommand(text) {
  const match = text
    .trim()
    .match(/^\/([a-zA-Z0-9_]+)(?:@[a-zA-Z0-9_]+)?(?:\s+([\s\S]*))?$/);

  if (!match) {
    return null;
  }

  return {
    name: match[1].toLowerCase(),
    args: (match[2] ?? '').trim(),
  };
}

function parseConvertArgs(args) {
  const [amount, currency] = args.split(/\s+/);
  return { amount, currency };
}

export function createTelegramWebhookHandler({
  startCommand,
  weatherCommand,
  timeCommand,
  convertCommand,
  complimentCommand,
  webhookSecret,
}) {
  return async (c) => {
    if (
      webhookSecret &&
      c.req.header('X-Telegram-Bot-Api-Secret-Token') !== webhookSecret
    ) {
      return c.json({ error: 'Forbidden' }, 403);
    }

    const update = await c.req.json().catch(() => null);

    if (!update || typeof update !== 'object' || Array.isArray(update)) {
      return c.json({ error: 'Bad Request' }, 400);
    }

    const message = update.message;

    if (!message) {
      console.log('[telegram] update:', JSON.stringify(update));
      return c.json({ ok: true });
    }

    const author = message.from?.username ?? message.from?.id ?? 'unknown';
    console.log(`[telegram] ${author}: ${message.text ?? '<no text>'}`);

    const text = message.text;

    if (typeof text !== 'string' || text.length === 0) {
      return c.json({ ok: true });
    }

    const chatId = message.chat?.id;

    if (chatId === undefined || chatId === null) {
      return c.json({ error: 'Bad Request' }, 400);
    }

    const command = parseCommand(text);

    try {
      if (command?.name === 'start') {
        await startCommand({ chatId });
      } else if (command?.name === 'weather') {
        await weatherCommand({ chatId, city: command.args });
      } else if (command?.name === 'time') {
        await timeCommand({ chatId, city: command.args });
      } else if (command?.name === 'convert') {
        await convertCommand({ chatId, ...parseConvertArgs(command.args) });
      } else if (command?.name === 'compliment') {
        await complimentCommand({ chatId });
      } else if (command) {
        await startCommand({ chatId });
      }
    } catch (err) {
      console.error('[telegram] Reply error:', err.message);
      return c.json({ error: 'Failed to send Telegram reply' }, 502);
    }

    return c.json({ ok: true });
  };
}
