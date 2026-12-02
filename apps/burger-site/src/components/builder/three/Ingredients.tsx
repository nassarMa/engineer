"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { INGREDIENT_GEOMETRY, type IngredientKind } from "@/lib/burger-stack";
import { baconTexture, bunTexture, cheeseTexture, crumbTexture, lettuceTexture, onionTexture, pattyTexture, pickleTexture, tomatoTopTexture, type BunVariant } from "./textures";

/**
 * Every ingredient is a real component with procedural geometry and material.
 * Units: the bun radius is 1. Each component is centred on x/z and sits with
 * its base at y = 0; the stack places it by the heights in INGREDIENT_GEOMETRY.
 */

function hash(x: number, y: number, z: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

function displace(geo: THREE.BufferGeometry, fn: (v: THREE.Vector3, i: number) => void) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    fn(v, i);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function lathe(points: [number, number][], segments = 96) {
  return new THREE.LatheGeometry(
    points.map(([x, y]) => new THREE.Vector2(x, y)),
    segments,
  );
}

/* ---------- Buns ---------- */

const bunDome = (variant: BunVariant): [number, number][] => {
  const h = variant === "rustic" ? 0.48 : variant === "potato" ? 0.54 : 0.58;
  const pts: [number, number][] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    // super-ellipse dome: flat-ish top, rounded shoulder, slight tuck at the rim
    const x = Math.sin((t * Math.PI) / 2);
    const y = h * Math.pow(Math.cos((t * Math.PI) / 2), variant === "rustic" ? 0.55 : 0.7);
    pts.push([x * 1.0, 0.1 + y]);
  }
  pts.push([1.0, 0.04], [0.97, 0.0], [0, 0]);
  return pts.reverse();
};

function SesameSeeds({ variant }: { variant: BunVariant }) {
  const mesh = useMemo(() => {
    const count = variant === "brioche" ? 64 : 0;
    const geo = new THREE.SphereGeometry(1, 10, 8);
    const mat = new THREE.MeshStandardMaterial({ color: "#e9d5a6", roughness: 0.55 });
    const inst = new THREE.InstancedMesh(geo, mat, Math.max(count, 1));
    inst.count = count;
    const dummy = new THREE.Object3D();
    const h = 0.62;
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt(hash(i, 1, 2)) * 0.9;
      const a = hash(i, 3, 4) * Math.PI * 2;
      const t = Math.asin(Math.min(r, 1)) / (Math.PI / 2);
      const y = 0.1 + h * Math.pow(Math.cos((t * Math.PI) / 2), 0.7);
      dummy.position.set(Math.cos(a) * r, y + 0.005, Math.sin(a) * r);
      // tilt with the surface
      dummy.lookAt(0, y + 2.2 - r * 1.2, 0);
      dummy.rotateZ(hash(i, 5, 6) * Math.PI);
      dummy.scale.set(0.038, 0.02, 0.022);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = true;
    return inst;
  }, [variant]);
  if (variant !== "brioche") return null;
  return <primitive object={mesh} />;
}

export function BunTop({ variant = "brioche" }: { variant?: BunVariant }) {
  const geo = useMemo(() => {
    const g = lathe(bunDome(variant));
    if (variant === "rustic") {
      displace(g, (v) => {
        const n = (hash(Math.round(v.x * 6), Math.round(v.y * 6), Math.round(v.z * 6)) - 0.5) * 0.012;
        if (v.y > 0.12) v.multiplyScalar(1 + n);
      });
    }
    return g;
  }, [variant]);
  const map = useMemo(() => bunTexture(variant), [variant]);
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial map={map} roughness={variant === "brioche" ? 0.42 : 0.7} metalness={0} />
      </mesh>
      <SesameSeeds variant={variant} />
    </group>
  );
}

export function BunBottom({ variant = "brioche" }: { variant?: BunVariant }) {
  const geo = useMemo(
    () =>
      lathe([
        [0, 0],
        [0.9, 0],
        [0.98, 0.03],
        [1.0, 0.1],
        [1.0, 0.3],
        [0.985, 0.36],
        [0.95, 0.385],
        [0, 0.39],
      ]),
    [],
  );
  const side = useMemo(() => bunTexture(variant), [variant]);
  const crumb = useMemo(() => crumbTexture(), []);
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial map={side} roughness={0.6} />
      </mesh>
      {/* toasted cut face */}
      <mesh position={[0, 0.391, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[0.95, 64]} />
        <meshStandardMaterial map={crumb} roughness={0.9} />
      </mesh>
    </group>
  );
}

/* ---------- Patty ---------- */

export function Patty({ seed = 0 }: { seed?: number }) {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1.06, 1.0, 0.22, 96, 4);
    displace(g, (v) => {
      const a = Math.atan2(v.z, v.x);
      const rad = Math.hypot(v.x, v.z);
      if (rad > 0.5) {
        const n = (hash(Math.round(a * 14) + seed, Math.round(v.y * 20), 1) - 0.5) * 0.07 + Math.sin(a * 9 + seed) * 0.015;
        const k = 1 + n * Math.min(1, (rad - 0.5) / 0.5);
        v.x *= k;
        v.z *= k;
      }
      v.y += (hash(Math.round(v.x * 12) + seed, Math.round(v.z * 12), 2) - 0.5) * 0.02;
    });
    g.translate(0, 0.11, 0);
    return g;
  }, [seed]);
  const map = useMemo(() => pattyTexture(), []);
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial map={map} roughness={0.78} metalness={0.02} />
    </mesh>
  );
}

/* ---------- Cheese ---------- */

export function Cheese({ seed = 0 }: { seed?: number }) {
  const geo = useMemo(() => {
    const size = 1.62;
    const g = new THREE.PlaneGeometry(size, size, 56, 56);
    g.rotateX(-Math.PI / 2);
    g.rotateY(Math.PI / 4 + seed * 0.35);
    const edge = 0.98; // patty radius it rests on
    displace(g, (v) => {
      const d = Math.hypot(v.x, v.z);
      if (d > edge) v.y -= Math.pow(d - edge, 1.7) * 1.25;
      v.y += Math.sin(v.x * 7 + seed) * 0.006 + Math.cos(v.z * 6) * 0.006;
    });
    g.translate(0, 0.03, 0);
    return g;
  }, [seed]);
  const map = useMemo(() => cheeseTexture(), []);
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshPhysicalMaterial map={map} roughness={0.32} clearcoat={0.5} clearcoatRoughness={0.3} side={THREE.DoubleSide} />
    </mesh>
  );
}

/* ---------- Vegetables ---------- */

function Leaf({ seed, radius, rotation, lift }: { seed: number; radius: number; rotation: number; lift: number }) {
  const geo = useMemo(() => {
    const g = new THREE.CircleGeometry(radius, 180, 0, Math.PI * 2);
    g.rotateX(-Math.PI / 2);
    displace(g, (v) => {
      const a = Math.atan2(v.z, v.x);
      const rad = Math.hypot(v.x, v.z);
      const t = rad / radius;
      // ruffled rim: more amplitude toward the edge, two frequencies
      v.y = lift + t * t * (0.12 * Math.sin(a * 8 + seed) + 0.06 * Math.sin(a * 17 + 1.3 + seed * 2) + 0.03 * Math.sin(a * 31)) + 0.015 * Math.sin(rad * 11 + seed);
      const wob = 1 + t * (0.09 * Math.sin(a * 5 + seed) + 0.04 * Math.sin(a * 13 + 2) + 0.02 * Math.sin(a * 29));
      v.x *= wob;
      v.z *= wob;
    });
    return g;
  }, [seed, radius, lift]);
  const map = useMemo(() => lettuceTexture(), []);
  return (
    <mesh geometry={geo} rotation={[0, rotation, 0]} castShadow receiveShadow>
      <meshStandardMaterial map={map} roughness={0.5} side={THREE.DoubleSide} />
    </mesh>
  );
}

export function Lettuce({ seed = 0 }: { seed?: number }) {
  return (
    <group>
      <Leaf seed={seed} radius={1.1} rotation={0.4 + seed} lift={0.02} />
      <Leaf seed={seed + 7} radius={1.04} rotation={2.5 + seed} lift={0.055} />
    </group>
  );
}

export function Tomato({ seed = 0 }: { seed?: number }) {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.86, 0.86, 0.1, 96, 1);
    displace(g, (v) => {
      const a = Math.atan2(v.z, v.x);
      const k = 1 + Math.sin(a * 5 + seed) * 0.012 + Math.sin(a * 11) * 0.006;
      v.x *= k;
      v.z *= k;
    });
    g.translate(0, 0.05, 0);
    return g;
  }, [seed]);
  const top = useMemo(() => tomatoTopTexture(), []);
  const materials = useMemo(
    () => [
      new THREE.MeshPhysicalMaterial({ color: "#c7301e", roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
      new THREE.MeshStandardMaterial({ map: top, roughness: 0.45 }),
      new THREE.MeshStandardMaterial({ map: top, roughness: 0.45 }),
    ],
    [top],
  );
  return <mesh geometry={geo} material={materials} castShadow receiveShadow />;
}

export function Onion({ seed = 0 }: { seed?: number }) {
  const map = useMemo(() => onionTexture(), []);
  const rings = useMemo(
    () => [
      { r: 0.68, x: 0.05, z: -0.04, rot: 0.1 + seed },
      { r: 0.5, x: -0.22, z: 0.18, rot: -0.2 + seed },
      { r: 0.36, x: 0.3, z: 0.22, rot: 0.4 },
    ],
    [seed],
  );
  return (
    <group position={[0, 0.045, 0]}>
      {rings.map((ring, i) => (
        <mesh key={i} position={[ring.x, i * 0.012, ring.z]} rotation={[Math.PI / 2, 0, ring.rot]} castShadow receiveShadow>
          <torusGeometry args={[ring.r, 0.045, 12, 72]} />
          <meshPhysicalMaterial map={map} roughness={0.3} clearcoat={0.4} transmission={0.08} thickness={0.1} />
        </mesh>
      ))}
    </group>
  );
}

export function Pickles({ seed = 0 }: { seed?: number }) {
  const map = useMemo(() => pickleTexture(), []);
  const slices = useMemo(
    () => [
      { x: -0.42, z: 0.12, rot: 0.2 + seed },
      { x: 0.1, z: -0.4, rot: 1.1 + seed },
      { x: 0.42, z: 0.26, rot: 2.0 },
    ],
    [seed],
  );
  return (
    <group>
      {slices.map((s, i) => (
        <mesh key={i} position={[s.x, 0.03, s.z]} rotation={[0, s.rot, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.31, 0.31, 0.055, 40]} />
          <meshStandardMaterial map={map} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

export function Jalapeno({ seed = 0 }: { seed?: number }) {
  const rings = useMemo(
    () => [
      { x: -0.4, z: -0.1, rot: 0.3 + seed },
      { x: 0.15, z: 0.38, rot: 1.2 },
      { x: 0.45, z: -0.25, rot: 2.2 + seed },
      { x: -0.05, z: -0.45, rot: 0.8 },
    ],
    [seed],
  );
  return (
    <group position={[0, 0.045, 0]}>
      {rings.map((r, i) => (
        <mesh key={i} position={[r.x, 0, r.z]} rotation={[Math.PI / 2, 0, r.rot]} castShadow receiveShadow>
          <torusGeometry args={[0.2, 0.05, 10, 40]} />
          <meshPhysicalMaterial color="#5f9a3a" roughness={0.3} clearcoat={0.6} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- Bacon, egg, sauce ---------- */

function BaconStrip({ rotation, seed }: { rotation: number; seed: number }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(2.25, 0.32, 72, 4);
    g.rotateX(-Math.PI / 2);
    displace(g, (v) => {
      v.y = 0.02 + 0.045 * Math.sin(v.x * 6.5 + seed) + 0.02 * Math.sin(v.x * 15 + seed * 2);
      v.z += Math.sin(v.x * 3 + seed) * 0.03;
    });
    return g;
  }, [seed]);
  const map = useMemo(() => baconTexture(), []);
  return (
    <mesh geometry={geo} rotation={[0, rotation, 0]} castShadow receiveShadow>
      <meshPhysicalMaterial map={map} roughness={0.35} clearcoat={0.5} side={THREE.DoubleSide} />
    </mesh>
  );
}

export function Bacon({ seed = 0 }: { seed?: number }) {
  return (
    <group>
      <BaconStrip rotation={0.42 + seed * 0.3} seed={seed} />
      <BaconStrip rotation={-0.5 + seed * 0.3} seed={seed + 3} />
    </group>
  );
}

export function Egg({ seed = 0 }: { seed?: number }) {
  const white = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.82, 0.82, 0.05, 96, 1);
    displace(g, (v) => {
      const a = Math.atan2(v.z, v.x);
      const k = 1 + Math.sin(a * 3 + seed) * 0.08 + Math.sin(a * 7 + 1) * 0.04;
      v.x *= k;
      v.z *= k;
    });
    g.translate(0, 0.025, 0);
    return g;
  }, [seed]);
  return (
    <group>
      <mesh geometry={white} castShadow receiveShadow>
        <meshPhysicalMaterial color="#f8f4ec" roughness={0.3} clearcoat={0.3} />
      </mesh>
      <mesh position={[0.08, 0.05, -0.05]} scale={[0.32, 0.16, 0.32]} castShadow>
        <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color="#f2a21d" roughness={0.2} clearcoat={0.9} />
      </mesh>
    </group>
  );
}

export function Sauce() {
  const geo = useMemo(
    () =>
      lathe(
        [
          [0, 0],
          [0.8, 0],
          [0.82, 0.025],
          [0.72, 0.05],
          [0.45, 0.065],
          [0, 0.07],
        ],
        72,
      ),
    [],
  );
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshPhysicalMaterial color="#f4eee0" roughness={0.22} clearcoat={0.6} />
    </mesh>
  );
}

/* ---------- Dispatch ---------- */

export function Ingredient({ kind, variant, seed = 0 }: { kind: IngredientKind; variant?: BunVariant; seed?: number }) {
  switch (kind) {
    case "bun-top":
      return <BunTop variant={variant} />;
    case "bun-bottom":
      return <BunBottom variant={variant} />;
    case "patty":
      return <Patty seed={seed} />;
    case "cheese":
      return <Cheese seed={seed} />;
    case "bacon":
      return <Bacon seed={seed} />;
    case "lettuce":
      return <Lettuce seed={seed} />;
    case "tomato":
      return <Tomato seed={seed} />;
    case "onion":
      return <Onion seed={seed} />;
    case "pickle":
      return <Pickles seed={seed} />;
    case "jalapeno":
      return <Jalapeno seed={seed} />;
    case "egg":
      return <Egg seed={seed} />;
    case "mayo":
      return <Sauce />;
  }
}

export const INGREDIENT_HEIGHT = INGREDIENT_GEOMETRY;
