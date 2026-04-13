import { useState, useEffect, useCallback, useRef } from "react";

// ─── Конфигурация ────────────────────────────────────────────────────────────
// ВАЖНО: Заменить на реальные значения перед запуском!
// На production используйте переменные окружения Vite: import.meta.env.VITE_*
// Создай .env.local с содержимым:
// VITE_BOT_TOKEN=your_token_here
// VITE_ADMIN_PASSWORD=your_password_here
// VITE_SERVER_URL=https://your-backend-url.com

const VITE_BOT_TOKEN = import.meta.env.VITE_BOT_TOKEN || "";
const VITE_ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || "tawakkul2025";
const SERVER_URL = import.meta.env.VITE_SERVER_URL || "";

let BOT_TOKEN = VITE_BOT_TOKEN;
let ADMIN_PASSWORD = VITE_ADMIN_PASSWORD;
let TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;

type Subscriber = {
  id: number;
  username?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  joined: string;
};

type LogEntry = {
  id: string;
  time: string;
  type: "success" | "error" | "info";
  text: string;
};

type Tab = "broadcast" | "subscribers" | "bot" | "logs";

function formatName(sub: Subscriber) {
  if (sub.first_name || sub.last_name)
    return [sub.first_name, sub.last_name].filter(Boolean).join(" ");
  if (sub.username) return `@${sub.username}`;
  return `id:${sub.id}`;
}

async function tgPost(method: string, params: object) {
  const res = await fetch(`${TG_API}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  return res.json();
}

export default function App() {
  const [authed, setAuthed] = useState(false);
  const [pwInput, setPwInput] = useState("");
  const [pwError, setPwError] = useState(false);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [configError, setConfigError] = useState("");

  const [tab, setTab] = useState<Tab>("broadcast");
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<null | { ok: boolean; text: string }>(null);
  const [polling, setPolling] = useState(false);
  const [botInfo, setBotInfo] = useState<any>(null);
  const [dropPassword, setDropPassword] = useState("");
  const [savedPassword, setSavedPassword] = useState("");
  const [sendMode, setSendMode] = useState<"message" | "password">("message");
  const [searchQ, setSearchQ] = useState("");
  const [serverStatus, setServerStatus] = useState<"unknown" | "online" | "offline">("unknown");

  const pollingRef = useRef(false);
  const offsetRef = useRef(0);

  // ─── Загрузка конфигурации с сервера ──────────────────────────────────────
  useEffect(() => {
    const loadConfig = async () => {
      try {
        if (SERVER_URL) {
          const res = await fetch(`${SERVER_URL}/config`);
          const data = await res.json();
          if (data.ok && data.bot_token) {
            BOT_TOKEN = data.bot_token;
            ADMIN_PASSWORD = VITE_ADMIN_PASSWORD;
            TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;
            addLog("info", "Конфиг загружен с сервера");
          }
        } else if (!BOT_TOKEN) {
          setConfigError("Токен бота не установлен! Создай .env.local с VITE_BOT_TOKEN");
        }
      } catch (e) {
        console.error("Ошибка загрузки конфига:", e);
        if (SERVER_URL) {
          setConfigError("Не удалось загрузить конфиг с сервера");
        }
      }
      setConfigLoaded(true);
    };

    loadConfig();
  }, []);

  // ─── Логирование ──────────────────────────────────────────────────────────
  const addLog = useCallback((type: LogEntry["type"], text: string) => {
    const entry: LogEntry = {
      id: Math.random().toString(36).slice(2),
      time: new Date().toLocaleTimeString("ru-RU"),
      type,
      text,
    };
    setLogs((prev) => [entry, ...prev.slice(0, 99)]);
  }, []);

  // ─── Загрузка из localStorage ─────────────────────────────────────────────
  useEffect(() => {
    const saved = localStorage.getItem("twkkl_subscribers");
    if (saved) {
      try { setSubscribers(JSON.parse(saved)); } catch {}
    }
    const savedLogs = localStorage.getItem("twkkl_logs");
    if (savedLogs) {
      try { setLogs(JSON.parse(savedLogs)); } catch {}
    }
    const offset = localStorage.getItem("twkkl_offset");
    if (offset) offsetRef.current = parseInt(offset);
    const pwd = localStorage.getItem("twkkl_drop_password");
    if (pwd) setSavedPassword(pwd);
  }, []);

  // ─── Сохранение подписчиков ───────────────────────────────────────────────
  useEffect(() => {
    localStorage.setItem("twkkl_subscribers", JSON.stringify(subscribers));
  }, [subscribers]);

  useEffect(() => {
    localStorage.setItem("twkkl_logs", JSON.stringify(logs.slice(0, 50)));
  }, [logs]);

  // ─── Получение инфо о боте ────────────────────────────────────────────────
  useEffect(() => {
    if (!authed) return;
    fetch(`${TG_API}/getMe`)
      .then((r) => r.json())
      .then((d) => { if (d.ok) setBotInfo(d.result); });
  }, [authed]);

  // ─── Проверка Node.js сервера ─────────────────────────────────────────────
  useEffect(() => {
    if (!authed || !SERVER_URL) return;
    fetch(`${SERVER_URL}/stats`, {
      headers: { Authorization: `Bearer ${ADMIN_PASSWORD}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setServerStatus("online");
          // Синхронизируем подписчиков с сервера
          if (d.subscribers && d.subscribers.length > 0) {
            setSubscribers(d.subscribers);
            addLog("info", `Синхронизировано ${d.subscribers.length} подписчиков с сервера`);
          }
          if (d.drop_password) setSavedPassword(d.drop_password);
        }
      })
      .catch(() => setServerStatus("offline"));
  }, [authed, addLog]);

  // ─── Обработка /start и сохранение подписчиков ───────────────────────────
  const processUpdates = useCallback(
    (updates: any[]) => {
      updates.forEach(async (upd: any) => {
        const msg = upd.message;
        const cb = upd.callback_query;

        // Обрабатываем сообщения
        if (msg) {
          const user = msg.from;
          if (!user) return;

          // Добавляем подписчика
          setSubscribers((prev) => {
            if (prev.find((s) => s.id === user.id)) return prev;
            const newSub: Subscriber = {
              id: user.id,
              username: user.username,
              first_name: user.first_name,
              last_name: user.last_name,
              joined: new Date().toISOString(),
            };
            addLog("success", `Новый подписчик: ${user.first_name || user.username || user.id}`);
            return [...prev, newSub];
          });

          if (msg.text?.startsWith("/start")) {
            await tgPost("sendMessage", {
              chat_id: msg.chat.id,
              text: "Выпуск коллекции UNITED UMMAH by TAWAKKUL\n\nПОЛУЧИ ПАРОЛЬ ДЛЯ ОГРАНИЧЕННОЙ КОЛЛЕКЦИИ 🔽",
              reply_markup: {
                inline_keyboard: [
                  [{ text: "ЧТО ТАКОЕ ПАРОЛЬ?", callback_data: "what_password" }],
                ],
              },
            });
          }
        }

        // Обрабатываем кнопки
        if (cb) {
          const chatId = cb.message.chat.id;

          if (cb.data === "what_password") {
            await tgPost("sendMessage", {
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
          } else if (cb.data === "get_password") {
            const pwd = localStorage.getItem("twkkl_drop_password") || "";
            if (pwd.trim()) {
              await tgPost("sendMessage", {
                chat_id: chatId,
                text: `🔑 Твой пароль от дропа:\n\n<code>${pwd}</code>\n\nИспользуй его на сайте в день дропа!`,
                parse_mode: "HTML",
              });
            } else {
              await tgPost("sendMessage", {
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
          }

          await tgPost("answerCallbackQuery", { callback_query_id: cb.id });
        }
      });
    },
    [addLog]
  );

  // ─── Polling ──────────────────────────────────────────────────────────────
  useEffect(() => {
    pollingRef.current = polling;
  }, [polling]);

  useEffect(() => {
    if (!authed || !polling) return;

    let stopped = false;

    const poll = async () => {
      while (!stopped && pollingRef.current) {
        try {
          const res = await fetch(
            `${TG_API}/getUpdates?offset=${offsetRef.current}&timeout=25&allowed_updates=["message","callback_query"]`
          );
          const data = await res.json();
          if (data.ok && data.result.length > 0) {
            processUpdates(data.result);
            const newOffset = data.result[data.result.length - 1].update_id + 1;
            offsetRef.current = newOffset;
            localStorage.setItem("twkkl_offset", String(newOffset));
          }
        } catch {
          await new Promise((r) => setTimeout(r, 5000));
        }
      }
    };

    poll();
    return () => { stopped = true; };
  }, [authed, polling, processUpdates]);

  // ─── Рассылка ─────────────────────────────────────────────────────────────
  const handleBroadcast = async () => {
    const textToSend =
      sendMode === "password"
        ? `🔑 ПАРОЛЬ ОТ ДРОПА:\n\n<code>${dropPassword}</code>\n\nСайт уже открыт! Первые 20 минут — специальная цена. Поторопись! 🔥`
        : message;

    if (!textToSend.trim()) return;
    if (subscribers.length === 0) {
      setSendResult({ ok: false, text: "Нет подписчиков!" });
      return;
    }

    setSending(true);
    setSendResult(null);

    // Если есть Node.js сервер — используем его
    if (SERVER_URL && serverStatus === "online") {
      try {
        if (sendMode === "password") {
          await fetch(`${SERVER_URL}/set-password`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${ADMIN_PASSWORD}`,
            },
            body: JSON.stringify({ password: dropPassword }),
          });
        }
        const res = await fetch(`${SERVER_URL}/broadcast`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${ADMIN_PASSWORD}`,
          },
          body: JSON.stringify({ text: textToSend, parse_mode: "HTML" }),
        });
        const data = await res.json();
        if (data.ok) {
          addLog("success", `Рассылка через сервер: ✅ ${data.success} / ❌ ${data.fail}`);
          setSendResult({ ok: true, text: `✅ Отправлено: ${data.success} | ❌ Ошибок: ${data.fail}` });
        } else {
          setSendResult({ ok: false, text: "Ошибка сервера" });
        }
      } catch (e) {
        setSendResult({ ok: false, text: "Не удалось связаться с сервером" });
      }
    } else {
      // Прямая рассылка через Telegram API
      if (sendMode === "password") {
        localStorage.setItem("twkkl_drop_password", dropPassword);
        setSavedPassword(dropPassword);
      }

      let success = 0;
      let fail = 0;

      for (const sub of subscribers) {
        try {
          const res = await fetch(`${TG_API}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: sub.id, text: textToSend, parse_mode: "HTML" }),
          });
          const data = await res.json();
          if (data.ok) success++;
          else { fail++; addLog("error", `❌ ${formatName(sub)}: ${data.description}`); }
        } catch {
          fail++;
        }
        await new Promise((r) => setTimeout(r, 50));
      }

      addLog(success > 0 ? "success" : "error", `Рассылка: ✅ ${success} / ❌ ${fail}`);
      setSendResult({ ok: success > 0, text: `✅ Отправлено: ${success} | ❌ Ошибок: ${fail}` });
    }

    setSending(false);
    if (sendMode === "message") setMessage("");
    else setDropPassword("");
  };

  const handleLogin = () => {
    if (pwInput === ADMIN_PASSWORD) {
      setAuthed(true);
      setPwError(false);
    } else {
      setPwError(true);
    }
  };

  const filteredSubs = subscribers.filter((s) => {
    const q = searchQ.toLowerCase();
    return (
      !q ||
      s.first_name?.toLowerCase().includes(q) ||
      s.last_name?.toLowerCase().includes(q) ||
      s.username?.toLowerCase().includes(q) ||
      String(s.id).includes(q)
    );
  });

  // ─── Логин экран ──────────────────────────────────────────────────────────
  if (!authed) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="text-center mb-10">
            <div className="text-white text-4xl font-black tracking-[0.3em] mb-1">TAWAKKUL</div>
            <div className="text-zinc-500 text-xs tracking-widest uppercase">Admin Panel</div>
          </div>
          {configError && (
            <div className="bg-red-950 border border-red-800 rounded-2xl p-4 mb-6">
              <p className="text-red-400 text-sm">{configError}</p>
            </div>
          )}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 space-y-4">
            <input
              type="password"
              placeholder="Пароль..."
              value={pwInput}
              onChange={(e) => setPwInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLogin()}
              autoFocus
              className={`w-full bg-zinc-800 border ${pwError ? "border-red-500" : "border-zinc-700"} rounded-xl px-4 py-3 text-white placeholder-zinc-500 outline-none focus:border-white transition-colors text-center tracking-widest`}
            />
            {pwError && <p className="text-red-400 text-sm text-center">Неверный пароль</p>}
            <button
              onClick={handleLogin}
              className="w-full bg-white text-black font-black py-3 rounded-xl hover:bg-zinc-100 transition-colors tracking-widest"
            >
              ВОЙТИ
            </button>
          </div>
          <p className="text-zinc-700 text-xs text-center mt-6">© TAWAKKUL BRAND 2025</p>
        </div>
      </div>
    );
  }

  // ─── Главный экран ────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-white font-black tracking-[0.2em] text-lg">TAWAKKUL</div>
            <div className="text-zinc-600 text-xs">Bot Admin</div>
          </div>
          <div className="flex items-center gap-2">
            {SERVER_URL && (
              <div className={`text-xs px-2 py-1 rounded-full border ${
                serverStatus === "online" ? "border-blue-700 text-blue-400 bg-blue-950" :
                serverStatus === "offline" ? "border-red-800 text-red-400" :
                "border-zinc-700 text-zinc-500"
              }`}>
                {serverStatus === "online" ? "🟢 Сервер" : serverStatus === "offline" ? "🔴 Сервер" : "⚪ Сервер"}
              </div>
            )}
            <div className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border ${
              polling ? "border-green-600 text-green-400 bg-green-950" : "border-zinc-700 text-zinc-500"
            }`}>
              <div className={`w-1.5 h-1.5 rounded-full ${polling ? "bg-green-400 animate-pulse" : "bg-zinc-600"}`} />
              {polling ? "Активен" : "Выкл."}
            </div>
            <button
              onClick={() => setPolling((p) => !p)}
              className={`text-xs px-4 py-1.5 rounded-full font-bold transition-colors ${
                polling ? "bg-red-900/60 text-red-300 hover:bg-red-900 border border-red-800" : "bg-green-900/60 text-green-300 hover:bg-green-900 border border-green-800"
              }`}
            >
              {polling ? "СТОП" : "СТАРТ"}
            </button>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-zinc-800 bg-zinc-950">
        <div className="max-w-5xl mx-auto px-4 flex gap-0.5 overflow-x-auto">
          {(["broadcast", "subscribers", "bot", "logs"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-3 text-xs font-bold tracking-widest whitespace-nowrap transition-colors border-b-2 ${
                tab === t ? "border-white text-white" : "border-transparent text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {t === "broadcast" && "📢 РАССЫЛКА"}
              {t === "subscribers" && `👥 ПОДПИСЧИКИ (${subscribers.length})`}
              {t === "bot" && "🤖 БОТ"}
              {t === "logs" && "📋 ЛОГИ"}
            </button>
          ))}
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 py-6">

        {/* ── РАССЫЛКА ─────────────────────────────────────────────────────── */}
        {tab === "broadcast" && (
          <div className="space-y-5">

            {/* Текущий пароль */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex items-center justify-between gap-4">
              <div>
                <div className="text-zinc-500 text-xs tracking-wider mb-1">ТЕКУЩИЙ ПАРОЛЬ ДРОПА</div>
                <div className="text-white font-mono text-xl tracking-[0.3em] font-bold">
                  {savedPassword || "—"}
                </div>
              </div>
              {savedPassword && (
                <button
                  onClick={() => {
                    localStorage.removeItem("twkkl_drop_password");
                    setSavedPassword("");
                    addLog("info", "Пароль сброшен");
                  }}
                  className="text-xs text-red-400 border border-red-900/50 px-3 py-1.5 rounded-lg hover:bg-red-950 transition-colors shrink-0"
                >
                  СБРОСИТЬ
                </button>
              )}
            </div>

            {/* Форма отправки */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
              <h2 className="text-white font-black text-sm tracking-widest mb-5">ОТПРАВИТЬ</h2>

              {/* Режим */}
              <div className="flex gap-2 mb-5">
                <button
                  onClick={() => setSendMode("message")}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold tracking-widest transition-colors ${
                    sendMode === "message" ? "bg-white text-black" : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
                  }`}
                >
                  ✉️ СООБЩЕНИЕ
                </button>
                <button
                  onClick={() => setSendMode("password")}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold tracking-widest transition-colors ${
                    sendMode === "password" ? "bg-white text-black" : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
                  }`}
                >
                  🔑 ПАРОЛЬ ДРОПА
                </button>
              </div>

              {sendMode === "message" ? (
                <div className="space-y-3">
                  <textarea
                    rows={5}
                    placeholder="Текст сообщения для всех подписчиков..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-white placeholder-zinc-500 outline-none focus:border-zinc-500 transition-colors resize-none text-sm"
                  />
                  <p className="text-zinc-600 text-xs">
                    HTML: &lt;b&gt;жирный&lt;/b&gt;, &lt;i&gt;курсив&lt;/i&gt;, &lt;code&gt;код&lt;/code&gt;
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <input
                    type="text"
                    placeholder="UMMAH2025"
                    value={dropPassword}
                    onChange={(e) => setDropPassword(e.target.value.toUpperCase())}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-4 text-white placeholder-zinc-500 outline-none focus:border-zinc-500 transition-colors font-mono text-2xl tracking-[0.4em] text-center"
                  />
                  {dropPassword && (
                    <div className="bg-zinc-800 rounded-xl p-4 text-xs text-zinc-400">
                      <div className="text-zinc-300 font-bold mb-2">Получат все подписчики:</div>
                      <div className="bg-zinc-900 rounded-lg p-3 font-mono text-zinc-300 whitespace-pre-line leading-relaxed">
                        {`🔑 ПАРОЛЬ ОТ ДРОПА:\n\n[${dropPassword}]\n\nСайт уже открыт! Первые 20 минут — специальная цена. Поторопись! 🔥`}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-5 flex items-center gap-3 flex-wrap">
                <button
                  onClick={handleBroadcast}
                  disabled={sending || subscribers.length === 0 || (!message.trim() && sendMode === "message") || (!dropPassword.trim() && sendMode === "password")}
                  className="bg-white text-black font-black px-8 py-3 rounded-xl hover:bg-zinc-200 transition-colors tracking-widest text-sm disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  {sending ? "ОТПРАВКА..." : `РАЗОСЛАТЬ ${subscribers.length > 0 ? `(${subscribers.length})` : ""}`}
                </button>
                {sendResult && (
                  <div className={`text-sm px-4 py-2.5 rounded-xl border ${
                    sendResult.ok ? "bg-green-950 text-green-300 border-green-800" : "bg-red-950 text-red-300 border-red-800"
                  }`}>
                    {sendResult.text}
                  </div>
                )}
              </div>

              {subscribers.length === 0 && (
                <p className="mt-3 text-zinc-600 text-xs">
                  Нет подписчиков. Запусти бота (кнопка СТАРТ) и напиши /start в @twkklpassword_bot
                </p>
              )}
            </div>
          </div>
        )}

        {/* ── ПОДПИСЧИКИ ────────────────────────────────────────────────────── */}
        {tab === "subscribers" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-white font-black text-sm tracking-widest">ПОДПИСЧИКИ</h2>
                <p className="text-zinc-500 text-xs mt-1">Всего в базе: {subscribers.length}</p>
              </div>
              <button
                onClick={() => {
                  if (confirm("Удалить всех подписчиков? Это нельзя отменить.")) {
                    setSubscribers([]);
                    localStorage.removeItem("twkkl_subscribers");
                    addLog("info", "База подписчиков очищена");
                  }
                }}
                className="text-xs text-red-400 border border-red-900/40 px-3 py-1.5 rounded-lg hover:bg-red-950 transition-colors"
              >
                Очистить всё
              </button>
            </div>

            <input
              type="text"
              placeholder="Поиск по имени, @username, ID..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-white placeholder-zinc-500 outline-none focus:border-zinc-600 transition-colors text-sm"
            />

            {filteredSubs.length === 0 ? (
              <div className="text-center py-20 text-zinc-600">
                <div className="text-5xl mb-4">👥</div>
                <div className="text-sm font-medium">Подписчиков пока нет</div>
                <div className="text-xs mt-2 text-zinc-700">
                  Запусти бота и напиши /start в @twkklpassword_bot
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredSubs.map((sub) => (
                  <div
                    key={sub.id}
                    className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 flex items-center justify-between group hover:border-zinc-700 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-zinc-800 rounded-full flex items-center justify-center text-sm font-black text-zinc-400 border border-zinc-700 shrink-0">
                        {(sub.first_name?.[0] || sub.username?.[0] || "?").toUpperCase()}
                      </div>
                      <div>
                        <div className="text-white font-medium text-sm">{formatName(sub)}</div>
                        <div className="text-zinc-600 text-xs">
                          {sub.id}
                          {sub.username && ` · @${sub.username}`}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-zinc-700 text-xs hidden sm:block">
                        {new Date(sub.joined).toLocaleDateString("ru-RU")}
                      </div>
                      <button
                        onClick={() => {
                          setSubscribers((prev) => prev.filter((s) => s.id !== sub.id));
                          addLog("info", `Удалён: ${formatName(sub)}`);
                        }}
                        className="text-zinc-700 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 text-sm"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── БОТ ──────────────────────────────────────────────────────────── */}
        {tab === "bot" && (
          <div className="space-y-5">

            {/* Инфо о боте */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
              <h2 className="text-white font-black text-sm tracking-widest mb-4">ИНФОРМАЦИЯ</h2>
              {botInfo ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-4 bg-zinc-800 rounded-xl p-4">
                    <div className="w-12 h-12 bg-zinc-700 rounded-full flex items-center justify-center text-2xl border border-zinc-600">
                      🤖
                    </div>
                    <div>
                      <div className="text-white font-bold">{botInfo.first_name}</div>
                      <div className="text-zinc-400 text-sm">@{botInfo.username}</div>
                    </div>
                    <div className={`ml-auto flex items-center gap-1.5 text-xs px-3 py-1 rounded-full border ${
                      polling ? "border-green-700 text-green-400 bg-green-950" : "border-zinc-700 text-zinc-500"
                    }`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${polling ? "bg-green-400 animate-pulse" : "bg-zinc-600"}`} />
                      {polling ? "Работает" : "Остановлен"}
                    </div>
                  </div>
                  <a
                    href={`https://t.me/${botInfo.username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full bg-blue-950 text-blue-300 border border-blue-800 py-3 rounded-xl font-bold text-sm hover:bg-blue-900 transition-colors tracking-wider"
                  >
                    ✈️ ОТКРЫТЬ В TELEGRAM
                  </a>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-zinc-500 text-sm">
                  <div className="w-4 h-4 border-2 border-zinc-600 border-t-white rounded-full animate-spin" />
                  Загрузка...
                </div>
              )}
            </div>

            {/* Node.js сервер */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
              <h2 className="text-white font-black text-sm tracking-widest mb-4">🖥️ NODE.JS СЕРВЕР</h2>
              <div className="space-y-3 text-sm">
                <div className="bg-zinc-800 rounded-xl p-4">
                  <div className="text-zinc-300 font-bold mb-2">Шаг 1 — Скачай файлы бота</div>
                  <p className="text-zinc-500 text-xs">Папка <code className="text-zinc-300">bot/</code> содержит всё необходимое: <code className="text-zinc-300">index.js</code></p>
                </div>
                <div className="bg-zinc-800 rounded-xl p-4">
                  <div className="text-zinc-300 font-bold mb-2">Шаг 2 — Запусти локально</div>
                  <div className="bg-zinc-900 rounded-lg p-3 font-mono text-xs text-green-400 space-y-1">
                    <div>cd bot</div>
                    <div>node index.js</div>
                  </div>
                </div>
                <div className="bg-zinc-800 rounded-xl p-4">
                  <div className="text-zinc-300 font-bold mb-2">Шаг 3 — Деплой на Railway (24/7 бесплатно)</div>
                  <div className="space-y-2 text-zinc-500 text-xs">
                    <p>1. Залей проект на <span className="text-zinc-300">GitHub</span></p>
                    <p>2. Зайди на <span className="text-zinc-300">railway.app</span> → New Project</p>
                    <p>3. Deploy from GitHub → выбери репо</p>
                    <p>4. Root Directory: <code className="text-zinc-300">bot</code></p>
                    <p>5. Start Command: <code className="text-zinc-300">node index.js</code></p>
                    <p>6. 🎉 Готово! Бот работает 24/7</p>
                  </div>
                  <a
                    href="https://railway.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 flex items-center justify-center gap-2 w-full bg-purple-950 text-purple-300 border border-purple-800 py-2.5 rounded-xl font-bold text-xs hover:bg-purple-900 transition-colors tracking-widest"
                  >
                    🚂 ОТКРЫТЬ RAILWAY.APP
                  </a>
                </div>
                <div className="bg-zinc-800 rounded-xl p-4">
                  <div className="text-zinc-300 font-bold mb-2">Альтернатива — PM2 на VPS</div>
                  <div className="bg-zinc-900 rounded-lg p-3 font-mono text-xs text-green-400 space-y-1">
                    <div>npm install -g pm2</div>
                    <div>pm2 start index.js --name tawakkul-bot</div>
                    <div>pm2 startup && pm2 save</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Ссылка */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
              <h3 className="text-white font-bold text-xs tracking-widest mb-3">ССЫЛКА НА БОТ</h3>
              <div className="flex items-center gap-2">
                <code className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-blue-400 text-sm text-center">
                  t.me/twkklpassword_bot
                </code>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText("https://t.me/twkklpassword_bot");
                    setSendResult({ ok: true, text: "Скопировано!" });
                    setTimeout(() => setSendResult(null), 2000);
                  }}
                  className="bg-zinc-700 hover:bg-zinc-600 px-4 py-3 rounded-xl text-xs text-zinc-300 transition-colors font-bold"
                >
                  COPY
                </button>
              </div>
            </div>

            {/* Управление */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
              <h3 className="text-white font-bold text-xs tracking-widest mb-3">УПРАВЛЕНИЕ</h3>
              <div className="flex items-center justify-between bg-zinc-800 rounded-xl p-4">
                <div>
                  <div className="text-white text-sm font-medium">Браузерный polling</div>
                  <div className="text-zinc-500 text-xs mt-0.5">Работает только пока открыт браузер</div>
                </div>
                <button
                  onClick={() => setPolling((p) => !p)}
                  className={`px-5 py-2 rounded-lg text-xs font-bold transition-colors ${
                    polling ? "bg-red-900 text-red-300 hover:bg-red-800 border border-red-800" : "bg-green-900 text-green-300 hover:bg-green-800 border border-green-800"
                  }`}
                >
                  {polling ? "СТОП" : "ЗАПУСТИТЬ"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── ЛОГИ ─────────────────────────────────────────────────────────── */}
        {tab === "logs" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-white font-black text-sm tracking-widest">ЛОГИ</h2>
              <button
                onClick={() => setLogs([])}
                className="text-xs text-zinc-500 border border-zinc-800 px-3 py-1.5 rounded-lg hover:bg-zinc-900 transition-colors"
              >
                Очистить
              </button>
            </div>
            {logs.length === 0 ? (
              <div className="text-center py-20 text-zinc-600">
                <div className="text-5xl mb-4">📋</div>
                <div className="text-sm">Логов нет</div>
              </div>
            ) : (
              <div className="space-y-1.5">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className={`flex items-start gap-3 rounded-xl px-4 py-3 border text-sm ${
                      log.type === "success"
                        ? "bg-green-950/30 border-green-900/50 text-green-300"
                        : log.type === "error"
                        ? "bg-red-950/30 border-red-900/50 text-red-300"
                        : "bg-zinc-900 border-zinc-800 text-zinc-400"
                    }`}
                  >
                    <span className="shrink-0">
                      {log.type === "success" ? "✅" : log.type === "error" ? "❌" : "ℹ️"}
                    </span>
                    <span className="flex-1 break-words">{log.text}</span>
                    <span className="text-zinc-600 text-xs shrink-0">{log.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
