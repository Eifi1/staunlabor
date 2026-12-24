/**
 * The drawings of scale in the kettle, stone in the cave: `SceneView` (the hill cut
 * open, the drop's one way down and its two ends, a litre's stone as bars) and
 * `TrickView` (the stone over the carbon dioxide, in the ground and in the kettle).
 *
 * Apart from `limescale-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `limescale-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/limescale.ts`); how thick a crust or a cone of stone is drawn is this
 * file's, and no scale.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { OUTSIDE_PERCENT, saturated, type LimescaleFigures, type Way } from "./simulate/limescale";
import { STAGE, VIEW_FRAME } from "./stage";

const SCENE = { width: 400, height: 310 };
const WATER = "rgb(66 133 214)";
const STONE = "rgb(196 160 98)";
const EARTH = "rgb(122 82 48)";
/** The hill's edge from its top round to the valley. */
const HILL = "M0,62 H176 C206,62 212,96 216,132 L226,272 H400 V310 H0 Z";
const SOIL = { top: 62, most: 24, right: 212 };
const CAVE = { x: 104, y: 216, rx: 86, ry: 54, drip: 66 };
const TAP = { x: 306, y: 142, out: 152 };
const KETTLE = { left: 256, right: 356, top: 184, base: 262, water: 204 };
const FORK = { x: 150, y: 134 };
const BARS = { left: 238, right: 390, top: 12, step: 29 };
/** A bar's whole width, mg/L: more than the page's sliders reach. */
const FULL_MG = 480;
/** The journey's stations, as parts of the whole: on the soil, through it, at the fork, down. */
const ON_SOIL = 0.18;
const IN_ROCK = 0.36;
const AT_FORK = 0.64;
const DOWN = 0.9;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const part = (v: number, from: number, to: number) => clamp01((v - from) / (to - from));
const between = (a: number, b: number, k: number) => a + (b - a) * k;

/** How thick the soil is drawn: naught on bare rock, by the powers of ten its air is richer. */
const soilDepth = (percent: number) =>
  SOIL.most * clamp01(Math.log10(percent / OUTSIDE_PERCENT) / Math.log10(5 / OUTSIDE_PERCENT));

/** A way through several points, at `k` of its length. */
function along(points: readonly (readonly [number, number])[], k: number): [number, number] {
  const legs = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let left = k * legs.reduce((sum, leg) => sum + leg, 0);
  for (const [i, leg] of legs.entries()) {
    if (left <= leg) {
      const share = leg ? left / leg : 0;
      return [between(points[i][0], points[i + 1][0], share), between(points[i][1], points[i + 1][1], share)];
    }
    left -= leg;
  }
  const [x, y] = points[points.length - 1];
  return [x, y];
}

/** How long the cone on the cave's roof and floor is drawn, and how thick the kettle's crust. */
const coneOf = (shown: LimescaleFigures) => (shown.cave_leaves_mg_l < 0.5 ? 0 : 10 + shown.cave_leaves_mg_l / 12);
const crustOf = (shown: LimescaleFigures) => 2 + shown.kettle_leaves_mg_l / 30;

/** A drop, pointed at its top. */
function Drop({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x},${y - 9} C${x + 2},${y - 4} ${x + 6},${y - 1} ${x + 6},${y + 3} A6,6 0 1 1 ${x - 6},${y + 3} C${x - 6},${y - 1} ${x - 2},${y - 4} ${x},${y - 9} Z`}
      fill={WATER}
      stroke="currentColor"
      strokeWidth={0.8}
    />
  );
}

/** The drop on its way: one down to the fork, two from there; carbon dioxide in, and out again below. */
function Drops({ progress, cone }: { progress: number; cone: number }) {
  if (progress >= 1) return null;
  if (progress < AT_FORK) {
    const y =
      progress < ON_SOIL
        ? between(30, SOIL.top, part(progress, 0, ON_SOIL))
        : between(SOIL.top, FORK.y, part(progress, ON_SOIL, AT_FORK));
    const inSoil = progress > ON_SOIL && progress < IN_ROCK;
    return (
      <g>
        {inSoil &&
          [-16, 14, -11].map((dx, i) => (
            <circle key={dx} cx={FORK.x + dx * (1 - part(progress, ON_SOIL, IN_ROCK))} cy={y + 5 * i - 6} r={2.2} />
          ))}
        <Drop x={FORK.x} y={y} />
      </g>
    );
  }
  const roof = CAVE.y - CAVE.ry + 6 + cone;
  const floor = CAVE.y + CAVE.ry - 6 - cone;
  const cave: [number, number] =
    progress < DOWN
      ? along(
          [
            [FORK.x, FORK.y],
            [CAVE.drip, CAVE.y - CAVE.ry],
            [CAVE.drip, roof],
          ],
          part(progress, AT_FORK, DOWN),
        )
      : [CAVE.drip, between(roof, floor, part(progress, DOWN, 1) ** 2)];
  const kettle: [number, number] =
    progress < DOWN
      ? along(
          [
            [FORK.x, FORK.y],
            [216, TAP.y],
            [TAP.x, TAP.y],
            [TAP.x, TAP.out],
          ],
          part(progress, AT_FORK, DOWN),
        )
      : [TAP.x, between(TAP.out, KETTLE.water, part(progress, DOWN, 1) ** 2)];
  return (
    <g>
      <Drop x={cave[0]} y={cave[1]} />
      <Drop x={kettle[0]} y={kettle[1]} />
    </g>
  );
}

/** The hill: soil as thick as its air is rich, the rock, the cave in it with its two cones. */
function Hill({ way, shown }: { way: Way; shown: LimescaleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.limescale.scene.${key}`, o);
  const percent = (v: number) => formatNumber(v, v < 0.095 ? 3 : v < 0.995 ? 2 : 1, locale);
  const depth = soilDepth(way.soil_percent);
  const shoulder = useId();
  const bare = depth < 1;
  const { x, y, rx, ry, drip } = CAVE;
  const cone = coneOf(shown);
  const wall = Math.sqrt(1 - ((drip - x) / rx) ** 2) * ry;
  return (
    <g>
      <path d={HILL} fill={STONE} fillOpacity={0.32} stroke="currentColor" strokeWidth={1.2} />
      {/* The soil ends at the hill's round shoulder. */}
      <clipPath id={shoulder}>
        <path d={HILL} />
      </clipPath>
      {!bare && (
        <rect
          x={0}
          y={SOIL.top}
          width={SOIL.right}
          height={depth}
          fill={EARTH}
          fillOpacity={0.45}
          clipPath={`url(#${shoulder})`}
          data-testid="soil"
        />
      )}
      <text x={8} y={SOIL.top - 7} fontSize={11} className="fill-current">
        {bare ? s("bare") : s("soil", { n: percent(way.soil_percent) })}
      </text>
      <text x={8} y={110} fontSize={11} className="fill-current">
        {s("rock", { t: formatNumber(way.ground_c, 0, locale) })}
      </text>
      <path
        d={`M${FORK.x},${SOIL.top + depth} V${FORK.y} L${drip},${y - wall} M${FORK.x},${FORK.y} L216,${TAP.y}`}
        fill="none"
        stroke={WATER}
        strokeWidth={2}
        strokeOpacity={0.6}
      />
      <ellipse cx={x} cy={y} rx={rx} ry={ry} className="fill-surface" stroke="currentColor" strokeWidth={1.2} />
      {cone > 0 && (
        <g fill={STONE} stroke="currentColor" strokeWidth={0.8} data-testid="cones">
          <path d={`M${drip - 7},${y - wall - 1} L${drip},${y - wall + cone} L${drip + 7},${y - wall - 1} Z`} />
          <path
            d={`M${drip - 9},${y + wall + 1} Q${drip - 7},${y + wall - cone} ${drip},${y + wall - cone} Q${drip + 7},${y + wall - cone} ${drip + 9},${y + wall + 1} Z`}
          />
        </g>
      )}
      <text x={x + 32} y={y - 22} fontSize={11} textAnchor="middle" className="fill-current">
        {s("cave", { n: percent(way.cave_percent) })}
      </text>
      <text x={x + 32} y={y + 2} fontSize={11} textAnchor="middle" className="fill-current">
        {s("leaves")}
      </text>
      <text x={x + 32} y={y + 18} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.cave_leaves_mg_l, 0, locale)} mg/L`}
      </text>
    </g>
  );
}

/** The tap out of the hill and the glass kettle under it, its crust and its warmth. */
function Kettle({ way, shown }: { way: Way; shown: LimescaleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base, water } = KETTLE;
  const middle = (left + right) / 2;
  const crust = crustOf(shown);
  return (
    <g>
      <path
        d={`M216,${TAP.y} H${TAP.x} V${TAP.out}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={7}
        strokeLinejoin="round"
      />
      <path d={`M216,${TAP.y} H${TAP.x} V${TAP.out}`} fill="none" stroke={WATER} strokeWidth={2.5} />
      <rect x={left + 1} y={water} width={right - left - 2} height={base - water} fill={WATER} fillOpacity={0.25} />
      <rect
        x={left + 1}
        y={base - crust}
        width={right - left - 2}
        height={crust}
        fill={STONE}
        stroke="currentColor"
        strokeWidth={0.6}
        data-testid="crust"
      />
      <path
        d={`M${left - 6},${top + 4} L${left},${top + 12} V${base} H${right} V${top} M${right},${top + 14} C${right + 24},${top + 14} ${right + 24},${base - 12} ${right},${base - 12}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
      />
      <rect x={left - 4} y={base + 1} width={right - left + 8} height={8} rx={3} className="fill-current" />
      <text x={middle} y={water + 19} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(way.kettle_c, 0, locale)} °C`}
      </text>
      <text x={middle} y={base + 24} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.limescale.scene.leaves")}
      </text>
      <text x={middle} y={base + 40} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.kettle_leaves_mg_l, 0, locale)} mg/L`}
      </text>
    </g>
  );
}

/** The stone dissolved in a litre: in the rock, and what the cave's and the kettle's water keeps of it. */
function Bars({ shown, progress }: { shown: LimescaleFigures; progress: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const inRock = shown.rock_mg_l * part(progress, IN_ROCK, AT_FORK);
  const end = part(progress, DOWN, 1);
  const rows = [
    { key: "in_rock", mg: inRock, hue: 0 },
    { key: "in_cave", mg: between(inRock, Math.min(shown.rock_mg_l, shown.cave_keeps_mg_l), end), hue: 1 },
    { key: "in_kettle", mg: between(inRock, Math.min(shown.rock_mg_l, shown.kettle_keeps_mg_l), end), hue: 2 },
  ];
  const { left, right, top, step } = BARS;
  return (
    <g>
      {rows.map(({ key, mg, hue: index }, i) => (
        <g key={key}>
          <text x={left} y={top + i * step + 9} fontSize={11} className="fill-current">
            {t(`experiments.limescale.scene.${key}`)}
          </text>
          <text
            x={right}
            y={top + i * step + 9}
            fontSize={11}
            fontWeight={600}
            textAnchor="end"
            className="fill-current"
          >
            {`${formatNumber(mg, 0, locale)} mg/L`}
          </text>
          <rect
            x={left}
            y={top + i * step + 13}
            width={right - left}
            height={7}
            className="fill-current"
            fillOpacity={0.12}
          />
          <rect
            x={left}
            y={top + i * step + 13}
            width={(right - left) * clamp01(mg / FULL_MG)}
            height={7}
            fill={hue(index)}
            data-testid={key}
          />
        </g>
      ))}
    </g>
  );
}

/**
 * The hill cut open: a cloud, the soil, the rock, the drop's way to the cave on the
 * left and through the tap into the kettle on the right (`progress` of it, 1: arrived),
 * and three bars, the stone in a litre before and after.
 */
export function SceneView({ way, shown, progress = 1 }: { way: Way; shown: LimescaleFigures; progress?: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.limescale.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d="M128,32 a9,9 0 0 1 2,-18 a14,14 0 0 1 26,-5 a11,11 0 0 1 18,9 a7,7 0 0 1 -2,14 Z"
        className="fill-surface"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <Hill way={way} shown={shown} />
      <Kettle way={way} shown={shown} />
      <Bars shown={shown} progress={progress} />
      <Drops progress={progress} cone={coneOf(shown)} />
    </svg>
  );
}

/** The axis lies `below` the naught, so that the kettle's name has room under its curve. */
const PLOT = { width: 380, height: 270, left: 46, right: 368, top: 26, foot: 222, below: 18, most: 600 };
/** The chart's carbon dioxide, %, and its marks. */
const LEAST = OUTSIDE_PERCENT;
const MOST = 10;
const MARKS = [OUTSIDE_PERCENT, 0.1, 0.25, 1, 2, 10] as const;
const STEPS = 40;

/**
 * The trick: the stone a litre holds over the carbon dioxide in the air it stands
 * under, at the ground's temperature and at the kettle's, with the drop's three
 * places on them and its two ways down.
 */
export function TrickView({ way, shown }: { way: Way; shown: LimescaleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot, below, most } = PLOT;
  const xOf = (percent: number) => left + (Math.log(percent / LEAST) / Math.log(MOST / LEAST)) * (right - left);
  const yOf = (mg: number) => foot - below - (mg / most) * (foot - below - top);
  const curve = (celsius: number) =>
    Array.from({ length: STEPS + 1 }, (_, i) => {
      // The last step past ten by a last bit would leave the engine's bounds.
      const percent = Math.min(MOST, LEAST * (MOST / LEAST) ** (i / STEPS));
      return `${xOf(percent).toFixed(1)},${yOf(saturated(percent, celsius).stone_mg_l).toFixed(1)}`;
    }).join(" ");
  const tr = (key: string, o?: Record<string, string>) => t(`experiments.limescale.trick.${key}`, o);
  const soil: [number, number] = [xOf(way.soil_percent), yOf(shown.rock_mg_l)];
  const cave: [number, number] = [xOf(way.cave_percent), yOf(shown.cave_keeps_mg_l)];
  const kettle: [number, number] = [xOf(OUTSIDE_PERCENT), yOf(shown.kettle_keeps_mg_l)];
  const degrees = (celsius: number) => ({ t: formatNumber(celsius, 0, locale) });
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.limescale.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {[0, 200, 400, 600].map((mg) => (
        <g key={mg}>
          <line x1={left} y1={yOf(mg)} x2={right} y2={yOf(mg)} stroke="currentColor" strokeOpacity={0.13} />
          <text x={left - 6} y={yOf(mg) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {mg}
          </text>
        </g>
      ))}
      <text x={left - 6} y={top - 11} fontSize={10} className="fill-current">
        {tr("stone")}
      </text>
      {MARKS.map((percent) => (
        <g key={percent}>
          <line x1={xOf(percent)} y1={foot} x2={xOf(percent)} y2={foot + 4} stroke="currentColor" />
          <text x={xOf(percent)} y={foot + 15} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(percent, percent === OUTSIDE_PERCENT ? 3 : percent < 0.2 ? 1 : percent < 1 ? 2 : 0, locale)}
          </text>
        </g>
      ))}
      <text x={right} y={foot + 32} fontSize={10} textAnchor="end" className="fill-current">
        {tr("axis")}
      </text>
      <polyline points={curve(way.ground_c)} fill="none" stroke={hue(0)} strokeWidth={2.4} />
      <polyline points={curve(way.kettle_c)} fill="none" stroke={hue(2)} strokeWidth={2.4} />
      <text x={xOf(4.6)} y={yOf(425)} fontSize={11} textAnchor="end" fill={hue(0)}>
        {tr("ground", degrees(way.ground_c))}
      </text>
      <text x={right - 2} y={yOf(38)} fontSize={11} textAnchor="end" fill={hue(2)}>
        {tr("kettle_curve", degrees(way.kettle_c))}
      </text>
      <line
        x1={soil[0]}
        y1={soil[1]}
        x2={kettle[0]}
        y2={kettle[1]}
        stroke="currentColor"
        strokeDasharray="4 4"
        strokeOpacity={0.7}
      />
      {[soil, cave, kettle].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={5} fill={hue(i)} stroke="currentColor" strokeWidth={1.2} />
      ))}
      <text x={soil[0] - 9} y={soil[1] - 7} fontSize={11} fontWeight={600} textAnchor="end" className="fill-current">
        {tr("at_soil", { n: formatNumber(shown.rock_mg_l, 0, locale) })}
      </text>
      <text x={cave[0]} y={cave[1] - 12} fontSize={11} fontWeight={600} textAnchor="middle" className="fill-current">
        {tr("at_cave", { n: formatNumber(shown.cave_keeps_mg_l, 0, locale) })}
      </text>
      <text x={kettle[0] + 8} y={foot - 5} fontSize={11} fontWeight={600} className="fill-current">
        {tr("at_kettle", { n: formatNumber(shown.kettle_keeps_mg_l, 0, locale) })}
      </text>
    </svg>
  );
}
