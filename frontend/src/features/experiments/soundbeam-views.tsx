/**
 * The drawings of the page of the sound that takes aim: `WaveView`, `DirectionChart`, `ArrowsView`.
 *
 * Apart from `soundbeam-page.tsx` (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `soundbeam-sections.tsx` the text below it. The
 * waves are painted by `soundbeam-paint.ts`; every number is the port's
 * (`simulate/soundbeam.ts`).
 */

import { useEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, share, type BeamFigures, type Setup } from "./simulate/soundbeam";
import { fieldOf, GRID, paint, SCENE, seatFrom } from "./soundbeam-paint";
import { STAGE, VIEW_FRAME } from "./stage";

const SEAT_HUE = 1;
const BEAM_HUE = 2;

/** The waves seen from above, in front of the row, slowed until one swing takes a second; a tap moves the seat. */
export function WaveView({
  setup,
  shown,
  running,
  onSeat,
}: {
  setup: Setup;
  shown: BeamFigures;
  running: boolean;
  onSeat?: (deg: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const canvas = useRef<HTMLCanvasElement>(null);
  const small = useRef<HTMLCanvasElement | null>(null);
  const [swings, setSwings] = useState(0);
  useFrameLoop(running, (dt) => setSwings((s) => (s + dt) % 1));
  const { speakers, spacing_cm, tone_hz, delay_us } = setup;
  const field = useMemo(
    () => fieldOf(speakers, spacing_cm, tone_hz, delay_us),
    [speakers, spacing_cm, tone_hz, delay_us],
  );
  useEffect(() => {
    const ctx = canvas.current?.getContext?.("2d");
    if (!ctx) return;
    small.current ??= Object.assign(document.createElement("canvas"), { width: GRID.columns, height: GRID.rows });
    const degrees = (deg: number) => `${formatNumber(Math.abs(deg), 0, locale)}°`;
    paint(ctx, small.current, { field, setup, shown, swings, degrees });
  }, [field, setup, shown, swings, locale]);
  const tap = (e: MouseEvent<HTMLCanvasElement>) =>
    onSeat?.(seatFrom(e.currentTarget.getBoundingClientRect(), e.clientX, e.clientY));
  return (
    <canvas
      ref={canvas}
      width={SCENE.width}
      height={SCENE.height}
      role="img"
      aria-label={t("experiments.soundbeam.view_waves")}
      onClick={onSeat && tap}
      className={`object-contain ${VIEW_FRAME} ${STAGE.wide} ${onSeat ? "cursor-pointer" : ""}`}
    />
  );
}

/** The level over the direction: decibels below a beam, down to `floor`. */
const CHART = { width: 420, height: 214, left: 40, right: 406, top: 34, base: 176, floor: -40, samples: 1440 } as const;
const DIRECTIONS = [-90, -60, -30, 0, 30, 60, 90] as const;
const LEVELS = [0, -10, -20, -30, -40] as const;

const chartX = (deg: number) => CHART.left + ((deg + 90) / 180) * (CHART.right - CHART.left);
const chartY = (db: number) => CHART.top + (Math.max(CHART.floor, db) / CHART.floor) * (CHART.base - CHART.top);
const level = (part: number) => (part > 0 ? 20 * Math.log10(part) : -Infinity);

function ChartGrid() {
  const locale = useLocale();
  return (
    <g>
      {LEVELS.map((db) => (
        <g key={db}>
          <line
            x1={CHART.left}
            y1={chartY(db)}
            x2={CHART.right}
            y2={chartY(db)}
            stroke="currentColor"
            strokeOpacity={db === CHART.floor ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={chartY(db) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(db, 0, locale)}
          </text>
        </g>
      ))}
      {DIRECTIONS.map((deg) => (
        <g key={deg}>
          <line x1={chartX(deg)} y1={CHART.base} x2={chartX(deg)} y2={CHART.base + 4} stroke="currentColor" />
          <text
            x={chartX(deg)}
            y={CHART.base + 17}
            fontSize={11}
            textAnchor={deg === 90 ? "end" : "middle"}
            className="fill-current"
          >
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        </g>
      ))}
    </g>
  );
}

/** How much of the full level goes in every direction, a mark over each beam, the seat's place on the curve. */
export function DirectionChart({ setup, shown }: { setup: Setup; shown: BeamFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curve = useMemo(
    () =>
      Array.from({ length: CHART.samples + 1 }, (_, i) => {
        const deg = -90 + (180 * i) / CHART.samples;
        return `${chartX(deg).toFixed(1)},${chartY(level(share(setup, deg))).toFixed(1)}`;
      }).join(" "),
    [setup],
  );
  const db = shown.seat_db;
  const x = chartX(setup.seat_deg);
  const says = db === null ? t("experiments.soundbeam.play.still") : `${formatNumber(db, 0, locale)} dB`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.soundbeam.view_directions")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartGrid />
      <text x={6} y={14} fontSize={11} className="fill-current">
        dB
      </text>
      {shown.beams_deg.map((deg) => (
        <path key={deg} d={`M${chartX(deg) - 5},${CHART.top - 11}h10l-5,8Z`} fill={hue(BEAM_HUE)} />
      ))}
      <polyline points={curve} fill="none" stroke={hue(BEAM_HUE)} strokeWidth={1.8} strokeLinejoin="round" />
      <g stroke={hue(SEAT_HUE)}>
        <line x1={x} y1={20} x2={x} y2={CHART.base} strokeDasharray="3 3" />
        <circle cx={x} cy={chartY(db ?? -Infinity)} r={4.5} fill={hue(SEAT_HUE)} />
      </g>
      <text x={x} y={14} fontSize={12} fontWeight={600} textAnchor="middle" fill={hue(SEAT_HUE)}>
        {says}
      </text>
    </svg>
  );
}

/** The trick's row: the page's start, all in step; and how long one wave's arrow is drawn. */
const ROW: Setup = { speakers: 8, spacing_cm: 17, tone_hz: 1000, delay_us: 0, seat_deg: 0 };
const ARROWS = { width: 420, height: 250, long: 30, middle: 240, rows: [30, 100, 200], left: 12, right: 408 } as const;

/** The arrows' joints, tip to tail, each turned by `turn` degrees against the last, in the middle of their row. */
function chain(turn: number, middleY: number): [number, number][] {
  const joints: [number, number][] = [[0, 0]];
  for (let n = 0; n < ROW.speakers; n++) {
    const angle = ((n - (ROW.speakers - 1) / 2) * turn * Math.PI) / 180;
    const [x, y] = joints[n];
    joints.push([x + ARROWS.long * Math.cos(angle), y + ARROWS.long * Math.sin(angle)]);
  }
  const middle = (axis: 0 | 1) =>
    (Math.min(...joints.map((j) => j[axis])) + Math.max(...joints.map((j) => j[axis]))) / 2;
  const [mx, my] = [middle(0), middle(1)];
  return joints.map(([x, y]) => [x - mx + ARROWS.middle, y - my + middleY]);
}

/** One arrow, its head at `to`. */
function Arrow({ from, to, color }: { from: [number, number]; to: [number, number]; color: string }) {
  const angle = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
  return (
    <g stroke={color} fill={color}>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} strokeWidth={2.2} />
      <path d="M0,0L-9,-4V4Z" transform={`translate(${to[0]} ${to[1]}) rotate(${angle})`} stroke="none" />
    </g>
  );
}

/** Three directions: every loudspeaker's wave as an arrow, the eight laid tip to tail; what is left is the dashed line. */
export function ArrowsView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { wave_cm, right_deg } = figures(ROW);
  const silence = right_deg ?? 0;
  const between = (Math.asin(Math.sin((silence * Math.PI) / 180) / 2) * 180) / Math.PI;
  return (
    <svg
      viewBox={`0 0 ${ARROWS.width} ${ARROWS.height}`}
      role="img"
      aria-label={t("experiments.soundbeam.view_arrows")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, between, silence].map((deg, row) => {
        const y = ARROWS.rows[row];
        const joints = chain((360 * ROW.spacing_cm * Math.sin((deg * Math.PI) / 180)) / wave_cm, y);
        const end = joints[joints.length - 1];
        return (
          <g key={ARROWS.rows[row]}>
            {row === 1 && (
              <line
                x1={joints[0][0]}
                y1={joints[0][1]}
                x2={end[0]}
                y2={end[1]}
                stroke={hue(SEAT_HUE)}
                strokeWidth={2.5}
                strokeDasharray="6 4"
              />
            )}
            {joints.slice(1).map((to, n) => (
              <Arrow key={n} from={joints[n]} to={to} color={hue(BEAM_HUE)} />
            ))}
            <text x={ARROWS.left} y={y + 5} fontSize={14} className="fill-current">
              {`${formatNumber(deg, deg === 0 ? 0 : 1, locale)}°`}
            </text>
            <text
              x={ARROWS.right}
              y={y + 5}
              fontSize={15}
              fontWeight={600}
              textAnchor="end"
              fill={hue(row === 1 ? SEAT_HUE : BEAM_HUE)}
            >
              {formatNumber(ROW.speakers * share(ROW, deg), row === 1 ? 1 : 0, locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
