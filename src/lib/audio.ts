import { useSpaceStore } from "./store";

let ambientAudio: HTMLAudioElement | null = null;
let selectAudio: HTMLAudioElement | null = null;

export function initAudio() {
  if (typeof window === "undefined") return;
  if (!ambientAudio) {
    ambientAudio = new Audio("/ambient-music.mp3");
    ambientAudio.loop = true;
    ambientAudio.volume = 0.35; // Comfortable background volume
  }
  if (!selectAudio) {
    selectAudio = new Audio("/select-effect.mp3");
    selectAudio.volume = 0.45;
  }
}

export function playAmbient() {
  initAudio();
  const state = useSpaceStore.getState();
  const inAR = state.arMode !== null;
  if (state.soundEnabled && !inAR && state.started) {
    ambientAudio?.play().catch((err) => console.log("[Audio] Ambient play failed:", err));
  }
}

export function pauseAmbient() {
  ambientAudio?.pause();
}

export function playSelect() {
  initAudio();
  const state = useSpaceStore.getState();
  const inAR = state.arMode !== null;
  if (state.soundEnabled && !inAR) {
    if (selectAudio) {
      selectAudio.currentTime = 0;
      selectAudio.play().catch((err) => console.log("[Audio] Select play failed:", err));
    }
  }
}
