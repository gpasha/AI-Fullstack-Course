# Hono Telegram Bot

An HTTP server built with Hono and a Telegram bot integrated through a webhook.

## Run

Requires Node.js 22 or newer.

```bash
npm install
cp secrets.example.mjs secrets.mjs
# Fill in TELEGRAM_BOT_TOKEN and PUBLIC_URL in secrets.mjs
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

When a text message arrives, the bot waits 5 seconds and replies in the same chat:

```text
I repeat after you 🙂️: <text>
```

Updates without text are acknowledged without a reply. `secrets.mjs` is ignored by Git and must not be committed.

## Architecture

- `src/index.js` creates the adapters and use case, wires the Hono app, and starts the HTTP server.
- `src/presentation/app.js` defines HTTP routes.
- `src/presentation/telegramWebhook.js` validates and handles Telegram updates.
- `src/application/repeatMessage.js` contains the reply business rule and delay.
- `src/adapter/telegramApi.js` calls the Telegram Bot API.
- `src/adapter/delay.js` provides the injected timer.

C4 model diagrams (Context, Container, Component and Deployment) are in
[`docs/c4/`](docs/c4/README.md).

## Tests

```bash
npm test
```

Tests use injected fakes and do not call the live Telegram API.
