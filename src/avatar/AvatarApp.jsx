import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  Bot,
  Check,
  CircleHelp,
  Copy,
  ExternalLink,
  Globe2,
  Headphones,
  KeyRound,
  Mic,
  MicOff,
  MonitorUp,
  Play,
  Radio,
  Send,
  Settings2,
  Sparkles,
  Square,
  TerminalSquare,
  Volume2,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import {
  BrowserAsrAdapter,
  BrowserTtsAdapter,
  DEFAULT_SETTINGS,
  createLlmAdapter,
} from "../app/adapters";
import {
  createLiveChannel,
  INITIAL_LIVE_STATE,
  LIVE_STATE_KEY,
  persistLiveState,
} from "../app/liveChannel";
import { BroadcastView } from "../components/BroadcastView";
import { DigitalAvatar } from "../components/DigitalAvatar";
import { RuntimeSettings } from "../components/RuntimeSettings";
import "../styles.css";

const SETTINGS_KEY = "lulu-avatar-runtime-settings-v1";

const initialMessages = [
  {
    id: "welcome",
    role: "assistant",
    text: "Привет! Я Лулу. Давай поговорим по-русски. Чем я могу помочь сегодня?",
    time: "10:42",
  },
  {
    id: "sample-user",
    role: "user",
    text: "Расскажи коротко, как ты можешь мне помочь.",
    time: "10:43",
  },
  {
    id: "sample-assistant",
    role: "assistant",
    text: "Я могу отвечать в реальном времени, объяснять сложные темы простыми словами и поддерживать спокойный темп разговора.",
    time: "10:43",
  },
];

const suggestions = [
  "Представься зрителям",
  "Помоги спланировать день",
  "Потренируем русский язык",
];

const pipeline = [
  { name: "ASR", value: "Browser / Whisper", status: "ready" },
  { name: "LLM", value: "Demo adapter", status: "ready" },
  { name: "TTS", value: "ru-RU browser voice", status: "ready" },
  { name: "AVATAR", value: "3D viseme layer", status: "active" },
  { name: "OUTPUT", value: "LIVE Studio capture", status: "ready" },
];

function readSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY)) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function now() {
  return new Intl.DateTimeFormat("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());
}

export function AvatarApp() {
  const [settings, setSettings] = useState(readSettings);
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [liveMode, setLiveMode] = useState("offline");
  const [showSettings, setShowSettings] = useState(false);
  const [notice, setNotice] = useState("");
  const [outputWindow, setOutputWindow] = useState(null);
  const [voiceList, setVoiceList] = useState([]);
  const asrRef = useRef(null);
  const ttsRef = useRef(null);
  const llmRef = useRef(null);
  const channelRef = useRef(null);
  const abortRef = useRef(null);

  const isBroadcast = new URLSearchParams(window.location.search).get("mode") === "broadcast";

  useEffect(() => {
    if (isBroadcast) return undefined;
    asrRef.current = new BrowserAsrAdapter("ru-RU");
    ttsRef.current = new BrowserTtsAdapter(settings);
    llmRef.current = createLlmAdapter(settings);
    channelRef.current = createLiveChannel();
    return () => {
      asrRef.current?.stop();
      ttsRef.current?.stop();
      abortRef.current?.abort();
      channelRef.current?.close();
    };
  }, [isBroadcast]);

  useEffect(() => {
    if (isBroadcast) return undefined;
    ttsRef.current = new BrowserTtsAdapter(settings);
    llmRef.current = createLlmAdapter(settings);
  }, [isBroadcast, settings]);

  useEffect(() => {
    if (isBroadcast || !("speechSynthesis" in window)) return undefined;
    const updateVoices = () => {
      setVoiceList(ttsRef.current?.getRussianVoices() || []);
    };
    updateVoices();
    window.speechSynthesis.addEventListener("voiceschanged", updateVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", updateVoices);
  }, [isBroadcast]);

  useEffect(() => {
    if (isBroadcast) return undefined;
    const liveState = {
      phase: isSpeaking ? "speaking" : isListening ? "listening" : isThinking ? "thinking" : "idle",
      subtitle:
        messages.filter((message) => message.role === "assistant").at(-1)?.text ||
        INITIAL_LIVE_STATE.subtitle,
      liveMode,
      viewerCount: 0,
    };
    persistLiveState(liveState);
    channelRef.current?.postMessage({ type: "LIVE_STATE", payload: liveState });
  }, [isBroadcast, isListening, isSpeaking, isThinking, liveMode, messages]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  if (isBroadcast) return <BroadcastView />;

  function updateSetting(key, value) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    setShowSettings(false);
    setNotice("Настройки runtime сохранены.");
  }

  function speak(text) {
    if (!ttsRef.current?.supported) {
      setNotice("Браузер не поддерживает русскую озвучку. Субтитры всё равно будут показаны.");
      setIsSpeaking(false);
      return;
    }
    ttsRef.current.speak(text, {
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => {
        setIsSpeaking(false);
        setNotice("Не удалось запустить озвучку. Проверьте системный голос ru-RU.");
      },
    });
  }

  function stopSpeech() {
    abortRef.current?.abort();
    ttsRef.current?.stop();
    asrRef.current?.stop();
    setIsListening(false);
    setIsSpeaking(false);
    setIsThinking(false);
    setNotice("Голосовой ответ остановлен.");
  }

  async function submitMessage(rawText) {
    const text = rawText.trim();
    if (!text || isThinking) return;

    stopSpeech();
    setNotice("");
    setInput("");
    const userMessage = { id: `u-${Date.now()}`, role: "user", text, time: now() };
    const history = [
      ...messages.map(({ role, text: content }) => ({ role, content })),
      { role: "user", content: text },
    ];
    setMessages((current) => [...current, userMessage]);
    setIsThinking(true);
    abortRef.current = new AbortController();

    try {
      const reply = await llmRef.current.complete(history, abortRef.current.signal);
      setMessages((current) => [
        ...current,
        { id: `a-${Date.now()}`, role: "assistant", text: reply, time: now() },
      ]);
      setIsThinking(false);
      speak(reply);
    } catch (error) {
      if (error.name !== "AbortError") {
        setIsThinking(false);
        setNotice(`LLM не ответил: ${error.message}`);
      }
    }
  }

  function sendMessage(event) {
    event?.preventDefault();
    submitMessage(input);
  }

  function startListening() {
    if (!asrRef.current?.supported) {
      setNotice("В этом браузере нет голосового ввода. Используйте Chrome или Edge либо введите текст вручную.");
      return;
    }
    asrRef.current.start({
      onStart: () => setIsListening(true),
      onResult: ({ text, isFinal }) => {
        setInput(text);
        if (isFinal) submitMessage(text);
      },
      onEnd: () => setIsListening(false),
      onError: () => {
        setIsListening(false);
        setNotice("Не удалось получить голос. Проверьте разрешение микрофона.");
      },
    });
  }

  function stopListening() {
    asrRef.current?.stop();
    setIsListening(false);
  }

  function openBroadcastWindow() {
    const popup = window.open(
      `${window.location.origin}${window.location.pathname}?mode=broadcast`,
      "lulu-tiktok-broadcast",
      "popup=yes,width=540,height=960",
    );
    if (!popup) {
      setNotice("Браузер заблокировал окно вывода. Разрешите pop-up для этого сайта.");
      return;
    }
    popup.focus();
    setOutputWindow(popup);
    setNotice("9:16 输出窗口已打开，请在 TikTok LIVE Studio/OBS 中捕获它。");
  }

  async function copyOutputUrl() {
    await navigator.clipboard?.writeText(
      `${window.location.origin}${window.location.pathname}?mode=broadcast`,
    );
    setNotice("直播输出地址已复制。");
  }

  function toggleRehearsal() {
    setLiveMode((current) => {
      const next = current === "rehearsal" ? "offline" : "rehearsal";
      setNotice(next === "rehearsal" ? "彩排状态已开启，尚未连接 TikTok。" : "彩排状态已停止。");
      return next;
    });
  }

  const statusLabel =
    liveMode === "rehearsal" ? "彩排中" : liveMode === "live" ? "输出中" : "离线";
  const latestAssistant = messages.filter((message) => message.role === "assistant").at(-1);

  return (
    <div className="avatar-app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Lulu Avatar Lab">
          <span className="brand-mark"><Sparkles size={17} /></span>
          <span>
            <strong>LULU / AVATAR LAB</strong>
            <small>RUSSIAN AI LIVE WORKSPACE</small>
          </span>
        </a>
        <div className="topbar-actions">
          <span className={`live-status-pill ${liveMode}`}>
            <span /> {statusLabel}
          </span>
          <button className="icon-button" onClick={() => setShowSettings(true)} aria-label="运行设置" title="运行设置">
            <Settings2 size={18} />
          </button>
          <span className="avatar-mini">LU</span>
        </div>
      </header>

      <main id="top" className="workspace">
        <section className="workspace-header">
          <div>
            <p className="eyebrow"><Radio size={14} /> TIKTOK LIVE / VERTICAL OUTPUT</p>
            <h1>让对话<br /><span>看起来像真的。</span></h1>
            <p className="intro-text">
              3D 卡通数字人工作台：用俄语实时对话，在浏览器中预览，再交给 TikTok LIVE Studio 或 OBS 捕获直播。
            </p>
          </div>
          <div className="header-metrics">
            <div><span>OUTPUT</span><strong>9:16 / 1080p</strong></div>
            <div><span>LANGUAGE</span><strong>Russian</strong></div>
            <div><span>GPU TARGET</span><strong>RTX 4060 / 8 GB</strong></div>
          </div>
        </section>

        {notice && (
          <div className="notice" role="status">
            <Check size={15} /> <span>{notice}</span>
            <button onClick={() => setNotice("")} aria-label="关闭通知" title="关闭通知"><X size={15} /></button>
          </div>
        )}

        <section className="lab-grid">
          <div className="stage-column">
            <div className="avatar-stage">
              <div className="stage-meta">
                <span className="stage-chip"><span className="status-pip" /> 3D AVATAR</span>
                <span className="stage-chip muted">WEBGL / PREVIEW</span>
              </div>
              <DigitalAvatar speaking={isSpeaking} listening={isListening} />
              <div className="avatar-caption">
                <div>
                  <strong>Лулу</strong>
                  <span>Russian AI host · 3D cartoon</span>
                </div>
                <span className={`speaking-state ${isSpeaking ? "on" : ""}`}>
                  <Activity size={14} /> {isSpeaking ? "говорит" : isListening ? "слушает" : "готова"}
                </span>
              </div>
            </div>
            <div className="stage-footer">
              <div className="signal-row"><span className="signal-bar one" /><span className="signal-bar two" /><span className="signal-bar three" /><span className="signal-bar four" /><span className="signal-bar five" /></div>
              <span>{isSpeaking ? "Аватар озвучивает ответ" : isListening ? "Слушаю русскую речь" : "Сцена готова к захвату"}</span>
              <span className="stage-footer-divider" />
              <span className="stage-footer-muted"><Wifi size={13} /> Browser render</span>
            </div>
          </div>

          <section className="conversation-panel">
            <div className="panel-topline">
              <div><p className="section-kicker">RUSSIAN CONVERSATION</p><h2>Диалог с ведущей</h2></div>
              <button className="more-button" onClick={stopSpeech} aria-label="Остановить ответ" title="Остановить ответ"><Square size={15} /></button>
            </div>
            <div className="language-row">
              <span><Globe2 size={14} /> Русский / ru-RU</span>
              <span className="latency-label"><Activity size={14} /> Demo adapter</span>
            </div>
            <div className="message-list">
              {messages.map((message) => (
                <article className={`message ${message.role}`} key={message.id}>
                  <div className="message-avatar">{message.role === "assistant" ? <Bot size={16} /> : "YOU"}</div>
                  <div className="message-body">
                    <div className="message-meta"><strong>{message.role === "assistant" ? "Лулу" : "Вы"}</strong><span>{message.time}</span></div>
                    <p>{message.text}</p>
                  </div>
                </article>
              ))}
              {isThinking && (
                <article className="message assistant">
                  <div className="message-avatar"><Bot size={16} /></div>
                  <div className="message-body">
                    <div className="message-meta"><strong>Лулу</strong><span>сейчас</span></div>
                    <p className="typing"><i /><i /><i /></p>
                  </div>
                </article>
              )}
            </div>
            <div className="suggestion-row">
              {suggestions.map((suggestion) => (
                <button key={suggestion} onClick={() => setInput(suggestion)}>{suggestion}</button>
              ))}
            </div>
            <form className="composer" onSubmit={sendMessage}>
              <button
                type="button"
                className={`mic-button ${isListening ? "listening" : ""}`}
                onClick={isListening ? stopListening : startListening}
                aria-label={isListening ? "停止监听" : "俄语语音输入"}
                title={isListening ? "停止监听" : "俄语语音输入"}
              >
                {isListening ? <MicOff size={19} /> : <Mic size={19} />}
              </button>
              <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="输入俄语问题，或点击麦克风说话…" aria-label="俄语消息" />
              <button className="send-button" type="submit" aria-label="发送消息" title="发送消息"><Send size={18} /></button>
            </form>
            <div className="composer-hint"><Headphones size={13} /> 浏览器俄语 TTS <span /> Enter 发送 <span /> 单路会话</div>
          </section>
        </section>

        <section className="live-control">
          <div className="live-control-main">
            <div className="panel-topline">
              <div><p className="section-kicker">TIKTOK OUTPUT</p><h2>直播输出准备</h2></div>
              <span className={`output-badge ${liveMode}`}><span /> {statusLabel}</span>
            </div>
            <p className="live-copy">
              当前使用独立 9:16 浏览器窗口作为画面源。打开后，在 TikTok LIVE Studio/OBS 中选择“窗口捕获”，即可把 3D Avatar 和俄语字幕带入直播。
            </p>
            <div className="live-actions">
              <button className="primary-action" onClick={openBroadcastWindow}><MonitorUp size={17} /> 打开 9:16 输出</button>
              <button className={`secondary-action ${liveMode === "rehearsal" ? "active" : ""}`} onClick={toggleRehearsal}>
                {liveMode === "rehearsal" ? <Square size={15} /> : <Play size={15} />}
                {liveMode === "rehearsal" ? "停止彩排" : "开始彩排"}
              </button>
              <button className="icon-action" onClick={copyOutputUrl} aria-label="复制输出地址" title="复制输出地址"><Copy size={17} /></button>
              <button className="icon-action" onClick={() => outputWindow?.focus()} aria-label="聚焦输出窗口" title="聚焦输出窗口"><ExternalLink size={17} /></button>
            </div>
          </div>
          <div className="live-checklist">
            <div className="checklist-heading"><KeyRound size={15} /> TikTok / OBS checklist</div>
            <div className="check-row"><span>01</span><p>打开 9:16 输出窗口</p><Check size={14} /></div>
            <div className="check-row"><span>02</span><p>LIVE Studio 选择窗口捕获</p><CircleHelp size={14} /></div>
            <div className="check-row"><span>03</span><p>确认账号有 LIVE 权限后开播</p><CircleHelp size={14} /></div>
          </div>
        </section>

        <section className="pipeline-grid">
          <div className="control-panel">
            <div className="panel-topline"><div><p className="section-kicker">PIPELINE</p><h2>可替换模块</h2></div><Zap size={18} className="heading-icon" /></div>
            <div className="adapter-list">
              {pipeline.map((item) => (
                <div className="adapter-row" key={item.name}>
                  <span className="adapter-name">{item.name}</span>
                  <span>{item.value}</span>
                  <span className={`adapter-status ${item.status}`}><span /> {item.status}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="control-panel">
            <div className="panel-topline"><div><p className="section-kicker">OPERATOR NOTES</p><h2>当前边界</h2></div><TerminalSquare size={18} className="heading-icon" /></div>
            <div className="operator-notes">
              <p><span />浏览器 Demo 已支持俄语语音输入和系统语音播报。</p>
              <p><span />LLM 可切换为 OpenAI-compatible API，不把密钥发送到 TikTok。</p>
              <p><span />MuseTalk 作为未来 2D renderer，当前 3D Avatar 不依赖它。</p>
            </div>
          </div>
          <div className="control-panel gpu-panel">
            <div className="panel-topline"><div><p className="section-kicker">LOCAL GPU</p><h2>本机资源</h2></div><Activity size={18} className="heading-icon" /></div>
            <div className="gpu-readout"><strong>RTX 4060 Laptop</strong><span>8 GB VRAM · single session</span></div>
            <div className="resource-track"><span style={{ width: "34%" }} /></div>
            <div className="resource-labels"><span>预计 3D 场景占用</span><strong>34%</strong></div>
            <p className="gpu-note">CPU: Core i7-13650HX · 推理 Worker 接入后再显示真实显存。</p>
          </div>
        </section>

        <footer className="footer-note">
          <span><span className="footer-dot" /> MVP / single session</span>
          <span>OpenAvatarChat-style modular runtime · v0.3</span>
        </footer>
      </main>

      {showSettings && (
        <RuntimeSettings
          onChange={updateSetting}
          onClose={() => setShowSettings(false)}
          onSave={saveSettings}
          settings={settings}
          voices={voiceList}
        />
      )}
    </div>
  );
}
