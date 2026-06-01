import { createXRStore } from "@react-three/xr";
import { useSpaceStore } from "./store";

export const xrStore = createXRStore({
  domOverlay: true,
  hitTest: true,
});

// Sync WebXR session end with Zustand store
xrStore.subscribe((state) => {
  if (!state.session) {
    const currentMode = useSpaceStore.getState().arMode;
    if (currentMode !== null) {
      useSpaceStore.getState().setArMode(null);
      useSpaceStore.getState().resetArPlacement();
    }
  }
});
