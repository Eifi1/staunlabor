/**
 * The drawings of how the zebra gets its stripes: `SkinView` (the skin's
 * cells, the body and its tail, dark where the activator is above its even
 * level), `RingView` (Turing's ring of cells, each cell's activator as a bar
 * out from the circle) and `TrickView` (the growth of a wave over its length,
 * with the inhibitor spreading as fast as the activator and as the reader
 * set it).
 *
 * Apart from `zebra-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `zebra-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/zebra.ts`).
 */

import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SKIN_H, SKIN_W, band, fastest, growth, skin, steady, wavelength, type Coat } from "./simulate/zebra";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the reader's curve and the equal speeds'. */
const RATE_HUE = 0;
const EVEN_HUE = 2;
/** The skin's two colours, dark and light pigment, the same in light and dark mode: a coat's own. */
const DARK = [34, 27, 22] as const;
const LIGHT = [252, 249, 241] as const;
/** How far from its even level a cell has to be to look fully dark or light: a tenth of it. */
const CONTRAST = 0.1;

/** A cell's colour: light below the even level, dark above, grey in between. */
function shade(u: number, level: number): [number, number, number] {
  const s = 1 / (1 + Math.exp((-4 * (u - level)) / (CONTRAST * level)));
  return [0, 1, 2].map((c) => Math.round(LIGHT[c] + (DARK[c] - LIGHT[c]) * s)) as [number, number, number];
}

/** The skin's cells onto the canvas, one pixel a cell; the cells outside it clear. */
function paint(canvas: HTMLCanvasElement | null, u: ArrayLike<number>, level: number) {
  const ctx = canvas?.getContext?.("2d");
  if (!canvas || !ctx) return;
  const sk = skin();
  const image = ctx.createImageData(SKIN_W, SKIN_H);
  for (let k = 0; k < sk.xs.length; k++) {
    const at = 4 * (sk.ys[k] * SKIN_W + sk.xs[k]);
    const [r, g, b] = shade(u[k], level);
    image.data[at] = r;
    image.data[at + 1] = g;
    image.data[at + 2] = b;
    image.data[at + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

/**
 * The skin from above, one pixel a cell, scaled up: the body on the left, the
 * tail tapering to two cells on the right. `version` changes with every step
 * the page takes, so the picture follows the field it is handed.
 */
export function SkinView({ u, supplyB, version }: { u: ArrayLike<number>; supplyB: number; version: number }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const level = steady(supplyB)[0];
  useEffect(() => paint(canvas.current, u, level), [u, level, version]);
  return (
    <div className={`${VIEW_FRAME} p-2`}>
      <canvas
        ref={canvas}
        width={SKIN_W}
        height={SKIN_H}
        role="img"
        aria-label={t("experiments.zebra.view_skin")}
        className={`block w-full ${STAGE.wide}`}
        style={{ aspectRatio: `${SKIN_W} / ${SKIN_H}`, imageRendering: "pixelated" }}
      />
    </div>
  );
}

/** Turing's ring: each cell a bar out from the circle, as long as its
 *  activator is above the even level (inwards where below), dark where above;
 *  its peaks and the ring's length over the chemical wave-length in the middle. */
export function RingView({
  u,
  coat,
  peaks,
  version,
}: {
  u: ArrayLike<number>;
  coat: Coat;
  peaks: number;
  version: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const level = steady(coat.supply_b)[0];
  const cells = u.length;
  const top = fastest(coat);
  const rule = top === null ? null : coat.ring_cells / wavelength(top[0]);
  const bars = Array.from(u, (x, k) => {
    const angle = (2 * Math.PI * (k + 0.5)) / cells - Math.PI / 2;
    const length = Math.max(-18, Math.min(30, ((x - level) / level) * 40));
    const [r, g, b] = shade(x, level);
    return { k, angle, length, colour: `rgb(${r},${g},${b})` };
  });
  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label={t("experiments.zebra.view_ring")}
      data-version={version}
      className={`${VIEW_FRAME} mx-auto block aspect-square max-w-[15rem] ${STAGE.wide}`}
    >
      <circle cx={100} cy={100} r={60} fill="none" stroke="currentColor" strokeOpacity={0.35} />
      {bars.map(({ k, angle, length, colour }) => {
        const ends = {
          x1: 100 + 60 * Math.cos(angle),
          y1: 100 + 60 * Math.sin(angle),
          x2: 100 + (60 + length) * Math.cos(angle),
          y2: 100 + (60 + length) * Math.sin(angle),
        };
        const width = Math.max(2, Math.min(9, 300 / cells));
        // A rim in the frame's ink, so dark pigment shows on a dark frame and light on a light one.
        return (
          <g key={k} strokeLinecap="round">
            <line {...ends} stroke="currentColor" strokeOpacity={0.45} strokeWidth={width + 1.5} />
            <line {...ends} stroke={colour} strokeWidth={width} />
          </g>
        );
      })}
      <text x={100} y={96} fontSize={13} textAnchor="middle" className="fill-current">
        {peaks > 0 ? t("experiments.zebra.ring.peaks", { n: String(peaks) }) : t("experiments.zebra.ring.even")}
      </text>
      <text x={100} y={114} fontSize={10} textAnchor="middle" className="fill-current">
        {rule === null
          ? t("experiments.zebra.ring.none")
          : t("experiments.zebra.ring.rule", { x: formatNumber(rule, 2, locale) })}
      </text>
    </svg>
  );
}

/** The trick's frame: wave-lengths 2 to 16 cells across; rates from −1.5 up to above the curve's top. */
const TRICK = { width: 400, height: 230, left: 48, right: 388, top: 18, bottom: 190, from: 2, to: 16, low: -1.5 };
const LAMBDA_TICKS = [2, 4, 6, 8, 10, 12, 14, 16];
const RATE_TICKS = [-1, -0.25, 0, 0.05, 0.25];
const POINTS = 160;
/** The rate's axis in the root of its size, both ways: a growth of a few
 *  hundredths stays in sight beside a decay of more than one. */
const root = (p: number) => Math.sign(p) * Math.sqrt(Math.abs(p));

/**
 * The growth of a wave of `λ` cells, `p` a time unit: the reader's two
 * speeds and, dashed, the inhibitor no faster than the activator (`D_v =
 * D_u`), where every wave dies. Where the curve rises above naught the waves
 * grow; its top is the chemical wave-length. The dots are the waves Turing's
 * ring can hold, a whole number round it.
 */
export function TrickView({ coat }: { coat: Coat }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const even = { ...coat, d_v: coat.d_u };
  const q = (lambda: number) => 4 * Math.sin(Math.PI / lambda) ** 2;
  const lambdas = Array.from({ length: POINTS + 1 }, (_, i) => TRICK.from + ((TRICK.to - TRICK.from) * i) / POINTS);
  const mine = lambdas.map((l) => growth(coat, q(l)));
  const flat = lambdas.map((l) => growth(even, q(l)));
  const high = root(Math.max(0.1, ...mine) * 1.3);
  const low = root(TRICK.low);
  const x = (l: number) => TRICK.left + ((l - TRICK.from) / (TRICK.to - TRICK.from)) * (TRICK.right - TRICK.left);
  const y = (p: number) =>
    TRICK.bottom - ((Math.max(low, Math.min(high, root(p))) - low) / (high - low)) * (TRICK.bottom - TRICK.top);
  const line = (ps: number[]) => ps.map((p, i) => `${x(lambdas[i]).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
  const top = fastest(coat);
  const edges = band(coat);
  const longest = edges && edges[0] > 0 ? Math.min(TRICK.to, wavelength(edges[0])) : TRICK.to;
  const shortest = edges ? Math.max(TRICK.from, wavelength(edges[1])) : null;
  const waves = Array.from(
    { length: Math.floor(coat.ring_cells / TRICK.from) },
    (_, s) => coat.ring_cells / (s + 1),
  ).filter((l) => l >= TRICK.from && l <= TRICK.to);
  const ticks = RATE_TICKS.filter((p) => root(p) <= high);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.zebra.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shortest !== null && (
        <rect
          x={x(shortest)}
          y={TRICK.top}
          width={Math.max(0, x(longest) - x(shortest))}
          height={TRICK.bottom - TRICK.top}
          fill={hue(RATE_HUE)}
          fillOpacity={0.1}
        />
      )}
      <line x1={TRICK.left} y1={y(0)} x2={TRICK.right} y2={y(0)} stroke="currentColor" strokeOpacity={0.5} />
      <polyline points={line(flat)} fill="none" stroke={hue(EVEN_HUE)} strokeWidth={1.5} strokeDasharray="5 4" />
      <polyline points={line(mine)} fill="none" stroke={hue(RATE_HUE)} strokeWidth={2} />
      {waves.map((l) => (
        <circle key={l} cx={x(l)} cy={y(growth(coat, q(l)))} r={2.5} fill="currentColor" />
      ))}
      {top && (
        <circle cx={x(wavelength(top[0]))} cy={y(top[1])} r={4.5} fill={hue(RATE_HUE)} stroke="var(--bg-surface-2)" />
      )}
      {LAMBDA_TICKS.map((l) => (
        <text key={l} x={x(l)} y={TRICK.bottom + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(l, 0, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.zebra.trick.axis_lambda")}
      </text>
      {ticks.map((p) => (
        <g key={p}>
          <line x1={TRICK.left - 3} y1={y(p)} x2={TRICK.left} y2={y(p)} stroke="currentColor" strokeOpacity={0.5} />
          <text x={TRICK.left - 6} y={y(p) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber(p, p === 0 || Math.abs(p) >= 1 ? 0 : 2, locale)}
          </text>
        </g>
      ))}
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.zebra.trick.axis_rate")}
      </text>
      <text x={TRICK.right - 4} y={TRICK.top + 12} fontSize={9} textAnchor="end" fill={hue(RATE_HUE)}>
        {t("experiments.zebra.trick.yours", { r: formatNumber(coat.d_v / coat.d_u, 1, locale) })}
      </text>
      <text x={TRICK.left + 4} y={TRICK.bottom - 6} fontSize={9} fill={hue(EVEN_HUE)}>
        {t("experiments.zebra.trick.even")}
      </text>
    </svg>
  );
}
