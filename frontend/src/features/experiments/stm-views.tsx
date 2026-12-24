/**
 * The drawings of the page of the needle that feels out atoms: `SceneView`, `ControlChart`, `FallChart`.
 *
 * Apart from `stm-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `stm-sections.tsx` the text below it, and this file the drawings.
 * Every height and every current is the port's (`simulate/stm.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COLUMNS,
  currentNa,
  LINES,
  setGapNm,
  SWELL_NM,
  trace,
  type Setup,
  type StmFigures,
  type Trace,
} from "./simulate/stm";
import { STAGE, VIEW_FRAME } from "./stage";

const NEEDLE_HUE = 0;
const SET_HUE = 1;

/** The scene: the line from the side above, the picture below on the left, the current beside it. */
const VIEW = { width: 560, height: 474 } as const;
/** The side view: 164.2 units to the nanometre both ways; the lower layer's hollows lie at `base`. */
const SIDE_VIEW = { left: 20, right: 540, base: 178, bottom: 212, unit: 164.2, top: 8 } as const;
const PICTURE = { left: 8, top: 226, width: 320, height: 240 } as const;
/** The current's logarithmic scale, in nA, and where its words stand. */
const METER = { left: 440, width: 26, top: 292, bottom: 456, words: 344, least: -4, most: 3 } as const;

/** Copper's colours from a hollow in the shade to an atom in the light: a picture's own, the same in both themes. */
const COPPER = [
  [38, 16, 10],
  [176, 92, 48],
  [255, 226, 190],
] as const;
/** How a point's brightness comes about: its height over the picture's whole range, and the light from the left. */
const LIGHT = { floor: 0.2, low_nm: -0.07, range_nm: 0.31, by_height: 0.45, by_slope: 12 } as const;

/** A colour between copper's three, for a brightness from 0 to 1. */
function copper(brightness: number): number[] {
  const at = Math.min(1, Math.max(0, brightness)) * 2;
  const i = Math.min(1, Math.floor(at));
  return COPPER[i].map((low, c) => Math.round(low + (COPPER[i + 1][c] - low) * (at - i)));
}

/** The picture the instrument writes: at a steady current the needle's height, at a steady height the current's
 *  logarithm, both read as the height of the surface; none without a canvas. */
function paint(setup: Setup): string | undefined {
  const canvas = document.createElement("canvas");
  canvas.width = COLUMNS;
  canvas.height = LINES;
  const ctx = canvas.getContext?.("2d");
  if (!ctx) return undefined;
  const image = ctx.createImageData(COLUMNS, LINES);
  const gap = setGapNm(setup);
  const fall = Math.log(currentNa(0, setup.wall_ev) / currentNa(1, setup.wall_ev));
  for (let line = 0; line < LINES; line += 1) {
    const along = trace(setup, line);
    const read =
      setup.mode === "current"
        ? along.needle_nm.map((z) => z - gap)
        : along.current_na.map((current) => SWELL_NM + Math.log(current / setup.set_na) / fall);
    read.forEach((height, k) => {
      const slope = height - read[Math.max(0, k - 1)];
      const lit = LIGHT.floor + (LIGHT.by_height * (height - LIGHT.low_nm)) / LIGHT.range_nm + LIGHT.by_slope * slope;
      const at = 4 * (line * COLUMNS + k);
      image.data.set([...copper(lit), 255], at);
    });
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
}

const sideX = (column: number) => SIDE_VIEW.left + (column / (COLUMNS - 1)) * (SIDE_VIEW.right - SIDE_VIEW.left);
const sideY = (heightNm: number) => SIDE_VIEW.base - heightNm * SIDE_VIEW.unit;
const pathOf = (heights: number[]) => heights.map((h, k) => `${sideX(k).toFixed(1)},${sideY(h).toFixed(1)}`).join(" ");

/** The line from the side: the copper as the needle feels it, the way of the needle's end, and the needle. */
function Side({ along, column }: { along: Trace; column: number }) {
  const hue = useChartHue();
  const x = sideX(column);
  // Thrown up out of the drawing, the needle's end stays in sight at its top.
  const end = Math.max(SIDE_VIEW.top + 6, sideY(along.needle_nm[column]));
  const half = 0.32 * end + 3;
  return (
    <g>
      <clipPath id="stm-side">
        <rect x={0} y={0} width={VIEW.width} height={SIDE_VIEW.bottom} />
      </clipPath>
      <polygon
        points={`${SIDE_VIEW.left},${SIDE_VIEW.bottom} ${pathOf(along.surface_nm)} ${SIDE_VIEW.right},${SIDE_VIEW.bottom}`}
        fill="rgb(176 92 48)"
      />
      <g clipPath="url(#stm-side)">
        <polyline
          points={pathOf(along.needle_nm)}
          fill="none"
          stroke={hue(NEEDLE_HUE)}
          strokeWidth={1.5}
          strokeOpacity={0.45}
        />
        <polyline
          points={pathOf(along.needle_nm.slice(0, column + 1))}
          fill="none"
          stroke={hue(NEEDLE_HUE)}
          strokeWidth={3}
        />
        <path
          d={`M${x - half},0 L${x - 3},${end - 4} A4,4 0 0 0 ${x + 3},${end - 4} L${x + half},0 Z`}
          className="fill-current"
          fillOpacity={0.75}
        />
      </g>
    </g>
  );
}

/** The current on a logarithmic scale, with the value it is set to; at a touch the word for it. */
function Meter({ setup, shown }: { setup: Setup; shown: StmFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, width, top, bottom, words, least, most } = METER;
  const y = (na: number) => {
    const share = (Math.log10(na) - least) / (most - least);
    return bottom - Math.min(1, Math.max(0, share)) * (bottom - top);
  };
  const decades = Array.from({ length: most - least + 1 }, (_, i) => least + i);
  const level = shown.contact ? top : y(shown.current_na);
  const set = y(setup.set_na);
  const nano = (na: number) => `${formatNumber(na, na < 0.1 ? 3 : 2, locale)} nA`;
  const s = (key: string, values?: Record<string, string>) => t(`experiments.stm.scene.${key}`, values);
  return (
    <g>
      <text x={words} y={242} fontSize={15} fontWeight={600} className="fill-current">
        {shown.contact ? s("contact") : s("current", { value: nano(shown.current_na) })}
      </text>
      <text x={words} y={264} fontSize={15} className="fill-current">
        {s("gap", { value: `${formatNumber(shown.gap_nm, 2, locale)} nm` })}
      </text>
      <rect x={left} y={top} width={width} height={bottom - top} fill="none" stroke="currentColor" />
      <rect x={left + 1} y={level} width={width - 2} height={bottom - level} fill={hue(NEEDLE_HUE)} />
      {decades.map((n) => (
        <text key={n} x={left - 8} y={y(10 ** n) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {`${formatNumber(10 ** n, Math.max(0, -n), locale)} nA`}
        </text>
      ))}
      <path d={`M${left + width + 2},${set} l9,-6 v12 Z`} fill={hue(SET_HUE)} />
      <text x={left + width + 14} y={set + 4} fontSize={12} className="fill-current">
        {s("set")}
      </text>
    </g>
  );
}

/** The picture as far as it is written, with the needle's place on it. */
function Picture({ setup, points }: { setup: Setup; points: number }) {
  const hue = useChartHue();
  const { mode, set_na, wall_ev, gain, line, column } = setup;
  // The needle's place does not change the picture, and painting it takes some milliseconds.
  const href = useMemo(() => paint({ mode, set_na, wall_ev, gain, line: 0, column: 0 }), [mode, set_na, wall_ev, gain]);
  const { left, top, width, height } = PICTURE;
  const done = Math.min(LINES, Math.floor(points / COLUMNS));
  const inLine = done < LINES ? points - done * COLUMNS : 0;
  const rowTop = top + (done / LINES) * height;
  const row = height / LINES;
  const y = top + ((line + 0.5) / LINES) * height;
  return (
    <g>
      {href && <image href={href} x={left} y={top} width={width} height={height} preserveAspectRatio="none" />}
      {done < LINES && (
        <>
          <rect
            x={left}
            y={rowTop + row}
            width={width}
            height={Math.max(0, top + height - rowTop - row)}
            fill="var(--bg-surface-2)"
          />
          <rect
            x={left + (inLine / COLUMNS) * width}
            y={rowTop}
            width={width - (inLine / COLUMNS) * width}
            height={row + 0.5}
            fill="var(--bg-surface-2)"
          />
        </>
      )}
      <rect x={left} y={top} width={width} height={height} fill="none" stroke="currentColor" />
      <line x1={left} y1={y} x2={left + width} y2={y} stroke={hue(NEEDLE_HUE)} strokeWidth={1.5} strokeOpacity={0.8} />
      <circle
        cx={left + ((column + 0.5) / COLUMNS) * width}
        cy={y}
        r={5}
        fill={hue(NEEDLE_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
    </g>
  );
}

/** The needle over the copper from the side, the picture it writes line by line, and the current that crosses. */
export function SceneView({ setup, shown, points }: { setup: Setup; shown: StmFigures; points: number }) {
  const { t } = useTranslation();
  const along = trace(setup, setup.line);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.stm.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Side along={along} column={setup.column} />
      <Picture setup={setup} points={points} />
      <Meter setup={setup} shown={shown} />
    </svg>
  );
}

const CONTROL = { width: 360, height: 190, left: 44, right: 346, top: 30, bottom: 160, steps: 12, most: 1.25 } as const;

/** What is left of a difference in height after each correction: creeping to naught, about it, or away from it. */
export function ControlChart({ gain }: { gain: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, bottom, steps, most } = CONTROL;
  const x = (n: number) => left + 8 + (n / steps) * (right - left - 16);
  const y = (share: number) =>
    (top + bottom) / 2 - (Math.min(most, Math.max(-most, share)) / most) * ((bottom - top) / 2);
  const remaining = Array.from({ length: steps + 1 }, (_, n) => (1 - gain) ** n);
  const line = remaining.map((share, n) => `${x(n).toFixed(1)},${y(share).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CONTROL.width} ${CONTROL.height}`}
      role="img"
      aria-label={t("experiments.stm.view_control")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={11} className="fill-current">
        {t("experiments.stm.control.axis")}
      </text>
      {[1, 0, -1].map((share) => (
        <g key={share}>
          <line
            x1={left}
            y1={y(share)}
            x2={right}
            y2={y(share)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 1 : 0.3}
          />
          <text x={left - 6} y={y(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(100 * share, 0, locale)}
          </text>
        </g>
      ))}
      <polyline points={line} fill="none" stroke={hue(NEEDLE_HUE)} strokeWidth={1.5} strokeOpacity={0.6} />
      {remaining.map((share, n) => (
        <circle key={n} cx={x(n)} cy={y(share)} r={4} fill={hue(NEEDLE_HUE)} />
      ))}
      {[0, 4, 8, 12].map((n) => (
        <text key={n} x={x(n)} y={bottom + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {n}
        </text>
      ))}
      <text x={right} y={bottom + 27} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.stm.control.steps")}
      </text>
    </svg>
  );
}

const FALL = { width: 360, height: 210, left: 44, right: 346, top: 32, bottom: 168, most_nm: 0.3 } as const;

/** How the current falls as the gap widens, on an even scale: an atom's swell halves it, a tenth leaves a tenth. */
export function FallChart({ wallEv }: { wallEv: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, bottom, most_nm } = FALL;
  const share = (nm: number) => currentNa(nm, wallEv) / currentNa(0, wallEv);
  const x = (nm: number) => left + (nm / most_nm) * (right - left);
  const y = (part: number) => bottom - part * (bottom - top);
  const curve = Array.from({ length: 121 }, (_, i) => (i / 120) * most_nm)
    .map((nm) => `${x(nm).toFixed(1)},${y(share(nm)).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${FALL.width} ${FALL.height}`}
      role="img"
      aria-label={t("experiments.stm.view_fall")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={16} fontSize={11} className="fill-current">
        {t("experiments.stm.fall.axis")}
      </text>
      <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={bottom} stroke="currentColor" />
      {[0, 0.5, 1].map((part) => (
        <text key={part} x={left - 6} y={y(part) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(100 * part, 0, locale)}
        </text>
      ))}
      {[0, 0.1, 0.2, 0.3].map((nm) => (
        <text key={nm} x={x(nm)} y={bottom + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(nm, 1, locale)}
        </text>
      ))}
      <text x={right} y={bottom + 31} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.stm.fall.gap")}
      </text>
      <polyline points={curve} fill="none" stroke={hue(NEEDLE_HUE)} strokeWidth={2.5} />
      {[SWELL_NM, 0.1, 0.2].map((nm) => (
        <g key={nm}>
          <circle cx={x(nm)} cy={y(share(nm))} r={4.5} fill={hue(SET_HUE)} />
          <text x={x(nm) + 9} y={y(share(nm)) - 6} fontSize={11} className="fill-current">
            {`+${formatNumber(nm, 2, locale)} nm: ${formatNumber(100 * share(nm), 0, locale)} %`}
          </text>
        </g>
      ))}
    </svg>
  );
}
