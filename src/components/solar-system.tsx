"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  DoubleSide,
  Group,
  Mesh,
  Vector3,
  InstancedMesh,
  Object3D,
} from "three";
import { Line, Stars, OrbitControls, Text } from "@react-three/drei";
import { planetConfigs, moonData } from "@/lib/planet-data";
import { useSpaceStore, getSpeedMultiplier } from "@/lib/store";
import { MoonModel } from "@/components/models/moon";
import type { PlanetData } from "@/types/planet";
import { xrStore } from "@/lib/xr-store";

// Reusable Vector3 helpers for per-frame animation loops (prevents Garbage Collection micro-stutters)
const targetPosHelper = new Vector3();
const oldTargetHelper = new Vector3();
const deltaTargetHelper = new Vector3();
const dirHelper = new Vector3();
const desiredCamPosHelper = new Vector3();
const originHelper = new Vector3(0, 0, 0);

interface OrbitLineProps {
  radius: number;
  color: string;
}

function OrbitLine({ radius, color }: OrbitLineProps) {
  const points = useMemo(() => {
    const pts: Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const angle = (i / 128) * Math.PI * 2;
      pts.push(
        new Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius),
      );
    }
    return pts;
  }, [radius]);

  return (
    <Line
      points={points}
      color={color}
      lineWidth={1.2}
      opacity={0.25}
      transparent
    />
  );
}

// Camera-facing white hover ring
interface HoverRingProps {
  size: number;
}

function HoverRing({ size }: HoverRingProps) {
  const ringRef = useRef<Mesh>(null!);

  useFrame((state) => {
    if (ringRef.current) {
      ringRef.current.lookAt(state.camera.position);
    }
  });

  return (
    <mesh ref={ringRef}>
      <ringGeometry args={[size * 1.2, size * 1.26, 64]} />
      <meshBasicMaterial
        color="#ffffff"
        side={DoubleSide}
        transparent
        opacity={0.6}
      />
    </mesh>
  );
}

interface BeltProps {
  innerRadius: number;
  outerRadius: number;
  count: number;
  color: string;
  speedCoeff: number;
  sizeRange: [number, number];
  ySpread: number;
}

function generateAsteroidsData(
  innerRadius: number,
  outerRadius: number,
  count: number,
  speedCoeff: number,
  sizeRange: [number, number],
  ySpread: number,
  seed: number,
) {
  const data = [];
  let s = seed;

  // Seeded random number generator (LCG)
  const nextRand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  for (let i = 0; i < count; i++) {
    const radius = innerRadius + nextRand() * (outerRadius - innerRadius);
    const angle = nextRand() * Math.PI * 2;
    const y = (nextRand() - 0.5) * ySpread;
    const speed = (0.8 + nextRand() * 0.4) * speedCoeff;
    const scale = sizeRange[0] + nextRand() * (sizeRange[1] - sizeRange[0]);

    const rotX = nextRand() * Math.PI;
    const rotY = nextRand() * Math.PI;
    const rotZ = nextRand() * Math.PI;
    const spinSpeed = (nextRand() - 0.5) * 2.0;

    const scaleX = scale * (0.8 + nextRand() * 0.4);
    const scaleY = scale * (0.8 + nextRand() * 0.4);
    const scaleZ = scale * (0.8 + nextRand() * 0.4);

    data.push({
      radius,
      angle,
      y,
      speed,
      scaleX,
      scaleY,
      scaleZ,
      rotX,
      rotY,
      rotZ,
      spinSpeed,
    });
  }
  return data;
}

function AsteroidBelt({
  innerRadius,
  outerRadius,
  count,
  color,
  speedCoeff,
  sizeRange,
  ySpread,
}: BeltProps) {
  const meshRef = useRef<InstancedMesh>(null!);
  const isPaused = useSpaceStore((state) => state.isPaused);
  const speedMultiplier = useSpaceStore((state) =>
    getSpeedMultiplier(state.timeSpeedOption),
  );

  const minSize = sizeRange[0];
  const maxSize = sizeRange[1];

  // Generate initial orbit parameters for each asteroid deterministically
  const asteroids = useMemo(() => {
    const seed = Math.floor(innerRadius * 1000 + outerRadius * 10 + count);
    return generateAsteroidsData(
      innerRadius,
      outerRadius,
      count,
      speedCoeff,
      [minSize, maxSize],
      ySpread,
      seed,
    );
  }, [innerRadius, outerRadius, count, speedCoeff, minSize, maxSize, ySpread]);

  // Temporary Object3D to compute instance matrices
  const tempObj = useMemo(() => new Object3D(), []);

  // Store mutable animation state in a ref to satisfy React immutability rules for useMemo
  const dynamicStateRef = useRef<{ angles: Float32Array; rotYs: Float32Array } | null>(null);

  useEffect(() => {
    const len = asteroids.length;
    const angles = new Float32Array(len);
    const rotYs = new Float32Array(len);
    for (let i = 0; i < len; i++) {
      angles[i] = asteroids[i].angle;
      rotYs[i] = asteroids[i].rotY;
    }
    dynamicStateRef.current = { angles, rotYs };
  }, [asteroids]);

  useFrame((_state, delta) => {
    if (!meshRef.current || !dynamicStateRef.current) return;

    const len = asteroids.length;
    const { angles, rotYs } = dynamicStateRef.current;
    for (let i = 0; i < len; i++) {
      const ast = asteroids[i];
      // Rotate orbital position if not paused
      if (!isPaused) {
        angles[i] += delta * ast.speed * 0.05 * speedMultiplier;
        rotYs[i] += delta * ast.spinSpeed * 0.2 * speedMultiplier;
      }

      // Update position
      const x = Math.cos(angles[i]) * ast.radius;
      const z = Math.sin(angles[i]) * ast.radius;

      tempObj.position.set(x, ast.y, z);
      tempObj.rotation.set(ast.rotX, rotYs[i], ast.rotZ);
      tempObj.scale.set(ast.scaleX, ast.scaleY, ast.scaleZ);

      tempObj.updateMatrix();
      meshRef.current.setMatrixAt(i, tempObj.matrix);
    }

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, count]}
    >
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={color} roughness={0.9} metalness={0.1} />
    </instancedMesh>
  );
}

function XRButton({ 
  position, 
  text, 
  onClick, 
  color = "#22d3ee" 
}: { 
  position: [number, number, number]; 
  text: string; 
  onClick: () => void; 
  color?: string; 
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <group 
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
      }}
    >
      {/* Button Background */}
      <mesh>
        <planeGeometry args={[0.5, 0.22]} />
        <meshBasicMaterial 
          color={hovered ? color : "#1e293b"} 
          opacity={0.8} 
          transparent 
          depthWrite={false}
        />
      </mesh>
      
      {/* Button Border */}
      <mesh position={[0, 0, 0.005]}>
        <planeGeometry args={[0.52, 0.24]} />
        <meshBasicMaterial 
          color={color} 
          wireframe 
          transparent 
          opacity={hovered ? 0.9 : 0.4} 
        />
      </mesh>

      {/* Button Text */}
      <Text
        position={[0, 0, 0.01]}
        fontSize={0.07}
        color={hovered ? "#0f172a" : color}
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
      >
        {text}
      </Text>
    </group>
  );
}

export function XRPlanetInfoPanel({ planet, size }: { planet: PlanetData; size: number }) {
  const panelRef = useRef<Group>(null);
  const arScale = useSpaceStore((state) => state.arScale);
  const setArScale = useSpaceStore((state) => state.setArScale);
  const isPaused = useSpaceStore((state) => state.isPaused);
  const setIsPaused = useSpaceStore((state) => state.setIsPaused);

  // Billboarding: make the panel always face the camera
  useFrame((state) => {
    if (panelRef.current) {
      panelRef.current.quaternion.copy(state.camera.quaternion);
    }
  });

  // Calculate vertical offset above the planet
  const yOffset = size * 1.5 + 0.8;

  return (
    <group ref={panelRef} position={[0, yOffset, 0]} scale={[1.2, 1.2, 1.2]}>
      {/* Background Board */}
      <mesh position={[0, 0, -0.01]}>
        <planeGeometry args={[2.8, 1.6]} />
        <meshBasicMaterial 
          color="#030712" 
          opacity={0.8} 
          transparent 
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>

      {/* Hologram Border */}
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[2.84, 1.64]} />
        <meshBasicMaterial 
          color="#06b6d4" 
          wireframe 
          transparent 
          opacity={0.4} 
        />
      </mesh>

      {/* Glow Line Indicator connecting to planet */}
      <mesh position={[0, -0.9, -0.01]} rotation={[0, 0, Math.PI / 2]}>
        <planeGeometry args={[0.2, 0.02]} />
        <meshBasicMaterial color="#06b6d4" transparent opacity={0.6} />
      </mesh>

      {/* Text Elements */}
      <group position={[-1.3, 0.6, 0.01]}>
        {/* Planet Name */}
        <Text
          fontSize={0.2}
          color="#22d3ee"
          anchorX="left"
          anchorY="top"
          fontWeight="bold"
        >
          {planet.name.toUpperCase()}
        </Text>

        {/* Scientific Name */}
        <Text
          position={[0, -0.22, 0]}
          fontSize={0.1}
          color="#94a3b8"
          anchorX="left"
          anchorY="top"
          fontStyle="italic"
        >
          {planet.scientificName} • {planet.type}
        </Text>

        {/* Stats Grid */}
        <group position={[0, -0.45, 0]}>
          {/* Diameter */}
          <Text
            fontSize={0.08}
            color="#64748b"
            anchorX="left"
            anchorY="top"
          >
            DIAMETER
          </Text>
          <Text
            position={[0, -0.1, 0]}
            fontSize={0.1}
            color="#f1f5f9"
            anchorX="left"
            anchorY="top"
          >
            {planet.diameter}
          </Text>

          {/* Temperature */}
          <Text
            position={[1.3, 0, 0]}
            fontSize={0.08}
            color="#64748b"
            anchorX="left"
            anchorY="top"
          >
            SUHU
          </Text>
          <Text
            position={[1.3, -0.1, 0]}
            fontSize={0.1}
            color="#f1f5f9"
            anchorX="left"
            anchorY="top"
          >
            {planet.temperature}
          </Text>

          {/* Orbit Distance */}
          <Text
            position={[0, -0.3, 0]}
            fontSize={0.08}
            color="#64748b"
            anchorX="left"
            anchorY="top"
          >
            JARAK ORBIT
          </Text>
          <Text
            position={[0, -0.4, 0]}
            fontSize={0.1}
            color="#f1f5f9"
            anchorX="left"
            anchorY="top"
          >
            {planet.distanceFromSun}
          </Text>
        </group>
      </group>

      {/* Interactive 3D Control Buttons */}
      <group position={[0, -0.55, 0.01]}>
        {/* Scale Down (-) */}
        <XRButton 
          position={[-0.9, 0, 0]} 
          text="SKALA -" 
          color="#06b6d4"
          onClick={() => setArScale(Math.max(0.01, arScale - 0.1))} 
        />
        {/* Scale Up (+) */}
        <XRButton 
          position={[-0.3, 0, 0]} 
          text="SKALA +" 
          color="#06b6d4"
          onClick={() => setArScale(Math.min(100.0, arScale + 0.1))} 
        />
        {/* Pause / Play */}
        <XRButton 
          position={[0.3, 0, 0]} 
          text={isPaused ? "PUTAR" : "PAUSE"} 
          color="#10b981"
          onClick={() => setIsPaused(!isPaused)} 
        />
        {/* Exit Session */}
        <XRButton 
          position={[0.9, 0, 0]} 
          text="KELUAR" 
          color="#ef4444"
          onClick={() => xrStore.getState().session?.end()} 
        />
      </group>
    </group>
  );
}

export function SolarSystem() {
  const selectedPlanetId = useSpaceStore((state) => state.selectedPlanetId);
  const setSelectedPlanetId = useSpaceStore(
    (state) => state.setSelectedPlanetId,
  );
  const isPaused = useSpaceStore((state) => state.isPaused);
  const cameraResetTrigger = useSpaceStore((state) => state.cameraResetTrigger);
  const showOrbitLines = useSpaceStore((state) => state.showOrbitLines);
  const isAR = useSpaceStore((state) => state.arMode !== null);
  const xrSessionMode = useSpaceStore((state) => state.xrSessionMode);
  const showStars = xrSessionMode !== "immersive-ar";

  const { camera } = useThree();
  const planetRefs = useRef<Record<string, Group | null>>({});
  const anglesRef = useRef<Record<string, number>>({});
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null);
  const [hoveredPlanetId, setHoveredPlanetId] = useState<string | null>(null);

  const prevSelectedPlanetIdRef = useRef<string | null>(null);
  const shouldTransitionZoomRef = useRef(false);

  // Compute speed multiplier based on selected time speed option (proportional to Earth's orbital period)
  const speedMultiplier = useSpaceStore((state) =>
    getSpeedMultiplier(state.timeSpeedOption),
  );

  // Initialize random starting angles for planets so they don't align in a line
  useEffect(() => {
    const len = planetConfigs.length;
    for (let i = 0; i < len; i++) {
      anglesRef.current[planetConfigs[i].id] = Math.random() * Math.PI * 2;
    }
    anglesRef.current["moon"] = Math.random() * Math.PI * 2;
  }, []);

  // Monitor planet selection changes to trigger a single camera zoom transition
  useEffect(() => {
    if (
      selectedPlanetId &&
      selectedPlanetId !== prevSelectedPlanetIdRef.current
    ) {
      shouldTransitionZoomRef.current = true;
    }
    prevSelectedPlanetIdRef.current = selectedPlanetId;
  }, [selectedPlanetId]);

  // Monitor camera reset trigger to restore default viewpoint
  useEffect(() => {
    if (cameraResetTrigger > 0 && controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0);
      camera.position.set(-100, 20, 100);
      controlsRef.current.update();
    }
  }, [cameraResetTrigger, camera]);

  useFrame((state, delta) => {
    // 1. Orbit loops (only if not paused)
    if (!isPaused) {
      const len = planetConfigs.length;
      for (let i = 0; i < len; i++) {
        const p = planetConfigs[i];
        if (p.id === "sun") continue;

        // Increment orbit angle
        anglesRef.current[p.id] =
          (anglesRef.current[p.id] || 0) +
          delta * p.orbitSpeed * 0.1 * speedMultiplier;

        const angle = anglesRef.current[p.id];
        const x = Math.cos(angle) * p.radius;
        const z = Math.sin(angle) * p.radius;

        const group = planetRefs.current[p.id];
        if (group) {
          group.position.set(x, 0, z);
        }
      }

      // Moon local orbit around Earth
      anglesRef.current["moon"] =
        (anglesRef.current["moon"] || 0) + delta * 1.5 * speedMultiplier;
      const moonAngle = anglesRef.current["moon"];
      const moonX = Math.cos(moonAngle) * 2.2;
      const moonZ = Math.sin(moonAngle) * 2.2;

      const moonGroup = planetRefs.current["moon"];
      if (moonGroup) {
        moonGroup.position.set(moonX, 0, moonZ);
      }
    }

    // 2. Camera target tracking and zoom LERP (zero allocations using reusable Vector3 helpers)
    if (!isAR && controlsRef.current) {
      if (selectedPlanetId) {
        const selectedGroup = planetRefs.current[selectedPlanetId];
        if (selectedGroup) {
          selectedGroup.getWorldPosition(targetPosHelper);

          // Smoothly track moving target by calculating delta offset using reusable helpers
          oldTargetHelper.copy(controlsRef.current.target);
          deltaTargetHelper.subVectors(targetPosHelper, oldTargetHelper);

          controlsRef.current.target.copy(targetPosHelper);
          state.camera.position.add(deltaTargetHelper);

          // Handle the initial zoom transition exactly once upon planet selection
          if (shouldTransitionZoomRef.current) {
            const baseSize =
              selectedPlanetId === "sun"
                ? 5.0
                : selectedPlanetId === "moon"
                  ? 0.2
                  : planetConfigs.find((p) => p.id === selectedPlanetId)
                      ?.size || 1.0;
            const idealDistance = baseSize * 4.5 + 2.5;

            const currentDistance = state.camera.position.distanceTo(targetPosHelper);

            // Smoothly ease camera to the ideal distance along current line of sight
            dirHelper.subVectors(state.camera.position, targetPosHelper).normalize();
            desiredCamPosHelper.addVectors(
              targetPosHelper,
              dirHelper.multiplyScalar(idealDistance),
            );

            state.camera.position.lerp(desiredCamPosHelper, 0.08);

            // Once camera is close enough to the ideal distance, stop transition to allow free zoom/drag
            if (Math.abs(currentDistance - idealDistance) < 0.2) {
              shouldTransitionZoomRef.current = false;
            }
          }
        }
      } else {
        // Smoothly return controls focus back to Sun [0, 0, 0]
        controlsRef.current.target.lerp(originHelper, 0.05);
      }
    }
  });

  return (
    <group>
      {/* Interactive Orbit Camera Controls */}
      {!isAR && (
        <OrbitControls
          ref={controlsRef}
          makeDefault
          enableDamping
          dampingFactor={0.05}
          maxDistance={250}
          minDistance={1.2}
          enablePan={!selectedPlanetId}
          onStart={() => {
            // Cancel transition zoom LERP if user starts manual interaction
            shouldTransitionZoomRef.current = false;
          }}
        />
      )}

      {/* Starfield background */}
      {showStars && (
        <Stars
          radius={200}
          depth={50}
          count={5000}
          factor={5}
          saturation={0.5}
          fade
          speed={1}
        />
      )}

      {/* Asteroid Belt (Between Mars [32] and Jupiter [42]) */}
      <AsteroidBelt
        innerRadius={35}
        outerRadius={39}
        count={isAR ? 80 : 400}
        color="#8f8c85"
        speedCoeff={0.15}
        sizeRange={[0.07, 0.14]}
        ySpread={0.4}
      />

      {/* Kuiper Belt (Beyond Neptune [78]) */}
      <AsteroidBelt
        innerRadius={85}
        outerRadius={105}
        count={isAR ? 150 : 1000}
        color="#b0c4de"
        speedCoeff={0.03}
        sizeRange={[0.15, 0.32]}
        ySpread={1.2}
      />

      {/* Orbit paths */}
      {showOrbitLines &&
        planetConfigs.map((p) => {
          if (p.id === "sun") return null;
          return (
            <OrbitLine
              key={`${p.id}-orbit`}
              radius={p.radius}
              color={p.color}
            />
          );
        })}

      {/* Planet Models & Moons */}
      {planetConfigs.map((p) => {
        if (p.id === "earth") {
          return (
            <group
              key="earth-group-container"
              ref={(el) => {
                planetRefs.current["earth"] = el;
              }}
            >
              {/* Earth Model */}
              <group
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPlanetId(selectedPlanetId === "earth" ? null : "earth");
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  document.body.style.cursor = "pointer";
                  setHoveredPlanetId("earth");
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  document.body.style.cursor = "auto";
                  setHoveredPlanetId(null);
                }}
              >
                <p.Model
                  scale={hoveredPlanetId === "earth" ? p.size * 1.06 : p.size}
                />
                {hoveredPlanetId === "earth" && <HoverRing size={p.size} />}

                {/* Invisible Collider Mesh for VR Controller Rays */}
                <mesh visible={false}>
                  <sphereGeometry args={[p.size * 1.6, 16, 16]} />
                  <meshBasicMaterial transparent opacity={0} />
                </mesh>

                {/* Holographic Info Panel in VR/AR */}
                {isAR && selectedPlanetId === "earth" && (
                  <XRPlanetInfoPanel planet={p.info} size={p.size} />
                )}
              </group>

              {/* Local Moon Orbit Line */}
              {showOrbitLines && <OrbitLine radius={2.2} color="#ffffff" />}

              {/* Nested Moon */}
              <group
                ref={(el) => {
                  planetRefs.current["moon"] = el;
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPlanetId(selectedPlanetId === "moon" ? null : "moon");
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  document.body.style.cursor = "pointer";
                  setHoveredPlanetId("moon");
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  document.body.style.cursor = "auto";
                  setHoveredPlanetId(null);
                }}
              >
                <MoonModel
                  scale={hoveredPlanetId === "moon" ? 0.2 * 1.08 : 0.2}
                />
                {hoveredPlanetId === "moon" && <HoverRing size={0.2} />}

                {/* Invisible Collider Mesh for VR Controller Rays */}
                <mesh visible={false}>
                  <sphereGeometry args={[0.2 * 2.0, 16, 16]} />
                  <meshBasicMaterial transparent opacity={0} />
                </mesh>

                {/* Holographic Info Panel in VR/AR */}
                {isAR && selectedPlanetId === "moon" && (
                  <XRPlanetInfoPanel planet={moonData} size={0.2} />
                )}
              </group>
            </group>
          );
        }

        // Render other planets (including the Sun)
        return (
          <group
            key={p.id}
            ref={(el) => {
              if (p.id !== "earth") {
                planetRefs.current[p.id] = el;
              }
            }}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedPlanetId(selectedPlanetId === p.id ? null : p.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "pointer";
              setHoveredPlanetId(p.id);
            }}
            onPointerOut={(e) => {
              e.stopPropagation();
              document.body.style.cursor = "auto";
              setHoveredPlanetId(null);
            }}
          >
            <p.Model
              scale={hoveredPlanetId === p.id ? p.size * 1.06 : p.size}
            />
            {hoveredPlanetId === p.id && <HoverRing size={p.size} />}

            {/* Invisible Collider Mesh for VR Controller Rays */}
            <mesh visible={false}>
              <sphereGeometry args={[p.size * 1.6, 16, 16]} />
              <meshBasicMaterial transparent opacity={0} />
            </mesh>

            {/* Holographic Info Panel in VR/AR */}
            {isAR && selectedPlanetId === p.id && (
              <XRPlanetInfoPanel planet={p.info} size={p.size} />
            )}
          </group>
        );
      })}
    </group>
  );
}
