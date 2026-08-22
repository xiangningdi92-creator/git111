export const STORAGE_KEY = "lulu-study-companion-v2";

export const defaultTasks = [
  { id: "task-1", title: "复习线性代数第 3 章", estimate: 45, done: false },
  { id: "task-2", title: "整理今天的课堂笔记", estimate: 25, done: false },
  { id: "task-3", title: "完成两道练习题", estimate: 30, done: false },
];

export const prompts = [
  "手机也想休息一下，我们先把这一小段看完？",
  "噜噜看到你啦。先做一个 10 分钟的小目标，好吗？",
  "走神很正常，我们把注意力轻轻牵回来。",
  "这条视频可以稍后再看，现在的你正在为未来存一点底气。",
];

export const noiseOptions = [
  { id: "rain", label: "窗边雨声", note: "soft rain", icon: "rain" },
  { id: "fire", label: "小壁炉", note: "warm fire", icon: "fire" },
  { id: "cafe", label: "安静咖啡馆", note: "low hum", icon: "cafe" },
];

export const monitorLabels = {
  idle: "未开启",
  ready: "等待识别",
  focused: "专注中",
  uncertain: "观察中",
  distracted: "可能走神",
  paused: "已暂停",
};

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function loadAppState() {
  const today = getLocalDateKey();
  try {
    const current = localStorage.getItem(STORAGE_KEY);
    const legacy = current ? null : localStorage.getItem("lulu-study-companion-v1");
    const saved = JSON.parse(current || legacy);
    const sameDay = saved?.focusDate === today;
    return {
      tasks: Array.isArray(saved?.tasks) && saved.tasks.length ? saved.tasks : defaultTasks,
      focusMinutes: Number(saved?.focusMinutes) || 25,
      breakMinutes: Number(saved?.breakMinutes) || 5,
      sessions: sameDay ? Number(saved?.sessions) || 0 : 0,
      focusSecondsToday: sameDay ? Number(saved?.focusSecondsToday) || 0 : 0,
      focusDate: today,
      noiseVolume: Number.isFinite(saved?.noiseVolume) ? saved.noiseVolume : 42,
      remindersEnabled: saved?.remindersEnabled !== false,
      reminderCooldownMinutes: Number(saved?.reminderCooldownMinutes) || 3,
    };
  } catch {
    return {
      tasks: defaultTasks,
      focusMinutes: 25,
      breakMinutes: 5,
      sessions: 0,
      focusSecondsToday: 0,
      focusDate: today,
      noiseVolume: 42,
      remindersEnabled: true,
      reminderCooldownMinutes: 3,
    };
  }
}

export function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, totalSeconds);
  const minutes = String(Math.floor(safeSeconds / 60)).padStart(2, "0");
  const seconds = String(safeSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function formatDuration(totalSeconds) {
  const safeSeconds = Math.max(0, totalSeconds);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  if (hours) return `${hours}小时${minutes ? ` ${minutes}分钟` : ""}`;
  return `${minutes}分钟`;
}
