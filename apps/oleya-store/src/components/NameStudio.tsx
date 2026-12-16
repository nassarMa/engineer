"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { AppLink } from "./AppLink";
import { COLOR_GROUP, productBySlug } from "@/lib/catalog";
import { cleanText } from "@/lib/cart";
import { isArabicText, saveHandoff } from "@/lib/handoff";
import { t, type Locale } from "@/lib/i18n";
import { isColorId, type ColorId } from "@/lib/media";
import { formatMoney } from "@/lib/money";
import { fromPrice } from "@/lib/pricing";

// The name studio: type a name, pick a colour, and see a drawn keychain
// update as you type. Arabic letters get the calligraphy keychain; other
// letters get the framed one. The drawing is an approximate preview, said so
// under it; the name and colour carry over to the product page.

/** Edge shade per filament colour, so a one-colour piece still reads as solid. */
const EDGE: Record<ColorId, string> = { white: "#cfc6bb", sand: "#b39f87", taupe: "#86766a", black: "#0d0c0c" };
const SAMPLE: Record<Locale, string> = { ar: "سلمى", he: "נועה" };

type Box = { x: number; y: number; width: number; height: number };

export function NameStudio({ locale }: { locale: Locale }) {
  const [text, setText] = useState("");
  const [color, setColor] = useState<ColorId>("sand");
  const textRef = useRef<SVGTextElement>(null);
  const [box, setBox] = useState<Box | null>(null);

  const typed = cleanText(text);
  const shown = typed || SAMPLE[locale];
  const arabic = isArabicText(shown);
  const slug = arabic ? "calligraphy-keychain" : "name-keychain";
  const product = productBySlug(slug)!;
  const max = product.personal!.max;
  const tooLong = [...typed].length > max;
  const swatch = COLOR_GROUP.options.find((o) => o.id === color)?.swatch ?? "#F4F1EC";
  const edge = EDGE[color];
  const size = Math.max(64, 132 - [...shown].length * 7);

  // Measure the drawn name so the ring and frame sit around it, whatever its length and font.
  useLayoutEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const measure = () => {
      try {
        const b = el.getBBox();
        if (b.width > 0) setBox({ x: b.x, y: b.y, width: b.width, height: b.height });
      } catch { /* not rendered yet */ }
    };
    measure();
    // Web fonts can arrive after the first paint and change the width: ask for this one
    // font at this size (fonts.ready alone can resolve before a lazily used font loads).
    const family = getComputedStyle(el).fontFamily;
    let live = true;
    const again = () => { if (live) measure(); };
    document.fonts?.load(`700 ${size}px ${family}`, shown).then(again, again);
    document.fonts?.ready.then(again).catch(() => {});
    return () => { live = false; };
  }, [shown, arabic, size]);

  const b = box ?? { x: 300 - size * 1.6, y: 150 - size * 0.7, width: size * 3.2, height: size * 1.1 };
  const pad = arabic ? 0 : 26;
  const frame = { x: b.x - pad, y: b.y - pad * 0.7, w: b.width + pad * 2, h: b.height + pad * 1.4 };
  // The ring sits at the start of the word: the right for Arabic and Hebrew, the left for Latin.
  const rtl = /[֐-ࣿ]/.test(shown);
  const ringX = rtl ? frame.x + frame.w + 34 : frame.x - 34;
  const ringY = b.y + b.height / 2;
  const left = Math.min(frame.x, ringX - 30) - 24;
  const right = Math.max(frame.x + frame.w, ringX + 30) + 24;
  // A generous margin, so the stroke, the edge copy and the shadow never touch the box.
  const view = `${left - 16} ${frame.y - 40} ${right - left + 32} ${frame.h + 80}`;

  const font = arabic ? "var(--f-ar-script), serif" : rtl ? "var(--f-he-display), serif" : "var(--f-bodoni), serif";

  return (
    <section className="studio" aria-labelledby="studio-title">
      <div className="wrap studio-inner">
        <div className="studio-copy">
          <h2 id="studio-title" className="studio-title">{t("studioTitle", locale)}</h2>
          <p className="studio-text">{t("studioText", locale)}</p>

          <label className="studio-field">
            <span>{t("studioLabel", locale)}</span>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={SAMPLE[locale]}
              maxLength={max + 4}
              autoComplete="off"
              dir="auto"
              aria-invalid={tooLong || undefined}
              enterKeyHint="done"
              aria-describedby="studio-hint"
            />
          </label>
          <p id="studio-hint" className={tooLong ? "studio-hint form-error" : "studio-hint"}>
            {tooLong ? t("studioTooLong", locale).replace("{n}", String(max)) : arabic ? t("studioArabic", locale) : t("studioFramed", locale)}
          </p>

          <div className="studio-colors" role="group" aria-label={t("color", locale)}>
            {COLOR_GROUP.options.map((o) => (
              <button
                key={o.id}
                type="button"
                aria-pressed={color === o.id}
                className="studio-color"
                onClick={() => isColorId(o.id) && setColor(o.id)}
              >
                <span style={{ background: o.swatch }} aria-hidden />
                {o.name[locale]}
              </button>
            ))}
          </div>
        </div>

        <figure className="studio-preview">
          <svg viewBox={view} role="img" aria-label={`${product.name[locale]}: ${shown}`} preserveAspectRatio="xMidYMid meet">
            <defs>
              <pattern id="studio-layers" width="8" height="3.2" patternUnits="userSpaceOnUse">
                <rect width="8" height="1.2" fill="#000" opacity="0.09" />
              </pattern>
              <filter id="studio-shadow" x="-20%" y="-30%" width="140%" height="170%">
                <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#1d1816" floodOpacity="0.28" />
              </filter>
            </defs>
            <g filter="url(#studio-shadow)">
              {arabic ? null : (
                <rect x={frame.x} y={frame.y} width={frame.w} height={frame.h} rx={frame.h / 2}
                  fill="none" stroke={swatch} strokeWidth="14" />
              )}
              {/* Ring tab: joined to the name (or frame), with the hole for the metal ring. */}
              <line x1={rtl ? ringX - 30 : ringX + 30} y1={ringY} x2={rtl ? frame.x + frame.w - 4 : frame.x + 4} y2={ringY}
                stroke={swatch} strokeWidth="16" strokeLinecap="round" />
              <circle cx={ringX} cy={ringY} r="26" fill="none" stroke={swatch} strokeWidth="16" />
              {/* An outline one step darker under the piece, so pale colours still read on the panel. */}
              <text x="300" y="150" textAnchor="middle" dominantBaseline="central" fontSize={size}
                style={{ fontFamily: font }} fill={edge} stroke={edge}
                strokeWidth={arabic ? 19 : 3.5} strokeLinejoin="round" direction={rtl ? "rtl" : "ltr"} aria-hidden>
                {shown}
              </text>
              <text
                ref={textRef}
                x="300" y="150"
                textAnchor="middle" dominantBaseline="central"
                fontSize={size}
                style={{ fontFamily: font, paintOrder: "stroke" }}
                fill={swatch}
                stroke={swatch}
                strokeWidth={arabic ? 15 : 0}
                strokeLinejoin="round"
                direction={rtl ? "rtl" : "ltr"}
              >
                {shown}
              </text>
            </g>
            {/* Edge and layer lines, drawn over the same shapes. */}
            <g fill="none" stroke={edge} opacity="0.55" pointerEvents="none">
              {arabic ? null : <rect x={frame.x} y={frame.y} width={frame.w} height={frame.h} rx={frame.h / 2} strokeWidth="1" />}
              <circle cx={ringX} cy={ringY} r="18" strokeWidth="1" />
            </g>
            <text x="300" y="150" textAnchor="middle" dominantBaseline="central" fontSize={size}
              style={{ fontFamily: font }} fill="url(#studio-layers)" direction={rtl ? "rtl" : "ltr"} aria-hidden>
              {shown}
            </text>
          </svg>
          <figcaption>{t("studioNote", locale)}</figcaption>
        </figure>

        <div className="studio-cta">
          <p className="studio-product">
            {product.name[locale]} · <span className="studio-price">{formatMoney(fromPrice(product), locale)}</span>
          </p>
          <AppLink
            className="btn btn-light"
            href={`/${locale}/p/${slug}`}
            aria-disabled={tooLong || undefined}
            onClick={(e) => {
              if (tooLong) { e.preventDefault(); return; }
              saveHandoff({ slug, color, ...(typed ? { text: typed } : {}) });
            }}
          >
            {t("studioCta", locale)}
          </AppLink>
        </div>
      </div>
    </section>
  );
}
