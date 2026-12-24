/**
 * The drawings of the page "It says red and it is blue": `RunView` (the card and the two heaps of
 * times), `WalkView` and `TimesView` (the model's evidence and its times), `StroopView` (what Stroop
 * found).
 *
 * Apart from `stroop-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every
 * number drawn is the port's (`simulate/stroop.ts`) or the visitor's own answer.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CLASH_S,
  READING_MORE_S,
  SQUARES_S,
  STEP_MS,
  arrivals,
  median,
  middlePath,
  walk,
  type Answer,
  type Reader,
  type StroopFigures,
  type Trial,
} from "./simulate/stroop";
import { STAGE, VIEW_FRAME } from "./stage";

/** What the cards show: colours, or shapes for an eye that tells the four colours apart badly. */
export type Look = "colour" | "shape";

/** The answers' names in the catalogue, in the order of the engine's numbers. */
export const NAMES: Record<Look, readonly string[]> = {
  colour: ["red", "blue", "green", "yellow"],
  shape: ["circle", "square", "triangle", "diamond"],
};

/** The card is dark in both appearances: yellow needs it. */
const PAPER = "#16181d";
const PRINT = "#f1f3f7";
const INKS = ["#ff5a52", "#4f9dff", "#35c46a", "#ffd633"] as const;

const FITS_HUE = 2;
const CLASH_HUE = 4;

/** The run's drawing in its own units: the card, the lanes' feet and the axis. */
const RUN = { width: 400, height: 242, cardX: 90, cardY: 8, cardW: 220, cardH: 116, left: 96, right: 388 };
const LANES = { fits: 166, clash: 210 } as const;
/** How high a stack of times may grow, the times' bin and the axis' ends, ms. */
const STACK = 30;
const BIN_MS = 50;
const AXIS_MS = { least: 2000, most: 5000 } as const;

/** The card's outline of shape `ink`, its middle at 200, 66. */
function Shape({ ink }: { ink: number }) {
  const line = { fill: "none", stroke: PRINT, strokeWidth: 3 };
  if (ink === 0) return <circle cx={200} cy={66} r={50} {...line} />;
  if (ink === 1) return <rect x={150} y={16} width={100} height={100} {...line} />;
  if (ink === 2) return <path d="M200,14 L274,116 L126,116 Z" {...line} />;
  return <path d="M200,14 L280,66 L200,118 L120,66 Z" {...line} />;
}

/** One card: a word in a colour, or a word in a shape. */
function Card({ card, look }: { card: Trial; look: Look }) {
  const { t } = useTranslation();
  const word = t(`experiments.stroop.names.${NAMES[look][card.word]}`);
  if (look === "colour") {
    return (
      <text x={200} y={78} fontSize={36} fontWeight={700} textAnchor="middle" fill={INKS[card.ink]}>
        {word}
      </text>
    );
  }
  return (
    <>
      <Shape ink={card.ink} />
      <text x={200} y={card.ink === 2 ? 102 : 72} fontSize={17} fontWeight={700} textAnchor="middle" fill={PRINT}>
        {word}
      </text>
    </>
  );
}

/** One heap: its times stacked in bins, wrong answers as open rings, the middle time as a line. */
function Lane({ answers, foot, most, colour }: { answers: Answer[]; foot: number; most: number; colour: string }) {
  const x = (ms: number) => RUN.left + (Math.min(ms, most) / most) * (RUN.right - RUN.left);
  const bins = new Map<number, Answer[]>();
  for (const answer of answers) {
    const bin = Math.min(Math.floor(answer.ms / BIN_MS), Math.ceil(most / BIN_MS));
    bins.set(bin, [...(bins.get(bin) ?? []), answer]);
  }
  const right = answers.filter((a) => a.right).map((a) => a.ms);
  return (
    <g>
      {[...bins].map(([bin, stack]) => {
        const step = Math.min(6.5, STACK / Math.max(1, stack.length - 1));
        return stack.map((answer, k) => (
          <circle
            key={`${bin}-${k}`}
            cx={x((bin + 0.5) * BIN_MS)}
            cy={foot - 4 - k * step}
            r={3}
            fill={answer.right ? colour : "none"}
            stroke={colour}
            strokeWidth={1.2}
          />
        ));
      })}
      {right.length > 0 && (
        <line
          data-testid="middle"
          x1={x(median(right))}
          y1={foot + 3}
          x2={x(median(right))}
          y2={foot - STACK - 8}
          stroke="currentColor"
          strokeWidth={1.6}
        />
      )}
    </g>
  );
}

/** The two heaps on one axis of seconds. */
function Heaps({ answers }: { answers: Answer[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const longest = Math.max(0, ...answers.map((a) => a.ms));
  const most = Math.min(AXIS_MS.most, Math.max(AXIS_MS.least, Math.ceil(longest / 1000) * 1000));
  const step = most > 2000 ? 1000 : 500;
  const ticks = Array.from({ length: most / step + 1 }, (_, k) => k * step);
  const x = (ms: number) => RUN.left + (ms / most) * (RUN.right - RUN.left);
  const lane = (fits: boolean) => {
    const foot = fits ? LANES.fits : LANES.clash;
    return (
      <g>
        <text x={6} y={foot - 4} fontSize={12} className="fill-current">
          {t(`experiments.stroop.kinds.${fits ? "fits" : "clash"}`)}
        </text>
        <line x1={RUN.left} y1={foot} x2={RUN.right} y2={foot} stroke="currentColor" strokeOpacity={0.6} />
        <Lane
          answers={answers.filter((a) => a.fits === fits)}
          foot={foot}
          most={most}
          colour={hue(fits ? FITS_HUE : CLASH_HUE)}
        />
      </g>
    );
  };
  return (
    <g>
      {lane(true)}
      {lane(false)}
      {ticks.map((ms) => (
        <g key={ms}>
          <line x1={x(ms)} y1={LANES.clash} x2={x(ms)} y2={LANES.clash + 4} stroke="currentColor" />
          <text x={x(ms)} y={224} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(ms / 1000, step < 1000 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <text x={RUN.right} y={238} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.stroop.chart.time")}
      </text>
    </g>
  );
}

/**
 * The run: the card on top (empty between two cards, with a tick or a cross for the last answer) and
 * under it the two heaps of times, or while a run is on only how far it is, so that they do not
 * distract.
 */
export function RunView({
  look,
  card,
  mark,
  answers,
  progress,
}: {
  look: Look;
  card: Trial | null;
  /** The last answer, shown while no card is. */
  mark: "right" | "wrong" | null;
  answers: Answer[];
  /** While a run is on: which card it is at, in words. */
  progress: string | null;
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${RUN.width} ${RUN.height}`}
      role="img"
      aria-label={t("experiments.stroop.view_run")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={RUN.cardX} y={RUN.cardY} width={RUN.cardW} height={RUN.cardH} rx={8} fill={PAPER} />
      {card ? (
        <Card card={card} look={look} />
      ) : (
        <text x={200} y={76} fontSize={28} textAnchor="middle" fill={PRINT}>
          {mark === "right" ? "✓" : mark === "wrong" ? "✗" : "+"}
        </text>
      )}
      {progress === null ? (
        <Heaps answers={answers} />
      ) : (
        <text x={200} y={180} fontSize={15} textAnchor="middle" className="fill-current">
          {progress}
        </text>
      )}
    </svg>
  );
}

/** The model's two drawings: one axis of time for both. */
const MODEL = { width: 400, left: 34, right: 390 } as const;
const WALK = { height: 232, middle: 106, reach: 78 } as const;
/** Walks drawn of each kind. */
const WALKS = 4;

/** The model's axis: to half as long again as the slow tenth of the clashing words, in half seconds. */
function windowMs(shown: StroopFigures): number {
  const slowest = Math.max(shown.clash.slow_ms, shown.fits.slow_ms);
  return Math.min(8000, Math.max(1000, Math.ceil((1.5 * slowest) / 500) * 500));
}

/** The ticks and the name of the model's axis, at `y`. */
function TimeAxis({ most, y }: { most: number; y: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const step = most > 4000 ? 1000 : 500;
  const ticks = Array.from({ length: Math.floor(most / step) + 1 }, (_, k) => k * step);
  return (
    <g>
      {ticks.map((ms) => (
        <text
          key={ms}
          x={MODEL.left + (ms / most) * (MODEL.right - MODEL.left)}
          y={y}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(ms / 1000, step < 1000 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={MODEL.right} y={y + 14} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.stroop.chart.time")}
      </text>
    </g>
  );
}

/**
 * The evidence between its two barriers: four drawn trials of each kind (thin) and the middle of many
 * (thick). A clashing word pulls the walk down first, towards the wrong answer; then the colour
 * takes over.
 */
export function WalkView({ reader, shown, seed }: { reader: Reader; shown: StroopFigures; seed: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const most = windowMs(shown);
  const x = (ms: number) => MODEL.left + (ms / most) * (MODEL.right - MODEL.left);
  const y = (evidence: number) =>
    WALK.middle - (Math.max(-reader.barrier, Math.min(reader.barrier, evidence)) / reader.barrier) * WALK.reach;
  const points = (path: readonly number[]) =>
    [`${x(0).toFixed(1)},${y(0)}`]
      .concat(
        path
          .map((evidence, k) => [reader.rest_ms + k * STEP_MS, evidence] as const)
          .filter(([ms]) => ms <= most)
          .map(([ms, evidence]) => `${x(ms).toFixed(1)},${y(evidence).toFixed(1)}`),
      )
      .join(" ");
  const kinds = [true, false].map((fits) => ({ fits, colour: hue(fits ? FITS_HUE : CLASH_HUE) }));
  const [top, bottom] = [y(reader.barrier), y(-reader.barrier)];
  return (
    <svg
      viewBox={`0 0 ${MODEL.width} ${WALK.height}`}
      role="img"
      aria-label={t("experiments.stroop.view_walk")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[top, bottom].map((at) => (
        <line key={at} x1={MODEL.left} y1={at} x2={MODEL.right} y2={at} stroke="currentColor" strokeWidth={2} />
      ))}
      <line x1={MODEL.left} y1={WALK.middle} x2={MODEL.right} y2={WALK.middle} stroke="currentColor" opacity={0.3} />
      {kinds.map(({ fits, colour }) =>
        Array.from({ length: WALKS }, (_, k) => (
          <polyline
            key={`${fits}-${k}`}
            points={points(walk(reader, fits, seed + k))}
            fill="none"
            stroke={colour}
            strokeOpacity={0.4}
          />
        )),
      )}
      {kinds.map(({ fits, colour }, k) => (
        <g key={String(fits)}>
          <polyline points={points(middlePath(reader, fits))} fill="none" stroke={colour} strokeWidth={3.5} />
          <rect x={MODEL.left + k * 92} y={7} width={9} height={9} fill={colour} />
          <text x={MODEL.left + 13 + k * 92} y={16} fontSize={11} className="fill-current">
            {t(`experiments.stroop.kinds.${fits ? "fits" : "clash"}`)}
          </text>
        </g>
      ))}
      <text x={MODEL.right} y={16} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.stroop.chart.right")}
      </text>
      <text x={MODEL.right} y={bottom + 14} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.stroop.chart.wrong")}
      </text>
      <TimeAxis most={most} y={bottom + 28} />
    </svg>
  );
}

/** The heaps' drawing: how far bars may go up and down from each lane's foot, and the bars' width in steps. */
const TIMES = { height: 200, up: 44, down: 24, feet: [58, 136], bin: 10 } as const;

/** The model's times: for each kind the share of right answers in every 50 ms upwards, of wrong ones downwards. */
export function TimesView({ reader, shown }: { reader: Reader; shown: StroopFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const most = windowMs(shown);
  const x = (ms: number) => MODEL.left + (ms / most) * (MODEL.right - MODEL.left);
  const binned = (row: readonly number[]) => {
    const bins = new Array<number>(Math.ceil(row.length / TIMES.bin)).fill(0);
    row.forEach((share, k) => {
      bins[Math.floor(k / TIMES.bin)] += share;
    });
    return bins;
  };
  const lanes = [true, false].map((fits, k) => {
    const { right, wrong } = arrivals(reader, fits);
    return { fits, foot: TIMES.feet[k], right: binned(right), wrong: binned(wrong) };
  });
  const tallest = Math.max(...lanes.flatMap((lane) => lane.right));
  const deepest = Math.max(1e-9, ...lanes.flatMap((lane) => lane.wrong));
  // One scale for all four, so that a heap's area is its share.
  const scale = Math.min(TIMES.up / tallest, TIMES.down / deepest);
  const width = x(TIMES.bin * STEP_MS) - x(0);
  const from = (k: number) => reader.rest_ms + k * TIMES.bin * STEP_MS;
  return (
    <svg
      viewBox={`0 0 ${MODEL.width} ${TIMES.height}`}
      role="img"
      aria-label={t("experiments.stroop.view_times")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {lanes.map(({ fits, foot, right, wrong }) => {
        const colour = hue(fits ? FITS_HUE : CLASH_HUE);
        const middle = x(fits ? shown.fits.median_ms : shown.clash.median_ms);
        const seen = (_: number, k: number) => from(k + 1) <= most;
        return (
          <g key={String(fits)}>
            {right.filter(seen).map((p, k) => (
              <rect key={k} x={x(from(k))} y={foot - p * scale} width={width} height={p * scale} fill={colour} />
            ))}
            {wrong.filter(seen).map((p, k) => (
              <rect key={k} x={x(from(k))} y={foot} width={width} height={p * scale} fill={colour} opacity={0.5} />
            ))}
            <line x1={MODEL.left} y1={foot} x2={MODEL.right} y2={foot} stroke="currentColor" />
            <line x1={middle} y1={foot + 3} x2={middle} y2={foot - TIMES.up - 4} stroke="currentColor" />
            <text x={MODEL.right} y={foot - TIMES.up + 6} fontSize={11} textAnchor="end" className="fill-current">
              {t(`experiments.stroop.kinds.${fits ? "fits" : "clash"}`)}
            </text>
          </g>
        );
      })}
      <TimeAxis most={most} y={176} />
    </svg>
  );
}

/** Stroop's bars in their own units: the longer one's length for its 47 seconds. */
const BARS = { width: 400, height: 116, left: 8, long: 310 } as const;

/** What Stroop found: how many seconds more 100 items took once word and colour disagreed. */
export function StroopView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const naming = CLASH_S - SQUARES_S;
  const bars = [
    { key: "reading", seconds: READING_MORE_S, colour: hue(FITS_HUE) },
    { key: "naming", seconds: naming, colour: hue(CLASH_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.stroop.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bars.map(({ key, seconds, colour }, k) => {
        const length = (seconds / naming) * BARS.long;
        const y = 12 + k * 52;
        return (
          <g key={key}>
            <text x={BARS.left} y={y + 8} fontSize={12} className="fill-current">
              {t(`experiments.stroop.trick.${key}`)}
            </text>
            <rect x={BARS.left} y={y + 16} width={length} height={18} rx={2} fill={colour} />
            <text x={BARS.left + length + 6} y={y + 30} fontSize={13} className="fill-current">
              {`+${formatNumber(seconds, 1, locale)} s`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
