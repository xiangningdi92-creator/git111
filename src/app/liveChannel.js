export const LIVE_CHANNEL_NAME = "lulu-tiktok-live";
export const LIVE_STATE_KEY = "lulu-tiktok-live-state-v1";

export const INITIAL_LIVE_STATE = {
  phase: "idle",
  subtitle: "Привет! Я Лулу. Давайте поговорим по-русски.",
  liveMode: "offline",
  viewerCount: 0,
};

export function loadLiveState() {
  try {
    return {
      ...INITIAL_LIVE_STATE,
      ...JSON.parse(localStorage.getItem(LIVE_STATE_KEY)),
    };
  } catch {
    return INITIAL_LIVE_STATE;
  }
}

export function persistLiveState(state) {
  localStorage.setItem(LIVE_STATE_KEY, JSON.stringify(state));
}

export function createLiveChannel() {
  if (!("BroadcastChannel" in window)) return null;
  return new BroadcastChannel(LIVE_CHANNEL_NAME);
}
