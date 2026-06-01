"use client";

import { MarsMap } from "@/assets/textures";
import type { ModelProps } from "@/types/planet";
import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Group, Mesh } from "three";
import { useSpaceStore, getSpeedMultiplier } from "@/lib/store";

export function MarsModel({ scale, position }: ModelProps) {
  const modelRef = useRef<Mesh>(null!);
  const groupRef = useRef<Group>(null!);

  const speedMultiplier = useSpaceStore((state) => getSpeedMultiplier(state.timeSpeedOption));
  const isPaused = useSpaceStore((state) => state.isPaused);

  const [modelMap] = useTexture([MarsMap]);

  useFrame((_state, delta) => {
    if (isPaused) return;
    // Mars axial rotation (similar to Earth, period ~24.6 hours)
    modelRef.current.rotation.y += delta * 1.0 * 0.5 * speedMultiplier;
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
