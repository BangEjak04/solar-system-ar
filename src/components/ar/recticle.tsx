import { hitTestMatrices } from "@/App";
import { type ThreeElements, useFrame } from "@react-three/fiber";
import { useXRHitTest } from "@react-three/xr";
import { forwardRef, memo, useRef } from "react";
import * as THREE from "three";
import { Mesh, Matrix4 } from "three";
import { BufferGeometryUtils } from "three/examples/jsm/Addons.js";
import { useSpaceStore } from "@/lib/store";

// Instantiate reticle geometry once at module level to avoid memory leaks
const ringGeo = new THREE.RingGeometry(0.08, 0.10, 32);
const circleGeo = new THREE.CircleGeometry(0.015, 16);
const RETICLE_GEOMETRY = BufferGeometryUtils.mergeGeometries([
  ringGeo,
  circleGeo,
]).rotateX(-Math.PI * 0.5);

// Clean up temporary construction geometries
ringGeo.dispose();
circleGeo.dispose();

const ReticleMesh = forwardRef<Mesh, ThreeElements["mesh"]>((props, ref) => {
  return (
    <mesh ref={ref} geometry={RETICLE_GEOMETRY} {...props}>
      <meshBasicMaterial side={THREE.DoubleSide} color="#00ffcc" transparent opacity={0.8} />
    </mesh>
  );
});

export const Reticle = memo(({ handedness }: { handedness: XRHandedness }) => {
  const ref = useRef<Mesh>(null);
  const arIsPlaced = useSpaceStore((state) => state.arIsPlaced);

  // Run hit testing continuously for this handedness in AR mode
  useXRHitTest((results, getWorldMatrix) => {
    if (results && results.length > 0 && results[0]) {
      hitTestMatrices[handedness] ??= new Matrix4();
      getWorldMatrix(hitTestMatrices[handedness]!, results[0]);
    } else {
      hitTestMatrices[handedness] = undefined;
    }
  }, "viewer");

  useFrame(() => {
    if (ref.current == null) {
      return;
    }
    const matrix = hitTestMatrices[handedness];
    // Only show reticle if not placed and surface is detected
    if (!arIsPlaced && matrix != null) {
      ref.current.visible = true;
      ref.current.position.setFromMatrixPosition(matrix);
      ref.current.quaternion.setFromRotationMatrix(matrix);
    } else {
      ref.current.visible = false;
    }
  });

  return <ReticleMesh ref={ref} visible={false} />;
});
