"use client";

import { Suspense, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Preload } from "@react-three/drei";
import { paintings } from "@/data/paintings";
import type { Painting } from "@/lib/types";
import { PaintingMesh, hallHeight } from "@/components/three/PaintingMesh";
import { cameraFor, hallState, lensFor, spotFor, EYE } from "./hall-state";

const BG = "#07070a";

function Rig() {
  const look = useRef(new THREE.Vector3(0, EYE, -10));
  useFrame(({ camera, size }, dt) => {
    const portrait = size.width < size.height;
    const { fov } = lensFor(portrait);
    if (camera instanceof THREE.PerspectiveCamera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const pose = cameraFor(hallState.progress, paintings.length, portrait);
    const d = Math.min(dt, 0.05);
    const px = hallState.pointerX * 0.22;
    const py = hallState.pointerY * 0.1;
    const back = (1 - hallState.intro) * 4;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pose.x + px, 4, d);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, pose.y + py, 4, d);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, pose.z + back, 4, d);
    const l = look.current;
    l.x = THREE.MathUtils.damp(l.x, pose.lookX + px * 0.5, 4, d);
    l.y = THREE.MathUtils.damp(l.y, pose.lookY + py * 0.5, 4, d);
    l.z = THREE.MathUtils.damp(l.z, pose.lookZ, 4, d);
    camera.lookAt(l);
  });
  return null;
}

/** A spotlight aimed at the work. The target lives in the same group so it follows the hang position. */
function Spot({ x, y, z }: { x: number; y: number; z: number }) {
  const target = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <primitive object={target} position={[x, y - 0.15, z]} />
      <spotLight
        target={target}
        position={[x * 0.9, 4.6, z + 2.6]}
        angle={0.5}
        penumbra={0.75}
        intensity={55}
        distance={13}
        decay={1.7}
        color="#fff0d8"
      />
    </>
  );
}

function HungWork({ painting, index }: { painting: Painting; index: number }) {
  const router = useRouter();
  const group = useRef<THREE.Group>(null);
  const hovered = useRef(false);
  const spot = spotFor(index);
  const h = hallHeight(painting);

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const target = hovered.current ? 1.035 : 1;
    const s = THREE.MathUtils.damp(g.scale.x, target, 10, Math.min(dt, 0.05));
    g.scale.setScalar(s);
  });

  return (
    <group position={[spot.x, 0, spot.z]} rotation={[0, spot.rotY, 0]}>
      <Spot x={0} y={spot.y} z={0} />
      <group
        ref={group}
        position={[0, spot.y, 0]}
        onClick={(e) => {
          e.stopPropagation();
          router.push(`/works/${painting.slug}`);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          hovered.current = true;
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          hovered.current = false;
          document.body.style.cursor = "";
        }}
      >
        <PaintingMesh painting={painting} height={h} />
      </group>
      {/* Reflection in the polished floor: the same canvas, mirrored, seen through a dark glaze. */}
      <group position={[0, -spot.y, 0]} scale={[1, -1, 1]} renderOrder={-1}>
        <PaintingMesh painting={painting} height={h} />
      </group>
    </group>
  );
}

function Floor() {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, -20]} receiveShadow>
      <planeGeometry args={[40, 90]} />
      <meshStandardMaterial color="#0e0e12" roughness={0.42} metalness={0.45} transparent opacity={0.86} depthWrite={false} />
    </mesh>
  );
}

export function HallScene() {
  return (
    <Canvas
      dpr={[1, 1.6]}
      camera={{ fov: 36, near: 0.1, far: 60, position: [0, EYE, 12] }}
      gl={{ antialias: true, powerPreference: "high-performance", alpha: false }}
      onCreated={({ gl }) => gl.setClearColor(BG)}
      style={{ touchAction: "pan-y" }}
    >
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 5, 17]} />
      <ambientLight intensity={0.22} />
      <hemisphereLight args={["#2b2b3d", "#050507", 0.5]} />
      <Rig />
      <Suspense fallback={null}>
        {paintings.map((p, i) => (
          <HungWork key={p.slug} painting={p} index={i} />
        ))}
        <Preload all />
      </Suspense>
      <Floor />
    </Canvas>
  );
}
