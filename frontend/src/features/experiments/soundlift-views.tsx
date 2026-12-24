/**
 * The drawings of "The tone that carries a drop": `SceneView` (the levitator to
 * scale and the drop under a magnifier, the air rushing round it), `WindowChart`
 * (too soft and too loud over the drop's size) and `TrickView` (the drop's shape
 * over the level, up to where it gives way).
 *
 * `soundlift-page.tsx` holds the state and the play, `soundlift-sections.tsx` the
 * text below it. The levels and the shapes drawn are the port's
 * (`simulate/soundlift.ts`); the air's lines round the drop are a sketch, the flow
 * round a sphere squeezed as the drop is, and the caption says so.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  aspect,
  BOND_BURST,
  bondAt,
  figures,
  levelAt,
  W_BURST,
  wavenumber,
  type Setup,
  type SoundDropFigures,
} from "./simulate/soundlift";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene: the levitator's column (40 mm between its loudspeakers), and the magnifier's circle. */
const SCENE = { width: 560, height: 300, left: 24, right: 140, top: 46, foot: 270, cx: 350, cy: 154, lens: 124 };
const GAP_MM = 40;
const COLUMN_X = (SCENE.left + SCENE.right) / 2;
const COLUMN_PER_MM = (SCENE.foot - SCENE.top) / GAP_MM;
/** The magnifier's units for a millimetre: the widest drop of the slider and its arrows stay in the circle. */
const LENS_PER_MM = 34;
/** How far under the node a falling drop is drawn in the magnifier; the air's lines begin so much higher up. */
const FALLEN = 62;
/** The air's lines: how far from the axis they run far off, and how far to and fro their dashes swing. */
const LINES = [10, 34, 60, 88];
const SWING = 16;
const AIR_HUE = 2;
const DROP_HUE = 4;
const BURST_HUE = 1;

const pair = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** The heights of the pressure's nodes over the column's middle, mm: a quarter wavelength, then every half. */
function nodesMm(): number[] {
  const half = (1000 * Math.PI) / wavenumber();
  const most = Math.floor(GAP_MM / 2 / half - 0.5);
  return Array.from({ length: 2 * most + 2 }, (_, n) => (n - most - 0.5) * half);
}

/** One line of the air round a drop `wide` by `high` (half widths), `off` from the axis far away: where the
 *  sphere's stream function keeps its value, `x²(1 − 1/r³) = off²` in the drop's own measure. */
function airLine(off: number, wide: number, high: number): string {
  const goal = (off / wide) ** 2;
  const out: string[] = [];
  for (let y = -SCENE.lens - FALLEN; y <= SCENE.lens; y += 4) {
    const v = y / high;
    let [low, far] = [Math.sqrt(Math.max(0, 1 - v * v)), Math.sqrt(goal) + 2];
    for (let n = 0; n < 24; n++) {
      const x = (low + far) / 2;
      if (x * x * (1 - (x * x + v * v) ** -1.5) < goal) low = x;
      else far = x;
    }
    out.push(pair(((low + far) / 2) * wide, y));
  }
  return out.join(" ");
}

/** The air rushing to and fro, its dashes swinging with `phase`; straight lines where no drop stands in it. */
function Air({ wide, high, phase }: { wide: number | null; high: number | null; phase: number }) {
  const hue = useChartHue();
  const lines = useMemo(
    () =>
      LINES.map((off) =>
        wide === null || high === null
          ? `${pair(off, -SCENE.lens - FALLEN)} ${pair(off, SCENE.lens)}`
          : airLine(off, wide, high),
      ),
    [wide, high],
  );
  return (
    <g
      fill="none"
      stroke={hue(AIR_HUE)}
      strokeWidth={1.8}
      strokeDasharray="14 10"
      strokeDashoffset={(SWING * Math.sin(phase)).toFixed(1)}
    >
      {lines.map((points, i) => (
        <g key={LINES[i]}>
          <polyline points={points} />
          <polyline points={points} transform="scale(-1 1)" />
        </g>
      ))}
    </g>
  );
}

/** What is left of a drop too loud a tone has torn: droplets along the plane it was spread in. */
function Spray({ reach, r }: { reach: number; r: number }) {
  const hue = useChartHue();
  return (
    <g fill={hue(DROP_HUE)}>
      {Array.from({ length: 13 }, (_, i) => {
        const at = (i - 6) / 6;
        return <circle key={i} cx={at * reach} cy={((i * 7) % 5) - 2} r={r * (1 + ((i * 5) % 4) / 4)} />;
      })}
    </g>
  );
}

/** The air's suction at the drop's waist, both sides, longer the louder the tone. */
function Suction({ wide, bond }: { wide: number; bond: number }) {
  const hue = useChartHue();
  const long = 9 + 20 * (bond / BOND_BURST);
  return (
    <g stroke={hue(BURST_HUE)} fill={hue(BURST_HUE)} strokeWidth={2.4}>
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <line x1={wide + 2} y1={0} x2={wide + long - 5} y2={0} />
          <polygon points={`${pair(wide + long, 0)} ${pair(wide + long - 7, -4)} ${pair(wide + long - 7, 4)}`} />
        </g>
      ))}
    </g>
  );
}

/** The drop under the magnifier: its shape, dashed the round drop, the air and its suction. */
function Lens({ setup, shown, phase }: { setup: Setup; shown: SoundDropFigures; phase: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId();
  const round = 500 * setup.diameter_m * LENS_PER_MM;
  const wide = shown.width_m === null ? null : 500 * shown.width_m * LENS_PER_MM;
  const high = shown.height_m === null ? null : 500 * shown.height_m * LENS_PER_MM;
  const down = shown.state === "falls" ? FALLEN : 0;
  return (
    <g transform={`translate(${SCENE.cx} ${SCENE.cy})`}>
      <clipPath id={clip}>
        <circle r={SCENE.lens} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <circle r={SCENE.lens} fill="var(--bg-surface)" />
        <line x1={-SCENE.lens} y1={0} x2={SCENE.lens} y2={0} stroke="currentColor" strokeDasharray="3 3" />
        <g transform={`translate(0 ${down})`}>
          <Air wide={wide} high={high} phase={phase} />
          {wide === null || high === null ? (
            <Spray reach={Math.min(1.8 * round, 0.85 * SCENE.lens)} r={Math.max(1.4, round / 11)} />
          ) : (
            <>
              <ellipse rx={wide} ry={high} fill={hue(DROP_HUE)} fillOpacity={0.85} stroke="currentColor" />
              <circle r={round} fill="none" stroke="currentColor" strokeWidth={1.2} strokeDasharray="4 3" />
              {shown.state === "floats" && <Suction wide={wide} bond={shown.bond} />}
            </>
          )}
        </g>
      </g>
      <circle r={SCENE.lens} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={SCENE.lens + 6} y={5} fontSize={13} className="fill-current">
        {t("experiments.soundlift.play.node")}
      </text>
    </g>
  );
}

/** The levitator from the side, to scale: two loudspeakers, the nodes dashed, the drop at one of them. */
function Column({ setup, shown }: { setup: Setup; shown: SoundDropFigures }) {
  const hue = useChartHue();
  const nodes = nodesMm();
  const middle = (SCENE.top + SCENE.foot) / 2;
  const at = middle - nodes[nodes.length / 2] * COLUMN_PER_MM;
  const r = Math.max(1.4, 500 * setup.diameter_m * COLUMN_PER_MM);
  const flat = shown.aspect ?? 1;
  const ry = r * flat ** (-2 / 3);
  const y = shown.state === "falls" ? SCENE.foot - ry : at;
  return (
    <g>
      {[SCENE.top - 16, SCENE.foot].map((edge) => (
        <rect
          key={edge}
          x={SCENE.left}
          y={edge}
          width={SCENE.right - SCENE.left}
          height={16}
          rx={3}
          className="fill-current"
          fillOpacity={0.45}
        />
      ))}
      {nodes.map((z) => (
        <line
          key={z}
          x1={SCENE.left}
          y1={middle - z * COLUMN_PER_MM}
          x2={SCENE.right}
          y2={middle - z * COLUMN_PER_MM}
          stroke="currentColor"
          strokeOpacity={0.45}
          strokeDasharray="3 3"
        />
      ))}
      <g stroke="currentColor" strokeOpacity={0.5}>
        <line x1={COLUMN_X + r + 4} y1={y - 5} x2={SCENE.cx - 45} y2={SCENE.cy - 115.5} />
        <line x1={COLUMN_X + r + 4} y1={y + 5} x2={SCENE.cx - 45} y2={SCENE.cy + 115.5} />
      </g>
      <g transform={`translate(${COLUMN_X} ${y.toFixed(1)})`}>
        {shown.state === "bursts" ? (
          <Spray reach={3.4 * r} r={0.9} />
        ) : (
          <ellipse rx={r * flat ** (1 / 3)} ry={ry} fill={hue(DROP_HUE)} stroke="currentColor" strokeWidth={0.6} />
        )}
      </g>
    </g>
  );
}

/**
 * The levitator to scale, 40 mm high, and the drop in it enlarged: the air rushing to and
 * fro round it (its lines a sketch, slowed down), the suction at its waist, and dashed the
 * drop as round as it would be without the tone. Too soft, and it lies on the lower
 * loudspeaker; too loud, and droplets are left.
 */
export function SceneView({ setup, shown, phase }: { setup: Setup; shown: SoundDropFigures; phase: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.soundlift.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Column setup={setup} shown={shown} />
      <Lens setup={setup} shown={shown} phase={phase} />
      <text x={SCENE.left} y={20} fontSize={15} className="fill-current">
        {`${formatNumber(setup.level_db, 1, locale)} dB`}
      </text>
      <g stroke="currentColor" strokeWidth={1.4}>
        <line x1={500} y1={280} x2={500 + LENS_PER_MM} y2={280} />
        <line x1={500} y1={276} x2={500} y2={284} />
        <line x1={500 + LENS_PER_MM} y1={276} x2={500 + LENS_PER_MM} y2={284} />
      </g>
      <text x={500 + LENS_PER_MM / 2} y={268} fontSize={13} textAnchor="middle" className="fill-current">
        {`${formatNumber(1, 0, locale)} mm`}
      </text>
    </svg>
  );
}

/** The chart of the two limits: its frame, the drop across in mm and the level in dB. */
const WINDOW = { width: 340, height: 220, left: 40, right: 328, top: 26, base: 180 };
const SIZES = { low: 0.4, high: 3 } as const;
const LEVELS = { low: 150, high: 182 } as const;

/**
 * Too soft and too loud over the drop's size, for the liquid chosen: under the lower line
 * it falls, over the upper one the model tears it. The band is where water drops burst in
 * Anilkumar, Lee and Wang's levitator, over the sizes they had. The dot is the reader's.
 */
export function WindowChart({ setup, shown }: { setup: Setup; shown: SoundDropFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (mm: number) => WINDOW.left + ((mm - SIZES.low) / (SIZES.high - SIZES.low)) * (WINDOW.right - WINDOW.left);
  const y = (db: number) => WINDOW.base - ((db - LEVELS.low) / (LEVELS.high - LEVELS.low)) * (WINDOW.base - WINDOW.top);
  const limits = useMemo(
    () =>
      Array.from({ length: 40 }, (_, i) => SIZES.low + (i * (SIZES.high - SIZES.low)) / 39).map((mm) => {
        const { least_db, most_db, measured_db } = figures({
          liquid: setup.liquid,
          diameter_m: mm / 1000,
          level_db: 160,
        });
        return { mm, least_db, most_db, measured_db };
      }),
    [setup.liquid],
  );
  const seen = limits.flatMap(({ mm, measured_db }) => (measured_db ? [{ mm, measured_db }] : []));
  const edge = (side: 0 | 1) => seen.map(({ mm, measured_db }) => pair(x(mm), y(measured_db[side])));
  const last = limits[limits.length - 1];
  const c = (key: string) => t(`experiments.soundlift.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${WINDOW.width} ${WINDOW.height}`}
      role="img"
      aria-label={t("experiments.soundlift.view_window")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[150, 160, 170, 180].map((db) => (
        <g key={db}>
          <line x1={WINDOW.left} y1={y(db)} x2={WINDOW.right} y2={y(db)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={WINDOW.left - 5} y={y(db) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(db, 0, locale)}
          </text>
        </g>
      ))}
      {[1, 2, 3].map((mm) => (
        <text key={mm} x={x(mm)} y={WINDOW.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      <line x1={WINDOW.left} y1={WINDOW.base} x2={WINDOW.right} y2={WINDOW.base} stroke="currentColor" />
      {seen.length > 0 && (
        <polygon points={[...edge(0), ...edge(1).reverse()].join(" ")} fill={hue(BURST_HUE)} fillOpacity={0.25} />
      )}
      <polyline
        points={limits.map((l) => pair(x(l.mm), y(l.least_db))).join(" ")}
        fill="none"
        stroke={hue(AIR_HUE)}
        strokeWidth={2}
      />
      <polyline
        points={limits.map((l) => pair(x(l.mm), y(l.most_db))).join(" ")}
        fill="none"
        stroke={hue(BURST_HUE)}
        strokeWidth={2}
      />
      <g fontSize={11} textAnchor="end" className="fill-current">
        <text x={WINDOW.right - 4} y={y(180) - 4}>
          {c("bursts")}
        </text>
        <text x={WINDOW.right - 4} y={(y(last.least_db) + y(last.most_db)) / 2 - 4}>
          {c("floats")}
        </text>
        <text x={WINDOW.right - 4} y={y(151)}>
          {c("falls")}
        </text>
      </g>
      <circle
        cx={x(1000 * setup.diameter_m)}
        cy={y(setup.level_db)}
        r={5}
        fill={hue(DROP_HUE)}
        stroke="currentColor"
        strokeWidth={shown.state === "floats" ? 1.6 : 0.8}
      />
      <text x={6} y={14} fontSize={10} className="fill-current">
        {c("level")}
      </text>
      <text x={WINDOW.right} y={WINDOW.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {c("size")}
      </text>
    </svg>
  );
}

/** The trick's chart: the level in dB, the width over the height, and the levels a drop is drawn at. */
const SHAPE = { width: 340, height: 220, left: 34, right: 328, top: 26, base: 180, low: 154, high: 170, most: 4.4 };
const DRAWN_DB = [156, 161, 164, 167] as const;
/** The round drop's radius in the chart. */
const SMALL_R = 11;

/**
 * How flat the page's drop lies over the level: hardly at all for a long while, then faster
 * and faster, until the line stands upright. Louder than that there is no shape in which
 * its skin holds against the air.
 */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (db: number) => SHAPE.left + ((db - SHAPE.low) / (SHAPE.high - SHAPE.low)) * (SHAPE.right - SHAPE.left);
  const y = (ratio: number) => SHAPE.base - ((ratio - 1) / (SHAPE.most - 1)) * (SHAPE.base - SHAPE.top);
  const most = figures(setup).most_db;
  const line = Array.from({ length: 161 }, (_, i) => W_BURST * (0.02 + (0.98 * i) / 160))
    .map((w) => [levelAt(setup, bondAt(w)), aspect(w)] as const)
    .filter(([db]) => db >= SHAPE.low);
  const drops = [
    ...DRAWN_DB.map((db) => ({ db, ratio: figures({ ...setup, level_db: db }).aspect ?? 1 })),
    { db: most, ratio: aspect(W_BURST) },
  ];
  const c = (key: string) => t(`experiments.soundlift.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SHAPE.width} ${SHAPE.height}`}
      role="img"
      aria-label={t("experiments.soundlift.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[1, 2, 3, 4].map((ratio) => (
        <g key={ratio}>
          <line
            x1={SHAPE.left}
            y1={y(ratio)}
            x2={SHAPE.right}
            y2={y(ratio)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={SHAPE.left - 6} y={y(ratio) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(ratio, 0, locale)}
          </text>
        </g>
      ))}
      {[155, 160, 165, 170].map((db) => (
        <text key={db} x={x(db)} y={SHAPE.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(db, 0, locale)}
        </text>
      ))}
      <line x1={x(most)} y1={SHAPE.top} x2={x(most)} y2={SHAPE.base} stroke={hue(BURST_HUE)} strokeDasharray="5 3" />
      <polyline
        points={line.map(([db, r]) => pair(x(db), y(r))).join(" ")}
        fill="none"
        stroke={hue(AIR_HUE)}
        strokeWidth={2}
      />
      {drops.map(({ db, ratio }) => (
        <ellipse
          key={db}
          cx={x(db) - (ratio > 2 ? 26 : 0)}
          cy={y(ratio) - (ratio > 2 ? 0 : 20)}
          rx={SMALL_R * ratio ** (1 / 3)}
          ry={SMALL_R * ratio ** (-2 / 3)}
          fill={hue(DROP_HUE)}
          fillOpacity={0.85}
          stroke="currentColor"
          strokeWidth={0.8}
        />
      ))}
      <text x={x(most) - 5} y={SHAPE.top + 8} fontSize={11} textAnchor="end" className="fill-current">
        {c("limit")}
      </text>
      <text x={6} y={14} fontSize={10} className="fill-current">
        {c("aspect")}
      </text>
      <text x={SHAPE.right} y={SHAPE.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {c("level")}
      </text>
    </svg>
  );
}
