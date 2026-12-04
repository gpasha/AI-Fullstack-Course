const USAGE = 'Использование: /convert <сумма> <валюта>';
const TARGET_CURRENCY = 'USD';

function parseAmount(raw) {
  const normalized = String(raw ?? '').replace(',', '.');
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

function formatNumber(value) {
  return String(Number(value.toFixed(2)));
}

export function buildConversionMessage(amount, from, converted) {
  return `${formatNumber(amount)} ${from} = ${formatNumber(converted)} ${TARGET_CURRENCY} (примерный курс)`;
}

export function createConvertCommand({ exchangeRates, sendMessage }) {
  return async function execute({ chatId, amount, currency }) {
    const parsedAmount = parseAmount(amount);
    const from = String(currency ?? '').toUpperCase();

    if (parsedAmount === null || !/^[A-Z]{3}$/.test(from)) {
      return sendMessage(chatId, USAGE);
    }

    if (from === TARGET_CURRENCY) {
      return sendMessage(
        chatId,
        buildConversionMessage(parsedAmount, from, parsedAmount),
      );
    }

    try {
      const { rate } = await exchangeRates.getRate(from, TARGET_CURRENCY);
      return sendMessage(
        chatId,
        buildConversionMessage(parsedAmount, from, parsedAmount * rate),
      );
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('[convert] Failed to get rate:', errorMessage);
      return sendMessage(
        chatId,
        'Не удалось получить курс валют. Проверьте код валюты и попробуйте позже.',
      );
    }
  };
}
