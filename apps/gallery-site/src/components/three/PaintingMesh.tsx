"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useTexture } from "@react-three/drei";
import type { ThreeElements } from "@react-three/fiber";
import type { Painting } from "@/lib/types";
import { paintingSrc } from "@/data/paintings";

/** Stretcher-bar depth in scene units (1 unit = 1 m). */
export const CANVAS_DEPTH = 0.045;

/** Height for a painting in the hall: portraits hang a little taller. */
export function hallHeight(p: Painting): number {
  return p.ratio < 1 ? 1.85 : 1.5;
}

type Props = ThreeElements["group"] & {
  painting: Painting;
  /** Scene height of the canvas; width follows the image ratio. */
  height: number;
};

function prepare(t: THREE.Texture | THREE.Texture[]) {
  const tex = Array.isArray(t) ? t[0] : t;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
}

/**
 * A stretched canvas: a thin box with the painting on the front, the
 * painting's average colour wrapped around the edges (as a painter would
 * wrap the ground), and raw canvas on the back.
 */
export function PaintingMesh({ painting, height, ...group }: Props) {
  const map = useTexture(paintingSrc(painting, "tex"), prepare);
  const width = height * painting.ratio;

  const materials = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({ color: painting.tone, roughness: 0.95 });
    const front = new THREE.MeshStandardMaterial({ map, roughness: 0.74, metalness: 0 });
    const back = new THREE.MeshStandardMaterial({ color: "#cfc4ab", roughness: 1 });
    // Box face order: +x, -x, +y, -y, +z (front), -z (back)
    return [edge, edge, edge, edge, front, back];
  }, [map, painting.tone]);

  useEffect(() => () => materials.forEach((m) => m.dispose()), [materials]);

  return (
    <group {...group}>
      <mesh material={materials} castShadow>
        <boxGeometry args={[width, height, CANVAS_DEPTH]} />
      </mesh>
    </group>
  );
}
