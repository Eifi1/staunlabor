/**
 * The drawings of the thermos flask: `SceneView` (the flask cut open with the heat's three ways, beside
 * the drink's temperature over a day) and `TrickView` (the tea after six hours over the air left in the
 * gap).
 *
 * Apart from `thermos-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `thermos-sections.tsx` the text below it, and this file the drawings. Every
 * number drawn is the port's (`simulate/thermos.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { AIR_PA, HOURS, STEP_S, VACUUM_PA, after, course, four, type Flask, type Losses } from "./simulate/thermos";
import { STAGE, VIEW_FRAME } from "./stage";

const RADIATION_HUE = 0;
const GAS_HUE = 1;
const NECK_HUE = 2;
const YOURS_HUE = 3;

/** The scene in its own units: the flask on the left, the chart on the right, words under both. */
const SCENE = { width: 400, height: 304, left: 200, right: 386, top: 24, foot: 196 } as const;
/** The two glasses, joined at the neck's rim; the gap is drawn wider than its 5 mm. */
const OUTER =
  "M64,48 L64,58 Q64,64 56,64 Q40,64 40,80 L40,186 Q40,196 50,196 L110,196 Q120,196 120,186 L120,80 Q120,64 104,64 Q96,64 96,58 L96,48";
const INNER =
  "M64,48 L68,54 L68,68 Q68,74 60,74 Q50,74 50,84 L50,180 Q50,186 56,186 L104,186 Q110,186 110,180 L110,84 Q110,74 100,74 Q92,74 92,68 L92,54 L96,48";
const DRINK = "M50,86 L50,180 Q50,186 56,186 L104,186 Q110,186 110,180 L110,86 Z";
/** Places in the gap for specks of air: down both sides and along the floor. */
const SPECKS = Array.from({ length: 24 }, (_, i) => {
  const along = (i * 0.618) % 1;
  if (i % 5 === 4) return { x: 54 + 52 * along, y: 191 };
  return { x: (i % 2 ? 45 : 115) + (i % 3) - 1, y: 82 + 98 * along };
});
/** The four flasks' lines and their names, in the order of the port's `four`. */
const FLASKS = [
  { key: "bare", dash: "1 3" },
  { key: "empty", dash: "5 3" },
  { key: "silver", dash: "9 3 2 3" },
  { key: "both", dash: undefined },
] as const;

/** The drink's temperature `hours` after the filling, read between the course's steps. */
export function temperatureAt(temps: readonly number[], hours: number): number {
  const at = Math.min(temps.length - 1, Math.max(0, (hours * 3600) / STEP_S));
  const low = Math.floor(at);
  const high = Math.min(temps.length - 1, low + 1);
  return temps[low] + (temps[high] - temps[low]) * (at - low);
}

/** An arrow of length 28 to the right from its own origin, as wide as the heat is strong; none for next to none. */
function Arrow({ x, y, turn, watts, fill }: { x: number; y: number; turn: number; watts: number; fill: string }) {
  if (Math.abs(watts) < 0.005) return null;
  const half = Math.min(6, 0.6 + 1.1 * Math.sqrt(Math.abs(watts)));
  const head = half + 3;
  const neck = 28 - Math.min(12, head * 1.3);
  const points = `0,${-half} ${neck},${-half} ${neck},${-head} 28,0 ${neck},${head} ${neck},${half} 0,${half}`;
  // Heat coming in: the same arrow, its tip where its foot was.
  const place = watts > 0 ? "" : " translate(28 0) rotate(180)";
  return <polygon points={points} fill={fill} transform={`translate(${x} ${y}) rotate(${turn})${place}`} />;
}

/** The flask cut open: its glasses, the silver, the air left, the drink, the stopper and the three ways. */
function FlaskView({ flask, now, temp, clock }: { flask: Flask; now: Losses; temp: number; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const warmth = Math.min(1, Math.max(0, temp / 95));
  const specks = Math.round(
    (SPECKS.length * Math.log10(flask.pressure_pa / VACUUM_PA)) / Math.log10(AIR_PA / VACUUM_PA),
  );
  const watts = (w: number) => formatNumber(Math.abs(w), Math.abs(w) < 1 ? 2 : 1, locale);
  const rows = [
    { key: "radiation", w: now.radiation_w, fill: hue(RADIATION_HUE) },
    { key: "gas", w: now.gas_w, fill: hue(GAS_HUE) },
    { key: "neck", w: now.neck_w, fill: hue(NECK_HUE) },
  ];
  return (
    <g>
      <path d={DRINK} fill="#0ea5e9" fillOpacity={0.45 * (1 - warmth)} />
      <path d={DRINK} fill="#f97316" fillOpacity={0.6 * warmth} />
      {flask.silvered && (
        <g fill="none" stroke="#94a3b8" strokeWidth={4.5}>
          <path d={OUTER} />
          <path d={INNER} />
        </g>
      )}
      <g fill="none" stroke="currentColor" strokeWidth={1.4}>
        <path d={OUTER} />
        <path d={INNER} />
      </g>
      {SPECKS.slice(0, specks).map((s) => (
        <circle key={`${s.x}-${s.y}`} cx={s.x} cy={s.y} r={1.1} className="fill-current" />
      ))}
      <rect x={70} y={44} width={20} height={26} rx={3} className="fill-current" fillOpacity={0.45} />
      <Arrow x={36} y={130} turn={180} watts={now.radiation_w} fill={hue(RADIATION_HUE)} />
      <Arrow x={124} y={130} turn={0} watts={now.gas_w} fill={hue(GAS_HUE)} />
      <Arrow x={102} y={48} turn={0} watts={now.neck_w} fill={hue(NECK_HUE)} />
      <text x={80} y={20} fontSize={13} textAnchor="middle" className="fill-current">
        {`${formatNumber(clock, 1, locale)} h: ${formatNumber(temp, 1, locale)} °C`}
      </text>
      {rows.map((row, i) => (
        <g key={row.key}>
          <rect x={10} y={213 + 17 * i} width={9} height={9} fill={row.fill} />
          <text x={24} y={221 + 17 * i} fontSize={10} className="fill-current">
            {t(`experiments.thermos.scene.${row.key}`, { n: watts(row.w) })}
          </text>
        </g>
      ))}
      <text x={24} y={272} fontSize={10} className="fill-current">
        {t("experiments.thermos.scene.total", { n: watts(now.total_w) })}
      </text>
    </g>
  );
}

/** The drink over a day: the four flasks thin, the reader's own thick, a dot at the clock. */
function DayChart({ flask, temps, clock }: { flask: Flask; temps: readonly number[]; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const others = useMemo(() => four(flask).map((one) => course(one)), [flask]);
  const low = Math.floor(Math.min(flask.drink_c, flask.room_c) / 10) * 10;
  const high = Math.max(low + 10, Math.ceil(Math.max(flask.drink_c, flask.room_c) / 10) * 10);
  const step = high - low > 50 ? 20 : high - low > 20 ? 10 : 5;
  const ticks = Array.from({ length: Math.floor((high - low) / step) + 1 }, (_, i) => low + i * step);
  const xOf = (h: number) => SCENE.left + (h / HOURS) * (SCENE.right - SCENE.left);
  const yOf = (c: number) => SCENE.foot - ((c - low) / (high - low)) * (SCENE.foot - SCENE.top);
  const line = (all: readonly number[]) =>
    all
      .filter((_, i) => i % 4 === 0)
      .map((c, i) => `${xOf((i * 4 * STEP_S) / 3600).toFixed(1)},${yOf(c).toFixed(1)}`)
      .join(" ");
  return (
    <g>
      <line x1={SCENE.left} y1={SCENE.foot} x2={SCENE.right} y2={SCENE.foot} stroke="currentColor" />
      <line x1={SCENE.left} y1={SCENE.top} x2={SCENE.left} y2={SCENE.foot} stroke="currentColor" />
      <line
        x1={SCENE.left}
        y1={yOf(flask.room_c)}
        x2={SCENE.right}
        y2={yOf(flask.room_c)}
        stroke="currentColor"
        strokeOpacity={0.3}
      />
      {ticks.map((c) => (
        <text key={c} x={SCENE.left - 4} y={yOf(c) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      {[0, 6, 12, 18, 24].map((h) => (
        <text key={h} x={xOf(h)} y={SCENE.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(h, 0, locale)}
        </text>
      ))}
      <text x={SCENE.left} y={14} fontSize={9} className="fill-current">
        °C
      </text>
      <text x={SCENE.right} y={SCENE.foot + 25} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.thermos.chart.axis_t")}
      </text>
      <polyline points={line(temps)} fill="none" stroke={hue(YOURS_HUE)} strokeWidth={4} strokeOpacity={0.75} />
      {FLASKS.map(({ key, dash }, i) => (
        <g key={key} stroke="currentColor" strokeWidth={1.4} strokeDasharray={dash} fill="none">
          <polyline points={line(others[i])} />
          <line x1={SCENE.left} y1={235 + 15 * i} x2={SCENE.left + 24} y2={235 + 15 * i} />
        </g>
      ))}
      {FLASKS.map(({ key }, i) => (
        <text key={key} x={SCENE.left + 30} y={238 + 15 * i} fontSize={9.5} className="fill-current">
          {t(`experiments.thermos.chart.${key}`)}
        </text>
      ))}
      <line
        x1={SCENE.left}
        y1={295}
        x2={SCENE.left + 24}
        y2={295}
        stroke={hue(YOURS_HUE)}
        strokeWidth={4}
        strokeOpacity={0.75}
      />
      <text x={SCENE.left + 30} y={298} fontSize={9.5} className="fill-current">
        {t("experiments.thermos.chart.yours")}
      </text>
      <circle
        cx={xOf(clock)}
        cy={yOf(temperatureAt(temps, clock))}
        r={4.5}
        fill={hue(YOURS_HUE)}
        stroke="currentColor"
      />
    </g>
  );
}

/** The flask with its three ways and the drink's day beside it. */
export function SceneView({
  flask,
  temps,
  now,
  clock,
}: {
  flask: Flask;
  temps: readonly number[];
  now: Losses;
  clock: number;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.thermos.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <FlaskView flask={flask} now={now} temp={temperatureAt(temps, clock)} clock={clock} />
      <DayChart flask={flask} temps={temps} clock={clock} />
    </svg>
  );
}

/** The trick's frame, its temperatures, °C, and its pressures as powers of ten, Pa. */
const TRICK = { width: 340, height: 220, left: 34, right: 324, top: 24, foot: 178, low: 20, high: 90 } as const;
const POWERS = Array.from({ length: 33 }, (_, i) => 5 - i / 4);

/**
 * The tea after six hours over the air left in the gap, pumped out to the right on a logarithmic scale, for
 * bare and for silvered glass: both lines stay flat until nearly nothing is left, and only the silvered one
 * then climbs far.
 */
export function TrickView({ flask }: { flask: Flask }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(
    () =>
      [false, true].map((silvered) =>
        POWERS.map((power) =>
          after({ ...flask, silvered, pressure_pa: Math.min(AIR_PA, Math.max(VACUUM_PA, 10 ** power)) }, 6),
        ),
      ),
    [flask],
  );
  const xOf = (power: number) => TRICK.left + ((5 - power) / 8) * (TRICK.right - TRICK.left);
  const yOf = (c: number) => TRICK.foot - ((c - TRICK.low) / (TRICK.high - TRICK.low)) * (TRICK.foot - TRICK.top);
  const line = (all: readonly number[]) =>
    all.map((c, i) => `${xOf(POWERS[i]).toFixed(1)},${yOf(c).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.thermos.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.foot} x2={TRICK.right} y2={TRICK.foot} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.foot} stroke="currentColor" />
      {[20, 40, 60, 80].map((c) => (
        <text key={c} x={TRICK.left - 4} y={yOf(c) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(c, 0, locale)}
        </text>
      ))}
      {[5, 3, 1, -1, -3].map((power) => (
        <text key={power} x={xOf(power)} y={TRICK.foot + 14} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(10 ** power, Math.max(0, -power), locale)}
        </text>
      ))}
      <text x={6} y={13} fontSize={9} className="fill-current">
        {t("experiments.thermos.trick.axis_temp")}
      </text>
      <text x={TRICK.right} y={TRICK.foot + 32} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.thermos.trick.axis_p")}
      </text>
      <polyline points={line(curves[0])} fill="none" stroke={hue(RADIATION_HUE)} strokeWidth={2.4} />
      <polyline points={line(curves[1])} fill="none" stroke={hue(YOURS_HUE)} strokeWidth={2.4} />
      <text x={TRICK.left + 8} y={yOf(curves[1][0]) - 8} fontSize={10} fill={hue(YOURS_HUE)}>
        {t("experiments.thermos.trick.silver")}
      </text>
      <text x={TRICK.left + 8} y={yOf(curves[0][0]) + 15} fontSize={10} fill={hue(RADIATION_HUE)}>
        {t("experiments.thermos.trick.glass")}
      </text>
    </svg>
  );
}
