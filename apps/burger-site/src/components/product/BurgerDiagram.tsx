"use client";

import type { BurgerLayer, Product, SelectedOption } from "@/lib/types";

/**
 * Flat side-view diagram of the configured burger. It is a diagram on purpose:
 * the photos sell the food, this shows what you chose. Layers animate in and
 * out with CSS transitions on transform and opacity only.
 */

type Layer = { id: string; kind: BurgerLayer | "bun-top" | "bun-bottom" };

const HEIGHT: Record<Layer["kind"], number> = {
  "bun-top": 40,
  "bun-bottom": 24,
  patty: 16,
  cheese: 7,
  bacon: 8,
  egg: 10,
  tomato: 8,
  onion: 6,
  pickle: 6,
  jalapeno: 6,
  lettuce: 12,
  sauce: 6,
};

/** Resolve the layer list from the product and the current selection. */
export function resolveLayers(product: Product, options: SelectedOption[]): Layer[] {
  const base = new Set<BurgerLayer>(product.layers ?? ["patty"]);
  const added: BurgerLayer[] = [];
  let patties = base.has("patty") ? 1 : 0;

  for (const choice of options) {
    const group = product.optionGroups.find((g) => g.id === choice.groupId);
    const option = group?.options.find((o) => o.id === choice.optionId);
    if (!option) continue;
    if (option.patties) patties = option.patties;
    if (option.removeLayer) base.delete(option.removeLayer);
    if (option.layer) added.push(option.layer);
  }

  const has = (l: BurgerLayer) => base.has(l) || added.includes(l);
  const extraCheese = added.filter((l) => l === "cheese").length;
  const layers: Layer[] = [{ id: "bun-bottom", kind: "bun-bottom" }];

  for (let i = 0; i < patties; i++) {
    layers.push({ id: `patty-${i}`, kind: "patty" });
    if (base.has("cheese") || i < extraCheese) layers.push({ id: `cheese-${i}`, kind: "cheese" });
  }
  for (let i = patties; i < extraCheese; i++) layers.push({ id: `cheese-x-${i}`, kind: "cheese" });
  if (has("bacon")) layers.push({ id: "bacon", kind: "bacon" });
  if (has("egg")) layers.push({ id: "egg", kind: "egg" });
  if (has("onion")) layers.push({ id: "onion", kind: "onion" });
  if (has("pickle")) layers.push({ id: "pickle", kind: "pickle" });
  if (has("jalapeno")) layers.push({ id: "jalapeno", kind: "jalapeno" });
  if (has("tomato")) layers.push({ id: "tomato", kind: "tomato" });
  if (has("lettuce")) layers.push({ id: "lettuce", kind: "lettuce" });
  if (has("sauce")) layers.push({ id: "sauce", kind: "sauce" });
  layers.push({ id: "bun-top", kind: "bun-top" });
  return layers;
}

const W = 200;
const X0 = 20;
const X1 = 180;

function Shape({ kind }: { kind: Layer["kind"] }) {
  const h = HEIGHT[kind];
  switch (kind) {
    case "bun-top":
      return (
        <g>
          <path d={`M${X0},${h} Q${X0},4 ${W / 2},2 Q${X1},4 ${X1},${h} Z`} fill="#d9984a" />
          <path d={`M${X0 + 8},${h} Q${X0 + 10},12 ${W / 2},8 Q${X1 - 10},12 ${X1 - 8},${h} Z`} fill="#e3a65a" opacity={0.6} />
          {[48, 70, 92, 112, 134, 152, 82, 120].map((x, i) => (
            <ellipse key={i} cx={x} cy={12 + (i % 3) * 6} rx={3.2} ry={1.6} fill="#f6e2b8" transform={`rotate(${(i * 37) % 60 - 30} ${x} ${12 + (i % 3) * 6})`} />
          ))}
        </g>
      );
    case "bun-bottom":
      return (
        <g>
          <path d={`M${X0},0 H${X1} V${h - 10} Q${X1},${h} ${X1 - 12},${h} H${X0 + 12} Q${X0},${h} ${X0},${h - 10} Z`} fill="#d08d42" />
          <rect x={X0} y={0} width={X1 - X0} height={5} fill="#e3a65a" opacity={0.5} />
        </g>
      );
    case "patty":
      return (
        <g>
          <rect x={X0 - 2} y={0} width={X1 - X0 + 4} height={h} rx={6} fill="#5a3526" />
          <rect x={X0 + 6} y={2} width={X1 - X0 - 12} height={3} rx={1.5} fill="#7a4a35" opacity={0.7} />
        </g>
      );
    case "cheese":
      return (
        <g>
          <rect x={X0 + 2} y={0} width={X1 - X0 - 4} height={h} fill="#f3b533" />
          <path d={`M${X0 + 2},${h} v8 q3,4 6,0 v-8 Z`} fill="#f3b533" />
          <path d={`M${X1 - 10},${h} v10 q3,4 6,0 v-10 Z`} fill="#f3b533" />
          <path d={`M${W / 2 + 20},${h} v6 q3,4 6,0 v-6 Z`} fill="#f3b533" />
        </g>
      );
    case "bacon":
      return (
        <path
          d={`M${X0 - 6},${h / 2} q12,-8 24,0 t24,0 t24,0 t24,0 t24,0 t24,0 t24,0`}
          stroke="#b3412c"
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
        />
      );
    case "egg":
      return (
        <g>
          <ellipse cx={W / 2} cy={h / 2} rx={82} ry={h / 2} fill="#fff7e6" />
          <circle cx={W / 2 + 8} cy={h / 2} r={6} fill="#f3a21b" />
        </g>
      );
    case "tomato":
      return (
        <g>
          <rect x={X0 + 4} y={0} width={X1 - X0 - 8} height={h} rx={4} fill="#d9432b" />
          <rect x={X0 + 12} y={2} width={X1 - X0 - 24} height={2} rx={1} fill="#f06a52" opacity={0.6} />
        </g>
      );
    case "onion":
      return (
        <g>
          {[40, 80, 120, 160].map((x) => (
            <ellipse key={x} cx={x} cy={h / 2} rx={22} ry={h / 2} fill="none" stroke="#e7d5ec" strokeWidth={2.5} />
          ))}
        </g>
      );
    case "pickle":
      return (
        <g>
          {[52, 100, 148].map((x) => (
            <ellipse key={x} cx={x} cy={h / 2} rx={20} ry={h / 2} fill="#6e8f3a" />
          ))}
        </g>
      );
    case "jalapeno":
      return (
        <g>
          {[46, 88, 130, 166].map((x) => (
            <circle key={x} cx={x} cy={h / 2} r={h / 2} fill="none" stroke="#4e8a3c" strokeWidth={3} />
          ))}
        </g>
      );
    case "lettuce":
      return (
        <path
          d={`M${X0 - 8},${h} q6,-${h} 12,0 t12,0 t12,0 t12,0 t12,0 t12,0 t12,0 t12,0 t12,0 t12,0 t12,0 t12,0 t12,0 t12,0 V${h} Z`}
          fill="#6baf4a"
        />
      );
    case "sauce":
      return (
        <path d={`M${X0 + 4},0 H${X1 - 4} V${h - 3} q-6,6 -12,0 q-6,6 -12,0 q-6,6 -12,0 q-6,6 -12,0 q-6,6 -12,0 q-6,6 -12,0 q-6,6 -12,0 q-6,6 -12,0 q-6,6 -12,0 q-6,6 -12,0 q-6,6 -12,0 Z`} fill="#e8623a" />
      );
  }
}

export function BurgerDiagram({ product, options, className = "" }: { product: Product; options: SelectedOption[]; className?: string }) {
  const layers = resolveLayers(product, options);
  // Stack from the bottom up; the SVG is anchored to its bottom edge.
  const total = layers.reduce((s, l) => s + HEIGHT[l.kind], 0);
  const vbH = Math.max(total + 24, 160);
  const placed = layers.reduce<{ items: (Layer & { y: number })[]; y: number }>(
    (acc, l) => {
      const y = acc.y - HEIGHT[l.kind];
      return { items: [...acc.items, { ...l, y }], y };
    },
    { items: [], y: vbH - 8 },
  ).items;

  return (
    <svg
      viewBox={`0 0 ${W} ${vbH}`}
      className={className}
      role="img"
      aria-label={`${product.name}: ${layers.map((l) => l.kind.replace("-", " ")).join(", ")}`}
      preserveAspectRatio="xMidYMax meet"
    >
      <ellipse cx={W / 2} cy={vbH - 6} rx={88} ry={6} fill="currentColor" opacity={0.12} />
      {placed.map((l) => (
        <g
          key={l.id}
          style={{
            transform: `translateY(${l.y}px)`,
            transition: "transform 420ms var(--ease-out), opacity 300ms var(--ease-out)",
            transformBox: "view-box",
          }}
        >
          <Shape kind={l.kind} />
        </g>
      ))}
    </svg>
  );
}
