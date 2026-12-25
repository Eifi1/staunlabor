/**
 * The drawings of the page "Catch the ruler": `StickView` (the visitor's stick, the hand that lets go and the one that
 * catches), `DropView` (the ruler and the banknote at the moment the fingers close), `FallChart` (how far things fall in which
 * time) and `ClockView` (the trick: a ruler with times on it).
 *
 * Apart from `rulerdrop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number drawn is the
 * port's (`simulate/rulerdrop.ts`) or the visitor's own time.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import type { Run } from "./rulerdrop-catch";
import { RULER_MM, STICK_MM, STUDENTS_MS, fallenMm, type Drop, type DropFigures } from "./simulate/rulerdrop";
import { STAGE, VIEW_FRAME } from "./stage";

const RULER_HUE = 3;
const NOTE_HUE = 2;
const PEOPLE_HUE = 4;
/** Wood and skin, the same in a light and a dark page, and the ink on them. */
const WOOD = "#f0d9a8";
const SKIN = "#d99a72";
const INK = "#3a2a14";

/** Two fingertips on either side of `x`, `gap` apart. */
function Fingers({ x, y, gap }: { x: number; y: number; gap: number }) {
  return (
    <g fill={SKIN} stroke={INK} strokeWidth={0.8}>
      <rect x={x - gap / 2 - 34} y={y - 8} width={34} height={16} rx={8} />
      <rect x={x + gap / 2} y={y - 8} width={34} height={16} rx={8} />
    </g>
  );
}

/** A ruler of `length` mm hanging down to its zero at `zero`: a line a centimetre, a number every `every`. */
function Ruler({
  x,
  zero,
  width,
  length,
  scale,
  every,
  bottom,
}: {
  x: number;
  zero: number;
  width: number;
  length: number;
  /** The drawing's units a millimetre. */
  scale: number;
  every: number;
  /** The drawing's foot: lines beyond it or above its top are not drawn. */
  bottom: number;
}) {
  const lines = Array.from({ length: length / 10 + 1 }, (_, cm) => ({ cm, y: zero - cm * 10 * scale }));
  return (
    <g>
      <rect
        x={x - width / 2}
        y={zero - length * scale}
        width={width}
        height={length * scale}
        fill={WOOD}
        stroke={INK}
        strokeWidth={0.8}
      />
      {lines
        .filter(({ y }) => y > -10 && y < bottom + 10)
        .map(({ cm, y }) => (
          <g key={cm}>
            <line
              x1={x - width / 2}
              y1={y}
              x2={x - width / 2 + (cm % 5 ? 6 : 11)}
              y2={y}
              stroke={INK}
              strokeWidth={0.8}
            />
            {/* None at the wood's far end or the drawing's top: an edge would cut the figure in two. */}
            {cm > 0 && cm * 10 < length && y > 6 && cm % every === 0 && (
              <text x={x + width / 2 - 4} y={y + 4} fontSize={11} textAnchor="end" fill={INK}>
                {cm}
              </text>
            )}
          </g>
        ))}
    </g>
  );
}

/** The run's drawing: where the stick hangs, the hand that holds and the one that catches, units a millimetre. */
const STICK = { width: 400, height: 300, x: 110, wide: 52, holds: 36, catches: 215, scale: 0.5, text: 212 } as const;

/** What the drawing shows of a run: its times, how long the stick has been falling, what became of the last press. */
interface Stick {
  times: Run["times"];
  falling: number | null;
  last: Run["last"];
}

/** How far the stick has fallen in the drawing, mm: it stays where it was caught, and is gone once it fell through. */
function stickFallen({ times, falling, last }: Stick): number {
  if (falling !== null) return fallenMm(falling);
  if (last === "through") return STICK_MM + 200;
  const time = times[times.length - 1];
  return last === "caught" && typeof time === "number" ? fallenMm(time) : 0;
}

/** The stick between the two hands, the reading at the lower one, and the tries so far. */
export function StickView(shown: Stick) {
  const { t } = useTranslation();
  const locale = useLocale();
  const clip = useId();
  const { times, falling, last } = shown;
  const fallen = stickFallen(shown);
  const held = fallen === 0 && falling === null;
  const cm = (mm: number) => `${formatNumber(mm / 10, 1, locale)} cm`;
  const line = (time: number | null) =>
    time === null ? t("experiments.rulerdrop.run.gone") : `${cm(fallenMm(time))} · ${formatNumber(time, 0, locale)} ms`;
  const { x, wide, holds, catches, scale, text } = STICK;
  return (
    <svg
      viewBox={`0 0 ${STICK.width} ${STICK.height}`}
      role="img"
      aria-label={t("experiments.rulerdrop.view_stick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect width={STICK.width} height={STICK.height} />
      </clipPath>
      <g clipPath={`url(#${clip})`} data-testid={falling === null ? undefined : "falling"}>
        <Ruler
          x={x}
          zero={catches + fallen * scale}
          width={wide}
          length={STICK_MM}
          scale={scale}
          every={5}
          bottom={STICK.height}
        />
      </g>
      <Fingers x={x} y={holds} gap={held ? wide : wide + 22} />
      <Fingers x={x} y={catches} gap={last === "caught" ? wide : wide + 14} />
      {last === "caught" && (
        <text x={text} y={catches + 7} fontSize={22} fontWeight={700} className="fill-current" data-testid="reading">
          {cm(fallen)}
        </text>
      )}
      {times.map((time, k) => (
        <text key={k} x={text} y={34 + k * 24} fontSize={13} className="fill-current" data-testid="try">
          {`${k + 1}.  ${line(time)}`}
        </text>
      ))}
    </svg>
  );
}

/** The model's drawing: the two fingers' height, the ruler's and the note's middle, units a millimetre. */
const DROP = { width: 400, height: 340, y: 120, ruler: 62, note: 262, scale: 0.36, length: 500, noteWide: 70 } as const;

/** The ruler and the banknote at the moment the fingers close, both let go at once. */
export function DropView({ drop, shown }: { drop: Drop; shown: DropFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const d = (key: string) => t(`experiments.rulerdrop.drop.${key}`);
  const { y, ruler, note, scale } = DROP;
  const down = shown.fallen_mm * scale;
  const long = drop.note_mm * scale;
  const wide = DROP.noteWide * scale;
  return (
    <svg
      viewBox={`0 0 ${DROP.width} ${DROP.height}`}
      role="img"
      aria-label={t("experiments.rulerdrop.view_drop")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect width={DROP.width} height={DROP.height} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <Ruler x={ruler} zero={y + down} width={34} length={DROP.length} scale={scale} every={5} bottom={DROP.height} />
        <rect
          data-testid="note"
          x={note - wide / 2}
          y={y - long / 2 + down}
          width={wide}
          height={long}
          rx={2}
          fill={hue(NOTE_HUE)}
          stroke={INK}
          strokeWidth={0.8}
        />
        {/* The note's middle, where the fingers wait. */}
        <line
          x1={note - wide / 2}
          y1={y + down}
          x2={note + wide / 2}
          y2={y + down}
          stroke="var(--bg-surface-2)"
          strokeDasharray="3 2"
        />
      </g>
      <Fingers x={ruler} y={y} gap={34} />
      <Fingers x={note} y={y} gap={shown.caught ? wide : 4} />
      <g className="fill-current" fontSize={12}>
        <text x={118} y={y - 4}>
          {d("ruler")}
        </text>
        <text x={118} y={y + 13} fontWeight={700}>
          {`${formatNumber(shown.fallen_mm / 10, 1, locale)} cm`}
        </text>
        <text x={318} y={y - 4}>
          {d("note")}
        </text>
        <text x={318} y={y + 13} fontWeight={700} data-testid="note-says">
          {d(shown.caught ? "caught" : "gone")}
        </text>
      </g>
    </svg>
  );
}

/** The chart: its edges, and how far its axes go. */
const CHART = {
  width: 400,
  height: 232,
  left: 46,
  right: 384,
  top: 18,
  bottom: 188,
  most_ms: 350,
  most_mm: 600,
} as const;
const chartX = (ms: number) => CHART.left + (ms / CHART.most_ms) * (CHART.right - CHART.left);
const chartY = (mm: number) =>
  CHART.bottom - (Math.min(mm, CHART.most_mm) / CHART.most_mm) * (CHART.bottom - CHART.top);

/** How far things fall in which time, with the reading, half the banknote, a school ruler and the visitor's middle time. */
export function FallChart({ drop, shown, mine }: { drop: Drop; shown: DropFigures; mine: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.rulerdrop.chart.${key}`);
  const curve = Array.from({ length: CHART.most_ms / 5 + 1 }, (_, k) => k * 5)
    .map((ms) => `${chartX(ms).toFixed(1)},${chartY(fallenMm(ms, drop.place)).toFixed(1)}`)
    .join(" ");
  const levels = [
    { key: "half", mm: drop.note_mm / 2, colour: hue(NOTE_HUE) },
    { key: "school", mm: RULER_MM, colour: hue(PEOPLE_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.rulerdrop.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={11} className="fill-current">
        {[0, 200, 400, 600].map((mm) => (
          <g key={mm}>
            <line
              x1={CHART.left}
              y1={chartY(mm)}
              x2={CHART.right}
              y2={chartY(mm)}
              stroke="currentColor"
              opacity={mm ? 0.2 : 0.7}
            />
            <text x={CHART.left - 5} y={chartY(mm) + 4} textAnchor="end">
              {formatNumber(mm / 10, 0, locale) + (mm === 600 ? " cm" : "")}
            </text>
          </g>
        ))}
        {[0, 100, 200, 300].map((ms) => (
          <text key={ms} x={chartX(ms)} y={CHART.bottom + 16} textAnchor="middle">
            {formatNumber(ms, 0, locale)}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.bottom + 34} textAnchor="middle">
          {c("time")}
        </text>
        {levels.map(({ key, mm, colour }) => (
          <g key={key}>
            <line
              x1={CHART.left}
              y1={chartY(mm)}
              x2={CHART.right}
              y2={chartY(mm)}
              stroke={colour}
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <text x={CHART.left + 5} y={chartY(mm) - 5}>
              {c(key)}
            </text>
          </g>
        ))}
      </g>
      <polyline points={curve} fill="none" stroke={hue(RULER_HUE)} strokeWidth={2.5} data-testid="curve" />
      {mine !== null && mine <= CHART.most_ms && (
        <circle
          data-testid="mine"
          cx={chartX(mine)}
          cy={chartY(fallenMm(mine, drop.place))}
          r={8}
          fill="none"
          stroke={hue(PEOPLE_HUE)}
          strokeWidth={2.5}
        />
      )}
      <circle data-testid="now" cx={chartX(shown.time_ms)} cy={chartY(shown.fallen_mm)} r={5} fill="currentColor" />
    </svg>
  );
}

/** The ruler as a clock: its left end, its edges, units a millimetre. */
const CLOCK = { width: 400, height: 130, left: 20, top: 62, bottom: 102, scale: 1.2 } as const;
const clockX = (mm: number) => CLOCK.left + mm * CLOCK.scale;

/** A school ruler with times on its upper edge, equal steps ever wider apart; above it the students' times and the time a
 *  50-franc note needs, `note` ms. */
export function ClockView({ note }: { note: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { top, bottom } = CLOCK;
  const [mean, spread] = STUDENTS_MS;
  const [from, middle, to] = [mean - spread, mean, mean + spread].map((ms) => clockX(fallenMm(ms)));
  const noteX = clockX(fallenMm(note));
  return (
    <svg
      viewBox={`0 0 ${CLOCK.width} ${CLOCK.height}`}
      role="img"
      aria-label={t("experiments.rulerdrop.view_clock")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={11} textAnchor="middle" className="fill-current">
        <text x={noteX} y={20}>
          {t("experiments.rulerdrop.trick.note", { ms: formatNumber(note, 0, locale) })}
        </text>
        <text x={(from + to) / 2 + 20} y={20}>
          {t("experiments.rulerdrop.trick.students")}
        </text>
      </g>
      <line x1={noteX} y1={27} x2={noteX} y2={top} stroke={hue(NOTE_HUE)} strokeWidth={3} />
      <rect x={from} y={30} width={to - from} height={top - 30} fill={hue(PEOPLE_HUE)} opacity={0.35} />
      <line x1={middle} y1={30} x2={middle} y2={top} stroke={hue(PEOPLE_HUE)} strokeWidth={3} />
      <rect
        x={CLOCK.left}
        y={top}
        width={RULER_MM * CLOCK.scale}
        height={bottom - top}
        fill={WOOD}
        stroke={INK}
        strokeWidth={0.8}
      />
      <g fontSize={10} textAnchor="middle" fill={INK}>
        {Array.from({ length: 12 }, (_, k) => (k + 1) * 20).map((ms) => (
          <g key={ms}>
            <line x1={clockX(fallenMm(ms))} y1={top} x2={clockX(fallenMm(ms))} y2={top + 9} stroke={INK} />
            {ms >= 80 && (
              <text x={clockX(fallenMm(ms))} y={top + 20}>
                {ms === 240 ? "240 ms" : ms}
              </text>
            )}
          </g>
        ))}
        {Array.from({ length: 31 }, (_, cm) => (
          <line
            key={cm}
            x1={clockX(cm * 10)}
            y1={bottom}
            x2={clockX(cm * 10)}
            y2={bottom - (cm % 5 ? 5 : 9)}
            stroke={INK}
            strokeWidth={0.8}
          />
        ))}
      </g>
      <g fontSize={11} textAnchor="middle" className="fill-current">
        {[0, 5, 10, 15, 20, 25].map((cm) => (
          <text key={cm} x={clockX(cm * 10)} y={bottom + 16}>
            {cm}
          </text>
        ))}
        <text x={CLOCK.width - 6} y={bottom + 16} textAnchor="end">
          30 cm
        </text>
      </g>
    </svg>
  );
}
