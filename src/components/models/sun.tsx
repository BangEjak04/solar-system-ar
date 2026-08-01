"use client";

import { SunMap } from "@/assets/textures";
import type { ModelProps } from "@/types/planet";
import { createGlowTexture } from "@/lib/glow-texture";
import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, Color, DoubleSide, Group, Mesh, Sprite, MeshBasicMaterial } from "three";
import { useSpaceStore, getSpeedMultiplier } from "@/lib/store";

const INNER_CORONA_COLOR: Color = new Color(0xffa500);
const OUTER_CORONA_COLOR: Color = new Color(0xff6600);
const SPRITE_CORONA_COLOR: Color = new Color(0xffcc88);
const POINT_LIGHT_COLOR: Color = new Color(0xffee99);
const AMBIENT_LIGHT_COLOR: Color = new Color(0x111122);

export function SunModel({ scale, position }: ModelProps) {
  const modelRef = useRef<Mesh>(null!);
  const groupRef = useRef<Group>(null!);
  const innerCoronaRef = useRef<Mesh>(null!);
  const outerCoronaRef = useRef<Mesh>(null!);
  const spriteCoronaRef = useRef<Sprite>(null!);

  const speedMultiplier = useSpaceStore((state) => getSpeedMultiplier(state.timeSpeedOption));
  const isAR = useSpaceStore((state) => state.arMode !== null);
  const isPaused = useSpaceStore((state) => state.isPaused);

  const [modelMap] = useTexture([SunMap]);
  const glowTexture = useMemo(() => createGlowTexture({ size: 512 }), []);

  useFrame((state, delta) => {
    if (isPaused) return;
    if (modelRef.current) {
      // Sun rotates slowly on its axis
      modelRef.current.rotation.y += delta * 0.135 * speedMultiplier;
    }

    const t = state.clock.elapsedTime;
    const s08 = Math.sin(t * 0.8);

    if (spriteCoronaRef.current) {
      spriteCoronaRef.current.material.opacity = (0.7 + s08 * 0.2) * 0.45;
    }
    if (innerCoronaRef.current) {
      (innerCoronaRef.current.material as MeshBasicMaterial).opacity = 0.18 + Math.sin(t * 1.2) * 0.06;
    }
    if (outerCoronaRef.current) {
      (outerCoronaRef.current.material as MeshBasicMaterial).opacity = 0.09 + Math.sin(t * 0.6) * 0.03;
    }
  });

  return (
    <group ref={groupRef} scale={scale} position={position}>
      {/* Sun Model */}
      <mesh ref={modelRef}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial map={modelMap} />
      </mesh>

      {/* Inner Corona Glow (Mesh sphere with Additive Blending) */}
      <mesh ref={innerCoronaRef} raycast={() => null}>
        <sphereGeometry args={[1.04, 32, 32]} />
        <meshBasicMaterial
          blending={AdditiveBlending}
          color={INNER_CORONA_COLOR}
          depthWrite={false}
          opacity={0.18}
          transparent
          side={DoubleSide}
        />
      </mesh>

      {/* Outer Corona Glow (Mesh sphere with Additive Blending) */}
      <mesh ref={outerCoronaRef} raycast={() => null}>
        <sphereGeometry args={[1.15, 32, 32]} />
        <meshBasicMaterial
          blending={AdditiveBlending}
          color={OUTER_CORONA_COLOR}
          depthWrite={false}
          opacity={0.09}
          transparent
          side={DoubleSide}
        />
      </mesh>

      {/* Sprite Corona (2D Camera-facing billboard glow) */}
      <sprite ref={spriteCoronaRef} scale={[3, 3, 1]} raycast={() => null}>
        <spriteMaterial
          blending={AdditiveBlending}
          color={SPRITE_CORONA_COLOR}
          depthWrite={false}
          map={glowTexture}
          opacity={0.45}
          transparent
        />
      </sprite>

      <pointLight
        castShadow={!isAR}
        color={POINT_LIGHT_COLOR}
        distance={500}
        decay={1.2}
        intensity={600}
        shadow-bias={-0.0005}
        shadow-camera-far={400}
        shadow-camera-near={0.5}
        shadow-mapSize-height={1024}
        shadow-mapSize-width={1024}
      />
      <ambientLight color={AMBIENT_LIGHT_COLOR} intensity={0.15} />
    </group>
  );
}
