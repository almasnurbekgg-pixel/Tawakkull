# TAWAKKUL BOT — Инструкция запуска

## Локальный запуск

```bash
cd bot
node index.js
```

## 24/7 через PM2 (на VPS/сервере)

```bash
# Установи PM2
npm install -g pm2

# Запусти бота
cd bot
pm2 start index.js --name tawakkul-bot

# Автозапуск при перезагрузке
pm2 startup
pm2 save

# Логи
pm2 logs tawakkul-bot
```

## 24/7 через Railway.app (бесплатно)

1. Создай аккаунт на https://railway.app
2. New Project → Deploy from GitHub
3. Укажи Root Directory: `bot`
4. Start Command: `node index.js`
5. Готово! Бот работает 24/7

## 24/7 через Render.com (бесплатно)

1. Создай аккаунт на https://render.com
2. New → Web Service → Connect GitHub
3. Root Directory: `bot`
4. Build Command: (пусто)
5. Start Command: `node index.js`
6. Готово!

## HTTP API (управление ботом)

После запуска сервер слушает на порту 3001.

### Получить статистику
```
GET http://localhost:3001/stats
Authorization: Bearer tawakkul2025
```

### Установить пароль дропа
```
POST http://localhost:3001/set-password
Authorization: Bearer tawakkul2025
Content-Type: application/json

{"password": "UMMAH2025"}
```

### Разослать сообщение
```
POST http://localhost:3001/broadcast
Authorization: Bearer tawakkul2025
Content-Type: application/json

{"text": "Привет всем! 🔥", "parse_mode": "HTML"}
```

### Сбросить пароль
```
POST http://localhost:3001/clear-password
Authorization: Bearer tawakkul2025
```
