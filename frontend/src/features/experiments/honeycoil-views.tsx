/**
 * The drawings of the page "Honey that coils itself up": `FallView` (the whole fall to scale, and beside it the coil under a
 * magnifier) and `TurnsChart` (the turns a second against the height).
 *
 * Apart from `honeycoil-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every length is the port's
 * (`simulate/honeycoil.ts`); here are only the scales, the pile's height and the colours. The pile is drawn as steady: it sinks as
 * fast as honey is laid on it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { curve, hanging, HEIGHT_CM, type HoneycoilFigures, type Kind, type Setup } from "./simulate/honeycoil";
import { STAGE, VIEW_FRAME } from "./stage";

/** Honey is honey by day and by night. */
const HONEY = "#e3a42f";
const HONEY_EDGE = "#8a5312";
const LINE_HUE = 0;
const WORDS = 14;
const NBSP = "\u00a0";

const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** The fall on the left: the thread's axis, the plate, the most room for the height and for the opening, in px. */
const FALL = { width: 400, height: 300, axis: 116, plate: 268, tall: 226, wide: 66, spout: 14, measure: 68 } as const;
/** The magnifier on the right: its frame, the coil's middle, its foot, and how wide coil and thread and how high the pile get. */
const LENS = { x: 168, y: 8, w: 224, h: 284, cx: 284, foot: 252, wide: 130, pile: 104, flat: 0.3, most: 12 } as const;

/** The largest of 1, 2, 5, 10, … that is at most `value`. */
function roundBelow(value: number): number {
  const decade = 10 ** Math.floor(Math.log10(value));
  return [5, 2, 1].map((n) => n * decade).find((n) => n <= value) ?? decade;
}

/** The hanging thread as an outline, from the foot up to the opening; never thinner than can be seen. */
function threadPath(points: readonly (readonly [number, number])[], scale: number): string {
  const sides = points.map(([z, mm]) => ({ y: FALL.plate - scale * z, half: Math.max(0.8, (scale * mm) / 20) }));
  const right = sides.map(({ y, half }) => at(FALL.axis + half, y));
  const left = sides.map(({ y, half }) => at(FALL.axis - half, y)).reverse();
  return `M${[...right, ...left].join("L")}Z`;
}

/** The fall from the opening to the plate, height and widths to one scale. */
function Fall({ setup, shown }: { setup: Setup; shown: HoneycoilFigures }) {
  const locale = useLocale();
  const { viscosity_cm2_s, flow_ml_s, opening_mm, height_cm } = setup;
  const scale = Math.min(FALL.tall / height_cm, (10 * FALL.wide) / opening_mm);
  const points = useMemo(
    () => hanging({ viscosity_cm2_s, flow_ml_s, opening_mm, height_cm }, shown.landing_cm_s),
    [viscosity_cm2_s, flow_ml_s, opening_mm, height_cm, shown.landing_cm_s],
  );
  const top = FALL.plate - scale * height_cm;
  const half = Math.max(2, (scale * opening_mm) / 20);
  const { axis, plate, spout, measure } = FALL;
  const pile = Math.max(3, (scale * (shown.coil_mm ?? opening_mm)) / 20);
  return (
    <g>
      <ellipse cx={axis} cy={plate} rx={Math.min(44, 2.2 * pile)} ry={2.5} fill={HONEY} />
      <path data-testid="thread" d={threadPath(points, scale)} fill={HONEY} />
      <path
        data-testid="spout"
        d={`M${at(axis - half - 3, top - spout)}h3v${spout}h${(2 * half).toFixed(1)}v${-spout}h3v${spout + 3}h${(-2 * half - 6).toFixed(1)}Z`}
        fill="currentColor"
        fillRule="evenodd"
      />
      <rect x={axis - half} y={top - spout} width={2 * half} height={spout} fill={HONEY} />
      <path d={`M8 ${plate + 2}H160`} stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${measure} ${top.toFixed(1)}V${plate}M${measure - 5} ${top.toFixed(1)}h10M${measure - 5} ${plate}h10`}
        stroke="currentColor"
        strokeWidth={1.5}
        fill="none"
      />
      <text
        x={measure - 8}
        y={Math.min((top + plate) / 2 + 5, plate - 5)}
        textAnchor="end"
        fontSize={WORDS}
        className="fill-current"
      >
        {formatNumber(height_cm, height_cm < 10 ? 2 : 1, locale)}
        {`${NBSP}cm`}
      </text>
      <circle cx={axis} cy={plate - 4} r={11} fill="none" stroke="var(--text-primary)" strokeWidth={2} />
      <path d={`M${axis + 11} ${plate - 6}L${LENS.x} 200`} stroke="var(--text-primary)" strokeWidth={1} />
    </g>
  );
}

/** Half a turn of the laid thread, `from` and `to` in turns back from where it lands now. */
interface Piece {
  key: number;
  d: string;
  opacity: number;
}

/** The pile, oldest piece first, so that each lies on the one before: half turns behind and in front, one by turns. */
function pieces(turned: number, radius: number, pitch: number, top: number, turns: number): Piece[] {
  const now = 2 * turned;
  const oldest = Math.ceil(now - 2 * turns);
  const found: Piece[] = [];
  for (let n = oldest; n < now; n += 1) {
    const end = Math.min(n + 1, now);
    const dots = Array.from({ length: 15 }, (_, i) => {
      const half = n + ((end - n) * i) / 14;
      const angle = Math.PI * half;
      const down = ((now - half) / 2) * pitch;
      return at(LENS.cx + radius * Math.cos(angle), top + down + LENS.flat * radius * Math.sin(angle));
    });
    found.push({ key: n, d: `M${dots.join("L")}`, opacity: Math.min(1, (n - oldest + 1) / 3) });
  }
  return found;
}

/** Honey-coloured thread with a dark edge, so that turn stands out from turn. */
function Strand({ d, width, opacity }: { d: string; width: number; opacity: number }) {
  return (
    <g fill="none" strokeLinejoin="round" opacity={opacity}>
      <path d={d} stroke={HONEY_EDGE} strokeWidth={width} strokeLinecap="butt" />
      <path d={d} stroke={HONEY} strokeWidth={Math.max(1, width - 2.5)} strokeLinecap="round" />
    </g>
  );
}

/** The coil: the thread comes down, bends into the circle and lies down on the turns before it. */
function Coil({ coil, thread, turned }: { coil: number; thread: number; turned: number }) {
  const scale = LENS.wide / (coil + thread);
  const width = scale * thread;
  const radius = (scale * coil) / 2;
  const turns = Math.min(LENS.most, Math.max(2, LENS.pile / width));
  const top = LENS.foot - turns * width;
  const angle = 2 * Math.PI * turned;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const { cx, flat } = LENS;
  const [x, y] = [cx + radius * cos, top + flat * radius * sin];
  const from = cx + 0.25 * radius * cos;
  // It leaves the circle along its tangent, onwards, and swings up into the hanging thread.
  const bend = `${at(x - 0.9 * radius * sin, y + 0.9 * flat * radius * cos - width / 2)}`;
  const down = `M${at(from, LENS.y)}C${at(from, top * 0.62)} ${bend} ${at(x, y)}`;
  return (
    <g data-testid="coil">
      {pieces(turned, radius, width, top, turns).map((piece) => (
        <Strand key={piece.key} d={piece.d} width={width} opacity={piece.opacity} />
      ))}
      <Strand d={down} width={width} opacity={1} />
    </g>
  );
}

/** No coil: the thread runs straight into a low heap. */
function Heap() {
  const { cx, foot, y } = LENS;
  const side = (s: 1 | -1) => `${cx + s * 16} ${foot - 44}`;
  return (
    <path
      data-testid="heap"
      d={`M${cx - 14} ${y}H${cx + 14}L${side(1)}C${cx + 22} ${foot - 26} ${cx + 88} ${foot - 22} ${cx + 92} ${foot + 8}H${cx - 92}C${cx - 88} ${foot - 22} ${cx - 22} ${foot - 26} ${side(-1)}Z`}
      fill={HONEY}
      stroke={HONEY_EDGE}
      strokeWidth={1.5}
    />
  );
}

/** The fall as it stands in the kitchen, and its foot under the magnifier; `turned` turns have been laid. */
export function FallView({ setup, shown, turned }: { setup: Setup; shown: HoneycoilFigures; turned: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { x, y, w, h, cx, foot } = LENS;
  const scale = shown.coil_mm === null ? null : LENS.wide / (shown.coil_mm + shown.thread_mm);
  const bar = scale === null ? 0 : roundBelow(44 / scale);
  return (
    <svg
      viewBox={`0 0 ${FALL.width} ${FALL.height}`}
      role="img"
      aria-label={t("experiments.honeycoil.view_fall")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Fall setup={setup} shown={shown} />
      <clipPath id="honeycoil-lens">
        <rect x={x} y={y} width={w} height={h} rx={10} />
      </clipPath>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="var(--bg-surface)" />
      <g clipPath="url(#honeycoil-lens)">
        <ellipse cx={cx} cy={foot + 6} rx={104} ry={26} fill={HONEY} fillOpacity={0.45} />
        {shown.coil_mm === null ? <Heap /> : <Coil coil={shown.coil_mm} thread={shown.thread_mm} turned={turned} />}
      </g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="none" stroke="var(--text-primary)" strokeWidth={2} />
      {scale !== null && (
        <g>
          <path d={`M178 20v8h${(bar * scale).toFixed(1)}v-8`} fill="none" stroke="currentColor" strokeWidth={1.5} />
          <text x={178} y={44} fontSize={WORDS} className="fill-current">
            {formatNumber(bar, bar < 1 ? 1 : 0, locale)}
            {`${NBSP}mm`}
          </text>
        </g>
      )}
    </svg>
  );
}

const CHART = { width: 400, height: 250, left: 52, right: 388, top: 30, base: 206 } as const;
const HEIGHTS = [0.5, 1, 2, 5, 10, 20] as const;
/** The chart's decades where no height gives a coil. */
const EMPTY = [0, 2] as const;

type Row = readonly [number, number | null, Kind];

/** The stretches of heights with one of `kinds`, each from its first to its last point. */
function stretches(rows: readonly Row[], fits: (row: Row) => boolean): Row[][] {
  const found: Row[][] = [];
  let open: Row[] | null = null;
  for (const row of rows) {
    if (!fits(row)) {
      open = null;
      continue;
    }
    if (!open) {
      open = [];
      found.push(open);
    }
    open.push(row);
  }
  return found;
}

/** The turns a second against the height, both by powers of ten: the curve, the heights with several speeds, the reader's point. */
export function TurnsChart({ setup, shown }: { setup: Setup; shown: HoneycoilFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { viscosity_cm2_s, flow_ml_s, opening_mm } = setup;
  const rows = useMemo(
    () => curve({ viscosity_cm2_s, flow_ml_s, opening_mm, height_cm: HEIGHT_CM[1] }),
    [viscosity_cm2_s, flow_ml_s, opening_mm],
  );
  const turns = rows.flatMap(([, value]) => (value === null ? [] : [Math.log10(value)]));
  const low = turns.length > 0 ? Math.floor(Math.min(...turns)) : EMPTY[0];
  const high = turns.length > 0 ? Math.max(low + 1, Math.ceil(Math.max(...turns))) : EMPTY[1];
  const across = Math.log(HEIGHT_CM[1] / HEIGHT_CM[0]);
  const x = (height: number) => CHART.left + ((CHART.right - CHART.left) * Math.log(height / HEIGHT_CM[0])) / across;
  const y = (value: number) => CHART.base - ((CHART.base - CHART.top) * (Math.log10(value) - low)) / (high - low);
  const decades = Array.from({ length: high - low + 1 }, (_, n) => 10 ** (low + n));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.honeycoil.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {stretches(rows, ([, , kind]) => kind === "hop").map((part) => (
        <rect
          key={part[0][0]}
          data-testid="hop"
          x={x(part[0][0])}
          y={CHART.top}
          width={Math.max(2, x(part[part.length - 1][0]) - x(part[0][0]))}
          height={CHART.base - CHART.top}
          fill="currentColor"
          fillOpacity={0.16}
        />
      ))}
      {decades.map((value) => (
        <g key={value}>
          <path d={`M${CHART.left} ${y(value).toFixed(1)}H${CHART.right}`} stroke="currentColor" strokeOpacity={0.3} />
          <text x={CHART.left - 6} y={y(value) + 5} textAnchor="end" fontSize={WORDS} className="fill-current">
            {formatNumber(value, value < 1 ? Math.round(-Math.log10(value)) : 0, locale)}
          </text>
        </g>
      ))}
      {HEIGHTS.map((height) => (
        <g key={height}>
          <path d={`M${x(height).toFixed(1)} ${CHART.base}v5`} stroke="currentColor" />
          <text x={x(height)} y={CHART.base + 19} textAnchor="middle" fontSize={WORDS} className="fill-current">
            {formatNumber(height, height < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <path d={`M${CHART.left} ${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      {stretches(rows, ([, value]) => value !== null).map((part) => (
        <path
          key={part[0][0]}
          data-testid="turns"
          d={`M${part.map(([height, value]) => at(x(height), y(value ?? 1))).join("L")}`}
          fill="none"
          stroke={hue(LINE_HUE)}
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      ))}
      {shown.turns_s !== null && (
        <circle
          data-testid="now"
          cx={x(setup.height_cm)}
          cy={y(shown.turns_s)}
          r={6}
          fill={hue(LINE_HUE)}
          stroke="var(--bg-surface-2)"
          strokeWidth={2}
        />
      )}
      <text x={8} y={17} fontSize={WORDS} className="fill-current">
        {t("experiments.honeycoil.chart.turns")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} textAnchor="end" fontSize={WORDS} className="fill-current">
        {t("experiments.honeycoil.chart.height")}
      </text>
    </svg>
  );
}
