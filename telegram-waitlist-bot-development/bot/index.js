/**
 * TAWAKKUL BOT — Node.js сервер
 * Запуск: node index.js
 * Для 24/7: pm2 start index.js --name tawakkul-bot
 */

require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const https = require("https");
const fs = require("fs");
const path = require("path");

// ─── Окружение и валидация ───────────────────────────────────────────────────
const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const HTTP_PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || "development";

if (!TOKEN) {
  console.error("[❌] ОШИБКА: TELEGRAM_BOT_TOKEN не установлен в .env файле!");
  process.exit(1);
}

if (!ADMIN_PASSWORD) {
  console.error("[❌] ОШИБКА: ADMIN_PASSWORD не установлен в .env файле!");
  process.exit(1);
}

const API = `https://api.telegram.org/bot${TOKEN}`;
const DATA_FILE = path.join(__dirname, "data.json");
const BACKUP_DIR = path.join(__dirname, "backups");

// Создаём папку для резервных копий
if (!fs.existsSync(BACKUP_DIR)) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
}

// ─── Логирование ────────────────────────────────────────────────────────────
const LOG_LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const LOG_LEVEL = LOG_LEVELS[process.env.LOG_LEVEL || "info"] || 2;

function log(level, message) {
  if (LOG_LEVELS[level] <= LOG_LEVEL) {
    const timestamp = new Date().toISOString();
    const levels = { error: "❌", warn: "⚠️", info: "ℹ️", debug: "🔍" };
    console.log(`[${timestamp}] ${levels[level]} ${message}`);
  }
}

log("info", `Окружение: ${NODE_ENV}`);


// ─── Хранилище данных ───────────────────────────────────────────────────────
function loadData() {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      log("info", "Файл данных не найден, создаём новый...");
      return { subscribers: {}, drop_password: "", offset: 0 };
    }
    const data = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    log("info", `Данные загружены: ${Object.keys(data.subscribers).length} подписчиков`);
    return data;
  } catch (e) {
    log("error", `Ошибка загрузки данных: ${e.message}`);
    log("warn", "Используются значения по умолчанию");
    return { subscribers: {}, drop_password: "", offset: 0 };
  }
}

function saveData(data) {
  try {
    // Создаём резервную копию перед сохранением
    if (fs.existsSync(DATA_FILE)) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const backupFile = path.join(BACKUP_DIR, `data-${timestamp}.json`);
      fs.copyFileSync(DATA_FILE, backupFile);
      
      // Удаляем старые резервные копии (старше 7 дней)
      const files = fs.readdirSync(BACKUP_DIR);
      const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      files.forEach((file) => {
        const filePath = path.join(BACKUP_DIR, file);
        if (fs.statSync(filePath).mtime < sevenDaysAgo) {
          fs.unlinkSync(filePath);
          log("debug", `Удалена старая резервная копия: ${file}`);
        }
      });
    }

    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
    log("debug", "Данные сохранены");
  } catch (e) {
    log("error", `Ошибка при сохранении данных: ${e.message}`);
  }
}

let db = loadData();

// ─── HTTP запросы к Telegram API ────────────────────────────────────────────
function tgRequest(method, params) {
  return new Promise((resolve, reject) => {
    try {
      const body = JSON.stringify(params);
      const options = {
        hostname: "api.telegram.org",
        path: `/bot${TOKEN}/${method}`,
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
        },
      };

      const req = https.request(options, (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            const response = JSON.parse(data);
            if (!response.ok) {
              log("warn", `Ошибка Telegram API (${method}): ${response.description}`);
            }
            resolve(response);
          } catch (e) {
            log("error", `Ошибка парсинга JSON ответа (${method}): ${e.message}`);
            resolve({ ok: false, error: "Parse error" });
          }
        });
      });

      req.on("error", (e) => {
        log("error", `Ошибка HTTP запроса к Telegram (${method}): ${e.message}`);
        reject(e);
      });

      req.setTimeout(30000, () => {
        log("warn", `Timeout при запросе к Telegram (${method})`);
        req.destroy();
        reject(new Error("Request timeout"));
      });

      req.write(body);
      req.end();
    } catch (e) {
      log("error", `Ошибка в tgRequest (${method}): ${e.message}`);
      reject(e);
    }
  });
}

// ─── Сообщения бота ─────────────────────────────────────────────────────────
async function sendWelcome(chatId) {
  try {
    await tgRequest("sendMessage", {
      chat_id: chatId,
      text:
        "Выпуск коллекции UNITED UMMAH by TAWAKKUL\n\n" +
        "ПОЛУЧИ ПАРОЛЬ ДЛЯ ОГРАНИЧЕННОЙ КОЛЛЕКЦИИ 🔽",
      reply_markup: {
        inline_keyboard: [
          [{ text: "ЧТО ТАКОЕ ПАРОЛЬ?", callback_data: "what_password" }],
        ],
      },
    });
    log("debug", `Приветственное сообщение отправлено пользователю ${chatId}`);
  } catch (e) {
    log("error", `Ошибка при отправке приветствия: ${e.message}`);
  }
}

async function sendWhatPassword(chatId) {
  try {
    await tgRequest("sendMessage", {
      chat_id: chatId,
      text:
        "🔑 <b>Пароль</b> — это доступ к закрытому дропу ONE UMMAH.\n\n" +
        "В первые 3 дня после выхода коллекции сайт работает по особым правилам:\n\n" +
        "⚫ <b>1 день</b> — только по паролю.\n" +
        'Доступ есть только у "своих".\n' +
        "Цена снижена — −10%, и действует особое предложение:\n\n" +
        "▸ Первые 20 минут дропа — цена 3600 Р (потом — 4000 Р)\n" +
        "▸ Первые 10 минут — подарок: секретный предмет для тех, кто успел оформить заказ.\n\n" +
        "⚪ <b>2 и 3 день</b> — сайт открыт для всех, но без скидок и бонусов.\n\n" +
        "Если пароля нет — значит, коллекция закрыта, и мы готовим новую.\n\n" +
        "Новые коллекции выходят раз в месяц.\n\n" +
        "📢 Новости и пароли публикуются здесь: @tawakkulbrand",
      parse_mode: "HTML",
      reply_markup: {
        inline_keyboard: [
          [{ text: "ЗАБРАТЬ ПАРОЛЬ", callback_data: "get_password" }],
        ],
      },
    });
  } catch (e) {
    log("error", `Ошибка при отправке информации о пароле: ${e.message}`);
  }
}

async function sendGetPassword(chatId) {
  try {
    const pwd = db.drop_password;
    if (pwd && pwd.trim()) {
      await tgRequest("sendMessage", {
        chat_id: chatId,
        text:
          "🔑 Твой пароль от дропа:\n\n" +
          `<code>${pwd}</code>\n\n` +
          "Используй его на сайте в день дропа!",
        parse_mode: "HTML",
      });
    } else {
      await tgRequest("sendMessage", {
        chat_id: chatId,
        text:
          "УЖЕ ГОТОВО!\n\n" +
          "В ДЕНЬ ДРОПА ЭТОТ БОТ АВТОМАТИЧЕСКИ ОТПРАВИТ ВАМ ПАРОЛЬ ОТ САЙТА.\n\n" +
          "НА 2-3 МИНУТЫ РАНЬШЕ ПАРОЛЬ ПРИСЫЛАЕТСЯ В КАНАЛ БРЕНДА:\n\n" +
          "@tawakkulbrand\n@tawakkulbrand\n@tawakkulbrand",
        reply_markup: {
          inline_keyboard: [
            [{ text: "А ЗАЧЕМ ПАРОЛЬ?", callback_data: "what_password" }],
          ],
        },
      });
    }
  } catch (e) {
    log("error", `Ошибка при отправке пароля: ${e.message}`);
  }
}

// ─── Обработка входящих апдейтов ────────────────────────────────────────────
async function handleUpdate(update) {
  try {
    // Обычное сообщение
    if (update.message) {
      const msg = update.message;
      const user = msg.from;
      const chatId = msg.chat.id;

      if (!user) return;

      // Сохраняем подписчика
      if (!db.subscribers[user.id]) {
        db.subscribers[user.id] = {
          id: user.id,
          username: user.username || null,
          first_name: user.first_name || null,
          last_name: user.last_name || null,
          joined: new Date().toISOString(),
        };
        saveData(db);
        log("info", `[+] Новый подписчик: ${user.first_name || user.username || user.id}`);
      }

      if (msg.text && msg.text.startsWith("/start")) {
        await sendWelcome(chatId);
      }
    }

    // Callback query (кнопки)
    if (update.callback_query) {
      const cb = update.callback_query;
      const chatId = cb.message.chat.id;
      const data = cb.data;

      if (data === "what_password") {
        await sendWhatPassword(chatId);
      } else if (data === "get_password") {
        await sendGetPassword(chatId);
      }

      // Подтверждаем callback
      await tgRequest("answerCallbackQuery", {
        callback_query_id: cb.id,
      });
    }
  } catch (e) {
    log("error", `Ошибка обработки апдейта: ${e.message}`);
  }
}

// ─── HTTP сервер для API команд (рассылка, установка пароля) ────────────────
const http = require("http");

const httpServer = http.createServer(async (req, res) => {
  try {
    res.setHeader("Access-Control-Allow-Origin", process.env.API_BASE_URL || "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

    if (req.method === "OPTIONS") {
      res.writeHead(200);
      res.end();
      return;
    }

    const url = new URL(req.url, `http://localhost`);
    const startTime = Date.now();

    // ── Health check ──────────────────────────────────────────────────────
    if (req.method === "GET" && url.pathname === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          ok: true,
          status: "healthy",
          uptime: process.uptime(),
          timestamp: new Date().toISOString(),
          subscribers_count: Object.keys(db.subscribers).length,
        })
      );
      return;
    }

    // ── Config (публичный, без авторизации) ────────────────────────────────
    if (req.method === "GET" && url.pathname === "/config") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          ok: true,
          bot_token: TOKEN,
          api_base_url: process.env.API_BASE_URL || "",
        })
      );
      return;
    }

    // Авторизация (кроме health check и config)
    const authHeader = req.headers["authorization"];
    if (authHeader !== `Bearer ${ADMIN_PASSWORD}`) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: "Unauthorized" }));
      log("warn", "Попытка несанкционированного доступа");
      return;
    }

    // GET /stats — статистика
    if (req.method === "GET" && url.pathname === "/stats") {
      const subs = Object.values(db.subscribers);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          ok: true,
          subscribers_count: subs.length,
          subscribers: subs,
          drop_password: db.drop_password,
          timestamp: new Date().toISOString(),
        })
      );
      log("info", `GET /stats - ${subs.length} подписчиков`);
      return;
    }

    // POST /set-password — установить пароль дропа
    if (req.method === "POST" && url.pathname === "/set-password") {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
        if (body.length > 1024) {
          req.connection.destroy();
        }
      });
      req.on("end", () => {
        try {
          const { password } = JSON.parse(body);
          if (!password || typeof password !== "string") {
            throw new Error("Invalid password");
          }
          db.drop_password = password.trim();
          saveData(db);
          log("info", `Пароль дропа обновлён: ${db.drop_password}`);
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: true }));
        } catch (e) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "Bad JSON" }));
          log("error", `Ошибка /set-password: ${e.message}`);
        }
      });
      return;
    }

    // POST /broadcast — рассылка сообщения
    if (req.method === "POST" && url.pathname === "/broadcast") {
      let body = "";
      req.on("data", (chunk) => {
        body += chunk;
        if (body.length > 50000) {
          req.connection.destroy();
        }
      });
      req.on("end", async () => {
        try {
          const { text, parse_mode } = JSON.parse(body);
          if (!text || typeof text !== "string") {
            throw new Error("Invalid text");
          }

          const subs = Object.values(db.subscribers);
          log("info", `[📢] Рассылка ${subs.length} подписчикам...`);

          let success = 0;
          let fail = 0;

          for (const sub of subs) {
            try {
              const r = await tgRequest("sendMessage", {
                chat_id: sub.id,
                text,
                parse_mode: parse_mode || "HTML",
              });
              if (r.ok) {
                success++;
              } else {
                fail++;
                log("warn", `❌ ${sub.first_name || sub.id}: ${r.description}`);
              }
            } catch (e) {
              fail++;
              log("error", `Ошибка отправки: ${e.message}`);
            }
            // Небольшая задержка чтобы не флудить API
            await new Promise((r) => setTimeout(r, 50));
          }

          log("info", `[✅] Рассылка завершена: ${success} ok / ${fail} fail`);
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: true, success, fail }));
        } catch (e) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: e.message }));
          log("error", `Ошибка /broadcast: ${e.message}`);
        }
      });
      return;
    }

    // POST /clear-password — сбросить пароль
    if (req.method === "POST" && url.pathname === "/clear-password") {
      db.drop_password = "";
      saveData(db);
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
      log("info", "Пароль дропа сброшен");
      return;
    }

    // 404
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: false, error: "Not found" }));
  } catch (e) {
    log("error", `Необработанная ошибка HTTP сервера: ${e.message}`);
    try {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false, error: "Internal server error" }));
    } catch {
      // Соединение уже закрыто
    }
  }
});

httpServer.on("error", (e) => {
  log("error", `Ошибка HTTP сервера: ${e.message}`);
  if (e.code === "EADDRINUSE") {
    log("error", `Порт ${HTTP_PORT} уже занят!`);
    process.exit(1);
  }
});

httpServer.listen(HTTP_PORT, () => {
  log("info", `[🌐] HTTP API сервер запущен на порту ${HTTP_PORT}`);
});

// ─── Long Polling ────────────────────────────────────────────────────────────
async function startPolling() {
  log("info", "[🤖] Бот запущен! Ожидание сообщений...");
  log("info", `[📊] Подписчиков в базе: ${Object.keys(db.subscribers).length}`);

  // Сбрасываем вебхук на всякий случай
  try {
    await tgRequest("deleteWebhook", {});
  } catch (e) {
    log("warn", `Ошибка при удалении вебхука: ${e.message}`);
  }

  let offset = db.offset || 0;
  let consecutiveErrors = 0;
  const MAX_CONSECUTIVE_ERRORS = 10;

  while (true) {
    try {
      const result = await tgRequest("getUpdates", {
        offset,
        timeout: 30,
        allowed_updates: ["message", "callback_query"],
      });

      if (result.ok && result.result.length > 0) {
        consecutiveErrors = 0;
        for (const update of result.result) {
          try {
            await handleUpdate(update);
          } catch (e) {
            log("error", `Ошибка обработки апдейта ${update.update_id}: ${e.message}`);
          }
          offset = update.update_id + 1;
        }
        db.offset = offset;
        saveData(db);
      } else if (!result.ok) {
        log("warn", `Ошибка getUpdates: ${result.description || "Unknown error"}`);
        consecutiveErrors++;
      }
    } catch (e) {
      log("error", `Ошибка polling: ${e.message}`);
      consecutiveErrors++;

      // Если слишком много ошибок, ждем дольше
      if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
        log("error", `Слишком много ошибок (${consecutiveErrors}), ожидание 60 сек...`);
        await new Promise((r) => setTimeout(r, 60000));
        consecutiveErrors = 0;
      } else {
        await new Promise((r) => setTimeout(r, 5000));
      }
    }
  }
}

// Graceful shutdown
process.on("SIGTERM", () => {
  log("info", "SIGTERM получен, начинаем graceful shutdown...");
  httpServer.close(() => {
    log("info", "HTTP сервер закрыт");
    process.exit(0);
  });
  setTimeout(() => {
    log("error", "Forceful shutdown после timeout");
    process.exit(1);
  }, 10000);
});

process.on("SIGINT", () => {
  log("info", "SIGINT получен, начинаем graceful shutdown...");
  httpServer.close(() => {
    log("info", "HTTP сервер закрыт");
    process.exit(0);
  });
  setTimeout(() => {
    log("error", "Forceful shutdown после timeout");
    process.exit(1);
  }, 10000);
});

process.on("uncaughtException", (e) => {
  log("error", `Uncaught Exception: ${e.message}`);
  log("error", e.stack);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  log("error", `Unhandled Rejection at ${promise}: ${reason}`);
});

startPolling().catch((e) => {
  log("error", `Fatal error in polling: ${e.message}`);
  process.exit(1);
});
