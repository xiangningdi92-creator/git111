import React from "react";
import {
  Bell,
  Camera,
  CircleHelp,
  Eye,
  EyeOff,
  MonitorUp,
  ShieldCheck,
} from "lucide-react";
import { monitorLabels } from "../app/state";

export function MonitorPanel({
  cameraError,
  cameraStream,
  cameraVideoRef,
  monitorPaused,
  monitorState,
  onDemoNotice,
  onToggleCamera,
  onTogglePause,
  onToggleScreen,
  remindersEnabled,
  screenError,
  screenStream,
  screenVideoRef,
}) {
  const hasInput = Boolean(cameraStream || screenStream);

  return (
    <section className="monitor-panel panel">
      <div className="panel-heading compact">
        <div>
          <p className="section-kicker">GENTLE GUARD</p>
          <h2>噜噜的温柔守望</h2>
        </div>
        <span className={`live-badge state-${monitorState}`}>
          <span /> {monitorLabels[monitorState]}
        </span>
      </div>
      <div className="monitor-copy">
        <p>
          摄像头和屏幕共享仅建立本地输入。当前版本不会判断你是否分心，接入本地识别模块后才会产生专注状态。
        </p>
        <span className="privacy-note">
          <ShieldCheck size={14} /> 不保存视频、截图和声音，关闭页面即停止授权
        </span>
      </div>
      <div className="monitor-actions">
        <button
          className={`outline-button ${cameraStream ? "enabled" : ""}`}
          onClick={onToggleCamera}
        >
          <Camera size={17} /> {cameraStream ? "关闭摄像头" : "打开摄像头"}
        </button>
        <button
          className={`outline-button ${screenStream ? "enabled" : ""}`}
          onClick={onToggleScreen}
        >
          <MonitorUp size={17} /> {screenStream ? "停止屏幕共享" : "共享学习屏幕"}
        </button>
        {hasInput && (
          <button className="outline-button" onClick={onTogglePause}>
            {monitorPaused ? <Eye size={17} /> : <EyeOff size={17} />}
            {monitorPaused ? "继续输入" : "暂停输入"}
          </button>
        )}
        <button
          className="outline-button subtle"
          onClick={onDemoNotice}
          disabled={!remindersEnabled}
        >
          <Bell size={17} /> 提醒语气预览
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
            <div className="media-placeholder">
              <Camera size={22} />
              <span>摄像头输入</span>
            </div>
          )}
        </div>
        <div className="media-preview">
          {screenStream ? (
            <video ref={screenVideoRef} autoPlay muted playsInline />
          ) : (
            <div className="media-placeholder">
              <MonitorUp size={22} />
              <span>屏幕输入</span>
            </div>
          )}
        </div>
      </div>
      <div className="monitor-footnote">
        <CircleHelp size={14} />
        <span>后续识别结果只保留“专注 / 不确定 / 可能分心”事件。</span>
      </div>
    </section>
  );
}
