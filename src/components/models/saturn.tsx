"use client";

import { SaturnMap, SaturnRingMap } from "@/assets/textures";
import type { ModelProps } from "@/types/planet";
import { useTexture } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, Mesh } from "three";
import { useSpaceStore, getSpeedMultiplier } from "@/lib/store";

interface PolarRingProps {
  innerRadius: number;
  outerRadius: number;
  thetaSegments?: number;
}

function PolarRingGeometry({ innerRadius, outerRadius, thetaSegments = 64 }: PolarRingProps) {
  const geometry = useMemo(() => {
    const geo = new BufferGeometry();
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= thetaSegments; i++) {
      const angle = (i / thetaSegments) * Math.PI * 2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      // Inner vertex in X-Z plane (orbit plane)
      positions.push(cos * innerRadius, 0, sin * innerRadius);
      uvs.push(0, i / thetaSegments);

      // Outer vertex in X-Z plane (orbit plane)
      positions.push(cos * outerRadius, 0, sin * outerRadius);
      uvs.push(1, i / thetaSegments);
    }

    for (let i = 0; i < thetaSegments; i++) {
      const next = i + 1;
      const ip1 = i * 2;
      const ip2 = i * 2 + 1;
      const ip3 = next * 2;
      const ip4 = next * 2 + 1;

      // Triangle 1: inner, outer, next inner
      indices.push(ip1, ip2, ip3);
      // Triangle 2: outer, next outer, next inner
      indices.push(ip2, ip4, ip3);
    }

    geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    return geo;
  }, [innerRadius, outerRadius, thetaSegments]);

  // Clean up GPU buffer allocation on unmount/re-memoization
  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return <primitive object={geometry} attach="geometry" />;
}

export function SaturnModel({ scale, position }: ModelProps) {
  const modelRef = useRef<Mesh>(null!);
  const groupRef = useRef<Group>(null!);

  const speedMultiplier = useSpaceStore((state) => getSpeedMultiplier(state.timeSpeedOption));
  const isPaused = useSpaceStore((state) => state.isPaused);

  const [modelMap, ringMap] = useTexture([SaturnMap, SaturnRingMap]);

  useFrame((_state, delta) => {
    if (isPaused) return;
    // Saturn axial rotation (fast spin, period ~10.7 hours)
    modelRef.current.rotation.y += delta * 16.24 * 0.5 * speedMultiplier;
  });

  return (
    <group ref={groupRef} scale={scale} position={position}>
      {/* Planet Sphere */}
      <mesh ref={modelRef} castShadow receiveShadow>
        <sphereGeometry args={[1, 64, 64]} />
        <meshPhongMaterial map={modelMap} />
      </mesh>

      {/* Planetary Ring using Polar UV Mapping */}
      <mesh castShadow receiveShadow>
        <PolarRingGeometry innerRadius={1.3} outerRadius={2.3} />
        <meshBasicMaterial
          map={ringMap}
          transparent
          side={DoubleSide}
          opacity={0.9}
        />
      </mesh>
    </group>
  );
}
