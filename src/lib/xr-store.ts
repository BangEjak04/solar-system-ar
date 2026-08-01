import { createXRStore } from "@react-three/xr";
import { useSpaceStore } from "./store";

export const xrStore = createXRStore({
  domOverlay: true,
  hitTest: true,
  handTracking: true,
  // Enable controller models + input pointers
  controller: {
    right: { rayPointer: true, grabPointer: true, teleportPointer: false },
    left: { rayPointer: true, grabPointer: true, teleportPointer: false },
  },
  offerSession: true, // auto-request VR session from browser
});

// Sync WebXR session state with Zustand store
xrStore.subscribe((state) => {
  const currentSession = state.session;
  if (!currentSession) {
    const currentMode = useSpaceStore.getState().arMode;
    if (currentMode !== null) {
      useSpaceStore.getState().setArMode(null);
      useSpaceStore.getState().setXrSessionMode(null);
      useSpaceStore.getState().resetArPlacement();
    }
  } else {
    // Session is active
    const sessionMode = state.mode; // "immersive-ar" or "immersive-vr"
    if (useSpaceStore.getState().xrSessionMode !== sessionMode) {
      useSpaceStore.getState().setXrSessionMode(sessionMode);
      if (sessionMode === "immersive-vr") {
        // In VR mode, since there is no hit-test, auto-place the model directly in front of the user
        useSpaceStore.getState().setArIsPlaced(true);
        useSpaceStore.getState().setArPlacedPosition([0, 1.0, -1.8]);
        useSpaceStore.getState().setArPlacedQuaternion([0, 0, 0, 1]);
      }
    }
  }
});
