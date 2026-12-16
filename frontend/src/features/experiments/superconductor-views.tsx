/**
 * The drawing of the floating superconductor's page: `DiscView`, the magnet and
 * the disc from the side, the gap and the cooling height to scale, and the two
 * images of the magnet the model reckons with, drawn side by side behind the
 * disc's face.
 *
 * Apart from `superconductor-page.tsx`, as every page since the size limits
 * (Marcel, 2026-12-11): the page holds the state and the play,
 * `superconductor-sections.tsx` the text and the charts, and this file the
 * drawing.
 *
 * Distances along the axis are to scale (`MM` px a millimetre); the two images
 * stand on the magnet's axis, one in front of the other, and are drawn beside
 * each other so both can be seen. Floating, the magnet is below and the axis
 * runs up; hanging, it is above and the axis runs down.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { HALF_HEIGHT_M, MAGNET_DIAMETER_M, MAGNET_HEIGHT_M, type Side } from "./simulate/superconductor";
import { VIEW_FRAME } from "./stage";

const VIEW = { width: 320, height: 300, axis: 120, labels: 214 } as const;
/** Pixels a millimetre; the magnet's face from the top or the foot. */
const MM = 4;
const FACE_FROM_EDGE = 50;
/** The disc as drawn: 25 mm across, 6 mm thick. */
const DISC = { width: 25, thick: 6 } as const;
/** The images beside each other, this far either side of the axis, mm. */
const IMAGE_OFFSET = 9;
const NORTH = "#dc2626";
const SOUTH = "#2563eb";
const DISC_FILL = "#3f4650";

/** What the drawing shows: where the disc's face is, where it was cooled, and whether the images stand. */
export interface DiscState {
  side: Side;
  /** The gap between the magnet's face and the disc's, mm. */
  gapMm: number;
  coolingMm: number;
  temperatureK: number;
  /** Superconducting and held: the images stand behind the disc. */
  holds: boolean;
}

/** The drawing's y of a point `u` mm along the axis from the magnet's face towards the disc. */
function yOf(side: Side, u: number): number {
  return side === "above" ? VIEW.height - FACE_FROM_EDGE - u * MM : FACE_FROM_EDGE + u * MM;
}

/** A box from `u1` to `u2` mm along the axis, `width` mm across, centred `dx` mm off the axis. */
function span(side: Side, u1: number, u2: number, width: number, dx = 0) {
  const [a, b] = [yOf(side, u1), yOf(side, u2)];
  return { x: VIEW.axis + (dx - width / 2) * MM, y: Math.min(a, b), width: width * MM, height: Math.abs(b - a) };
}

/**
 * A magnet, or an image of one, from `u` to `u + 10` mm: its two poles, north
 * towards `northFar` (away from the magnet's face) or towards it.
 */
function Poles({
  side,
  from,
  northFar,
  dx = 0,
  ghost = false,
}: {
  side: Side;
  from: number;
  northFar: boolean;
  dx?: number;
  ghost?: boolean;
}) {
  const h = (MAGNET_HEIGHT_M * 1000) / 2;
  const d = MAGNET_DIAMETER_M * 1000;
  const near = span(side, from, from + h, d, dx);
  const far = span(side, from + h, from + 2 * h, d, dx);
  const style = ghost ? { fillOpacity: 0.18, strokeDasharray: "4 3" } : { fillOpacity: 0.85 };
  return (
    <g stroke="currentColor" strokeWidth={1.2} {...style}>
      <rect {...near} fill={northFar ? SOUTH : NORTH} />
      <rect {...far} fill={northFar ? NORTH : SOUTH} />
      <g fill="currentColor" stroke="none" fontSize={10} textAnchor="middle" fillOpacity={ghost ? 0.7 : 1}>
        <text x={near.x + near.width / 2} y={near.y + near.height / 2 + 3.5}>
          {northFar ? "S" : "N"}
        </text>
        <text x={far.x + far.width / 2} y={far.y + far.height / 2 + 3.5}>
          {northFar ? "N" : "S"}
        </text>
      </g>
    </g>
  );
}

/** The two images behind the disc's face, `gap` mm out: the mirror image (reversed) `gap + 5` mm behind it,
 *  the frozen one (the magnet's way round) where the mirror image stood at the cooling. */
function Images({ state }: { state: DiscState }) {
  const { t } = useTranslation();
  const half = HALF_HEIGHT_M * 1000;
  const mirror = 2 * state.gapMm + half;
  const frozen = state.gapMm + state.coolingMm + half;
  const beyond = (u: number) => yOf(state.side, u + half) + (state.side === "above" ? -5 : 13);
  return (
    <g>
      <Poles side={state.side} from={mirror - half} northFar={false} dx={-IMAGE_OFFSET} ghost />
      <Poles side={state.side} from={frozen - half} northFar dx={IMAGE_OFFSET} ghost />
      <g fill="currentColor" fontSize={10} textAnchor="middle">
        <text x={VIEW.axis - IMAGE_OFFSET * MM} y={beyond(mirror)}>
          {t("experiments.superconductor.view.mirror")}
        </text>
        <text x={VIEW.axis + IMAGE_OFFSET * MM} y={beyond(frozen) + (state.side === "above" ? -11 : 11)}>
          {t("experiments.superconductor.view.frozen")}
        </text>
      </g>
    </g>
  );
}

/** The gap from the magnet's face to the disc's, an arrow and its length, at the drawing's left. */
function Gap({ state }: { state: DiscState }) {
  const locale = useLocale();
  const [a, b] = [yOf(state.side, 0), yOf(state.side, state.gapMm)];
  if (Math.abs(b - a) < 6) return null;
  const x = VIEW.axis - (DISC.width / 2) * MM - 16;
  return (
    <g stroke="currentColor" fill="currentColor" strokeWidth={1}>
      <line x1={x} y1={a} x2={x} y2={b} />
      <line x1={x - 4} y1={a} x2={x + 4} y2={a} />
      <line x1={x - 4} y1={b} x2={x + 4} y2={b} />
      <text x={x - 6} y={(a + b) / 2 + 4} fontSize={11} textAnchor="end" stroke="none">
        {`${formatNumber(state.gapMm, 2, locale)} mm`}
      </text>
    </g>
  );
}

/**
 * The magnet and the disc from the side, to scale along the axis: the magnet's
 * poles, the disc where it is (resting, bouncing or falling), the height it
 * was cooled at dashed, and while it holds the two images behind its face.
 */
export function DiscView({ state, label }: { state: DiscState; label: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const magnet = span(state.side, -MAGNET_HEIGHT_M * 1000, 0, MAGNET_DIAMETER_M * 1000);
  const disc = span(state.side, state.gapMm, state.gapMm + DISC.thick, DISC.width);
  const cooled = yOf(state.side, state.coolingMm);
  const discMiddle = disc.y + disc.height / 2;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} select-none`}
    >
      {state.holds && <Images state={state} />}
      <Poles side={state.side} from={-MAGNET_HEIGHT_M * 1000} northFar />
      <rect {...disc} rx={2} fill={DISC_FILL} stroke="currentColor" strokeWidth={1.2} />
      <line
        x1={VIEW.axis - (DISC.width / 2) * MM - 6}
        y1={cooled}
        x2={VIEW.labels - 6}
        y2={cooled}
        stroke="currentColor"
        strokeDasharray="5 4"
        strokeOpacity={0.8}
      />
      <Gap state={state} />
      <text x={VIEW.axis} y={discMiddle + 4} fontSize={11} textAnchor="middle" fill="#ffffff">
        {`${formatNumber(state.temperatureK, 0, locale)} K`}
      </text>
      <g fill="currentColor" fontSize={11}>
        <text x={VIEW.labels} y={magnet.y + magnet.height / 2 + 4}>
          {t("experiments.superconductor.view.magnet")}
        </text>
        {/* Below the dashed line floating, above it hanging: the disc rests on its other side. */}
        <text x={VIEW.labels} y={cooled + (state.side === "above" ? 14 : -6)}>
          {t("experiments.superconductor.view.cooled", { mm: formatNumber(state.coolingMm, 0, locale) })}
        </text>
        <text x={VIEW.labels} y={discMiddle + 4}>
          {t("experiments.superconductor.view.disc")}
        </text>
      </g>
    </svg>
  );
}
