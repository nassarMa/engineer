"use client";

import { Suspense, useMemo } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { PresentationControls } from "@react-three/drei";
import type { Painting } from "@/lib/types";
import { PaintingMesh, SHADOW_SCALE, framedSize, getShadowTexture } from "@/components/three/PaintingMesh";
import { Framed } from "@/components/ui/Framed";
import { t } from "@/content/en";
import { useWebGL } from "@/lib/webgl";

function Hung({ painting }: { painting: Painting }) {
  const viewport = useThree((s) => s.viewport);
  const shadowMap = useMemo(() => getShadowTexture(), []);
  const f = framedSize(painting.ratio);
  const s = Math.min((0.8 * viewport.height) / f.h, (0.86 * viewport.width) / f.w);
  return (
    <>
      {/* The shadow stays on the wall while the canvas turns in front of it. */}
      <mesh position={[0.02 * s, -0.04 * s, -1.2]} scale={[f.w * s * SHADOW_SCALE * 1.06, f.h * s * SHADOW_SCALE * 1.06, 1]} raycast={() => null}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowMap} transparent opacity={0.55} depthWrite={false} toneMapped={false} />
      </mesh>
      <PresentationControls global cursor snap speed={1.3} polar={[-0.3, 0.3]} azimuth={[-1.1, 1.1]} rotation={[0, -0.22, 0]}>
        <PaintingMesh painting={painting} scale={s} />
      </PresentationControls>
    </>
  );
}

/** The painting alone on its wall. Drag it to see the frame's depth and the canvas edge. */
export function Turntable({ painting }: { painting: Painting }) {
  const webgl = useWebGL();
  if (!webgl) {
    return (
      <div className="turntable-static">
        <Framed painting={painting} sizes="(max-width: 1023px) 90vw, 55vw" priority />
      </div>
    );
  }
  return (
    <div className="turntable" data-turntable>
      <Canvas
        flat
        dpr={[1, 2]}
        camera={{ fov: 30, position: [0, 0, 8], near: 0.1, far: 30 }}
        gl={{ antialias: true, alpha: true }}
        style={{ touchAction: "pan-y" }}
      >
        <ambientLight intensity={2.1} />
        <directionalLight position={[-4, 6, 8]} intensity={1.6} />
        <Suspense fallback={null}>
          <Hung painting={painting} />
        </Suspense>
      </Canvas>
      <p className="turntable-hint t-small">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <path d="M2.5 8h11M5 5.5 2.5 8 5 10.5M11 5.5 13.5 8 11 10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {t.work.turnHint}
      </p>
    </div>
  );
}
