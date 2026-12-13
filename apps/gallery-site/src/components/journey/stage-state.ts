/**
 * Where each framed canvas sits on the stage, as a pure function of the
 * scroll. The stage is one fixed 3D view; the page behind it is a white
 * gallery wall followed by six coloured rooms.
 *
 *  - On the first wall the six hang together, salon style.
 *  - As the first room slides up, the first canvas travels from its place in
 *    the hang to that room's wall and the other five leave with the white wall.
 *  - Every other canvas is fixed to its own room's wall: it arrives with the
 *    room, tilting as it comes, hangs flat while the room is pinned, and
 *    leaves with it.
 */

export const CAMERA_Z = 10;
export const FOV = 30;

/** The visible plane at z = 0 in scene units, and whether the page is in its one-column layout. */
export type View = { w: number; h: number; compact: boolean };

/** Below this width the page stacks: canvas above, label below. Matches the CSS breakpoint. */
export const COMPACT_BELOW = 900;
export type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number };

export function viewAt(widthPx: number, heightPx: number): View {
  const h = 2 * CAMERA_Z * Math.tan((FOV * Math.PI) / 360);
  return { w: (h * widthPx) / Math.max(1, heightPx), h, compact: widthPx < COMPACT_BELOW };
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

/* ---------- the first wall: six canvases hung together ---------- */

/*
  Centres in units of one landscape canvas height, worked out from the framed
  sizes with an even 0.16 gap. The three columns break at different heights,
  the way a wall hung by eye does.
*/
const HANG_WIDE: Record<string, [number, number]> = {
  jerusalem: [-1.63, 0.616],
  galaxy: [-1.63, -0.818],
  horse: [0, 0.616],
  tide: [0, -0.616],
  swans: [1.63, 0.832],
  map: [1.63, -0.616],
};
const HANG_WIDE_SIZE = { w: 4.74, h: 2.74 };
const HANG_TALL: Record<string, [number, number]> = {
  jerusalem: [-0.83, 1.213],
  horse: [-0.83, -0.201],
  tide: [-0.83, -1.413],
  swans: [0.83, 1.428],
  galaxy: [0.83, 0.216],
  map: [0.83, -1.212],
};
const HANG_TALL_SIZE = { w: 3.17, h: 3.94 };

export function hangPose(file: string, ratio: number, index: number, view: View): Pose {
  const [cx, cy] = (view.compact ? HANG_TALL : HANG_WIDE)[file] ?? [0, 0];
  const unit = view.compact
    ? Math.min((0.9 * view.w) / HANG_TALL_SIZE.w, (0.5 * view.h) / HANG_TALL_SIZE.h)
    : Math.min((0.55 * view.w) / HANG_WIDE_SIZE.w, (0.76 * view.h) / HANG_WIDE_SIZE.h);
  const ox = view.compact ? 0 : 0.19 * view.w;
  const oy = view.compact ? -0.21 * view.h : -0.02 * view.h;
  // Landscape canvases are one unit tall; portraits are one unit wide.
  const s = ratio >= 1 ? unit : unit / ratio;
  // A hair of tilt each: a wall hung by hand never quite lines up.
  const rz = (((index * 37) % 7) - 3) * 0.004;
  return { x: ox + cx * unit, y: oy + cy * unit, z: 0, rx: 0, ry: 0, rz, s };
}

/* ---------- a room: one canvas on its own wall ---------- */

/** Which side of the room the canvas hangs on: +1 right, -1 left. */
export function sideOf(index: number): 1 | -1 {
  return index % 2 === 0 ? 1 : -1;
}

export function featurePose(index: number, ratio: number, view: View): Pose {
  if (view.compact) {
    const s = Math.min(0.37 * view.h, (0.86 * view.w) / ratio);
    return { x: 0, y: 0.165 * view.h, z: 0, rx: 0, ry: 0, rz: 0, s };
  }
  const side = sideOf(index);
  const s = Math.min(0.62 * view.h, (0.42 * view.w) / ratio);
  return { x: side * 0.225 * view.w, y: -0.01 * view.h, z: 0, rx: 0, ry: -side * 0.12, rz: 0, s };
}

/**
 * The canvas while its room is `e` viewport-heights from being pinned:
 * e > 0 the room is still below, e = 0 it is pinned, e < 0 it is leaving.
 */
export function roomPose(index: number, ratio: number, view: View, e: number, still = false): Pose {
  const f = featurePose(index, ratio, view);
  const side = sideOf(index);
  const k = clamp(e, -1.4, 1.4);
  const a = Math.abs(k);
  if (still) return { ...f, y: f.y - k * view.h };
  return {
    x: f.x + side * a * 0.04 * view.w,
    y: f.y - k * view.h * 0.96,
    // Off the wall and towards the viewer while it travels, flat once pinned.
    z: a * 1.1,
    rx: k * 0.5,
    ry: f.ry - side * k * 0.42,
    rz: side * k * 0.07,
    s: f.s,
  };
}

export type StageInput = {
  index: number;
  file: string;
  ratio: number;
  view: View;
  /** How far the first wall has scrolled away, in viewport heights. */
  heroV: number;
  /** This canvas's room offset (see roomPose). */
  e: number;
  /** 0..1 entrance tween: the canvas drops onto its hook. */
  intro: number;
  still?: boolean;
};

export function stagePose(i: StageInput): Pose {
  const hang = hangPose(i.file, i.ratio, i.index, i.view);
  let pose: Pose;
  if (i.heroV >= 1) {
    pose = roomPose(i.index, i.ratio, i.view, i.e, i.still);
  } else if (i.index === 0) {
    // The first canvas stays on screen and travels from the hang to its room.
    const f = featurePose(0, i.ratio, i.view);
    const t = ease(i.heroV);
    const lift = i.still ? 0 : Math.sin(Math.PI * t);
    pose = {
      x: mix(hang.x, f.x, t),
      y: mix(hang.y, f.y, t),
      z: lift * 0.9,
      rx: -lift * 0.12,
      ry: mix(0, f.ry, t) + lift * 0.18,
      rz: mix(hang.rz, 0, t),
      s: mix(hang.s, f.s, t),
    };
  } else {
    // The others are fixed to the white wall and leave with it.
    pose = { ...hang, y: hang.y + i.heroV * i.view.h };
  }
  if (i.intro < 1) {
    const d = 1 - i.intro;
    pose = { ...pose, y: pose.y + d * i.view.h * 1.15, rz: pose.rz + d * 0.14 * (i.index % 2 ? 1 : -1) };
  }
  return pose;
}

/** Shared mutable state between the DOM and the render loop. Not React state. */
export const stageState = {
  root: null as HTMLElement | null,
  pins: [] as (HTMLElement | null)[],
  pointerX: 0,
  pointerY: 0,
  /** One entrance tween value per canvas, 0 to 1. */
  intro: [] as { v: number }[],
};
