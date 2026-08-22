import React from "react";
import { Coffee, Flame, Headphones, Pause, Play, Volume2 } from "lucide-react";
import { noiseOptions } from "../app/state";

export function SoundPanel({
  noiseVolume,
  onSelectNoise,
  onVolumeChange,
  selectedNoise,
}) {
  return (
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
            onClick={() => onSelectNoise(option.id)}
          >
            <span className={`sound-icon ${option.icon}`}>
              {option.icon === "fire" ? (
                <Flame size={17} />
              ) : option.icon === "cafe" ? (
                <Coffee size={17} />
              ) : (
                <Volume2 size={17} />
              )}
            </span>
            <span>
              <strong>{option.label}</strong>
              <small>{option.note}</small>
            </span>
            {selectedNoise === option.id ? <Pause size={16} /> : <Play size={16} />}
          </button>
        ))}
      </div>
      <label className="volume-control">
        <span>
          <Volume2 size={15} /> 音量
        </span>
        <input
          type="range"
          min="0"
          max="80"
          value={noiseVolume}
          onChange={(event) => onVolumeChange(Number(event.target.value))}
        />
        <output>{noiseVolume}</output>
      </label>
    </section>
  );
}
