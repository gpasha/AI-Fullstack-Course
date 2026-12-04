# Hono Telegram Bot

An HTTP server built with Hono and a Telegram bot integrated through a webhook.

## Run

Requires Node.js 22 or newer.

```bash
npm install
cp secrets.example.mjs secrets.mjs
# Fill in TELEGRAM_BOT_TOKEN, PUBLIC_URL and WEATHER_API_KEY in secrets.mjs
npm start
```

The server listens on `http://localhost:3000`. Set `PORT` to use another port.

## Routes

| Method | Path | Description |
| --- | --- | --- |
| POST | `/webhook/telegram` | Receives Telegram updates and sends replies |
| POST | `/webhook/telegram/set` | Registers the Telegram webhook |

## Telegram setup

1. Expose the local server through a public tunnel, for example:
   ```bash
   ssh -R 80:localhost:3000 nokey@localhost.run
   ```
2. Set the public URL in `PUBLIC_URL` in `secrets.mjs`.
3. Set `TELEGRAM_BOT_TOKEN` from `@BotFather`.
4. Optionally set `TELEGRAM_WEBHOOK_SECRET` to validate webhook requests.
5. Register the webhook:
   ```bash
   curl -X POST http://localhost:3000/webhook/telegram/set
   ```

When `/start` arrives (including `/start@bot` and a deep-link payload), the bot replies immediately with a greeting and the command list:

```text
Привет! 👋

Я бот-помощник. Вот что я умею:

Доступные команды:
/start — показать приветствие и список команд
/weather <город> — текущая погода в городе
/convert <сумма> <валюта> — перевести сумму в USD

Отправь одну из команд выше.
```

## Commands

- `/weather <город>` — current temperature and condition from
  [WeatherAPI.com](https://www.weatherapi.com/). Requires `WEATHER_API_KEY` in
  `secrets.mjs`.
- `/convert <сумма> <валюта>` — converts the amount to USD using
  [Frankfurter](https://frankfurter.dev/) reference rates. No API key is
  required.

Examples:

```text
/weather Минск
Погода в Минске сейчас: +5°C, Облачно.

/convert 100 EUR
100 EUR = 108.5 USD (примерный курс)
```

Unknown slash commands show the same command list as `/start`.

Text messages that are not commands are acknowledged without a reply. Updates without text are also acknowledged. `secrets.mjs` is ignored by Git and must not be committed.

## Architecture

- `src/index.js` creates the adapters and use cases, wires the Hono app, and starts the HTTP server.
- `src/presentation/app.js` defines HTTP routes.
- `src/presentation/telegramWebhook.js` validates and handles Telegram updates.
- `src/application/startCommand.js` contains the `/start` greeting and command list.
- `src/application/weatherCommand.js` implements `/weather`.
- `src/application/convertCommand.js` implements `/convert`.
- `src/adapter/telegramApi.js` calls the Telegram Bot API.
- `src/adapter/weatherApi.js` calls WeatherAPI.com.
- `src/adapter/frankfurterApi.js` calls Frankfurter exchange rates.

C4 model diagrams (Context, Container, Component and Deployment) are in
[`docs/c4/`](docs/c4/README.md).

## Tests

```bash
npm test
```

Tests use injected fakes and do not call the live Telegram, weather or exchange-rate APIs.
