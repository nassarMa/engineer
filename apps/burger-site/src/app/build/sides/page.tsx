"use client";

/**
 * Tooling page: renders each procedural ingredient alone from the same low
 * side camera the Blender cut-outs use (13 degrees up, long lens), so a script
 * can screenshot them into side-view layer images. Not linked from the site.
 * The procedural bun bottom is rendered too, as the scale reference.
 */
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { ProceduralIngredient } from "@/components/builder/three/Ingredients";
import type { IngredientKind } from "@/lib/burger-stack";

const ELEV = (13 * Math.PI) / 180;
const DIST = 9;
const FOV_V = 14 * 0.6; // vertical fov for a 1000x600 frame with a 14 degree horizontal fov

const items: { id: string; kind: IngredientKind; variant?: "brioche" | "potato" | "rustic" }[] = [
  { id: "ref-bun-bottom", kind: "bun-bottom", variant: "brioche" },
  { id: "bun-top-potato", kind: "bun-top", variant: "potato" },
  { id: "bun-bottom-potato", kind: "bun-bottom", variant: "potato" },
  { id: "bun-top-rustic", kind: "bun-top", variant: "rustic" },
  { id: "bun-bottom-rustic", kind: "bun-bottom", variant: "rustic" },
  { id: "bacon", kind: "bacon" },
  { id: "egg", kind: "egg" },
  { id: "pickle", kind: "pickle" },
  { id: "onion", kind: "onion" },
  { id: "tomato", kind: "tomato" },
  { id: "jalapeno", kind: "jalapeno" },
  { id: "lettuce", kind: "lettuce" },
  { id: "mayo", kind: "mayo" },
];

export default function SidesPage() {
  return (
    <main style={{ background: "transparent", padding: 16, display: "flex", flexWrap: "wrap", gap: 16 }}>
      <style>{`html, body { background: transparent !important; } header, [role="status"] { display: none !important; } main { padding-top: 24px !important; }`}</style>
      {items.map((it) => (
        <div key={it.id} data-side={it.id} style={{ width: 1000, height: 600 }}>
          <Canvas
            dpr={1}
            camera={{ fov: FOV_V, near: 0.1, far: 50, position: [0, DIST * Math.sin(ELEV), DIST * Math.cos(ELEV)] }}
            gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.1, preserveDrawingBuffer: true }}
            onCreated={({ gl, camera }) => {
              gl.setClearColor(0x000000, 0);
              camera.lookAt(0, 0, 0);
            }}
          >
            <hemisphereLight args={["#ffe6cc", "#1a110b", 0.6]} />
            <directionalLight position={[-3, 6, 4]} intensity={2.4} color="#fff1e0" />
            <directionalLight position={[4, 3, -2]} intensity={0.8} color="#ffcfa6" />
            <Environment resolution={64} frames={1}>
              <group>
                <Lightformer intensity={3} form="rect" position={[0, 4, -3]} scale={[6, 3, 1]} color="#fff2df" />
                <Lightformer intensity={1.5} form="ring" position={[-4, 2.5, 3]} scale={2} color="#ffd3aa" />
              </group>
            </Environment>
            <ProceduralIngredient kind={it.kind} variant={it.variant} seed={0} />
          </Canvas>
        </div>
      ))}
    </main>
  );
}
