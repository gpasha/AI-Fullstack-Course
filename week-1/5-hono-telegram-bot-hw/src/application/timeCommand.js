const USAGE = 'Использование: /time <город>';

function formatLocalTime(localtime) {
  const match = /^\d{4}-\d{2}-\d{2} (\d{2}:\d{2})$/.exec(localtime);
  return match ? match[1] : localtime;
}

export function buildTimeMessage(city, time) {
  return `Сейчас в ${city}: ${formatLocalTime(time.localtime)} (${time.tzId}).`;
}

export function createTimeCommand({ weatherApi, sendMessage }) {
  return async function execute({ chatId, city }) {
    const cityName = city?.trim();

    if (!cityName) {
      return sendMessage(chatId, USAGE);
    }

    try {
      const time = await weatherApi.getLocalTime(cityName);
      return sendMessage(chatId, buildTimeMessage(cityName, time));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('[time] Failed to get local time:', errorMessage);

      const message = errorMessage.includes('WEATHER_API_KEY')
        ? 'Сервис времени не настроен. Добавьте WEATHER_API_KEY в secrets.mjs.'
        : 'Не удалось получить время. Проверьте название города и попробуйте позже.';

      return sendMessage(chatId, message);
    }
  };
}
