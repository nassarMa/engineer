"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { layoutStack, type LayerInstance, type PlacedLayer } from "@/lib/burger-stack";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/motion";
import { Board, Ingredient } from "./Ingredients";
import { preloadModels } from "./GltfIngredient";

/**
 * The 3D burger, animated like a physical object. Every ingredient is a mesh
 * component; positions come from layoutStack, so the picture is a pure
 * function of the configuration.
 *
 * Motion model (after the reference recording): the burger stays closed. When
 * an ingredient arrives, the top bun lifts to make room, the ingredient falls
 * in from above the frame under gravity, squashes on impact, the layers under
 * it dip and recover, and the bun drops back onto the stack with a bounce.
 * When a layer leaves, it pops out and the layers above fall down onto the
 * gap. Dragged-in ingredients fall from where they were released.
 */

export type BurgerSceneHandle = {
  /** Call right before adding an ingredient that was dropped at this screen point. */
  noteDrop: (clientX: number, clientY: number) => void;
};

type Props = {
  stack: LayerInstance[];
  exploded?: boolean;
  /** build: a low side view while building; finish: a slightly higher three-quarter view. */
  view?: "build" | "finish";
  dropActive?: boolean;
  onRemove?: (optionId: string) => void;
  removable?: (key: string) => boolean;
  className?: string;
};

type Displayed = LayerInstance & { leaving: boolean };
type DropPoint = { client: THREE.Vector2; at: number };
type StackEvent = { type: "arrive-start" } | { type: "arrive-end" } | { type: "impact"; index: number } | { type: "leave"; index: number };
type Bus = {
  listeners: Set<(e: StackEvent) => void>;
  emit: (e: StackEvent) => void;
  /** An ingredient started falling. */
  begin: () => void;
  /** An ingredient landed; emits arrive-end when nothing else is in the air. */
  land: () => void;
};

function makeBus(): Bus {
  let inflight = 0;
  const listeners = new Set<(e: StackEvent) => void>();
  const emit = (e: StackEvent) => listeners.forEach((l) => l(e));
  return {
    listeners,
    emit,
    begin: () => {
      inflight++;
    },
    land: () => {
      inflight = Math.max(0, inflight - 1);
      if (inflight === 0) emit({ type: "arrive-end" });
    },
  };
}

/** Squash a layer on impact: the inner group scales so the drop position is unaffected. */
function squash(el: THREE.Object3D | null, strength: number, tick: () => void) {
  if (!el) return;
  gsap
    .timeline({ onUpdate: tick })
    .to(el.scale, { x: 1 + 0.07 * strength, y: 1 - 0.16 * strength, z: 1 + 0.07 * strength, duration: 0.07, ease: "power2.out" })
    .to(el.scale, { x: 1, y: 1, z: 1, duration: 0.55, ease: "elastic.out(1, 0.45)" });
}

const EXPLODE_GAP = 0.3;
const BUN_LIFT = 0.55;
const DROP_FROM = 3.4;
const optionIdOf = (key: string) => key.replace(/-\d+$/, "");

export const BurgerScene = forwardRef<BurgerSceneHandle, Props>(function BurgerScene(
  { stack, exploded = false, view = "finish", dropActive = false, onRemove, removable, className = "" },
  ref,
) {
  const drop = useRef<DropPoint | null>(null);
  useImperativeHandle(ref, () => ({
    noteDrop: (x, y) => {
      drop.current = { client: new THREE.Vector2(x, y), at: performance.now() };
    },
  }));

  return (
    <div className={`relative ${className}`}>
      <Canvas
        shadows="soft"
        dpr={[1, 1.75]}
        frameloop="demand"
        camera={{ fov: 28, near: 0.1, far: 50, position: [1.2, 1.6, 6.2] }}
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}
        style={{ background: "transparent", touchAction: "pan-y" }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          registerGsap();
          preloadModels();
        }}
      >
        <Lights />
        <Stack stack={stack} exploded={exploded} view={view} dropActive={dropActive} onRemove={onRemove} removable={removable} drop={drop} />
        <Board />
        <ContactShadows position={[0, 0.001, 0]} opacity={0.7} scale={5} blur={2.2} far={2.4} resolution={1024} color="#140a04" />
        <Environment resolution={128} frames={1}>
          <group>
            <Lightformer intensity={3} form="rect" position={[0, 4, -3]} scale={[6, 3, 1]} color="#fff2df" />
            <Lightformer intensity={1.6} form="ring" position={[-4, 2.5, 3]} scale={2.2} color="#ffd3aa" />
            <Lightformer intensity={0.9} form="rect" position={[4, 1.2, 2.5]} scale={[2, 2, 1]} color="#ffffff" />
          </group>
        </Environment>
        <OrbitControls makeDefault enableZoom={false} enablePan={false} enableDamping dampingFactor={0.08} minPolarAngle={0.9} maxPolarAngle={1.5} rotateSpeed={0.6} />
      </Canvas>
    </div>
  );
});

function Lights() {
  return (
    <>
      <hemisphereLight args={["#ffe6cc", "#1a110b", 0.5]} />
      <directionalLight
        position={[3.2, 6, 4.5]}
        intensity={2.4}
        color="#fff1e0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={6}
        shadow-camera-bottom={-1}
      />
      <directionalLight position={[-4, 3, -2]} intensity={0.7} color="#ffcfa6" />
      <spotLight position={[0, 5, -6]} intensity={30} angle={0.6} penumbra={0.8} color="#ff9f5c" />
    </>
  );
}

type OrbitControlsImpl = { target: THREE.Vector3; enabled: boolean; update: () => void };

function Stack({
  stack,
  exploded,
  view,
  dropActive,
  onRemove,
  removable,
  drop,
}: Required<Pick<Props, "stack" | "exploded" | "dropActive" | "view">> & Pick<Props, "onRemove" | "removable"> & { drop: React.MutableRefObject<DropPoint | null> }) {
  const invalidate = useThree((s) => s.invalidate);
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const getState = useThree((s) => s.get);
  const getControls = () => (getState().controls as unknown as OrbitControlsImpl | null) ?? null;
  const group = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const [bus] = useState(makeBus);

  // Leaving layers stay mounted until their exit tween ends; arriving layers get an order for staggered drops.
  const [prevStack, setPrevStack] = useState(stack);
  const [leaving, setLeaving] = useState<Displayed[]>([]);
  const [arrivals, setArrivals] = useState(() => new Map<string, number>());
  if (prevStack !== stack) {
    setPrevStack(stack);
    const next = new Set(stack.map((l) => l.key));
    const prevKeys = new Set(prevStack.map((l) => l.key));
    const removed = prevStack.filter((l) => !next.has(l.key)).map((l) => ({ ...l, leaving: true }));
    setLeaving((cur) => [...cur.filter((l) => !next.has(l.key)), ...removed.filter((r) => !cur.some((c) => c.key === r.key))]);
    const next2 = new Map(arrivals);
    let n = 0;
    for (const l of stack) if (!prevKeys.has(l.key)) next2.set(l.key, n++);
    setArrivals(next2);
  }
  const layout = useMemo(() => layoutStack(stack, exploded ? EXPLODE_GAP : 0), [stack, exploded]);
  const displayed = useMemo<Displayed[]>(() => {
    const byKey = new Map(stack.map((l, i) => [l.key, i]));
    return [...stack.map((l) => ({ ...l, leaving: false })), ...leaving].sort((a, b) => (byKey.get(a.key) ?? a.order) - (byKey.get(b.key) ?? b.order));
  }, [stack, leaving]);
  const placed = useMemo(() => new Map(layout.layers.map((p) => [p.key, p])), [layout]);
  const building = view === "build";

  // Camera framing follows the stack height; a low side view while building so drops read.
  const frame = () => ({
    y: layout.height * 0.5,
    dist: Math.max(5.4, layout.height * 2.6),
    phi: building ? 1.22 : 1.1,
  });
  const target = useRef(frame());
  useEffect(() => {
    target.current = frame();
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layout.height, building, invalidate]);
  const sph = useRef(new THREE.Spherical());
  useFrame((state) => {
    const controls = state.controls as unknown as OrbitControlsImpl | null;
    if (!controls) return;
    const t = controls.target;
    const offset = camera.position.clone().sub(t);
    sph.current.setFromVector3(offset);
    const nd = THREE.MathUtils.lerp(sph.current.radius, target.current.dist, 0.08);
    const nphi = THREE.MathUtils.lerp(sph.current.phi, target.current.phi, 0.06);
    const ny = THREE.MathUtils.lerp(t.y, target.current.y, 0.08);
    const moving = Math.abs(nd - sph.current.radius) > 0.0008 || Math.abs(ny - t.y) > 0.0008 || Math.abs(nphi - sph.current.phi) > 0.0006;
    if (moving) {
      t.y = ny;
      sph.current.radius = nd;
      sph.current.phi = nphi;
      camera.position.copy(t).add(offset.setFromSpherical(sph.current));
      controls.update();
      invalidate();
    }
    if (group.current && ring.current) {
      const s = THREE.MathUtils.lerp(group.current.scale.x, dropActive ? 1.025 : 1, 0.15);
      group.current.scale.setScalar(s);
      const mat = ring.current.material as THREE.MeshBasicMaterial;
      const o = THREE.MathUtils.lerp(mat.opacity, dropActive ? 0.85 : 0, 0.15);
      mat.opacity = o;
      ring.current.visible = o > 0.01;
      if (Math.abs(s - (dropActive ? 1.025 : 1)) > 0.001 || Math.abs(o - (dropActive ? 0.85 : 0)) > 0.005) invalidate();
    }
  });

  const projectToPlane = (clientX: number, clientY: number, y: number) => {
    const rect = gl.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y);
    const hit = new THREE.Vector3();
    return ray.ray.intersectPlane(plane, hit) ? hit : null;
  };

  return (
    <group ref={group}>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} visible={false}>
        <ringGeometry args={[1.18, 1.3, 96]} />
        <meshBasicMaterial color="#f2541b" transparent opacity={0} toneMapped={false} />
      </mesh>
      {displayed.map((d) => (
        <Layer
          key={d.key}
          inst={d}
          placed={placed.get(d.key)}
          leaving={d.leaving}
          arrivalIndex={arrivals.get(d.key) ?? 0}
          onLeft={() => setLeaving((prev) => prev.filter((x) => x.key !== d.key))}
          dropStart={() => {
            const dp = drop.current;
            if (!dp || performance.now() - dp.at > 1200) return null;
            drop.current = null;
            return projectToPlane(dp.client.x, dp.client.y, layout.height + 0.6);
          }}
          projectToPlane={projectToPlane}
          removable={!!onRemove && (removable ? removable(d.key) : !d.kind.startsWith("bun"))}
          onRemove={() => onRemove?.(optionIdOf(d.key))}
          getControls={getControls}
          invalidate={invalidate}
          bus={bus}
        />
      ))}
    </group>
  );
}

function Layer({
  inst,
  placed,
  leaving,
  arrivalIndex,
  onLeft,
  dropStart,
  projectToPlane,
  removable,
  onRemove,
  getControls,
  invalidate,
  bus,
}: {
  inst: LayerInstance;
  placed?: PlacedLayer;
  leaving: boolean;
  arrivalIndex: number;
  onLeft: () => void;
  dropStart: () => THREE.Vector3 | null;
  projectToPlane: (x: number, y: number, planeY: number) => THREE.Vector3 | null;
  removable: boolean;
  onRemove: () => void;
  getControls: () => OrbitControlsImpl | null;
  invalidate: () => void;
  bus: Bus;
}) {
  const g = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const known = useRef(false);
  const restY = useRef(0);
  const indexRef = useRef(0);
  const lifted = useRef(false);
  const dragging = useRef<{ startY: number; moved: boolean } | null>(null);
  const isBunTop = inst.kind === "bun-top";
  const tick = invalidate;

  // Listen to stack events: the bun lifts and settles; layers below an impact dip.
  useEffect(() => {
    const on = (e: StackEvent) => {
      const el = g.current;
      if (!el || !placed || prefersReducedMotion()) return;
      if (isBunTop) {
        if (e.type === "arrive-start" && !lifted.current) {
          lifted.current = true;
          gsap.to(el.position, { y: restY.current + BUN_LIFT, duration: 0.28, ease: "power2.out", onUpdate: tick, overwrite: "auto" });
        }
        if (e.type === "arrive-end" && lifted.current) {
          lifted.current = false;
          gsap
            .timeline({ onUpdate: tick })
            .to(el.position, { y: restY.current, duration: 0.3, ease: "power2.in", overwrite: "auto" })
            .add(() => squash(inner.current, 0.55, tick))
            .to(el.position, { y: restY.current + 0.05, duration: 0.12, ease: "power1.out" })
            .to(el.position, { y: restY.current, duration: 0.22, ease: "power2.in" });
        }
        return;
      }
      if (e.type === "impact" && indexRef.current < e.index && !dragging.current) {
        const depth = e.index - indexRef.current;
        const amount = 0.028 * Math.max(0.25, 1 - depth * 0.18);
        gsap
          .timeline({ delay: depth * 0.018, onUpdate: tick })
          .to(el.position, { y: restY.current - amount, duration: 0.09, ease: "power2.out", overwrite: "auto" })
          .to(el.position, { y: restY.current, duration: 0.45, ease: "elastic.out(1, 0.5)" });
      }
    };
    bus.listeners.add(on);
    return () => {
      bus.listeners.delete(on);
    };
  }, [bus, isBunTop, placed, tick]);

  // Position: enter (gravity drop), move (fall or rise), leave (pop out).
  useEffect(() => {
    const el = g.current;
    if (!el) return;
    const reduced = prefersReducedMotion();
    if (leaving) {
      if (reduced) {
        onLeft();
        return;
      }
      bus.emit({ type: "leave", index: indexRef.current });
      const side = Math.random() > 0.5 ? 1 : -1;
      gsap
        .timeline({ onUpdate: tick, onComplete: onLeft })
        .to(el.position, { y: restY.current + 0.35, duration: 0.16, ease: "power2.out", overwrite: true })
        .to(el.position, { x: side * 2.4, y: restY.current - 0.6, duration: 0.42, ease: "power2.in" }, ">-0.02")
        .to(el.rotation, { z: side * 0.5, duration: 0.5, ease: "power1.in" }, "<")
        .to(el.scale, { x: 0.9, y: 0.9, z: 0.9, duration: 0.5 }, "<");
      return;
    }
    if (!placed) return;
    indexRef.current = placed.index;
    const prevRest = restY.current;
    restY.current = placed.y;
    const targetY = placed.y + (isBunTop && lifted.current ? BUN_LIFT : 0);

    if (!known.current) {
      known.current = true;
      const from = dropStart();
      if (reduced || inst.kind === "bun-bottom" || (isBunTop && arrivalIndex === 0 && placed.index <= 1)) {
        el.position.set(0, targetY, 0);
        tick();
        return;
      }
      // Gravity drop from above the frame (or from the drop point), staggered per arrival.
      const startY = from ? Math.max(from.y, placed.y + 1.2) : placed.y + DROP_FROM;
      el.position.set(from?.x ?? 0, startY, from?.z ?? 0);
      el.rotation.set(0, 0, from ? 0.1 : 0);
      bus.begin();
      bus.emit({ type: "arrive-start" });
      const fall = Math.sqrt((startY - placed.y) / DROP_FROM) * 0.5;
      gsap
        .timeline({ delay: 0.12 + arrivalIndex * 0.16, onUpdate: tick })
        .to(el.position, { x: 0, y: placed.y, z: 0, duration: fall, ease: "power2.in", overwrite: true })
        .to(el.rotation, { z: 0, duration: fall, ease: "power1.in" }, "<")
        .add(() => {
          squash(inner.current, 1, tick);
          bus.emit({ type: "impact", index: placed.index });
          bus.land();
        });
      return;
    }
    if (dragging.current) return;
    const falling = targetY < prevRest + (isBunTop && lifted.current ? BUN_LIFT : 0) - 0.001;
    if (reduced) {
      el.position.y = targetY;
      tick();
      return;
    }
    if (falling && !isBunTop) {
      // Layers above a removed one fall onto the gap and land with a small squash.
      gsap
        .timeline({ delay: Math.min(placed.index * 0.02, 0.12), onUpdate: tick })
        .to(el.position, { y: targetY, duration: 0.3, ease: "power2.in", overwrite: "auto" })
        .add(() => squash(inner.current, 0.6, tick));
      return;
    }
    gsap.to(el.position, { y: targetY, duration: isBunTop && lifted.current ? 0.2 : 0.5, ease: "power3.out", delay: Math.min(placed.index * 0.018, 0.16), onUpdate: tick, overwrite: "auto" });
  }, [placed, leaving, isBunTop, arrivalIndex, inst.kind, onLeft, dropStart, tick, bus]);

  // Drag a layer sideways off the burger to remove it.
  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!removable || leaving || !placed) return;
    e.stopPropagation();
    dragging.current = { startY: placed.y, moved: false };
    const controls = getControls();
    if (controls) controls.enabled = false;
    const el = g.current!;
    const planeY = placed.y + 0.05;
    const move = (ev: PointerEvent) => {
      const hit = projectToPlane(ev.clientX, ev.clientY, planeY);
      if (!hit || !dragging.current) return;
      dragging.current.moved = true;
      gsap.to(el.position, { x: hit.x, z: hit.z, duration: 0.12, ease: "power2.out", onUpdate: tick, overwrite: "auto" });
      tick();
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (controls) controls.enabled = true;
      const r = Math.hypot(el.position.x, el.position.z);
      const wasDrag = dragging.current?.moved;
      dragging.current = null;
      if (wasDrag && r > 1.35) {
        onRemove();
      } else {
        gsap.to(el.position, { x: 0, z: 0, y: placed.y, duration: 0.5, ease: "back.out(1.2)", onUpdate: tick, overwrite: "auto" });
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  return (
    <group ref={g} onPointerDown={onPointerDown} onPointerOver={(e) => removable && ((e.nativeEvent.target as HTMLElement).style.cursor = "grab")} onPointerOut={(e) => ((e.nativeEvent.target as HTMLElement).style.cursor = "")}>
      <group ref={inner}>
        <Ingredient kind={inst.kind} variant={inst.variant} seed={inst.seed} />
      </group>
    </group>
  );
}
