const DEFAULT_REPLY_DELAY_MS = 5000;

export const REPEAT_PREFIX = 'I repeat after you 🙂️: ';

export function buildRepeatMessage(text) {
  return `${REPEAT_PREFIX}${text}`;
}

export function createRepeatMessage({
  sendMessage,
  delay,
  replyDelayMs = DEFAULT_REPLY_DELAY_MS,
}) {
  return async function execute({ chatId, text }) {
    await delay(replyDelayMs);

    return sendMessage(chatId, buildRepeatMessage(text));
  };
}
