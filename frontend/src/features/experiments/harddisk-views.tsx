/**
 * The drawings of the page of the head that flies over the disc: `SceneView` (the disc and the arm from above), `HeadView`
 * (the gap under the head, to scale), `PiecesChart`, and where a fetch stands on the screen (`shownSeconds`).
 *
 * Apart from `harddisk-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `harddisk-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/harddisk.ts`).
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BIT_NM, figures, INNER_MM, MOST_PIECES, OUTER_MM, TURN_MS, type Fetch, type Setup } from "./simulate/harddisk";
import { STAGE, VIEW_FRAME } from "./stage";

/** The three parts of a fetch wear these hues everywhere: the swing, the wait, the reading. */
const PART_HUES = [0, 3, 1] as const;
const PARTS = ["swing", "wait", "read"] as const;

/** Screen seconds for a millisecond of the drive: a turn takes one second. */
const SLOW_S = 1 / TURN_MS;
/** The reading is shown for at least this long, ms, and for at most one turn. */
const LEAST_READ_MS = 0.4;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const shownRead = (piece: Fetch) => clamp(piece.read_ms, LEAST_READ_MS, TURN_MS);

/** How long one fetch takes on the screen, s. */
export function shownSeconds(piece: Fetch): number {
  return (piece.swing_ms + piece.wait_ms + shownRead(piece)) * SLOW_S;
}

/** How much of the swing, the wait and the reading is done, 0 to 1 each, so many screen seconds after the start. */
function progress(piece: Fetch, seconds: number): [number, number, number] {
  const ms = seconds / SLOW_S;
  const part = (from: number, long: number) => (long > 0 ? clamp((ms - from) / long, 0, 1) : ms >= from ? 1 : 0);
  return [
    part(0, piece.swing_ms),
    part(piece.swing_ms, piece.wait_ms),
    part(piece.swing_ms + piece.wait_ms, shownRead(piece)),
  ];
}

/** The scene in its own units, narrow so that its words are read on a phone: the disc's middle, its edge and the arm. */
const SCENE = { width: 360, height: 306, x: 130, y: 128, edge: 122, words: 270 };
const PX_PER_MM = 118 / OUTER_MM;
/** The arm's pivot: how far from the disc's middle, in which direction, and how long the arm is. */
const PIVOT = { away: 148, angle: Math.PI / 6 };
const ARM = 135;
const PIVOT_AT = [SCENE.x + PIVOT.away * Math.cos(PIVOT.angle), SCENE.y + PIVOT.away * Math.sin(PIVOT.angle)] as const;
const BAR = { left: 20, width: 320, y: 264, height: 13 };

/** The head's direction from the disc's middle at a radius, px: where the arm's circle crosses the track. */
function headAngle(radius: number): number {
  const cos = (radius ** 2 + PIVOT.away ** 2 - ARM ** 2) / (2 * radius * PIVOT.away);
  return PIVOT.angle - Math.acos(clamp(cos, -1, 1));
}

const at = (radius: number, angle: number): [number, number] => [
  SCENE.x + radius * Math.cos(angle),
  SCENE.y + radius * Math.sin(angle),
];

/** An arc of a track, clockwise from one direction over an angle. */
function arc(radius: number, from: number, over: number): string {
  const [x1, y1] = at(radius, from);
  const [x2, y2] = at(radius, from + Math.min(over, 2 * Math.PI - 0.01));
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${radius} ${radius} 0 ${over > Math.PI ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

/** The disc from above, with the piece on its track and a mark that shows it turning. */
function Disc({ piece, seconds, spun, read }: { piece: Fetch; seconds: number; spun: number; read: number }) {
  const hue = useChartHue();
  const radius = piece.to_mm * PX_PER_MM;
  // The disc turns anticlockwise; the piece's front end is under the head when the wait is over.
  const arrives = (piece.swing_ms + piece.wait_ms) * SLOW_S;
  const front = headAngle(radius) - 2 * Math.PI * (seconds - arrives);
  const over = (2 * Math.PI * shownRead(piece)) / TURN_MS;
  const mark = -2 * Math.PI * spun;
  const inner = INNER_MM * PX_PER_MM;
  return (
    <g>
      <circle cx={SCENE.x} cy={SCENE.y} r={SCENE.edge} fill="currentColor" fillOpacity={0.12} stroke="currentColor" />
      {[mark, mark + Math.PI].map((angle, i) => {
        const [x1, y1] = at(inner + 3, angle);
        const [x2, y2] = at(SCENE.edge - 3, angle);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeOpacity={0.25} />;
      })}
      <circle cx={SCENE.x} cy={SCENE.y} r={radius} fill="none" stroke="currentColor" strokeOpacity={0.45} />
      <path
        data-testid="piece"
        d={arc(radius, front, over)}
        fill="none"
        stroke={hue(PART_HUES[2])}
        strokeWidth={7}
        strokeOpacity={read > 0 ? 1 : 0.75}
      />
      <circle cx={SCENE.x} cy={SCENE.y} r={inner - 8} fill="var(--bg-surface-2)" stroke="currentColor" />
      <circle cx={SCENE.x} cy={SCENE.y} r={4} fill="currentColor" />
    </g>
  );
}

function Arm({ radius }: { radius: number }) {
  const [x, y] = at(radius, headAngle(radius));
  const [px, py] = PIVOT_AT;
  return (
    <g data-testid="arm">
      <line x1={px} y1={py} x2={x} y2={y} stroke="currentColor" strokeWidth={6} strokeLinecap="round" />
      <circle cx={px} cy={py} r={12} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={3} />
      <circle cx={x} cy={y} r={6} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2.5} />
    </g>
  );
}

/** The disc and its arm fetching one piece, and what its three parts have taken so far. */
export function SceneView({ piece, seconds, spun }: { piece: Fetch; seconds: number; spun: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const done = progress(piece, seconds);
  const ms = [piece.swing_ms, piece.wait_ms, piece.read_ms].map((long, i) => long * done[i]);
  const whole = piece.swing_ms + piece.wait_ms + piece.read_ms;
  // Off gently and to a stop gently: the model knows how long a swing takes, not its course.
  const swung = done[0] ** 2 * (3 - 2 * done[0]);
  const radius = (piece.from_mm + (piece.to_mm - piece.from_mm) * swung) * PX_PER_MM;
  const text = (v: number) =>
    `${v > 0 && v < 1 ? formatSig(v, locale, 2) : formatNumber(v, v < 100 ? 1 : 0, locale)}\u00a0ms`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.harddisk.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Disc piece={piece} seconds={seconds} spun={spun} read={done[2]} />
      <Arm radius={radius} />
      {PARTS.map((part, i) => {
        const y = 22 + 40 * i;
        const before = ms.slice(0, i).reduce((sum, v) => sum + v, 0);
        return (
          <g key={part}>
            <rect x={SCENE.words} y={y - 9} width={10} height={10} fill={hue(PART_HUES[i])} />
            <text x={SCENE.words + 14} y={y} fontSize={12} className="fill-current">
              {t(`experiments.harddisk.scene.${part}`)}
            </text>
            <text x={SCENE.words + 14} y={y + 16} fontSize={13} fontWeight={600} className="fill-current">
              {text(ms[i])}
            </text>
            <rect
              x={BAR.left + (BAR.width * before) / whole}
              y={BAR.y}
              width={(BAR.width * ms[i]) / whole}
              height={BAR.height}
              fill={hue(PART_HUES[i])}
            />
          </g>
        );
      })}
      <rect
        x={BAR.left}
        y={BAR.y}
        width={BAR.width}
        height={BAR.height}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <g fontSize={12} className="fill-current">
        <text x={BAR.left} y={BAR.y + 29}>
          {t("experiments.harddisk.scene.together")}
        </text>
        <text x={BAR.left + BAR.width} y={BAR.y + 29} textAnchor="end" fontWeight={600}>
          {text(ms[0] + ms[1] + ms[2])}
        </text>
      </g>
    </svg>
  );
}

/** The gap under the head: across and up to one scale, two pixels a nanometre. */
const GAP = {
  width: 360,
  height: 192,
  left: 20,
  right: 340,
  surface: 142,
  layer: 22,
  scale: 2,
  head: [120, 220],
} as const;

/** The head over the bits, its height and their length to one scale. */
export function HeadView({ heightNm, signal }: { heightNm: number; signal: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, surface, layer, scale, head } = GAP;
  const bit = BIT_NM * scale;
  const bottom = surface - heightNm * scale;
  const bits = Array.from({ length: Math.ceil((right - left) / bit) }, (_, i) => left + i * bit);
  const [named] = bits.slice(-2);
  const nm = (v: number, digits: number) => `${formatNumber(v, digits, locale)}\u00a0nm`;
  const percent = 100 * signal;
  return (
    <svg
      viewBox={`0 0 ${GAP.width} ${GAP.height}`}
      role="img"
      aria-label={t("experiments.harddisk.view_head")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bits.map((x, i) => {
        const width = Math.min(bit, right - x);
        const middle = x + width / 2;
        const up = i % 2 === 0;
        const [tail, tip] = up ? [surface + layer - 4, surface + 5] : [surface + 4, surface + layer - 5];
        return (
          <g key={x}>
            <rect
              x={x}
              y={surface}
              width={width}
              height={layer}
              fill={hue(PART_HUES[2])}
              fillOpacity={up ? 0.45 : 0.15}
              stroke="currentColor"
              strokeOpacity={0.5}
            />
            {width > bit / 2 && (
              <path
                d={`M${middle} ${tail}V${tip}m-4 ${up ? 4 : -4}l4 ${up ? -4 : 4}l4 ${up ? 4 : -4}`}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
              />
            )}
          </g>
        );
      })}
      <rect
        data-testid="head"
        x={head[0]}
        y={bottom - 26}
        width={head[1] - head[0]}
        height={26}
        fill="currentColor"
        fillOpacity={0.55}
      />
      <line x1={head[1] + 10} y1={bottom} x2={head[1] + 10} y2={surface} stroke="currentColor" strokeWidth={1.5} />
      <path
        d={`M${named} ${surface + layer + 5}h${bit}m0 -3v6m${-bit} 0v-6`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <g fontSize={12} className="fill-current">
        <text x={head[0] - 8} y={bottom - 9} textAnchor="end">
          {t("experiments.harddisk.scene.head")}
        </text>
        <text x={head[1] + 17} y={Math.min(surface - 5, (bottom + surface) / 2 + 4)} fontWeight={600}>
          {nm(heightNm, heightNm < 10 ? 1 : 0)}
        </text>
        <text x={right} y={20} textAnchor="end" fontWeight={600}>
          {t("experiments.harddisk.scene.signal", {
            percent: percent < 1 ? formatSig(percent, locale, 2) : formatNumber(percent, 0, locale),
          })}
        </text>
        <text x={left} y={surface + layer + 21}>
          {t("experiments.harddisk.scene.disc")}
        </text>
        <text x={named + bit / 2} y={surface + layer + 21} textAnchor="middle">
          {t("experiments.harddisk.scene.bit", { length: nm(BIT_NM, 0) })}
        </text>
      </g>
    </svg>
  );
}

/** Above the plot stand the curves' names, so that no curve runs through them. */
const CHART = { width: 340, height: 268, left: 52, right: 322, top: 46, base: 224 };
const PIECES = [1, 10, 100, 1000, 10_000] as const;
/** The chart's times, s, and the ones it names. */
const TIMES = [0.1, 1, 10, 100, 1000] as const;
const STEPS = 60;

const across = (pieces: number) => CHART.left + (Math.log(pieces) / Math.log(MOST_PIECES)) * (CHART.right - CHART.left);
const up = (seconds: number) => CHART.base - (Math.log10(seconds / TIMES[0]) / 4) * (CHART.base - CHART.top);

function ChartFrame({ label, children }: { label: string; children: ReactNode }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        {TIMES.map((seconds) => (
          <g key={seconds}>
            <line x1={left} y1={up(seconds)} x2={right} y2={up(seconds)} stroke="currentColor" strokeOpacity={0.15} />
            <text x={left - 5} y={up(seconds) + 4} textAnchor="end">
              {`${formatNumber(seconds, seconds < 1 ? 1 : 0, locale)}\u00a0s`}
            </text>
          </g>
        ))}
        {PIECES.map((pieces) => (
          <g key={pieces}>
            <line x1={across(pieces)} y1={base} x2={across(pieces)} y2={base + 4} stroke="currentColor" />
            <text x={across(pieces)} y={base + 16} textAnchor="middle">
              {formatNumber(pieces, 0, locale)}
            </text>
          </g>
        ))}
        <text x={6} y={14}>
          {t("experiments.harddisk.chart.axis_time")}
        </text>
        <text x={right} y={CHART.height - 7} textAnchor="end">
          {t("experiments.harddisk.chart.axis_pieces")}
        </text>
      </g>
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {children}
    </svg>
  );
}

/** How long the 100 MB take in one piece or in many, both scales logarithmic: scattered over the whole disc and over its
 *  outer tenth, and where searching and reading take the same. */
export function PiecesChart({ setup, label }: { setup: Setup; label: string }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { height_nm } = setup;
  const { lines, even } = useMemo(() => {
    const total = (pieces: number, used_percent: number) => figures({ pieces, used_percent, height_nm }).total_s;
    const steps = Array.from({ length: STEPS + 1 }, (_, i) =>
      clamp(Math.round(MOST_PIECES ** (i / STEPS)), 1, MOST_PIECES),
    );
    const pieces = Math.round(figures({ pieces: 1, used_percent: 100, height_nm }).even_pieces);
    return {
      lines: [100, 10].map((used) => ({
        used,
        points: steps.map((n) => `${across(n).toFixed(1)},${up(total(n, used)).toFixed(1)}`).join(" "),
      })),
      even: { x: across(pieces), y: up(total(pieces, 100)) },
    };
  }, [height_nm]);
  const keys = [t("experiments.harddisk.chart.whole"), t("experiments.harddisk.chart.tenth")];
  return (
    <ChartFrame label={label}>
      {lines.map(({ used, points }, i) => (
        <g key={used}>
          <polyline
            points={points}
            fill="none"
            stroke={hue(i)}
            strokeWidth={2.4}
            strokeDasharray={i === 1 ? "6 4" : undefined}
          />
          <line
            x1={172}
            y1={10 + 15 * i}
            x2={192}
            y2={10 + 15 * i}
            stroke={hue(i)}
            strokeWidth={2.6}
            strokeDasharray={i === 1 ? "6 4" : undefined}
          />
          <text x={197} y={14 + 15 * i} fontSize={11} className="fill-current">
            {keys[i]}
          </text>
        </g>
      ))}
      <line x1={even.x} y1={even.y} x2={even.x} y2={even.y + 32} stroke="currentColor" strokeOpacity={0.6} />
      <circle data-testid="even" cx={even.x} cy={even.y} r={4.5} fill={hue(0)} stroke="currentColor" />
      <text x={even.x + 5} y={even.y + 32} fontSize={11} className="fill-current">
        {t("experiments.harddisk.chart.even")}
      </text>
    </ChartFrame>
  );
}
