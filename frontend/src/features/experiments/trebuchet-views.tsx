/**
 * The drawings of the trebuchet's page: `SceneView`, `FlightChart`, `EnergyChart`, `SlingChart`.
 *
 * Apart from `trebuchet-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `trebuchet-sections.tsx` the text below it, and this file the
 * drawings. Every number drawn is the port's (`simulate/trebuchet.ts`).
 */

import { memo, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { G } from "./simulate/constants";
import {
  ballAt,
  best,
  energies,
  HEIGHT_M,
  MACHINE,
  STONE,
  weightAt,
  withoutSlingM,
  type Energies,
  type Moment,
  type Setup,
  type State,
  type ThrowFigures,
} from "./simulate/trebuchet";
import { STAGE, VIEW_FRAME } from "./stage";

const WEIGHT_HUE = 0;
const BALL_HUE = 1;
const BEAM_HUE = 4;

type Point = readonly [x: number, y: number];
const line = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A place without its speeds. */
const firstTwo = ([x, y]: readonly [number, number, ...number[]]): [number, number] => [x, y];

/** A throw worked out: its moments, the release last, the page's numbers and the flight through the air. */
export interface Shot {
  setup: Setup;
  moments: readonly Moment[];
  shown: ThrowFigures;
  flown: readonly Point[];
}

/** Where the ball is `t` seconds after the start, m, and how fast: in the sling, then in free flight without air. */
function ballThen({ setup, moments, shown }: Shot, t: number, y: State): [x: number, height: number, speed: number] {
  const flying = t - shown.release_s;
  if (flying <= 0) {
    const [x, height, u, v] = ballAt(setup, y);
    return [x, height, Math.hypot(u, v)];
  }
  const [x, height, u, v] = ballAt(setup, moments[moments.length - 1].y);
  return [x + u * flying, Math.max(0, height + v * flying - (G / 2) * flying * flying), Math.hypot(u, v - G * flying)];
}

/** The scene: 30 units a metre, from 9 m behind the axle to 10 m before it (the engine's test holds the
 *  ball's paths to it), the ground, and two lines of words under it. */
const SCENE = { width: 570, height: 520, scale: 30, back: 9, ground: 456 };
const at = (x: number, height: number): Point => [(x + SCENE.back) * SCENE.scale, SCENE.ground - height * SCENE.scale];
/** The box's side at five tonnes, m; it grows with the cube root of what is in it. */
const BOX_M = 1.35;

/** The beam on its frame with the weight hung from its short arm. */
function Engine({ setup, y }: { setup: Setup; y: State }) {
  const hue = useChartHue();
  const [theta, psi] = y;
  const { long_m, short_m } = MACHINE;
  const axle = at(0, HEIGHT_M);
  const tip = at(-long_m * Math.sin(theta), HEIGHT_M - long_m * Math.cos(theta));
  const hinge = at(short_m * Math.sin(theta), HEIGHT_M + short_m * Math.cos(theta));
  const [weightX, weightY] = weightAt(y);
  const box = at(weightX, weightY);
  const side = BOX_M * Math.cbrt(setup.weight_kg / 5160) * SCENE.scale;
  const [left, right] = [at(-1.5, 0), at(1.5, 0)];
  return (
    <g stroke="currentColor" strokeLinecap="round">
      <polyline
        points={line([left, axle, right])}
        fill="none"
        strokeWidth={6}
        strokeOpacity={0.45}
        strokeLinejoin="round"
      />
      <line x1={hinge[0]} y1={hinge[1]} x2={box[0]} y2={box[1]} strokeWidth={4} />
      <rect
        data-testid="weight"
        x={box[0] - side / 2}
        y={box[1] - side / 2}
        width={side}
        height={side}
        rx={3}
        transform={`rotate(${((psi * 180) / Math.PI).toFixed(2)} ${box[0].toFixed(1)} ${box[1].toFixed(1)})`}
        fill={hue(WEIGHT_HUE)}
        strokeWidth={2}
      />
      <line x1={tip[0]} y1={tip[1]} x2={hinge[0]} y2={hinge[1]} strokeWidth={9} />
      <circle cx={axle[0]} cy={axle[1]} r={6} fill="var(--bg-surface-2)" strokeWidth={3} />
    </g>
  );
}

/** The ball with the way it has come (dotted) and, until the hook lets go, its sling. */
function Ball({ shot, t, y }: { shot: Shot; t: number; y: State }) {
  const hue = useChartHue();
  const { setup, moments, shown } = shot;
  const [x, height] = ballThen(shot, t, y);
  const ball = at(x, height);
  const held = t <= shown.release_s;
  const way = moments.filter((moment, i) => moment.t <= t && (i % 12 === 0 || i === moments.length - 1));
  const tip = at(-MACHINE.long_m * Math.sin(y[0]), HEIGHT_M - MACHINE.long_m * Math.cos(y[0]));
  const radius = Math.max(4.5, Math.cbrt((3 * setup.ball_kg) / (4 * Math.PI * STONE)) * SCENE.scale * 1.3);
  const inside = ball[0] <= SCENE.width + 20 && ball[1] >= -20 && ball[0] >= -20;
  return (
    <g>
      <polyline
        points={line([...way.map((moment) => at(...firstTwo(ballAt(setup, moment.y)))), ...(held ? [ball] : [])])}
        fill="none"
        stroke={hue(BALL_HUE)}
        strokeWidth={2}
        strokeDasharray="2 5"
      />
      {held && <line x1={tip[0]} y1={tip[1]} x2={ball[0]} y2={ball[1]} stroke="currentColor" strokeWidth={2} />}
      {inside && (
        <circle
          data-testid="ball"
          cx={ball[0]}
          cy={Math.min(ball[1], SCENE.ground - radius)}
          r={radius}
          fill={hue(BALL_HUE)}
          stroke="currentColor"
        />
      )}
    </g>
  );
}

/** The machine as it throws, side on, to scale; the target lies to the right. */
export function SceneView({ shot, t, y }: { shot: Shot; t: number; y: State }) {
  const { t: translate } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values: Record<string, string>) => translate(`experiments.trebuchet.scene.${key}`, values);
  const [, , weightU, weightV] = weightAt(y);
  const [, , speed] = ballThen(shot, t, y);
  const words = (x: number, row: number, anchor: "start" | "middle" | "end", text: string) => (
    <text x={x} y={SCENE.ground + 28 * row} fontSize={20} textAnchor={anchor} className="fill-current">
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={translate("experiments.trebuchet.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {/* Past the drawing on both sides: the frame is wider than it on a large screen. */}
      <line
        x1={-SCENE.width}
        y1={SCENE.ground}
        x2={2 * SCENE.width}
        y2={SCENE.ground}
        stroke="currentColor"
        strokeWidth={2}
      />
      <Engine setup={shot.setup} y={y} />
      <Ball shot={shot} t={t} y={y} />
      {words(12, 1, "start", s("weight", { n: formatNumber(shot.setup.weight_kg / 1000, 2, locale) }))}
      {words(12, 2, "start", s("speed", { n: formatNumber(Math.hypot(weightU, weightV), 1, locale) }))}
      {words(SCENE.width / 2, 2, "middle", s("time", { n: formatNumber(t, 2, locale) }))}
      {words(SCENE.width - 12, 1, "end", s("ball", { n: formatNumber(shot.setup.ball_kg, 0, locale) }))}
      {words(SCENE.width - 12, 2, "end", s("speed", { n: formatNumber(speed, 1, locale) }))}
    </svg>
  );
}

const CHART = { width: 340, height: 176, left: 34, right: 326, top: 26, base: 146 };

/** A chart's frame, one that does not dock beside the scene on a phone. */
function Chart({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {children}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
    </svg>
  );
}

/** Words on a chart, small, in its ink unless given a hue. */
function Words({
  x,
  y,
  children,
  anchor = "start",
  fill,
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
  fill?: string;
}) {
  return (
    <text x={x} y={y} fontSize={10} textAnchor={anchor} fill={fill} className={fill ? undefined : "fill-current"}>
      {children}
    </text>
  );
}

/** A round step whose numbers stand clear of one another at `scale` units a metre: a steep throw is drawn
 *  small, and there tens would run together. */
const roundStep = (scale: number) => [10, 20, 50, 100, 200, 500].find((step) => step * scale >= 46) ?? 1000;

/** The flight, as high as it is long: without air (solid) and through it (dashed), the ball where it is now. */
export function FlightChart({ shot, t }: { shot: Shot; t: number }) {
  const { t: translate } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => translate(`experiments.trebuchet.chart.${key}`);
  const { moments, shown, flown } = shot;
  const released = moments[moments.length - 1].y;
  const free: Point[] = Array.from({ length: 61 }, (_, i) =>
    firstTwo(ballThen(shot, shown.release_s + (i / 60) * shown.flight_s, released)),
  );
  const xs = [0, 20, ...free.map(([x]) => x), ...flown.map(([x]) => x)];
  const [low, high] = [Math.min(...xs), Math.max(...xs)];
  const top = Math.max(...free.map(([, y]) => y));
  const scale = Math.min((CHART.right - CHART.left) / (high - low), (CHART.base - CHART.top) / top);
  const place = ([x, y]: Point): Point => [CHART.left + (x - low) * scale, CHART.base - y * scale];
  const step = roundStep(scale);
  const ticks: number[] = [];
  for (let x = Math.ceil(low / step) * step; x <= high; x += step) ticks.push(x);
  const [ballX, ballY] = place(firstTwo(ballThen(shot, Math.max(t, shown.release_s), released)));
  const [machineX] = place([0, 0]);
  return (
    <Chart label={translate("experiments.trebuchet.view_flight")}>
      {ticks.map((x) => (
        <g key={x}>
          <line x1={place([x, 0])[0]} y1={CHART.base} x2={place([x, 0])[0]} y2={CHART.base + 4} stroke="currentColor" />
          <Words x={place([x, 0])[0]} y={CHART.base + 15} anchor="middle">
            {formatNumber(x, 0, locale)}
          </Words>
        </g>
      ))}
      <line
        x1={machineX}
        y1={CHART.base}
        x2={machineX}
        y2={CHART.base - Math.max(6, HEIGHT_M * scale)}
        stroke="currentColor"
        strokeWidth={3}
      />
      <polyline points={line(free.map(place))} fill="none" stroke={hue(BALL_HUE)} strokeWidth={2.2} />
      <polyline
        points={line(flown.filter((_, i) => i % 10 === 0 || i === flown.length - 1).map(place))}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeDasharray="5 4"
      />
      <circle cx={ballX} cy={ballY} r={4} fill={hue(BALL_HUE)} stroke="currentColor" />
      <Words x={8} y={14} fill={hue(BALL_HUE)}>
        {c("free")}
      </Words>
      <Words x={CHART.right} y={14} anchor="end">
        {c("air")}
      </Words>
      <Words x={CHART.right} y={CHART.height - 3} anchor="end">
        {c("axis_flight")}
      </Words>
    </Chart>
  );
}

/** The energy's four places from the bottom of the chart up. */
const PLACES = [
  { key: "ball", hue: BALL_HUE, opacity: 0.85 },
  { key: "beam", hue: BEAM_HUE, opacity: 0.6 },
  { key: "weight", hue: WEIGHT_HUE, opacity: 0.85 },
  { key: "to_fall", hue: WEIGHT_HUE, opacity: 0.3 },
] as const;

const totalOf = (e: Energies) => PLACES.reduce((sum, { key }) => sum + e[key], 0);

/** Where the energy is from the start to the release, four bands that always fill the height, and a
 *  mark at this moment; under it what each band means and holds now. */
export function EnergyChart({ shot, t, y }: { shot: Shot; t: number; y: State }) {
  const { t: translate } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => translate(`experiments.trebuchet.chart.${key}`);
  const { setup, moments, shown } = shot;
  const kept = useMemo(
    () =>
      moments
        .filter((_, i) => i % 15 === 0 || i === moments.length - 1)
        .map((moment) => ({ t: moment.t, energy: energies(setup, moment.y) })),
    [moments, setup],
  );
  const x = (seconds: number) => CHART.left + (seconds / shown.release_s) * (CHART.right - CHART.left);
  const share = (v: number) => CHART.base - v * (CHART.base - CHART.top);
  /** The upper edge of the lowest `n` bands. */
  const edge = (n: number) =>
    kept.map(({ t: seconds, energy }): Point => {
      const below = PLACES.slice(0, n).reduce((sum, { key }) => sum + energy[key], 0);
      return [x(seconds), share(below / totalOf(energy))];
    });
  // Once the ball is gone the bands keep what they held at the release.
  const now = energies(setup, t > shown.release_s ? moments[moments.length - 1].y : y);
  const mark = x(Math.min(t, shown.release_s));
  return (
    <>
      <Chart label={translate("experiments.trebuchet.view_energy")}>
        {PLACES.map(({ key, hue: colour, opacity }, i) => (
          <polygon
            key={key}
            points={line([...edge(i), ...edge(i + 1).reverse()])}
            fill={hue(colour)}
            fillOpacity={opacity}
          />
        ))}
        <line x1={mark} y1={CHART.top - 4} x2={mark} y2={CHART.base} stroke="currentColor" strokeWidth={2} />
        {[0, 0.5, 1].map((v) => (
          <Words key={v} x={CHART.left - 4} y={share(v) + 3.5} anchor="end">
            {formatNumber(100 * v, 0, locale)}
          </Words>
        ))}
        <Words x={8} y={14}>
          %
        </Words>
        <Words x={CHART.left} y={CHART.base + 15}>
          {c("start")}
        </Words>
        <Words x={CHART.right} y={CHART.base + 15} anchor="end">
          {c("release")}
        </Words>
      </Chart>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1 text-caption sm:grid-cols-2">
        {[...PLACES].reverse().map(({ key, hue: colour, opacity }) => (
          <li key={key} className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-3 shrink-0 rounded-sm"
              style={{ backgroundColor: hue(colour), opacity }}
            />
            <span>{c(`place_${key}`)}</span>
            <span className="ml-auto tabular-nums">{`${formatNumber(now[key] / 1000, 1, locale)} kJ`}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** The sling's lengths over the trick's chart, m. */
const SLINGS = { from: 3, to: 6, step: 0.25, top: 300 };

/** The farthest throw for every length of the sling, the hook at its best each time, and the same machine
 *  with the ball lying at the beam's end (dashed). */
export const SlingChart = memo(function SlingChart({ start }: { start: Setup }) {
  const { t: translate } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => translate(`experiments.trebuchet.chart.${key}`);
  const [curve, bare] = useMemo(() => {
    const count = Math.round((SLINGS.to - SLINGS.from) / SLINGS.step);
    const lengths = Array.from({ length: count + 1 }, (_, i) => SLINGS.from + i * SLINGS.step);
    return [lengths.map((sling_m): Point => [sling_m, best({ ...start, sling_m })[1]]), withoutSlingM(start)];
  }, [start]);
  const x = (m: number) => CHART.left + ((m - SLINGS.from) / (SLINGS.to - SLINGS.from)) * (CHART.right - CHART.left);
  const y = (m: number) => CHART.base - (m / SLINGS.top) * (CHART.base - CHART.top);
  return (
    <Chart label={translate("experiments.trebuchet.view_sling")}>
      {[0, 100, 200, 300].map((m) => (
        <g key={m}>
          <line x1={CHART.left} y1={y(m)} x2={CHART.right} y2={y(m)} stroke="currentColor" strokeOpacity={0.15} />
          <Words x={CHART.left - 4} y={y(m) + 3.5} anchor="end">
            {formatNumber(m, 0, locale)}
          </Words>
        </g>
      ))}
      <polyline
        points={line(curve.map(([m, far]) => [x(m), y(far)]))}
        fill="none"
        stroke={hue(BALL_HUE)}
        strokeWidth={2.4}
      />
      <line
        x1={CHART.left}
        y1={y(bare)}
        x2={CHART.right}
        y2={y(bare)}
        stroke="currentColor"
        strokeWidth={1.6}
        strokeDasharray="5 4"
      />
      <Words x={CHART.right} y={y(bare) + 13} anchor="end">
        {c("bare")}
      </Words>
      <Words x={8} y={14}>
        {c("axis_range")}
      </Words>
      {[3, 4, 5, 6].map((m) => (
        <Words key={m} x={x(m)} y={CHART.base + 13} anchor={m === 6 ? "end" : "middle"}>
          {formatNumber(m, 0, locale)}
        </Words>
      ))}
      <Words x={CHART.right} y={CHART.height - 4} anchor="end">
        {c("axis_sling")}
      </Words>
    </Chart>
  );
});
