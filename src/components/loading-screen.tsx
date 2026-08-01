"use client";

import { useState, useEffect } from "react";
import * as textures from "@/assets/textures";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Sparkles, Globe } from "lucide-react";

interface LoadingScreenProps {
  onStart: () => void;
}

export function LoadingScreen({ onStart }: LoadingScreenProps) {
  const [progress, setProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeText, setActiveText] = useState("Menghubungkan ke Kosmos...");

  useEffect(() => {
    const assetUrls = Object.values(textures).filter(
      (url) => typeof url === "string",
    );
    const total = assetUrls.length;
    let loadedCount = 0;

    const loadingTexts = [
      "Menghubungkan ke Kosmos...",
      "Memetakan Orbit Planet...",
      "Memuat Tekstur Permukaan...",
      "Menyelaraskan Sistem Tata Surya...",
      "Mempersiapkan Ruang AR...",
      "Kosmos Siap Dijelajahi!",
    ];

    const preloadAssets = async () => {
      try {
        const cache = await caches.open("solar-system-assets-v1");

        await Promise.all(
          assetUrls.map(async (url) => {
            try {
              // Update text periodically based on progress
              const textIndex = Math.min(
                Math.floor((loadedCount / (total || 1)) * loadingTexts.length),
                loadingTexts.length - 1,
              );
              setActiveText(loadingTexts[textIndex]);

              // Check if URL is in cache
              const cachedResponse = await cache.match(url);
              if (cachedResponse) {
                loadedCount++;
                setProgress(Math.round((loadedCount / total) * 100));
                return;
              }

              // Fetch and cache it
              const response = await fetch(url);
              if (response.ok) {
                await cache.put(url, response.clone());
              }

              // Load image to decode it in the browser
              await new Promise<void>((resolve) => {
                const img = new Image();
                img.src = url;
                img.onload = () => resolve();
                img.onerror = () => resolve();
              });

              loadedCount++;
              setProgress(Math.round((loadedCount / total) * 100));
            } catch (err) {
              console.error("Failed to preload asset:", url, err);
              loadedCount++;
              setProgress(Math.round((loadedCount / total) * 100));
            }
          }),
        );

        setIsLoaded(true);
        setActiveText("Kosmos Siap Dijelajahi!");
      } catch (e) {
        console.error("Preloading with Cache API failed:", e);
        // Fallback progress bar simulation to ensure the app is never blocked
        let currentProgress = 0;
        const interval = setInterval(() => {
          currentProgress += 5;
          setProgress(Math.min(currentProgress, 100));

          const textIndex = Math.min(
            Math.floor((currentProgress / 100) * loadingTexts.length),
            loadingTexts.length - 1,
          );
          setActiveText(loadingTexts[textIndex]);

          if (currentProgress >= 100) {
            clearInterval(interval);
            setIsLoaded(true);
            setActiveText("Kosmos Siap!");
          }
        }, 80);
      }
    };

    preloadAssets();
  }, []);

  return (
    <div className="relative h-full w-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-950 via-slate-900 to-black flex flex-col items-center justify-center text-white overflow-hidden font-sans select-none">
      {/* Decorative Orbits in Background */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full border border-dashed border-cyan-500/35 animate-[spin_60s_linear_infinite]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full border border-cyan-500/20 animate-[spin_90s_linear_infinite_reverse]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full border border-indigo-500/15 animate-[spin_120s_linear_infinite]" />
      </div>

      {/* Glassmorphic Container Card */}
      <Card className="z-10 w-11/12 max-w-lg p-8 md:p-12 rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 shadow-2xl flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-700 py-8 md:py-12 px-8 md:px-12 gap-0 ring-0">
        {/* Pulsing Planet Logo */}
        <div className="relative flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-600 shadow-[0_0_40px_rgba(6,182,212,0.4)] mb-8 animate-pulse">
          <Globe className="size-10 text-white animate-[spin_20s_linear_infinite]" />
          <Sparkles className="absolute -top-1 -right-1 size-5 text-yellow-300 animate-bounce" />
        </div>

        {/* Title */}
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-wider bg-gradient-to-r from-cyan-300 via-blue-400 to-indigo-400 bg-clip-text text-transparent drop-shadow-[0_2px_10px_rgba(6,182,212,0.25)]">
          SOLAR SYSTEM EDU
        </h1>

        {/* Description */}
        <p className="text-sm md:text-base text-slate-400 font-light mt-3 tracking-wide leading-relaxed">
          Jelajahi keajaiban tata surya dalam visual 3D interaktif dan Augmented
          Reality
        </p>

        {/* Progress Bar & Status */}
        <div className="w-full mt-10 space-y-4">
          <div className="flex justify-between items-center text-xs font-semibold tracking-wide text-slate-400">
            <span className="animate-pulse">{activeText}</span>
            <span className="font-mono text-cyan-400">{progress}%</span>
          </div>

          <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-white/5 p-[1px]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-600 shadow-[0_0_10px_rgba(6,182,212,0.5)] transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Start button */}
        <div className="mt-10 w-full">
          <Button
            onClick={onStart}
            disabled={!isLoaded}
            className={`w-full py-7 text-base font-bold tracking-widest uppercase rounded-2xl transition-all duration-300 transform active:scale-95 shadow-lg ${
              isLoaded
                ? "bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 hover:shadow-cyan-500/30 text-white cursor-pointer hover:-translate-y-0.5"
                : "bg-slate-800 text-slate-500 border border-slate-700/50 cursor-not-allowed opacity-50"
            }`}
          >
            {isLoaded ? "Mulai Penjelajahan" : "Mengunduh Aset..."}
          </Button>
        </div>

        {/* Footer info */}
        <div className="mt-8 text-[10px] text-slate-500 uppercase tracking-widest font-mono">
          Powered by WebXR & Three.js
        </div>
      </Card>
    </div>
  );
}
