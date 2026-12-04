const API_BASE_URL = 'https://api.weatherapi.com/v1';

export function createWeatherApi(key) {
  async function getCurrent(city) {
    if (!key) {
      throw new Error('WEATHER_API_KEY is not set in secrets.mjs');
    }

    const url = new URL(`${API_BASE_URL}/current.json`);
    url.searchParams.set('key', key);
    url.searchParams.set('q', city);
    url.searchParams.set('lang', 'ru');
    url.searchParams.set('aqi', 'no');

    const res = await fetch(url);
    const data = await res.json().catch(() => null);

    if (!res.ok || !data || data.error) {
      throw new Error(data?.error?.message || `WeatherAPI HTTP ${res.status}`);
    }

    const tempC = data.current?.temp_c;
    const condition = data.current?.condition?.text;

    if (typeof tempC !== 'number' || typeof condition !== 'string') {
      throw new Error('WeatherAPI returned an unexpected response');
    }

    return { tempC, condition };
  }

  return { getCurrent };
}
