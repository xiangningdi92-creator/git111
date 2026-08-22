import React from "react";
import { Check, X } from "lucide-react";

export function RuntimeSettings({
  onChange,
  onClose,
  onSave,
  settings,
  voices,
}) {
  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <section
        className="runtime-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Runtime settings"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <p className="section-kicker">RUNTIME SETTINGS</p>
            <h2>Модели и голос</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Закрыть" title="Закрыть">
            <X size={18} />
          </button>
        </div>

        <div className="settings-form">
          <label>
            <span>LLM provider</span>
            <select
              value={settings.llmProvider}
              onChange={(event) => onChange("llmProvider", event.target.value)}
            >
              <option value="demo">Demo adapter</option>
              <option value="openai-compatible">OpenAI-compatible API</option>
            </select>
          </label>

          {settings.llmProvider === "openai-compatible" && (
            <>
              <label>
                <span>API base URL</span>
                <input
                  value={settings.apiBaseUrl}
                  onChange={(event) => onChange("apiBaseUrl", event.target.value)}
                  placeholder="http://localhost:8000/v1"
                />
              </label>
              <div className="settings-pair">
                <label>
                  <span>Model</span>
                  <input
                    value={settings.model}
                    onChange={(event) => onChange("model", event.target.value)}
                  />
                </label>
                <label>
                  <span>API key</span>
                  <input
                    type="password"
                    value={settings.apiKey}
                    onChange={(event) => onChange("apiKey", event.target.value)}
                    placeholder="optional"
                  />
                </label>
              </div>
            </>
          )}

          <label>
            <span>Russian voice</span>
            <select
              value={settings.voiceName}
              onChange={(event) => onChange("voiceName", event.target.value)}
            >
              <option value="">Системный голос по умолчанию</option>
              {voices.map((voice) => (
                <option value={voice.name} key={`${voice.name}-${voice.lang}`}>
                  {voice.name} · {voice.lang}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>Speech rate · {settings.speechRate}</span>
            <input
              type="range"
              min="0.75"
              max="1.2"
              step="0.01"
              value={settings.speechRate}
              onChange={(event) => onChange("speechRate", Number(event.target.value))}
            />
          </label>

          <label>
            <span>System prompt</span>
            <textarea
              rows="4"
              value={settings.systemPrompt}
              onChange={(event) => onChange("systemPrompt", event.target.value)}
            />
          </label>
        </div>

        <div className="settings-callout">
          ASR, LLM, TTS и AvatarRenderer остаются независимыми. MuseTalk подключается
          позже как отдельный 2D renderer; текущая 3D-модель использует viseme/BlendShape
          события.
        </div>
        <button className="primary-action wide" onClick={onSave}>
          <Check size={16} /> Сохранить
        </button>
      </section>
    </div>
  );
}
