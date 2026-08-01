"use client";

import { getOptimalSettings } from "@/lib/performance-optimizer";
import { Canvas } from "@react-three/fiber";
import { useMemo, useState, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { Button } from "./ui/button";
import { Separator } from "./ui/separator";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "./ui/card";
import {
  BookOpenIcon,
  InfoIcon,
  MenuIcon,
  Play,
  Pause,
  XIcon,
  Minimize2,
  RotateCcwIcon,
  EyeIcon,
  EyeOffIcon,
  Box,
  Volume2,
  VolumeX,
  Glasses,
} from "lucide-react";
import { GuideOverlay } from "./overlays/guide-overlay";
import { AboutOverlay } from "./overlays/about-overlay";
import { DebugConsole } from "./debug-console";
import { SolarSystem } from "./solar-system";
import { useSpaceStore } from "@/lib/store";
import { planetConfigs, moonData } from "@/lib/planet-data";
import { XR, IfInSessionMode } from "@react-three/xr";
import { xrStore } from "@/lib/xr-store";
import { ARContainer } from "./ar/ar-container";
import { ARDomOverlay } from "./ar/ar-dom-overlay";

export function SolarCanvas() {
  const settings = useMemo(() => getOptimalSettings(), []);
  const [activeOverlay, setActiveOverlay] = useState<"guide" | "about" | null>(
    null,
  );
  const selectedPlanetId = useSpaceStore((state) => state.selectedPlanetId);
  const [minimizedPlanetId, setMinimizedPlanetId] = useState<string | null>(null);
  const isMinimized = selectedPlanetId !== null && minimizedPlanetId === selectedPlanetId;
  const [arSupported, setArSupported] = useState(false);
  const [vrSupported, setVrSupported] = useState(false);

  useEffect(() => {
    if (typeof navigator !== "undefined" && navigator.xr) {
      navigator.xr
        .isSessionSupported("immersive-ar")
        .then((supported) => {
          setArSupported(supported);
        })
        .catch(() => {
          setArSupported(false);
        });

      navigator.xr
        .isSessionSupported("immersive-vr")
        .then((supported) => {
          setVrSupported(supported);
        })
        .catch(() => {
          setVrSupported(false);
        });
    }
  }, []);

  const setSelectedPlanetId = useSpaceStore(
    (state) => state.setSelectedPlanetId,
  );
  const isPaused = useSpaceStore((state) => state.isPaused);
  const setIsPaused = useSpaceStore((state) => state.setIsPaused);
  const timeSpeedOption = useSpaceStore((state) => state.timeSpeedOption);
  const setTimeSpeedOption = useSpaceStore((state) => state.setTimeSpeedOption);
  const resetCamera = useSpaceStore((state) => state.resetCamera);
  const showOrbitLines = useSpaceStore((state) => state.showOrbitLines);
  const toggleOrbitLines = useSpaceStore((state) => state.toggleOrbitLines);
  const arMode = useSpaceStore((state) => state.arMode);
  const xrSessionMode = useSpaceStore((state) => state.xrSessionMode);
  const inAR = arMode !== null;
  const soundEnabled = useSpaceStore((state) => state.soundEnabled);
  const setSoundEnabled = useSpaceStore((state) => state.setSoundEnabled);



  const selectedPlanet = useMemo(() => {
    if (!selectedPlanetId) return null;
    if (selectedPlanetId === "moon") return moonData;
    return planetConfigs.find((p) => p.id === selectedPlanetId)?.info || null;
  }, [selectedPlanetId]);

  const glConfig = useMemo(
    () => ({
      antialias: settings.antialias,
      alpha: false,
      powerPreference: settings.powerPreference,
      preserveDrawingBuffer: false,
      stencil: false,
      depth: true,
      logarithmicDepthBuffer: false,
    }),
    [settings.antialias, settings.powerPreference],
  );

  return (
    <>
      <Canvas
        camera={{ position: [-100, 20, 100], fov: 75 }}
        dpr={settings.pixelRatio}
        flat
        gl={glConfig}
        performance={{ min: 0.5, max: 1, debounce: 200 }}
        shadows={inAR ? false : settings.shadows}
        onPointerMissed={() => {
          if (useSpaceStore.getState().arMode === null) {
            setSelectedPlanetId(null);
          }
        }}
      >
        <XR store={xrStore}>
          {xrSessionMode === "immersive-vr" && (
            <color attach="background" args={["#000000"]} />
          )}

          <IfInSessionMode allow={["immersive-ar", "immersive-vr"]}>
            <ARContainer />
            <ARDomOverlay />
          </IfInSessionMode>

          <IfInSessionMode deny={["immersive-ar", "immersive-vr"]}>
            <SolarSystem />
          </IfInSessionMode>
        </XR>
      </Canvas>

      {/* Control Panel */}
      {!inAR && (
        <div className="absolute inset-0 pointer-events-none">
          <div className="h-full p-2 md:p-4 pointer-events-none">
            <div className="h-full flex flex-col justify-between pointer-events-none">
              {/* Top Toolbar */}
              <div className="flex items-center justify-between">
                <div className="pointer-events-auto flex items-center gap-2">
                  <DropdownMenu>
                    <Tooltip>
                      <DropdownMenuTrigger asChild>
                        <TooltipTrigger asChild>
                          <Button variant={"outline"} size={"icon-lg"}>
                            <MenuIcon />
                          </Button>
                        </TooltipTrigger>
                      </DropdownMenuTrigger>
                      <TooltipContent side="bottom">
                        <span>Menu</span>
                      </TooltipContent>
                    </Tooltip>
                    <DropdownMenuContent>
                      <DropdownMenuItem
                        onSelect={() => setActiveOverlay("guide")}
                      >
                        <BookOpenIcon />
                        <span>Panduan</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => setActiveOverlay("about")}
                      >
                        <InfoIcon />
                        <span>Tentang</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => setSoundEnabled(!soundEnabled)}
                      >
                        {soundEnabled ? (
                          <Volume2 className="size-4" />
                        ) : (
                          <VolumeX className="size-4" />
                        )}
                        <span>Suara: {soundEnabled ? "Aktif" : "Mute"}</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant={"outline"}
                        size={"icon-lg"}
                        onClick={resetCamera}
                        title="Reset Posisi Kamera"
                      >
                        <RotateCcwIcon />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <span>Reset Kamera</span>
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant={"outline"}
                        size={"icon-lg"}
                        onClick={toggleOrbitLines}
                        title={
                          showOrbitLines
                            ? "Sembunyikan Garis Orbit"
                            : "Tampilkan Garis Orbit"
                        }
                      >
                        {showOrbitLines ? <EyeIcon /> : <EyeOffIcon />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <span>
                        {showOrbitLines
                          ? "Sembunyikan Orbit"
                          : "Tampilkan Orbit"}
                      </span>
                    </TooltipContent>
                  </Tooltip>
                </div>

                {/* AR Button */}
                {arSupported && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon-lg"
                        className="pointer-events-auto md:size-12 [&_svg]:size-5 md:[&_svg]:size-6 border-cyan-500/30 hover:border-cyan-400 hover:bg-cyan-500/10 text-cyan-400"
                        onClick={() => {
                          useSpaceStore.getState().resetArPlacement();
                          useSpaceStore.getState().setArMode("system");
                          xrStore.enterAR().catch((err) => {
                            console.error("Failed to enter AR:", err);
                            useSpaceStore.getState().setArMode(null);
                            useSpaceStore.getState().resetArPlacement();
                          });
                        }}
                      >
                        <Box />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="left">
                      <span>Masuk AR Sistem Surya</span>
                    </TooltipContent>
                  </Tooltip>
                )}

                {/* VR Button */}
                {vrSupported && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon-lg"
                        className="pointer-events-auto md:size-12 [&_svg]:size-5 md:[&_svg]:size-6 border-purple-500/30 hover:border-purple-400 hover:bg-purple-500/10 text-purple-400"
                        onClick={() => {
                          useSpaceStore.getState().resetArPlacement();
                          useSpaceStore.getState().setArMode("system");
                          xrStore.enterVR().catch((err) => {
                            console.error("Failed to enter VR:", err);
                            useSpaceStore.getState().setArMode(null);
                            useSpaceStore.getState().resetArPlacement();
                          });
                        }}
                      >
                        <Glasses />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="left">
                      <span>Masuk VR Sistem Surya</span>
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>

              {/* Bottom Left Panel: contains Minimized Planet Info & Time Speed Controls */}
              <div className="pointer-events-auto self-start flex flex-col gap-2 md:gap-3 w-[calc(100vw-16px)] md:w-auto">
                {/* Minimized Planet Pill */}
                {selectedPlanet && isMinimized && (
                  <div className="bg-background border border-border p-2.5 md:p-4 rounded-lg md:rounded-xl shadow-lg flex items-center justify-between gap-3 md:gap-4 animate-in slide-in-from-bottom duration-300 w-full md:w-80">
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs md:text-sm font-semibold truncate leading-none">
                        {selectedPlanet.name}
                      </span>
                      <span className="text-xs md:text-sm text-muted-foreground mt-1">
                        Terminimalisasi
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="xs"
                        className="h-6 px-2 text-[10px] md:h-8 md:px-3 md:text-xs"
                        onClick={() => setMinimizedPlanetId(null)}
                      >
                        Buka
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="h-6 w-6 md:h-8 md:w-8"
                        onClick={() => setSelectedPlanetId(null)}
                      >
                        <XIcon className="size-4 md:size-5" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Time Speed Controls */}
                <div className="bg-background/95 border border-border p-1 md:p-2.5 rounded-lg md:rounded-xl shadow-lg flex items-center justify-between md:justify-start gap-1 md:gap-3 flex-nowrap w-full overflow-hidden">
                  <Button
                    variant={isPaused ? "default" : "outline"}
                    size="icon"
                    onClick={() => setIsPaused(!isPaused)}
                    title={isPaused ? "Putar" : "Jeda"}
                    className="shrink-0 size-7 md:size-10 [&_svg]:size-3.5 md:[&_svg]:size-4"
                  >
                    {isPaused ? <Play /> : <Pause />}
                  </Button>
                  <Separator
                    orientation="vertical"
                    className="h-4 md:h-6 shrink-0"
                  />
                  <div className="flex gap-0.5 md:gap-1.5 items-center overflow-x-auto md:overflow-x-visible no-scrollbar flex-nowrap flex-1 md:flex-initial">
                    {(
                      [
                        { value: "realtime", label: "Real-time" },
                        { value: "hour", label: "1 Jam" },
                        { value: "day", label: "1 Hari" },
                        { value: "week", label: "1 Minggu" },
                        { value: "month", label: "1 Bulan" },
                        { value: "year", label: "1 Tahun" },
                      ] as const
                    ).map((option) => (
                      <Button
                        key={option.value}
                        variant={
                          timeSpeedOption === option.value && !isPaused
                            ? "secondary"
                            : "ghost"
                        }
                        size="sm"
                        className="px-1.5 md:px-4 h-7 md:h-10 text-[10px] md:text-sm whitespace-nowrap rounded-md md:rounded-lg"
                        onClick={() => {
                          setIsPaused(false);
                          setTimeSpeedOption(option.value);
                        }}
                      >
                        {option.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Information Panel */}
      {!inAR && selectedPlanet && (
        <div
          className={`absolute right-0 bottom-0 top-auto md:top-0 h-[45vh] md:h-full w-full md:w-[440px] p-0 md:p-6 flex flex-col pointer-events-auto z-10 transition-transform duration-300 ease-in-out ${
            !isMinimized
              ? "translate-y-0 md:translate-x-0"
              : "translate-y-full md:translate-x-full md:translate-y-0"
          }`}
        >
          <Card className="h-full bg-background border-t md:border border-border rounded-t-2xl rounded-b-none md:rounded-2xl shadow-lg flex flex-col overflow-hidden py-0 gap-0 ring-0">
            {/* Drawer Handle (Mobile Only) */}
            <div className="w-12 h-1.5 bg-muted-foreground/20 rounded-full mx-auto mt-3 mb-1 md:hidden shrink-0" />

            {/* Header */}
            <CardHeader className="p-4 md:p-6 pt-2 md:pt-6 border-b border-border flex flex-row justify-between items-start space-y-0 gap-4">
              <div>
                <CardTitle className="text-xl md:text-2xl font-bold flex items-center gap-1.5 leading-none">
                  {selectedPlanet.name}
                </CardTitle>
                <CardDescription className="text-xs md:text-sm text-muted-foreground italic mt-0.5">
                  {selectedPlanet.scientificName} • {selectedPlanet.type}
                </CardDescription>
              </div>
              <div className="flex items-center gap-1 md:gap-1.5">
                {/* AR Planet Button */}
                {arSupported && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        title="Lihat Planet di AR"
                        onClick={() => {
                          useSpaceStore.getState().resetArPlacement();
                          useSpaceStore.getState().setArMode("planet");
                          xrStore.enterAR().catch((err) => {
                            console.error("Failed to enter AR:", err);
                            useSpaceStore.getState().setArMode(null);
                            useSpaceStore.getState().resetArPlacement();
                          });
                        }}
                        className="md:size-8"
                      >
                        <Box className="size-4 md:size-5 text-cyan-400 drop-shadow-[0_0_6px_rgba(34,211,238,0.4)]" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <span>Periksa Planet di AR</span>
                    </TooltipContent>
                  </Tooltip>
                )}

                {/* VR Planet Button */}
                {vrSupported && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        title="Lihat Planet di VR"
                        onClick={() => {
                          useSpaceStore.getState().resetArPlacement();
                          useSpaceStore.getState().setArMode("planet");
                          xrStore.enterVR().catch((err) => {
                            console.error("Failed to enter VR:", err);
                            useSpaceStore.getState().setArMode(null);
                            useSpaceStore.getState().resetArPlacement();
                          });
                        }}
                        className="md:size-8"
                      >
                        <Glasses className="size-4 md:size-5 text-purple-400 drop-shadow-[0_0_6px_rgba(168,85,247,0.4)]" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                      <span>Periksa Planet di VR</span>
                    </TooltipContent>
                  </Tooltip>
                )}

                <Button
                  variant="ghost"
                  size="icon-xs"
                  title="Minimalisasi"
                  onClick={() => setMinimizedPlanetId(selectedPlanetId)}
                  className="md:size-8"
                >
                  <Minimize2 className="size-4 md:size-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  title="Tutup"
                  onClick={() => setSelectedPlanetId(null)}
                  className="md:size-8"
                >
                  <XIcon className="size-4 md:size-5" />
                </Button>
              </div>
            </CardHeader>

            {/* Content */}
            <CardContent className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 md:space-y-6 no-scrollbar">
              <div className="space-y-1 md:space-y-2">
                <h3 className="text-xs md:text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Ikhtisar
                </h3>
                <p className="text-sm md:text-base leading-relaxed">
                  {selectedPlanet.description}
                </p>
              </div>

              <div className="space-y-2 border-t border-border pt-4 md:pt-6">
                <h3 className="text-xs md:text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Fakta Menarik
                </h3>
                <div className="bg-muted/40 p-3 md:p-4 rounded-lg md:rounded-xl border border-border text-sm md:text-base leading-relaxed italic text-foreground/90">
                  "{selectedPlanet.fact}"
                </div>
              </div>

              {/* Physical Stats Grid */}
              <div className="border-t border-border pt-4 md:pt-6 space-y-3 md:space-y-4">
                <h3 className="text-xs md:text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Statistik Fisik
                </h3>

                <div className="grid grid-cols-2 gap-3 md:gap-4 text-sm">
                  <div className="bg-muted/20 p-2 md:p-3 rounded-lg border border-border/50">
                    <span className="text-xs md:text-sm text-muted-foreground block font-light">
                      Jarak Orbit
                    </span>
                    <span className="font-semibold text-xs md:text-sm leading-normal">
                      {selectedPlanet.distanceFromSun}
                    </span>
                  </div>
                  <div className="bg-muted/20 p-2 md:p-3 rounded-lg border border-border/50">
                    <span className="text-xs md:text-sm text-muted-foreground block font-light">
                      Diameter
                    </span>
                    <span className="font-semibold text-xs md:text-sm leading-normal">
                      {selectedPlanet.diameter}
                    </span>
                  </div>
                  <div className="bg-muted/20 p-2 md:p-3 rounded-lg border border-border/50">
                    <span className="text-xs md:text-sm text-muted-foreground block font-light">
                      Periode Revolusi
                    </span>
                    <span className="font-semibold text-xs md:text-sm leading-normal">
                      {selectedPlanet.orbitalPeriod}
                    </span>
                  </div>
                  <div className="bg-muted/20 p-2 md:p-3 rounded-lg border border-border/50">
                    <span className="text-xs md:text-sm text-muted-foreground block font-light">
                      Periode Rotasi
                    </span>
                    <span className="font-semibold text-xs md:text-sm leading-normal">
                      {selectedPlanet.rotationPeriod}
                    </span>
                  </div>
                  <div className="bg-muted/20 p-2 md:p-3 rounded-lg border border-border/50 col-span-2">
                    <span className="text-xs md:text-sm text-muted-foreground block font-light">
                      Suhu Rata-Rata
                    </span>
                    <span className="font-semibold text-xs md:text-sm leading-normal">
                      {selectedPlanet.temperature}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>

            {/* Footer */}
            {selectedPlanet.moons > 0 && (
              <CardFooter className="bg-muted/50 p-3 md:p-4.5 border-t border-border text-xs md:text-sm flex items-center justify-between py-3 md:py-4">
                <span>Jumlah Satelit Alami (Bulan):</span>
                <span className="font-semibold text-primary">
                  {selectedPlanet.moons}
                </span>
              </CardFooter>
            )}
          </Card>
        </div>
      )}

      <GuideOverlay
        isOpen={activeOverlay === "guide"}
        onClose={() => setActiveOverlay(null)}
      />
      <AboutOverlay
        isOpen={activeOverlay === "about"}
        onClose={() => setActiveOverlay(null)}
      />
      <DebugConsole />
    </>
  );
}
