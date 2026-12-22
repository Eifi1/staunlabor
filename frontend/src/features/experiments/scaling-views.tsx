/**
 * The drawings of "Why the elephant has thick legs": `AnimalView`, the mouse
 * grown to the animal's mass, always drawn the same size, its legs as thick for
 * their length as the build makes them and bent as its posture, red and cracked
 * where they break, the mouse beside it at the same scale and a gauge of the
 * load; `FireView`, Kleiber's table on logarithmic axes with the lines through
 * the mouse; `LoadView`, the trick's load over the mass for the four builds.
 *
 * Apart from `scaling-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `scaling-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/scaling.ts`).
 */

import { useTranslation } from "react-i18next";
import { formatDecade } from "@eifi1/ui-kit/chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BUILDS,
  KLEIBER_POWER,
  MOST_KG,
  MOUSE_KG,
  POSTURE_POWER,
  SURFACE_POWER,
  TABLE,
  UPRIGHT_KG,
  breakingKg,
  lineW,
  powerW,
  stressFactor,
  type Animal,
  type Build,
  type ScalingFigures,
} from "./simulate/scaling";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the bones, Kleiber's line, the surface law's, the mass's, and the four builds. */
const BONE_HUE = 0;
const KLEIBER_HUE = 2;
const SURFACE_HUE = 4;
const MASS_HUE = 5;
const BUILD_HUES: Record<Build, number> = { mouse: 1, needed: 3, bones: 0, upright: 2 };

/** A digit or three, as the value needs: 0.187, 3.39, 58.3, 1599. */
export const digitsFor = (v: number) => (v < 1 ? 3 : v < 10 ? 2 : v < 100 ? 1 : 0);

// ── the animal ───────────────────────────────────────────────────────────────

const SCENE = { width: 420, height: 280, ground: 226, hip: 140, knee: 184 };
/** The mouse's leg, px, and the thickest a drawn leg gets; the animal's place,
 *  right of the drawing's middle, and the least growth that shows the mouse. */
const LEG_PX = 8;
const ANIMAL_DX = 40;
const SHOWN_FROM = 3;
const THICKEST_PX = 84;
/** Where the hind and the front legs stand, and which way each bends crouched. */
const LEGS = [
  { x: 132, bend: 1, back: true },
  { x: 152, bend: 1, back: false },
  { x: 236, bend: -1, back: true },
  { x: 256, bend: -1, back: false },
] as const;
/** The posture's largest advantage: upright at 300 kg. */
const STRAIGHT = Math.log((UPRIGHT_KG / MOUSE_KG) ** POSTURE_POWER);
/** The gauge's span: the load from once to a hundred times the mouse's. */
const GAUGE = { left: 150, right: 404, y: 252, most: 100 };

function Legs({ shown, broken }: { shown: ScalingFigures; broken: boolean }) {
  const hue = useChartHue();
  const width = Math.min(THICKEST_PX, LEG_PX * shown.slender);
  const bend = 22 * (1 - Math.log(shown.posture) / STRAIGHT);
  const ink = broken ? "var(--danger)" : hue(BONE_HUE);
  return (
    <g strokeLinecap="butt" strokeLinejoin="round" fill="none" transform={`translate(${ANIMAL_DX} 0)`}>
      {LEGS.map((leg) => (
        <g key={leg.x} opacity={leg.back ? 0.55 : 1}>
          <polyline
            points={`${leg.x},${SCENE.hip} ${leg.x + leg.bend * bend},${SCENE.knee} ${leg.x},${SCENE.ground}`}
            stroke={ink}
            strokeWidth={width}
          />
          {broken && (
            <polyline
              points={`${leg.x + leg.bend * bend - 9},${SCENE.knee - 6} ${leg.x + leg.bend * bend - 2},${SCENE.knee + 2} ${leg.x + leg.bend * bend + 3},${SCENE.knee - 4} ${leg.x + leg.bend * bend + 10},${SCENE.knee + 5}`}
              stroke="var(--bg-surface)"
              strokeWidth={2.4}
            />
          )}
        </g>
      ))}
    </g>
  );
}

/** The mouse's outline at `scale` of the drawn animal's, its feet at `x` on the ground. */
function Body({ scale, x, fill }: { scale: number; x: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${SCENE.ground}) scale(${scale}) translate(-200 ${-SCENE.ground})`}>
      <path d="M 106 122 Q 60 150 34 118" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      <ellipse cx={196} cy={118} rx={94} ry={42} fill="var(--bg-surface)" />
      <ellipse cx={196} cy={118} rx={94} ry={42} fill={fill} fillOpacity={0.3} stroke="currentColor" />
      <circle cx={292} cy={78} r={13} fill="var(--bg-surface)" />
      <circle cx={292} cy={78} r={13} fill={fill} fillOpacity={0.3} stroke="currentColor" />
      <ellipse cx={304} cy={104} rx={30} ry={24} fill="var(--bg-surface)" />
      <ellipse cx={304} cy={104} rx={30} ry={24} fill={fill} fillOpacity={0.3} stroke="currentColor" />
      <circle cx={318} cy={98} r={2.6} className="fill-current" />
    </g>
  );
}

/** The load as a bar on a logarithmic scale, a tick where the bones break. */
function Gauge({ stress, safety }: { stress: number; safety: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xOf = (s: number) =>
    GAUGE.left + (GAUGE.right - GAUGE.left) * (Math.log(Math.min(Math.max(s, 1), GAUGE.most)) / Math.log(GAUGE.most));
  const broken = stress > safety;
  return (
    <g>
      <text x={10} y={GAUGE.y + 4} fontSize={10} className="fill-current">
        {t("experiments.scaling.scene.load", { s: formatNumber(stress, digitsFor(stress), locale) })}
      </text>
      <rect
        x={GAUGE.left}
        y={GAUGE.y - 5}
        width={GAUGE.right - GAUGE.left}
        height={10}
        rx={3}
        fill="none"
        stroke="currentColor"
      />
      <rect
        x={GAUGE.left}
        y={GAUGE.y - 5}
        width={xOf(stress) - GAUGE.left}
        height={10}
        rx={3}
        fill={broken ? "var(--danger)" : hue(BONE_HUE)}
      />
      <line
        x1={xOf(safety)}
        x2={xOf(safety)}
        y1={GAUGE.y - 10}
        y2={GAUGE.y + 10}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={xOf(safety)} y={GAUGE.y + 21} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.scaling.scene.breaks", { s: formatNumber(safety, 1, locale) })}
      </text>
    </g>
  );
}

/**
 * The animal from the side, the mouse grown to its mass and drawn the same
 * size whatever it weighs: its legs as thick for their length as the build
 * makes them, bent as the mouse runs or straight as the large ones stand, red
 * and cracked once their load is more than the mouse's safety; the mouse
 * itself on the left at the same scale.
 */
export function AnimalView({ animal, shown }: { animal: Animal; shown: ScalingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const fill = hue(BONE_HUE);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.scaling.view_animal")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={20} fontSize={14} className="fill-current">
        {t("experiments.scaling.scene.mass", { kg: formatNumber(animal.mass_kg, digitsFor(animal.mass_kg), locale) })}
      </text>
      <text x={10} y={36} fontSize={10} className="fill-current">
        {t("experiments.scaling.scene.length", { k: formatNumber(shown.length, 1, locale) })}
      </text>
      <Legs shown={shown} broken={shown.breaks} />
      <Body scale={1} x={200 + ANIMAL_DX} fill={fill} />
      {shown.length >= SHOWN_FROM && (
        <g>
          <Body scale={1 / shown.length} x={60} fill={fill} />
          <text x={60} y={SCENE.ground + 12} fontSize={9} textAnchor="middle" className="fill-current">
            {t("experiments.scaling.scene.mouse")}
          </text>
        </g>
      )}
      <line x1={0} x2={SCENE.width} y1={SCENE.ground} y2={SCENE.ground} stroke="currentColor" />
      <Gauge stress={shown.stress} safety={animal.safety} />
    </svg>
  );
}

// ── the logarithmic frames ───────────────────────────────────────────────────

const PLOT = { width: 420, height: 260, left: 46, right: 408, top: 14, foot: 222 };

interface LogFrame {
  xs: readonly [number, number];
  ys: readonly [number, number];
}

const scaleOf = (frame: LogFrame) => ({
  x: (v: number) =>
    PLOT.left + ((Math.log10(v) - frame.xs[0]) / (frame.xs[1] - frame.xs[0])) * (PLOT.right - PLOT.left),
  y: (v: number) => PLOT.foot - ((Math.log10(v) - frame.ys[0]) / (frame.ys[1] - frame.ys[0])) * (PLOT.foot - PLOT.top),
});

/** Decades on both axes, their labels and the axes' titles. */
function Axes({ frame, xTitle, yTitle }: { frame: LogFrame; xTitle: string; yTitle: string }) {
  const locale = useLocale();
  const { x, y } = scaleOf(frame);
  const decades = ([lo, hi]: readonly [number, number]) =>
    Array.from({ length: Math.floor(hi) - Math.ceil(lo) + 1 }, (_, i) => Math.ceil(lo) + i);
  return (
    <g>
      {decades(frame.xs).map((e) => (
        <g key={`x${e}`}>
          <line
            x1={x(10 ** e)}
            x2={x(10 ** e)}
            y1={PLOT.top}
            y2={PLOT.foot}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text
            x={x(10 ** e)}
            y={PLOT.foot + 12}
            fontSize={9}
            textAnchor={e === frame.xs[1] ? "end" : "middle"}
            className="fill-current"
          >
            {formatDecade(e, { locale })}
          </text>
        </g>
      ))}
      {decades(frame.ys).map((e) => (
        <g key={`y${e}`}>
          <line
            x1={PLOT.left}
            x2={PLOT.right}
            y1={y(10 ** e)}
            y2={y(10 ** e)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text x={PLOT.left - 4} y={y(10 ** e) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatDecade(e, { locale })}
          </text>
        </g>
      ))}
      <rect
        x={PLOT.left}
        y={PLOT.top}
        width={PLOT.right - PLOT.left}
        height={PLOT.foot - PLOT.top}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <text x={PLOT.right} y={PLOT.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {xTitle}
      </text>
      <text x={PLOT.left + 4} y={10} fontSize={9} className="fill-current">
        {yTitle}
      </text>
    </g>
  );
}

/** A line over the masses from `from` to `to` kg, sampled on a logarithmic grid. */
function curve(f: (kg: number) => number, frame: LogFrame, from: number, to: number, steps = 60): string {
  const { x, y } = scaleOf(frame);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const kg = from * (to / from) ** (i / steps);
    return `${i ? "L" : "M"}${x(kg).toFixed(1)} ${y(f(kg)).toFixed(1)}`;
  }).join(" ");
}

// ── Kleiber's fire ───────────────────────────────────────────────────────────

const FIRE: LogFrame = { xs: [-2, 4], ys: [-2, 5] };
/** A kilocalorie a day, in watts. */
const KCAL_DAY_W = 4184 / 86_400;

/**
 * Kleiber's table 2 on logarithmic axes: the 26 groups he fitted his line to as
 * dots, Benedict's elephant as a ring; the mouse's fire carried up by the 3/4
 * power, Kleiber's law, by the surface's 2/3 and by the mass itself; the
 * animal now on Kleiber's line.
 */
export function FireView({ animal, shown }: { animal: Animal; shown: ScalingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y } = scaleOf(FIRE);
  const c = (key: string, o?: Record<string, string>) => t(`experiments.scaling.chart.${key}`, o);
  const lines = [
    { power: 1, hue: MASS_HUE, dash: "2 3", label: c("mass") },
    { power: SURFACE_POWER, hue: SURFACE_HUE, dash: "6 4", label: c("surface") },
    { power: KLEIBER_POWER, hue: KLEIBER_HUE, dash: undefined, label: c("kleiber") },
  ];
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.scaling.view_fire")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes frame={FIRE} xTitle={c("axis_kg")} yTitle={c("axis_w")} />
      {lines.map((l) => (
        <path
          key={l.power}
          d={curve((kg) => lineW(kg, l.power), FIRE, MOUSE_KG, MOST_KG)}
          fill="none"
          stroke={hue(l.hue)}
          strokeWidth={l.dash ? 1.4 : 2.2}
          strokeDasharray={l.dash}
        />
      ))}
      {TABLE.map(([name, kg, kcal, used], i) =>
        used ? (
          <circle key={i} cx={x(kg)} cy={y(kcal * KCAL_DAY_W)} r={2.6} className="fill-current" />
        ) : (
          <g key={i}>
            <circle cx={x(kg)} cy={y(kcal * KCAL_DAY_W)} r={4} fill="none" stroke="currentColor" strokeWidth={1.4} />
            <text x={x(kg)} y={y(kcal * KCAL_DAY_W) - 8} fontSize={9} textAnchor="middle" className="fill-current">
              {t(`experiments.scaling.animals.${name}`)}
            </text>
          </g>
        ),
      )}
      <circle
        cx={x(animal.mass_kg)}
        cy={y(powerW(animal.mass_kg))}
        r={6}
        fill="none"
        stroke={hue(KLEIBER_HUE)}
        strokeWidth={2.4}
      />
      <text x={PLOT.right - 6} y={PLOT.foot - 8} fontSize={10} textAnchor="end" fill={hue(KLEIBER_HUE)}>
        {c("now", { w: formatNumber(shown.power_w, digitsFor(shown.power_w), locale) })}
      </text>
      {lines.map((l, i) => (
        <g key={l.power} transform={`translate(${PLOT.left + 8} ${PLOT.top + 12 + 13 * i})`}>
          <line x1={0} x2={18} y1={-3} y2={-3} stroke={hue(l.hue)} strokeWidth={2} strokeDasharray={l.dash} />
          <text x={22} y={0} fontSize={9} className="fill-current">
            {l.label}
          </text>
        </g>
      ))}
    </svg>
  );
}

// ── the trick: the load over the mass ────────────────────────────────────────

const LOAD: LogFrame = { xs: [-2, 4], ys: [-0.3, 2] };

/**
 * The load on a leg bone, running, against the mouse's, over the mass, for
 * each build: a straight line of slope 1/3 built like the mouse, 0.272 with the
 * measured bones, almost flat upright up to 300 kg and rising again past it,
 * flat as thick as needed; the safety as a dashed line, each build's breaking
 * mass a dot on it.
 */
export function LoadView({ animal }: { animal: Animal }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y } = scaleOf(LOAD);
  const k = (key: string, o?: Record<string, string>) => t(`experiments.scaling.trick.${key}`, o);
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.scaling.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes frame={LOAD} xTitle={k("axis_kg")} yTitle={k("axis_load")} />
      <line
        x1={PLOT.left}
        x2={PLOT.right}
        y1={y(animal.safety)}
        y2={y(animal.safety)}
        stroke="var(--danger)"
        strokeWidth={1.4}
        strokeDasharray="6 4"
      />
      <text x={PLOT.right - 4} y={y(animal.safety) - 4} fontSize={9} textAnchor="end" className="fill-current">
        {k("breaks", { s: formatNumber(animal.safety, 1, locale) })}
      </text>
      {BUILDS.map((build, i) => {
        const at = breakingKg(build, animal.safety);
        return (
          <g key={build}>
            <path
              d={curve((kg) => stressFactor(kg, build), LOAD, MOUSE_KG, MOST_KG, 120)}
              fill="none"
              stroke={hue(BUILD_HUES[build])}
              strokeWidth={build === animal.build ? 3 : 1.6}
            />
            {at !== null && <circle cx={x(at)} cy={y(animal.safety)} r={3.5} fill={hue(BUILD_HUES[build])} />}
            <g transform={`translate(${PLOT.left + 8} ${PLOT.top + 12 + 13 * i})`}>
              <line x1={0} x2={18} y1={-3} y2={-3} stroke={hue(BUILD_HUES[build])} strokeWidth={2.4} />
              <text x={22} y={0} fontSize={9} className="fill-current">
                {t(`experiments.scaling.play.builds.${build}`)}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
