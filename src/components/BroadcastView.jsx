import React, { useEffect, useRef, useState } from "react";
import { Maximize, Radio, Sparkles } from "lucide-react";
import { DigitalAvatar } from "./DigitalAvatar";
import {
  createLiveChannel,
  INITIAL_LIVE_STATE,
  LIVE_STATE_KEY,
  loadLiveState,
} from "../app/liveChannel";

export function BroadcastView() {
  const [liveState, setLiveState] = useState(loadLiveState);
  const channelRef = useRef(null);

  useEffect(() => {
    const channel = createLiveChannel();
    channelRef.current = channel;
    if (channel) {
      channel.onmessage = (event) => {
        if (event.data?.type === "LIVE_STATE") setLiveState(event.data.payload);
      };
    }

    const onStorage = (event) => {
      if (event.key === LIVE_STATE_KEY && event.newValue) {
        try {
          setLiveState({ ...INITIAL_LIVE_STATE, ...JSON.parse(event.newValue) });
        } catch {
          setLiveState(INITIAL_LIVE_STATE);
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      channel?.close();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  async function enterFullscreen() {
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      // Fullscreen can be blocked when the window has not received a user gesture.
    }
  }

  const speaking = liveState.phase === "speaking";
  const listening = liveState.phase === "listening";
  const statusLabel =
    liveState.liveMode === "rehearsal"
      ? "РЕПЕТИЦИЯ"
      : liveState.liveMode === "live"
        ? "В ЭФИРЕ"
        : "ГОТОВО";

  return (
    <main className="broadcast-shell">
      <section className="broadcast-frame" aria-label="TikTok vertical broadcast output">
        <div className="broadcast-background" />
        <DigitalAvatar speaking={speaking} listening={listening} interactive={false} />

        <header className="broadcast-header">
          <div className="broadcast-profile">
            <span className="broadcast-avatar"><Sparkles size={16} /></span>
            <div>
              <strong>Лулу</strong>
              <span>AI-ведущая · русский язык</span>
            </div>
          </div>
          <span className={`broadcast-live-badge mode-${liveState.liveMode}`}>
            <Radio size={13} /> {statusLabel}
          </span>
        </header>

        <div className="broadcast-topic">
          <span>СЕГОДНЯ В ЭФИРЕ</span>
          <strong>Спокойный разговор без спешки</strong>
        </div>

        <div className="broadcast-subtitle" aria-live="polite">
          <span className={`voice-wave ${speaking ? "active" : ""}`}>
            <i /><i /><i /><i />
          </span>
          <p>{liveState.subtitle || INITIAL_LIVE_STATE.subtitle}</p>
        </div>

        <footer className="broadcast-footer">
          <span>AI-generated host</span>
          <span className="broadcast-footer-dot" />
          <span>ru-RU</span>
        </footer>

        <button
          className="broadcast-fullscreen"
          onClick={enterFullscreen}
          aria-label="Открыть на весь экран"
          title="Полный экран"
        >
          <Maximize size={18} />
        </button>
      </section>
    </main>
  );
}
