const API_BASE_URL = 'https://api.weatherapi.com/v1';

export function createWeatherApi(key) {
  async function request(path, city, params = {}) {
    if (!key) {
      throw new Error('WEATHER_API_KEY is not set in secrets.mjs');
    }

    const url = new URL(`${API_BASE_URL}/${path}`);
    url.searchParams.set('key', key);
    url.searchParams.set('q', city);

    for (const [name, value] of Object.entries(params)) {
      url.searchParams.set(name, value);
    }

    const res = await fetch(url);
    const data = await res.json().catch(() => null);

    if (!res.ok || !data || data.error) {
      throw new Error(data?.error?.message || `WeatherAPI HTTP ${res.status}`);
    }

    return data;
  }

  async function getCurrent(city) {
    const data = await request('current.json', city, {
      lang: 'ru',
      aqi: 'no',
    });

    const tempC = data.current?.temp_c;
    const condition = data.current?.condition?.text;

    if (typeof tempC !== 'number' || typeof condition !== 'string') {
      throw new Error('WeatherAPI returned an unexpected response');
    }

    return { tempC, condition };
  }

  async function getLocalTime(city) {
    const data = await request('timezone.json', city);
    const localtime = data.location?.localtime;
    const tzId = data.location?.tz_id;

    if (typeof localtime !== 'string' || typeof tzId !== 'string') {
      throw new Error('WeatherAPI returned an unexpected response');
    }

    return { localtime, tzId };
  }

  return { getCurrent, getLocalTime };
}
