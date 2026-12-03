# 3-hono-server

Echo-сервер на Hono для Node.js.

## Запуск

```bash
npm install
cp secrets.example.mjs secrets.mjs
# заполнить TELEGRAM_BOT_TOKEN и PUBLIC_URL в secrets.mjs
npm start
```

Сервер слушает `http://localhost:3000` (порт меняется переменной `PORT`).

## Маршруты

| Метод | Путь | Описание |
|---|---|---|
| GET | `/echo` | Возвращает query-параметры |
| GET | `/technologies` | Список технологий |
| GET | `/schedule` | Расписание |
| POST | `/webhook/telegram` | Приём апдейтов Telegram |
| POST | `/webhook/telegram/set` | Установка вебхука в Telegram |

## Вебхук Telegram

1. Поднять публичный туннель, например:
   ```bash
   ssh -R 80:localhost:3000 nokey@localhost.run
   ```
2. Указать полученный адрес в `PUBLIC_URL` в `secrets.mjs`.
3. Установить вебхук:
   ```bash
   curl -X POST http://localhost:3000/webhook/telegram/set
   ```

`secrets.mjs` игнорируется git и не коммитится.
