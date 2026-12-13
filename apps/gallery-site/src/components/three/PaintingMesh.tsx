"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useTexture } from "@react-three/drei";
import type { ThreeElements } from "@react-three/fiber";
import type { Painting } from "@/lib/types";
import { paintingSrc } from "@/data/paintings";

/*
  A canvas in an oak floater frame, built at unit height (1 tall, `ratio`
  wide) so a single scale sets its size on the wall.

  The painting itself is unlit: it shows the photographed colours exactly,
  whatever the scene lights do. Only the frame takes light, which is what
  gives the object its depth as it turns.
*/
const BAR = 0.024; // frame bar width
const GAP = 0.012; // shadow gap between canvas and frame
const DEPTH = 0.075; // frame depth
const CANVAS_DEPTH = 0.04;
export const OAK = "#c8a26c";

/** Outer size of the framed object for a canvas of unit height. */
export function framedSize(ratio: number): { w: number; h: number } {
  return { w: ratio + 2 * (GAP + BAR), h: 1 + 2 * (GAP + BAR) };
}

function prepare(t: THREE.Texture | THREE.Texture[]) {
  const tex = Array.isArray(t) ? t[0] : t;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
}

type Props = ThreeElements["group"] & { painting: Painting; frame?: string };

export function PaintingMesh({ painting, frame = OAK, ...group }: Props) {
  const map = useTexture(paintingSrc(painting, "tex"), prepare);
  const r = painting.ratio;

  const mats = useMemo(() => {
    const art = new THREE.MeshBasicMaterial({ map, toneMapped: false });
    const edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(painting.tone).multiplyScalar(0.55), toneMapped: false });
    const wood = new THREE.MeshStandardMaterial({ color: frame, roughness: 0.62, metalness: 0 });
    const recess = new THREE.MeshBasicMaterial({ color: "#15110d", toneMapped: false });
    return { art, edge, wood, recess, canvas: [edge, edge, edge, edge, art, edge] };
  }, [map, painting.tone, frame]);

  useEffect(
    () => () => {
      mats.art.dispose();
      mats.edge.dispose();
      mats.wood.dispose();
      mats.recess.dispose();
    },
    [mats],
  );

  const outerW = r + 2 * (GAP + BAR);
  const sideH = 1 + 2 * GAP;
  const barY = 0.5 + GAP + BAR / 2;
  const barX = r / 2 + GAP + BAR / 2;

  return (
    <group {...group}>
      {/* canvas, set back a little from the frame's face */}
      <mesh material={mats.canvas} position={[0, 0, DEPTH / 2 - 0.014 - CANVAS_DEPTH / 2]}>
        <boxGeometry args={[r, 1, CANVAS_DEPTH]} />
      </mesh>
      {/* the dark recess behind the gap */}
      <mesh material={mats.recess} position={[0, 0, -DEPTH / 2 + 0.006]} raycast={() => null}>
        <boxGeometry args={[r + 2 * GAP, sideH, 0.012]} />
      </mesh>
      {/* frame bars */}
      <mesh material={mats.wood} position={[0, barY, 0]}>
        <boxGeometry args={[outerW, BAR, DEPTH]} />
      </mesh>
      <mesh material={mats.wood} position={[0, -barY, 0]}>
        <boxGeometry args={[outerW, BAR, DEPTH]} />
      </mesh>
      <mesh material={mats.wood} position={[-barX, 0, 0]}>
        <boxGeometry args={[BAR, sideH, DEPTH]} />
      </mesh>
      <mesh material={mats.wood} position={[barX, 0, 0]}>
        <boxGeometry args={[BAR, sideH, DEPTH]} />
      </mesh>
    </group>
  );
}

/*
  One shadow texture for every frame: a tight contact shadow and a wide soft
  one, drawn once. The frame covers the middle FRAME_PX of the canvas, so a
  plane SHADOW_SCALE times the frame lines the two up.
*/
const TEX_PX = 256;
const FRAME_PX = 96;
export const SHADOW_SCALE = TEX_PX / FRAME_PX;

let shadowTexture: THREE.CanvasTexture | null = null;
export function getShadowTexture(): THREE.CanvasTexture {
  if (shadowTexture) return shadowTexture;
  const c = document.createElement("canvas");
  c.width = c.height = TEX_PX;
  const g = c.getContext("2d");
  if (g) {
    const o = (TEX_PX - FRAME_PX) / 2;
    // Draw the rectangle off-canvas and keep only its blurred shadow.
    g.shadowOffsetX = TEX_PX * 2;
    g.fillStyle = "#000";
    for (const [blur, alpha] of [
      [34, 0.4],
      [9, 0.5],
    ]) {
      g.shadowBlur = blur;
      g.shadowColor = `rgba(0,0,0,${alpha})`;
      g.fillRect(o - TEX_PX * 2, o, FRAME_PX, FRAME_PX);
    }
  }
  shadowTexture = new THREE.CanvasTexture(c);
  // No mipmaps: their coarse levels smear a faint grey over the whole plane.
  shadowTexture.generateMipmaps = false;
  shadowTexture.minFilter = THREE.LinearFilter;
  return shadowTexture;
}
