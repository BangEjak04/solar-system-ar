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
import { Line, Stars, OrbitControls } from "@react-three/drei";
import { planetConfigs } from "@/lib/planet-data";
import { useSpaceStore, getSpeedMultiplier } from "@/lib/store";
import { MoonModel } from "@/components/models/moon";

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

  useFrame((_state, delta) => {
    if (!meshRef.current) return;

    asteroids.forEach((ast, i) => {
      // Rotate orbital position if not paused
      if (!isPaused) {
        ast.angle += delta * ast.speed * 0.05 * speedMultiplier;
        ast.rotY += delta * ast.spinSpeed * 0.2 * speedMultiplier;
      }

      // Update position
      const x = Math.cos(ast.angle) * ast.radius;
      const z = Math.sin(ast.angle) * ast.radius;

      tempObj.position.set(x, ast.y, z);
      tempObj.rotation.set(ast.rotX, ast.rotY, ast.rotZ);
      tempObj.scale.set(ast.scaleX, ast.scaleY, ast.scaleZ);

      tempObj.updateMatrix();
      meshRef.current.setMatrixAt(i, tempObj.matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, count]}
      castShadow
      receiveShadow
    >
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={color} roughness={0.9} metalness={0.1} />
    </instancedMesh>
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
    planetConfigs.forEach((p) => {
      anglesRef.current[p.id] = Math.random() * Math.PI * 2;
    });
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
      planetConfigs.forEach((p) => {
        if (p.id === "sun") return;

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
      });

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

    // 2. Camera target tracking and zoom LERP (always runs to allow user navigation when paused)
    if (!isAR && controlsRef.current) {
      if (selectedPlanetId) {
        const targetPos = new Vector3();
        const selectedGroup = planetRefs.current[selectedPlanetId];
        if (selectedGroup) {
          selectedGroup.getWorldPosition(targetPos);

          // Smoothly track moving target by copying target position and shifting camera by delta offset
          const oldTarget = controlsRef.current.target.clone();
          const deltaTarget = new Vector3().subVectors(targetPos, oldTarget);

          controlsRef.current.target.copy(targetPos);
          state.camera.position.add(deltaTarget);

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

            const currentDistance = state.camera.position.distanceTo(targetPos);

            // Smoothly ease camera to the ideal distance along current line of sight
            const dir = new Vector3()
              .subVectors(state.camera.position, targetPos)
              .normalize();
            const desiredCamPos = new Vector3().addVectors(
              targetPos,
              dir.multiplyScalar(idealDistance),
            );

            state.camera.position.lerp(desiredCamPos, 0.08);

            // Once camera is close enough to the ideal distance, stop transition to allow free zoom/drag
            if (Math.abs(currentDistance - idealDistance) < 0.2) {
              shouldTransitionZoomRef.current = false;
            }
          }
        }
      } else {
        // Smoothly return controls focus back to Sun [0, 0, 0]
        const origin = new Vector3(0, 0, 0);
        controlsRef.current.target.lerp(origin, 0.05);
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
      {!isAR && (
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

      {/* Earth's Moon Orbit Path */}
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
                  setSelectedPlanetId("earth");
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
                  setSelectedPlanetId("moon");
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
              setSelectedPlanetId(p.id);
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
          </group>
        );
      })}
    </group>
  );
}
