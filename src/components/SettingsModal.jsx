import React from "react";
import { Clock3, Download, TimerReset, X } from "lucide-react";

const minuteOptions = [15, 25, 40, 50];
const breakOptions = [5, 10, 15];

export function SettingsModal({
  breakMinutes,
  canInstall,
  focusMinutes,
  onBreakMinutesChange,
  onClose,
  onFocusMinutesChange,
  onInstall,
  onReminderCooldownChange,
  onRemindersToggle,
  reminderCooldownMinutes,
  remindersEnabled,
}) {
  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        className="settings-modal"
        role="dialog"
        aria-modal="true"
        aria-label="设置"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <p className="section-kicker">YOUR RHYTHM</p>
            <h2>设置你的节奏</h2>
          </div>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="关闭设置"
            title="关闭设置"
          >
            <X size={18} />
          </button>
        </div>

        <label className="setting-row">
          <span>
            <Clock3 size={17} /> 专注时长
          </span>
          <select
            value={focusMinutes}
            onChange={(event) => onFocusMinutesChange(Number(event.target.value))}
          >
            {minuteOptions.map((minutes) => (
              <option value={minutes} key={minutes}>
                {minutes} 分钟
              </option>
            ))}
          </select>
        </label>
        <label className="setting-row">
          <span>
            <TimerReset size={17} /> 休息时长
          </span>
          <select
            value={breakMinutes}
            onChange={(event) => onBreakMinutesChange(Number(event.target.value))}
          >
            {breakOptions.map((minutes) => (
              <option value={minutes} key={minutes}>
                {minutes} 分钟
              </option>
            ))}
          </select>
        </label>
        <div className="setting-row">
          <span>温和提醒</span>
          <button
            className={`switch-control ${remindersEnabled ? "active" : ""}`}
            type="button"
            role="switch"
            aria-checked={remindersEnabled}
            onClick={onRemindersToggle}
          >
            <span />
          </button>
        </div>
        <label className="setting-row">
          <span>提醒冷却</span>
          <select
            value={reminderCooldownMinutes}
            onChange={(event) => onReminderCooldownChange(Number(event.target.value))}
            disabled={!remindersEnabled}
          >
            <option value="1">1 分钟</option>
            <option value="3">3 分钟</option>
            <option value="5">5 分钟</option>
            <option value="10">10 分钟</option>
          </select>
        </label>

        {canInstall && (
          <button className="install-button" type="button" onClick={onInstall}>
            <Download size={17} /> 安装到这台设备
          </button>
        )}
        <div className="setting-hint">
          所有设置和学习记录默认只保存在当前浏览器中。
        </div>
      </section>
    </div>
  );
}
