"use client";

import { useEffect } from "react";
import { useSpaceStore } from "@/lib/store";
import { initAudio, playAmbient, pauseAmbient, playSelect } from "@/lib/audio";

export function AudioController() {
  const soundEnabled = useSpaceStore((state) => state.soundEnabled);
  const arMode = useSpaceStore((state) => state.arMode);
  const started = useSpaceStore((state) => state.started);
  const inAR = arMode !== null;

  // Sync ambient music play/pause based on soundEnabled, inAR, and started states
  useEffect(() => {
    initAudio();
    if (started && soundEnabled && !inAR) {
      playAmbient();
    } else {
      pauseAmbient();
    }
  }, [started, soundEnabled, inAR]);

  // Hook up global select click sound effect for standard user interactions
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target) return;

      // Check if clicked element is interactive
      const isInteractive =
        target.closest("button") ||
        target.closest("a") ||
        target.closest("[role='menuitem']") ||
        target.closest("input[type='range']") ||
        target.closest(".interactive") ||
        target.tagName === "CANVAS";

      if (isInteractive) {
        playSelect();
      }
    };

    // Use capture phase to intercept clicks even if stopPropagation() is called by children
    window.addEventListener("click", handleGlobalClick, { capture: true });
    return () => {
      window.removeEventListener("click", handleGlobalClick, { capture: true });
    };
  }, []);

  return null;
}
