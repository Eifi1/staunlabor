/**
 * The drawings of the page on motion that hides a change: `RingView` (the dots round the cross), `ThresholdView` (from which
 * turning on the change counts as hidden) and `PlaceView` (what one place on the ring sees, standing and turning).
 *
 * Apart from `motionsilence-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). The ring keeps the
 * experiment's proportions, 0.92° of dot on 6.42° of radius, so it is right at every size once the reader sits far enough off.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, onScreen } from "./simulate/colour";
import {
  DOT_DEG,
  PERIOD_S,
  RING_DEG,
  SPEED_DEG_S,
  figures,
  passages,
  starts,
  type Ring,
} from "./simulate/motionsilence";
import { STAGE, VIEW_FRAME } from "./stage";

/** What goes round in a dot: its colour, or its brightness as in the measurement. */
export const LOOKS = ["colour", "grey"] as const;
export type Look = (typeof LOOKS)[number];

/** The ground behind the dots, 45 of the brightest dot's 256 candela a square metre as in the experiment, day and night: on the
 *  page's own ground the white dots or the black ones would be lost. */
const GROUND = css(onScreen([45 / 256, 45 / 256, 45 / 256]));

/** A dot's colour `cycle` rounds on: once round the hues, or from middling to bright to dark and back, evenly in light. */
function colourAt(cycle: number, look: Look): string {
  if (look === "colour") return `hsl(${((cycle % 1) * 360).toFixed(1)} 80% 60%)`;
  const light = (1 + Math.sin(2 * Math.PI * cycle)) / 2;
  return css(onScreen([light, light, light]));
}

/** The ring's box, its radius, and the ground's. */
const BOX = { size: 320, ring: 138, ground: 157 } as const;
const DOT = ((DOT_DEG / 2) * BOX.ring) / RING_DEG;

/** The dots round the cross: each begins at its own place in its round, all have gone on by `cycle` rounds and turned by `angle`. */
export function RingView({
  begin,
  cycle,
  angle,
  look,
  label,
}: {
  begin: readonly number[];
  cycle: number;
  angle: number;
  look: Look;
  label: string;
}) {
  const middle = BOX.size / 2;
  return (
    <svg
      viewBox={`0 0 ${BOX.size} ${BOX.size}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={middle} cy={middle} r={BOX.ground} fill={GROUND} />
      <path
        d={`M${middle - 8},${middle}H${middle + 8}M${middle},${middle - 8}V${middle + 8}`}
        stroke="white"
        strokeWidth={2.5}
      />
      <g data-testid="dots" data-angle={angle.toFixed(1)}>
        {begin.map((from, i) => {
          const at = ((360 / begin.length) * i + angle) * (Math.PI / 180);
          return (
            <circle
              key={i}
              cx={middle + BOX.ring * Math.cos(at)}
              cy={middle + BOX.ring * Math.sin(at)}
              r={DOT}
              fill={colourAt(from + cycle, look)}
            />
          );
        })}
      </g>
    </svg>
  );
}

/** The chart: its box, the plot in it, and how many pieces the line has. */
const CHART = { width: 400, height: 250, left: 40, right: 388, top: 42, bottom: 208, pieces: 40 } as const;
const FONT = 12.5;
const HIDDEN_HUE = 0;
const YOU_HUE = 1;

/** From which turning on the change counts as hidden, over the time of a round, and where the reader's ring is. */
export function ThresholdView({ ring, turning }: { ring: Ring; turning: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.motionsilence.chart.${key}`);
  const { left, right, top, bottom } = CHART;
  const x = (period: number) => left + ((period - PERIOD_S[0]) / (PERIOD_S[1] - PERIOD_S[0])) * (right - left);
  const y = (speed: number) => bottom - (speed / SPEED_DEG_S[1]) * (bottom - top);
  const line = useMemo(
    () =>
      Array.from({ length: CHART.pieces + 1 }, (_, i) => {
        const period = PERIOD_S[0] + (i / CHART.pieces) * (PERIOD_S[1] - PERIOD_S[0]);
        return [period, figures({ dots: ring.dots, period_s: period, speed_deg_s: 0 }).threshold_deg_s] as const;
      }),
    [ring.dots],
  );
  const drawn = line.map(([period, speed]) => `${x(period).toFixed(1)},${y(speed).toFixed(1)}`).join("L");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={c("view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${drawn}L${right},${top}L${left},${top}Z`} fill={hue(HIDDEN_HUE)} fillOpacity={0.18} />
      <path d={`M${drawn}`} fill="none" stroke={hue(HIDDEN_HUE)} strokeWidth={2.5} />
      <path d={`M${left},${top}V${bottom}H${right}`} fill="none" stroke="currentColor" />
      <g fontSize={FONT} className="fill-current">
        <text x={8} y={15}>
          {c("speed")}
        </text>
        <rect x={left} y={24} width={12} height={12} fill={hue(HIDDEN_HUE)} fillOpacity={0.35} />
        <text x={left + 18} y={34}>
          {c("hidden")}
        </text>
        {[0, 100, 200].map((speed) => (
          <text key={speed} x={left - 6} y={y(speed) + 4} textAnchor="end">
            {formatNumber(speed, 0, locale)}
          </text>
        ))}
        {[2, 4, 6, 8, 10, 12].map((period) => (
          <text key={period} x={x(period)} y={bottom + 17} textAnchor="middle">
            {formatNumber(period, 0, locale)}
          </text>
        ))}
        <text x={(left + right) / 2} y={CHART.height - 7} textAnchor="middle">
          {c("period")}
        </text>
      </g>
      <circle
        data-testid="you"
        cx={x(ring.period_s)}
        cy={y(turning ? ring.speed_deg_s : 0)}
        r={6}
        fill={hue(YOU_HUE)}
        stroke="currentColor"
      />
    </svg>
  );
}

/** The two strips: their box, how long one looks, s, the slices of the standing one, and the draw they start from. */
const STRIP = { width: 400, height: 158, left: 12, right: 388, thick: 30, look_s: 3, slices: 60, seed: 5 } as const;

/** What one place on the ring sees for three seconds: one dot that changes slowly, or one dot after the other. */
export function PlaceView({ ring }: { ring: Ring }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.motionsilence.sweet.${key}`);
  const first = starts(ring.dots, STRIP.seed)[0];
  const seen = useMemo(() => passages(ring, STRIP.seed, STRIP.look_s), [ring]);
  const x = (time: number) => STRIP.left + (time / STRIP.look_s) * (STRIP.right - STRIP.left);
  const slice = STRIP.look_s / STRIP.slices;
  const [stands, turns] = [22, 84];
  return (
    <svg
      viewBox={`0 0 ${STRIP.width} ${STRIP.height}`}
      role="img"
      aria-label={s("view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g data-testid="stands">
        {Array.from({ length: STRIP.slices }, (_, i) => (
          <rect
            key={i}
            x={x(i * slice)}
            y={stands}
            // A hair wider than the slice, so that no seam shows between two.
            width={x(slice) - x(0) + (i < STRIP.slices - 1 ? 0.5 : 0)}
            height={STRIP.thick}
            fill={colourAt(first + ((i + 0.5) * slice) / ring.period_s, "colour")}
          />
        ))}
      </g>
      <rect x={STRIP.left} y={turns} width={STRIP.right - STRIP.left} height={STRIP.thick} fill={GROUND} />
      <g data-testid="turns">
        {seen.map((passage, i) => (
          <rect
            key={i}
            x={x(passage.from_s)}
            y={turns}
            width={x(passage.to_s) - x(passage.from_s)}
            height={STRIP.thick}
            fill={colourAt(passage.cycle, "colour")}
          />
        ))}
      </g>
      <g fontSize={FONT} className="fill-current">
        <text x={STRIP.left} y={stands - 7}>
          {s("stands")}
        </text>
        <text x={STRIP.left} y={turns - 7}>
          {s("turns")}
        </text>
        {[0, 1, 2, 3].map((time) => (
          <text
            key={time}
            x={x(time)}
            y={STRIP.height - 24}
            textAnchor={time === 0 ? "start" : time === STRIP.look_s ? "end" : "middle"}
          >
            {formatNumber(time, 0, locale)}
          </text>
        ))}
        <text x={STRIP.width / 2} y={STRIP.height - 7} textAnchor="middle">
          {s("time")}
        </text>
      </g>
    </svg>
  );
}
