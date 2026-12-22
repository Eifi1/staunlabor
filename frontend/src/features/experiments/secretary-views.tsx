/**
 * The drawings of when to take it's page: `QueueView`, `ChanceChart`, `PlacesChart`, `TrickView`.
 *
 * Apart from `secretary-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `secretary-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/secretary.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { chance, limit, type Goal, type Rule } from "./simulate/secretary";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: a best so far, the one taken, the best of all. */
const CANDIDATE_HUE = 2;
const TAKEN_HUE = 4;
const BEST_HUE = 1;

/** The queue's frame in its own units: width, margins, the ladder's room under it. */
const QUEUE = { width: 560, pad: 10, top: 24, ladder: 44 };

/** What the queue shows: the round's places, those so far, how far it has come, who was taken. */
export interface Round {
  places: readonly number[];
  soFar: readonly number[];
  /** How many applicants have come, the current one the last of them. */
  seen: number;
  /** The applicant taken (from 1), once the round is over. */
  taken: number | null;
}

/** Columns of the queue: one row up to 25 applicants, rows of 20 up to a hundred (dots big enough on a
 *  phone), of 50 beyond. */
function columnsOf(n: number): number {
  if (n <= 25) return n;
  return n <= 100 ? 20 : 50;
}

/** A star for the best of all, revealed when the round is over. */
function Star({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? r : r * 0.45;
    return `${(x + radius * Math.cos(a)).toFixed(1)},${(y + radius * Math.sin(a)).toFixed(1)}`;
  });
  return <polygon points={points.join(" ")} fill={color} />;
}

/** The look-only band behind each row's first cells, and the threshold's marks. */
function Thresholds({
  rule,
  goal,
  cell,
  rowH,
  cols,
}: {
  rule: Rule;
  goal: Goal;
  cell: number;
  rowH: number;
  cols: number;
}) {
  const rows = Math.ceil(rule.applicants / cols);
  const band = Array.from({ length: rows }, (_, row) => {
    const inRow = Math.max(0, Math.min(cols, rule.look - row * cols));
    return inRow > 0 ? (
      <rect
        key={row}
        x={QUEUE.pad}
        y={QUEUE.top + row * rowH + 1}
        width={inRow * cell}
        height={rowH - 2}
        rx={4}
        className="fill-current"
        fillOpacity={0.1}
      />
    ) : null;
  });
  const mark = (after: number, dashed: boolean) => {
    if (after <= 0 || after >= rule.applicants) return null;
    const row = Math.floor(after / cols);
    const x = QUEUE.pad + (after % cols) * cell;
    const y = QUEUE.top + row * rowH;
    return (
      <line
        x1={x}
        y1={y - 2}
        x2={x}
        y2={y + rowH + 2}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray={dashed ? "3 2" : undefined}
      />
    );
  };
  return (
    <g>
      {band}
      {mark(rule.look, false)}
      {goal === "two" && rule.look_two > rule.look && mark(rule.look_two, true)}
    </g>
  );
}

/** One applicant's circle: not yet come, passed, a best (or second best) so far, the current one, taken. */
function Applicant({
  k,
  round,
  goal,
  x,
  y,
  r,
}: {
  k: number;
  round: Round;
  goal: Goal;
  x: number;
  y: number;
  r: number;
}) {
  const hue = useChartHue();
  const over = round.taken !== null;
  const come = k <= round.seen;
  const place = round.places[k - 1];
  const candidate = come && (round.soFar[k - 1] === 1 || (goal === "two" && round.soFar[k - 1] === 2));
  const fill = candidate ? hue(CANDIDATE_HUE) : "currentColor";
  const showPlace = over && r >= 9;
  return (
    <g>
      {come ? (
        <circle
          cx={x}
          cy={y}
          r={r}
          fill={fill}
          fillOpacity={candidate && round.soFar[k - 1] === 2 ? 0.45 : candidate ? 0.9 : 0.3}
        />
      ) : (
        <circle cx={x} cy={y} r={r * 0.6} fill="none" stroke="currentColor" strokeOpacity={over ? 0.45 : 0.3} />
      )}
      {k === round.seen && !over && (
        <circle cx={x} cy={y} r={r + 3} fill="none" stroke="currentColor" strokeWidth={2} />
      )}
      {k === round.taken && <circle cx={x} cy={y} r={r + 3} fill="none" stroke={hue(TAKEN_HUE)} strokeWidth={3} />}
      {over && place === 1 && <Star x={x} y={y} r={r * 0.9} color={hue(BEST_HUE)} />}
      {showPlace && place !== 1 && (
        <text
          x={x}
          y={y + 3.5}
          fontSize={Math.min(11, r)}
          textAnchor="middle"
          // On a coloured best so far the place is written light, readable on the colour.
          className={candidate ? "fill-white" : "fill-current"}
        >
          {place}
        </text>
      )}
    </g>
  );
}

/** The ladder under the queue: those come so far from the best to the worst, the current one at its place. */
function Ladder({ round, y }: { round: Round; y: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x0 = QUEUE.pad + 70;
  const x1 = QUEUE.width - QUEUE.pad - 70;
  const k = round.taken ?? round.seen;
  const place = round.soFar[k - 1];
  const at = (p: number) => (k === 1 ? (x0 + x1) / 2 : x0 + ((p - 1) / (k - 1)) * (x1 - x0));
  const ticks = Math.min(k, 200);
  return (
    <g>
      <line x1={x0} y1={y} x2={x1} y2={y} stroke="currentColor" strokeOpacity={0.5} />
      {Array.from({ length: ticks }, (_, i) => {
        const x = at(1 + (i * (k - 1)) / Math.max(1, ticks - 1));
        return <line key={i} x1={x} y1={y - 4} x2={x} y2={y + 4} stroke="currentColor" strokeOpacity={0.4} />;
      })}
      <line x1={at(place)} y1={y - 9} x2={at(place)} y2={y + 9} stroke={hue(TAKEN_HUE)} strokeWidth={3} />
      <text x={x0 - 6} y={y + 4} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.secretary.view.better")}
      </text>
      <text x={x1 + 6} y={y + 4} fontSize={13} className="fill-current">
        {t("experiments.secretary.view.worse")}
      </text>
    </g>
  );
}

/**
 * The round: every applicant a circle in the order they come, row by row; the
 * first `look` on a grey band (only looked at), the threshold a line after
 * them (for one of the best two a dashed one where a second best counts too);
 * those come filled, a best so far in colour (a second best so far paler),
 * the current one ringed, the one taken ringed in colour. When the round is
 * over the best of all is a star, wherever it came, and with room each circle
 * shows its place. Under it the ladder of those come so far, from the best to
 * the worst, the current one (or the one taken) at its place.
 */
export function QueueView({ rule, goal, round }: { rule: Rule; goal: Goal; round: Round }) {
  const { t } = useTranslation();
  const n = rule.applicants;
  const cols = columnsOf(n);
  const rows = Math.ceil(n / cols);
  const cell = (QUEUE.width - 2 * QUEUE.pad) / cols;
  const rowH = Math.min(cell, 44);
  const r = Math.max(2.5, Math.min(14, cell * 0.36, rowH * 0.36));
  const height = QUEUE.top + rows * rowH + QUEUE.ladder;
  return (
    <svg
      viewBox={`0 0 ${QUEUE.width} ${height.toFixed(1)}`}
      role="img"
      aria-label={t("experiments.secretary.view_queue")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={QUEUE.pad} y={16} fontSize={13} className="fill-current">
        {t("experiments.secretary.view.looked", { n: String(rule.look) })}
      </text>
      <Thresholds rule={rule} goal={goal} cell={cell} rowH={rowH} cols={cols} />
      {Array.from({ length: n }, (_, i) => (
        <Applicant
          key={i}
          k={i + 1}
          round={round}
          goal={goal}
          x={QUEUE.pad + ((i % cols) + 0.5) * cell}
          y={QUEUE.top + (Math.floor(i / cols) + 0.5) * rowH}
          r={r}
        />
      ))}
      <Ladder round={round} y={QUEUE.top + rows * rowH + QUEUE.ladder / 2} />
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 176, left: 34, right: 308, base: 146, top: 20 };

/** The chance of the goal for every number only looked at, `look_two` held where the rule has it. */
export function chanceCurve(rule: Rule, goal: Goal): number[] {
  return Array.from({ length: rule.applicants }, (_, look) =>
    chance({ ...rule, look, look_two: Math.max(look, rule.look_two) }, goal),
  );
}

/**
 * The rule's chance of the goal against how many are only looked at, from
 * none to all but the last: the curve, the limit for very many (dashed), the
 * best rule's number (a dashed upright) and the rule now (a dot).
 */
export function ChanceChart({
  rule,
  goal,
  curve,
  bestLook,
}: {
  rule: Rule;
  goal: Goal;
  curve: readonly number[];
  bestLook: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = Math.max(1, rule.applicants - 1);
  const top = Math.min(1, Math.ceil(Math.max(...curve, limit(goal)) * 11) / 10);
  const x = (look: number) => CHART.left + (look / span) * (CHART.right - CHART.left);
  const y = (p: number) => CHART.base - (p / top) * (CHART.base - CHART.top);
  const points = curve.map((p, look) => `${x(look).toFixed(1)},${y(p).toFixed(1)}`).join(" ");
  const pct = (p: number) => `${formatNumber(100 * p, 1, locale)} %`;
  const edge = (look: number) => (x(look) > (CHART.left + CHART.right) / 2 ? "end" : "start");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.secretary.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(limit(goal))}
        x2={CHART.right}
        y2={y(limit(goal))}
        stroke={hue(BEST_HUE)}
        strokeDasharray="4 3"
      />
      <line
        x1={x(bestLook)}
        y1={CHART.top}
        x2={x(bestLook)}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="3 3"
      />
      <polyline points={points} fill="none" stroke={hue(CANDIDATE_HUE)} strokeWidth={2} />
      <circle cx={x(rule.look)} cy={y(curve[rule.look])} r={4.5} fill={hue(TAKEN_HUE)} />
      <text x={CHART.right} y={y(limit(goal)) + 11} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.secretary.chart.limit")} ${pct(limit(goal))}`}
      </text>
      <text
        x={x(bestLook) + (edge(bestLook) === "end" ? -4 : 4)}
        y={CHART.top + 9}
        fontSize={9}
        textAnchor={edge(bestLook)}
        className="fill-current"
      >
        {`${t("experiments.secretary.chart.best")} ${formatNumber(bestLook, 0, locale)}`}
      </text>
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(100 * top, 0, locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.secretary.chart.axis_look")} ${formatNumber(span, 0, locale)}`}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t(`experiments.secretary.chart.axis_${goal}`)}
      </text>
    </svg>
  );
}

/** Places the rounds' bars count one by one; the rest share the last bar. */
export const BARS = 10;

/**
 * The places of those taken in many rounds, in per cent of the rounds: the
 * best, the second best and so on to the tenth, then the rest; over the first
 * bar the exact chance of the best (dashed), over the second the exact chance
 * of the second best.
 */
export function PlacesChart({ shares, exact }: { shares: readonly number[]; exact: readonly [number, number] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = Math.min(100, Math.ceil(Math.max(...shares, ...exact.map((e) => 100 * e)) / 10) * 10 + 10);
  const slot = (CHART.right - CHART.left) / shares.length;
  const y = (p: number) => CHART.base - (p / top) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.secretary.view_places")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {shares.map((share, i) => (
        <g key={i}>
          <rect
            x={CHART.left + i * slot + slot * 0.15}
            y={y(share)}
            width={slot * 0.7}
            height={CHART.base - y(share)}
            fill={i < 2 ? hue(CANDIDATE_HUE) : "currentColor"}
            fillOpacity={i < 2 ? 0.85 : 0.35}
          />
          <text
            x={CHART.left + (i + 0.5) * slot}
            y={CHART.base + 11}
            fontSize={9}
            textAnchor="middle"
            className="fill-current"
          >
            {i < BARS ? formatNumber(i + 1, 0, locale) : t("experiments.secretary.rounds.rest")}
          </text>
        </g>
      ))}
      {exact.map((e, i) => (
        <line
          key={i}
          x1={CHART.left + i * slot}
          y1={y(100 * e)}
          x2={CHART.left + (i + 1) * slot}
          y2={y(100 * e)}
          stroke={hue(TAKEN_HUE)}
          strokeWidth={2}
          strokeDasharray="3 2"
        />
      ))}
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(top, 0, locale)}
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.secretary.rounds.axis_place")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.secretary.rounds.axis_share")}
      </text>
    </svg>
  );
}

/** The trick's chart: the share only looked at on the x axis, the chance on the y axis, both 0 to 0.6. */
const TRICK = { ...CHART, height: 186, base: 156, most: 0.6 };

/**
 * Why the same 37 % twice: the chance of the best against the share only
 * looked at, for ten applicants (dots), a hundred (a thin line) and very many
 * (`−x·ln x`), and the diagonal where the chance equals the share. The limit's
 * top touches the diagonal: at `x = 1/e` the chance is `1/e` too.
 */
export function TrickView({ ten, hundred }: { ten: readonly number[]; hundred: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (share: number) => TRICK.left + (share / TRICK.most) * (TRICK.right - TRICK.left);
  const y = (p: number) => TRICK.base - (p / TRICK.most) * (TRICK.base - TRICK.top);
  const steps = Array.from({ length: 121 }, (_, i) => (i + 0.5) / 200);
  const curve = steps.map((s) => `${x(s).toFixed(1)},${y(-s * Math.log(s)).toFixed(1)}`).join(" ");
  const line = hundred
    .slice(0, 61)
    .map((p, look) => `${x(look / 100).toFixed(1)},${y(p).toFixed(1)}`)
    .join(" ");
  const e = Math.exp(-1);
  const n = (v: number, d: number) => formatNumber(v, d, locale);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.secretary.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <line
        x1={x(0)}
        y1={y(0)}
        x2={x(TRICK.most)}
        y2={y(TRICK.most)}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 3"
      />
      <polyline points={curve} fill="none" stroke={hue(BEST_HUE)} strokeWidth={2} />
      <polyline points={line} fill="none" stroke={hue(CANDIDATE_HUE)} strokeWidth={1.2} />
      {ten.slice(0, 7).map((p, look) => (
        <circle key={look} cx={x(look / 10)} cy={y(p)} r={3.5} fill={hue(TAKEN_HUE)} />
      ))}
      <circle cx={x(e)} cy={y(e)} r={5} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <text x={x(e) + 8} y={y(e) - 6} fontSize={9} className="fill-current">
        {`1/e = ${n(e, 3)}`}
      </text>
      <text x={x(TRICK.most) - 4} y={y(TRICK.most) + 12} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.secretary.trick.diagonal")}
      </text>
      <text x={TRICK.left - 4} y={TRICK.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        {n(TRICK.most, 1)}
      </text>
      <text x={TRICK.left - 4} y={TRICK.base} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={TRICK.right} y={TRICK.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {`${t("experiments.secretary.trick.axis_share")} ${n(TRICK.most, 1)}`}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.secretary.trick.axis_chance")}
      </text>
    </svg>
  );
}
