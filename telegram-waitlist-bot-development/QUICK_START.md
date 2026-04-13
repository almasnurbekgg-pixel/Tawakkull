# ⚡ QUICK START - Копируй и Вставляй

Быстрый способ запустить бота 24/7

## 🎯 Вариант 1: Railway (Самый простой, рекомендуется)

### Шаг 1️⃣ Подготовка на GitHub

```bash
# На своем компьютере
git init
git add .
git commit -m "Initial commit"
git push -u origin main
```

Если нет GitHub, создай на https://github.com/join

### Шаг 2️⃣ На Railway.app

1. Зайди на https://railway.app
2. Нажми "New Project"
3. "Deploy from GitHub"
4. Выбери свой репо
5. Нажми "Deploy"
6. В "Environment Variables" добавь:

```
TELEGRAM_BOT_TOKEN=8292744186:AAGD3L-yCGeuLowSrXnEqBG1Hbn3Avb_Z20
ADMIN_PASSWORD=MY_VERY_SECURE_PASSWORD_HERE
PORT=3001
NODE_ENV=production
ROOT_DIRECTORY=bot
```

7. Ждешь 2-3 минуты
8. Копируешь URL (показан вверху)
9. Готово! Бот работает 24/7 🎉

---

## 💻 Вариант 2: Локально на Windows/Mac

### Шаг 1️⃣ Установка зависимостей

```bash
# 1. Скачай Node.js с https://nodejs.org (LTS)

# 2. Проверь установку
node --version
npm --version

# 3. В корне проекта установи зависимости
npm install
cd bot && npm install && cd ..
```

### Шаг 2️⃣ Конфигурация

**Файл: `.env` (в корне проекта)**
```
TELEGRAM_BOT_TOKEN=8292744186:AAGD3L-yCGeuLowSrXnEqBG1Hbn3Avb_Z20
ADMIN_PASSWORD=MY_VERY_SECURE_PASSWORD_HERE
PORT=3001
NODE_ENV=development
LOG_LEVEL=info
```

**Файл: `.env.local` (в корне проекта)**
```
VITE_BOT_TOKEN=8292744186:AAGD3L-yCGeuLowSrXnEqBG1Hbn3Avb_Z20
VITE_ADMIN_PASSWORD=MY_VERY_SECURE_PASSWORD_HERE
VITE_SERVER_URL=http://localhost:3001
```

### Шаг 3️⃣ Запуск

**Откры 2 терминала!**

**Терминал 1 - Бот:**
```bash
cd bot
npm run dev
```

Должно вывести:
```
[...] ℹ️ Окружение: development
[...] ℹ️ [🤖] Бот запущен!
```

**Терминал 2 - Веб-панель:**
```bash
npm run dev
```

Должно вывести:
```
  ➜  Local:   http://localhost:5173/
```

Открой http://localhost:5173 в браузере ✅

---

## 🐧 Вариант 3: Linux/VPS (PM2)

### Шаг 1️⃣ На VPS сервере

```bash
# Подключись к серверу
ssh root@123.45.67.89

# Установи Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Установи PM2 глобально
sudo npm install -g pm2

# Скачай проект
cd /opt
git clone https://github.com/YOUR_USERNAME/telegram-waitlist-bot.git
cd telegram-waitlist-bot

# Установи зависимости
cd bot && npm install --production && cd ..
```

### Шаг 2️⃣ Конфигурация

```bash
# Создай .env
nano .env
```

Вставь это (замени на реальные значения):
```
TELEGRAM_BOT_TOKEN=8292744186:AAGD3L-yCGeuLowSrXnEqBG1Hbn3Avb_Z20
ADMIN_PASSWORD=MY_VERY_SECURE_PASSWORD_HERE
PORT=3001
NODE_ENV=production
LOG_LEVEL=info
```

Сохрани: `Ctrl+O`, Enter, `Ctrl+X`

### Шаг 3️⃣ Запуск

```bash
# Запусти с PM2
pm2 start ecosystem.config.js --env production

# Сохрани конфиг для автозапуска (важно!)
pm2 startup
pm2 save

# Проверь что работает
pm2 status

# Смотри логи
pm2 logs tawakkul-bot
```

Готово! Бот будет работать даже после перезагрузки 🎉

---

## 🐳 Вариант 4: Docker (Продвинуто)

```bash
# Запуск локально
docker-compose up -d

# На облаке
docker build -t tawakkul-bot .
docker run -d -p 3001:3001 \
  -e TELEGRAM_BOT_TOKEN=... \
  -e ADMIN_PASSWORD=... \
  tawakkul-bot
```

---

## 🧪 Тестирование

Проверь что помимо работает:

```bash
# 1. Health check
curl http://localhost:3001/health
# Должно быть: {"ok":true,"status":"healthy",...}

# 2. Статистика
curl -H "Authorization: Bearer MY_PASSWORD" \
  http://localhost:3001/stats
# Должно быть: {"ok":true,"subscribers":...}

# 3. Бот в Telegram
# Напиши в Telegram: @twkklpassword_bot
# /start
# Бот должен ответить

# 4. Веб-панель
# Открой http://localhost:5173
# Введи пароль
# Должна загрузиться панель
```

---

## ⚡ Частые команды

```bash
# Посмотреть статус
pm2 status

# Посмотреть логи
pm2 logs tawakkul-bot | tail -50

# Перезапустить
pm2 restart tawakkul-bot

# Остановить
pm2 stop tawakkul-bot

# Удалить из PM2
pm2 delete tawakkul-bot

# Мониторинг в реальном времени
pm2 monit

# Сохранить конфиг
pm2 save

# Восстановить из конфига
pm2 resurrect
```

---

## 🆘 Если что-то не работает

### "Порт 3001 уже занят"
```bash
# Измени PORT в .env на 3002 (или другой)
PORT=3002
```

### "Cannot find module 'dotenv'"
```bash
cd bot && npm install dotenv
```

### "TELEGRAM_BOT_TOKEN не установлен"
• Проверь что `.env` создан
• Проверь что ты в правильной директории
• Перезапусти: `pm2 restart tawakkul-bot`

### "Бот не получает сообщения"
```bash
# Проверь логи
pm2 logs tawakkul-bot

# Проверь что токен правильный
curl https://api.telegram.org/botYOUR_TOKEN/getMe

# Если 401 - токен невалидный или почти мертв
# Создай новый через @BotFather
```

### "Веб-панель не открывается"
• Очисти кеш браузера: `Ctrl+Shift+Delete`
• Проверь что бот запущен на 3001
• Проверь что фронтенд запущен на 5173
• Проверь что `.env.local` создан

---

## 📞 Финальная проверка

Перед выпуском в production, проверь:

```bash
# ✅ Токен не пустой
cat .env | grep TELEGRAM_BOT_TOKEN

# ✅ Пароль не пустой и сильный
cat .env | grep ADMIN_PASSWORD

# ✅ .env не в git (защита от утечки)
git status | grep ".env"
# Должно быть пусто!

# ✅ Backups создаются
ls -la bot/backups/

# ✅ Логи ротируются
pm2 logs tawakkul-bot | wc -l
```

---

## 🎉 Готово!

Твой бот работает 24/7! 🚀

Дальше можешь:
- Добавить свои команды в бота
- Настроить рассылку
- Интегрировать с сайтом
- Масштабировать на миллионы пользователей

---

Вопросы? Смотри README.md или DEPLOYMENT_CHECKLIST.md
