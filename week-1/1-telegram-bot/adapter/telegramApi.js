const API_BASE_URL = 'https://api.telegram.org/bot';

export function createTelegramApi(token) {
  const baseUrl = `${API_BASE_URL}${token}`;

  async function call(method, body) {
    const options = body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : { method: 'GET' };

    const res = await fetch(`${baseUrl}/${method}`, options);
    const data = await res.json();

    if (!data.ok) {
      throw new Error(data.description || `HTTP ${res.status}`);
    }

    return data.result;
  }

  return {
    getUpdates(offset) {
      return call(`getUpdates?offset=${offset}`);
    },

    sendMessage(chatId, text) {
      return call('sendMessage', { chat_id: chatId, text });
    },
  };
}
