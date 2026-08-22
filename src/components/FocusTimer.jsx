import React from "react";
import { Check, Pause, Play, RotateCcw } from "lucide-react";
import { formatTime } from "../app/state";

export function FocusTimer({
  activeTask,
  breakMinutes,
  focusMinutes,
  hasOpenTask,
  isRunning,
  mode,
  onCompleteTask,
  onModeChange,
  onReset,
  onToggle,
  secondsLeft,
}) {
  const isFocus = mode === "focus";
  const totalSeconds = Math.max(1, (isFocus ? focusMinutes : breakMinutes) * 60);
  const progress = Math.min(360, (secondsLeft / totalSeconds) * 360);

  return (
    <section className="focus-panel panel">
      <div className="panel-heading">
        <div>
          <p className="section-kicker">FOCUS ROOM</p>
          <h2>现在，和噜噜一起专注</h2>
        </div>
        <div className="mode-switcher" aria-label="选择计时模式">
          <button
            className={isFocus ? "active" : ""}
            onClick={() => onModeChange("focus")}
          >
            专注
          </button>
          <button
            className={!isFocus ? "active" : ""}
            onClick={() => onModeChange("rest")}
          >
            休息
          </button>
        </div>
      </div>

      <div className="timer-area">
        <div
          className={`timer-ring ${isRunning ? "running" : ""}`}
          style={{ "--timer-progress": `${progress}deg` }}
        >
          <div className="timer-inner">
            <span>{isRunning ? (isFocus ? "专注中" : "休息中") : "等待开始"}</span>
            <strong>{formatTime(secondsLeft)}</strong>
            <small>{activeTask}</small>
          </div>
        </div>
        <div className="timer-actions">
          <button className="primary-button" onClick={onToggle}>
            {isRunning ? <Pause size={18} /> : <Play size={18} />}
            {isRunning ? "暂停一下" : isFocus ? "开始专注" : "开始休息"}
          </button>
          <button className="text-button" onClick={onReset}>
            <RotateCcw size={16} /> 重置计时
          </button>
        </div>
      </div>

      <div className="current-task-line">
        <span className="task-status-dot" />
        <span>当前小目标：{activeTask}</span>
        <button onClick={onCompleteTask} disabled={!hasOpenTask}>
          <Check size={15} /> 完成这项
        </button>
      </div>
    </section>
  );
}
