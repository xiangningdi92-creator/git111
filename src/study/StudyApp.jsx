import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  Camera,
  Check,
  CircleHelp,
  Headphones,
  MonitorUp,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  Sparkles,
  TimerReset,
  Volume2,
  X,
} from "lucide-react";
import {
  FocusTimer,
  LuluAvatar,
  MonitorPanel,
  SettingsModal,
  SoundPanel,
  TaskPanel,
} from "../components";
import {
  loadAppState,
  prompts,
  formatDuration,
} from "../app/state";
import "./study.css";

const BASE_URL = import.meta.env.BASE_URL;

function makeNotice(text, type = "neutral") {
  return { text, type, id: Date.now() };
}

export function StudyApp() {
  const persisted = useMemo(loadAppState, []);
  const [tasks, setTasks] = useState(persisted.tasks);
  const [focusMinutes, setFocusMinutes] = useState(persisted.focusMinutes);
  const [breakMinutes, setBreakMinutes] = useState(persisted.breakMinutes);
  const [sessions, setSessions] = useState(persisted.sessions);
  const [focusSecondsToday, setFocusSecondsToday] = useState(
    persisted.focusSecondsToday,
  );
  const [secondsLeft, setSecondsLeft] = useState(persisted.focusMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState("focus");
  const [newTask, setNewTask] = useState("");
  const [cameraStream, setCameraStream] = useState(null);
  const [screenStream, setScreenStream] = useState(null);
  const [cameraError, setCameraError] = useState("");
  const [screenError, setScreenError] = useState("");
  const [monitorPaused, setMonitorPaused] = useState(false);
  const [selectedNoise, setSelectedNoise] = useState(null);
  const [noiseVolume, setNoiseVolume] = useState(persisted.noiseVolume);
  const [notice, setNotice] = useState(null);
  const [noticeIndex, setNoticeIndex] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [remindersEnabled, setRemindersEnabled] = useState(
    persisted.remindersEnabled,
  );
  const [reminderCooldownMinutes, setReminderCooldownMinutes] = useState(
    persisted.reminderCooldownMinutes,
  );
  const [installPrompt, setInstallPrompt] = useState(null);
  const cameraVideoRef = useRef(null);
  const screenVideoRef = useRef(null);
  const audioRef = useRef(null);
  const cameraStreamRef = useRef(null);
  const screenStreamRef = useRef(null);

  const completedCount = tasks.filter((task) => task.done).length;
  const progress = tasks.length
    ? Math.round((completedCount / tasks.length) * 100)
    : 0;
  const activeTask =
    tasks.find((task) => !task.done)?.title || "今天的任务都完成啦";
  const monitorState = monitorPaused
    ? "paused"
    : cameraStream || screenStream
      ? "ready"
      : "idle";
  const mood = notice?.type === "warning"
    ? "notice"
    : isRunning && mode === "focus"
      ? "focused"
      : mode === "rest"
        ? "rest"
        : "idle";
  const mascotMessage = notice?.text ||
    (isRunning
      ? mode === "focus"
        ? "不用着急，我陪你把这一小段走完。"
        : "休息也算计划的一部分，慢慢呼吸。"
      : "我在这里，陪你一会儿。");
  const todayLabel = new Intl.DateTimeFormat("zh-CN", {
    weekday: "short",
    month: "long",
    day: "numeric",
  }).format(new Date());

  useEffect(() => {
    localStorage.setItem(
      "lulu-study-companion-v2",
      JSON.stringify({
        tasks,
        focusMinutes,
        breakMinutes,
        sessions,
        focusSecondsToday,
        focusDate: new Date().toISOString().slice(0, 10),
        noiseVolume,
        remindersEnabled,
        reminderCooldownMinutes,
      }),
    );
  }, [
    breakMinutes,
    focusMinutes,
    focusSecondsToday,
    noiseVolume,
    reminderCooldownMinutes,
    remindersEnabled,
    sessions,
    tasks,
  ]);

  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((current) => {
        if (current <= 1) {
          setIsRunning(false);
          if (mode === "focus") {
            setSessions((value) => value + 1);
            setNotice(makeNotice("这一小段完成啦，起来喝口水吧。", "success"));
          } else {
            setNotice(makeNotice("休息结束啦，准备好再开始下一小段。", "success"));
          }
          return 0;
        }
        return current - 1;
      });
      if (mode === "focus") {
        setFocusSecondsToday((value) => value + 1);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning, mode]);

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
    function captureInstallPrompt(event) {
      event.preventDefault();
      setInstallPrompt(event);
    }
    window.addEventListener("beforeinstallprompt", captureInstallPrompt);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register(`${BASE_URL}sw.js`).catch(() => {});
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", captureInstallPrompt);
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
      screenStreamRef.current?.getTracks().forEach((track) => track.stop());
      stopNoise();
    };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function resetTimer(nextMode = mode) {
    const nextMinutes = nextMode === "focus" ? focusMinutes : breakMinutes;
    setMode(nextMode);
    setSecondsLeft(nextMinutes * 60);
    setIsRunning(false);
  }

  function toggleTimer() {
    if (secondsLeft === 0) resetTimer(mode);
    setIsRunning((value) => !value);
  }

  function completeCurrentTask() {
    const target = tasks.find((task) => !task.done);
    if (!target) return;
    setTasks((current) =>
      current.map((task) =>
        task.id === target.id ? { ...task, done: true } : task,
      ),
    );
    setNotice(makeNotice("收到，一项任务被你温柔地完成了。", "success"));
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
      current.map((task) =>
        task.id === id ? { ...task, done: !task.done } : task,
      ),
    );
  }

  function deleteTask(id) {
    setTasks((current) => current.filter((task) => task.id !== id));
  }

  async function toggleCamera() {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
      setCameraStream(null);
      setNotice(makeNotice("噜噜先把镜头收起来，等你需要时再打开。"));
      return;
    }
    setCameraError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      cameraStreamRef.current = stream;
      setCameraStream(stream);
      setNotice(makeNotice("镜头已打开，只在你的设备上陪伴你。", "success"));
    } catch {
      setCameraError("没有拿到摄像头权限，可以稍后在浏览器设置里开启。");
    }
  }

  async function toggleScreen() {
    if (screenStream) {
      screenStream.getTracks().forEach((track) => track.stop());
      screenStreamRef.current = null;
      setScreenStream(null);
      setNotice(makeNotice("屏幕陪伴已暂停，先专心完成这一页。"));
      return;
    }
    setScreenError("");
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setScreenError("当前浏览器不支持屏幕共享，请使用 Chrome 或 Edge。");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      screenStreamRef.current = stream;
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        screenStreamRef.current = null;
        setScreenStream(null);
      });
      setScreenStream(stream);
      setNotice(makeNotice("噜噜会在本地观察画面节奏，不上传你的屏幕。", "success"));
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

  function selectNoise(type) {
    if (selectedNoise === type) {
      stopNoise();
      setSelectedNoise(null);
      return;
    }
    stopNoise();
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      setNotice(makeNotice("当前浏览器暂时不支持本地白噪音。", "warning"));
      return;
    }
    const context = new AudioContext();
    const bufferSize = context.sampleRate * 2;
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let index = 0; index < bufferSize; index += 1) {
      const white = Math.random() * 2 - 1;
      if (type === "rain") data[index] = white * 0.42;
      else if (type === "fire") {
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

  function updateVolume(value) {
    setNoiseVolume(value);
    if (audioRef.current) audioRef.current.gain.gain.value = value / 1000;
  }

  function showDemoNotice() {
    if (!remindersEnabled) return;
    setNotice(makeNotice(prompts[noticeIndex % prompts.length], "warning"));
    setNoticeIndex((value) => value + 1);
  }

  function installApp() {
    if (!installPrompt) return;
    installPrompt.prompt();
    installPrompt.userChoice.finally(() => setInstallPrompt(null));
  }

  return (
    <div className="study-app-shell">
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
          <a className="avatar-link" href={`${BASE_URL}avatar`}>数字人工作台</a>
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
              <div><strong>{formatDuration(focusSecondsToday)}</strong><span>今日专注</span></div>
            </div>
          </div>
          <LuluAvatar mood={mood} message={mascotMessage} />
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
            <FocusTimer
              activeTask={activeTask}
              breakMinutes={breakMinutes}
              focusMinutes={focusMinutes}
              hasOpenTask={tasks.some((task) => !task.done)}
              isRunning={isRunning}
              mode={mode}
              onCompleteTask={completeCurrentTask}
              onModeChange={resetTimer}
              onReset={() => resetTimer(mode)}
              onToggle={toggleTimer}
              secondsLeft={secondsLeft}
            />
            <MonitorPanel
              cameraError={cameraError}
              cameraStream={cameraStream}
              cameraVideoRef={cameraVideoRef}
              monitorPaused={monitorPaused}
              monitorState={monitorState}
              onDemoNotice={showDemoNotice}
              onToggleCamera={toggleCamera}
              onTogglePause={() => setMonitorPaused((value) => !value)}
              onToggleScreen={toggleScreen}
              remindersEnabled={remindersEnabled}
              screenError={screenError}
              screenStream={screenStream}
              screenVideoRef={screenVideoRef}
            />
          </div>

          <aside className="side-column">
            <TaskPanel
              completedCount={completedCount}
              newTask={newTask}
              onAddTask={addTask}
              onDeleteTask={deleteTask}
              onNewTaskChange={setNewTask}
              onToggleTask={toggleTask}
              progress={progress}
              tasks={tasks}
            />
            <SoundPanel
              noiseVolume={noiseVolume}
              onSelectNoise={selectNoise}
              onVolumeChange={updateVolume}
              selectedNoise={selectedNoise}
            />
            <section className="tiny-quote">
              <Moon size={18} />
              <p>“不需要一下子变得厉害，先让今天的自己被好好照顾。”</p>
              <span>噜噜的晚安便签 · 01</span>
            </section>
          </aside>
        </section>

        <footer className="footer-note">
          <span><TimerReset size={15} /> 专注数据只保存在这台设备上</span>
          <span><Camera size={14} /> 摄像头与屏幕原始数据不会保存</span>
        </footer>
      </main>

      {showSettings && (
        <SettingsModal
          breakMinutes={breakMinutes}
          canInstall={Boolean(installPrompt)}
          focusMinutes={focusMinutes}
          onBreakMinutesChange={(value) => {
            setBreakMinutes(value);
            if (mode === "rest" && !isRunning) setSecondsLeft(value * 60);
          }}
          onClose={() => setShowSettings(false)}
          onFocusMinutesChange={(value) => {
            setFocusMinutes(value);
            if (mode === "focus" && !isRunning) setSecondsLeft(value * 60);
          }}
          onInstall={installApp}
          onReminderCooldownChange={setReminderCooldownMinutes}
          onRemindersToggle={() => setRemindersEnabled((value) => !value)}
          reminderCooldownMinutes={reminderCooldownMinutes}
          remindersEnabled={remindersEnabled}
        />
      )}
    </div>
  );
}
