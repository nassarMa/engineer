"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Float, PresentationControls } from "@react-three/drei";
import type { Painting } from "@/lib/types";
import { PaintingMesh } from "@/components/three/PaintingMesh";
import { t } from "@/content/en";
import { useWebGL } from "@/lib/webgl";
import { prefersReducedMotion } from "@/lib/motion";
import Image from "next/image";
import { paintingSrc, paintingPixels } from "@/data/paintings";

/**
 * The work on its own, lit from the front-left, that the visitor can turn
 * to see the painted edges and the depth of the stretcher.
 */
export function Turntable({ painting }: { painting: Painting }) {
  const webgl = useWebGL();
  const px = paintingPixels(painting);
  const height = painting.ratio < 1 ? 2.0 : 1.5;

  if (!webgl) {
    return (
      <div className="relative aspect-[4/5] md:aspect-auto md:h-full">
        <Image
          src={paintingSrc(painting)}
          alt={`${painting.title}, ${painting.medium}`}
          width={px.width}
          height={px.height}
          priority
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  const still = prefersReducedMotion();
  return (
    <div className="relative h-[62svh] min-h-[420px] md:h-full" data-turntable>
      <Canvas
        dpr={[1, 1.8]}
        camera={{ fov: 30, position: [0, 0.05, 4.6], near: 0.1, far: 30 }}
        gl={{ antialias: true, alpha: true }}
        style={{ touchAction: "pan-y" }}
      >
        <ambientLight intensity={0.5} />
        <spotLight position={[2.6, 3.4, 3.2]} angle={0.55} penumbra={0.85} intensity={48} decay={1.6} color="#fff0d8" />
        <directionalLight position={[-3, 1.2, 2.5]} intensity={1.1} color="#b9c4ff" />
        <Suspense fallback={null}>
          <PresentationControls
            global
            cursor
            snap
            speed={1.4}
            zoom={1}
            polar={[-0.35, 0.35]}
            azimuth={[-1.15, 1.15]}
          >
            <Float speed={still ? 0 : 1.1} rotationIntensity={still ? 0 : 0.12} floatIntensity={still ? 0 : 0.35}>
              <PaintingMesh painting={painting} height={height} />
            </Float>
          </PresentationControls>
          <ContactShadows position={[0, -height / 2 - 0.25, 0]} opacity={0.65} blur={2.6} scale={7} far={2.5} color="#000" />
        </Suspense>
      </Canvas>
      <p className="eyebrow pointer-events-none absolute inset-x-0 bottom-4 text-center">{t.work.turnHint}</p>
    </div>
  );
}
