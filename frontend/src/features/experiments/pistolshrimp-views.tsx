/**
 * The drawings of the page of the shrimp with the bang: `SnapView`, `StripsChart`, `FocusChart`, `LevelsView`.
 *
 * Apart from `pistolshrimp-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `pistolshrimp-sections.tsx` the text below it, `pistolshrimp-film.ts` what is seen when, and this file the drawings. Every number drawn is the
 * port's (`simulate/pistolshrimp.ts`); the claw is a drawing, the model begins with its jet.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  loudness,
  onsetS,
  SHIP_DB,
  timeShare,
  VAPOUR_PA,
  type Moment,
  type PistolshrimpFigures,
  type Snap,
} from "./simulate/pistolshrimp";
import { digitsOf, momentAt } from "./pistolshrimp-film";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 2;
const BANG_HUE = 4;
const SHIP_HUE = 1;

/** The scene in its own units, 8 to the millimetre, so that the claw is 28 mm long: the claw's tip, its hinge, the most
 *  it stands open, degrees, and the room between the tip and the bubble. */
const SCENE = {
  width: 560,
  height: 250,
  perMm: 8,
  tipX: 236,
  y: 128,
  hingeX: 150,
  hingeY: 102,
  open: 62,
  gap: 4,
} as const;
/** The nearest to the tip a bubble's middle is drawn, 3 mm in front of it. */
const NEAREST = 24;

/** The claw from the side: the palm with its fixed finger, and the other finger, open by `open` degrees. */
function Claw({ open }: { open: number }) {
  return (
    <g stroke="currentColor" strokeWidth={2} strokeLinejoin="round" className="fill-current" fillOpacity={0.18}>
      <path d="M12,108 C32,82 112,78 146,96 L160,116 Q200,128 236,128 Q208,150 160,152 C100,172 30,166 12,146 Z" />
      <path
        d="M142,94 C168,82 214,92 236,122 C210,124 182,120 156,114 Z"
        transform={`rotate(${(-open).toFixed(1)} ${SCENE.hingeX} ${SCENE.hingeY})`}
      />
      <circle cx={SCENE.hingeX} cy={SCENE.hingeY} r={3.5} fillOpacity={0.8} />
    </g>
  );
}

/** The bang where the bubble was: a star of strokes and its word. */
function Bang({ x, word }: { x: number; word: string }) {
  const hue = useChartHue();
  return (
    <g>
      {Array.from({ length: 12 }, (_, k) => {
        const a = (k * Math.PI) / 6;
        const far = k % 2 ? 20 : 30;
        return (
          <line
            key={k}
            x1={x + 7 * Math.cos(a)}
            y1={SCENE.y + 7 * Math.sin(a)}
            x2={x + far * Math.cos(a)}
            y2={SCENE.y + far * Math.sin(a)}
            stroke={hue(BANG_HUE)}
            strokeWidth={3}
            strokeLinecap="round"
          />
        );
      })}
      <text x={x} y={SCENE.y - 42} textAnchor="middle" fontSize={18} fontWeight={700} fill={hue(BANG_HUE)}>
        {word}
      </text>
    </g>
  );
}

/**
 * The claw shutting, its jet and the bubble in front of it, all on one scale; at the end the bang. The claw is shut when
 * the bubble begins to grow, or, where none does, when the pull is nearly half its strongest.
 */
export function SnapView({
  snap,
  moments,
  shown,
  done,
}: {
  snap: Snap;
  moments: readonly Moment[];
  shown: PistolshrimpFigures;
  done: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = momentAt(moments, done);
  const begun = moments[0].t_s;
  const shut = onsetS(snap) ?? begun / 3;
  const open = SCENE.open * Math.max(0, Math.min(1, (shut - now.t_s) / (shut - begun)));
  const strength = Math.max(0, Math.min(1, (shown.around_pa - now.jet_pa) / shown.drop_pa));
  const units = (metres: number) => metres * 1000 * SCENE.perMm;
  // The bubble grows away from the claw and falls in on its own middle.
  const widest = moments.reduce((most, m) => (m.t_s <= now.t_s ? Math.max(most, m.radius_m) : most), now.radius_m);
  const x = SCENE.tipX + Math.max(NEAREST, SCENE.gap + units(widest));
  const banged = done >= 1 && shown.ending === "bang";
  const words = (key: string, values: Record<string, string>) => t(`experiments.pistolshrimp.scene.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.pistolshrimp.view_snap")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} fill={hue(WATER_HUE)} fillOpacity={0.08} />
      <Claw open={open} />
      <g stroke={hue(WATER_HUE)} strokeWidth={3} strokeLinecap="round" strokeOpacity={0.7 * strength}>
        {[-7, 0, 7].map((off) => (
          <line
            key={off}
            x1={SCENE.tipX + 8}
            y1={SCENE.y + off}
            x2={SCENE.tipX + 8 + strength * (off === 0 ? 210 : 170)}
            y2={SCENE.y + 2 * off}
          />
        ))}
      </g>
      {!banged && (
        <circle
          cx={x}
          cy={SCENE.y}
          r={Math.max(1, units(now.radius_m))}
          fill="var(--bg-surface-2)"
          stroke={hue(WATER_HUE)}
          strokeWidth={2}
        />
      )}
      {banged && <Bang x={x} word={t("experiments.pistolshrimp.scene.bang")} />}
      <path d={`M16,226 v6 h${5 * SCENE.perMm} v-6`} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={13} className="fill-current">
        <text x={64} y={235}>
          {`${formatNumber(5, 0, locale)} mm`}
        </text>
        <text x={8} y={18}>
          {words("time", { t: formatNumber((now.t_s - begun) * 1000, 2, locale) })}
        </text>
        <text x={SCENE.width - 8} y={18} textAnchor="end">
          {words("pressure", { p: formatNumber(now.jet_pa / 1000, 0, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** The three strips' frame, in its own units: each strip's upper edge, and how tall it is. */
const STRIPS = { width: 360, height: 262, left: 40, right: 348, tops: [22, 100, 178], tall: 52 } as const;

/** One strip: its words, the figures at its two ends, and its line as far as the film has come. */
function Strip({
  top,
  name,
  range,
  points,
  hue,
}: {
  top: number;
  name: string;
  range: readonly [number, number];
  points: string;
  hue: string;
}) {
  const locale = useLocale();
  const digits = Math.max(...range.map(digitsOf));
  return (
    <g>
      <path
        d={`M${STRIPS.left},${top} V${top + STRIPS.tall} H${STRIPS.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <polyline points={points} fill="none" stroke={hue} strokeWidth={1.8} strokeLinejoin="round" />
      <g fontSize={10} className="fill-current">
        <text x={STRIPS.left} y={top - 6}>
          {name}
        </text>
        <text x={STRIPS.left - 4} y={top + 6} textAnchor="end">
          {formatNumber(range[1], digits, locale)}
        </text>
        <text x={STRIPS.left - 4} y={top + STRIPS.tall} textAnchor="end">
          {formatNumber(range[0], digits, locale)}
        </text>
      </g>
    </g>
  );
}

/**
 * The pressure in the jet, the bubble's radius and its sound 4 cm away over the same time, as far as the film has come.
 * The sound's strip holds what comes before the bang; the bang runs out of it at the top, where a dot stands.
 */
export function StripsChart({
  moments,
  shown,
  done,
}: {
  moments: readonly Moment[];
  shown: PistolshrimpFigures;
  done: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.pistolshrimp.chart.${key}`);
  const now = momentAt(moments, done);
  const [begun, end] = [moments[0].t_s, moments[moments.length - 1].t_s];
  const x = (at: number) => STRIPS.left + ((at - begun) / (end - begun)) * (STRIPS.right - STRIPS.left);
  const turned = moments.reduce((most, m) => (m.radius_m > most.radius_m ? m : most)).t_s;
  const before = moments.reduce((most, m) => (m.t_s <= turned ? Math.max(most, Math.abs(m.sound_pa)) : most), 0);
  const loudest = before > 0 ? Math.max(0.01, (1.3 * before) / 1000) : 1;
  const pressures = [Math.min(0, shown.lowest_pa / 1000), shown.around_pa / 1000] as const;
  const radii = [0, shown.largest_m === null ? 1 : shown.largest_m * 1000] as const;
  const sounds = [-loudest, loudest] as const;
  const seen = [...moments.filter((m) => m.t_s < now.t_s), now];
  const [first, second, third] = STRIPS.tops;
  const yIn = (top: number, [low, high]: readonly [number, number], value: number) =>
    top + STRIPS.tall * (1 - (Math.max(low, Math.min(high, value)) - low) / (high - low));
  const line = (top: number, range: readonly [number, number], value: (m: Moment) => number) =>
    seen.map((m) => `${x(m.t_s).toFixed(1)},${yIn(top, range, value(m)).toFixed(1)}`).join(" ");
  const radiusOf = (m: Moment) => (shown.largest_m === null ? 0 : m.radius_m * 1000);
  const boils = yIn(first, pressures, VAPOUR_PA / 1000);
  const foot = third + STRIPS.tall;
  const ms = (at: number) => formatNumber((at - begun) * 1000, 2, locale);
  return (
    <svg
      viewBox={`0 0 ${STRIPS.width} ${STRIPS.height}`}
      role="img"
      aria-label={t("experiments.pistolshrimp.view_strips")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={STRIPS.left} y1={boils} x2={STRIPS.right} y2={boils} stroke="currentColor" strokeDasharray="4 3" />
      <Strip
        top={first}
        name={c("pressure")}
        range={pressures}
        points={line(first, pressures, (m) => m.jet_pa / 1000)}
        hue={hue(WATER_HUE)}
      />
      <Strip top={second} name={c("radius")} range={radii} points={line(second, radii, radiusOf)} hue={hue(SHIP_HUE)} />
      <Strip
        top={third}
        name={c("sound")}
        range={sounds}
        points={line(third, sounds, (m) => m.sound_pa / 1000)}
        hue={hue(BANG_HUE)}
      />
      <line x1={x(now.t_s)} y1={first} x2={x(now.t_s)} y2={foot} stroke="currentColor" strokeOpacity={0.35} />
      {done >= 1 && shown.ending === "bang" && (
        <circle cx={x(end)} cy={third} r={4} fill={hue(BANG_HUE)} stroke="var(--bg-surface-2)" />
      )}
      <g fontSize={10} className="fill-current">
        <text x={STRIPS.left} y={foot + 14}>
          {ms(begun)}
        </text>
        <text x={STRIPS.right} y={foot + 14} textAnchor="end">
          {ms(end)}
        </text>
        <text x={(STRIPS.left + STRIPS.right) / 2} y={foot + 14} textAnchor="middle">
          {c("time")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's chart in its own units, and the radii its curve is drawn at, closer together towards the end. */
const FOCUS = { width: 360, height: 196, left: 40, right: 346, top: 24, base: 156 } as const;
const RADII = Array.from({ length: 60 }, (_, k) => 1 - (k / 60) ** 1.5);

/** Rayleigh's collapse: how much of the radius is left after how much of the time, and the moment it is half as wide. */
export function FocusChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.pistolshrimp.trick.${key}`, values);
  const x = (time: number) => FOCUS.left + time * (FOCUS.right - FOCUS.left);
  const y = (radius: number) => FOCUS.base - radius * (FOCUS.base - FOCUS.top);
  const points = [...RADII.map((r) => [timeShare(r), r]), [1, 0]]
    .map(([time, r]) => `${x(time).toFixed(1)},${y(r).toFixed(1)}`)
    .join(" ");
  const half = timeShare(0.5);
  return (
    <svg
      viewBox={`0 0 ${FOCUS.width} ${FOCUS.height}`}
      role="img"
      aria-label={t("experiments.pistolshrimp.view_focus")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${FOCUS.left},${FOCUS.top} V${FOCUS.base} H${FOCUS.right}`} fill="none" stroke="currentColor" />
      <path
        d={`M${FOCUS.left},${y(0.5)} H${x(half)} V${FOCUS.base}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      <polyline points={points} fill="none" stroke={hue(SHIP_HUE)} strokeWidth={2.2} strokeLinejoin="round" />
      <circle cx={x(half)} cy={y(0.5)} r={4.5} fill={hue(BANG_HUE)} stroke="var(--bg-surface-2)" />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("axis_radius")}
        </text>
        <text x={FOCUS.right} y={FOCUS.base + 30} textAnchor="end">
          {c("axis_time")}
        </text>
        <text x={x(half) - 8} y={y(0.5) + 16} textAnchor="end">
          {c("half", { time: formatNumber(100 * half, 0, locale) })}
        </text>
        {[0, 50, 100].map((share) => (
          <text key={`r${share}`} x={FOCUS.left - 5} y={y(share / 100) + 3} textAnchor="end">
            {formatNumber(share, 0, locale)}
          </text>
        ))}
        {[0, 20, 40, 60, 80, 100].map((share) => (
          <text key={`t${share}`} x={x(share / 100)} y={FOCUS.base + 14} textAnchor="middle">
            {formatNumber(share, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** The levels' frame in its own units, and the decibels at its two ends. */
const LEVELS = { width: 360, height: 186, left: 12, right: 306, top: 18, row: 36, from: 100, to: 230 } as const;

/** The measured bang at 4 cm and at a metre, the ship at a metre, and the bang as air's scale would have it. */
export function LevelsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { near_db, metre_db, air_db } = loudness();
  const x = (db: number) =>
    LEVELS.left + ((db - LEVELS.from) / (LEVELS.to - LEVELS.from)) * (LEVELS.right - LEVELS.left);
  const rows = [
    ["near", near_db, BANG_HUE],
    ["metre", metre_db, BANG_HUE],
    ["ship", SHIP_DB, SHIP_HUE],
    ["air", air_db, WATER_HUE],
  ] as const;
  const base = LEVELS.top + rows.length * LEVELS.row;
  return (
    <svg
      viewBox={`0 0 ${LEVELS.width} ${LEVELS.height}`}
      role="img"
      aria-label={t("experiments.pistolshrimp.view_levels")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={LEVELS.left} y1={base} x2={LEVELS.right} y2={base} stroke="currentColor" />
      {rows.map(([key, db, of], k) => {
        const y = LEVELS.top + k * LEVELS.row + 12;
        return (
          <g key={key}>
            <line x1={LEVELS.left} y1={y} x2={x(db)} y2={y} stroke={hue(of)} strokeWidth={1.5} strokeOpacity={0.6} />
            <circle cx={x(db)} cy={y} r={5} fill={hue(of)} />
            <text x={LEVELS.left} y={y - 9} fontSize={10} className="fill-current">
              {t(`experiments.pistolshrimp.levels.${key}`)}
            </text>
            <text x={x(db) + 9} y={y + 3.5} fontSize={10} fontWeight={600} className="fill-current">
              {`${formatNumber(db, 0, locale)} dB`}
            </text>
          </g>
        );
      })}
      <g fontSize={10} className="fill-current">
        {[100, 140, 180, 220].map((db) => (
          <text key={db} x={x(db)} y={base + 14} textAnchor={db === LEVELS.from ? "start" : "middle"}>
            {formatNumber(db, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}
