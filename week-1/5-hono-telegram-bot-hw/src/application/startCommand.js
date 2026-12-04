export const START_MESSAGE = [
  'Привет! 👋',
  '',
  'Я бот-помощник. Вот что я умею:',
  '',
  'Доступные команды:',
  '/start — показать приветствие и список команд',
  '/weather <город> — текущая погода в городе',
  '/convert <сумма> <валюта> — перевести сумму в USD',
  '',
  'Отправь одну из команд выше.',
].join('\n');

export function createStartCommand({ sendMessage }) {
  return async function execute({ chatId }) {
    return sendMessage(chatId, START_MESSAGE);
  };
}
