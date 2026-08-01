import { useEffect, useRef } from "react";
import { useThree } from "@react-three/fiber";
import { Vector3 } from "three";
import { useSpaceStore } from "@/lib/store";

// Module-scoped reusable Vector3 helpers to eliminate per-touch-event garbage creation
const forwardHelper = new Vector3();
const rightHelper = new Vector3();
const deltaPosHelper = new Vector3();
const currentPosHelper = new Vector3();

export function ARGestureController() {
  const { camera } = useThree();
  const arIsPlaced = useSpaceStore((state) => state.arIsPlaced);
  const arScale = useSpaceStore((state) => state.arScale);
  const setArScale = useSpaceStore((state) => state.setArScale);
  const arPlacedPosition = useSpaceStore((state) => state.arPlacedPosition);
  const setArPlacedPosition = useSpaceStore((state) => state.setArPlacedPosition);

  // Keep references to current state values to avoid recreating listeners on every state change
  const stateRef = useRef({ arIsPlaced, arScale, arPlacedPosition });
  useEffect(() => {
    stateRef.current = { arIsPlaced, arScale, arPlacedPosition };
  }, [arIsPlaced, arScale, arPlacedPosition]);

  // Touch tracking refs
  const initialTouchDistance = useRef<number | null>(null);
  const initialScale = useRef<number>(1.0);
  const lastTouchPos = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!arIsPlaced) return; // Only enable drag & pinch gestures when the model is placed

    const handleTouchStart = (e: TouchEvent) => {
      // Check if we are touching a slider or interactive button first
      const target = e.target as HTMLElement;
      if (target && (target.closest("button") || target.closest("input[type='range']"))) {
        return; // Let the DOM overlay handle button/slider events
      }

      if (e.touches.length === 1) {
        // Single touch for dragging
        lastTouchPos.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
        };
      } else if (e.touches.length === 2) {
        // Double touch for pinch-to-scale
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        initialTouchDistance.current = Math.sqrt(dx * dx + dy * dy);
        initialScale.current = stateRef.current.arScale;
        lastTouchPos.current = null; // Clear drag touch
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!stateRef.current.arIsPlaced) return;

      const target = e.target as HTMLElement;
      if (target && (target.closest("button") || target.closest("input[type='range']"))) {
        return; // Bypass gesture move on sliders/buttons
      }

      if (e.touches.length === 1 && lastTouchPos.current) {
        // Drag gesture: Move model on XZ surface
        const touch = e.touches[0];
        const dx = touch.clientX - lastTouchPos.current.x;
        const dy = touch.clientY - lastTouchPos.current.y;

        // Sensitivity factor to translate screen pixels to 3D world meters
        const sensitivity = 0.0035; 

        // Get camera direction projected onto XZ plane using reusable helpers
        forwardHelper.set(0, 0, -1).applyQuaternion(camera.quaternion);
        forwardHelper.y = 0;
        forwardHelper.normalize();

        rightHelper.set(1, 0, 0).applyQuaternion(camera.quaternion);
        rightHelper.y = 0;
        rightHelper.normalize();

        // Calculate delta position
        deltaPosHelper
          .set(0, 0, 0)
          .addScaledVector(rightHelper, dx * sensitivity)
          .addScaledVector(forwardHelper, -dy * sensitivity);

        // Get current position or use default
        if (stateRef.current.arPlacedPosition) {
          currentPosHelper.fromArray(stateRef.current.arPlacedPosition);
        } else {
          currentPosHelper.set(0, 0, 0);
        }

        currentPosHelper.add(deltaPosHelper);
        setArPlacedPosition([currentPosHelper.x, currentPosHelper.y, currentPosHelper.z]);

        lastTouchPos.current = { x: touch.clientX, y: touch.clientY };
      } else if (e.touches.length === 2 && initialTouchDistance.current) {
        // Pinch gesture: Scale model
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (initialTouchDistance.current > 0) {
          const ratio = distance / initialTouchDistance.current;
          const newScale = Math.min(Math.max(initialScale.current * ratio, 0.01), 100.0);
          setArScale(newScale);
        }
      }
    };

    const handleTouchEnd = () => {
      initialTouchDistance.current = null;
      lastTouchPos.current = null;
    };

    window.addEventListener("touchstart", handleTouchStart, { passive: false });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd);
    window.addEventListener("touchcancel", handleTouchEnd);

    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", handleTouchEnd);
    };
  }, [arIsPlaced, camera, setArScale, setArPlacedPosition]);

  return null;
}
