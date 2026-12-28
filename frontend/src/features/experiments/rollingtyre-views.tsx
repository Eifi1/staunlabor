/**
 * The drawings of the page on what rolls on: `SceneView`, `SpeedChart`, `WaysChart`, and `wayText`, a way in metres or kilometres.
 * The page holds the state and the play, `rollingtyre-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/rollingtyre.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { at, figures, type Moment, type RollingtyreFigures, type Setup, type Wheels } from "./simulate/rollingtyre";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues of the two vehicles. */
const CAR_HUE = 1;
const TRAIN_HUE = 0;
/** Between a number and its unit. */
const HARD = "\u00a0";

/** A way as the page writes it: metres below a kilometre, kilometres from there on. */
export function wayText(metres: number, locale: string): string {
  return Math.round(metres) < 1000
    ? `${formatNumber(metres, 0, locale)}${HARD}m`
    : `${formatNumber(metres / 1000, 2, locale)}${HARD}km`;
}

/** An axis for ways up to `most` metres: its end, its ticks, and whether it is read in kilometres. */
function wayAxis(most: number) {
  const rough = most / 4;
  const ten = 10 ** Math.floor(Math.log10(rough));
  const step = ten * ([1, 2, 2.5, 5].find((k) => k * ten >= rough) ?? 10);
  const count = Math.ceil(most / step);
  return {
    end: count * step,
    ticks: Array.from({ length: count + 1 }, (_, i) => i * step),
    inKm: count * step >= 2000,
  };
}

/** The number at a tick, with as many digits as the step needs. */
function tickText(metres: number, step: number, inKm: boolean, locale: string): string {
  const by = inKm ? 1000 : 1;
  const digits = [0, 1, 2].find((d) => Math.abs((step / by) * 10 ** d - Math.round((step / by) * 10 ** d)) < 1e-9) ?? 2;
  return formatNumber(metres / by, digits, locale);
}

/** The scene in its own units: where the noses stand at the start and where the axis ends, the two grounds, the axis. */
const SCENE = { width: 480, height: 232, from: 116, to: 462, car: 76, train: 160, axis: 186 } as const;
const TEXT = { fontSize: 13, className: "fill-current" } as const;

/** What the vehicle runs on: a road for tyres, a rail on its sleepers for steel wheels. */
function Ground({ y, wheels }: { y: number; wheels: Wheels }) {
  if (wheels === "tyres") {
    return <rect x={8} y={y} width={SCENE.width - 16} height={7} fill="currentColor" opacity={0.35} />;
  }
  return (
    <g stroke="currentColor">
      <line x1={8} y1={y + 1} x2={SCENE.width - 8} y2={y + 1} strokeWidth={2} />
      {Array.from({ length: 39 }, (_, i) => (
        <line key={i} x1={14 + i * 12} y1={y + 4.5} x2={19 + i * 12} y2={y + 4.5} strokeWidth={4} opacity={0.35} />
      ))}
    </g>
  );
}

/** A wheel on the ground: a thick black tyre, or a thin steel rim. */
function Wheel({ x, r, wheels }: { x: number; r: number; wheels: Wheels }) {
  const thick = wheels === "tyres" ? 3 : 1.5;
  return (
    <circle cx={x} cy={-r} r={r - thick / 2} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={thick} />
  );
}

/** The car, its nose at naught, its wheels on the ground, driving to the right. */
function Car({ wheels, fill }: { wheels: Wheels; fill: string }) {
  return (
    <g>
      <path
        d="M-42 -5 L-42 -13 L-34 -15 L-28 -23 L-14 -23 L-7 -15 L-1 -13 L0 -5 Z"
        fill={fill}
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <path d="M-31 -15 L-26 -21 L-15.5 -21 L-10.5 -15 Z" fill="var(--bg-surface-2)" opacity={0.8} />
      <Wheel x={-33} r={5} wheels={wheels} />
      <Wheel x={-9} r={5} wheels={wheels} />
    </g>
  );
}

/** The train, its nose at naught: the head and one coach of its six. */
function Train({ wheels, fill }: { wheels: Wheels; fill: string }) {
  return (
    <g>
      <path d="M-52 -6 L-52 -28 L-18 -28 Q-6 -27 0 -11 L0 -6 Z" fill={fill} stroke="currentColor" strokeWidth={1.2} />
      <rect x={-105} y={-28} width={51} height={22} fill={fill} stroke="currentColor" strokeWidth={1.2} />
      {[-100, -88, -76, -64, -47, -35].map((x) => (
        <rect key={x} x={x} y={-23} width={7} height={7} fill="var(--bg-surface-2)" opacity={0.8} />
      ))}
      <path d="M-20 -23 L-16 -23 Q-10 -22 -7 -16 L-20 -16 Z" fill="var(--bg-surface-2)" opacity={0.8} />
      {[-97, -86, -71, -60, -45, -34, -19, -8].map((x) => (
        <Wheel key={x} x={x} r={4} wheels={wheels} />
      ))}
    </g>
  );
}

/** One lane: who rolls on what, how fast and how far, the ground, the way rolled so far, and the vehicle. */
function Lane(props: {
  y: number;
  name: string;
  says: string;
  wheels: Wheels;
  nose: number;
  hue: string;
  children: ReactNode;
}) {
  const { y, name, says, wheels, nose, hue, children } = props;
  return (
    <g>
      {/* On the drawing's ground: the dashed line of the start runs behind the longer names. */}
      <text
        x={10}
        y={y - 46}
        fontWeight={700}
        {...TEXT}
        stroke="var(--bg-surface-2)"
        strokeWidth={6}
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {name}
      </text>
      <text x={SCENE.width - 10} y={y - 46} textAnchor="end" {...TEXT}>
        {says}
      </text>
      <Ground y={y} wheels={wheels} />
      {nose > SCENE.from && <line x1={SCENE.from} y1={y + 11} x2={nose} y2={y + 11} stroke={hue} strokeWidth={4} />}
      <g transform={`translate(${nose.toFixed(2)} ${y})`}>{children}</g>
    </g>
  );
}

/**
 * The car on its lane and the train on its own, let go beside each other: `now` is where they are, null before it.
 */
export function SceneView({ setup, now }: { setup: Setup; now: Moment | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(setup);
  const { end, ticks, inKm } = wayAxis(Math.max(shown.car.metres, shown.train.metres));
  const x = (metres: number) => SCENE.from + (metres / end) * (SCENE.to - SCENE.from);
  const word = (key: string) => t(`experiments.rollingtyre.scene.${key}`);
  const here = now ?? { car_m: 0, car_km_h: setup.speed_km_h, train_m: 0, train_km_h: setup.speed_km_h };
  const says = (speed: number, way: number) =>
    `${speed > 0 ? `${formatNumber(speed, 1, locale)}${HARD}km/h` : word("stands")} · ${wayText(way, locale)}`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.rollingtyre.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={SCENE.from}
        y1={SCENE.car - 34}
        x2={SCENE.from}
        y2={SCENE.axis}
        stroke="currentColor"
        strokeDasharray="3 4"
        opacity={0.6}
      />
      <Lane
        y={SCENE.car}
        name={word(`car_${setup.car_wheels}`)}
        says={says(here.car_km_h, here.car_m)}
        wheels={setup.car_wheels}
        nose={x(here.car_m)}
        hue={hue(CAR_HUE)}
      >
        <Car wheels={setup.car_wheels} fill={hue(CAR_HUE)} />
      </Lane>
      <Lane
        y={SCENE.train}
        name={word(`train_${setup.train_wheels}`)}
        says={says(here.train_km_h, here.train_m)}
        wheels={setup.train_wheels}
        nose={x(here.train_m)}
        hue={hue(TRAIN_HUE)}
      >
        <Train wheels={setup.train_wheels} fill={hue(TRAIN_HUE)} />
      </Lane>
      <line x1={SCENE.from} y1={SCENE.axis} x2={SCENE.to} y2={SCENE.axis} stroke="currentColor" />
      {ticks.map((v) => (
        <g key={v}>
          <line x1={x(v)} y1={SCENE.axis} x2={x(v)} y2={SCENE.axis + 5} stroke="currentColor" />
          <text x={x(v)} y={SCENE.axis + 18} textAnchor="middle" {...TEXT}>
            {tickText(v, ticks[1], inKm, locale)}
          </text>
        </g>
      ))}
      <text x={SCENE.to} y={SCENE.axis + 36} textAnchor="end" {...TEXT}>
        {`${word("way")} (${inKm ? "km" : "m"})`}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 340, height: 226, left: 34, right: 322, top: 26, base: 158 } as const;
const LABEL = { fontSize: 11, className: "fill-current" } as const;
/** How many moments of each roll its curve is drawn through. */
const MOMENTS = 48;

/** How fast each still is after which way, from letting go to standing, with a dot where it is now. */
export function SpeedChart({ setup, now }: { setup: Setup; now: Moment | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(setup);
  const word = (key: string) => t(`experiments.rollingtyre.${key}`);
  const { end, ticks, inKm } = wayAxis(Math.max(shown.car.metres, shown.train.metres));
  const x = (metres: number) => CHART.left + (metres / end) * (CHART.right - CHART.left);
  const y = (speed: number) => CHART.base - (speed / setup.speed_km_h) * (CHART.base - CHART.top);
  const start: Moment = { car_m: 0, car_km_h: setup.speed_km_h, train_m: 0, train_km_h: setup.speed_km_h };
  const here = now ?? start;
  const moments = (seconds: number) =>
    Array.from({ length: MOMENTS + 1 }, (_, i) => at(setup, (i / MOMENTS) * seconds));
  const curves = [
    {
      key: "car",
      wheels: setup.car_wheels,
      stroke: hue(CAR_HUE),
      points: moments(shown.car.seconds).map((m) => [m.car_m, m.car_km_h] as const),
      dot: [here.car_m, here.car_km_h] as const,
    },
    {
      key: "train",
      wheels: setup.train_wheels,
      stroke: hue(TRAIN_HUE),
      points: moments(shown.train.seconds).map((m) => [m.train_m, m.train_km_h] as const),
      dot: [here.train_m, here.train_km_h] as const,
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={word("view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {curves.map(({ key, wheels, stroke, points, dot }, k) => (
        <g key={key}>
          <polyline
            points={points.map(([way, speed]) => `${x(way).toFixed(1)},${y(speed).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={stroke}
            strokeWidth={2.5}
          />
          <circle cx={x(dot[0])} cy={y(dot[1])} r={4.5} fill={stroke} stroke="var(--bg-surface-2)" />
          <line x1={10} y1={202 + k * 15} x2={28} y2={202 + k * 15} stroke={stroke} strokeWidth={2.5} />
          <text x={34} y={206 + k * 15} {...LABEL}>
            {word(`scene.${key}_${wheels}`)}
          </text>
        </g>
      ))}
      {[0, setup.speed_km_h / 2, setup.speed_km_h].map((speed) => (
        <text key={speed} x={CHART.left - 5} y={y(speed) + 4} textAnchor="end" {...LABEL}>
          {formatNumber(speed, Number.isInteger(speed) ? 0 : 1, locale)}
        </text>
      ))}
      {ticks.map((v) => (
        <text key={v} x={x(v)} y={CHART.base + 14} textAnchor="middle" {...LABEL}>
          {tickText(v, ticks[1], inKm, locale)}
        </text>
      ))}
      <text x={6} y={14} {...LABEL}>
        {word("chart.speed")}
      </text>
      <text x={CHART.right} y={CHART.base + 29} textAnchor="end" {...LABEL}>
        {`${word("scene.way")} (${inKm ? "km" : "m"})`}
      </text>
    </svg>
  );
}

/** The four ways: either vehicle on either wheels, from the page's start. */
export function WaysChart({ shown }: { shown: RollingtyreFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = [
    { key: "car_tyres", metres: shown.car_tyres_m, fill: hue(CAR_HUE) },
    { key: "train_tyres", metres: shown.train_tyres_m, fill: hue(TRAIN_HUE) },
    { key: "car_steel", metres: shown.car_steel_m, fill: hue(CAR_HUE) },
    { key: "train_steel", metres: shown.train_steel_m, fill: hue(TRAIN_HUE) },
  ];
  const most = Math.max(...rows.map(({ metres }) => metres));
  return (
    <svg
      viewBox="0 0 340 172"
      role="img"
      aria-label={t("experiments.rollingtyre.view_ways")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map(({ key, metres, fill }, k) => (
        <g key={key} transform={`translate(12 ${22 + k * 40})`}>
          <text x={0} y={0} {...LABEL}>
            {t(`experiments.rollingtyre.scene.${key}`)}
          </text>
          <rect x={0} y={6} width={(metres / most) * 250} height={13} fill={fill} opacity={0.85} />
          <text x={(metres / most) * 250 + 6} y={17} fontWeight={700} {...LABEL}>
            {wayText(metres, locale)}
          </text>
        </g>
      ))}
    </svg>
  );
}
