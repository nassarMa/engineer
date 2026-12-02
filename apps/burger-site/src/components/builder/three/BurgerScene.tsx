"use client";

import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { layoutStack, type LayerInstance, type PlacedLayer } from "@/lib/burger-stack";

/** The subset of drei's OrbitControls the stack needs. */
type OrbitControlsImpl = { target: THREE.Vector3; enabled: boolean; update: () => void };
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/motion";
import { Board, Ingredient } from "./Ingredients";
import { preloadModels } from "./GltfIngredient";

/**
 * The 3D burger. Every ingredient is a mesh component; positions come from
 * layoutStack, so the picture is a pure function of the configuration.
 * Ingredients drop in when added (from where they were dropped, if dragged),
 * lift out when removed, and can be dragged off the stack to remove them.
 */

export type BurgerSceneHandle = {
  /** Call right before adding an ingredient that was dropped at this screen point. */
  noteDrop: (clientX: number, clientY: number) => void;
};

type Props = {
  stack: LayerInstance[];
  exploded?: boolean;
  /** build: camera looks down into the open burger; finish: three-quarter view of the whole burger. */
  view?: "build" | "finish";
  /** True while an ingredient tile is being dragged over the stage. */
  dropActive?: boolean;
  /** Called when a layer is dragged off the burger. Receives the option id. */
  onRemove?: (optionId: string) => void;
  /** Whether a given instance may be dragged off. */
  removable?: (key: string) => boolean;
  className?: string;
};

type Displayed = LayerInstance & { leaving: boolean };
type DropPoint = { client: THREE.Vector2; at: number };

const EXPLODE_GAP = 0.3;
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
        camera={{ fov: 30, near: 0.1, far: 50, position: [1.9, 2.2, 5.6] }}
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
        <OrbitControls
          makeDefault
          enableZoom={false}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minPolarAngle={0.5}
          maxPolarAngle={1.5}
          rotateSpeed={0.6}
        />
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
        shadow-camera-top={4}
        shadow-camera-bottom={-1}
      />
      <directionalLight position={[-4, 3, -2]} intensity={0.7} color="#ffcfa6" />
      <spotLight position={[0, 5, -6]} intensity={30} angle={0.6} penumbra={0.8} color="#ff9f5c" />
    </>
  );
}

const HOVER_LIFT = 1.35;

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

  // Leaving layers stay mounted until their exit tween ends.
  const [prevStack, setPrevStack] = useState(stack);
  const [leaving, setLeaving] = useState<Displayed[]>([]);
  if (prevStack !== stack) {
    setPrevStack(stack);
    const next = new Set(stack.map((l) => l.key));
    const removed = prevStack.filter((l) => !next.has(l.key)).map((l) => ({ ...l, leaving: true }));
    setLeaving((cur) => [...cur.filter((l) => !next.has(l.key)), ...removed.filter((r) => !cur.some((c) => c.key === r.key))]);
  }
  const layout = useMemo(() => layoutStack(stack, exploded ? EXPLODE_GAP : 0), [stack, exploded]);
  const displayed = useMemo<Displayed[]>(() => {
    const byKey = new Map(stack.map((l, i) => [l.key, i]));
    return [...stack.map((l) => ({ ...l, leaving: false })), ...leaving].sort((a, b) => (byKey.get(a.key) ?? a.order) - (byKey.get(b.key) ?? b.order));
  }, [stack, leaving]);
  const placed = useMemo(() => new Map(layout.layers.map((p) => [p.key, p])), [layout]);
  const building = view === "build";

  // Camera framing follows the stack height and the view; cooperative with OrbitControls.
  const frame = () => ({
    y: layout.height * (building ? 0.5 : 0.45),
    dist: Math.max(building ? 5.6 : 4.9, layout.height * (building ? 2.4 : 2.75)),
    phi: building ? 0.8 : 1.12,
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
    // Drop highlight ring and gentle lift of the whole stack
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

  // Screen point -> world point on a horizontal plane at `y`.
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
          onLeft={() => setLeaving((prev) => prev.filter((x) => x.key !== d.key))}
          dropStart={() => {
            const dp = drop.current;
            if (!dp || performance.now() - dp.at > 1200) return null;
            drop.current = null;
            return projectToPlane(dp.client.x, dp.client.y, layout.height + 0.6);
          }}
          projectToPlane={projectToPlane}
          hover={building && d.kind === "bun-top"}
          removable={!!onRemove && (removable ? removable(d.key) : !d.kind.startsWith("bun"))}
          onRemove={() => onRemove?.(optionIdOf(d.key))}
          getControls={getControls}
          invalidate={invalidate}
        />
      ))}
    </group>
  );
}

function Layer({
  inst,
  placed,
  leaving,
  hover = false,
  onLeft,
  dropStart,
  projectToPlane,
  removable,
  onRemove,
  getControls,
  invalidate,
}: {
  inst: LayerInstance;
  placed?: PlacedLayer;
  leaving: boolean;
  hover?: boolean;
  onLeft: () => void;
  dropStart: () => THREE.Vector3 | null;
  projectToPlane: (x: number, y: number, planeY: number) => THREE.Vector3 | null;
  removable: boolean;
  onRemove: () => void;
  getControls: () => OrbitControlsImpl | null;
  invalidate: () => void;
}) {
  const g = useRef<THREE.Group>(null);
  const known = useRef(false);
  const lastY = useRef(0);
  const dragging = useRef<{ startY: number; moved: boolean } | null>(null);

  // Position tweens: enter, move, leave.
  useEffect(() => {
    const el = g.current;
    if (!el) return;
    const reduced = prefersReducedMotion();
    const tick = () => invalidate();
    if (leaving) {
      if (reduced) {
        onLeft();
        return;
      }
      gsap.to(el.position, { y: lastY.current + 0.9, duration: 0.36, ease: "power2.in", onUpdate: tick, overwrite: true });
      gsap.to(el.scale, { x: 0.9, y: 0.9, z: 0.9, duration: 0.36, ease: "power2.in", onUpdate: tick, onComplete: onLeft });
      return;
    }
    if (!placed) return;
    const restY = placed.y + (hover ? HOVER_LIFT : 0);
    const restRot = hover ? { x: -0.55, z: 0.12 } : { x: 0, z: 0 };
    lastY.current = restY;
    if (!known.current) {
      known.current = true;
      const from = dropStart();
      if (reduced) {
        el.position.set(0, restY, 0);
        el.rotation.set(restRot.x, 0, restRot.z);
        tick();
        return;
      }
      el.position.set(from?.x ?? 0, from?.y ?? restY + 1.1, from?.z ?? 0);
      el.rotation.set(restRot.x, 0, from ? 0.12 : restRot.z);
      el.scale.setScalar(1.04);
      gsap.to(el.position, { x: 0, y: restY, z: 0, duration: 0.72, ease: "back.out(1.35)", onUpdate: tick, overwrite: true });
      gsap.to(el.rotation, { x: restRot.x, z: restRot.z, duration: 0.6, ease: "power2.out", onUpdate: tick });
      gsap.to(el.scale, { x: 1, y: 1, z: 1, duration: 0.6, ease: "power3.out", onUpdate: tick });
      return;
    }
    if (dragging.current) return;
    const landing = inst.kind === "bun-top" && !hover && el.rotation.x !== 0;
    gsap.to(el.position, {
      y: restY,
      duration: reduced ? 0 : landing ? 0.9 : 0.6,
      ease: landing ? "power3.inOut" : "expo.out",
      delay: reduced ? 0 : Math.min(placed.index * 0.022, 0.2),
      onUpdate: tick,
      overwrite: "auto",
    });
    gsap.to(el.rotation, { x: restRot.x, z: restRot.z, duration: reduced ? 0 : landing ? 0.9 : 0.6, ease: "power3.inOut", onUpdate: tick, overwrite: "auto" });
  }, [placed, leaving, hover, inst.kind, onLeft, dropStart, invalidate]);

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
      gsap.to(el.position, { x: hit.x, z: hit.z, duration: 0.12, ease: "power2.out", onUpdate: invalidate, overwrite: "auto" });
      invalidate();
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
        gsap.to(el.position, { x: el.position.x * 1.6, z: el.position.z * 1.6, y: el.position.y - 0.6, duration: 0.3, ease: "power2.in", onUpdate: invalidate });
        onRemove();
      } else {
        gsap.to(el.position, { x: 0, z: 0, y: placed.y, duration: 0.5, ease: "back.out(1.2)", onUpdate: invalidate, overwrite: "auto" });
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  return (
    <group ref={g} onPointerDown={onPointerDown} onPointerOver={(e) => removable && ((e.nativeEvent.target as HTMLElement).style.cursor = "grab")} onPointerOut={(e) => ((e.nativeEvent.target as HTMLElement).style.cursor = "")}>
      <Ingredient kind={inst.kind} variant={inst.variant} seed={inst.seed} />
    </group>
  );
}
