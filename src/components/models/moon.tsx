"use client";

import { MoonMap } from "@/assets/textures";
import type { ModelProps } from "@/types/planet";
import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Group, Mesh } from "three";
import { useSpaceStore, getSpeedMultiplier } from "@/lib/store";

export function MoonModel({ scale, position }: ModelProps) {
  const modelRef = useRef<Mesh>(null!);
  const groupRef = useRef<Group>(null!);
  const angleRef = useRef(0);

  const speedMultiplier = useSpaceStore((state) => getSpeedMultiplier(state.timeSpeedOption));
  const isPaused = useSpaceStore((state) => state.isPaused);

  const [modelMap] = useTexture([MoonMap]);

  useFrame((_state, delta) => {
    if (isPaused) return;
    // Moon orbit angle around Earth (synchronized with 1.5 orbit speed coefficient)
    angleRef.current += delta * 1.5 * speedMultiplier;
    // Moon axial rotation is tidally locked to Earth
    modelRef.current.rotation.y = -angleRef.current + Math.PI;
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
