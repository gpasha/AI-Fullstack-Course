import { createTelegramApi } from './adapter/telegramApi.js';
import { delay } from './adapter/delay.js';
import { createRepeatMessage } from './application/repeatMessage.js';
import { telegramBotToken } from './tokens.mjs';
import { startBot } from './presentation/bot.js';

// Composition root: load the token and wire the layers together
const telegramApi = createTelegramApi(telegramBotToken);
const repeatMessage = createRepeatMessage({
  sendMessage: telegramApi.sendMessage,
  delay,
});

startBot({ telegramApi, repeatMessage, delay }).catch((err) => {
  console.error('Request failed:', err.message);
  process.exitCode = 1;
});
