/**
 * The drawings of the page of the picture made of echoes: `UltrasoundView`, `TradeChart`.
 *
 * Apart from `ultrasound-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `ultrasound-sections.tsx` the text below it, and this file the drawings.
 * Every grey and every figure is the port's (`simulate/ultrasound.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BLOOD,
  BONE,
  DEPTH_MM,
  FAT_MM,
  figures,
  greys,
  LINE_MM,
  LINES,
  PAIRS,
  PROBE_MM,
  ROWS_MM,
  SOUND_M_S,
  type Setup,
} from "./simulate/ultrasound";
import { STAGE, VIEW_FRAME } from "./stage";

const PULSE_HUE = 3;
const PROBE_HUE = 0;
/** The picture's own ground and the lines on it, dark in both themes. */
const NIGHT = "#0b1120";
const INK = "#fbbf24";

const VIEW = { width: 560, height: 376 };
/** The picture: 4 px to a millimetre. */
const IMAGE = { x: 44, y: 42, k: 4, width: LINES * LINE_MM * 4, height: DEPTH_MM * 4 };
const IMAGE_STEPS = { step: 0.25, count: DEPTH_MM / 0.25 };
const TRACE = { x: 336, width: 60 };
/** The two lenses on the wires: the same lines as the picture, drawn 10 px to a millimetre across, 32 down. */
const LENS = { x: 416, width: 140, height: 96, tops: [42, 206], from: 24.5, across: 14, above: 1.3, deep: 3 };
const LENS_STEPS = { step: 0.025, count: 120 };
const LENS_LINES = { first: LENS.from / LINE_MM, count: LENS.across / LINE_MM + 1 };
/** The last line the lenses show: before it is scanned there is nothing to say of the wires. */
export const LENS_LAST = LENS_LINES.first + LENS_LINES.count - 1;

type Columns = readonly (readonly number[])[];

/** The whole picture and both lenses, worked out anew only when the click or the contact changes. */
function useColumns(mhz: number, contact: Setup["contact"]) {
  return useMemo(() => {
    const columns = (first: number, count: number, top: number, steps: { step: number; count: number }): Columns =>
      Array.from({ length: count }, (_, i) =>
        greys({ mhz, contact, line: first + i }, top + steps.step / 2, steps.step, steps.count),
      );
    return {
      picture: columns(0, LINES, 0, IMAGE_STEPS),
      lenses: ROWS_MM.map((row) => columns(LENS_LINES.first, LENS_LINES.count, row - LENS.above, LENS_STEPS)),
    };
  }, [mhz, contact]);
}

/** Columns of greys as a PNG, clear where nothing has been scanned yet; none without a canvas. */
function paint(columns: Columns, scanned: (column: number, row: number) => boolean): string | null {
  const width = columns.length;
  const height = columns[0].length;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext?.("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(width, height);
  columns.forEach((column, x) =>
    column.forEach((grey, y) => {
      const at = 4 * (y * width + x);
      for (let c = 0; c < 3; c += 1) image.data[at + c] = Math.round(255 * grey);
      image.data[at + 3] = scanned(x, y) ? 255 : 0;
    }),
  );
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

/** What the block hides, drawn over the picture: the fat's edge, the blood, the bone. */
function Insides() {
  const { t } = useTranslation();
  const place = (x: number, z: number) => ({ x: IMAGE.x + x * IMAGE.k, y: IMAGE.y + z * IMAGE.k });
  const rounds = [
    { key: "blood", at: BLOOD, label: BLOOD[1] },
    { key: "bone", at: BONE, label: BONE[1] + BONE[2] + 6 },
  ];
  const words = [
    { key: "fat", x: BLOOD[0], z: FAT_MM / 2 },
    { key: "tissue", x: BLOOD[0], z: 56 },
    ...rounds.map(({ key, at, label }) => ({ key, x: at[0], z: label })),
  ];
  const edge = place(0, FAT_MM).y;
  return (
    <g>
      <g fill="none" stroke={INK} strokeWidth={1.5} strokeDasharray="5 4">
        <line x1={IMAGE.x} y1={edge} x2={IMAGE.x + IMAGE.width} y2={edge} />
        {rounds.map(({ key, at }) => {
          const { x, y } = place(at[0], at[1]);
          return <circle key={key} cx={x} cy={y} r={at[2] * IMAGE.k} />;
        })}
      </g>
      {words.map(({ key, x, z }) => (
        <text
          key={key}
          x={place(x, z).x}
          y={place(x, z).y + 5}
          fontSize={14}
          fontWeight={600}
          textAnchor="middle"
          fill={INK}
          stroke={NIGHT}
          strokeWidth={4}
          paintOrder="stroke"
        >
          {t(`experiments.ultrasound.scene.${key}`)}
        </text>
      ))}
    </g>
  );
}

/** The depth at the picture's left, in millimetres. */
function DepthScale() {
  return (
    <>
      {[0, 20, 40, 60].map((mm) => (
        <g key={mm}>
          <line
            x1={IMAGE.x - 5}
            y1={IMAGE.y + mm * IMAGE.k}
            x2={IMAGE.x}
            y2={IMAGE.y + mm * IMAGE.k}
            stroke="currentColor"
          />
          <text x={IMAGE.x - 8} y={IMAGE.y + mm * IMAGE.k + 5} fontSize={14} textAnchor="end" className="fill-current">
            {mm}
          </text>
        </g>
      ))}
      <text x={IMAGE.x - 8} y={IMAGE.y + DEPTH_MM * IMAGE.k} fontSize={14} textAnchor="end" className="fill-current">
        mm
      </text>
    </>
  );
}

/** The probe on the block, the line it sends down, and the click on its way, if one is. */
function Probe({ line, clickUs, gel }: { line: number; clickUs: number | null; gel: boolean }) {
  const hue = useChartHue();
  const x = IMAGE.x + (line + 0.5) * LINE_MM * IMAGE.k;
  const half = (PROBE_MM * IMAGE.k) / 2;
  const down = clickUs === null ? null : (clickUs * SOUND_M_S) / 1000;
  return (
    <>
      <rect x={x - half} y={14} width={2 * half} height={22} rx={5} fill={hue(PROBE_HUE)} />
      {/* The gel, or the gap of air: 4 px between the probe and the skin. */}
      {gel && <rect x={x - half} y={36} width={2 * half} height={6} fill={hue(PROBE_HUE)} fillOpacity={0.4} />}
      <line
        x1={x}
        y1={IMAGE.y}
        x2={x}
        y2={IMAGE.y + IMAGE.height}
        stroke={hue(PULSE_HUE)}
        strokeWidth={1}
        strokeOpacity={0.6}
      />
      {down !== null && down <= DEPTH_MM && (
        <line
          x1={x - 14}
          y1={IMAGE.y + down * IMAGE.k}
          x2={x + 14}
          y2={IMAGE.y + down * IMAGE.k}
          stroke={hue(PULSE_HUE)}
          strokeWidth={4}
        />
      )}
    </>
  );
}

/** The line's echoes: the further right, the stronger, beside the depth they come from. */
function Trace({ column, rows, us }: { column: readonly number[]; rows: number; us: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const middle = TRACE.x + TRACE.width / 2;
  const points = column
    .slice(0, rows)
    .map((grey, i) => {
      const y = IMAGE.y + (i + 0.5) * IMAGE_STEPS.step * IMAGE.k;
      return `${(TRACE.x + grey * TRACE.width).toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <>
      <text x={middle} y={30} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.ultrasound.scene.trace")}
      </text>
      <line
        x1={TRACE.x}
        y1={IMAGE.y}
        x2={TRACE.x}
        y2={IMAGE.y + IMAGE.height}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <polyline points={points} fill="none" stroke={hue(PULSE_HUE)} strokeWidth={1.5} />
      <text x={middle} y={IMAGE.y + IMAGE.height + 20} fontSize={14} textAnchor="middle" className="fill-current">
        {`${formatNumber(us, 0, locale)} µs`}
      </text>
    </>
  );
}

/** One lens on four pairs of wires, with the gap in each pair under it. */
function Lens({ row, url }: { row: number; url: string | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const top = LENS.tops[row];
  const foot = top + LENS.height;
  return (
    <>
      <text x={LENS.x + LENS.width / 2} y={top - 12} fontSize={14} textAnchor="middle" className="fill-current">
        {t(`experiments.ultrasound.scene.${row === 0 ? "upper" : "lower"}`)}
      </text>
      <rect x={LENS.x} y={top} width={LENS.width} height={LENS.height} fill={NIGHT} />
      {url && (
        <image
          href={url}
          x={LENS.x}
          y={top}
          width={LENS.width}
          height={LENS.height}
          preserveAspectRatio="none"
          style={{ imageRendering: "pixelated" }}
        />
      )}
      <rect
        x={LENS.x}
        y={top}
        width={LENS.width}
        height={LENS.height}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {PAIRS.map(([x, gap]) => (
        <text
          key={gap}
          x={LENS.x + ((x - LENS.from + LINE_MM / 2) * LENS.width) / (LENS.across + LINE_MM)}
          y={foot + 16}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(gap, gap === 1 ? 0 : gap === 0.5 ? 1 : 2, locale)}
        </text>
      ))}
      <text x={LENS.x + LENS.width / 2} y={foot + 32} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.ultrasound.scene.gaps")}
      </text>
    </>
  );
}

/** The probe on the block, the picture up to the line `to`, the line's echoes and the two lenses. */
export function UltrasoundView({
  setup,
  to,
  clickUs,
  open,
}: {
  setup: Setup;
  to: number;
  clickUs: number | null;
  open: boolean;
}) {
  const { t } = useTranslation();
  const { picture, lenses } = useColumns(setup.mhz, setup.contact);
  // An echo from a depth is back after twice the way: the line's picture grows half as fast as the click runs.
  const backMm = clickUs === null ? DEPTH_MM : Math.min(DEPTH_MM, (clickUs * SOUND_M_S) / 2000);
  const { line } = setup;
  const url = useMemo(
    () => paint(picture, (x, y) => x <= to && (x !== line || (y + 0.5) * IMAGE_STEPS.step <= backMm)),
    [picture, to, line, backMm],
  );
  const lensUrls = useMemo(
    () => lenses.map((columns) => paint(columns, (x) => LENS_LINES.first + x <= to)),
    [lenses, to],
  );
  const us = clickUs ?? (2000 * DEPTH_MM) / SOUND_M_S;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.ultrasound.view_scan")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={IMAGE.x} y={IMAGE.y} width={IMAGE.width} height={IMAGE.height} fill={NIGHT} />
      {url && (
        <image
          href={url}
          x={IMAGE.x}
          y={IMAGE.y}
          width={IMAGE.width}
          height={IMAGE.height}
          preserveAspectRatio="none"
        />
      )}
      {ROWS_MM.map((row) => (
        <rect
          key={row}
          x={IMAGE.x + LENS.from * IMAGE.k}
          y={IMAGE.y + (row - LENS.above) * IMAGE.k}
          width={(LENS.across + LINE_MM) * IMAGE.k}
          height={LENS.deep * IMAGE.k}
          fill="none"
          stroke={INK}
          strokeOpacity={0.7}
        />
      ))}
      <DepthScale />
      <Probe line={line} clickUs={clickUs} gel={setup.contact === "gel"} />
      {/* Over the probe's line, which would run through the words. */}
      {open && <Insides />}
      <Trace column={picture[line]} rows={Math.floor(backMm / IMAGE_STEPS.step)} us={us} />
      {lensUrls.map((lens, row) => (
        <Lens key={ROWS_MM[row]} row={row} url={lens} />
      ))}
    </svg>
  );
}

const CHART = { width: 560, height: 296, top: 34, k: 0.9, bar: 64, clicks: [2.5, 5, 10, 15] };

/** Four pitches: how deep each reaches, as a bar hanging down, and the finest detail under it. */
export function TradeChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wide = CHART.width / CHART.clicks.length;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ultrasound.view_trade")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={10} y1={CHART.top} x2={CHART.width - 10} y2={CHART.top} stroke="currentColor" />
      {CHART.clicks.map((mhz, i) => {
        const { reach_mm, detail_mm } = figures({ mhz, contact: "gel", line: 0 });
        const x = (i + 0.5) * wide;
        const foot = CHART.top + reach_mm * CHART.k;
        return (
          <g key={mhz} fontSize={14} textAnchor="middle">
            <text x={x} y={20} fontWeight={600} className="fill-current">
              {`${formatNumber(mhz, mhz < 5 ? 1 : 0, locale)} MHz`}
            </text>
            <rect
              x={x - CHART.bar / 2}
              y={CHART.top}
              width={CHART.bar}
              height={foot - CHART.top}
              fill={hue(PROBE_HUE)}
            />
            <text x={x} y={foot + 18} className="fill-current">
              {t("experiments.ultrasound.chart.deep", { n: formatNumber(reach_mm, 0, locale) })}
            </text>
            <text x={x} y={foot + 36} className="fill-current">
              {t("experiments.ultrasound.chart.fine", { n: formatNumber(detail_mm, 2, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
