# TAWAKKUL Telegram Waitlist Bot

Полнофункциональный Telegram-бот для управления листами ожидания и рассылкой паролей с веб-панелью администратора.

## 🚀 Быстрый старт (Локально)

### 1. Установка зависимостей

```bash
# Установить зависимости бота
cd bot
npm install
cd ..

# Установить зависимости фронтенда
npm install
```

### 2. Конфигурация

**Шаг 1:** Создай файл `.env` в корне проекта:

```bash
cp .env.example .env
```

Отредактируй `.env`:
```env
TELEGRAM_BOT_TOKEN=8292744186:AAGD3L-yCGeuLowSrXnEqBG1Hbn3Avb_Z20
ADMIN_PASSWORD=your_secure_password
PORT=3001
NODE_ENV=development
LOG_LEVEL=info
```

**Шаг 2:** Создай файл `.env.local` в корне для фронтенда:

```bash
cp .env.local.example .env.local
```

Отредактируй `.env.local`:
```env
VITE_BOT_TOKEN=8292744186:AAGD3L-yCGeuLowSrXnEqBG1Hbn3Avb_Z20
VITE_ADMIN_PASSWORD=your_secure_password
VITE_SERVER_URL=http://localhost:3001
```

### 3. Запуск в разработке

**Терминал 1 - Бот (Node.js):**
```bash
cd bot
npm run dev
```

**Терминал 2 - Фронтенд (Vite):**
```bash
npm run dev
```

Откроется http://localhost:5173

## 🔐 Получение Telegram Bot Token

1. Напиши @BotFather в Telegram
2. Отправь `/newbot`
3. Следуй инструкциям
4. Скопируй полученный токен в `.env`

> **ВАЖНО:** Никогда не коммитируй файлы с реальными токенами! Используй `.env` и `.env.local`, которые в `.gitignore`

## 📦 Production Deployment

### Вариант 1: Railway (Рекомендуется - Бесплатно 24/7)

1. **Подготовка репо:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git push -u origin main
   ```
   (на GitHub)

2. **Залить на Railway:**
   - Зайди на [railway.app](https://railway.app)
   - New Project → Deploy from GitHub
   - Выбери репозиторий
   - Укажи в переменных окружения:
     ```
     ROOT_DIRECTORY=bot
     TELEGRAM_BOT_TOKEN=***
     ADMIN_PASSWORD=***
     PORT=3001
     NODE_ENV=production
     ```
   - Deploy!

3. **После деплоя:**
   - Копируй URL вашего деплоя (e.g., `https://tawakkul-bot-prod.up.railway.app`)
   - Обнови в `.env.local`:
     ```env
     VITE_SERVER_URL=https://tawakkul-bot-prod.up.railway.app
     ```
   - Пересоберись и задеплойся на Vercel/Netlify

### Вариант 2: PM2 + VPS

1. **Установка PM2:**
   ```bash
   npm install -g pm2
   pm2 install pm2-logrotate
   ```

2. **Запуск бота:**
   ```bash
   cd bot
   npm install
   pm2 start index.js --name "tawakkul-bot" --env production
   ```

3. **Автозапуск при перезагрузке:**
   ```bash
   pm2 startup
   pm2 save
   ```

4. **Мониторинг:**
   ```bash
   pm2 monit
   pm2 logs tawakkul-bot
   ```

### Вариант 3: Docker (Продвинуто)

1. **Запуск локально:**
   ```bash
   docker-compose up -d
   ```

2. **Деплой на облако (Digital Ocean, AWS и т.д.):**
   ```bash
   docker build -t tawakkul-bot .
   docker push your-registry/tawakkul-bot:latest
   ```

## 🛠️ API Endpoints

### Public (без авторизации)

- `GET /health` - Проверка статуса бота
- `GET /config` - Конфигурация бота

### Protected (нужен `Authorization: Bearer <ADMIN_PASSWORD>`)

- `GET /stats` - Статистика подписчиков
- `POST /set-password` - Установить пароль дропа
- `POST /broadcast` - Рассылка сообщения
- `POST /clear-password` - Сбросить пароль

**Пример:**
```bash
curl -X POST http://localhost:3001/set-password \
  -H "Authorization: Bearer your_password" \
  -H "Content-Type: application/json" \
  -d '{"password":"UMMAH2025"}'
```

## 📊 Структура проекта

```
.
├── bot/
│   ├── index.js              # Основной файл бота
│   ├── package.json
│   ├── data.json             # БД подписчиков (создается автоматически)
│   └── backups/              # Резервные копии данных
├── src/
│   ├── App.tsx               # Веб-панель администратора
│   ├── main.tsx
│   ├── index.css
│   └── utils/
├── .env.example              # Пример конфига для бота
├── .env.local.example        # Пример конфига для фронтенда
├── .gitignore                # Защита от коммита секретов
├── docker-compose.yml        # Локальный Docker
├── Dockerfile                # Docker для production
├── ecosystem.config.js       # PM2 конфигурация
└── README.md                 # Этот файл
```

## 🔧 Конфигурация

### Переменные окружения (bot/.env)

| Переменная | Значение | Обязательна |
|----------|----------|-----------|
| `TELEGRAM_BOT_TOKEN` | Токен от @BotFather | ✅ |
| `ADMIN_PASSWORD` | Пароль для доступа в админ-панель | ✅ |
| `PORT` | Порт HTTP сервера (по умолчанию 3001) | ❌ |
| `NODE_ENV` | `development` или `production` | ❌ |
| `LOG_LEVEL` | `error`, `warn`, `info`, `debug` | ❌ |
| `API_BASE_URL` | CORS origin для фронтенда | ❌ |

### Переменные окружения (Vite .env.local)

| Переменная | Значение | Обязательна |
|----------|----------|-----------|
| `VITE_BOT_TOKEN` | Токен от @BotFather | ✅ |
| `VITE_ADMIN_PASSWORD` | Пароль для доступа | ✅ |
| `VITE_SERVER_URL` | URL backend сервера или пусто | ❌ |

## 🔒 Безопасность

✅ **Сделано:**
- Токены и пароли хранятся в `.env` (в `.gitignore`)
- Авторизация на всех admin endpoints
- Резервные копии данных (до 7 дней)
- Graceful shutdown при SIGTERM/SIGINT
- Обработка ошибок и retry механизм
- CORS настройка
- Health check endpoint

⚠️ **Рекомендации для production:**
- Используй HTTPS везде
- Установи более сложный пароль (32+ символа)
- Периодически ротируй токен в @BotFather
- Настрой логирование сентри/Datadog
- Используй SSL сертификаты (Let's Encrypt)
- Ограничь доступ по IP если возможно

## 📝 Логирование

Логи выводятся в консоль с временными метками:

```
[2025-04-13T10:30:45.123Z] ℹ️ Окружение: production
[2025-04-13T10:30:45.200Z] ✅ [+] Новый подписчик: Ivan
[2025-04-13T10:30:50.500Z] 📢 Рассылка 150 подписчикам...
[2025-04-13T10:30:55.800Z] ✅ Рассылка завершена: 145 ok / 5 fail
```

Для production:
- Перенаправляй логи в файл: `pm2 monit > bot.log`
- Используй `pm2-logrotate` для ротации логов
- Либо используй журналирование сервиса (systemd, Docker и т.д.)

## 🐛 Troubleshooting

### "Ошибка: TELEGRAM_BOT_TOKEN не установлен"
- Проверь, что `.env` файл создан в корне проекта
- Проверь, что ты находишься в правильном каталоге
- Перезапусти бота: `npm run dev`

### "Ошибка: порт 3001 уже занят"
- Измени `PORT` в `.env` на другой (например, 3002)
- Или убей процесс: `lsof -i :3001 | kill -9`

### Бот не получает сообщения
- Убедись, что бот запущен (`pm2 logs tawakkul-bot`)
- Проверь токен в @BotFather - могут его забанить
- Удали старый вебхук: `curl "https://api.telegram.org/bot[TOKEN]/deleteWebhook"`
- Проверь логи: `NODE_ENV=development node index.js`

### Не работает веб-панель локально
- Убедись, что `VITE_SERVER_URL="http://localhost:3001"` в `.env.local`
- Проверь, что бот запущен на порту 3001
- Очисти кеш браузера (Ctrl+Shift+Delete)

## 📈 Масштабирование

Для большого количества подписчиков (>10,000):

1. **История полинга:** Используй webhook вместо polling
   - Настрой webhook в @BotFather
   - Обнови `startPolling()` на webhook обработчик

2. **База данных:** Перейди на реальную БД (PostgreSQL/MongoDB)
   - Текущий `data.json` подходит для <50k пользователей
   - Замени `loadData()`/`saveData()` на SQL/MongoDB запросы

3. **Очереди:** Используй Bull/RabbitMQ для рассылок
   ```js
   const queue = new Bull('broadcast');
   queue.process(async (job) => {
     // Рассылка сообщения
   });
   ```

## 📞 Поддержка

Если что-то не работает:
1. Проверь логи: `pm2 logs`
2. Убедись, что все переменные окружения установлены
3. Попробуй перезапустить: `pm2 restart tawakkul-bot`
4. Проверь, что порт открыт и доступен

## 📄 Лицензия

MIT License - используй как хочешь для своих проектов

---

**Сделано с ♥️ для TAWAKKUL Brand**

Последнее обновление: 13 апреля 2025
