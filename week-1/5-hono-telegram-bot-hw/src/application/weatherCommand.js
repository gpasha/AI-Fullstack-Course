const USAGE = 'Использование: /weather <город>';

function formatTemperature(value) {
  const rounded = Math.round(value);
  return `${rounded > 0 ? '+' : ''}${rounded}°C`;
}

export function buildWeatherMessage(city, weather) {
  return `Погода в ${city} сейчас: ${formatTemperature(weather.tempC)}, ${weather.condition}.`;
}

export function createWeatherCommand({ weatherApi, sendMessage }) {
  return async function execute({ chatId, city }) {
    const cityName = city?.trim();

    if (!cityName) {
      return sendMessage(chatId, USAGE);
    }

    try {
      const weather = await weatherApi.getCurrent(cityName);
      return sendMessage(chatId, buildWeatherMessage(cityName, weather));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('[weather] Failed to get weather:', errorMessage);

      const message = errorMessage.includes('WEATHER_API_KEY')
        ? 'Сервис погоды не настроен. Добавьте WEATHER_API_KEY в secrets.mjs.'
        : 'Не удалось получить погоду. Проверьте название города и попробуйте позже.';

      return sendMessage(chatId, message);
    }
  };
}
