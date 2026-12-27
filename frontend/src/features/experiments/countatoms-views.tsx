/**
 * The drawings of the page on counting atoms: `BallView`, `KnownDigits`, `WaysChart` and `ModernChart`.
 *
 * Apart from `countatoms-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `countatoms-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/countatoms.ts`); how the crystal and its skin look is drawn, their sizes are to scale.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SPACING_PM, TODAY_E23, WAYS, figures, modern, type Setup } from "./simulate/countatoms";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";

/** A length given in nm, in the unit a reader would take. */
function lengthText(nm: number, locale: string): string {
  const [value, unit] = nm >= 1e6 ? [nm / 1e6, "mm"] : nm >= 1e3 ? [nm / 1e3, "µm"] : [nm, "nm"];
  return `${formatSig(value, locale, 2)}${NBSP}${unit}`;
}

/** The picture in its own units: the ball's top, or its edge close up, at `top`; the scale in the strip from `strip` down. */
const SCENE = { width: 440, height: 326, middle: 220, top: 90, strip: 286 } as const;
/** The skin of oxide, water and carbon on the silicon, nm: "a total thickness around 2 nm" (Azuma and others, 2015). */
const SKIN_NM = 2;
/** A ball with a larger radius than this, in the picture's units, bends by less than half a unit across it: drawn flat. */
const FLAT = 5e4;
/** Where a box's eight atoms stand, seen along an edge of the cube, in parts of the edge. */
const COLUMNS: readonly (readonly [number, number])[] = [
  [1, 1],
  [5, 1],
  [3, 3],
  [7, 3],
  [1, 5],
  [5, 5],
  [3, 7],
  [7, 7],
].map(([x, y]) => [x / 8, y / 8] as const);

/** The crystal below its edge: one box repeated, and its atoms once they are large enough to see. */
function Crystal({ box }: { box: number }) {
  const hue = useChartHue();
  const id = `crystal${useId().replace(/\W/g, "")}`;
  const { width, middle, top, strip } = SCENE;
  const left = middle - box / 2;
  const numbered = box > 90;
  return (
    <g data-testid="crystal">
      <defs>
        <pattern id={id} x={left} y={top} width={box} height={box} patternUnits="userSpaceOnUse">
          {COLUMNS.map(([x, y]) => (
            <circle key={`${x} ${y}`} cx={x * box} cy={y * box} r={0.1 * box} fill="currentColor" />
          ))}
        </pattern>
      </defs>
      <rect
        x={0}
        y={top}
        width={width}
        height={strip - top}
        fill={`url(#${id})`}
        opacity={Math.min(1, Math.max(0.15, (box - 4) / 8))}
      />
      {box > 14 && (
        <rect
          data-testid="box"
          x={left}
          y={top}
          width={box}
          height={box}
          fill={hue(3)}
          fillOpacity={0.2}
          stroke={hue(3)}
          strokeWidth={2.5}
        />
      )}
      {numbered &&
        COLUMNS.map(([x, y], k) => (
          <g key={`${x} ${y}`}>
            <circle cx={left + x * box} cy={top + y * box} r={0.1 * box} fill="var(--text-primary)" />
            <text
              x={left + x * box}
              y={top + y * box + 4.5}
              textAnchor="middle"
              fontSize={13}
              fontWeight={600}
              fill="var(--bg-surface-2)"
            >
              {k + 1}
            </text>
          </g>
        ))}
    </g>
  );
}

/** The largest of 1, 2, 5, 10 … nm that is no longer than a quarter of the picture. */
function barLength(windowNm: number): number {
  const ten = 10 ** Math.floor(Math.log10(windowNm / 4));
  return ten * ([5, 2, 1].find((n) => n * ten <= windowNm / 4) ?? 1);
}

/** The picture's width in words and a bar of round length, on a ground of their own. */
function Scale({ windowNm }: { windowNm: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, strip } = SCENE;
  const bar = barLength(windowNm);
  const long = (bar / windowNm) * width;
  const y = strip + 28;
  return (
    <g>
      <rect x={0} y={strip} width={width} height={height - strip} fill="var(--bg-surface-2)" />
      <text x={12} y={y} fontSize={13} className="fill-current">
        {t("experiments.countatoms.scene.width", { width: lengthText(windowNm, locale) })}
      </text>
      <path
        d={`M${width - 12 - long},${y - 5} v10 m0,-5 h${long} m0,-5 v10`}
        fill="none"
        stroke="var(--text-primary)"
        strokeWidth={2}
      />
      <text x={width - 12 - long / 2} y={y - 9} textAnchor="middle" fontSize={13} className="fill-current">
        {lengthText(bar, locale)}
      </text>
    </g>
  );
}

/** The ball, its edge ever closer up, and at last the crystal's atoms in rows, to scale all the way. */
export function BallView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.countatoms.scene.${key}`);
  const { width, height, middle, top, strip } = SCENE;
  const shown = figures(setup);
  const unit = width / shown.window_nm;
  const radius = (setup.diameter_mm / 2) * 1e6 * unit;
  const skin = SKIN_NM * unit;
  const box = (SPACING_PM / 1000) * unit;
  const whole = 2 * radius < strip - top;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.countatoms.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {radius > FLAT ? (
        <g>
          <rect x={0} y={top} width={width} height={strip - top} fill={hue(0)} fillOpacity={0.3} />
          <path d={`M0,${top} H${width}`} stroke={hue(0)} strokeWidth={2} />
        </g>
      ) : (
        <circle
          cx={middle}
          cy={top + radius}
          r={radius}
          fill={hue(0)}
          fillOpacity={0.3}
          stroke={hue(0)}
          strokeWidth={2}
        />
      )}
      {skin > 1 && <rect x={0} y={top - skin} width={width} height={skin} fill={hue(2)} fillOpacity={0.35} />}
      {box > 4 && <Crystal box={box} />}
      <g fontSize={13} className="fill-current">
        {whole && radius > 40 && (
          <text x={middle} y={top + radius + 5} textAnchor="middle">
            {`${formatNumber(shown.mass_g, 0, locale)}${NBSP}g`}
          </text>
        )}
        {!whole && box <= 4 && (
          <text x={middle} y={190} textAnchor="middle">
            {s("smooth")}
          </text>
        )}
        {skin > 6 && (
          <text x={width - 12} y={skin > 24 ? Math.max(24, top - skin / 2 + 5) : top - skin - 7} textAnchor="end">
            {s("skin")}
          </text>
        )}
      </g>
      <Scale windowNm={shown.window_nm} />
    </svg>
  );
}

/** The count written out: its known digits, and a question mark for every one the readings leave open. */
export function KnownDigits({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const { atoms, known_digits } = figures(setup);
  const places = Math.floor(Math.log10(atoms)) + 1;
  const known = String(Math.floor(atoms / 10 ** (places - known_digits)));
  const all = known.padEnd(places, "?");
  const first = places % 3 || 3;
  const groups = [
    { from: 0, text: all.slice(0, first) },
    ...Array.from({ length: (places - first) / 3 }, (_, k) => {
      const from = first + 3 * k;
      return { from, text: all.slice(from, from + 3) };
    }),
  ];
  return (
    <div className="space-y-1">
      <p className="text-sm text-secondary">{t("experiments.countatoms.play.written")}</p>
      <p
        role="img"
        aria-label={t("experiments.countatoms.play.written_label", {
          digits: known,
          open: String(places - known_digits),
        })}
        data-testid="digits"
        className="flex flex-wrap gap-x-2 font-mono text-lg"
      >
        {groups.map(({ from, text }) => (
          <span key={from}>
            <span className="font-semibold text-primary">{text.replaceAll("?", "")}</span>
            <span className="text-muted">{text.replace(/\d/g, "")}</span>
          </span>
        ))}
      </p>
    </div>
  );
}

interface Row {
  key: string;
  label: string;
  low: number;
  high: number;
  /** The value itself; none where the source names only a range. */
  at?: number;
}

/** Values of one number, a row each, against a line for today's. */
const CHART = { width: 400, words: 150, left: 160, right: 386, top: 26, row: 21 } as const;

function RowsChart({
  name,
  axis,
  rows,
  ends,
  ticks,
  today,
}: {
  name: string;
  axis: string;
  rows: readonly Row[];
  ends: readonly [number, number];
  ticks: readonly number[];
  today: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, words, left, right, top, row } = CHART;
  const base = top + rows.length * row + 4;
  const x = (value: number) => left + ((value - ends[0]) / (ends[1] - ends[0])) * (right - left);
  return (
    <svg
      viewBox={`0 0 ${width} ${base + 44}`}
      role="img"
      aria-label={name}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${x(today)},${top - 4} V${base}`} stroke={hue(3)} strokeWidth={2} />
      <path d={`M${left},${base} H${right}`} stroke="currentColor" />
      {rows.map(({ key, low, high, at }, k) => {
        const y = top + (k + 0.5) * row;
        return (
          <g key={key} data-testid="way">
            {high > low && <path d={`M${x(low)},${y} H${x(high)}`} stroke={hue(0)} strokeWidth={3} />}
            {at !== undefined && <circle cx={x(at)} cy={y} r={4.5} fill={hue(0)} />}
          </g>
        );
      })}
      <g fontSize={12} className="fill-current">
        <text x={x(today)} y={15} textAnchor="middle">
          {t("experiments.countatoms.chart.today")}
        </text>
        {rows.map(({ key, label }, k) => (
          <text key={key} x={words} y={top + (k + 0.5) * row + 4} textAnchor="end">
            {label}
          </text>
        ))}
        {ticks.map((tick) => (
          <text key={tick} x={x(tick)} y={base + 17} textAnchor="middle">
            {formatNumber(tick, 0, locale)}
          </text>
        ))}
        <text x={right} y={base + 36} textAnchor="end">
          {axis}
        </text>
      </g>
    </svg>
  );
}

/** What Perrin named in 1926: twelve ways to one number. */
export function WaysChart() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.countatoms.chart.${key}`);
  return (
    <RowsChart
      name={t("experiments.countatoms.view_ways")}
      axis={c("ways_axis")}
      rows={WAYS.map(([key, low, high]) => ({ key, label: c(key), low, high, at: low === high ? low : undefined }))}
      ends={[40, 120]}
      ticks={[40, 60, 80, 100, 120]}
      today={10 * TODAY_E23}
    />
  );
}

/** The two spheres and two watt balances, the same number some five million times closer up. */
export function ModernChart() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.countatoms.chart.${key}`);
  return (
    <RowsChart
      name={t("experiments.countatoms.view_modern")}
      axis={c("modern_axis")}
      rows={modern().map(({ key, away, off }) => ({
        key,
        label: c(key),
        low: away - off,
        high: away + off,
        at: away,
      }))}
      ends={[-5, 20]}
      ticks={[-5, 0, 5, 10, 15, 20]}
      today={0}
    />
  );
}
