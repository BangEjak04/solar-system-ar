"use client";

import { JupiterMap } from "@/assets/textures";
import type { ModelProps } from "@/types/planet";
import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Group, Mesh } from "three";
import { useSpaceStore, getSpeedMultiplier } from "@/lib/store";

export function JupiterModel({ scale, position }: ModelProps) {
  const modelRef = useRef<Mesh>(null!);
  const groupRef = useRef<Group>(null!);

  const speedMultiplier = useSpaceStore((state) => getSpeedMultiplier(state.timeSpeedOption));
  const isPaused = useSpaceStore((state) => state.isPaused);

  const [modelMap] = useTexture([JupiterMap]);

  useFrame((_state, delta) => {
    if (isPaused) return;
    // Jupiter axial rotation (very fast, period ~9.9 hours)
    modelRef.current.rotation.y += delta * 17.74 * 0.5 * speedMultiplier;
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
