/**
 * The drawings of Galileo's bells' page: `RampView`, the track from the side
 * with its bells to drag; `PlaceChart`, the ball's way against time with the
 * rings; `BellTable`, each bell's place, gap and interval; `OddView`, the
 * trick's speed against time in equal beats.
 *
 * Apart from `ramp-page.tsx` since the size limits (Marcel, 2026-12-11): the
 * page holds the state and the play, `ramp-sections.tsx` the text below it,
 * and this file the drawings. Each view's own comment says what it shows.
 */

import { useMemo, useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CLOSEST_M, figures, placeM, rings, runS, type Ramp } from "./simulate/ramp";
import { STAGE, VIEW_FRAME } from "./stage";

/** The side view, in its own units: the track's top end, its run across, the
 *  height of its top, the floor. The track is drawn to scale, as steep as it
 *  is; the ball and the bells are drawn larger than they are. */
const VIEW = { width: 360, height: 150, left: 26, run: 308, top: 66, floor: 142 };
/** How far above the track a bell hangs, and the ball's drawn radius. */
const HANG = 22;
const BALL = 6;
/** The grip round each bell, in the drawing's units: a finger's width. */
const GRIP = { width: 24, height: 36 };
const BALL_HUE = 0;
/** The trick's drawing: equal beats across, the speed up. */
const ODD = { width: 320, height: 176, left: 30, right: 300, top: 14, base: 150 };

/** A place on the track, `s` m down it, in the drawing's units. */
function along(ramp: Ramp, s: number): [number, number] {
  const share = s / ramp.length_m;
  const drop = VIEW.run * Math.tan((ramp.angle_deg * Math.PI) / 180);
  return [VIEW.left + share * VIEW.run, VIEW.top + share * drop];
}

/** The ruler's step along the track: half a metre, a metre on a long one. */
const rulerStep = (length: number) => (length > 3 ? 1 : 0.5);

/** A bell hanging over the track at `x`, its mouth just above `y`, lit by its ring. */
function BellShape({
  x,
  y,
  colour,
  level,
  label,
}: {
  x: number;
  y: number;
  colour: string;
  level: number;
  label: string;
}) {
  const by = y - HANG;
  return (
    <g>
      <line x1={x} y1={by + 6} x2={x} y2={y - BALL - 1} stroke="currentColor" strokeWidth={1} />
      <path
        d={`M ${x - 7} ${by + 6} Q ${x - 7} ${by - 8} ${x} ${by - 8} Q ${x + 7} ${by - 8} ${x + 7} ${by + 6} Z`}
        fill={colour}
        fillOpacity={0.25 + 0.75 * level}
        stroke={colour}
        strokeWidth={1.2}
      />
      {level > 0.3 && (
        <g stroke={colour} strokeWidth={1} fill="none" opacity={level}>
          <path d={`M ${x - 10} ${by - 6} Q ${x - 14} ${by} ${x - 10} ${by + 6}`} />
          <path d={`M ${x + 10} ${by - 6} Q ${x + 14} ${by} ${x + 10} ${by + 6}`} />
        </g>
      )}
      <text x={x} y={by - 11} fontSize={8} textAnchor="middle" className="fill-current">
        {label}
      </text>
    </g>
  );
}

/** The track's frame: the beam, its legs, the start's gate, the ruler under
 *  it and the slope's angle, written in the corner (drawn, a level line ran
 *  into the beam at the page's 2°). */
function Track({ ramp }: { ramp: Ramp }) {
  const locale = useLocale();
  const [x0, y0] = along(ramp, 0);
  const [x1, y1] = along(ramp, ramp.length_m);
  const step = rulerStep(ramp.length_m);
  const ticks = Array.from({ length: Math.floor(ramp.length_m / step + 1e-9) + 1 }, (_, i) => i * step);
  return (
    <g>
      <line x1={x0} y1={VIEW.floor} x2={VIEW.width - 8} y2={VIEW.floor} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={x0 + 8} y1={y0 + 3} x2={x0 + 8} y2={VIEW.floor} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={x1 - 8} y1={y1 + 3} x2={x1 - 8} y2={VIEW.floor} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={x0} y1={y0} x2={x1} y2={y1} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
      <rect x={x0 - 6} y={y0 - 2 * BALL - 4} width={3} height={2 * BALL + 4} className="fill-current" />
      <rect x={x1 + 1} y={y1 - 2 * BALL - 2} width={3} height={2 * BALL + 2} className="fill-current" />
      <text x={8} y={14} fontSize={9} className="fill-current">
        {`α = ${formatNumber(ramp.angle_deg, 1, locale)}°`}
      </text>
      {ticks.map((s) => {
        const [x, y] = along(ramp, s);
        return (
          <g key={s}>
            <line x1={x} y1={y + 3} x2={x} y2={y + 7} stroke="currentColor" />
            <text x={x} y={y + 16} fontSize={8} textAnchor="middle" className="fill-current">
              {`${formatNumber(s, s % 1 === 0 ? 0 : 1, locale)} m`}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Where a pointer at `point` would put bell `k`: projected onto the track,
 *  kept between its neighbours and on it, to the millimetre. */
function draggedTo(ramp: Ramp, bells: readonly number[], k: number, point: [number, number]): number {
  const [x0, y0] = along(ramp, 0);
  const [x1, y1] = along(ramp, ramp.length_m);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const share = ((point[0] - x0) * dx + (point[1] - y0) * dy) / (dx * dx + dy * dy);
  const lowest = (k === 0 ? 0 : bells[k - 1]) + CLOSEST_M;
  const highest = k === bells.length - 1 ? ramp.length_m : bells[k + 1] - CLOSEST_M;
  const s = Math.min(highest, Math.max(lowest, share * ramp.length_m));
  return Math.min(highest, Math.max(lowest, Math.round(s * 1000) / 1000));
}

/** The track from the side to scale, the bells hanging over it (each lit as it
 *  rings), the ball `placeM` down it; given `onBell`, a finger takes a bell
 *  by its grip and slides it along the track. */
export function RampView({
  ramp,
  bells,
  place,
  levels,
  onBell,
}: {
  ramp: Ramp;
  bells: readonly number[];
  place: number;
  levels: readonly number[];
  onBell?: (k: number, s: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef<number | null>(null);
  const [bx, by] = along(ramp, place);
  const move = (e: PointerEvent<SVGElement>) => {
    const k = held.current;
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (k === null || !p || !onBell) return;
    onBell(k, draggedTo(ramp, bells, k, p));
  };
  const letGo = () => {
    held.current = null;
  };
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role={onBell ? "group" : "img"}
      aria-label={t("experiments.ramp.view_track", { count: bells.length })}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onBell ? "select-none" : ""}`}
      onPointerMove={move}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <Track ramp={ramp} />
      {bells.map((s, k) => {
        const [x, y] = along(ramp, s);
        return (
          <g key={k}>
            <BellShape x={x} y={y} colour={hue(k + 1)} level={levels[k] ?? 0} label={String(k + 1)} />
            {onBell && (
              <g
                ref={holdTouch}
                data-testid={`ramp-bell-${k}`}
                className="cursor-grab"
                onPointerDown={(e) => {
                  svg.current?.setPointerCapture?.(e.pointerId);
                  held.current = k;
                  move(e);
                }}
              >
                <rect
                  x={x - GRIP.width / 2}
                  y={y - HANG - GRIP.height / 2}
                  width={GRIP.width}
                  height={GRIP.height}
                  fill="transparent"
                />
              </g>
            )}
          </g>
        );
      })}
      <circle cx={bx} cy={by - BALL - 1} r={BALL} fill={hue(BALL_HUE)} stroke="currentColor" strokeWidth={0.6} />
    </svg>
  );
}

/** The ball's way down the track against time, let go or pushed, every ring
 *  a dot in its bell's colour on the curve. Not redrawn as the ball runs:
 *  the whole run at once. */
export function PlaceChart({ ramp, bells, pushed }: { ramp: Ramp; bells: readonly number[]; pushed: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const end = runS(ramp) * (pushed ? 2 : 1);
  const rows = useMemo(
    () =>
      Array.from({ length: 121 }, (_, i) => {
        const time = (end * i) / 120;
        return { t: time, s: placeM(ramp, time, pushed) * 100 };
      }),
    [ramp, end, pushed],
  );
  const markers = rings(ramp, bells, pushed).map((r, i) => ({
    key: `ring${i}`,
    x: r.time_s,
    y: bells[r.bell] * 100,
    color: hue(r.bell + 1),
    r: 3.5,
  }));
  return (
    <SeriesChart
      rows={rows}
      series={[{ key: "s", label: t("experiments.ramp.chart.place"), color: hue(BALL_HUE) }]}
      axes={[{ id: "y", title: `${t("experiments.ramp.chart.place")} (cm)` }]}
      x={{ key: "t", title: `${t("experiments.ramp.chart.time")} (s)`, format: (v) => formatNumber(v, 1, locale) }}
      valueFormat={(v) => `${formatNumber(v, 1, locale)} cm`}
      markers={markers}
      animationMs={0}
    />
  );
}

/** Each bell: where it stands, its gap from the one before (from the start
 *  for the first) and that gap over the first, and the interval to its ring
 *  from the ring before (from the let-go for the first). */
export function BellTable({ ramp, bells }: { ramp: Ramp; bells: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = figures(ramp, bells);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const head = (key: string) => t(`experiments.ramp.table.${key}`);
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm tabular-nums">
        <thead className="text-left text-caption text-muted">
          <tr>
            <th className="py-1 pr-2 font-normal">{head("bell")}</th>
            <th className="py-1 pr-2 font-normal">{head("place")}</th>
            <th className="py-1 pr-2 font-normal">{head("gap")}</th>
            <th className="py-1 pr-2 font-normal">{head("ratio")}</th>
            <th className="py-1 font-normal">{head("interval")}</th>
          </tr>
        </thead>
        <tbody>
          {bells.map((s, k) => (
            <tr key={k} className="border-t border-subtle">
              <td className="py-1 pr-2">{k + 1}</td>
              <td className="py-1 pr-2">{n(s * 100, 1)}</td>
              <td className="py-1 pr-2">{n(f.gaps_m[k] * 100, 1)}</td>
              <td className="py-1 pr-2">{n(f.gap_ratios[k], 1)}</td>
              <td className="py-1">{n(f.intervals_s[k], 2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The odd numbers drawn: the speed against time over `beats` equal beats, a
 *  straight line from nought; under it each beat's way, the area, cut into
 *  triangles as large as the first beat's — 1, 3, 5, 7 … of them. */
export function OddView({ beats }: { beats: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (ODD.right - ODD.left) / beats;
  const h = (ODD.base - ODD.top) / beats;
  const x = (k: number) => ODD.left + k * w;
  const y = (k: number) => ODD.base - k * h;
  return (
    <svg
      viewBox={`0 0 ${ODD.width} ${ODD.height}`}
      role="img"
      aria-label={t("experiments.ramp.view_odd")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: beats }, (_, k) => (
        <g key={k} fill={hue(k + 1)} fillOpacity={0.35} stroke={hue(k + 1)} strokeWidth={0.8}>
          {Array.from({ length: k }, (_, j) => (
            <g key={j}>
              <polygon points={`${x(k)},${y(j)} ${x(k + 1)},${y(j)} ${x(k + 1)},${y(j + 1)}`} />
              <polygon points={`${x(k)},${y(j)} ${x(k)},${y(j + 1)} ${x(k + 1)},${y(j + 1)}`} />
            </g>
          ))}
          <polygon points={`${x(k)},${y(k)} ${x(k + 1)},${y(k)} ${x(k + 1)},${y(k + 1)}`} />
          <text
            x={x(k + 0.5)}
            y={y(k + 1) - 5}
            fontSize={10}
            textAnchor="middle"
            className="fill-current"
            stroke="none"
            fillOpacity={1}
          >
            {2 * k + 1}
          </text>
        </g>
      ))}
      <line x1={x(0)} y1={y(0)} x2={x(beats)} y2={y(beats)} stroke={hue(BALL_HUE)} strokeWidth={2} />
      <line x1={ODD.left} y1={ODD.base} x2={ODD.right} y2={ODD.base} stroke="currentColor" />
      <line x1={ODD.left} y1={ODD.base} x2={ODD.left} y2={ODD.top - 6} stroke="currentColor" />
      <text x={ODD.right} y={ODD.base + 14} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.ramp.odd.time")}
      </text>
      <text x={ODD.left - 4} y={ODD.top - 8} fontSize={9} className="fill-current">
        {t("experiments.ramp.odd.speed")}
      </text>
    </svg>
  );
}
