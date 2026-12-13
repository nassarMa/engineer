"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { paintings } from "@/data/paintings";
import { PaintingMesh, SHADOW_SCALE, framedSize, getShadowTexture } from "@/components/three/PaintingMesh";
import { prefersReducedMotion } from "@/lib/motion";
import { CAMERA_Z, FOV, stagePose, stageState, viewAt } from "./stage-state";

type Props = {
  /** Render frames only while the journey is on screen. */
  active: boolean;
  onReady: () => void;
  onHover: (index: number | null) => void;
  onOpen: (slug: string) => void;
};

/*
  Shadows live on a plane well behind the canvases and are scaled up to match,
  so a tilted frame can never cut through its own shadow.
*/
const SHADOW_Z = 3;
const FAR = (CAMERA_Z + SHADOW_Z) / CAMERA_Z;

function Scene({ still, onReady, onHover, onOpen }: Omit<Props, "active"> & { still: boolean }) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const shadows = useRef<(THREE.Mesh | null)[]>([]);
  const hovered = useRef(-1);
  const lifts = useRef(paintings.map(() => 0));
  const tilt = useRef({ x: 0, y: 0 });
  const lastScroll = useRef(0);
  const shadowMap = useMemo(() => getShadowTexture(), []);

  useEffect(() => {
    onReady();
    return () => {
      document.body.style.cursor = "";
    };
  }, [onReady]);

  useFrame((state, dt) => {
    const view = viewAt(state.size.width, state.size.height);
    const vh = Math.max(1, state.size.height);
    const root = stageState.root;
    const heroV = root ? Math.max(0, -root.getBoundingClientRect().top / vh) : 0;
    const k = 1 - Math.exp(-9 * Math.min(dt, 0.05));

    // A hover is only true while the page is still; scrolling moves the canvases away.
    if (window.scrollY !== lastScroll.current) {
      lastScroll.current = window.scrollY;
      if (hovered.current !== -1) {
        hovered.current = -1;
        document.body.style.cursor = "";
        onHover(null);
      }
    }
    if (!still) {
      tilt.current.x += (state.pointer.x - tilt.current.x) * k;
      tilt.current.y += (state.pointer.y - tilt.current.y) * k;
    }

    for (let i = 0; i < paintings.length; i++) {
      const g = groups.current[i];
      if (!g) continue;
      const p = paintings[i];
      const pin = stageState.pins[i];
      const e = pin ? pin.getBoundingClientRect().top / vh : 2;
      const pose = stagePose({ index: i, file: p.file, ratio: p.ratio, view, heroV, e, intro: stageState.intro[i]?.v ?? 1, still });

      lifts.current[i] += ((hovered.current === i ? 1 : 0) - lifts.current[i]) * k;
      const lift = lifts.current[i];
      const z = pose.z + lift * 0.32;
      const visible = Math.abs(pose.y) < view.h * 1.5;

      g.visible = visible;
      g.position.set(pose.x, pose.y, z);
      g.rotation.set(pose.rx - tilt.current.y * 0.045, pose.ry + tilt.current.x * 0.075, pose.rz);
      g.scale.setScalar(pose.s * (1 + lift * 0.02));

      const sh = shadows.current[i];
      if (sh) {
        const f = framedSize(p.ratio);
        const spread = SHADOW_SCALE * (1 + z * 0.14);
        sh.visible = visible;
        sh.position.set((pose.x + pose.s * 0.008 + z * 0.06) * FAR, (pose.y - pose.s * 0.022 - z * 0.16) * FAR, -SHADOW_Z);
        sh.rotation.z = pose.rz;
        sh.scale.set(f.w * pose.s * spread * FAR, f.h * pose.s * spread * FAR, 1);
        (sh.material as THREE.MeshBasicMaterial).opacity = 0.62 / (1 + z * 1.1);
      }
    }
  });

  return (
    <>
      {paintings.map((p, i) => (
        <group key={p.slug}>
          <mesh
            ref={(el) => {
              shadows.current[i] = el;
            }}
            raycast={() => null}
          >
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={shadowMap} transparent opacity={0} depthWrite={false} toneMapped={false} />
          </mesh>
          <group
            ref={(el) => {
              groups.current[i] = el;
            }}
            onPointerOver={(ev) => {
              ev.stopPropagation();
              hovered.current = i;
              document.body.style.cursor = "pointer";
              onHover(i);
            }}
            onPointerOut={() => {
              if (hovered.current !== i) return;
              hovered.current = -1;
              document.body.style.cursor = "";
              onHover(null);
            }}
            onClick={(ev) => {
              ev.stopPropagation();
              onOpen(p.slug);
            }}
          >
            <PaintingMesh painting={p} />
          </group>
        </group>
      ))}
    </>
  );
}

/** The one fixed 3D view that the page scrolls behind. */
export function Stage({ active, onReady, onHover, onOpen }: Props) {
  const [still] = useState(() => prefersReducedMotion());
  return (
    <Canvas
      flat
      dpr={[1, 2]}
      frameloop={active ? "always" : "never"}
      camera={{ fov: FOV, position: [0, 0, CAMERA_Z], near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ touchAction: "pan-y" }}
    >
      {/* Only the oak frames take light; the paintings show their own colours. */}
      <ambientLight intensity={2.1} />
      <directionalLight position={[-4, 6, 8]} intensity={1.6} />
      <Suspense fallback={null}>
        <Scene still={still} onReady={onReady} onHover={onHover} onOpen={onOpen} />
      </Suspense>
    </Canvas>
  );
}
