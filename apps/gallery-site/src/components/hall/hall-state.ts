/**
 * Mutable scroll state shared between the DOM (ScrollTrigger) and the 3D
 * scene (useFrame). A plain object, not React state, so the render loop can
 * read it every frame without re-rendering anything.
 */
export const hallState = {
  /** 0..1 scroll progress through the hall. */
  progress: 0,
  /** Pointer position, -1..1 on both axes, for the camera parallax. */
  pointerX: 0,
  pointerY: 0,
  /** 0..1 entrance tween, pulls the camera forward on first load. */
  intro: 0,
};

/** Spacing between hung works along the hall, in metres. */
export const HALL_STEP = 7;
export const EYE = 1.55;

export type Spot = { x: number; y: number; z: number; rotY: number };

/** How far from the centre line a work hangs: wide enough that the walk never crosses a canvas edge. */
export const HANG_X = 2.0;

/** Where work `k` hangs: the first on the right, then alternating, each turned slightly to face the walker. */
export function spotFor(k: number): Spot {
  const right = k % 2 === 0;
  return { x: right ? HANG_X : -HANG_X, y: EYE, z: -k * HALL_STEP, rotY: right ? -0.22 : 0.22 };
}

/** Lens and standing distance differ by orientation: a phone needs a wide lens and hangs the work lower in frame. */
export function lensFor(portrait: boolean): { fov: number } {
  return { fov: portrait ? 74 : 36 };
}

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

export type CameraPose = { x: number; y: number; z: number; lookX: number; lookY: number; lookZ: number };

function stand(k: number, portrait: boolean): CameraPose {
  const s = spotFor(k);
  if (portrait) {
    // Nearly square on, closer, looking a little above the work so it sits under the label.
    return { x: s.x * 0.85, y: EYE + 0.1, z: s.z + 3.6, lookX: s.x, lookY: EYE + 0.85, lookZ: s.z };
  }
  // Off to the side of the walk, looking across at the work so it sits in the far half of the frame.
  return { x: s.x * 0.25, y: EYE, z: s.z + 4.1, lookX: s.x * 0.55, lookY: EYE - 0.05, lookZ: s.z };
}

/**
 * Camera pose for a scroll progress. The page has one intro section and one
 * section per work. In each work section the camera dwells for the first
 * third (the label is readable), then walks to the next work.
 */
export function cameraFor(progress: number, count: number, portrait = false): CameraPose {
  const sections = count + 1;
  const u = Math.min(sections, Math.max(0, progress * sections));
  if (u < 1) {
    const t = 1 - Math.pow(1 - u, 3);
    const s0 = stand(0, portrait);
    return { ...s0, x: s0.x * t, z: s0.z + 3.5 * (1 - t), lookX: s0.lookX * t };
  }
  const k = Math.min(count - 1, Math.floor(u - 1));
  const f = u - 1 - k;
  const travel = smoothstep(0.32, 1, f);
  const a = stand(k, portrait);
  if (k === count - 1) {
    // Last work: step back and centre for the closing label.
    return {
      ...a,
      x: a.x * (1 - travel),
      z: a.z + 2.4 * travel,
      lookX: a.lookX * (1 - travel),
      lookY: a.lookY + 0.1 * travel,
    };
  }
  const b = stand(k + 1, portrait);
  const mix = (p: number, q: number) => p + (q - p) * travel;
  return {
    x: mix(a.x, b.x),
    y: a.y,
    z: mix(a.z, b.z),
    lookX: mix(a.lookX, b.lookX),
    lookY: a.lookY,
    lookZ: mix(a.lookZ, b.lookZ),
  };
}

/** Index of the work the camera is nearest to, for the side rail. */
export function activeIndex(progress: number, count: number): number {
  const u = progress * (count + 1);
  if (u < 0.6) return -1;
  return Math.min(count - 1, Math.max(0, Math.round(u - 1.35)));
}
