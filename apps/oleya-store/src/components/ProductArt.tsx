import type { Art } from "@/lib/catalog";

/**
 * Drawn stand-ins for product photos. Every drawing is recolored with the
 * chosen filament color, so the picture always matches the selection.
 * Replace with real photos product by product.
 */
type Props = { art: Art; color: string; title: string; className?: string; text?: string };

const LINE = "rgba(22,21,21,.22)";
const EDGE = "rgba(22,21,21,.4)";
const SHADOW = "rgba(22,21,21,.07)";
const FONT = "var(--f-jost), var(--f-he-display), var(--f-ar-display), sans-serif";
const CALLI = "var(--f-ar-display), var(--f-he-display), serif";

/** Font size that keeps a typed name inside the drawing. */
function fit(text: string, max: number, width: number): number {
  const n = Math.max(1, [...text].length);
  return Math.min(max, Math.round(width / (n * 0.6)));
}

const BOOKS = ["#C9B7A6", "#8E8178", "#E9DFD5", "#5E5550", "#B5A495", "#D8CBBE"];

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + amount)));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

export function ProductArt({ art, color, title, className, text = "" }: Props) {
  const c = color;
  const dark = shade(color, -22);
  const p = { fill: c, stroke: LINE, strokeWidth: 1.5 };
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label={title} className={className}>
      {DRAW[art]({ c, dark, p, text })}
    </svg>
  );
}

type D = { c: string; dark: string; p: { fill: string; stroke: string; strokeWidth: number }; text: string };

const DRAW: Record<Art, (d: D) => React.ReactNode> = {
  bookTower: ({ p, dark }) => (
    <g>
      <ellipse cx="200" cy="366" rx="110" ry="10" fill={SHADOW} />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const y = 350 - i * 54;
        const right = i % 2 === 0;
        return (
          <g key={i}>
            <rect x="118" y={y} width="164" height="10" rx="3" {...p} />
            {i < 5 && <rect x={right ? 272 : 118} y={y - 44} width="10" height="46" fill={dark} stroke={LINE} strokeWidth="1.5" />}
            {i < 5 && (
              <>
                <rect x={right ? 128 : 136} y={y - 20} width="136" height="20" rx="2" fill={BOOKS[i % 6]} />
                <rect x={right ? 132 : 140} y={y - 40} width="124" height="20" rx="2" fill={BOOKS[(i + 3) % 6]} />
                <line x1={right ? 138 : 146} y1={y - 10} x2={right ? 250 : 258} y2={y - 10} stroke="rgba(255,255,255,.35)" />
              </>
            )}
          </g>
        );
      })}
    </g>
  ),
  floatingBooks: ({ p }) => (
    <g>
      <rect x="0" y="0" width="400" height="400" fill="none" />
      {[[120, 26], [112, 22], [126, 30], [116, 20], [122, 24]].map(([w2, h], i, arr) => {
        const y = 268 - arr.slice(0, i + 1).reduce((s, [, hh]) => s + hh, 0);
        return <rect key={i} x={200 - w2} y={y} width={w2 * 2} height={h} rx="3" fill={BOOKS[(i + 1) % 6]} />;
      })}
      <rect x="86" y="268" width="228" height="8" rx="2" {...p} />
      <ellipse cx="200" cy="300" rx="120" ry="8" fill={SHADOW} />
    </g>
  ),
  towelU: ({ p, c }) => (
    <g>
      <rect x="150" y="96" width="100" height="30" rx="15" {...p} />
      <path d="M172 126 V250 A28 28 0 0 0 228 250 V196" fill="none" stroke={LINE} strokeWidth="21" strokeLinecap="round" />
      <path d="M172 126 V250 A28 28 0 0 0 228 250 V196" fill="none" stroke={c} strokeWidth="18" strokeLinecap="round" />
      <circle cx="228" cy="190" r="13" {...p} />
      <path d="M138 268 Q200 252 262 268 L270 352 Q236 360 200 352 Q164 360 130 352 Z" fill="#D8CBBE" />
      <path d="M150 272 L146 348 M170 266 L168 352 M232 266 L234 352 M252 270 L256 348" stroke="rgba(22,21,21,.08)" strokeWidth="2" />
      <path d="M150 262 A50 18 0 0 1 250 262" fill="none" stroke={c} strokeWidth="18" strokeLinecap="round" />
    </g>
  ),
  archKeys: ({ p, c }) => (
    <g>
      <path d="M96 300 V192 A104 104 0 0 1 304 192 V300 Z" {...p} />
      <path d="M118 300 V196 A82 82 0 0 1 282 196 V300 Z" fill={shade(c, -10)} stroke={LINE} strokeWidth="1.5" />
      <path d="M140 300 V200 A60 60 0 0 1 260 200 V300 Z" fill={shade(c, -20)} stroke={LINE} strokeWidth="1.5" />
      <rect x="84" y="296" width="232" height="14" rx="4" {...p} />
      <rect x="152" y="258" width="58" height="38" rx="6" fill="#5E5550" />
      {[124, 172, 228, 276].map((x, i) => (
        <g key={x}>
          <rect x={x - 5} y="310" width="10" height="18" rx="5" {...p} />
          {i !== 2 && (
            <g stroke="#B49A6E" strokeWidth="5" fill="none" strokeLinecap="round">
              <circle cx={x} cy="340" r="10" />
              <path d={`M${x} 350 V378 M${x} 368 h7 M${x} 376 h5`} />
            </g>
          )}
        </g>
      ))}
    </g>
  ),
  toothbrushBox: ({ p }) => (
    <g>
      <line x1="178" y1="196" x2="170" y2="96" stroke="#8E8178" strokeWidth="9" strokeLinecap="round" />
      <line x1="214" y1="196" x2="224" y2="100" stroke="#C9B7A6" strokeWidth="9" strokeLinecap="round" />
      <rect x="164" y="84" width="12" height="20" rx="4" fill="#F4F1EC" stroke={LINE} />
      <rect x="219" y="88" width="12" height="20" rx="4" fill="#F4F1EC" stroke={LINE} />
      <rect x="138" y="150" width="124" height="186" rx="20" {...p} />
      <g transform="rotate(-14 138 150)">
        <rect x="132" y="120" width="136" height="32" rx="14" {...p} />
      </g>
      <rect x="182" y="300" width="36" height="5" rx="2.5" fill="rgba(22,21,21,.12)" />
      <ellipse cx="200" cy="352" rx="70" ry="6" fill={SHADOW} />
    </g>
  ),
  uShelf: ({ p, dark }) => (
    <g>
      <rect x="250" y="168" width="40" height="62" rx="6" fill="#B5A495" />
      <path d="M112 230 C106 190 134 168 140 140 C150 172 172 192 160 230 Z" fill="#7D8B78" />
      <rect x="116" y="200" width="40" height="30" rx="4" fill="#E9DFD5" />
      {[0, 1, 2].map((i) => <rect key={i} x={184 + i * 6} y={150 + i * 4} width="40" height="80" rx="2" fill={BOOKS[i + 1]} transform={`rotate(${i * 4} 204 230)`} />)}
      <rect x="62" y="230" width="276" height="34" rx="8" {...p} />
      <rect x="62" y="230" width="276" height="7" rx="3" fill={dark} opacity=".5" />
      <ellipse cx="200" cy="284" rx="140" ry="7" fill={SHADOW} />
    </g>
  ),
  showerShelf: ({ p }) => (
    <g>
      {[60, 140, 220, 300, 380].map((y) => <line key={y} x1="0" y1={y} x2="400" y2={y} stroke="rgba(22,21,21,.07)" />)}
      {[80, 200, 320].map((x) => <line key={x} x1={x} y1="0" x2={x} y2="400" stroke="rgba(22,21,21,.07)" />)}
      <rect x="128" y="150" width="40" height="104" rx="12" fill="#E9DFD5" />
      <rect x="138" y="132" width="20" height="20" rx="4" fill="#8E8178" />
      <rect x="180" y="176" width="44" height="78" rx="14" fill="#8E8178" />
      <rect x="192" y="160" width="20" height="18" rx="4" fill="#5E5550" />
      <rect x="236" y="198" width="38" height="56" rx="18" fill="#C9B7A6" />
      <rect x="104" y="254" width="192" height="30" rx="15" {...p} />
      {[150, 180, 210, 240].map((x) => <rect key={x} x={x} y="276" width="14" height="3" rx="1.5" fill="rgba(22,21,21,.15)" />)}
      <ellipse cx="200" cy="300" rx="90" ry="6" fill={SHADOW} />
    </g>
  ),
  foldHooks: ({ p, dark }) => (
    <g>
      {[130, 200, 270].map((x, i) => (
        <g key={x}>
          <rect x={x - 22} y="120" width="44" height="130" rx="22" {...p} />
          <rect x={x - 9} y="140" width="18" height="90" rx="9" fill={i === 1 ? "rgba(22,21,21,.2)" : dark} stroke={LINE} />
        </g>
      ))}
      <path d="M200 226 C200 262 214 272 230 266" fill="none" stroke={LINE} strokeWidth="21" strokeLinecap="round" />
      <path d="M200 226 C200 262 214 272 230 266" fill="none" stroke={p.fill} strokeWidth="18" strokeLinecap="round" />
      <path d="M214 262 C196 290 186 300 180 312 M226 268 C232 290 238 300 240 312" stroke="#5E5550" strokeWidth="5" fill="none" />
      <path d="M164 310 H256 L266 376 H154 Z" fill="#B5A495" />
    </g>
  ),
  tiltBox: ({ p }) => (
    <g>
      <rect x="118" y="80" width="14" height="260" fill="rgba(22,21,21,.06)" />
      {[150, 162, 174, 186, 198].map((x, i) => (
        <g key={x}>
          <line x1={x} y1="316" x2={x + 10 + i * 4} y2={150 - i * 6} stroke="#F4F1EC" strokeWidth="4" />
          <ellipse cx={x + 10 + i * 4} cy={146 - i * 6} rx="5" ry="8" fill="#FFFFFF" stroke={LINE} />
        </g>
      ))}
      <rect x="132" y="140" width="12" height="190" rx="3" {...p} />
      <rect x="132" y="318" width="110" height="12" rx="3" {...p} />
      <g transform="rotate(16 242 330)">
        <rect x="230" y="150" width="14" height="182" rx="5" {...p} />
      </g>
      <ellipse cx="190" cy="350" rx="80" ry="6" fill={SHADOW} />
    </g>
  ),
  phonePocket: ({ p }) => (
    <g>
      <rect x="164" y="96" width="72" height="140" rx="12" fill="#2E2B2B" />
      <rect x="170" y="104" width="60" height="124" rx="8" fill="#4A4545" />
      <path d="M176 112 L200 112" stroke="rgba(255,255,255,.25)" strokeWidth="3" strokeLinecap="round" />
      <rect x="148" y="166" width="104" height="168" rx="46" {...p} />
      <path d="M200 334 C200 360 214 370 214 400" fill="none" stroke="#F4F1EC" strokeWidth="6" />
      <path d="M200 334 C200 360 214 370 214 400" fill="none" stroke={LINE} strokeWidth="1" />
    </g>
  ),
  hookRail: ({ p, dark }) => (
    <g>
      <path d="M132 186 C120 212 116 230 118 250 H172 C174 230 170 212 158 186" fill="none" stroke="#5E5550" strokeWidth="4" />
      <rect x="110" y="246" width="70" height="86" rx="8" fill="#B5A495" />
      <path d="M244 186 C226 214 214 260 216 340 H296 C298 260 286 214 268 186 Z" fill="#8E8178" />
      <rect x="58" y="164" width="284" height="34" rx="17" {...p} />
      {[92, 146, 200, 256, 310].map((x) => (
        <g key={x}>
          <circle cx={x} cy="181" r="12" fill={dark} stroke={LINE} strokeWidth="1.5" />
        </g>
      ))}
      <ellipse cx="200" cy="210" rx="140" ry="4" fill={SHADOW} />
    </g>
  ),
  sunglassRail: ({ p }) => (
    <g>
      {[110, 170, 230, 290].map((x, i) => (
        <g key={x}>
          <path d={`M${x - 14} 160 V132 Q${x - 14} 124 ${x - 6} 124 M${x + 14} 160 V132 Q${x + 14} 124 ${x + 6} 124`} stroke="#3A3533" strokeWidth="3" fill="none" />
          <circle cx={x - 16} cy={178} r="17" fill={["#3A3533", "#6B5A4A", "#2E2B2B", "#7A6A5C"][i]} />
          <circle cx={x + 16} cy={178} r="17" fill={["#3A3533", "#6B5A4A", "#2E2B2B", "#7A6A5C"][i]} />
          <path d={`M${x - 3} 172 Q${x} 166 ${x + 3} 172`} stroke="#3A3533" strokeWidth="3" fill="none" />
        </g>
      ))}
      <rect x="72" y="118" width="256" height="16" rx="8" {...p} />
      <ellipse cx="200" cy="214" rx="130" ry="5" fill={SHADOW} />
    </g>
  ),
  doorName: ({ c, dark, text }) => (
    <g>
      <rect x="70" y="150" width="260" height="250" fill="#EFE7DF" stroke={LINE} strokeWidth="1.5" />
      <rect x="90" y="170" width="220" height="230" fill="#E6DBD0" stroke={LINE} strokeWidth="1.5" />
      <circle cx="285" cy="290" r="7" fill="#B5A495" />
      <rect x="60" y="138" width="280" height="14" fill="#F7F2EC" stroke={LINE} strokeWidth="1.5" />
      <text x="200" y="136" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize={fit(text, 96, 300)}
        fill={c} stroke={EDGE} strokeWidth="3" paintOrder="stroke">{text}</text>
    </g>
  ),
  calliKey: ({ c, dark, p, text }) => (
    <g>
      <ellipse cx="205" cy="300" rx="140" ry="12" fill={SHADOW} />
      <circle cx="70" cy="200" r="34" fill="none" stroke="#9C948E" strokeWidth="7" />
      <path d="M96 176 C150 120 300 120 340 175 C360 205 340 245 300 255 C220 275 140 270 100 235 C88 222 86 200 96 176 Z" {...p} />
      <circle cx="104" cy="200" r="9" fill="#FBF8F5" stroke={LINE} strokeWidth="1.5" />
      <text x="225" y="222" textAnchor="middle" fontFamily={CALLI} fontWeight="700" fontSize={fit(text, 92, 210)}
        fill={dark} direction="rtl">{text}</text>
    </g>
  ),
  nameKey: ({ c, dark, text }) => (
    <g>
      <ellipse cx="210" cy="290" rx="150" ry="12" fill={SHADOW} />
      <circle cx="62" cy="200" r="32" fill="none" stroke="#9C948E" strokeWidth="7" />
      <circle cx="96" cy="200" r="14" fill={c} stroke={dark} strokeWidth="2" />
      <circle cx="96" cy="200" r="6" fill="#FBF8F5" />
      <text x="225" y="232" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize={fit(text, 96, 240)}
        fill={EDGE} stroke={EDGE} strokeWidth="30" strokeLinejoin="round" paintOrder="stroke">{text}</text>
      <text x="225" y="232" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize={fit(text, 96, 240)}
        fill={c} stroke={c} strokeWidth="26" strokeLinejoin="round" paintOrder="stroke">{text}</text>
      <text x="225" y="232" textAnchor="middle" fontFamily={FONT} fontWeight="700" fontSize={fit(text, 96, 240)}
        fill={dark}>{text}</text>
    </g>
  ),
};
