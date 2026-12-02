"use client";

import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import type { BunVariant, IngredientKind } from "@/lib/burger-stack";

/**
 * Baked Blender assets. Each entry points at a GLB in public/models whose
 * meshes carry baked colour, roughness and normal maps. Anything not listed
 * here falls back to the procedural component in Ingredients.tsx, so the
 * pipeline can land one ingredient at a time.
 */
export const MODELS: Partial<Record<string, string>> = {
  patty: "/models/patty.glb",
  cheese: "/models/cheese.glb",
  "bun-top:brioche": "/models/bun-top-brioche.glb",
  "bun-bottom:brioche": "/models/bun-bottom-brioche.glb",
};

export function modelKey(kind: IngredientKind, variant?: BunVariant): string {
  return kind.startsWith("bun") ? `${kind}:${variant ?? "brioche"}` : kind;
}

export function hasModel(kind: IngredientKind, variant?: BunVariant): boolean {
  return !!MODELS[modelKey(kind, variant)];
}

export function preloadModels() {
  // draco=false: the assets use meshopt, which drei decodes locally; Draco would reference a CDN decoder.
  // Preload failures are swallowed here; the render path has its own boundary.
  for (const url of Object.values(MODELS)) {
    if (!url) continue;
    try {
      useGLTF.preload(url, false, true);
    } catch {
      /* handled at render time */
    }
  }
}

/** Renders one GLB; the scene is cloned so several instances (two patties) can coexist. */
export function GltfIngredient({ url, seed = 0 }: { url: string; seed?: number }) {
  const gltf = useGLTF(url, false, true);
  const scene = useMemo(() => {
    const s = gltf.scene.clone(true);
    s.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const m = o as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat?.map) mat.map.anisotropy = 4;
      }
    });
    // a small rotation per instance so stacked copies do not look cloned
    s.rotation.y = seed * 1.9;
    return s;
  }, [gltf.scene, seed]);
  return <primitive object={scene} />;
}
