import { XRDomOverlay } from "@react-three/xr";
import { useSpaceStore } from "@/lib/store";
import { hitTestMatrices } from "@/App";
import { xrStore } from "@/lib/xr-store";
import { Vector3, Quaternion } from "three";
import { Button } from "../ui/button";
import { useState, useMemo } from "react";
import { planetConfigs, moonData } from "@/lib/planet-data";
import { AlertCircle, CheckCircle, RotateCcw, X, Scan } from "lucide-react";
import { DebugConsole } from "../debug-console";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../ui/card";

const posHelper = new Vector3();
const quatHelper = new Quaternion();
const scaleHelper = new Vector3();

export function ARDomOverlay() {
  const arIsPlaced = useSpaceStore((state) => state.arIsPlaced);
  const arHasSurface = useSpaceStore((state) => state.arHasSurface);
  const arScale = useSpaceStore((state) => state.arScale);
  const arMode = useSpaceStore((state) => state.arMode);
  const xrSessionMode = useSpaceStore((state) => state.xrSessionMode);
  const selectedPlanetId = useSpaceStore((state) => state.selectedPlanetId);
  const setArIsPlaced = useSpaceStore((state) => state.setArIsPlaced);
  const setArScale = useSpaceStore((state) => state.setArScale);
  const setArPlacedPosition = useSpaceStore((state) => state.setArPlacedPosition);
  const setArPlacedQuaternion = useSpaceStore((state) => state.setArPlacedQuaternion);
  const resetArPlacement = useSpaceStore((state) => state.resetArPlacement);

  const [showInfo, setShowInfo] = useState(true);

  const selectedPlanet = useMemo(() => {
    if (!selectedPlanetId) return null;
    if (selectedPlanetId === "moon") return moonData;
    return planetConfigs.find((p) => p.id === selectedPlanetId)?.info || null;
  }, [selectedPlanetId]);

  const handlePlace = (e: React.MouseEvent) => {
    e.stopPropagation();
    const matrix = hitTestMatrices["none"];
    if (matrix) {
      matrix.decompose(posHelper, quatHelper, scaleHelper);
      setArPlacedPosition([posHelper.x, posHelper.y, posHelper.z]);
      setArPlacedQuaternion([quatHelper.x, quatHelper.y, quatHelper.z, quatHelper.w]);
      setArIsPlaced(true);
    }
  };

  const handleExit = (e: React.MouseEvent) => {
    e.stopPropagation();
    xrStore.getState().session?.end();
  };

  return (
    <XRDomOverlay>
      <div className="absolute inset-0 flex flex-col justify-between p-6 pointer-events-none select-none text-foreground font-sans">
        
        {/* Top Area: Bar + Alert Prompt (leaves center of screen clear for reticle) */}
        <div className="w-full flex flex-col gap-4 pointer-events-auto">
          <div className="w-full flex justify-between items-center">
            <div className={`bg-background/90 backdrop-blur-md px-3.5 py-1.5 rounded-full border flex items-center gap-2 shadow-lg ${
              xrSessionMode === "immersive-vr" ? "border-purple-500/30 text-purple-400" : "border-border"
            }`}>
              <Scan className={`size-4 animate-pulse ${xrSessionMode === "immersive-vr" ? "text-purple-400" : "text-cyan-400"}`} />
              <span className={`text-xs font-semibold tracking-wider ${xrSessionMode !== "immersive-vr" ? "text-cyan-400" : ""}`}>
                {xrSessionMode === "immersive-vr" ? "MODE VR" : "MODE AR"}
              </span>
            </div>
            
            <Button
              variant="outline"
              size="icon"
              className="rounded-full bg-background/90 backdrop-blur-md text-foreground border-border hover:bg-accent shadow-lg size-10 flex items-center justify-center"
              onClick={handleExit}
            >
              <X className="size-5" />
            </Button>
          </div>

          {!arIsPlaced && (
            <div className="w-full flex justify-center">
              <div className="w-full max-w-xs md:max-w-md bg-background/90 backdrop-blur-md border border-border rounded-2xl p-4 flex items-start gap-3 shadow-2xl animate-in fade-in slide-in-from-top-4 duration-300">
                {!arHasSurface ? (
                  <>
                    <AlertCircle className="size-5 text-amber-400 shrink-0 mt-0.5 animate-pulse" />
                    <div>
                      <h4 className="text-sm font-semibold">Memindai Ruangan</h4>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        Gerakkan kamera Anda secara perlahan ke arah lantai atau permukaan datar untuk mendeteksi area penempatan.
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <CheckCircle className="size-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-semibold">Permukaan Terdeteksi</h4>
                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        Arahkan lingkaran cyan ke permukaan datar yang diinginkan, lalu ketuk tombol <strong>Tempatkan Model</strong> di bawah.
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Empty spacer to keep viewport center completely clear for the cyan reticle */}
        <div className="flex-1" />

        {/* Bottom Bar: Action Buttons & Scale Slider */}
        <div className="w-full flex justify-center pointer-events-auto">
          <div className="flex flex-col items-center gap-3 w-full max-w-xs">
            
            {/* Planet Info Card in AR Mode (Only visible in planet AR mode) */}
            {arMode === "planet" && selectedPlanet && arIsPlaced && (
              <Card 
                className="w-full bg-background/90 backdrop-blur-md border border-border rounded-2xl shadow-2xl flex flex-col gap-2.5 animate-in slide-in-from-bottom duration-300 text-foreground py-0"
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
              >
                <CardHeader className="flex flex-row justify-between items-center border-b border-border pb-2 text-left pt-4 px-4 gap-2">
                  <div className="min-w-0">
                    <CardTitle className={`text-sm font-bold truncate leading-snug ${
                      xrSessionMode === "immersive-vr" ? "text-purple-400" : "text-cyan-400"
                    }`}>{selectedPlanet.name}</CardTitle>
                    <CardDescription className="text-[10px] text-muted-foreground italic truncate leading-snug">{selectedPlanet.scientificName} • {selectedPlanet.type}</CardDescription>
                  </div>
                  <Button
                    variant="outline"
                    size="xs"
                    className="h-5 px-2 text-[9px] bg-background border border-border text-foreground hover:bg-accent shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowInfo(!showInfo);
                    }}
                  >
                    {showInfo ? "Sembunyikan" : "Tampilkan Info"}
                  </Button>
                </CardHeader>
                
                {showInfo && (
                  <CardContent className="max-h-[22vh] overflow-y-auto space-y-3 pr-1 text-foreground/90 no-scrollbar text-left pb-4 pt-1 px-4">
                    <p className="text-xs leading-relaxed">{selectedPlanet.description}</p>
                    
                    <div className="grid grid-cols-2 gap-2 text-[10px] border-t border-border pt-2 font-mono">
                      <div className="bg-muted/30 p-1.5 rounded border border-border/50">
                        <span className="text-muted-foreground block font-light">Diameter</span>
                        <span className="font-semibold text-foreground">{selectedPlanet.diameter}</span>
                      </div>
                      <div className="bg-muted/30 p-1.5 rounded border border-border/50">
                        <span className="text-muted-foreground block font-light">Suhu</span>
                        <span className="font-semibold text-foreground">{selectedPlanet.temperature}</span>
                      </div>
                      <div className="bg-muted/30 p-1.5 rounded border border-border/50 col-span-2">
                        <span className="text-muted-foreground block font-light">Jarak Orbit</span>
                        <span className="font-semibold text-foreground">{selectedPlanet.distanceFromSun}</span>
                      </div>
                    </div>
                  </CardContent>
                )}
              </Card>
            )}
            
            {/* Model Scaling Slider (visible when scanning surface or placed) */}
            {(arHasSurface || arIsPlaced) && (
              <Card 
                className="w-full bg-background/90 backdrop-blur-md border border-border rounded-2xl p-3 flex flex-col gap-2 shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-300 text-foreground py-3"
                onPointerDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
              >
                <div className={`flex justify-between items-center text-[10px] font-bold tracking-wider ${
                  xrSessionMode === "immersive-vr" ? "text-purple-400" : "text-cyan-400"
                }`}>
                  <span>SKALA MODEL</span>
                  <span className={`px-2 py-0.5 rounded font-mono ${
                    xrSessionMode === "immersive-vr" ? "bg-purple-500/15 text-purple-300" : "bg-cyan-500/15 text-cyan-300"
                  }`}>
                    {Math.round(arScale * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.01"
                  max="100.0"
                  step="0.05"
                  value={arScale}
                  onChange={(e) => setArScale(parseFloat(e.target.value))}
                  className={`w-full h-1 bg-border rounded-lg appearance-none cursor-pointer focus:outline-none ${
                    xrSessionMode === "immersive-vr" ? "accent-purple-400" : "accent-cyan-400"
                  }`}
                />
              </Card>
            )}

            {arHasSurface && !arIsPlaced && (
              <Button
                onClick={handlePlace}
                className="w-full py-6 text-sm font-bold tracking-wider uppercase rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-500/20 hover:shadow-cyan-400/40 transform active:scale-95 transition-all duration-200 flex items-center justify-center"
              >
                Tempatkan Model
              </Button>
            )}

            {arIsPlaced && (
              <Button
                onClick={(e) => {
                  e.stopPropagation();
                  resetArPlacement();
                }}
                variant="outline"
                className="w-full py-6 text-sm font-bold tracking-wider uppercase rounded-2xl bg-background/95 hover:bg-accent text-foreground border border-border shadow-lg transform active:scale-95 transition-all duration-200 flex items-center justify-center gap-2"
              >
                <RotateCcw className="size-4" />
                Atur Ulang Posisi
              </Button>
            )}
          </div>
        </div>
        
      </div>
      <DebugConsole />
    </XRDomOverlay>
  );
}
