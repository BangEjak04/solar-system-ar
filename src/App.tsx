import { useEffect } from "react";
import { ThemeProvider } from "@/components/theme-provider";
import { SolarCanvas } from "@/components/solar-canvas";
import { TooltipProvider } from "@/components/ui/tooltip";
import { LoadingScreen } from "@/components/loading-screen";
import { useSpaceStore } from "@/lib/store";
import { AudioController } from "@/components/audio-controller";
import type { Matrix4 } from "three";

// eslint-disable-next-line react-refresh/only-export-components
export const hitTestMatrices: Partial<
  Record<XRHandedness, Matrix4 | undefined>
> = {};

export default function App() {
  const started = useSpaceStore((state) => state.started);
  const setStarted = useSpaceStore((state) => state.setStarted);

  // Register Service Worker for static asset caching
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          console.log("Service Worker registered scope:", reg.scope);
        })
        .catch((err) => {
          console.error("Service Worker registration failed:", err);
        });
    }
  }, []);

  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <TooltipProvider>
        <AudioController />
        <div className="h-dvh w-dvw overflow-hidden bg-black select-none">
          {!started ? (
            <LoadingScreen onStart={() => setStarted(true)} />
          ) : (
            <div className="h-full w-full animate-in fade-in duration-500">
              <SolarCanvas />
            </div>
          )}
        </div>
      </TooltipProvider>
    </ThemeProvider>
  );
}
