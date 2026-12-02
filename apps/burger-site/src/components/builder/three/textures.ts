"use client";

import * as THREE from "three";

/**
 * Procedural canvas textures for the ingredient materials. Everything is
 * generated once per kind on the client, so there are no image downloads and
 * every ingredient shares the same grain and warmth.
 */

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvas(size: number) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  return c;
}

function finish(c: HTMLCanvasElement, repeat = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 4;
  return t;
}

function speckle(ctx: CanvasRenderingContext2D, size: number, count: number, color: string, rMin: number, rMax: number, r: () => number, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const x = r() * size;
    const y = r() * size;
    const rad = rMin + r() * (rMax - rMin);
    ctx.beginPath();
    ctx.ellipse(x, y, rad, rad * (0.6 + r() * 0.6), r() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function grain(ctx: CanvasRenderingContext2D, size: number, strength: number, r: () => number) {
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * strength;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);
}

const cache = new Map<string, THREE.CanvasTexture>();
function memo(key: string, make: () => THREE.CanvasTexture) {
  let t = cache.get(key);
  if (!t) {
    t = make();
    cache.set(key, t);
  }
  return t;
}

export type BunVariant = "brioche" | "potato" | "rustic";

export function bunTexture(variant: BunVariant) {
  return memo(`bun-${variant}`, () => {
    const size = 512;
    const c = canvas(size);
    const ctx = c.getContext("2d")!;
    const r = rng(variant === "brioche" ? 11 : variant === "potato" ? 12 : 13);
    const base = variant === "brioche" ? "#c47a2c" : variant === "potato" ? "#d6a85e" : "#95592f";
    const light = variant === "brioche" ? "#e4a85a" : variant === "potato" ? "#ead09a" : "#b67d4a";
    const dark = variant === "brioche" ? "#9e5f22" : variant === "potato" ? "#b8854a" : "#6d3f1f";
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);
    // soft mottling
    for (let i = 0; i < 90; i++) {
      const g = ctx.createRadialGradient(r() * size, r() * size, 0, 0, 0, 0);
      const x = r() * size;
      const y = r() * size;
      const rad = 30 + r() * 90;
      const gg = ctx.createRadialGradient(x, y, 0, x, y, rad);
      gg.addColorStop(0, r() > 0.5 ? light : dark);
      gg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = gg;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      void g;
    }
    ctx.globalAlpha = 1;
    // bake: darker, glossier crown (canvas top maps to the top of the lathe profile)
    const bake = ctx.createLinearGradient(0, 0, 0, size);
    bake.addColorStop(0, "rgba(70,30,5,0.42)");
    bake.addColorStop(0.35, "rgba(70,30,5,0.1)");
    bake.addColorStop(0.7, "rgba(255,220,160,0.08)");
    bake.addColorStop(1, "rgba(255,230,180,0.14)");
    ctx.fillStyle = bake;
    ctx.fillRect(0, 0, size, size);
    if (variant === "rustic") speckle(ctx, size, 1100, "#f3e6cf", 0.6, 1.6, r, 0.7); // flour dust
    if (variant === "brioche") speckle(ctx, size, 300, "#f1c27a", 0.8, 2.2, r, 0.35); // egg-wash sheen flecks
    grain(ctx, size, 18, r);
    const t = finish(c);
    t.wrapS = THREE.MirroredRepeatWrapping;
    t.repeat.set(2, 1);
    return t;
  });
}

export function crumbTexture() {
  return memo("crumb", () => {
    const size = 256;
    const c = canvas(size);
    const ctx = c.getContext("2d")!;
    const r = rng(21);
    ctx.fillStyle = "#e9cf98";
    ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, 900, "#f6e6bf", 1, 3, r, 0.7);
    speckle(ctx, size, 400, "#c9a265", 1, 3.5, r, 0.6);
    // toasted ring
    const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size * 0.5);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(120,70,20,0.55)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    grain(ctx, size, 14, r);
    return finish(c);
  });
}

export function pattyTexture() {
  return memo("patty", () => {
    const size = 512;
    const c = canvas(size);
    const ctx = c.getContext("2d")!;
    const r = rng(31);
    ctx.fillStyle = "#5a3826";
    ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, 2600, "#7a4e34", 1.5, 5, r, 0.55);
    speckle(ctx, size, 1400, "#3a2115", 1.5, 6, r, 0.6);
    speckle(ctx, size, 500, "#8c5a3c", 1, 3, r, 0.5);
    speckle(ctx, size, 160, "#2a150c", 3, 12, r, 0.55); // char
    grain(ctx, size, 22, r);
    return finish(c, 2);
  });
}

export function cheeseTexture() {
  return memo("cheese", () => {
    const size = 256;
    const c = canvas(size);
    const ctx = c.getContext("2d")!;
    const r = rng(41);
    ctx.fillStyle = "#f2a52c";
    ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, 300, "#f7b94a", 4, 14, r, 0.35);
    speckle(ctx, size, 120, "#e08f18", 4, 12, r, 0.25);
    grain(ctx, size, 6, r);
    return finish(c);
  });
}

export function tomatoTopTexture() {
  return memo("tomato-top", () => {
    const size = 512;
    const c = canvas(size);
    const ctx = c.getContext("2d")!;
    const r = rng(51);
    const cx = size / 2;
    ctx.fillStyle = "#d8422c";
    ctx.fillRect(0, 0, size, size);
    // flesh gradient
    const g = ctx.createRadialGradient(cx, cx, size * 0.05, cx, cx, size * 0.5);
    g.addColorStop(0, "#f0d7b0");
    g.addColorStop(0.22, "#e8604a");
    g.addColorStop(0.75, "#d9402a");
    g.addColorStop(1, "#b92f1e");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    // seed pockets
    const pockets = 6;
    for (let i = 0; i < pockets; i++) {
      const a = (i / pockets) * Math.PI * 2 + 0.3;
      const px = cx + Math.cos(a) * size * 0.26;
      const py = cx + Math.sin(a) * size * 0.26;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);
      ctx.fillStyle = "#f3b19a";
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.1, size * 0.062, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#f7e2a8";
      for (let s = 0; s < 9; s++) {
        ctx.beginPath();
        ctx.ellipse((r() - 0.5) * size * 0.14, (r() - 0.5) * size * 0.08, 4.5, 2.5, r() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // skin ring
    ctx.strokeStyle = "#a9271b";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(cx, cx, size * 0.487, 0, Math.PI * 2);
    ctx.stroke();
    grain(ctx, size, 8, r);
    return finish(c);
  });
}

export function baconTexture() {
  return memo("bacon", () => {
    const size = 512;
    const c = canvas(size);
    const ctx = c.getContext("2d")!;
    const r = rng(61);
    ctx.fillStyle = "#a63a2a";
    ctx.fillRect(0, 0, size, size);
    // fat streaks along x
    const streaks = [0.12, 0.3, 0.55, 0.72, 0.9];
    for (const s of streaks) {
      ctx.beginPath();
      ctx.moveTo(0, s * size);
      for (let x = 0; x <= size; x += 16) ctx.lineTo(x, s * size + Math.sin(x / 40 + s * 10) * 10);
      ctx.lineWidth = 10 + r() * 14;
      ctx.strokeStyle = "#ead0b4";
      ctx.globalAlpha = 0.85;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    speckle(ctx, size, 500, "#7f2518", 2, 7, r, 0.5);
    speckle(ctx, size, 300, "#c75a44", 2, 6, r, 0.4);
    grain(ctx, size, 14, r);
    return finish(c);
  });
}

export function lettuceTexture() {
  return memo("lettuce", () => {
    const size = 512;
    const c = canvas(size);
    const ctx = c.getContext("2d")!;
    const r = rng(71);
    const cx = size / 2;
    const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, size * 0.5);
    g.addColorStop(0, "#d9e3a6");
    g.addColorStop(0.45, "#9ec44f");
    g.addColorStop(1, "#5f9a33");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    // veins radiating
    ctx.strokeStyle = "rgba(235,245,200,0.7)";
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + r() * 0.2;
      ctx.lineWidth = 1.2 + r() * 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cx);
      let x = cx;
      let y = cx;
      for (let s = 0; s < 14; s++) {
        x += Math.cos(a + (r() - 0.5) * 0.6) * size * 0.04;
        y += Math.sin(a + (r() - 0.5) * 0.6) * size * 0.04;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    grain(ctx, size, 10, r);
    return finish(c);
  });
}

export function pickleTexture() {
  return memo("pickle", () => {
    const size = 256;
    const c = canvas(size);
    const ctx = c.getContext("2d")!;
    const r = rng(81);
    const cx = size / 2;
    const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, size * 0.5);
    g.addColorStop(0, "#c9d47a");
    g.addColorStop(0.7, "#8fae3c");
    g.addColorStop(1, "#4f7a24");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    speckle(ctx, size, 70, "#e6ebb0", 3, 9, r, 0.6);
    ctx.strokeStyle = "#3f6a1c";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, cx, size * 0.48, 0, Math.PI * 2);
    ctx.stroke();
    grain(ctx, size, 10, r);
    return finish(c);
  });
}

export function onionTexture() {
  return memo("onion", () => {
    const size = 256;
    const c = canvas(size);
    const ctx = c.getContext("2d")!;
    const r = rng(91);
    ctx.fillStyle = "#e6d6ee";
    ctx.fillRect(0, 0, size, size);
    // purple skin band along v
    const g = ctx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, "#b4469a");
    g.addColorStop(0.18, "rgba(180,70,154,0)");
    g.addColorStop(0.82, "rgba(180,70,154,0)");
    g.addColorStop(1, "#b4469a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    grain(ctx, size, 6, r);
    return finish(c);
  });
}

/** Grayscale copy of a texture's canvas for use as a bump map. */
export function bumpOf(key: string, source: THREE.CanvasTexture, contrast = 1.6): THREE.CanvasTexture {
  return memo(`bump-${key}`, () => {
    const src = source.image as HTMLCanvasElement;
    const c = canvas(src.width);
    const ctx = c.getContext("2d")!;
    ctx.drawImage(src, 0, 0);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const v = Math.max(0, Math.min(255, 128 + (l - 128) * contrast));
      d[i] = d[i + 1] = d[i + 2] = v;
    }
    ctx.putImageData(img, 0, 0);
    const t = finish(c, 1);
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = source.wrapS;
    t.wrapT = source.wrapT;
    t.repeat.copy(source.repeat);
    return t;
  });
}

export function woodTexture() {
  return memo("wood", () => {
    const size = 1024;
    const c = canvas(size);
    const ctx = c.getContext("2d")!;
    const r = rng(101);
    ctx.fillStyle = "#3a241a";
    ctx.fillRect(0, 0, size, size);
    // planks
    const plank = size / 5;
    for (let i = 0; i < 5; i++) {
      const y = i * plank;
      const tone = 0.9 + r() * 0.25;
      ctx.fillStyle = `rgb(${Math.round(50 * tone)}, ${Math.round(31 * tone)}, ${Math.round(22 * tone)})`;
      ctx.fillRect(0, y, size, plank - 3);
      // grain lines
      for (let g = 0; g < 70; g++) {
        ctx.beginPath();
        const gy = y + r() * plank;
        ctx.moveTo(0, gy);
        for (let x = 0; x <= size; x += 32) ctx.lineTo(x, gy + Math.sin(x / 90 + g) * 3 + (r() - 0.5) * 2);
        ctx.strokeStyle = `rgba(${r() > 0.5 ? "20,10,5" : "120,80,50"},${0.08 + r() * 0.12})`;
        ctx.lineWidth = 0.6 + r() * 1.6;
        ctx.stroke();
      }
    }
    grain(ctx, size, 10, r);
    return finish(c, 1);
  });
}

export function disposeTextures() {
  for (const t of cache.values()) t.dispose();
  cache.clear();
}
