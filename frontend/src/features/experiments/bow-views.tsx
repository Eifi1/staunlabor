/**
 * The drawings of the bow's page: `SceneView`, `DrawChart`, `FlightChart`, `MassChart`.
 *
 * Apart from `bow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `bow-sections.tsx` the text below it, and this file the drawings. Every
 * number drawn is the port's (`simulate/bow.ts`); the limbs' shapes are drawn, not computed.
 */

import { memo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  DRAW_S,
  forceN,
  JAVELIN_KG,
  JAVELIN_M,
  JAVELIN_MS,
  KINDS,
  speedMs,
  storedJ,
  type Flight,
  type Kind,
  type Moment,
  type Setup,
  type ShotFigures,
} from "./simulate/bow";
import { STAGE, VIEW_FRAME } from "./stage";

const BOW_HUE = 0;
const ARROW_HUE = 1;
const JAVELIN_HUE = 4;

type Point = readonly [x: number, y: number];
const line = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const spot = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** A shot worked out: the string's way back, the flight and the page's numbers. */
export interface Shot {
  setup: Setup;
  way: readonly Moment[];
  flight: Flight;
  shown: ShotFigures;
}

/** What is seen at a moment: how far the string is drawn, how fast the arrow is and how far it has flown, m. */
interface Seen {
  drawn: number;
  speed: number;
  flown: number;
}

/** The shot `t` seconds after the arm begins to draw: drawing, the string's way back, the arrow away. */
function seenAt({ way, shown }: Shot, t: number): Seen {
  const since = t - DRAW_S;
  if (since <= 0) return { drawn: Math.max(0, t / DRAW_S), speed: 0, flown: 0 };
  if (since >= shown.push_s) return { drawn: 0, speed: shown.speed, flown: shown.speed * (since - shown.push_s) };
  const i = way.findIndex((m) => m.t > since);
  const [a, b] = [way[i - 1], way[i]];
  const part = (since - a.t) / (b.t - a.t);
  return { drawn: a.drawn + part * (b.drawn - a.drawn), speed: a.speed + part * (b.speed - a.speed), flown: 0 };
}

/** The scene: 200 units a metre, the grip 0.95 m from the left, the string at rest 0.2 m behind it. */
const SCENE = { width: 560, height: 420, scale: 200, grip: 190, middle: 178, brace: 40 };
/** The slow-motion's view: the arrow has left the picture once it has flown this far, m. */
export const SEEN_M = 2.2;
/** Half a grip, and where a limb's end stands with the string at rest: behind the grip and above the middle. */
const HALF_GRIP = 24;
const TIP: Record<Kind, Point> = { longbow: [40, 164], recurve: [40, 156], compound: [27, 96] };

/** Where the limbs' ends are, from the grip: a stiff limb turned on the grip's end until the string, which
 *  keeps its length, reaches the hand. The compound's cams let string out instead; its limbs hardly move. */
function tipAt(kind: Kind, pulled: number): Point {
  const [back, up] = TIP[kind];
  if (kind === "compound") return [back + 0.08 * pulled, up - 0.12 * pulled];
  const reach = Math.hypot(back, up - HALF_GRIP);
  const nock = SCENE.brace + pulled;
  const at = (angle: number): Point => [reach * Math.sin(angle), HALF_GRIP + reach * Math.cos(angle)];
  let [low, high] = [Math.atan2(back, up - HALF_GRIP), Math.PI / 2];
  for (let i = 0; i < 24; i++) {
    const angle = (low + high) / 2;
    const [x, y] = at(angle);
    if (Math.hypot(nock - x, y) > up) low = angle;
    else high = angle;
  }
  return at((low + high) / 2);
}

/** One limb from the grip's end to its tip: the longbow's plain curve, the recurve's with its end curled
 *  forward, the compound's short stiff one. `side` is −1 above the grip, 1 below it. */
function limbPath(kind: Kind, [back, up]: Point, side: 1 | -1): string {
  const place = (b: number, u: number): Point => [SCENE.grip - b, SCENE.middle + side * u];
  const root = place(0, HALF_GRIP);
  const tip = place(back, up);
  const bend = place(0.1 * back, HALF_GRIP + 0.6 * (up - HALF_GRIP));
  if (kind !== "recurve") return `M ${spot(root)} Q ${spot(bend)} ${spot(tip)}`;
  const curl = place(back - 14, up + 14);
  return `M ${spot(root)} Q ${spot(bend)} ${spot(tip)} Q ${spot(place(back + 5, up + 12))} ${spot(curl)}`;
}

/** The bow with its string drawn `pulled` units behind its place at rest. */
function BowDrawing({ kind, pulled }: { kind: Kind; pulled: number }) {
  const hue = useChartHue();
  const { grip, middle, brace } = SCENE;
  const tip = tipAt(kind, pulled);
  const nock: Point = [grip - brace - pulled, middle];
  const ends = ([-1, 1] as const).map((side) => ({
    side,
    at: [grip - tip[0], middle + side * tip[1]] as Point,
  }));
  const wheel = kind === "compound" ? 13 : 0;
  return (
    <g fill="none" strokeLinecap="round">
      {kind === "compound" && (
        <line
          x1={ends[0].at[0] + 8}
          y1={ends[0].at[1]}
          x2={ends[1].at[0] + 8}
          y2={ends[1].at[1]}
          stroke="currentColor"
          strokeOpacity={0.5}
        />
      )}
      {ends.map(({ side, at }) => (
        <g key={side}>
          <path d={limbPath(kind, tip, side)} stroke={hue(BOW_HUE)} strokeWidth={kind === "compound" ? 11 : 8} />
          <line x1={at[0] - wheel} y1={at[1]} x2={nock[0]} y2={nock[1]} stroke="currentColor" strokeWidth={2} />
          {wheel > 0 && (
            <circle cx={at[0]} cy={at[1]} r={wheel} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
          )}
        </g>
      ))}
      <line
        x1={grip}
        y1={middle - HALF_GRIP}
        x2={grip}
        y2={middle + HALF_GRIP}
        stroke="currentColor"
        strokeWidth={14}
      />
    </g>
  );
}

/** The arrow, its nock on the string or on its way out of the picture. */
function Arrow({ setup, seen }: { setup: Setup; seen: Seen }) {
  const hue = useChartHue();
  const { width, scale, grip, middle, brace } = SCENE;
  const tail = grip - brace - (seen.drawn * setup.draw_m - seen.flown) * scale;
  const tip = tail + brace + setup.draw_m * scale + 22;
  if (tail > width) return null;
  const thick = 2 + 2.5 * Math.sqrt(setup.arrow_kg / 0.06);
  return (
    <g stroke={hue(ARROW_HUE)} fill={hue(ARROW_HUE)}>
      <line data-testid="arrow" x1={tail} y1={middle} x2={tip} y2={middle} strokeWidth={thick} />
      <polygon
        points={line([
          [tip + 10, middle],
          [tip - 4, middle - 6],
          [tip - 4, middle + 6],
        ])}
      />
      <polygon
        points={line([
          [tail + 4, middle],
          [tail - 2, middle - 7],
          [tail + 18, middle - 7],
          [tail + 26, middle],
        ])}
      />
      <polygon
        points={line([
          [tail + 4, middle],
          [tail - 2, middle + 7],
          [tail + 18, middle + 7],
          [tail + 26, middle],
        ])}
      />
    </g>
  );
}

/** The bow from the side: drawn, let go, the arrow away; under it the energy, the force and the time. */
export function SceneView({ shot, t }: { shot: Shot; t: number }) {
  const { t: translate } = useTranslation();
  const locale = useLocale();
  const { setup, shown } = shot;
  const seen = seenAt(shot, t);
  const s = (key: string, v: number, digits: number) =>
    translate(`experiments.bow.scene.${key}`, { n: formatNumber(v, digits, locale) });
  const since = t - DRAW_S;
  const flying = since > shown.push_s + SEEN_M / shown.speed;
  const clock = since <= 0 ? s("draws", t, 2) : flying ? s("flies", since, 1) : s("pushes", 1000 * since, 1);
  const words = (x: number, row: number, anchor: "start" | "middle" | "end", text: string) => (
    <text x={x} y={SCENE.height - 48 + 28 * row} fontSize={20} textAnchor={anchor} className="fill-current">
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={translate("experiments.bow.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <BowDrawing kind={setup.bow} pulled={seen.drawn * setup.draw_m * SCENE.scale} />
      <Arrow setup={setup} seen={seen} />
      {words(12, 0, "start", s("bow", storedJ(setup, seen.drawn), 0))}
      {words(12, 1, "start", s("force", forceN(setup, seen.drawn), 0))}
      {words(SCENE.width / 2, 1, "middle", clock)}
      {words(SCENE.width - 12, 0, "end", s("arrow", (setup.arrow_kg * seen.speed ** 2) / 2, 0))}
      {words(SCENE.width - 12, 1, "end", s("speed", seen.speed, 0))}
    </svg>
  );
}

const CHART = { width: 340, height: 180, left: 34, right: 320, top: 26, base: 150 };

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

/** Words on a chart, small, in its ink. */
function Words({
  x,
  y,
  children,
  anchor = "start",
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text x={x} y={y} fontSize={10} textAnchor={anchor} className="fill-current">
      {children}
    </text>
  );
}

/** The values up the left side with a faint line each. */
function Levels({ values, y }: { values: readonly number[]; y: (v: number) => number }) {
  const locale = useLocale();
  const levels = values.map((v) => (
    <g key={v}>
      <line x1={CHART.left} y1={y(v)} x2={CHART.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.15} />
      <Words x={CHART.left - 4} y={y(v) + 3.5} anchor="end">
        {formatNumber(v, 0, locale)}
      </Words>
    </g>
  ));
  return <>{levels}</>;
}

/** The values along the foot. */
function Places({ values, x }: { values: readonly number[]; x: (v: number) => number }) {
  const locale = useLocale();
  const places = values.map((v) => (
    <g key={v}>
      <line x1={x(v)} y1={CHART.base} x2={x(v)} y2={CHART.base + 4} stroke="currentColor" />
      <Words x={x(v)} y={CHART.base + 14} anchor="middle">
        {formatNumber(v, 0, locale)}
      </Words>
    </g>
  ));
  return <>{places}</>;
}

/** How each bow's curve is drawn: the same dashes in the chart and in the list under it. */
const DASHES: Record<Kind, string | undefined> = { longbow: "2 4", recurve: undefined, compound: "8 4" };

/** The force over the draw for the three bows of the same strength; under the chosen one the energy laid by
 *  so far is filled. The scales stay, so the areas of two settings can be compared. */
export function DrawChart({ shot, t }: { shot: Shot; t: number }) {
  const { t: translate } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => translate(`experiments.bow.chart.${key}`);
  const { setup } = shot;
  const { drawn } = seenAt(shot, t);
  const x = (m: number) => CHART.left + (m / 0.6) * (CHART.right - CHART.left);
  const y = (n: number) => CHART.base - (n / 300) * (CHART.base - CHART.top);
  const curve = (bow: Kind, to = 1): Point[] =>
    Array.from({ length: 41 }, (_, i) => (i / 40) * to).map((u) => [
      x(u * setup.draw_m),
      y(forceN({ ...setup, bow }, u)),
    ]);
  const dot: Point = [x(drawn * setup.draw_m), y(forceN(setup, drawn))];
  return (
    <>
      <Chart label={translate("experiments.bow.view_draw")}>
        <Levels values={[100, 200, 300]} y={y} />
        <Places values={[0, 20, 40, 60]} x={(cm) => x(cm / 100)} />
        <polygon
          points={line([[x(0), CHART.base], ...curve(setup.bow, drawn), [dot[0], CHART.base]])}
          fill={hue(BOW_HUE)}
          fillOpacity={0.3}
        />
        {KINDS.map((bow) => (
          <polyline
            key={bow}
            points={line(curve(bow))}
            fill="none"
            stroke={bow === setup.bow ? hue(BOW_HUE) : "currentColor"}
            strokeWidth={bow === setup.bow ? 2.6 : 1.4}
            strokeOpacity={bow === setup.bow ? 1 : 0.7}
            strokeDasharray={DASHES[bow]}
          />
        ))}
        <circle data-testid="hand" cx={dot[0]} cy={dot[1]} r={4} fill={hue(BOW_HUE)} stroke="currentColor" />
        <Words x={8} y={14}>
          {c("axis_force")}
        </Words>
        <Words x={CHART.right} y={CHART.height - 3} anchor="end">
          {c("axis_draw")}
        </Words>
      </Chart>
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1 text-caption sm:grid-cols-3">
        {KINDS.map((bow) => (
          <li key={bow} className="flex items-center gap-2">
            <svg aria-hidden width={26} height={8} className="shrink-0">
              <line
                x1={0}
                y1={4}
                x2={26}
                y2={4}
                stroke={bow === setup.bow ? hue(BOW_HUE) : "currentColor"}
                strokeWidth={bow === setup.bow ? 2.6 : 1.4}
                strokeDasharray={DASHES[bow]}
              />
            </svg>
            <span>{translate(`experiments.bow.play.kind_${bow}`)}</span>
            <span className="ml-auto tabular-nums">{`${formatNumber(storedJ({ ...setup, bow }), 0, locale)} J`}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** A round step that leaves at most six of them over `span` metres. */
const roundStep = (span: number) => [10, 20, 50, 100].find((step) => span / step <= 6) ?? 200;

/** The arrow's flight at 45°, as high as it is long, and a flag where the javelin came down. */
export function FlightChart({ shot, t }: { shot: Shot; t: number }) {
  const { t: translate } = useTranslation();
  const hue = useChartHue();
  const { flight, shown } = shot;
  const far = 1.06 * Math.max(shown.range_m, JAVELIN_M);
  const top = Math.max(...flight.places.map(([, y]) => y));
  const scale = Math.min((CHART.right - CHART.left) / far, (CHART.base - CHART.top - 6) / top);
  const x = (m: number) => CHART.left + m * scale;
  const place = ([along, up]: Point): Point => [x(along), CHART.base - up * scale];
  const step = roundStep(far);
  const share = Math.min(1, Math.max(0, (t - DRAW_S - shown.push_s) / shown.flight_s));
  const [arrowX, arrowY] = place(flight.places[Math.round(share * (flight.places.length - 1))]);
  const kept = flight.places.filter((_, i) => i % 8 === 0 || i === flight.places.length - 1);
  const flag = x(JAVELIN_M);
  return (
    <Chart label={translate("experiments.bow.view_flight")}>
      <Places values={Array.from({ length: Math.floor(far / step) + 1 }, (_, i) => i * step)} x={x} />
      <polyline points={line(kept.map(place))} fill="none" stroke={hue(ARROW_HUE)} strokeWidth={2.2} />
      <g stroke={hue(JAVELIN_HUE)} fill={hue(JAVELIN_HUE)}>
        <line x1={flag} y1={CHART.base} x2={flag} y2={CHART.base - 22} strokeWidth={2} />
        <polygon
          points={line([
            [flag, CHART.base - 22],
            [flag + 12, CHART.base - 18],
            [flag, CHART.base - 13],
          ])}
        />
      </g>
      <circle cx={arrowX} cy={arrowY} r={4} fill={hue(ARROW_HUE)} stroke="currentColor" />
      <Words x={8} y={14}>
        {translate("experiments.bow.chart.flag")}
      </Words>
      <Words x={CHART.right} y={CHART.height - 3} anchor="end">
        {translate("experiments.bow.chart.axis_flight")}
      </Words>
    </Chart>
  );
}

/** The trick's chart: 5 g to a kilogram, each step tenfold as wide. */
const MASS = { from: 0.005, to: 1, top: 100 };

/** The speed the page's bow gives a thing over its mass; on it the arrow and the javelin, and above it the
 *  javelin as thrown by hand. */
export const MassChart = memo(function MassChart({ start }: { start: Setup }) {
  const { t: translate } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => translate(`experiments.bow.chart.${key}`);
  const speedOf = (arrow_kg: number) => speedMs({ ...start, arrow_kg });
  const x = (kg: number) =>
    CHART.left + (Math.log(kg / MASS.from) / Math.log(MASS.to / MASS.from)) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (v / MASS.top) * (CHART.base - CHART.top);
  const curve = Array.from({ length: 61 }, (_, i) => MASS.from * (MASS.to / MASS.from) ** (i / 60));
  const marks = [
    { key: "mark_arrow", kg: start.arrow_kg, speed: speedOf(start.arrow_kg), fill: hue(ARROW_HUE) },
    { key: "mark_hand", kg: JAVELIN_KG, speed: JAVELIN_MS, fill: hue(JAVELIN_HUE) },
    { key: "mark_shot", kg: JAVELIN_KG, speed: speedOf(JAVELIN_KG), fill: "var(--bg-surface-2)" },
  ];
  return (
    <>
      <Chart label={translate("experiments.bow.view_mass")}>
        <Levels values={[25, 50, 75, 100]} y={y} />
        <Places values={[10, 100, 1000]} x={(g) => x(g / 1000)} />
        <polyline
          points={line(curve.map((kg) => [x(kg), y(speedOf(kg))]))}
          fill="none"
          stroke={hue(BOW_HUE)}
          strokeWidth={2.4}
        />
        {marks.map(({ key, kg, speed, fill }) => (
          <circle key={key} cx={x(kg)} cy={y(speed)} r={5} fill={fill} stroke="currentColor" strokeWidth={1.5} />
        ))}
        <Words x={8} y={14}>
          {c("axis_speed")}
        </Words>
        <Words x={CHART.right} y={CHART.height - 3} anchor="end">
          {c("axis_mass")}
        </Words>
      </Chart>
      <ul className="grid grid-cols-1 gap-1 text-caption">
        {marks.map(({ key, speed, fill }) => (
          <li key={key} className="flex items-center gap-2">
            <svg aria-hidden width={12} height={12} className="shrink-0">
              <circle cx={6} cy={6} r={5} fill={fill} stroke="currentColor" />
            </svg>
            <span>{c(key)}</span>
            <span className="ml-auto tabular-nums">{`${formatNumber(speed, 0, locale)} m/s`}</span>
          </li>
        ))}
      </ul>
    </>
  );
});
