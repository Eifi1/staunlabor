/**
 * The drawings of the crash page: `SceneView`, `TimeChart`, `TrickView`.
 *
 * Apart from `airbag-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `airbag-sections.tsx` the text below it, and this
 * file the drawings. Every number drawn is the port's (`simulate/airbag.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BAG_FULL_S,
  BAG_LIT_S,
  figures,
  HOLDS,
  moment,
  ROOM_M,
  type Crash,
  type CrashFigures,
  type Moment,
} from "./simulate/airbag";
import { STAGE, VIEW_FRAME } from "./stage";

const CAR_HUE = 3;
const DUMMY_HUE = 1;
const BAG_HUE = 2;
const BELT_HUE = 0;

/** The scene in its own units: the wall, the road, units a metre, the cabin's front wall before the
 *  impact, how much of the cabin is drawn, and from that wall back to the steering hub. */
const SCENE = { width: 560, height: 314, wall: 536, road: 262, scale: 150, cabin: 356, back: 285, hub: 95 };
const WHEEL_R = 46;
/** The front's folds, and how far one bulges at most. */
const FOLDS = 5;
const BULGE = 11;

/** The front of the car, from the cabin's wall at `x` to the wall: it folds as it gets shorter. */
function Front({ x, colour }: { x: number; colour: string }) {
  const long = SCENE.wall - x;
  const pressed = 1 - long / (SCENE.wall - SCENE.cabin);
  const bulge = BULGE * Math.min(1, 2.5 * pressed);
  const points = Array.from({ length: 2 * FOLDS + 1 }, (_, k) => {
    const along = k / (2 * FOLDS);
    return { x: x + long * along, y: 122 + 12 * along, out: k % 2 ? bulge : 0 };
  });
  const top = points.map((p) => `${p.x.toFixed(1)},${(p.y - p.out).toFixed(1)}`);
  const foot = [...points].reverse().map((p) => `${p.x.toFixed(1)},${(226 - p.out / 2).toFixed(1)}`);
  return (
    <polygon
      points={[...top, ...foot].join(" ")}
      fill={colour}
      fillOpacity={0.55}
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinejoin="round"
    />
  );
}

/** The cabin, which keeps its shape: its front wall at `x`; the seat and the steering wheel ride with it. */
function Cabin({ x, wheel, colour }: { x: number; wheel: number; colour: string }) {
  const seat = x - SCENE.hub - ROOM_M * SCENE.scale - 48;
  return (
    <g>
      <path
        d={`M${x - SCENE.back},47 L${x - 112},47 L${x - 8},118 L${x},122 V227 H${x - SCENE.back}`}
        fill={colour}
        fillOpacity={0.16}
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinejoin="round"
      />
      <g fill="currentColor" fillOpacity={0.3}>
        <rect x={seat} y={88} width={13} height={114} rx={6} />
        <rect x={seat} y={190} width={88} height={13} rx={6} />
      </g>
      <line x1={x - 2} y1={152} x2={wheel + 4} y2={136} stroke="currentColor" strokeWidth={3.5} />
      <line
        x1={wheel + 3}
        y1={112}
        x2={wheel + 3}
        y2={160}
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
      />
    </g>
  );
}

/** The test dummy, the front of its chest at `x`. */
function Dummy({ x, colour }: { x: number; colour: string }) {
  const [cx, cy, r] = [x - 17, 80, 16];
  return (
    <g stroke="currentColor" strokeWidth={1.4}>
      <path
        d={`M${x - 20},180 L${x + 52},174 L${x + 72},216`}
        fill="none"
        stroke={colour}
        strokeWidth={15}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x={x - 34} y={98} width={34} height={90} rx={13} fill={colour} />
      <circle cx={cx} cy={cy} r={r} fill={colour} />
      <path
        d={`M${cx},${cy} V${cy - 9} A9,9 0 0 1 ${cx + 9},${cy} Z M${cx},${cy} V${cy + 9} A9,9 0 0 1 ${cx - 9},${cy} Z`}
        fill="currentColor"
        stroke="none"
      />
      <circle cx={cx} cy={cy} r={9} fill="none" />
    </g>
  );
}

/** How far both have come since the touch, as two bars on the drawing's scale. */
function WayBars({ now, colours }: { now: Moment; colours: { car: string; dummy: string } }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const rows = [
    { key: "car", way: now.car_m, colour: colours.car, y: 272 },
    { key: "person", way: now.person_m, colour: colours.dummy, y: 292 },
  ];
  return (
    <g fontSize={15} className="fill-current">
      {rows.map(({ key, way, colour, y }) => (
        <g key={key}>
          <text x={12} y={y + 12}>
            {t(`experiments.airbag.play.${key}`)}
          </text>
          <rect x={112} y={y + 1} width={way * SCENE.scale} height={12} fill={colour} />
          <text x={120 + way * SCENE.scale} y={y + 12}>
            {`${formatNumber(100 * way, 0, locale)} cm`}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The car `time` seconds after it touched the wall, the dummy in it, both to one
 * scale. The steering wheel gives way under an unbelted dummy; the airbag opens
 * by the clock, whether the dummy is there yet or not.
 */
export function SceneView({ crash, shown, time }: { crash: Crash; shown: CrashFigures; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.airbag.play.${key}`, o);
  const now = moment(crash, time);
  const x = SCENE.cabin + now.car_m * SCENE.scale;
  const hub = x - SCENE.hub;
  const chest = SCENE.cabin - SCENE.hub + (now.person_m - ROOM_M) * SCENE.scale;
  const opened = crash.hold === "bag" ? Math.min(1, Math.max(0, (time - BAG_LIT_S) / (BAG_FULL_S - BAG_LIT_S))) : 0;
  const deep = Math.min(opened * ROOM_M * SCENE.scale, hub - chest);
  const loose = Math.max(0, shown.free_m - (now.person_m - now.car_m)) * SCENE.scale;
  const anchor = hub - ROOM_M * SCENE.scale - 44;
  const colours = { car: hue(CAR_HUE), dummy: hue(DUMMY_HUE) };
  const hard = (g: number) => `${formatNumber(g, 0, locale)} g`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.airbag.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Front x={x} colour={colours.car} />
      <Cabin x={x} wheel={Math.max(hub, chest)} colour={colours.car} />
      <Dummy x={chest} colour={colours.dummy} />
      {deep > 0 && (
        <ellipse
          cx={hub - deep / 2}
          cy={122}
          rx={deep / 2}
          ry={8 + 34 * opened}
          fill="var(--bg-surface-2)"
          stroke={hue(BAG_HUE)}
          strokeWidth={2.5}
        />
      )}
      {crash.hold !== "none" && (
        <path
          d={`M${anchor},86 Q${(anchor + chest - 27) / 2},${92 + 1.6 * loose} ${chest - 27},101 L${chest - 5},172`}
          fill="none"
          stroke="currentColor"
          strokeWidth={4.5}
          strokeLinejoin="round"
        />
      )}
      <circle
        cx={Math.min(x + 48, SCENE.wall - WHEEL_R - 2)}
        cy={SCENE.road - WHEEL_R}
        r={WHEEL_R - 7}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={13}
      />
      <rect x={SCENE.wall} y={40} width={16} height={SCENE.road - 40} fill="currentColor" fillOpacity={0.65} />
      <line x1={8} y1={SCENE.road} x2={552} y2={SCENE.road} stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={16} fontWeight={600} className="fill-current">
        <text x={12} y={24}>
          {p("clock", { ms: formatNumber(1000 * time, 0, locale) })}
        </text>
        <text x={330} y={24} textAnchor="end">
          {`${p("car")} ${hard(now.car_g)}`}
        </text>
        <text x={548} y={24} textAnchor="end">
          {`${p("person")} ${hard(now.person_g)}`}
        </text>
      </g>
      <WayBars now={now} colours={colours} />
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 180, left: 36, right: 308, base: 146, top: 28 };

/** A round step that cuts `reach` into at most `most` parts. */
function niceStep(reach: number, most: number): number {
  const ten = 10 ** Math.floor(Math.log10(reach / most));
  return [1, 2, 5, 10].map((f) => f * ten).find((step) => reach / step <= most) ?? 10 * ten;
}

const upTo = (reach: number, step: number) => Array.from({ length: Math.floor(reach / step) + 1 }, (_, k) => k * step);

/** The axes, their round marks and their names. */
function Axes({
  ticksX,
  ticksY,
  nameX,
  nameY,
}: {
  ticksX: { at: number; label: string }[];
  ticksY: { at: number; label: string }[];
  nameX: string;
  nameY: string;
}) {
  return (
    <g>
      <path
        d={`M${CHART.left},${CHART.top + 6} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {nameY}
        </text>
        <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
          {nameX}
        </text>
        {ticksX.map(({ at, label }) => (
          <text key={label} x={at} y={CHART.base + 13} textAnchor="middle">
            {label}
          </text>
        ))}
        {ticksY.map(({ at, label }) => (
          <text key={label} x={CHART.left - 5} y={at + 3} textAnchor="end">
            {label}
          </text>
        ))}
      </g>
    </g>
  );
}

/** How many moments a curve is drawn through. */
const SHOTS = 360;

/** The car and the dummy over the time: their speed, or how hard they are braked. */
export function TimeChart({
  crash,
  shown,
  time,
  of,
}: {
  crash: Crash;
  shown: CrashFigures;
  time: number;
  of: "speed" | "g";
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const reach = 1.15 * Math.max(shown.car_s, shown.person_s);
  const most = of === "speed" ? crash.kmh : Math.max(shown.car_g, shown.person_g);
  const x = (s: number) => CHART.left + (s / reach) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (v / (1.1 * most)) * (CHART.base - CHART.top);
  const whole = (v: number) => formatNumber(v, 0, locale);
  const lines = [
    { key: "car", at: 140, colour: hue(CAR_HUE), value: (m: Moment) => (of === "speed" ? m.car_kmh : m.car_g) },
    {
      key: "person",
      at: 222,
      colour: hue(DUMMY_HUE),
      value: (m: Moment) => (of === "speed" ? m.person_kmh : m.person_g),
    },
  ];
  const shots = Array.from({ length: SHOTS + 1 }, (_, k) => {
    const at = (k / SHOTS) * reach;
    return { at, now: moment(crash, at) };
  });
  const now = moment(crash, time);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t(`experiments.airbag.view_${of}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes
        ticksX={upTo(reach, niceStep(1000 * reach, 5) / 1000).map((s) => ({ at: x(s), label: whole(1000 * s) }))}
        ticksY={upTo(most, niceStep(most, 4)).map((v) => ({ at: y(v), label: whole(v) }))}
        nameX={t("experiments.airbag.chart.time")}
        nameY={t(`experiments.airbag.chart.${of}`)}
      />
      {lines.map(({ key, at, colour, value }) => (
        <g key={key}>
          <polyline
            points={shots.map((shot) => `${x(shot.at).toFixed(1)},${y(value(shot.now)).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={colour}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          <circle cx={x(time)} cy={y(value(now))} r={4.5} fill={colour} />
          <rect x={at} y={4} width={9} height={9} fill={colour} />
          <text x={at + 13} y={12} fontSize={10} className="fill-current">
            {t(`experiments.airbag.play.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's crumple ways, in centimetres: a little under the slider's least to its most. */
const TRICK_CM = { from: 5, to: 80 };
const KEYS = { belt: 40, bag: 116, none: 240 } as const;

/** How hard the dummy is braked over the crumple way, for all three holds; the dot is the reader's own. */
export function TrickView({ crash, shown }: { crash: Crash; shown: CrashFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const colours = { belt: hue(BELT_HUE), bag: hue(BAG_HUE), none: hue(DUMMY_HUE) };
  const ways = Array.from({ length: TRICK_CM.to - TRICK_CM.from + 1 }, (_, k) => TRICK_CM.from + k);
  const curves = HOLDS.map((hold) => ({
    hold,
    hard: ways.map((cm) => figures({ ...crash, crumple_m: cm / 100, hold }).person_g),
  }));
  const most = Math.max(...curves.flatMap(({ hard }) => hard));
  const top = CHART.top + 14;
  const x = (cm: number) => CHART.left + (cm / TRICK_CM.to) * (CHART.right - CHART.left);
  const y = (g: number) => CHART.base - (g / (1.05 * most)) * (CHART.base - top);
  const whole = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.airbag.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Axes
        ticksX={upTo(TRICK_CM.to, 20).map((cm) => ({ at: x(cm), label: whole(cm) }))}
        ticksY={upTo(most, niceStep(most, 4)).map((g) => ({ at: y(g), label: whole(g) }))}
        nameX={t("experiments.airbag.chart.crumple")}
        nameY={t("experiments.airbag.chart.g")}
      />
      {curves.map(({ hold, hard }) => (
        <g key={hold}>
          <polyline
            points={hard.map((g, k) => `${x(ways[k]).toFixed(1)},${y(g).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={colours[hold]}
            strokeWidth={2.5}
            strokeDasharray={hold === "bag" ? "5 4" : undefined}
          />
          <rect x={KEYS[hold]} y={19} width={9} height={9} fill={colours[hold]} />
          <text x={KEYS[hold] + 13} y={27} fontSize={10} className="fill-current">
            {t(`experiments.airbag.play.holds.${hold}`)}
          </text>
        </g>
      ))}
      <circle
        cx={x(100 * crash.crumple_m)}
        cy={y(shown.person_g)}
        r={5}
        fill={colours[crash.hold]}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </svg>
  );
}
