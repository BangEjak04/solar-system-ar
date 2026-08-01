import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Group, Vector3, Quaternion } from "three";
import { useSpaceStore } from "@/lib/store";
import { hitTestMatrices } from "@/App";
import { Reticle } from "./recticle";
import { SolarSystem, XRPlanetInfoPanel } from "../solar-system";
import { planetConfigs, moonData } from "@/lib/planet-data";
import { MoonModel } from "../models/moon";
import { ARGestureController } from "./ar-gesture-controller";

export function ARContainer() {
  const groupRef = useRef<Group>(null);
  const arIsPlaced = useSpaceStore((state) => state.arIsPlaced);
  const arMode = useSpaceStore((state) => state.arMode);
  const selectedPlanetId = useSpaceStore((state) => state.selectedPlanetId);
  const arScale = useSpaceStore((state) => state.arScale);
  const arPlacedPosition = useSpaceStore((state) => state.arPlacedPosition);
  const arPlacedQuaternion = useSpaceStore((state) => state.arPlacedQuaternion);
  const arHasSurface = useSpaceStore((state) => state.arHasSurface);

  const setArHasSurface = useSpaceStore((state) => state.setArHasSurface);
  const setArPlacedPosition = useSpaceStore((state) => state.setArPlacedPosition);
  const setArPlacedQuaternion = useSpaceStore((state) => state.setArPlacedQuaternion);
  const setArIsPlaced = useSpaceStore((state) => state.setArIsPlaced);

  // Position, quaternion, and scale helpers for matrix decomposition
  const posHelper = useRef(new Vector3());
  const quatHelper = useRef(new Quaternion());
  const scaleHelper = useRef(new Vector3());

  useFrame(() => {
    // 1. Sync surface detection state to store without subscribing to it in React render
    const detected = hitTestMatrices["none"] !== undefined;
    const currentHasSurface = useSpaceStore.getState().arHasSurface;
    if (detected !== currentHasSurface) {
      setArHasSurface(detected);
    }

    // 2. Position the group
    if (!groupRef.current) return;

    if (arIsPlaced) {
      // Locked in place.
      if (arPlacedPosition && arPlacedQuaternion) {
        groupRef.current.position.fromArray(arPlacedPosition);
        groupRef.current.quaternion.fromArray(arPlacedQuaternion);
      }
    } else {
      // Follow the reticle / hit-test surface in real-time
      const matrix = hitTestMatrices["none"];
      if (matrix) {
        matrix.decompose(posHelper.current, quatHelper.current, scaleHelper.current);
        groupRef.current.position.copy(posHelper.current);
        groupRef.current.quaternion.copy(quatHelper.current);
      }
    }
  });

  const handlePlace = () => {
    if (!arHasSurface) return;
    const matrix = hitTestMatrices["none"];
    if (matrix) {
      matrix.decompose(posHelper.current, quatHelper.current, scaleHelper.current);

      setArPlacedPosition([posHelper.current.x, posHelper.current.y, posHelper.current.z]);
      setArPlacedQuaternion([quatHelper.current.x, quatHelper.current.y, quatHelper.current.z, quatHelper.current.w]);
      setArIsPlaced(true);
    }
  };

  const renderContent = () => {
    // If not placed, scale to 0.0001 to pre-warm GPU textures/shaders without visible rendering
    const placementScale = arIsPlaced ? 1.0 : 0.0001;

    if (arMode === "system") {
      // Scale down the entire solar system to fit inside a room (approx 1.5 - 2 meters wide)
      // Base scale reduced from 0.08 to 0.008 to fit standard spaces
      const sysScale = 0.008 * arScale * placementScale;
      return (
        <group scale={[sysScale, sysScale, sysScale]} position={[0, 0.02, 0]}>
          <SolarSystem />
        </group>
      );
    } else if (arMode === "planet" && selectedPlanetId) {
      if (selectedPlanetId === "moon") {
        const moonScaleVal = 0.3 * arScale * placementScale;
        return (
          <group scale={[moonScaleVal, moonScaleVal, moonScaleVal]} position={[0, 0.1, 0]}>
            <MoonModel scale={0.5} />
            {arIsPlaced && (
              <XRPlanetInfoPanel planet={moonData} size={0.5} />
            )}
          </group>
        );
      }

      const config = planetConfigs.find((p) => p.id === selectedPlanetId);
      if (config) {
        const Model = config.Model;
        // Render a single planet model at a beautiful viewable scale (base scale reduced from 2.0 to 0.3)
        const planetScaleVal = 0.3 * arScale * placementScale;
        return (
          <group scale={[planetScaleVal, planetScaleVal, planetScaleVal]} position={[0, 0.1, 0]}>
            <Model scale={config.size} />
            {arIsPlaced && (
              <XRPlanetInfoPanel planet={config.info} size={config.size} />
            )}
          </group>
        );
      }
    }
    return null;
  };

  return (
    <>
      {/* Lights for AR Scene */}
      <ambientLight intensity={1.5} />
      <directionalLight position={[5, 10, 5]} intensity={2.0} />

      {/* Reticle is always mounted to keep the hit-testing loop active and stable */}
      <Reticle handedness="none" />

      {/* Touch drag and pinch gesture controller */}
      <ARGestureController />

      {/* Invisible click target to place the model on Quest controllers / click anywhere */}
      {!arIsPlaced && arHasSurface && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -1.5, 0]}
          onClick={(e) => {
            e.stopPropagation();
            handlePlace();
          }}
        >
          <planeGeometry args={[200, 200]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {/* The actual model group */}
      <group ref={groupRef} visible={true}>
        {renderContent()}
      </group>
    </>
  );
}
