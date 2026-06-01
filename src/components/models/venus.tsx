"use client";

import { VenusAtmosphereMap, VenusSurfaceMap } from "@/assets/textures";
import type { ModelProps } from "@/types/planet";
import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Group, Mesh } from "three";
import { useSpaceStore, getSpeedMultiplier } from "@/lib/store";

export function VenusModel({ scale, position }: ModelProps) {
  const modelRef = useRef<Mesh>(null!);
  const atmosphereRef = useRef<Mesh>(null!);
  const groupRef = useRef<Group>(null!);

  const speedMultiplier = useSpaceStore((state) => getSpeedMultiplier(state.timeSpeedOption));
  const isPaused = useSpaceStore((state) => state.isPaused);

  const [modelMap, atmosphereMap] = useTexture([
    VenusSurfaceMap,
    VenusAtmosphereMap,
  ]);

  useFrame((_state, delta) => {
    if (isPaused) return;
    const rotSpeed = -0.004 * 0.5 * speedMultiplier;
    // Venus rotates in retrograde (backward, period ~243 Earth days)
    modelRef.current.rotation.y += delta * rotSpeed;
    if (atmosphereRef.current) {
      atmosphereRef.current.rotation.y += delta * rotSpeed * 1.25;
    }
  });

  return (
    <group ref={groupRef} scale={scale} position={position}>
      {/* Venus Surface */}
      <mesh ref={modelRef} castShadow receiveShadow>
        <sphereGeometry args={[1, 64, 64]} />
        <meshPhongMaterial map={modelMap} />
      </mesh>
      {/* Venus Atmosphere */}
      <mesh ref={atmosphereRef} castShadow receiveShadow>
        <sphereGeometry args={[1.03, 64, 64]} />
        <meshBasicMaterial map={atmosphereMap} transparent opacity={0.4} />
      </mesh>
    </group>
  );
}
