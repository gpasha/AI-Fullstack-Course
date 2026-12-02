# AGENTS.md

Guidance for AI agents working in this project.

## Project context

- This directory contains a Node.js Telegram bot.
- It polls the Telegram Bot API every 5 seconds with `getUpdates` and replies in the same chat with:
  `I repeat after you 🙂️: <text>`
- Runtime: Node.js 22+, ESM, built-in global `fetch`. No external dependencies.
- The Telegram token is stored in `tokens.mjs` in this directory.
- Webhooks are **not implemented yet**. Do not add or change webhook behavior unless explicitly requested.

## Communication and language

- Communicate with the user in **Russian**.
- Write code comments, identifiers, documentation, and commit messages in **English**.
- Keep answers concise. When making an architectural choice, explain the reasoning and trade-offs.

## Module system

- Use ESM only: `import` / `export`.
- Never use `require`, `module.exports`, or `exports`.
- Keep `"type": "module"` in `package.json`.
- Always include file extensions in relative imports: `.js` for JavaScript modules, `.mjs` for the token module.
- Do not mix CommonJS and ESM in the same project.

## Architecture: separation of concerns

```
.
├── index.js                       # composition root: token + wiring
├── adapter/
│   ├── delay.js                   # timer adapter
│   └── telegramApi.js             # Telegram Bot API HTTP adapter
├── application/
│   └── repeatMessage.js           # repeat-message use case
├── presentation/
│   └── bot.js                     # polling loop and console output
├── package.json                   # "type": "module"
└── tokens.mjs                     # local secret, git-ignored
```

| Layer | Responsibility | Must not |
| --- | --- | --- |
| `presentation` | Poll updates, maintain `offset`, filter messages, log to console, invoke the application use case | Build the reply text, wait for the reply delay, or call `sendMessage` directly |
| `application` | Use cases and business rules: build the reply and send it after the configured delay through injected ports | Import the adapter, use `fetch`/`setTimeout`, or know Telegram-specific details |
| `adapter` | Infrastructure: Telegram Bot API HTTP and the timer | Contain presentation flow, polling, or business rules |
| `index.js` | Load the token, create adapters and the use case, start the bot | Contain business logic or direct HTTP calls |

Dependency rules:

- `presentation` receives `telegramApi`, `repeatMessage`, and `delay` through dependency injection.
- `application` receives its ports (`sendMessage`, `delay`) through dependency injection and does not import adapters.
- The adapter must not import `presentation` or `application`.
- `index.js` is the only place that wires the layers together.
- If a new external service is added, create a dedicated adapter instead of calling it from `presentation` or `application`.

Adapter design notes:

- `createTelegramApi(token)` is a closure-based factory: `token`, `baseUrl`, and `call` stay private; only `getUpdates` and `sendMessage` are exposed.
- Keep HTTP error checking centralized in `call`.
- `delay(ms)` is a small timer adapter used by the application use case and the presentation polling loop.
- Do not reintroduce `AbortController`, timeout handling, or `429` retries unless explicitly requested. These were added and then intentionally removed by the user.

## Telegram behavior

- Poll `getUpdates` every 5 seconds (`POLL_INTERVAL_MS = 5000`).
- Maintain `offset`; after handling an update set `offset = update.update_id + 1` so it is not received again.
- Read the incoming text from `update.message.text`.
- Skip updates without text (photos, stickers, service messages, etc.).
- The application use case waits 5 seconds after receiving a message before sending the reply (`DEFAULT_REPLY_DELAY_MS = 5000`).
- Send the reply with `sendMessage` to `message.chat.id`.
- Keep the reply prefix exactly as implemented in `application/repeatMessage.js`.
- Do not add webhook support until the user asks for it.

## Secrets and security

- `tokens.mjs` is git-ignored and must stay that way.
- Never commit, print, log, or include the token in responses, diffs, or test output.
- Never put tokens in source code, documentation, commit messages, or fixtures.
- The correct token file name is `tokens.mjs` (not `.mgs`).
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
- Do not run `node index.js` just to test a change: polling consumes pending updates and sends real Telegram messages.
- Avoid live Telegram API calls in automated tests.
- If live verification is required, ask the user to run the bot and send a test message.
- Remove temporary test files before committing.

## Change discipline

- Make minimal, focused changes and follow the existing style.
- Put new logic in the correct layer rather than expanding `index.js`.
- Do not reintroduce features the user removed unless asked.
- The user may edit files between turns; re-read affected files before editing or committing.
