/**
 * The drawings of the drinking bird's page: `BirdView`.
 *
 * Apart from `bird-page.tsx` from the first line, as every exhibit is since the
 * size limits (Marcel, 2026-12-11): the page holds the state and the play,
 * `bird-sections.tsx` the text below it, and this file the drawing.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { HEAD_M, NECK_M, TIP_M, momentOf, type Air, type BirdFigures, type Moment } from "./simulate/bird";
import { VIEW_FRAME } from "./stage";

/** The side view: the pivot, the ground, the glass; centimetres of the neck to
 *  the drawing's units (the column is drawn to scale along it). */
const VIEW = { top: 46, width: 320, height: 300, pivotX: 128, pivotY: 140, ground: 290, perCm: 13 } as const;
/** The bird about its pivot, upright, drawing units: the neck from the body's
 *  liquid to the head, the head's glass and felt, the body. */
const NECK = NECK_M * 100 * VIEW.perCm;
const NECK_TOP = -NECK / 2;
const SURFACE = NECK / 2;
const HEAD_R = ((HEAD_M * 100) / 2) * VIEW.perCm;
const HEAD_Y = NECK_TOP - HEAD_R;
const FELT = 4;
const BODY_R = 24;
const BODY_Y = SURFACE + 10;
const TUBE_W = 5;
/** How far the bird leans forward as its column rises, how far it falls to
 *  drink, and how long it takes to fall and to swing back, deg and s: the
 *  drawing's own, the engine says only when it tips. */
const LEAN_DEG = 14;
const DIP_DEG = 100;
const FALL_S = 0.3;
const BACK_S = 0.5;
const WOBBLE = { deg: 12, period_s: 1.4, fade_s: 1.2 } as const;
/** The glass in front of the bird. */
const GLASS = { left: 160, right: 206, rim: 164, water: 172 } as const;
const LIQUID = "#d64545";
const FELT_COLOUR = "#3d6fb0";
const WATER = "#7fb8e0";

const smooth = (x: number) => {
  const s = Math.min(1, Math.max(0, x));
  return s * s * (3 - 2 * s);
};

/** The bird's tilt, deg, clockwise: leaning as its column rises, falling to
 *  drink at the tip, swinging back and wobbling out after it. */
function tiltDeg(f: BirdFigures, shown: Moment, clock: number): number {
  if (f.rise_s === null || f.interval_s === null) return 0;
  const t = clock % f.interval_s;
  const share = Math.max(0, Math.min(1, (shown.column_m - NECK_M / 2) / (TIP_M - NECK_M / 2)));
  const lean = LEAN_DEG * share;
  if (shown.dipping) return LEAN_DEG + (DIP_DEG - LEAN_DEG) * smooth((t - f.rise_s) / FALL_S);
  if (clock < f.interval_s) return lean;
  const back = DIP_DEG * (1 - smooth(t / BACK_S));
  const wobble =
    WOBBLE.deg * Math.exp(-t / WOBBLE.fade_s) * Math.sin((2 * Math.PI * Math.max(0, t - BACK_S)) / WOBBLE.period_s);
  return t < BACK_S ? back : lean + wobble;
}

/** The liquid in the neck and the head for a column `z`, drawing units. */
function Column({ column, clip }: { column: number; clip: string }) {
  const z = Math.max(0, column * 100 * VIEW.perCm);
  const inNeck = Math.min(z, NECK);
  const inHead = Math.max(0, Math.min(2 * HEAD_R, z - NECK));
  return (
    <g fill={LIQUID}>
      <rect x={-TUBE_W / 2 + 1} y={SURFACE - inNeck} width={TUBE_W - 2} height={inNeck} />
      {inHead > 0 && (
        <clipPath id={clip}>
          <circle cx={0} cy={HEAD_Y} r={HEAD_R - 1} />
        </clipPath>
      )}
      {inHead > 0 && (
        <rect x={-HEAD_R} y={NECK_TOP - inHead} width={2 * HEAD_R} height={inHead} clipPath={`url(#${clip})`} />
      )}
    </g>
  );
}

/** The bird, upright, about its pivot at the origin: body, neck, head with
 *  felt, beak and hat, the liquid as high as `column`. */
function Bird({ column, humid }: { column: number; humid: number }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const wisps = humid < 1 ? [-1, 0, 1] : [];
  return (
    <g>
      {/* The body, its liquid up to the surface the column stands on. */}
      <clipPath id={`${id}-body`}>
        <circle cx={0} cy={BODY_Y} r={BODY_R - 1.5} />
      </clipPath>
      <rect
        x={-BODY_R}
        y={SURFACE}
        width={2 * BODY_R}
        height={2 * BODY_R}
        fill={LIQUID}
        clipPath={`url(#${id}-body)`}
      />
      <circle cx={0} cy={BODY_Y} r={BODY_R} fill="currentColor" fillOpacity={0.06} stroke="currentColor" />
      {/* The tail. */}
      <path
        d={`M ${-BODY_R + 4} ${BODY_Y - 8} l -18 -14 M ${-BODY_R + 2} ${BODY_Y - 2} l -20 -6`}
        stroke="currentColor"
        strokeWidth={2}
        opacity={0.6}
      />
      {/* The neck, open at the bottom inside the body. */}
      <rect
        x={-TUBE_W / 2}
        y={NECK_TOP}
        width={TUBE_W}
        height={SURFACE + BODY_R - 6 - NECK_TOP}
        fill="currentColor"
        fillOpacity={0.06}
        stroke="currentColor"
        strokeWidth={0.8}
      />
      <Column column={column} clip={`${id}-head`} />
      {/* Where the liquid tips the bird: half the head full. */}
      <line x1={-HEAD_R - FELT - 4} x2={-HEAD_R - FELT} y1={HEAD_Y} y2={HEAD_Y} stroke={LIQUID} strokeWidth={1.5} />
      {/* The head's felt round the glass, the beak and the hat. */}
      <circle cx={0} cy={HEAD_Y} r={HEAD_R + FELT / 2} fill="none" stroke={FELT_COLOUR} strokeWidth={FELT} />
      <path
        d={`M ${HEAD_R} ${HEAD_Y - 3} L ${HEAD_R + 30} ${HEAD_Y + 9} L ${HEAD_R} ${HEAD_Y + 5} Z`}
        fill={FELT_COLOUR}
      />
      <circle cx={HEAD_R * 0.45} cy={HEAD_Y - HEAD_R * 0.45} r={1.6} fill="currentColor" />
      <rect x={-HEAD_R - 4} y={HEAD_Y - HEAD_R - FELT - 3} width={2 * HEAD_R + 8} height={3} fill="currentColor" />
      <rect x={-HEAD_R + 2} y={HEAD_Y - HEAD_R - FELT - 14} width={2 * HEAD_R - 4} height={12} fill="currentColor" />
      {/* Water leaving the felt, fainter the more humid the air. */}
      {wisps.map((k) => (
        <path
          key={k}
          d={`M ${k * HEAD_R * 0.7 - 10} ${HEAD_Y - 4} q -6 -6 -2 -12 q 4 -6 -2 -12`}
          fill="none"
          stroke={WATER}
          strokeWidth={1.5}
          opacity={0.9 * (1 - humid)}
        />
      ))}
    </g>
  );
}

/**
 * The bird from the side on its stand, the glass of water in front of it: the
 * liquid in the neck as high as the engine says at `clock`, to scale along the
 * neck, the mark where it tips the bird; the bird leaning as it rises, falling
 * to drink and swinging back. Standing still, it stands upright.
 */
export function BirdView({ air, f, clock }: { air: Air; f: BirdFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = momentOf(f, clock);
  const tilt = tiltDeg(f, shown, clock);
  const cm = (m: number) => formatNumber(m * 100, 1, locale);
  const label = !f.works
    ? t("experiments.bird.view_still", { column: cm(shown.column_m), tip: cm(TIP_M) })
    : shown.dipping
      ? t("experiments.bird.view_dipping")
      : t("experiments.bird.view_rising", { column: cm(shown.column_m), tip: cm(TIP_M) });
  const { pivotX: px, pivotY: py, ground } = VIEW;
  return (
    <svg
      viewBox={`0 ${VIEW.top} ${VIEW.width} ${VIEW.height - VIEW.top}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} select-none`}
    >
      <line x1={10} x2={VIEW.width - 10} y1={ground} y2={ground} stroke="currentColor" opacity={0.4} />
      {/* The glass of water. */}
      <rect
        x={GLASS.left}
        y={GLASS.water}
        width={GLASS.right - GLASS.left}
        height={ground - GLASS.water}
        fill={WATER}
        opacity={0.55}
      />
      <path
        d={`M ${GLASS.left} ${GLASS.rim} L ${GLASS.left + 3} ${ground} L ${GLASS.right - 3} ${ground} L ${GLASS.right} ${GLASS.rim}`}
        fill="none"
        stroke="currentColor"
        opacity={0.6}
      />
      {/* The stand: two legs to the pivot. */}
      <path
        d={`M ${px - 30} ${ground} L ${px} ${py} L ${px + 30} ${ground}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        opacity={0.7}
      />
      <g transform={`translate(${px} ${py}) rotate(${tilt})`}>
        <Bird column={shown.column_m} humid={air.humidity_pct / 100} />
      </g>
      <circle cx={px} cy={py} r={3} fill="currentColor" />
    </svg>
  );
}
