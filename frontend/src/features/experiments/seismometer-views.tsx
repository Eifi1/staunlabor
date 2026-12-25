/**
 * The drawings of the seismometer's page: `InstrumentView`, `StripView`, `ResponseChart`.
 *
 * Apart from `seismometer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `seismometer-sections.tsx` the text below it, and this file the drawings. Every number drawn is
 * the port's (`simulate/seismometer.ts`).
 */

import { useId, useMemo, useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { PAPER_MM, response, type Moment, type Response } from "./simulate/seismometer";
import { STAGE, VIEW_FRAME } from "./stage";

const WRITTEN_HUE = 0;
const PUSH_HUE = 1;
const MASS_HUE = 2;

const clamp = (v: number, top: number) => Math.min(top, Math.max(-top, v));

/** The scene in its own units, 3 to a millimetre: the mass's height at rest, the frame's beam and base, its sides, the
 *  paper and the mass; a second of paper is 50 wide. */
const SCENE = {
  width: 360,
  height: 284,
  mm: 3,
  rest: 140,
  beam: 60,
  base: 220,
  left: 12,
  right: 318,
  paper: { left: 24, right: 196, half: 57 },
  mass: { x: 252, half: 20, tall: 16 },
  second: 50,
} as const;

/** A zigzag from `top` down to `foot` at `x`. */
function spring(x: number, top: number, foot: number): string {
  const coils = 12;
  const points = Array.from({ length: coils + 1 }, (_, i) => {
    const side = i === 0 || i === coils ? 0 : i % 2 ? 7 : -7;
    return `${x + side},${(top + ((foot - top) * i) / coils).toFixed(1)}`;
  });
  return points.join(" ");
}

/** What stands on the floor: the frame and its paper, with the line the pen has left on it, the newest at the right. */
function Frame({ written, sampleS, hue }: { written: readonly number[]; sampleS: number; hue: string }) {
  const { mm, rest, beam, base, left, right, paper, second } = SCENE;
  const fits = Math.floor((paper.right - paper.left) / (second * sampleS));
  const line = written
    .slice(-fits)
    .map((z, i, all) => {
      const x = paper.right - (all.length - 1 - i) * second * sampleS;
      // The floor above the mass puts the pen low on the paper.
      return `${x.toFixed(1)},${(rest + mm * clamp(z, PAPER_MM)).toFixed(1)}`;
    })
    .join(" ");
  return (
    <>
      <path
        d={`M${left},${base} V${beam} H${right} V${base}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <rect
        x={paper.left}
        y={rest - paper.half}
        width={paper.right - paper.left}
        height={2 * paper.half}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={1}
      />
      <polyline points={line} fill="none" stroke={hue} strokeWidth={1.6} strokeLinejoin="round" data-testid="line" />
    </>
  );
}

/** The mass with its pen, `apart` lower on the frame than at rest, its spring from the beam and its damper to the base;
 *  drawn in the frame's own place. */
function Mass({ apart, hue }: { apart: number; hue: string }) {
  const { rest, beam, base, paper, mass } = SCENE;
  const y = rest + apart;
  const foot = y + mass.tall;
  return (
    <>
      <polyline points={spring(mass.x, beam, y - mass.tall)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <line x1={mass.x} y1={foot} x2={mass.x} y2={base - 4} stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${mass.x - 9},${base - 22} V${base} M${mass.x + 9},${base - 22} V${base}`}
        stroke="currentColor"
        strokeWidth={2}
      />
      <line x1={paper.right} y1={y} x2={mass.x - mass.half} y2={y} stroke="currentColor" strokeWidth={3} />
      <circle cx={paper.right} cy={y} r={3.5} className="fill-current" />
      <rect
        x={mass.x - mass.half}
        y={y - mass.tall}
        width={2 * mass.half}
        height={2 * mass.tall}
        rx={3}
        fill={hue}
        stroke="currentColor"
        strokeWidth={1.5}
        data-testid="mass"
      />
    </>
  );
}

/**
 * The instrument on its floor. `onHand` is asked for the floor's new height while the ground is dragged, from `from` mm
 * on; without it (the preview) nothing can be held.
 */
export function InstrumentView({
  now,
  written,
  sampleS,
  from,
  onHand,
}: {
  now: Moment;
  written: readonly number[];
  sampleS: number;
  from: number;
  onHand?: (mm: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const held = useRef<{ y: number; mm: number } | null>(null);
  const { width, height, mm, rest, base } = SCENE;
  const told = (v: number) => formatNumber(Math.abs(v) < 0.05 ? 0 : v, 1, locale);

  const grab = (event: PointerEvent<SVGGElement>) => {
    const svg = event.currentTarget.ownerSVGElement;
    const p = svg ? svgPoint(svg, event.clientX, event.clientY) : null;
    if (!svg || !p) return;
    svg.setPointerCapture?.(event.pointerId);
    held.current = { y: p[1], mm: from };
    onHand?.(from);
  };
  const drag = (event: PointerEvent<SVGSVGElement>) => {
    const start = held.current;
    const p = start ? svgPoint(event.currentTarget, event.clientX, event.clientY) : null;
    if (start && p) onHand?.(start.mm - (p[1] - start.y) / mm);
  };
  const release = () => {
    held.current = null;
  };
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.seismometer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      onPointerMove={onHand ? drag : undefined}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <line
        x1={0}
        y1={rest}
        x2={width}
        y2={rest}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeWidth={1}
        strokeDasharray="5 4"
      />
      <g transform={`translate(0 ${(-mm * now.floor_mm).toFixed(2)})`} data-testid="floor">
        <Frame written={written} sampleS={sampleS} hue={hue(WRITTEN_HUE)} />
        <Mass apart={mm * clamp(now.written_mm, PAPER_MM)} hue={hue(MASS_HUE)} />
        <g
          ref={onHand ? holdTouch : undefined}
          className={onHand ? "cursor-grab" : undefined}
          onPointerDown={onHand && grab}
        >
          <rect x={0} y={base} width={width} height={120} className="fill-current" fillOpacity={0.18} />
          <line x1={0} y1={base} x2={width} y2={base} stroke="currentColor" strokeWidth={3} />
        </g>
      </g>
      <text x={12} y={17} fontSize={13} fontWeight={600} className="fill-current" data-testid="mass-way">
        {t("experiments.seismometer.scene.mass", { mm: told(now.floor_mm - now.written_mm) })}
      </text>
      <text
        x={12}
        y={275}
        fontSize={13}
        fontWeight={600}
        className="pointer-events-none fill-current"
        data-testid="floor-way"
      >
        {t("experiments.seismometer.scene.floor", { mm: told(now.floor_mm) })}
      </text>
    </svg>
  );
}

/** The strip: where it runs, its middle and its reach for the paper's 18 mm. */
const STRIP = { width: 360, height: 176, left: 34, right: 350, middle: 92, reach: 60 } as const;

/** The floor's way and what the pen wrote, turned over, over the last seconds, the newest at the right. */
export function StripView({
  floor,
  written,
  samples,
  seconds,
}: {
  floor: readonly number[];
  written: readonly number[];
  /** How many samples the whole strip holds, and how long it is, s. */
  samples: number;
  seconds: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.seismometer.strip.${key}`, values);
  const { width, height, left, right, middle, reach } = STRIP;
  const y = (mm: number) => middle - (reach * clamp(mm, PAPER_MM)) / PAPER_MM;
  const line = (values: readonly number[]) =>
    values
      .map((v, i) => {
        const x = right - ((values.length - 1 - i) * (right - left)) / (samples - 1);
        return `${x.toFixed(1)},${y(v).toFixed(1)}`;
      })
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.seismometer.view_strip")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-10, 0, 10].map((mm) => (
        <g key={mm}>
          <line x1={left} y1={y(mm)} x2={right} y2={y(mm)} stroke="currentColor" strokeOpacity={mm ? 0.2 : 0.5} />
          <text x={left - 4} y={y(mm) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(mm, 0, locale)}
          </text>
        </g>
      ))}
      <text x={6} y={middle - reach + 5} fontSize={10} className="fill-current">
        mm
      </text>
      <polyline points={line(floor)} fill="none" stroke="currentColor" strokeOpacity={0.4} strokeWidth={4} />
      <polyline points={line(written)} fill="none" stroke={hue(WRITTEN_HUE)} strokeWidth={1.6} />
      <line x1={34} y1={13} x2={50} y2={13} stroke="currentColor" strokeOpacity={0.4} strokeWidth={4} />
      <text x={55} y={17} fontSize={11.5} className="fill-current">
        {s("floor")}
      </text>
      <line x1={160} y1={13} x2={176} y2={13} stroke={hue(WRITTEN_HUE)} strokeWidth={2} />
      <text x={181} y={17} fontSize={11.5} className="fill-current">
        {s("written")}
      </text>
      <text x={left} y={168} fontSize={10.5} className="fill-current">
        {s("ago", { s: formatNumber(seconds, 0, locale) })}
      </text>
      <text x={right} y={168} fontSize={10.5} textAnchor="end" className="fill-current">
        {s("now")}
      </text>
    </svg>
  );
}

/** The chart: where it runs, and the least share it shows. */
const CHART = { width: 360, height: 236, left: 40, right: 348, top: 40, foot: 178, least: 0.01 } as const;
const HUES: Record<keyof Response, number> = { paper: WRITTEN_HUE, mass: MASS_HUE, push: PUSH_HUE };

/** One curve's places: a share for each of the floor's periods from `from` to `to`. */
function curve(of: keyof Response, own_s: number, damping: number, from: number, to: number): [number, number][] {
  return Array.from({ length: 121 }, (_, i) => {
    const period = from * (to / from) ** (i / 120);
    return [period, response(period, own_s, damping)[of]];
  });
}

/** Two of the settled answers over the floor's period, both scales logarithmic. */
export function ResponseChart({
  own_s,
  damping,
  ticks,
  most,
  curves,
  now,
  words,
}: {
  own_s: number;
  damping: number;
  /** The floor's periods written under the axis; it runs from the first to the last. */
  ticks: readonly number[];
  /** The greatest share shown. */
  most: number;
  curves: readonly (keyof Response)[];
  /** The floor's period now, marked on the curves; null where a hand moves it. */
  now: number | null;
  words: { label: string; foot: string };
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const { width, height, left, right, top, foot, least } = CHART;
  const [from, to] = [ticks[0], ticks[ticks.length - 1]];
  const x = (period: number) => left + ((right - left) * Math.log(period / from)) / Math.log(to / from);
  const y = (share: number) => foot - ((foot - top) * Math.log(share / least)) / Math.log(most / least);
  const lines = useMemo(
    () => curves.map((of) => curve(of, own_s, damping, from, to)),
    [curves, own_s, damping, from, to],
  );
  const own = x(own_s);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={words.label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={left} y={top} width={right - left} height={foot - top} />
      </clipPath>
      <text x={8} y={15} fontSize={11} className="fill-current">
        {t("experiments.seismometer.chart.title")}
      </text>
      <text x={own} y={33} fontSize={10.5} textAnchor={own < 194 ? "start" : "end"} className="fill-current">
        {t("experiments.seismometer.chart.own")}
      </text>
      <line x1={own} y1={top} x2={own} y2={foot} stroke="currentColor" strokeDasharray="3 3" />
      {[0.01, 0.1, 1, 10]
        .filter((share) => share <= most)
        .map((share) => (
          <g key={share}>
            <line x1={left} y1={y(share)} x2={right} y2={y(share)} stroke="currentColor" strokeOpacity={0.25} />
            <text x={left - 4} y={y(share) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
              {formatNumber(share, share < 0.1 ? 2 : share < 1 ? 1 : 0, locale)}
            </text>
          </g>
        ))}
      {ticks.map((period) => (
        <g key={period}>
          <line x1={x(period)} y1={foot} x2={x(period)} y2={foot + 4} stroke="currentColor" />
          <text x={x(period)} y={foot + 15} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(period, period < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <g clipPath={`url(#${clip})`}>
        {curves.map((of, i) => (
          <polyline
            key={of}
            points={lines[i].map(([p, share]) => `${x(p).toFixed(1)},${y(share).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(HUES[of])}
            strokeWidth={2.2}
          />
        ))}
      </g>
      {now !== null &&
        curves.map((of) => (
          <circle
            key={of}
            cx={x(now)}
            cy={y(Math.max(least, response(now, own_s, damping)[of]))}
            r={5}
            fill={hue(HUES[of])}
            stroke="currentColor"
            strokeWidth={1.5}
          />
        ))}
      <text x={(left + right) / 2} y={foot + 30} fontSize={11} textAnchor="middle" className="fill-current">
        {words.foot}
      </text>
      {curves.map((of, i) => (
        <g key={of}>
          <circle cx={i ? 190 : 14} cy={226} r={4.5} fill={hue(HUES[of])} />
          <text x={i ? 199 : 23} y={230} fontSize={11} className="fill-current">
            {t(`experiments.seismometer.chart.${of}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
