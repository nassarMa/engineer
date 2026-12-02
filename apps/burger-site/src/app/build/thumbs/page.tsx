"use client";

/**
 * Tooling page: renders each ingredient alone so a script can screenshot them
 * into public/images/ingredients/. Not linked from the site.
 */
import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { Ingredient } from "@/components/builder/three/Ingredients";
import type { IngredientKind } from "@/lib/burger-stack";

const items: { id: string; kind: IngredientKind; variant?: "brioche" | "potato" | "rustic"; zoom?: number; lift?: number }[] = [
  { id: "bun-brioche", kind: "bun-top", variant: "brioche", lift: -0.3 },
  { id: "bun-potato", kind: "bun-top", variant: "potato", lift: -0.3 },
  { id: "bun-rustic", kind: "bun-top", variant: "rustic", lift: -0.25 },
  { id: "patty", kind: "patty" },
  { id: "cheese", kind: "cheese", zoom: 1.1 },
  { id: "bacon", kind: "bacon", zoom: 0.85 },
  { id: "egg", kind: "egg" },
  { id: "pickle", kind: "pickle" },
  { id: "onion", kind: "onion" },
  { id: "tomato", kind: "tomato" },
  { id: "jalapeno", kind: "jalapeno" },
  { id: "lettuce", kind: "lettuce", zoom: 0.95 },
  { id: "mayo", kind: "mayo" },
];

export default function ThumbsPage() {
  return (
    <main style={{ background: "transparent", padding: 16, display: "flex", flexWrap: "wrap", gap: 16 }}>
      <style>{`html, body { background: transparent !important; } header, [role="status"] { display: none !important; } main { padding-top: 24px !important; }`}</style>
      {items.map((it) => (
        <div key={it.id} data-thumb={it.id} style={{ width: 256, height: 256 }}>
          <Canvas
            dpr={2}
            camera={{ fov: 26, position: [0.6, 1.7 / (it.zoom ?? 1), 3.3 / (it.zoom ?? 1)] }}
            gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, preserveDrawingBuffer: true }}
            onCreated={({ gl, camera }) => {
              gl.setClearColor(0x000000, 0);
              camera.lookAt(0, 0.1, 0);
            }}
          >
            <hemisphereLight args={["#ffe6cc", "#1a110b", 0.6]} />
            <directionalLight position={[3, 6, 4]} intensity={2.4} color="#fff1e0" />
            <directionalLight position={[-4, 3, -2]} intensity={0.8} color="#ffcfa6" />
            <Environment resolution={64} frames={1}>
              <group>
                <Lightformer intensity={3} form="rect" position={[0, 4, -3]} scale={[6, 3, 1]} color="#fff2df" />
                <Lightformer intensity={1.5} form="ring" position={[-4, 2.5, 3]} scale={2} color="#ffd3aa" />
              </group>
            </Environment>
            <group position={[0, it.lift ?? -0.05, 0]}>
              <Ingredient kind={it.kind} variant={it.variant} />
            </group>
          </Canvas>
        </div>
      ))}
    </main>
  );
}
