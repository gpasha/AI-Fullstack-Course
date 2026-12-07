# AGENTS.md

Guidance for AI agents working in this project.

## Project context

- This directory contains a Node.js Telegram bot.
- It receives updates through the Telegram webhook at `POST /webhook/telegram`.
- On `/start`, the bot replies immediately with a greeting and the available commands.
- `/weather <city>` returns current temperature and conditions from WeatherAPI.com.
- `/time <city>` returns the current local time and timezone from WeatherAPI.com.
- `/convert <amount> <currency>` converts an amount to USD using Frankfurter rates.
- `/compliment` returns a random compliment from a local list.
- Text messages that are not commands are acknowledged without a reply.
- Runtime: Node.js 22+, ESM, Hono 4, `@hono/node-server`, built-in global `fetch`.
- The bot token, public URL, optional webhook secret and WeatherAPI key are stored in `secrets.mjs` at the project root. Frankfurter needs no key.
- The webhook is registered with `POST /webhook/telegram/set`.

## Communication and language

- Communicate with the user in **Russian**.
- Write code comments, identifiers, documentation, and commit messages in **English**.
- Keep answers concise. When making an architectural choice, explain the reasoning and trade-offs.

## Module system

- Use ESM only: `import` / `export`.
- Never use `require`, `module.exports`, or `exports`.
- Keep `"type": "module"` in `package.json`.
- Always include file extensions in relative imports: `.js` for JavaScript modules, `.mjs` for the secrets module.
- Do not mix CommonJS and ESM in the same project.

## Architecture: separation of concerns

```
.
├── src/
│   ├── index.js                   # composition root: secrets + wiring
│   ├── adapter/
│   │   ├── frankfurterApi.js      # Frankfurter exchange-rate adapter
│   │   ├── telegramApi.js         # Telegram Bot API HTTP adapter
│   │   └── weatherApi.js          # WeatherAPI.com adapter
│   ├── application/
│   │   ├── complimentCommand.js   # /compliment use case
│   │   ├── convertCommand.js      # /convert use case
│   │   ├── startCommand.js        # /start greeting and command list
│   │   ├── timeCommand.js         # /time use case
│   │   └── weatherCommand.js      # /weather use case
│   └── presentation/
│       ├── app.js                 # HTTP routes
│       └── telegramWebhook.js     # Telegram webhook handler
├── package.json                   # "type": "module"
└── secrets.mjs                    # local secret, git-ignored
```

| Layer | Responsibility | Must not |
| --- | --- | --- |
| `presentation` | Define HTTP routes, validate webhook requests, parse commands, and route them to the application use cases | Build reply text or call `sendMessage` directly |
| `application` | Use cases and business rules: `/start`, `/weather`, `/time`, `/convert` and `/compliment`, sent through injected ports | Import adapters, use `fetch`/`setTimeout`, or know Telegram-specific details |
| `adapter` | Infrastructure: Telegram Bot API, WeatherAPI.com and Frankfurter | Contain presentation flow, HTTP routing, or business rules |
| `src/index.js` | Load secrets, create adapters and use cases, wire the Hono app, start the HTTP server | Contain business logic or direct HTTP calls |

Dependency rules:

- `presentation` receives the `startCommand`, `weatherCommand`, `timeCommand`, `convertCommand` and `complimentCommand` use cases through dependency injection.
- `application` receives its ports (`sendMessage`, `weatherApi`, `exchangeRates`) through dependency injection and does not import adapters.
- The adapter must not import `presentation` or `application`.
- `src/index.js` is the only place that wires the layers together.
- If a new external service is added, create a dedicated adapter instead of calling it from `presentation` or `application`.

Adapter design notes:

- `createTelegramApi(token)` is a closure-based factory: `token`, `baseUrl`, and `call` stay private; only `setWebhook` and `sendMessage` are exposed.
- `createWeatherApi(key)` calls WeatherAPI.com `current.json` and `timezone.json` and returns weather or local-time data.
- `createFrankfurterApi()` calls Frankfurter `/v2/rate/{base}/{quote}` and returns the numeric rate.
- Keep HTTP error checking centralized in each adapter.
- Do not reintroduce `AbortController`, timeout handling, or `429` retries unless explicitly requested. These were added and then intentionally removed by the user.

## Telegram behavior

- Receive updates at `POST /webhook/telegram`.
- Validate `X-Telegram-Bot-Api-Secret-Token` when `TELEGRAM_WEBHOOK_SECRET` is set.
- Read the incoming text from `update.message.text`.
- Skip updates without text (photos, stickers, service messages, etc.).
- Reject text messages without `message.chat.id`.
- Parse commands case-insensitively and support the `@bot` suffix.
- `/start` replies immediately with the greeting and command list from `src/application/startCommand.js`.
- `/weather <city>` fetches current weather through `src/application/weatherCommand.js`; missing city returns usage text.
- `/time <city>` fetches the local time through `src/application/timeCommand.js`; missing city returns usage text.
- `/convert <amount> <currency>` converts to USD through `src/application/convertCommand.js`; missing or invalid arguments return usage text. USD input is handled without an API call.
- `/compliment` returns a random compliment from `src/application/complimentCommand.js`; it has no external dependencies.
- Unknown slash commands return the same command list as `/start`.
- Ignore text messages that are not commands; acknowledge them without a reply.
- Send replies with `sendMessage` to `message.chat.id`.
- Register the webhook with `setWebhook` through `POST /webhook/telegram/set`, using `PUBLIC_URL`.

## Secrets and security

- `secrets.mjs` is git-ignored and must stay that way.
- Never commit, print, log, or include the token in responses, diffs, or test output.
- Never put tokens in source code, documentation, commit messages, or fixtures.
- The correct secrets file name is `secrets.mjs`.
- `WEATHER_API_KEY` belongs in `secrets.mjs`; never log the WeatherAPI URL or key.
- If a secret is exposed, stop and inform the user immediately.
- `.DS_Store` must remain ignored and untracked.

## Git workflow

- Do **not** commit or push unless the user explicitly asks.
- Before committing, inspect `git status` and `git diff`; preserve any user changes.
- Write commit messages in English, in the imperative mood.
- Keep commits focused on one logical change.
- Never force-push or rewrite history without explicit approval.
- Before pushing, verify that no secrets are tracked (`git ls-files`).
- Do not commit system-generated files such as `.DS_Store`.

## Verification

- Run `node --check <file>` after editing JavaScript files.
- Test pure application logic with small Node snippets or temporary scripts.
- Do not run `node src/index.js` just to test a change: it starts a real server that can send Telegram messages.
- Avoid live Telegram, WeatherAPI and Frankfurter calls in automated tests.
- If live verification is required, ask the user to run the bot and send a test message.
- Remove temporary test files before committing.

## Change discipline

- Make minimal, focused changes and follow the existing style.
- Put new logic in the correct layer rather than expanding `src/index.js`.
- Do not reintroduce features the user removed unless asked.
- The user may edit files between turns; re-read affected files before editing or committing.
