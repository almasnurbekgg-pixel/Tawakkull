# DEPLOYMENT CHECKLIST ✓

Используй этот чек-лист перед каждым запуском 24/7.

## 🔒 Безопасность

- [ ] Удалены все hardcoded токены и пароли из кода
- [ ] Создан файл `.env` с реальными значениями
- [ ] Файл `.env` НЕ закоммичен в git (проверь `.gitignore`)
- [ ] Установлены STRONG пароли (20+ символов, mix букв/цифр/символов)
- [ ] Создан `.env.local` для фронтенда

## 💾 Данные

- [ ] Проверена структура папки `bot/backups/` (резервные копии работают)
- [ ] `data.json` не закоммичен в git
- [ ] Права доступа на файлы выставлены правильно (`644` для JSON, `755` для директорий)

## 🚀 Запуск

### Локально (разработка)

```bash
# Терминал 1
cd bot
npm install
npm run dev

# Терминал 2
npm install
npm run dev
```

- [ ] Бот запускается без ошибок на `localhost:3001`
- [ ] Фронтенд открывается на `localhost:5173`
- [ ] Логируются сообщения "BOT запущен"
- [ ] Веб-панель загружается и просит пароль

### Production - Railway (Рекомендуется)

1. **Подготовка**
   - [ ] Код залит на GitHub
   - [ ] `.env` и `.env.local` не в репо

2. **Деплой**
   - [ ] Залогинился на [railway.app](https://railway.app)
   - [ ] Создан новый проект
   - [ ] Подключен GitHub репо
   - [ ] Установлены переменные окружения в Railway:
     ```
     TELEGRAM_BOT_TOKEN=***
     ADMIN_PASSWORD=***
     PORT=3001
     NODE_ENV=production
     ROOT_DIRECTORY=bot
     ```
   - [ ] Деплой завершился успешно (зелёный статус)
   - [ ] Скопирован URL деплоя (например: `https://tawakkul-bot.up.railway.app`)

3. **Проверка**
   - [ ] Health check работает: `curl https://tawakkul-bot.up.railway.app/health`
   - [ ] Возвращает JSON с `"ok": true`

### Production - PM2 + VPS

```bash
# 1. SSH на сервер
ssh user@your-server.com

# 2. Установить PM2
npm install -g pm2

# 3. Скачать проект
git clone https://github.com/your-repo.git
cd telegram-waitlist-bot

# 4. Установить зависимости
cd bot
npm install --production
cd ..

# 5. Создать .env
cp .env.example .env
# Отредактировать .env реальные значения

# 6. Запустить с PM2
pm2 start ecosystem.config.js --env production

# 7. Сохранить конфиг для автозапуска
pm2 startup
pm2 save

# 8. Проверить статус
pm2 status
pm2 logs tawakkul-bot
```

- [ ] `pm2 status` показывает "online"
- [ ] `pm2 logs` не показывает ошибок
- [ ] Бот получает сообщения в @twkklpassword_bot

## ✅ Функциональность

### Бот

- [ ] Бот отвечает на `/start`
- [ ] Показывает кнопку "ЧТО ТАКОЕ ПАРОЛЬ?"
- [ ] Кнопка "ЗАБРАТЬ ПАРОЛЬ" работает
- [ ] Подписчик добавляется в `data.json` или БД

### Веб-панель

- [ ] Вход с правильным паролем работает
- [ ] Вход с неправильным паролем показывает ошибку
- [ ] Вкладка "РАССЫЛКА" видна
- [ ] Вкладка "ПОДПИСЧИКИ" показывает список
- [ ] Кнопка "РАЗОСЛАТЬ" отправляет сообщение
- [ ] Вкладка "БОТ" показывает статус
- [ ] Вкладка "ЛОГИ" логирует действия

### API

- [ ] `GET /health` возвращает 200 с JSON
- [ ] `GET /config` возвращает bot_token
- [ ] `GET /stats` требует авторизации
- [ ] `POST /broadcast` работает и рассылает
- [ ] `POST /set-password` сохраняет пароль

## 🔄 Мониторинг

Каждые 24 часа:

- [ ] Проверить логи: `pm2 logs tawakkul-bot | tail -50`
- [ ] Проверить CPU/память: `pm2 monit`
- [ ] Убедиться что нет OOM ошибок
- [ ] Проверить что рассылки доходят

Каждую неделю:

- [ ] Проверить есть ли резервные копии в `bot/backups/`
- [ ] Скачать резервную копию в безопасное место
- [ ] Проверить что бот не залогинен никем кроме администраторов

## 📊 Troubleshooting

Если что-то не работает:

### Бот не получает сообщения
```bash
# Проверить логи
pm2 logs tawakkul-bot

# Проверить статус бота в Railway dashboard

# Если токен токсичен/забанен:
# - Создай новый бот через @BotFather
# - Обнови TELEGRAM_BOT_TOKEN
# - Перезапусти: pm2 restart tawakkul-bot
```

### Рассылка не работает
```bash
# Проверить кол-во подписчиков
curl -H "Authorization: Bearer <PASSWORD>" http://localhost:3001/stats

# Проверить что пароль установлен
curl -H "Authorization: Bearer <PASSWORD>" http://localhost:3001/stats | jq .drop_password

# Если пусто - установить пароль
curl -X POST \
  -H "Authorization: Bearer <PASSWORD>" \
  -H "Content-Type: application/json" \
  -d '{"password":"TEST123"}' \
  http://localhost:3001/set-password
```

### Панель не открывается
- [ ] Проверить что `VITE_BOT_TOKEN` в `.env.local` = настоящему токену
- [ ] Проверить что `VITE_SERVER_URL` указан правильно
- [ ] Очистить кеш: Ctrl+Shift+Delete в браузере
- [ ] Пересобрать фронтенд: `npm run build`

## 🎯 Финальные шаги

Перед выпуском:

- [ ] Тестирование на staging окружении
- [ ] Backup текущих данных
- [ ] Уведомление team-а о деплою
- [ ] Установка мониторинга (Sentry, DataDog и т.д.)
- [ ] Документирование процесса в команде

---

**Статус**: Production Ready ✓
**Последнее обновление**: 13 апреля 2025
