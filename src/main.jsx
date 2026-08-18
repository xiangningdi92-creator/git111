import { StrictMode, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Bell,
  Camera,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  Coffee,
  Flame,
  Headphones,
  MonitorUp,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  Sparkles,
  TimerReset,
  Volume2,
  X,
} from "lucide-react";
import "./styles.css";

const STORAGE_KEY = "lulu-study-companion-v1";
const luluAsset = `${import.meta.env.BASE_URL}lulu.svg`;

const defaultTasks = [
  { id: "task-1", title: "复习线性代数第 3 章", estimate: 45, done: false },
  { id: "task-2", title: "整理今天的课堂笔记", estimate: 25, done: false },
  { id: "task-3", title: "完成两道练习题", estimate: 30, done: false },
];

const prompts = [
  "手机也想休息一下，我们先把这一小段看完？",
  "噜噜看到你啦。先做一个 10 分钟的小目标，好吗？",
  "走神很正常，我们把注意力轻轻牵回来。",
  "这条视频可以稍后再看，现在的你正在为未来存一点底气。",
];

const noiseOptions = [
  { id: "rain", label: "窗边雨声", note: "soft rain", icon: "rain" },
  { id: "fire", label: "小壁炉", note: "warm fire", icon: "fire" },
  { id: "cafe", label: "安静咖啡馆", note: "low hum", icon: "cafe" },
];

function loadAppState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return {
      tasks: Array.isArray(saved?.tasks) && saved.tasks.length ? saved.tasks : defaultTasks,
      focusMinutes: Number(saved?.focusMinutes) || 25,
      sessions: Number(saved?.sessions) || 3,
    };
  } catch {
    return { tasks: defaultTasks, focusMinutes: 25, sessions: 3 };
  }
}

function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = String(Math.floor(safeSeconds / 60)).padStart(2, "0");
  const seconds = String(safeSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function App() {
  const persisted = useMemo(loadAppState, []);
  const [tasks, setTasks] = useState(persisted.tasks);
  const [focusMinutes, setFocusMinutes] = useState(persisted.focusMinutes);
  const [sessions, setSessions] = useState(persisted.sessions);
  const [secondsLeft, setSecondsLeft] = useState(persisted.focusMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState("focus");
  const [newTask, setNewTask] = useState("");
  const [cameraStream, setCameraStream] = useState(null);
  const [screenStream, setScreenStream] = useState(null);
  const [cameraError, setCameraError] = useState("");
  const [screenError, setScreenError] = useState("");
  const [selectedNoise, setSelectedNoise] = useState(null);
  const [noiseVolume, setNoiseVolume] = useState(42);
  const [notice, setNotice] = useState(null);
  const [noticeIndex, setNoticeIndex] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const cameraVideoRef = useRef(null);
  const screenVideoRef = useRef(null);
  const audioRef = useRef(null);

  const completedCount = tasks.filter((task) => task.done).length;
  const progress = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;
  const activeTask = tasks.find((task) => !task.done)?.title || "今天的任务都完成啦";
  const isFocus = mode === "focus";
  const todayLabel = new Intl.DateTimeFormat("zh-CN", {
    weekday: "short",
    month: "long",
    day: "numeric",
  }).format(new Date());

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ tasks, focusMinutes, sessions }),
    );
  }, [tasks, focusMinutes, sessions]);

  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((current) => {
        if (current <= 1) {
          setIsRunning(false);
          setSessions((value) => value + 1);
          setNotice({ text: "这一小段完成啦，起来喝口水吧。", type: "success" });
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  useEffect(() => {
    if (cameraVideoRef.current && cameraStream) {
      cameraVideoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  useEffect(() => {
    if (screenVideoRef.current && screenStream) {
      screenVideoRef.current.srcObject = screenStream;
    }
  }, [screenStream]);

  useEffect(() => {
    return () => {
      cameraStream?.getTracks().forEach((track) => track.stop());
      screenStream?.getTracks().forEach((track) => track.stop());
      stopNoise();
    };
  }, [cameraStream, screenStream]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function resetTimer(nextMode = mode) {
    const nextMinutes = nextMode === "focus" ? focusMinutes : 5;
    setMode(nextMode);
    setSecondsLeft(nextMinutes * 60);
    setIsRunning(false);
  }

  function completeCurrentTask() {
    const target = tasks.find((task) => !task.done);
    if (!target) return;
    setTasks((current) =>
      current.map((task) => (task.id === target.id ? { ...task, done: true } : task)),
    );
    setNotice({ text: "收到，一项任务被你温柔地完成了。", type: "success" });
  }

  function addTask(event) {
    event.preventDefault();
    const title = newTask.trim();
    if (!title) return;
    setTasks((current) => [
      ...current,
      { id: `task-${Date.now()}`, title, estimate: 25, done: false },
    ]);
    setNewTask("");
  }

  function toggleTask(id) {
    setTasks((current) =>
      current.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    );
  }

  async function toggleCamera() {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
      setNotice({ text: "噜噜先把镜头收起来，等你需要时再打开。", type: "neutral" });
      return;
    }
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      setCameraStream(stream);
      setNotice({ text: "镜头已打开，只在你的设备上陪伴你。", type: "success" });
    } catch {
      setCameraError("没有拿到摄像头权限，可以稍后在浏览器设置里开启。");
    }
  }

  async function toggleScreen() {
    if (screenStream) {
      screenStream.getTracks().forEach((track) => track.stop());
      setScreenStream(null);
      setNotice({ text: "屏幕陪伴已暂停，先专心完成这一页。", type: "neutral" });
      return;
    }
    setScreenError("");
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      stream.getVideoTracks()[0].addEventListener("ended", () => setScreenStream(null));
      setScreenStream(stream);
      setNotice({ text: "噜噜会在本地观察画面节奏，不上传你的屏幕。", type: "success" });
    } catch {
      setScreenError("你取消了屏幕选择，噜噜会继续安静陪伴。");
    }
  }

  function stopNoise() {
    if (!audioRef.current) return;
    audioRef.current.nodes.forEach((node) => node.disconnect());
    audioRef.current.context.close();
    audioRef.current = null;
  }

  function startNoise(type) {
    stopNoise();
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      setNotice({ text: "当前浏览器暂时不支持本地白噪音。", type: "warning" });
      return;
    }
    const context = new AudioContext();
    const bufferSize = context.sampleRate * 2;
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let index = 0; index < bufferSize; index += 1) {
      const white = Math.random() * 2 - 1;
      if (type === "rain") {
        data[index] = white * 0.42;
      } else if (type === "fire") {
        last = last * 0.96 + white * 0.08;
        data[index] = last + white * 0.1;
      } else {
        last = last * 0.985 + white * 0.05;
        data[index] = last * 1.8;
      }
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    filter.type = type === "cafe" ? "lowpass" : "bandpass";
    filter.frequency.value = type === "rain" ? 1800 : type === "fire" ? 650 : 900;
    filter.Q.value = type === "fire" ? 0.4 : 0.7;
    gain.gain.value = noiseVolume / 1000;
    source.connect(filter).connect(gain).connect(context.destination);
    source.start();
    audioRef.current = { context, nodes: [source, filter, gain], gain };
    setSelectedNoise(type);
  }

  function updateVolume(event) {
    const value = Number(event.target.value);
    setNoiseVolume(value);
    if (audioRef.current) audioRef.current.gain.gain.value = value / 1000;
  }

  function showDemoNotice() {
    setNotice({ text: prompts[noticeIndex % prompts.length], type: "warning" });
    setNoticeIndex((value) => value + 1);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="噜噜学习陪伴首页">
          <span className="brand-mark">lu</span>
          <span>
            <strong>噜噜学习陪伴</strong>
            <small>把专注变成一件柔软的小事</small>
          </span>
        </a>
        <div className="topbar-actions">
          <span className="today-label">{todayLabel}</span>
          <button
            className="icon-button"
            aria-label="打开设置"
            title="打开设置"
            onClick={() => setShowSettings(true)}
          >
            <Settings2 size={19} strokeWidth={1.8} />
          </button>
        </div>
      </header>

      <main id="top" className="page-content">
        <section className="intro-row">
          <div className="intro-copy">
            <p className="eyebrow"><Sparkles size={14} /> 今日陪伴</p>
            <h1>慢慢来，今天也会<br /><em>向前一点点。</em></h1>
            <p className="intro-text">
              噜噜会替你守住这一小段时间。你只需要坐好，呼吸，然后开始眼前的事情。
            </p>
            <div className="soft-stat-row">
              <div><strong>{completedCount}</strong><span>项已完成</span></div>
              <i />
              <div><strong>{sessions}</strong><span>次专注记录</span></div>
              <i />
              <div><strong>{progress}%</strong><span>今日进度</span></div>
            </div>
          </div>
          <div className="mascot-stage" aria-label="噜噜正在陪伴你">
            <div className="sun-disc" />
            <img src={luluAsset} alt="噜噜，小小的学习陪伴者" />
            <div className="speech-bubble">我在这里，陪你一会儿。</div>
          </div>
        </section>

        {notice && (
          <div className={`gentle-notice ${notice.type}`} role="status">
            <span className="notice-dot" />
            <span>{notice.text}</span>
            <button aria-label="关闭提醒" title="关闭提醒" onClick={() => setNotice(null)}>
              <X size={16} />
            </button>
          </div>
        )}

        <section className="workspace-grid">
          <div className="main-column">
            <section className="focus-panel panel">
              <div className="panel-heading">
                <div>
                  <p className="section-kicker">FOCUS ROOM</p>
                  <h2>现在，和噜噜一起专注</h2>
                </div>
                <div className="mode-switcher" aria-label="选择计时模式">
                  <button className={isFocus ? "active" : ""} onClick={() => resetTimer("focus")}>
                    专注
                  </button>
                  <button className={!isFocus ? "active" : ""} onClick={() => resetTimer("rest")}>
                    休息
                  </button>
                </div>
              </div>

              <div className="timer-area">
                <div className="timer-ring" style={{ "--timer-progress": `${(secondsLeft / (isFocus ? focusMinutes * 60 : 300)) * 360}deg` }}>
                  <div className="timer-inner">
                    <span>{isFocus ? "专注中" : "休息中"}</span>
                    <strong>{formatTime(secondsLeft)}</strong>
                    <small>{activeTask}</small>
                  </div>
                </div>
                <div className="timer-actions">
                  <button className="primary-button" onClick={() => setIsRunning((value) => !value)}>
                    {isRunning ? <Pause size={18} /> : <Play size={18} />}
                    {isRunning ? "暂停一下" : "开始专注"}
                  </button>
                  <button className="text-button" onClick={() => resetTimer(mode)}>
                    <RotateCcw size={16} /> 重置计时
                  </button>
                </div>
              </div>

              <div className="current-task-line">
                <span className="task-status-dot" />
                <span>当前小目标：{activeTask}</span>
                <button onClick={completeCurrentTask} disabled={!tasks.some((task) => !task.done)}>
                  <Check size={15} /> 完成这项
                </button>
              </div>
            </section>

            <section className="monitor-panel panel">
              <div className="panel-heading compact">
                <div>
                  <p className="section-kicker">GENTLE GUARD</p>
                  <h2>噜噜的温柔守望</h2>
                </div>
                <span className={`live-badge ${cameraStream || screenStream ? "live" : ""}`}>
                  <span /> {cameraStream || screenStream ? "陪伴中" : "未开启"}
                </span>
              </div>
              <div className="monitor-copy">
                <p>
                  你可以打开摄像头和屏幕分享，让噜噜帮你留意“是不是还在学习”。画面只在本地使用，关闭页面就会结束。
                </p>
                <span className="privacy-note"><CircleHelp size={14} /> 目前是体验版识别，提醒可以手动演示</span>
              </div>
              <div className="monitor-actions">
                <button className={`outline-button ${cameraStream ? "enabled" : ""}`} onClick={toggleCamera}>
                  <Camera size={17} /> {cameraStream ? "关闭摄像头" : "打开摄像头"}
                </button>
                <button className={`outline-button ${screenStream ? "enabled" : ""}`} onClick={toggleScreen}>
                  <MonitorUp size={17} /> {screenStream ? "停止看屏幕" : "允许看屏幕"}
                </button>
                <button className="outline-button subtle" onClick={showDemoNotice}>
                  <Bell size={17} /> 轻声提醒演示
                </button>
              </div>
              {(cameraError || screenError) && (
                <div className="permission-message">{cameraError || screenError}</div>
              )}
              <div className="media-preview-row">
                <div className="media-preview">
                  {cameraStream ? (
                    <video ref={cameraVideoRef} autoPlay muted playsInline />
                  ) : (
                    <div className="media-placeholder"><Camera size={22} /><span>摄像头预览</span></div>
                  )}
                </div>
                <div className="media-preview">
                  {screenStream ? (
                    <video ref={screenVideoRef} autoPlay muted playsInline />
                  ) : (
                    <div className="media-placeholder"><MonitorUp size={22} /><span>屏幕状态</span></div>
                  )}
                </div>
              </div>
            </section>
          </div>

          <aside className="side-column">
            <section className="task-panel panel">
              <div className="panel-heading compact">
                <div>
                  <p className="section-kicker">YOUR LITTLE LIST</p>
                  <h2>今天想完成</h2>
                </div>
                <span className="count-label">{completedCount}/{tasks.length}</span>
              </div>
              <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
              <div className="task-list">
                {tasks.map((task) => (
                  <button className={`task-item ${task.done ? "done" : ""}`} key={task.id} onClick={() => toggleTask(task.id)}>
                    <span className="checkbox">{task.done && <Check size={13} />}</span>
                    <span className="task-title">{task.title}</span>
                    <small>{task.estimate}m</small>
                  </button>
                ))}
              </div>
              <form className="add-task" onSubmit={addTask}>
                <input
                  value={newTask}
                  onChange={(event) => setNewTask(event.target.value)}
                  placeholder="再加一个小目标..."
                  aria-label="添加学习任务"
                />
                <button type="submit" aria-label="添加任务" title="添加任务"><Plus size={18} /></button>
              </form>
            </section>

            <section className="sound-panel panel">
              <div className="panel-heading compact">
                <div>
                  <p className="section-kicker">SOUND FOR FOCUS</p>
                  <h2>给房间一点声音</h2>
                </div>
                <Headphones size={19} className="heading-icon" />
              </div>
              <div className="sound-list">
                {noiseOptions.map((option) => (
                  <button
                    className={`sound-item ${selectedNoise === option.id ? "playing" : ""}`}
                    key={option.id}
                    onClick={() => selectedNoise === option.id ? (stopNoise(), setSelectedNoise(null)) : startNoise(option.id)}
                  >
                    <span className={`sound-icon ${option.icon}`}>
                      {option.icon === "fire" ? <Flame size={17} /> : option.icon === "cafe" ? <Coffee size={17} /> : <Volume2 size={17} />}
                    </span>
                    <span><strong>{option.label}</strong><small>{option.note}</small></span>
                    {selectedNoise === option.id ? <Pause size={16} /> : <Play size={16} />}
                  </button>
                ))}
              </div>
              <label className="volume-control">
                <span><Volume2 size={15} /> 音量</span>
                <input type="range" min="0" max="80" value={noiseVolume} onChange={updateVolume} />
                <output>{noiseVolume}</output>
              </label>
            </section>

            <section className="tiny-quote">
              <Moon size={18} />
              <p>“不需要一下子变得厉害，先让今天的自己被好好照顾。”</p>
              <span>噜噜的晚安便签 · 01</span>
            </section>
          </aside>
        </section>

        <footer className="footer-note">
          <span><TimerReset size={15} /> 专注数据只保存在这台设备上</span>
          <span>噜噜 v0.1 · 正在长大</span>
        </footer>
      </main>

      {showSettings && (
        <div className="modal-backdrop" role="presentation" onClick={() => setShowSettings(false)}>
          <section className="settings-modal" role="dialog" aria-modal="true" aria-label="设置" onClick={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <div><p className="section-kicker">YOUR RHYTHM</p><h2>设置你的节奏</h2></div>
              <button className="icon-button" onClick={() => setShowSettings(false)} aria-label="关闭设置" title="关闭设置"><X size={18} /></button>
            </div>
            <label className="setting-row">
              <span><Clock3 size={17} /> 专注时长</span>
              <select value={focusMinutes} onChange={(event) => { const value = Number(event.target.value); setFocusMinutes(value); if (!isRunning) setSecondsLeft(value * 60); }}>
                <option value="15">15 分钟</option>
                <option value="25">25 分钟</option>
                <option value="40">40 分钟</option>
                <option value="50">50 分钟</option>
              </select>
            </label>
            <div className="setting-hint">适合刚开始建立习惯时，从 15 或 25 分钟开始。</div>
          </section>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
