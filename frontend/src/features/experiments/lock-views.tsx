/**
 * The drawings of the lock's page: `SceneView`, the lock cut open with the key in it, and
 * `KeysChart`, how many keys there are for four to seven pins.
 *
 * Apart from `lock-page.tsx` from the first line (the size limits): the page holds the state and
 * the play, `lock-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/lock.ts`); the shapes are drawn, not measured.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { byPins, type Lock, type LockFigures } from "./simulate/lock";
import { STAGE, VIEW_FRAME } from "./stage";

/** The section in its own units: the shell from `left` to `right`, its top, the shear line, the
 *  plug's foot; the first pin, the pins' widest spacing, the room for all of them and
 *  a pin's width; where a key's cut of depth 1 lies, how
 *  far the deepest is under it, the blade's back, and where a pin rests without a key. */
const S = {
  ...{ width: 560, height: 296, left: 52, right: 412, top: 14, line: 150, foot: 252 },
  ...{ first: 92, apart: 72, long: 288, pin: 15, high: 190, deep: 42, back: 246, rest: 238 },
} as const;
/** A driver pin's length: it reaches across the line when no key lifts it. */
const DRIVER = 56;
const FLAT = 8;
/** The lock from the front, beside the section: its middle, the housing's and the plug's radius. */
const FRONT = { cx: 490, cy: 206, shell: 52, plug: 32 } as const;
const KEY_HUE = 1;
const PIN_HUE = 0;
const SPACER_HUE = 4;

/** How far the key is in, 0 to 1, and by how many degrees the cylinder is turned. */
export interface Motion {
  into: number;
  turn: number;
}

/** Pin `i` of `pins`: few pins stand further apart, so that the lock is always filled. */
const pinX = (i: number, pins: number) => S.first + i * Math.min(S.apart, S.long / (pins - 1));

/** The key's upper edge from the bow to the tip, for a key all the way in. */
function edgeOf(lock: Lock): [x: number, y: number][] {
  const cut = (a: number) => S.high + ((a - 1) / (lock.depths - 1)) * S.deep;
  const pins = lock.key.length;
  const last = pinX(pins - 1, pins);
  const flats = lock.key.flatMap((a, i): [number, number][] => [
    [pinX(i, pins) - FLAT, cut(a)],
    [pinX(i, pins) + FLAT, cut(a)],
  ]);
  return [[S.left - 4, S.high - 6], [S.left + 14, S.high - 6], ...flats, [last + 30, S.back - 4]];
}

/** The edge's height at `x`, or null beside the key. */
function edgeAt(edge: readonly [number, number][], x: number): number | null {
  for (let i = 1; i < edge.length; i++) {
    const [[x0, y0], [x1, y1]] = [edge[i - 1], edge[i]];
    if (x >= x0 && x <= x1) return x1 === x0 ? y1 : y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return x < edge[0][0] ? edge[0][1] : null;
}

/** The key: its bow, mostly outside the lock, and its blade with the cuts. */
function KeyShape({ edge, shift }: { edge: readonly [number, number][]; shift: number }) {
  const hue = useChartHue();
  const tip = edge[edge.length - 1][0];
  const blade = [...edge, [tip, S.back], [S.left - 4, S.back]].map(([x, y]) => `${x},${y.toFixed(1)}`).join(" ");
  return (
    <g transform={`translate(${shift.toFixed(1)},0)`} fill={hue(KEY_HUE)} fillOpacity={0.75}>
      <polygon points={blade} />
      <path
        fillRule="evenodd"
        d={`M${S.left - 4},180 h-22 a18,36 0 0 0 0,72 h22 Z M${S.left - 30},216 m-7,0 a7,7 0 1 0 14,0 a7,7 0 1 0 -14,0 Z`}
      />
    </g>
  );
}

/** One stack in its bore: the key pin on the key, a spacer where the lock has a master key too,
 *  the driver pin and its spring. `tip` is where the key pin's point rests. */
function Stack({ lock, at, tip }: { lock: Lock; at: number; tip: number }) {
  const hue = useChartHue();
  const unit = S.deep / (lock.depths - 1);
  const [c, m] = [lock.code[at], lock.mastered ? lock.master[at] : lock.code[at]];
  const low = tip - (S.high - S.line) - (Math.min(c, m) - 1) * unit;
  const upper = low - Math.abs(c - m) * unit;
  const top = upper - DRIVER;
  const x = pinX(at, lock.code.length);
  const [x0, x1] = [x - S.pin / 2, x + S.pin / 2];
  const coil = Array.from({ length: 9 }, (_, k) => {
    const y = S.top + 6 + ((top - S.top - 6) * k) / 8;
    return `${k % 2 ? x1 - 2 : x0 + 2},${y.toFixed(1)}`;
  }).join(" ");
  return (
    <g stroke="var(--bg-surface-2)" strokeWidth={1.4}>
      <polyline points={coil} fill="none" stroke="currentColor" />
      <rect x={x0} y={top} width={S.pin} height={DRIVER} fill="currentColor" fillOpacity={0.7} />
      {upper < low && <rect x={x0} y={upper} width={S.pin} height={low - upper} fill={hue(SPACER_HUE)} />}
      <path d={`M${x0},${low} H${x1} V${tip - 6} L${x},${tip} L${x0},${tip - 6} Z`} fill={hue(PIN_HUE)} />
    </g>
  );
}

/** The lock from the front: the housing, the plug with its keyway and the key in it, turned. */
function Front({ turn, free }: { turn: number; free: boolean }) {
  const hue = useChartHue();
  const { cx, cy, shell, plug } = FRONT;
  return (
    <g>
      <circle cx={cx} cy={cy} r={shell} fill="currentColor" fillOpacity={0.16} stroke="currentColor" />
      <g transform={`rotate(${turn.toFixed(1)} ${cx} ${cy})`}>
        <circle
          cx={cx}
          cy={cy}
          r={plug}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={free ? 2.5 : 1.5}
          strokeDasharray={free ? undefined : "4 3"}
        />
        <rect x={cx - 5} y={cy - 16} width={10} height={40} rx={2} fill="currentColor" fillOpacity={0.35} />
        <rect x={cx - 2.5} y={cy - 14} width={5} height={36} rx={1} fill={hue(KEY_HUE)} />
      </g>
    </g>
  );
}

/** Under each pin the key's cut there and whether the pin is right (✓), too high (↑) or too low (↓). */
function Marks({ lock, shown }: { lock: Lock; shown: LockFigures }) {
  return (
    <g textAnchor="middle" className="fill-current" fontSize={14}>
      {shown.off.map((off, i) => (
        <text key={i} x={pinX(i, shown.off.length)} y={S.foot + 32} fontWeight={off === 0 ? 700 : 400}>
          {`${lock.key[i]} ${off === 0 ? "✓" : off > 0 ? "↑" : "↓"}`}
        </text>
      ))}
    </g>
  );
}

/**
 * The lock cut open from the side: the housing above, the plug below, between them the shear line
 * (dashed); the key from the left, the pins riding on its edge, each pressed down by its spring;
 * under each pin the key's cut and whether the pin is right. Beside it the lock from the front, its
 * plug turned if nothing blocks it.
 */
export function SceneView({ lock, shown, motion }: { lock: Lock; shown: LockFigures; motion: Motion }) {
  const { t } = useTranslation();
  const shift = (motion.into - 1) * (S.right - S.left);
  const edge = edgeOf(lock);
  const tipAt = (i: number) => Math.min(S.rest, edgeAt(edge, pinX(i, lock.code.length) - shift) ?? S.rest);
  const inside = motion.into >= 1;
  return (
    <svg
      viewBox={`0 0 ${S.width} ${S.height}`}
      role="img"
      aria-label={t("experiments.lock.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={S.left} y={4} width={S.right - S.left} height={S.line - 4} fill="currentColor" fillOpacity={0.16} />
      <rect
        x={S.left}
        y={S.line}
        width={S.right - S.left}
        height={S.foot - S.line}
        fill="currentColor"
        fillOpacity={0.07}
      />
      {lock.code.map((_, i) => (
        <rect
          key={i}
          x={pinX(i, lock.code.length) - S.pin / 2 - 1.5}
          y={S.top}
          width={S.pin + 3}
          height={S.rest - S.top}
          fill="var(--bg-surface-2)"
        />
      ))}
      <KeyShape edge={edge} shift={shift} />
      {lock.code.map((_, i) => (
        <Stack key={i} lock={lock} at={i} tip={tipAt(i)} />
      ))}
      <line
        x1={S.left - 8}
        y1={S.line}
        x2={S.right + 12}
        y2={S.line}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="7 4"
      />
      <text x={S.right + 6} y={S.line - 10} fontSize={14} className="fill-current">
        {t("experiments.lock.play.line")}
      </text>
      {inside && <Marks lock={lock} shown={shown} />}
      <Front turn={motion.turn} free={inside && shown.opens} />
    </svg>
  );
}

/** The chart in its own units; its scale runs over the powers of ten up to `most`. */
const C = { width: 400, height: 230, left: 44, right: 296, top: 16, base: 196 } as const;
const SERIES = [
  { key: "all", hue: 5, dash: "2 3" },
  { key: "keys", hue: PIN_HUE, dash: undefined },
  { key: "mastered", hue: SPACER_HUE, dash: "7 4" },
] as const;

/** How many keys four to seven pins allow, on a scale of powers of ten: every row of cuts, those
 *  the makers' rule leaves, and those to each key that fits a lock with a master key. */
export function KeysChart({ depths, step }: { depths: number; step: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = byPins(depths, step);
  const powers = Math.ceil(Math.log10(rows[rows.length - 1][1]));
  const x = (pins: number) => C.left + 16 + ((pins - 4) / 3) * (C.right - C.left - 32);
  const y = (keys: number) => C.base - (Math.log10(keys) / powers) * (C.base - C.top);
  const ends = SERIES.map((_, s) => y(rows[rows.length - 1][s + 1]) + 4);
  // The upper two run close together: their words stand at least a line apart.
  ends[0] = Math.min(ends[0], ends[1] - 13);
  return (
    <svg
      viewBox={`0 0 ${C.width} ${C.height}`}
      role="img"
      aria-label={t("experiments.lock.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {Array.from({ length: powers + 1 }, (_, p) => (
        <g key={p}>
          <line x1={C.left} x2={C.right} y1={y(10 ** p)} y2={y(10 ** p)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={C.left - 5} y={y(10 ** p) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {p < 4 ? formatNumber(10 ** p, 0, locale) : <PowerOfTen power={p} />}
          </text>
        </g>
      ))}
      {SERIES.map((series, s) => (
        <g key={series.key}>
          <polyline
            points={rows.map((row) => `${x(row[0])},${y(row[s + 1]).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(series.hue)}
            strokeWidth={2.2}
            strokeDasharray={series.dash}
          />
          {rows.map((row) => (
            <circle key={row[0]} cx={x(row[0])} cy={y(row[s + 1])} r={3.4} fill={hue(series.hue)} />
          ))}
          <text x={C.right - 8} y={ends[s]} fontSize={12} className="fill-current">
            {t(`experiments.lock.chart.${series.key}`)}
          </text>
        </g>
      ))}
      {rows.map(([pins]) => (
        <text key={pins} x={x(pins)} y={C.base + 15} fontSize={12} textAnchor="middle" className="fill-current">
          {pins}
        </text>
      ))}
      <text x={(C.left + C.right) / 2} y={C.height - 5} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.lock.chart.pins")}
      </text>
    </svg>
  );
}

/** 10 with its power raised, as an axis writes it. */
function PowerOfTen({ power }: { power: number }) {
  return (
    <>
      10
      <tspan dy={-4} fontSize={8}>
        {power}
      </tspan>
    </>
  );
}
