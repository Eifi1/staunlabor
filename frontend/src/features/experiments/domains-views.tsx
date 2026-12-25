/**
 * The drawings of the page of iron's hidden magnets: `NailView` (the nail cut open in its coil, each domain in the
 * colour of its direction), `LoopChart` (the magnetisation against the field, there and back), `JumpChart` (the jumps of
 * the last ride) and `TrickView` (the same eight domains before and after). The page (`domains-page.tsx`) holds the state
 * and the play, `domains-sections.tsx` the text below it. Every number drawn is the port's (`simulate/domains.ts`).
 */

import { memo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FULL_T, type Jump, type Loop } from "./simulate/domains";
import { STAGE, VIEW_FRAME } from "./stage";

/** The two directions' colours, and the reader's own nail in the charts. */
const RIGHT_HUE = 1;
const LEFT_HUE = 0;

/** The strongest field the coil gives, either way: the slider's and the charts' ends. */
export const MOST_FIELD = 6;

/** A nail that lies in the coil: its domains row by row, across and along. */
interface Lying {
  rows: number;
  cols: number;
  regions: readonly number[];
}

/** The scene in its own units: where the nail's body lies, a domain's side, the coil's turns. */
const SCENE = { width: 640, height: 300, left: 66, middle: 146, turns: 12, coil: 106 };

/** The domains of one direction as one path, neighbours in a row drawn in one stroke. */
function runs({ rows, cols, regions }: Lying, side: number, top: number, which: number): string {
  let path = "";
  for (let row = 0; row < rows; row++) {
    let from = -1;
    for (let col = 0; col <= cols; col++) {
      const in_ = col < cols && regions[row * cols + col] === which;
      if (in_ && from < 0) from = col;
      if (!in_ && from >= 0) {
        const wide = ((col - from) * side).toFixed(2);
        path += `M${(SCENE.left + from * side).toFixed(2)},${(top + row * side).toFixed(2)}h${wide}v${side}h-${wide}z`;
        from = -1;
      }
    }
  }
  return path;
}

/** A turn of the coil cut across: a dot where the current comes out of the page, a cross where it goes in. */
function Turn({ x, y, out, strength }: { x: number; y: number; out: boolean; strength: number }) {
  return (
    <g stroke="currentColor" strokeWidth={1.5}>
      <circle cx={x} cy={y} r={9} fill="none" strokeOpacity={0.6} />
      {strength > 0 && out && <circle cx={x} cy={y} r={1 + 3 * strength} fill="currentColor" stroke="none" />}
      {strength > 0 && !out && (
        <path d={`M${x - 5},${y - 5}l10,10M${x + 5},${y - 5}l-10,10`} strokeWidth={0.6 + 2 * strength} />
      )}
    </g>
  );
}

/** The coil's field as an arrow over the nail, as long as it is strong. */
function FieldArrow({ field }: { field: number }) {
  if (field === 0) return null;
  const way = Math.sign(field);
  const long = 14 + 90 * Math.min(1, Math.abs(field) / MOST_FIELD);
  const tip = 330 + way * long;
  return (
    <path
      d={`M330,16H${tip}M${tip - way * 9},10L${tip},16L${tip - way * 9},22`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
    />
  );
}

/** The nail cut open along its length, head left and point right, in the coil whose turns are cut across. */
export const NailView = memo(function NailView({ rows, cols, regions, field }: Lying & { field: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.domains.view.${key}`, o);
  const side = 504 / Math.max(cols, 3 * rows);
  const [wide, high] = [cols * side, rows * side];
  const top = SCENE.middle - high / 2;
  const right = SCENE.left + wide;
  const nail = { rows, cols, regions };
  const strength = Math.min(1, Math.abs(field) / MOST_FIELD);
  const turns = Array.from({ length: SCENE.turns }, (_, k) => SCENE.left + 21 + k * 42);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.domains.view_nail")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={21} fontSize={16} className="fill-current">
        {v("field", { field: formatNumber(field, 2, locale) })}
      </text>
      <FieldArrow field={field} />
      {turns.map((x) => (
        <g key={x}>
          <Turn x={x} y={SCENE.middle - SCENE.coil} out={field > 0} strength={strength} />
          <Turn x={x} y={SCENE.middle + SCENE.coil} out={field < 0} strength={strength} />
        </g>
      ))}
      <rect
        x={SCENE.left - 20}
        y={top - 10}
        width={18}
        height={high + 20}
        rx={4}
        className="fill-current"
        fillOpacity={0.35}
      />
      <path
        d={`M${right + 2},${top}L${right + 52},${SCENE.middle}L${right + 2},${top + high}z`}
        className="fill-current"
        fillOpacity={0.35}
      />
      <path d={runs(nail, side, top, 1)} fill={hue(RIGHT_HUE)} />
      <path d={runs(nail, side, top, -1)} fill={hue(LEFT_HUE)} />
      <g fontSize={16}>
        <rect x={66} y={276} width={14} height={14} fill={hue(LEFT_HUE)} />
        <text x={86} y={289} className="fill-current">
          {`← ${v("left")}`}
        </text>
        <rect x={346} y={276} width={14} height={14} fill={hue(RIGHT_HUE)} />
        <text x={366} y={289} className="fill-current">
          {`${v("right")} →`}
        </text>
      </g>
    </svg>
  );
});

/** The charts' frame in their own units, the same width so that a jump stands under its place in the loop. */
const CHART = { width: 340, left: 44, right: 328 };
const LOOP = { height: 210, top: 24, base: 170 };
const JUMPS = { height: 142, top: 24, base: 104 };

const clamp = (value: number) => Math.min(MOST_FIELD, Math.max(-MOST_FIELD, value));
const fieldX = (field: number) =>
  CHART.left + ((clamp(field) + MOST_FIELD) / (2 * MOST_FIELD)) * (CHART.right - CHART.left);
const loopY = (m: number) => LOOP.base - ((m + 1) / 2) * (LOOP.base - LOOP.top);

/** A branch of the loop as stairs: level to the next jump, then up or down it. */
function stairs(points: readonly [number, number][], from: number): string {
  const steps = points.map(([field, m]) => `H${fieldX(field).toFixed(1)}V${loopY(m).toFixed(1)}`).join("");
  return `M${fieldX(-from * MOST_FIELD).toFixed(1)},${loopY(-from).toFixed(1)}${steps}H${fieldX(from * MOST_FIELD).toFixed(1)}`;
}

/** The field's axis under a chart: its line, −6, 0 and 6, and its name. */
function FieldAxis({ base }: { base: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <>
      <line x1={CHART.left} y1={base} x2={CHART.right} y2={base} stroke="currentColor" />
      {[-MOST_FIELD, 0, MOST_FIELD].map((field) => (
        <text key={field} x={fieldX(field)} y={base + 14} textAnchor="middle" className="fill-current">
          {formatNumber(field, 0, locale)}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={base + 30} textAnchor="middle" className="fill-current">
        {t("experiments.domains.chart.field")}
      </text>
    </>
  );
}

/** The magnetisation against the field: the nail's whole loop, pale, and the way the reader's nail has gone. */
export function LoopChart({ loop, trail }: { loop: Loop; trail: readonly [number, number][] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [field, m] = trail[trail.length - 1];
  const way = trail.map(([h, share]) => `${fieldX(h).toFixed(1)},${loopY(share).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${LOOP.height}`}
      role="img"
      aria-label={t("experiments.domains.view_loop")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11}>
        <FieldAxis base={LOOP.base} />
        <text x={6} y={13} className="fill-current">
          {t("experiments.domains.chart.magnetisation")}
        </text>
        {[1, 0, -1].map((share) => (
          <text key={share} x={CHART.left - 4} y={loopY(share) + 4} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)} %`}
          </text>
        ))}
      </g>
      <g stroke="currentColor" strokeOpacity={0.3}>
        <line x1={fieldX(0)} y1={LOOP.top} x2={fieldX(0)} y2={LOOP.base} />
        <line x1={CHART.left} y1={loopY(0)} x2={CHART.right} y2={loopY(0)} />
      </g>
      <g fill="none" stroke="currentColor" strokeOpacity={0.55} strokeWidth={1.2}>
        <path d={stairs(loop.up, 1)} />
        <path d={stairs(loop.down, -1)} />
      </g>
      <polyline points={way} fill="none" stroke={hue(RIGHT_HUE)} strokeWidth={2.4} strokeLinejoin="round" />
      <circle cx={fieldX(field)} cy={loopY(m)} r={4.5} fill={hue(RIGHT_HUE)} />
    </svg>
  );
}

/** The jumps of the last ride in one direction, each a line at its field, as high as domains turned at once. */
export function JumpChart({ jumps }: { jumps: readonly Jump[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const largest = jumps.reduce((most, jump) => Math.max(most, jump.size), 0);
  const highest = Math.max(10, largest);
  const y = (size: number) => JUMPS.base - (size / highest) * (JUMPS.base - JUMPS.top);
  const lines = jumps
    .map(({ field, size }) => `M${fieldX(field).toFixed(1)},${JUMPS.base}V${y(size).toFixed(1)}`)
    .join("");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${JUMPS.height}`}
      role="img"
      aria-label={t("experiments.domains.view_jumps")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11}>
        <FieldAxis base={JUMPS.base} />
        <text x={6} y={13} className="fill-current">
          {t("experiments.domains.chart.size")}
        </text>
        <text x={CHART.left - 4} y={JUMPS.top + 4} textAnchor="end" className="fill-current">
          {formatNumber(highest, 0, locale)}
        </text>
        <text x={CHART.left - 4} y={JUMPS.base + 1} textAnchor="end" className="fill-current">
          {formatNumber(0, 0, locale)}
        </text>
        {jumps.length === 0 && (
          <text
            x={(CHART.left + CHART.right) / 2}
            y={(JUMPS.top + JUMPS.base) / 2}
            textAnchor="middle"
            className="fill-current"
          >
            {t("experiments.domains.chart.none")}
          </text>
        )}
      </g>
      <path d={lines} fill="none" stroke={hue(RIGHT_HUE)} strokeWidth={1.4} />
    </svg>
  );
}

/** The trick's drawing in its own units: two bars of four by two domains, one above the other. */
const TRICK = { width: 340, height: 192, left: 12, side: 32, bars: [28, 124] };
/** The eight domains, cancelled and all alike. */
const CANCELLED = [1, -1, 1, -1, -1, 1, -1, 1];
const ALIKE = CANCELLED.map(() => 1);

/** One domain: its colour and its arrow, as long in either bar. */
function Domain({ x, y, way }: { x: number; y: number; way: number }) {
  const hue = useChartHue();
  const wide = 1.5 * TRICK.side;
  const [cx, cy] = [x + wide / 2, y + TRICK.side / 2];
  const tip = cx + way * 15;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={wide}
        height={TRICK.side}
        fill={hue(way > 0 ? RIGHT_HUE : LEFT_HUE)}
        fillOpacity={0.3}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <path
        d={`M${cx - way * 15},${cy}H${tip}M${tip - way * 7},${cy - 6}L${tip},${cy}L${tip - way * 7},${cy + 6}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
      />
    </g>
  );
}

/** The same eight domains twice, each full: against one another they add up to nothing, turned alike to iron's most. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string) => t(`experiments.domains.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.domains.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[CANCELLED, ALIKE].map((ways, bar) => {
        const top = TRICK.bars[bar];
        const mean = (ways.reduce((sum, way) => sum + way, 0) / ways.length) * FULL_T;
        return (
          <g key={top}>
            <text x={TRICK.left} y={top - 9} fontSize={13} className="fill-current">
              {v(bar === 0 ? "before" : "after")}
            </text>
            {ways.map((way, k) => (
              <Domain
                key={k}
                x={TRICK.left + (k % 4) * 1.5 * TRICK.side}
                y={top + Math.floor(k / 4) * TRICK.side}
                way={way}
              />
            ))}
            <text x={TRICK.left + 6 * TRICK.side + 12} y={top + TRICK.side - 4} fontSize={13} className="fill-current">
              {v("mean")}
            </text>
            <text
              x={TRICK.left + 6 * TRICK.side + 12}
              y={top + TRICK.side + 18}
              fontSize={18}
              fontWeight={600}
              className="fill-current"
            >
              {`${formatNumber(mean, 2, locale)} T`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
