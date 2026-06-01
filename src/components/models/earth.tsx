"use client";

import { EarthDayMap } from "@/assets/textures";
import type { ModelProps } from "@/types/planet";
import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Group, Mesh } from "three";
import { useSpaceStore } from "@/lib/store";

export function EarthModel({ scale, position, rotationSpeed = 1 }: ModelProps) {
  const modelRef = useRef<Mesh>(null!);
  const groupRef = useRef<Group>(null!);

  const timeSpeedOption = useSpaceStore((state) => state.timeSpeedOption);
  const isPaused = useSpaceStore((state) => state.isPaused);

  const speedMultiplier = useMemo(() => {
    switch (timeSpeedOption) {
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
  }, [timeSpeedOption]);

  const [modelMap] = useTexture([EarthDayMap]);

  useFrame((_state, delta) => {
    if (isPaused) return;
    // Earth rotates on its axis (proportional to time settings)
    modelRef.current.rotation.y += delta * rotationSpeed * 0.5 * speedMultiplier;
  });

  return (
    <group ref={groupRef} scale={scale} position={position}>
      <mesh ref={modelRef} castShadow receiveShadow>
        <sphereGeometry args={[1, 64, 64]} />
        <meshPhongMaterial map={modelMap} />
      </mesh>
    </group>
  );
}
