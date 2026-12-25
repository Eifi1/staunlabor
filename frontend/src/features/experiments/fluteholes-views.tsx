/**
 * The drawings of the flute's page: `FluteView`, `ScaleChart`, `BeyondChart`.
 *
 * Apart from `fluteholes-page.tsx` (the size limits): the page holds the state and the play, `fluteholes-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/fluteholes.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BORE_MM,
  HOLES,
  NARROWEST_MM,
  TUBE_MM,
  WALL_MM,
  WIDEST_MM,
  fingering,
  resonanceHz,
  sawnMm,
  targetHz,
  type Flute,
  type ToneHoleFigures,
} from "./simulate/fluteholes";
import { note } from "./simulate/pipes";
import { STAGE, VIEW_FRAME } from "./stage";

const WAVE_HUE = 2;
const SAW_HUE = 4;
const FINGER_HUE = 1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The flute's drawing in its own units: the blow hole's middle, px a millimetre, the tube's upper edge, the wave's middle
 *  and its greatest size. */
const SCENE = { width: 560, height: 224, mouth: 44, scale: 1.25, tube: 58, wave: 148, size: 38 } as const;
/** From the blow hole back to the cork, and the blow hole's width, mm. */
const CORK_MM = 25;
const BLOW_MM = 11;
/** Half the widest text under the drawing: it stays this far from the edges. */
const LABEL = 150;

const across = (mm: number) => SCENE.mouth + mm * SCENE.scale;

/** A tone's name, its note and octave, as the reader's language writes them. */
export function useNoteName(): (key: number, octave: number) => string {
  const { t } = useTranslation();
  const names = t("experiments.fluteholes.notes").split(",");
  return (key, octave) => `${names[key]}${octave}`;
}

/** The pipe cut open lengthwise: its two walls, the upper one with a gap at the blow hole and at every hole. */
function Pipe({ flute }: { flute: Flute }) {
  const wall = WALL_MM * SCENE.scale;
  const lower = SCENE.tube + wall + BORE_MM * SCENE.scale;
  const gaps = [
    [-BLOW_MM / 2, BLOW_MM / 2],
    ...flute.places_mm.map((x, hole) => [x - flute.widths_mm[hole] / 2, x + flute.widths_mm[hole] / 2]),
  ];
  const starts = [-CORK_MM, ...gaps.map(([, to]) => to)];
  const ends = [...gaps.map(([from]) => from), TUBE_MM];
  return (
    <g fill="currentColor">
      {starts.map((from, i) => (
        <rect key={i} x={across(from)} y={SCENE.tube} width={(ends[i] - from) * SCENE.scale} height={wall} />
      ))}
      <rect x={across(-CORK_MM)} y={lower} width={(TUBE_MM + CORK_MM) * SCENE.scale} height={wall} />
      <rect x={across(-CORK_MM)} y={SCENE.tube} width={8} height={lower + wall - SCENE.tube} />
    </g>
  );
}

/** The six holes' numbers and the fingers on the closed ones; each can be pressed to lay the finger on or lift it. */
function Fingers({ flute, onTurn }: { flute: Flute; onTurn?: (hole: number) => void }) {
  const hue = useChartHue();
  return (
    <>
      {flute.places_mm.map((place, hole) => (
        <g
          key={hole}
          onClick={onTurn && (() => onTurn(hole))}
          className={onTurn ? "cursor-pointer" : undefined}
          data-closed={flute.closed[hole]}
        >
          <rect x={across(place) - 7.5} y={20} width={15} height={72} fill="transparent" />
          <text x={across(place)} y={32} fontSize={13} textAnchor="middle" className="fill-current">
            {hole + 1}
          </text>
          {flute.closed[hole] && (
            <ellipse cx={across(place)} cy={SCENE.tube - 8} rx={6.8} ry={9} fill={hue(FINGER_HUE)} />
          )}
        </g>
      ))}
    </>
  );
}

/**
 * The flute cut open, its holes and the fingers on them; under it how much the pressure swings along the tube, as a
 * band that is narrow where it hardly moves; and the dashed line where a plain tube without holes would have to be sawn
 * off for the same tone.
 */
export function FluteView({
  flute,
  shown,
  onTurn,
}: {
  flute: Flute;
  shown: ToneHoleFigures;
  onTurn?: (hole: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.fluteholes.scene.${key}`, o);
  const at = (i: number) => across((TUBE_MM * i) / (shown.wave.length - 1));
  const edge = (side: 1 | -1) =>
    shown.wave.map((p, i) => `${at(i).toFixed(1)},${(SCENE.wave + side * p * SCENE.size).toFixed(1)}`);
  const sawn = across(shown.sawn_mm);
  const foot = SCENE.tube + (2 * WALL_MM + BORE_MM) * SCENE.scale;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fluteholes.view_flute")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={32} fontSize={13} className="fill-current">
        {s("blow")}
      </text>
      <Pipe flute={flute} />
      <Fingers flute={flute} onTurn={onTurn} />
      <line
        x1={across(0)}
        y1={SCENE.wave}
        x2={across(TUBE_MM)}
        y2={SCENE.wave}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <polygon points={[...edge(1), ...edge(-1).reverse()].join(" ")} fill={hue(WAVE_HUE)} fillOpacity={0.55} />
      {shown.first_open !== null && (
        <line
          x1={across(flute.places_mm[shown.first_open])}
          y1={foot + 7}
          x2={sawn}
          y2={foot + 7}
          stroke={hue(SAW_HUE)}
          strokeWidth={4}
        />
      )}
      <line
        x1={sawn}
        y1={SCENE.tube - 6}
        x2={sawn}
        y2={194}
        stroke={hue(SAW_HUE)}
        strokeWidth={2.5}
        strokeDasharray="6 4"
      />
      <text
        x={clamp(sawn, LABEL, SCENE.width - LABEL)}
        y={212}
        fontSize={14}
        fontWeight={700}
        textAnchor="middle"
        className="fill-current"
      >
        {s("sawn", { mm: formatNumber(shown.sawn_mm, 0, locale) })}
      </text>
    </svg>
  );
}

/** The scale's chart in its own units: the first note and the step to the next, the line of the right pitch, px a cent. */
const SCALE = { width: 360, height: 192, first: 62, step: 45, zero: 92, cent: 1, most: 60 } as const;

/** The seven tones of the plain fingerings against the equally tempered scale, in cents; the one now fingered ringed. */
export function ScaleChart({ flute, shown }: { flute: Flute; shown: ToneHoleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const named = useNoteName();
  const opened = shown.first_open === null ? 0 : HOLES - shown.first_open;
  const now = shown.fork_cents === 0 && !flute.upper ? opened : null;
  return (
    <svg
      viewBox={`0 0 ${SCALE.width} ${SCALE.height}`}
      role="img"
      aria-label={t("experiments.fluteholes.view_scale")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={6} y={13} fontSize={11} className="fill-current">
        {t("experiments.fluteholes.scale.axis")}
      </text>
      {[50, 0, -50].map((level) => (
        <g key={level}>
          <line
            x1={36}
            y1={SCALE.zero - level * SCALE.cent}
            x2={352}
            y2={SCALE.zero - level * SCALE.cent}
            stroke="currentColor"
            strokeOpacity={level ? 0.2 : 0.8}
          />
          <text x={31} y={SCALE.zero - level * SCALE.cent + 4} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(level, 0, locale)}
          </text>
        </g>
      ))}
      {shown.scale_cents.map((off, i) => {
        const x = SCALE.first + i * SCALE.step;
        const y = SCALE.zero - clamp(off, -SCALE.most, SCALE.most) * SCALE.cent;
        const wanted = note(targetHz(i));
        return (
          <g key={i} fontSize={10} textAnchor="middle">
            {i === now && <circle cx={x} cy={y} r={9} fill="none" stroke="currentColor" strokeWidth={1.5} />}
            <circle cx={x} cy={y} r={5.5} fill={hue(WAVE_HUE)} />
            <text x={x + 12} y={y + (off < 0 ? 15 : -8)} className="fill-current">
              {formatNumber(Math.round(off) || 0, 0, locale)}
            </text>
            <text x={x} y={184} fontSize={11} className="fill-current">
              {named(wanted.key, wanted.octave)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The trick's chart in its own units, up to `most` mm beyond the hole. */
const BEYOND = { width: 360, height: 212, left: 34, right: 348, top: 26, base: 172, most: 70 } as const;
/** The hole the chart opens, and how many widths a curve has. */
const OPENED = 3;
const WIDTHS = 24;

/**
 * How far beyond the fourth hole the tube seems to end, over the holes' width: with the fifth and sixth open too, and with
 * fingers on them. The holes stand where the page's flute has them, all six of one width; the dots are that flute's own.
 */
export function BeyondChart({ start }: { start: Flute }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.fluteholes.trick.${key}`);
  const x = (width: number) =>
    BEYOND.left + ((width - NARROWEST_MM) / (WIDEST_MM - NARROWEST_MM)) * (BEYOND.right - BEYOND.left);
  const y = (mm: number) => BEYOND.base - (mm / BEYOND.most) * (BEYOND.base - BEYOND.top);
  const { curves, own } = useMemo(() => {
    const fingers = [fingering(HOLES - OPENED), fingering(HOLES).map((_, hole) => hole !== OPENED)];
    const beyond = (closed: boolean[], width: number) =>
      sawnMm(resonanceHz({ ...start, widths_mm: Array(HOLES).fill(width), closed, upper: false }, 1), 1) -
      start.places_mm[OPENED];
    const widths = Array.from(
      { length: WIDTHS + 1 },
      (_, i) => NARROWEST_MM + ((WIDEST_MM - NARROWEST_MM) * i) / WIDTHS,
    );
    return {
      curves: fingers.map((closed) => widths.map((width) => [width, beyond(closed, width)] as const)),
      own: fingers.map((closed) => beyond(closed, start.widths_mm[OPENED])),
    };
  }, [start]);
  const hues = [WAVE_HUE, FINGER_HUE];
  return (
    <svg
      viewBox={`0 0 ${BEYOND.width} ${BEYOND.height}`}
      role="img"
      aria-label={t("experiments.fluteholes.view_beyond")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={14} fontSize={11} className="fill-current">
        {c("beyond")}
      </text>
      {[0, 20, 40, 60].map((mm) => (
        <g key={mm}>
          <line
            x1={BEYOND.left}
            y1={y(mm)}
            x2={BEYOND.right}
            y2={y(mm)}
            stroke="currentColor"
            strokeOpacity={mm ? 0.2 : 0.8}
          />
          <text x={BEYOND.left - 5} y={y(mm) + 4} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(mm, 0, locale)}
          </text>
        </g>
      ))}
      {curves.map((curve, i) => (
        <g key={i}>
          <polyline
            points={curve.map(([width, mm]) => `${x(width).toFixed(1)},${y(mm).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(hues[i])}
            strokeWidth={3}
          />
          <circle cx={x(start.widths_mm[OPENED])} cy={y(own[i])} r={5} fill={hue(hues[i])} />
        </g>
      ))}
      <text x={BEYOND.right} y={70} fontSize={11} textAnchor="end" className="fill-current">
        {c("fingers")}
      </text>
      <text x={BEYOND.left + 8} y={152} fontSize={11} className="fill-current">
        {c("open")}
      </text>
      {[5, 7, 9, 11].map((width) => (
        <text key={width} x={x(width)} y={BEYOND.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(width, 0, locale)}
        </text>
      ))}
      <text x={BEYOND.right} y={BEYOND.base + 31} fontSize={11} textAnchor="end" className="fill-current">
        {c("width")}
      </text>
    </svg>
  );
}
