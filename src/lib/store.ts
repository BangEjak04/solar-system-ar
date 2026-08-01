import { create } from "zustand";

export type TimeSpeedOption =
  | "realtime"
  | "hour"
  | "day"
  | "week"
  | "month"
  | "year";

interface SpaceState {
  timeSpeedOption: TimeSpeedOption;
  isPaused: boolean;
  selectedPlanetId: string | null;
  cameraResetTrigger: number;
  showOrbitLines: boolean;
  // AR states
  arMode: "system" | "planet" | null;
  xrSessionMode: "immersive-ar" | "immersive-vr" | "inline" | null;
  arIsPlaced: boolean;
  arHasSurface: boolean;
  arPlacedPosition: [number, number, number] | null;
  arPlacedQuaternion: [number, number, number, number] | null;
  arScale: number;
  soundEnabled: boolean;
  started: boolean;

  setSelectedPlanetId: (id: string | null) => void;
  setTimeSpeedOption: (option: TimeSpeedOption) => void;
  setIsPaused: (isPaused: boolean) => void;
  resetCamera: () => void;
  toggleOrbitLines: () => void;
  // AR actions
  setArMode: (mode: "system" | "planet" | null) => void;
  setArIsPlaced: (isPlaced: boolean) => void;
  setArHasSurface: (hasSurface: boolean) => void;
  setArPlacedPosition: (pos: [number, number, number] | null) => void;
  setArPlacedQuaternion: (
    quat: [number, number, number, number] | null,
  ) => void;
  setArScale: (scale: number) => void;
  resetArPlacement: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  setStarted: (started: boolean) => void;
  setXrSessionMode: (mode: "immersive-ar" | "immersive-vr" | "inline" | null) => void;
}

export const getSpeedMultiplier = (option: TimeSpeedOption): number => {
  switch (option) {
    case "realtime":
      return 0.0000001;
    case "hour":
      return 0.0023;
    case "day":
      return 0.055;
    case "week":
      return 0.38;
    case "month":
      return 1.67;
    case "year":
      return 20.0;
    default:
      return 1.67;
  }
};

export const useSpaceStore = create<SpaceState>((set) => ({
  timeSpeedOption: "month",
  isPaused: false,
  selectedPlanetId: null,
  cameraResetTrigger: 0,
  showOrbitLines: true,
  // AR initial states
  arMode: null,
  xrSessionMode: null,
  arIsPlaced: false,
  arHasSurface: false,
  arPlacedPosition: null,
  arPlacedQuaternion: null,
  arScale: 1.0,
  soundEnabled: true,
  started: false,

  setSelectedPlanetId: (id) => set({ selectedPlanetId: id }),
  setTimeSpeedOption: (option) => set({ timeSpeedOption: option }),
  setIsPaused: (isPaused) => set({ isPaused }),
  resetCamera: () =>
    set((state) => ({
      cameraResetTrigger: state.cameraResetTrigger + 1,
      selectedPlanetId: null,
    })),
  toggleOrbitLines: () =>
    set((state) => ({ showOrbitLines: !state.showOrbitLines })),
  // AR actions implementation
  setArMode: (mode) => set({ arMode: mode }),
  setArIsPlaced: (isPlaced) => set({ arIsPlaced: isPlaced }),
  setArHasSurface: (hasSurface) => set({ arHasSurface: hasSurface }),
  setArPlacedPosition: (pos) => set({ arPlacedPosition: pos }),
  setArPlacedQuaternion: (quat) => set({ arPlacedQuaternion: quat }),
  setArScale: (scale) => set({ arScale: scale }),
  resetArPlacement: () =>
    set({
      arIsPlaced: false,
      arPlacedPosition: null,
      arPlacedQuaternion: null,
      arHasSurface: false,
      arScale: 1.0,
    }),
  setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),
  setStarted: (started) => set({ started }),
  setXrSessionMode: (mode) => set({ xrSessionMode: mode }),
}));
