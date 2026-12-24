/**
 * The drawings of the page "More keys, more thinking time": `RunView` (the lamps and the visitor's times
 * over their number), `ModelView` (how often each lamp lights, and the line over the information),
 * `HalvingView` and `MeasuredView` (the trick: the questions that halve, and what a study measured).
 *
 * Apart from `choice-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number
 * drawn is the port's (`simulate/choice.ts`) or the visitor's own time.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COUNTS,
  DIRECT,
  MEASURED_LAMPS,
  YOUNG_MS,
  fit,
  halvings,
  shares,
  type Answer,
  type Chooser,
  type ChoiceFigures,
  type Found,
} from "./simulate/choice";
import { STAGE, VIEW_FRAME } from "./stage";

const DIRECT_HUE = 2;
const OPPOSITE_HUE = 4;

/** The lamps' panel is dark in both appearances, so that a lit lamp stands out. */
const PANEL = "#16181d";
const UNLIT = "#3a3f4b";
const LIT = "#ffd633";
const PRINT = "#f1f3f7";
const INK = "#16181d";

/** A chart's box: its four edges in the drawing's own units, how far its axes go. */
interface Box {
  top: number;
  bottom: number;
  /** The last doubling on the axis, and the time at its top, ms. */
  doublings: number;
  most: number;
}

const LEFT = 58;
const RIGHT = 380;
const xOf = (box: Box, information: number) => LEFT + (information / box.doublings) * (RIGHT - LEFT);
const yOf = (box: Box, ms: number) => box.bottom - (Math.min(ms, box.most) / box.most) * (box.bottom - box.top);

/** The axes: times upwards, the number of lamps to the right, a doubling a step, with its bits if asked. */
function Axes({ box, bits = false, children }: { box: Box; bits?: boolean; children: ReactNode }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const times = [0, box.most / 2, box.most];
  const steps = Array.from({ length: box.doublings + 1 }, (_, k) => k);
  return (
    <g>
      {times.map((ms, k) => (
        <g key={ms}>
          <line
            x1={LEFT - 8}
            y1={yOf(box, ms)}
            x2={RIGHT + 12}
            y2={yOf(box, ms)}
            stroke="currentColor"
            opacity={0.25}
          />
          <text x={LEFT - 12} y={yOf(box, ms) + 4} fontSize={10} textAnchor="end" className="fill-current">
            {formatNumber(ms, 0, locale) + (k === 2 ? " ms" : "")}
          </text>
        </g>
      ))}
      <text x={4} y={box.bottom + 16} fontSize={10} className="fill-current">
        {t("experiments.choice.chart.lamps")}
      </text>
      {bits && (
        <text x={4} y={box.bottom + 30} fontSize={10} className="fill-current">
          {t("experiments.choice.chart.bits")}
        </text>
      )}
      {steps.map((k) => (
        <g key={k} fontSize={10} textAnchor="middle" className="fill-current">
          <text x={xOf(box, k)} y={box.bottom + 16}>
            {2 ** k}
          </text>
          {bits && (
            <text x={xOf(box, k)} y={box.bottom + 30}>
              {k}
            </text>
          )}
        </g>
      ))}
      {children}
    </g>
  );
}

/** A straight line over the doublings, from one lamp to the axis' end. */
function Slope({ box, start, bit, colour }: { box: Box; start: number; bit: number; colour: string }) {
  return (
    <line
      data-testid="slope"
      x1={xOf(box, 0)}
      y1={yOf(box, start)}
      x2={xOf(box, box.doublings)}
      y2={yOf(box, start + bit * box.doublings)}
      stroke={colour}
      strokeWidth={2.5}
    />
  );
}

/** The run's drawing in its own units. */
const RUN = { width: 400, height: 262, panel: { x: 58, y: 8, width: 284, height: 108 }, middle: 200 } as const;
const RUN_CHART = { top: 142, bottom: 230 } as const;
const AXIS_MS = { least: 800, most: 3000, step: 200 } as const;

/** Where lamp `i` of `lamps` stands: up to four in one row, more in rows of four. */
function place(i: number, lamps: number): { x: number; y: number } {
  const across = Math.min(lamps, 4);
  const rows = Math.ceil(lamps / 4);
  return {
    x: RUN.middle + ((i % 4) - (across - 1) / 2) * 66,
    y: RUN.panel.y + (RUN.panel.height * (Math.floor(i / 4) + 0.5)) / rows,
  };
}

/** What the panel shows: how many lamps, which one is lit, and whether they wear their keys' digits. */
export interface Panel {
  lamps: number;
  lit: number | null;
  digits: boolean;
}

function Lamps({ panel }: { panel: Panel }) {
  return (
    <g>
      <rect {...RUN.panel} rx={8} fill={PANEL} />
      {Array.from({ length: panel.lamps }, (_, i) => {
        const { x, y } = place(i, panel.lamps);
        const lit = i === panel.lit;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={21} fill={lit ? LIT : UNLIT} data-testid={lit ? "lit" : undefined} />
            {panel.digits && (
              <text x={x} y={y + 5} fontSize={15} fontWeight={700} textAnchor="middle" fill={lit ? INK : PRINT}>
                {i + 1}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** Every answer's time over its number of lamps, the middle ones as bars, and the line through them. */
function Times({ answers, found }: { answers: Answer[]; found: Found | null }) {
  const hue = useChartHue();
  const longest = Math.max(0, ...answers.map((a) => a.ms));
  const most = Math.min(AXIS_MS.most, Math.max(AXIS_MS.least, Math.ceil(longest / AXIS_MS.step) * AXIS_MS.step));
  const box: Box = { ...RUN_CHART, doublings: COUNTS.length - 1, most };
  const colour = hue(DIRECT_HUE);
  return (
    <Axes box={box}>
      {COUNTS.flatMap((lamps) =>
        answers
          .filter((a) => a.lamps === lamps)
          .map((a, k) => (
            <circle
              key={`${lamps}-${k}`}
              // Side by side in five columns, so that like times do not hide each other.
              cx={xOf(box, Math.log2(lamps)) + ((k % 5) - 2) * 4}
              cy={yOf(box, a.ms)}
              r={2.6}
              fill={a.right ? colour : "none"}
              fillOpacity={0.55}
              stroke={colour}
            />
          )),
      )}
      {found?.line && (
        <Slope box={box} start={found.line.start_ms} bit={found.line.bit_ms} colour={hue(OPPOSITE_HUE)} />
      )}
      {found?.blocks.map(
        ({ lamps, median_ms }) =>
          median_ms !== null && (
            <line
              key={lamps}
              data-testid="middle"
              x1={xOf(box, Math.log2(lamps)) - 13}
              y1={yOf(box, median_ms)}
              x2={xOf(box, Math.log2(lamps)) + 13}
              y2={yOf(box, median_ms)}
              stroke="currentColor"
              strokeWidth={3}
            />
          ),
      )}
    </Axes>
  );
}

/**
 * The run: the lamps on top, under them every answer's time over the number of lamps, or while a run is on
 * only how far it is and what became of the last press, so that the times do not distract.
 */
export function RunView({
  panel,
  answers,
  found,
  progress,
}: {
  panel: Panel;
  answers: Answer[];
  found: Found | null;
  /** While a run is on: where it is, and the last press, in words. */
  progress: { at: string; last: string } | null;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${RUN.width} ${RUN.height}`}
      role="img"
      aria-label={t("experiments.choice.view_run")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Lamps panel={panel} />
      {progress === null ? (
        <Times answers={answers} found={found} />
      ) : (
        <g textAnchor="middle" className="fill-current">
          <text x={RUN.middle} y={170} fontSize={16}>
            {progress.at}
          </text>
          <text x={RUN.middle} y={200} fontSize={16}>
            {progress.last}
          </text>
        </g>
      )}
    </svg>
  );
}

/** The model's drawing: the bars' foot and height, then the chart. */
const MODEL = { width: 400, height: 278, foot: 88, tall: 66 } as const;
const MODEL_CHART = { top: 122, bottom: 238 } as const;

/** How often each lamp lights, and where that stands on the line over the information. */
export function ModelView({ chooser, shown }: { chooser: Chooser; shown: ChoiceFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const parts = shares(chooser);
  const slot = (RIGHT - LEFT) / chooser.lamps;
  const width = Math.min(34, slot * 0.7);
  const longest = chooser.start_ms + 4 * chooser.bit_ms;
  const box: Box = { ...MODEL_CHART, doublings: 4, most: Math.max(600, Math.ceil(longest / 200) * 200) };
  const [x, y] = [xOf(box, shown.bits), yOf(box, shown.time_ms)];
  const colour = hue(OPPOSITE_HUE);
  return (
    <svg
      viewBox={`0 0 ${MODEL.width} ${MODEL.height}`}
      role="img"
      aria-label={t("experiments.choice.view_model")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={4} y={14} fontSize={11} className="fill-current">
        {t("experiments.choice.chart.often")}
      </text>
      {parts.map((share, i) => (
        <rect
          key={i}
          x={LEFT + (i + 0.5) * slot - width / 2}
          y={MODEL.foot - share * MODEL.tall}
          width={width}
          height={share * MODEL.tall}
          fill={hue(DIRECT_HUE)}
        />
      ))}
      <line x1={LEFT - 8} y1={MODEL.foot} x2={RIGHT + 12} y2={MODEL.foot} stroke="currentColor" />
      <Axes box={box} bits>
        <Slope box={box} start={chooser.start_ms} bit={chooser.bit_ms} colour={colour} />
        <line x1={x} y1={y} x2={x} y2={box.bottom} stroke="currentColor" strokeDasharray="4 3" />
        <circle
          cx={xOf(box, shown.equal_bits)}
          cy={yOf(box, shown.equal_ms)}
          r={6}
          fill="var(--bg-surface-2)"
          stroke={colour}
          strokeWidth={2}
        />
        <circle data-testid="now" cx={x} cy={y} r={5} fill="currentColor" />
      </Axes>
    </svg>
  );
}

/** The halving's drawing: eight lamps, the one that is lit, a row for each question. */
const HALVING = { width: 400, height: 132, lamps: 8, lit: 5 } as const;

/** Eight lamps and three questions: with each, the half without the lit lamp drops out. */
export function HalvingView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rows = Array.from({ length: halvings(HALVING.lamps) + 1 }, (_, question) => question);
  return (
    <svg
      viewBox={`0 0 ${HALVING.width} ${HALVING.height}`}
      role="img"
      aria-label={t("experiments.choice.view_halving")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map((question) => {
        const left = HALVING.lamps / 2 ** question;
        const from = Math.floor(HALVING.lit / left) * left;
        const y = 20 + question * 31;
        return (
          <g key={question}>
            <text x={8} y={y + 4} fontSize={12} className="fill-current">
              {question === 0
                ? t("experiments.choice.trick.before")
                : t("experiments.choice.trick.question", { n: question })}
            </text>
            {Array.from({ length: HALVING.lamps }, (_, i) => {
              const open = i >= from && i < from + left;
              return (
                <circle
                  key={i}
                  cx={160 + i * 30}
                  cy={y}
                  r={open ? 11 : 4}
                  fill={open ? hue(DIRECT_HUE) : "currentColor"}
                  fillOpacity={open ? 1 : 0.35}
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

const MEASURED = { width: 400, height: 246 } as const;
const MEASURED_CHART: Box = { top: 62, bottom: 208, doublings: 4, most: 700 };

/** What Sleimen-Malkoun and others measured: the mean times opposite the lamp with their line, and the line of
 *  their pilot with the button at the lamp. */
export function MeasuredView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const box = MEASURED_CHART;
  const opposite = fit(MEASURED_LAMPS, YOUNG_MS);
  const [start, bit] = DIRECT;
  const legend = [
    { key: "opposite", colour: hue(OPPOSITE_HUE) },
    { key: "direct", colour: hue(DIRECT_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${MEASURED.width} ${MEASURED.height}`}
      role="img"
      aria-label={t("experiments.choice.view_measured")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {legend.map(({ key, colour }, k) => (
        <g key={key}>
          <rect x={8} y={10 + k * 18} width={10} height={10} fill={colour} />
          <text x={24} y={19 + k * 18} fontSize={12} className="fill-current">
            {t(`experiments.choice.trick.${key}`)}
          </text>
        </g>
      ))}
      <Axes box={box} bits>
        <Slope box={box} start={start} bit={bit} colour={hue(DIRECT_HUE)} />
        <Slope box={box} start={opposite.start_ms} bit={opposite.bit_ms} colour={hue(OPPOSITE_HUE)} />
        {MEASURED_LAMPS.map((lamps, i) => (
          <circle
            key={lamps}
            data-testid="measured"
            cx={xOf(box, Math.log2(lamps))}
            cy={yOf(box, YOUNG_MS[i])}
            r={5}
            fill={hue(OPPOSITE_HUE)}
            stroke="var(--bg-surface-2)"
            strokeWidth={1.5}
          />
        ))}
      </Axes>
    </svg>
  );
}
