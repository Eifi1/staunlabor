/**
 * The drawings of the page of "Not how far, but how much rope": `FallsView`,
 * `PullChart`, `MetresView`, `RopesChart`.
 *
 * `climbingrope-page.tsx` holds the state and the play, `climbingrope-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/climbingrope.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  MOST_FACTOR,
  moment,
  peakKn,
  pullKn,
  STATIC_KN,
  TEST_FALL_M,
  TEST_KG,
  TEST_ROPE_M,
  type Drop,
  type FallFigures,
  type Setup,
} from "./simulate/climbingrope";
import { STAGE, VIEW_FRAME } from "./stage";

const LEFT_HUE = 2;
const RIGHT_HUE = 3;

/** The first of the round numbers that holds `value`, or the last. */
const holds = (rounds: readonly number[], value: number): number =>
  rounds.find((round) => value <= round) ?? rounds[rounds.length - 1];

// ── the two falls ────────────────────────────────────────────────────────────

/** The scene in its own units: the ropes' two places, the gauge beside each, the drawing's top and foot, the length
 *  that shows the scale, a weight's side. */
const SCENE = { width: 480, height: 336, left: 78, right: 322, gauge: 104, top: 60, foot: 270, bar: 247, block: 16 };
/** What the gauges reach to, kN, and how long the scale's bar is, m. */
const GAUGES_KN = [5, 10, 15, 25] as const;
const BARS_M = [20, 10, 5, 2, 1, 0.5, 0.2] as const;

/** One rope with its weight: the fixed point, the rope slack in a loop or straight, the way fallen and the stretch. */
function Rope({
  at,
  rope,
  fall,
  depth,
  y,
  hue,
}: {
  at: number;
  rope: number;
  fall: number;
  depth: number;
  y: (m: number) => number;
  hue: string;
}) {
  const slack = Math.max(0, rope - depth);
  // The weight hangs beside its rope's fixed point while the rope is slack, and under it once it is straight.
  const aside = 20 * Math.min(1, slack / (0.15 * rope));
  const bend = y((rope + depth) / 2) - aside / 2;
  const line =
    slack > 0
      ? `M${at},${y(0)} V${bend.toFixed(1)} a${aside / 2},${aside / 2} 0 0 0 ${aside},0 V${y(depth).toFixed(1)}`
      : `M${at},${y(0)} V${y(depth).toFixed(1)}`;
  const start = y(rope - fall);
  const taut = y(rope);
  return (
    <g>
      <rect
        x={at - 36}
        y={start}
        width={9}
        height={Math.max(0, y(Math.min(depth, rope)) - start)}
        fill={hue}
        fillOpacity={0.35}
      />
      <rect x={at - 36} y={taut} width={9} height={Math.max(0, y(depth) - taut)} fill={hue} />
      <path d={line} fill="none" stroke={hue} strokeWidth={2.5} />
      <line x1={at - 14} x2={at + 14} y1={y(0) - 3} y2={y(0) - 3} stroke="currentColor" strokeWidth={4} />
      <circle cx={at} cy={y(0)} r={3} fill="currentColor" />
      <rect
        x={at + aside - SCENE.block / 2}
        y={y(depth)}
        width={SCENE.block}
        height={SCENE.block}
        rx={3}
        fill="currentColor"
        stroke="var(--bg-surface-2)"
      />
    </g>
  );
}

/** How hard the rope pulls just now, as a filled column with its scale. */
function Gauge({ at, pull, most, hue }: { at: number; pull: number; most: number; hue: string }) {
  const locale = useLocale();
  const tall = SCENE.foot + SCENE.block - SCENE.top;
  const y = (kn: number) => SCENE.top + tall * (1 - kn / most);
  return (
    <g>
      <rect x={at} y={y(pull)} width={16} height={(tall * pull) / most} fill={hue} />
      <rect x={at} y={SCENE.top} width={16} height={tall} fill="none" stroke="currentColor" />
      <g fontSize={10} className="fill-current">
        {[0, 0.5, 1].map((part) => (
          <text key={part} x={at + 20} y={y(part * most) + (part === 1 ? 8 : part === 0 ? 0 : 3)}>
            {formatNumber(part * most, 1, locale)}
          </text>
        ))}
      </g>
    </g>
  );
}

/**
 * Two equal weights on ropes of one kind, `at` seconds after they were let go (null: both at their lowest point), to
 * one scale: beside each rope the way fallen and the stretch, and how hard it pulls just now.
 */
export function FallsView({ setup, shown, at }: { setup: Setup; shown: FallFigures; at: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.climbingrope.scene.${key}`, o);
  const sides = [
    { key: "left", x: SCENE.left, rope: setup.left_rope_m, fall: setup.left_fall_m, drop: shown.left, hue: LEFT_HUE },
    {
      key: "right",
      x: SCENE.right,
      rope: setup.right_rope_m,
      fall: setup.right_fall_m,
      drop: shown.right,
      hue: RIGHT_HUE,
    },
  ];
  const up = Math.max(0, ...sides.map((s) => s.fall - s.rope));
  const down = Math.max(...sides.map((s) => s.rope + s.drop.stretch_m));
  const perM = (SCENE.foot - SCENE.top) / (up + down);
  const y = (m: number) => SCENE.top + perM * (up + m);
  const most = holds(GAUGES_KN, Math.max(shown.left.peak_kn, shown.right.peak_kn));
  const bar = BARS_M.find((m) => m * perM <= 60) ?? BARS_M[BARS_M.length - 1];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.climbingrope.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {sides.map((s) => {
        const [depth, pull] = moment(setup.mass_kg, setup.stiffness_kn, s.rope, s.fall, at ?? Infinity);
        return (
          <g key={s.key}>
            <Rope at={s.x} rope={s.rope} fall={s.fall} depth={depth} y={y} hue={hue(s.hue)} />
            <Gauge at={s.x + SCENE.gauge} pull={pull} most={most} hue={hue(s.hue)} />
            <g fontSize={12} textAnchor="middle" className="fill-current">
              <text x={s.x + 42} y={20} fontSize={13} fontWeight={600}>
                {c("fall", { fall: formatNumber(s.fall, 1, locale) })}
              </text>
              <text x={s.x + 42} y={37}>
                {c("rope", { rope: formatNumber(s.rope, 1, locale) })}
              </text>
              <text x={s.x + 42} y={306} fontSize={13} fontWeight={600}>
                {c("pull", { kn: formatNumber(pull, 2, locale) })}
              </text>
              <text x={s.x + 42} y={324}>
                {c("stretch", { m: formatNumber(Math.max(0, depth - s.rope), 2, locale) })}
              </text>
            </g>
          </g>
        );
      })}
      <path
        d={`M${SCENE.bar - 4},${SCENE.top} h8 m-4,0 v${(bar * perM).toFixed(1)} m-4,0 h8`}
        fill="none"
        stroke="currentColor"
      />
      <text x={SCENE.bar} y={SCENE.top - 6} fontSize={10} textAnchor="middle" className="fill-current">
        {`${formatSig(bar, locale, 2)} m`}
      </text>
    </svg>
  );
}

// ── the pull over time ───────────────────────────────────────────────────────

const CHART = { width: 340, height: 190, left: 38, right: 326, top: 30, base: 156 };

/** Both ropes' pull from the moment they are straight to the lowest point: as high where the fall factor is the same,
 *  and wider on the longer rope. */
export function PullChart({ setup, shown }: { setup: Setup; shown: FallFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.climbingrope.chart.${key}`);
  const span = 1.05 * Math.max(shown.left.brake_s, shown.right.brake_s);
  const most = 1.1 * Math.max(shown.left.peak_kn, shown.right.peak_kn);
  const x = (s: number) => CHART.left + ((CHART.right - CHART.left) * s) / span;
  const y = (kn: number) => CHART.base - ((CHART.base - CHART.top) * kn) / most;
  const curve = (rope: number, fall: number, drop: Drop) =>
    Array.from({ length: 61 }, (_, k) => (drop.brake_s * k) / 60)
      .map((s) => `${x(s).toFixed(1)},${y(pullKn(setup.mass_kg, setup.stiffness_kn, rope, fall, s)).toFixed(1)}`)
      .join(" ");
  const lines = [
    { key: "right", points: curve(setup.right_rope_m, setup.right_fall_m, shown.right), drop: shown.right, below: 15 },
    { key: "left", points: curve(setup.left_rope_m, setup.left_fall_m, shown.left), drop: shown.left, below: -9 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.climbingrope.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {lines.map(({ key, points, drop, below }) => {
        const colour = hue(key === "left" ? LEFT_HUE : RIGHT_HUE);
        return (
          <g key={key}>
            <polyline points={points} fill="none" stroke={colour} strokeWidth={2.5} />
            <circle cx={x(drop.brake_s)} cy={y(drop.peak_kn)} r={4} fill={colour} />
            <text
              x={x(drop.brake_s) + 4}
              y={y(drop.peak_kn) + below}
              fontSize={11}
              fontWeight={600}
              textAnchor="end"
              className="fill-current"
            >
              {c(key)}
            </text>
          </g>
        );
      })}
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("up")}
        </text>
        <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
          {c("along")}
        </text>
        {[0, 0.5, 1].map((part) => (
          <text key={part} x={CHART.left - 4} y={y(part * most) + 3} textAnchor="end">
            {formatNumber(part * most, 1, locale)}
          </text>
        ))}
        {[0, 0.5, 1].map((part) => (
          <text
            key={part}
            x={x(part * span)}
            y={CHART.base + 13}
            textAnchor={part === 0 ? "start" : part === 1 ? "end" : "middle"}
          >
            {formatNumber(part * span, 2, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}

// ── the trick: the fall shared out ───────────────────────────────────────────

const METRES = { width: 340, height: 128, left: 10, cell: 16, tall: 26, rows: [26, 88] };

/** Both ropes cut into metres; in each metre, filled, how much of the fall it has to take. */
export function MetresView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = [
    { rope: setup.left_rope_m, fall: setup.left_fall_m, hue: LEFT_HUE },
    { rope: setup.right_rope_m, fall: setup.right_fall_m, hue: RIGHT_HUE },
  ];
  return (
    <svg
      viewBox={`0 0 ${METRES.width} ${METRES.height}`}
      role="img"
      aria-label={t("experiments.climbingrope.view_metres")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ rope, fall, hue: colour }, row) => (
        <g key={row}>
          <text x={METRES.left} y={METRES.rows[row] - 8} fontSize={11} className="fill-current">
            {t("experiments.climbingrope.metres.row", {
              fall: formatNumber(fall, 0, locale),
              rope: formatNumber(rope, 0, locale),
            })}
          </text>
          {Array.from({ length: Math.round(rope) }, (_, k) => {
            const x = METRES.left + k * METRES.cell;
            const filled = METRES.tall * Math.min(1, fall / rope);
            return (
              <g key={k}>
                <rect
                  x={x}
                  y={METRES.rows[row] + METRES.tall - filled}
                  width={METRES.cell}
                  height={filled}
                  fill={hue(colour)}
                  fillOpacity={0.75}
                />
                <rect
                  x={x}
                  y={METRES.rows[row]}
                  width={METRES.cell}
                  height={METRES.tall}
                  fill="none"
                  stroke="currentColor"
                />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

// ── a climbing rope and a static rope ────────────────────────────────────────

const ROPES = { width: 340, height: 200, left: 34, right: 326, top: 24, base: 166, most: 16, limit: 12 };

/** The greatest pull over the fall factor, for the climbing rope the page begins with and the static rope; dots: the
 *  standard's drop; dashed what the standard allows there. */
export function RopesChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.climbingrope.ropes.${key}`);
  const x = (factor: number) => ROPES.left + ((ROPES.right - ROPES.left) * factor) / MOST_FACTOR;
  const y = (kn: number) => ROPES.base - ((ROPES.base - ROPES.top) * kn) / ROPES.most;
  const test = TEST_FALL_M / TEST_ROPE_M;
  const curve = (stiffness: number) =>
    Array.from({ length: 81 }, (_, k) => (MOST_FACTOR * k) / 80)
      .map((f) => `${x(f).toFixed(1)},${y(peakKn(TEST_KG, stiffness, f)).toFixed(1)}`)
      .join(" ");
  const ropes = [
    { stiffness: STATIC_KN, colour: hue(1) },
    { stiffness: setup.stiffness_kn, colour: hue(LEFT_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${ROPES.width} ${ROPES.height}`}
      role="img"
      aria-label={t("experiments.climbingrope.view_ropes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={ROPES.left}
        x2={ROPES.right}
        y1={y(ROPES.limit)}
        y2={y(ROPES.limit)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      {ropes.map(({ stiffness, colour }) => (
        <g key={stiffness}>
          <polyline points={curve(stiffness)} fill="none" stroke={colour} strokeWidth={2.5} />
          <circle cx={x(test)} cy={y(peakKn(TEST_KG, stiffness, test))} r={4} fill={colour} />
        </g>
      ))}
      <path d={`M${ROPES.left},${ROPES.top} V${ROPES.base} H${ROPES.right}`} fill="none" stroke="currentColor" />
      <g fontSize={10} className="fill-current">
        <text x={4} y={12}>
          {c("up")}
        </text>
        <text x={ROPES.right} y={ROPES.height - 5} textAnchor="end">
          {c("along")}
        </text>
        <text x={ROPES.left + 6} y={y(ROPES.limit) - 5}>
          {c("limit")}
        </text>
        <text x={x(0.72)} y={y(9.8)} textAnchor="end">
          {c("static")}
        </text>
        <text x={ROPES.right - 4} y={y(6)} textAnchor="end">
          {c("climbing")}
        </text>
        {[0, 4, 8, 12, 16].map((kn) => (
          <text key={kn} x={ROPES.left - 4} y={y(kn) + 3} textAnchor="end">
            {formatNumber(kn, 0, locale)}
          </text>
        ))}
        {[0, 1, 2].map((factor) => (
          <text
            key={factor}
            x={x(factor)}
            y={ROPES.base + 13}
            textAnchor={factor === 0 ? "start" : factor === 2 ? "end" : "middle"}
          >
            {formatNumber(factor, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}
