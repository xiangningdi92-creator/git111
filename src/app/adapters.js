const DEFAULT_REPLY =
  "Я готова к эфиру. Задайте вопрос, и я отвечу коротко и естественно по-русски.";

export const DEFAULT_SETTINGS = {
  llmProvider: "demo",
  apiBaseUrl: "http://localhost:8000/v1",
  apiKey: "",
  model: "qwen2.5",
  systemPrompt:
    "Ты Лулу, дружелюбная ведущая TikTok LIVE. Отвечай по-русски, естественно и не длиннее трёх предложений.",
  voiceName: "",
  speechRate: 0.96,
};

export class BrowserAsrAdapter {
  constructor(language = "ru-RU") {
    this.language = language;
    this.recognition = null;
  }

  get supported() {
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  start({ onResult, onStart, onEnd, onError }) {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      onError?.(new Error("Browser speech recognition is unavailable."));
      return;
    }

    this.stop();
    const recognition = new Recognition();
    recognition.lang = this.language;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onstart = () => onStart?.();
    recognition.onresult = (event) => {
      const text = Array.from(event.results)
        .map((result) => result[0]?.transcript || "")
        .join("");
      const isFinal = Boolean(event.results[event.results.length - 1]?.isFinal);
      onResult?.({ text, isFinal });
    };
    recognition.onerror = (event) => onError?.(new Error(event.error || "ASR failed."));
    recognition.onend = () => onEnd?.();
    this.recognition = recognition;
    recognition.start();
  }

  stop() {
    this.recognition?.stop();
    this.recognition = null;
  }
}

export class BrowserTtsAdapter {
  constructor(settings) {
    this.settings = settings;
    this.utterance = null;
  }

  get supported() {
    return "speechSynthesis" in window;
  }

  getRussianVoices() {
    return window.speechSynthesis
      .getVoices()
      .filter((voice) => voice.lang.toLowerCase().startsWith("ru"));
  }

  speak(text, { onStart, onEnd, onBoundary, onError } = {}) {
    if (!this.supported) {
      onError?.(new Error("Browser speech synthesis is unavailable."));
      return;
    }

    this.stop();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = this.getRussianVoices();
    const selected =
      voices.find((voice) => voice.name === this.settings.voiceName) || voices[0];

    utterance.lang = "ru-RU";
    utterance.rate = Number(this.settings.speechRate) || 0.96;
    if (selected) utterance.voice = selected;
    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onboundary = (event) => onBoundary?.(event);
    utterance.onerror = (event) => onError?.(new Error(event.error || "TTS failed."));
    this.utterance = utterance;
    window.speechSynthesis.speak(utterance);
  }

  stop() {
    window.speechSynthesis?.cancel();
    this.utterance = null;
  }
}

export class DemoLlmAdapter {
  async complete(messages) {
    const lastText = messages.at(-1)?.content?.trim() || "";
    const replies = [
      "Конечно. Давайте разберём это спокойно и по шагам. С чего вы хотите начать?",
      "Хороший вопрос. Короткий ответ такой: сначала определим цель, затем выберем один конкретный следующий шаг.",
      "Я вас услышала. Могу объяснить проще, привести пример или помочь составить небольшой план.",
      DEFAULT_REPLY,
    ];
    await new Promise((resolve) => window.setTimeout(resolve, 680));
    return replies[lastText.length % replies.length];
  }
}

export class OpenAiCompatibleLlmAdapter {
  constructor(settings) {
    this.settings = settings;
  }

  async complete(messages, signal) {
    const url = `${this.settings.apiBaseUrl.replace(/\/$/, "")}/chat/completions`;
    const headers = { "Content-Type": "application/json" };
    if (this.settings.apiKey) headers.Authorization = `Bearer ${this.settings.apiKey}`;

    const response = await fetch(url, {
      method: "POST",
      headers,
      signal,
      body: JSON.stringify({
        model: this.settings.model,
        temperature: 0.7,
        messages: [
          { role: "system", content: this.settings.systemPrompt },
          ...messages,
        ],
      }),
    });

    if (!response.ok) {
      throw new Error(`LLM request failed with status ${response.status}.`);
    }

    const payload = await response.json();
    return payload.choices?.[0]?.message?.content?.trim() || DEFAULT_REPLY;
  }
}

export function createLlmAdapter(settings) {
  return settings.llmProvider === "openai-compatible"
    ? new OpenAiCompatibleLlmAdapter(settings)
    : new DemoLlmAdapter();
}
