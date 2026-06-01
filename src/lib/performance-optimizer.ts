/**
 * Performance optimizer for adaptive rendering
 */

export type QualityTier = "low" | "mid" | "high";

export interface QualitySettings {
  pixelRatio: number;
  shadows: boolean;
  antialias: boolean;
  particleCount: number;
  asteroidCount: number;
  textureQuality: "1k" | "2k";
  powerPreference: WebGLPowerPreference;
  maxLights: number;
  enablePostProcessing: boolean;
  sphereSegments: number;
  shadowMapSize: number;
}

export interface DeviceCapabilities {
  isMobile: boolean;
  isLowEnd: boolean;
  devicePixelRatio: number;
  hardwareConcurrency: number;
  deviceMemory: number;
  gpuTier: QualityTier;
  gpuRenderer: string;
  supportsWebGL2: boolean;
}

// ── GPU keyword lists ──────────────────────────────────────────────────────

const LOW_TIER_GPUS = [
  "swiftshader",
  "llvmpipe",
  "softpipe",
  "virtualbox",
  "mesa",
  "mali-4",
  "mali-3",
  "adreno 3",
  "adreno 4",
  "powervr sgx",
];

const MID_TIER_GPUS = [
  "mali-g",
  "mali-t",
  "adreno 5",
  "adreno 6",
  "intel iris",
  "intel hd",
  "intel uhd",
  "apple gpu",
  "apple m",
];

// ── Device capability detection ────────────────────────────────────────────

/**
 * Detects device capabilities. Result is memoized at module level so
 * the WebGL canvas is only created once across the entire session.
 */
let _cachedCapabilities: DeviceCapabilities | null = null;

export const getDeviceCapabilities = (): DeviceCapabilities => {
  if (_cachedCapabilities) return _cachedCapabilities;

  // SSR-safe fallback — conservative (mid-tier) so server-rendered HTML
  // doesn't assume a high-end GPU and ship heavy settings to a slow device.
  if (typeof window === "undefined") {
    return {
      isMobile: false,
      isLowEnd: false,
      devicePixelRatio: 1,
      hardwareConcurrency: 2,
      deviceMemory: 2, // conservative: assume low memory on server
      gpuTier: "mid",
      gpuRenderer: "",
      supportsWebGL2: false,
    };
  }

  // Mobile: use pointer coarse + UA string — avoids false positives from
  // small browser windows on desktop.
  const isMobile =
    window.matchMedia("(pointer: coarse)").matches ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  const devicePixelRatio = Math.min(window.devicePixelRatio || 1, 3);
  const hardwareConcurrency = navigator.hardwareConcurrency || 2;
  // deviceMemory is Chrome-only (non-standard). Default to 2 (conservative).
  const deviceMemory =
    (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 2;

  let gpuRenderer = "";
  let gpuTier: QualityTier = "high";
  let supportsWebGL2 = false;

  try {
    const canvas = document.createElement("canvas");

    // Prefer WebGL2, fall back to WebGL1
    const gl =
      (canvas.getContext("webgl2") as WebGL2RenderingContext | null) ??
      (canvas.getContext("webgl") as WebGLRenderingContext | null);

    if (gl) {
      supportsWebGL2 = !!canvas.getContext("webgl2");

      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      if (debugInfo) {
        gpuRenderer = (
          gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) as string
        ).toLowerCase();
      }

      if (LOW_TIER_GPUS.some((g) => gpuRenderer.includes(g))) {
        gpuTier = "low";
      } else if (MID_TIER_GPUS.some((g) => gpuRenderer.includes(g))) {
        gpuTier = "mid";
      }

      // Clean up: lose context first, then remove canvas from memory
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }

    // Explicitly remove canvas so GC can collect it
    canvas.width = 0;
    canvas.height = 0;
  } catch (e) {
    console.warn("[performance-optimizer] WebGL detection failed:", e);
  }

  const isLowEnd =
    gpuTier === "low" || hardwareConcurrency <= 2 || deviceMemory <= 1;

  _cachedCapabilities = {
    isMobile,
    isLowEnd,
    devicePixelRatio,
    hardwareConcurrency,
    deviceMemory,
    gpuTier,
    gpuRenderer,
    supportsWebGL2,
  };

  return _cachedCapabilities;
};

// ── Quality tier presets ───────────────────────────────────────────────────

const QUALITY_TIERS: Record<QualityTier, QualitySettings> = {
  low: {
    pixelRatio: 1,
    shadows: false,
    antialias: false,
    particleCount: 300,
    asteroidCount: 150,
    textureQuality: "1k",
    powerPreference: "low-power",
    maxLights: 1,
    enablePostProcessing: false,
    sphereSegments: 16,
    shadowMapSize: 512,
  },
  mid: {
    pixelRatio: 1.5,
    shadows: false,
    antialias: true,
    particleCount: 600,
    asteroidCount: 350,
    textureQuality: "2k",
    powerPreference: "default",
    maxLights: 2,
    enablePostProcessing: false,
    sphereSegments: 24,
    shadowMapSize: 1024,
  },
  high: {
    pixelRatio: 2,
    shadows: true,
    antialias: true,
    particleCount: 1500,
    asteroidCount: 800,
    textureQuality: "2k",
    powerPreference: "high-performance",
    maxLights: 3,
    enablePostProcessing: true,
    sphereSegments: 32,
    shadowMapSize: 2048,
  },
};

// ── getOptimalSettings ─────────────────────────────────────────────────────

/** Also memoized at module level — safe to call in useMemo with [] deps. */
let _cachedSettings: ReturnType<typeof _computeSettings> | null = null;

function _computeSettings() {
  const capabilities = getDeviceCapabilities();

  let tier: QualityTier;
  if (capabilities.isLowEnd) {
    tier = "low";
  } else if (capabilities.isMobile || capabilities.gpuTier === "mid") {
    tier = "mid";
  } else {
    tier = "high";
  }

  const settings = { ...QUALITY_TIERS[tier] };

  // Never exceed the physical display's pixel ratio
  settings.pixelRatio = Math.min(
    settings.pixelRatio,
    capabilities.devicePixelRatio,
  );

  // On mobile, cap pixelRatio further to save fill-rate
  if (capabilities.isMobile) {
    settings.pixelRatio = Math.min(settings.pixelRatio, 1.5);
  }

  return { ...settings, tier, capabilities };
}

export const getOptimalSettings = () => {
  if (!_cachedSettings) _cachedSettings = _computeSettings();
  return _cachedSettings;
};

// ── FPSMonitor ─────────────────────────────────────────────────────────────

interface FPSMonitorOptions {
  /** FPS threshold below which onDowngrade fires. Default: 45 */
  targetFPS?: number;
  /** Number of frames to average. Default: 60 */
  sampleSize?: number;
  onDowngrade?: (fps: number) => void;
  onUpgrade?: (fps: number) => void;
}

/**
 * Tracks frame rate and calls onDowngrade / onUpgrade when sustained FPS
 * drifts outside acceptable bounds.
 *
 * Usage inside useFrame:
 *   monitor.tick(performance.now())   ← pass ms timestamp
 */
export class FPSMonitor {
  private targetFPS: number;
  private sampleSize: number;
  // Store raw frame durations in milliseconds
  private frameDurationsMs: number[] = [];
  private lastTimestamp: number = 0;
  // Frames to wait before re-evaluating after a tier change
  private cooldownFrames: number = 0;
  private onDowngrade?: (fps: number) => void;
  private onUpgrade?: (fps: number) => void;

  constructor({
    targetFPS = 45,
    sampleSize = 60,
    onDowngrade,
    onUpgrade,
  }: FPSMonitorOptions = {}) {
    this.targetFPS = targetFPS;
    this.sampleSize = sampleSize;
    this.onDowngrade = onDowngrade;
    this.onUpgrade = onUpgrade;
  }

  /**
   * Call once per frame with `performance.now()` (milliseconds).
   * Compatible with useFrame: `useFrame(() => monitor.tick(performance.now()))`.
   */
  tick(nowMs: number) {
    if (this.lastTimestamp > 0) {
      const deltaMs = nowMs - this.lastTimestamp;
      // Clamp: ignore stalls > 500 ms (tab switched, etc.)
      if (deltaMs > 0 && deltaMs < 500) {
        this.frameDurationsMs.push(deltaMs);
        if (this.frameDurationsMs.length > this.sampleSize) {
          this.frameDurationsMs.shift();
        }
      }
    }
    this.lastTimestamp = nowMs;

    if (this.cooldownFrames > 0) {
      this.cooldownFrames--;
      return;
    }

    if (this.frameDurationsMs.length >= this.sampleSize) {
      const avgFPS = this.getAverageFPS();

      if (avgFPS < this.targetFPS * 0.75 && this.onDowngrade) {
        this.onDowngrade(avgFPS);
        this.cooldownFrames = 180;
        this.frameDurationsMs = [];
      } else if (avgFPS > this.targetFPS * 1.3 && this.onUpgrade) {
        this.onUpgrade(avgFPS);
        this.cooldownFrames = 300;
        this.frameDurationsMs = [];
      }
    }
  }

  /** Returns average FPS from the current sample window. 0 if not enough data. */
  getAverageFPS(): number {
    if (this.frameDurationsMs.length < 10) return 0;
    const avgMs =
      this.frameDurationsMs.reduce((a, b) => a + b, 0) /
      this.frameDurationsMs.length;
    // avgMs is in milliseconds → FPS = 1000 / avgMs
    return avgMs > 0 ? 1000 / avgMs : 0;
  }

  reset() {
    this.frameDurationsMs = [];
    this.lastTimestamp = 0;
    this.cooldownFrames = 0;
  }
}
