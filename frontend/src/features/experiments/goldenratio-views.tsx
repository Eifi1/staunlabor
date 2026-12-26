/**
 * The drawings of the page of the golden ratio: `MeasureView`, `FineRulerView`, and the names of the ratios and lengths.
 *
 * Apart from `goldenratio-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `goldenratio-sections.tsx` the text below it. Every length and ratio drawn is the port's (`simulate/goldenratio.ts`); the
 * Parthenon's front is a plan of the few heights and widths measured, not a picture of it.
 */

import { Fragment, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  chance,
  figures,
  LEVELS_FT,
  pairsOf,
  pentagram,
  ratioOf,
  TARGETS,
  TOLERANCE_MAX,
  TOLERANCE_MIN,
  WIDTHS_FT,
  type Point,
  type RatioFigures,
  type Setup,
  type Target,
} from "./simulate/goldenratio";
import { STAGE, VIEW_FRAME } from "./stage";

/** The ratios looked for as signs, the same in every language. */
export const SIGNS: Readonly<Record<Target, string>> = {
  root2: "√2",
  threehalves: "3 : 2",
  phi: "φ",
  root3: "√3",
  two: "2 : 1",
};

/** The two lengths shown and the hits. */
const HUES = [0, 1] as const;
const HIT_HUE = 2;

const PARTS = ["whole", "long", "short", "middle"] as const;
const WIDTHS = ["low_step", "top_step", "column", "gap"] as const;
const LEVELS = ["ground", "step", "capital", "beam", "apex"] as const;

/** The name of every length of the thing, in the order of the port's. */
export function useLengthNames({ thing, sticks }: Pick<Setup, "thing" | "sticks">): string[] {
  const { t } = useTranslation();
  const name = (key: string, values: Record<string, string> = {}) =>
    t(`experiments.goldenratio.lengths.${key}`, values);
  if (thing === "pentagram") return PARTS.map((part) => name(part));
  if (thing === "sticks") return Array.from({ length: sticks }, (_, i) => name("stick", { number: String(i + 1) }));
  return [
    ...WIDTHS.map((width) => name(width)),
    ...pairsOf(LEVELS.length).map(([low, high]) => name("height", { from: name(LEVELS[low]), to: name(LEVELS[high]) })),
  ];
}

/** The frame: the thing above, the scale of all ratios below, from 1 to 4, a step of the same share equally wide. */
const VIEW = { width: 440, height: 338, middle: 220, foot: 218 } as const;
const SCALE = { left: 24, right: 416, top: 268, y: 306, most: 4 } as const;
const SCALE_TICKS = [1, 1.5, 2, 3, 4] as const;

const scaleX = (ratio: number) => SCALE.left + (Math.log(ratio) / Math.log(SCALE.most)) * (SCALE.right - SCALE.left);

interface Shown {
  setup: Setup;
  shown: RatioFigures;
}

/** A length laid beside the thing: a thick line with a stop at either end. */
function Tape({ from, to, hue }: { from: Point; to: Point; hue: string }) {
  const [[x1, y1], [x2, y2]] = [from, to];
  const long = Math.hypot(x2 - x1, y2 - y1);
  const [nx, ny] = [(-5 * (y2 - y1)) / long, (5 * (x2 - x1)) / long];
  return (
    <g stroke={hue} strokeWidth={3} strokeLinecap="round" data-testid="tape">
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      <line x1={x1 - nx} y1={y1 - ny} x2={x1 + nx} y2={y1 + ny} />
      <line x1={x2 - nx} y1={y2 - ny} x2={x2 + nx} y2={y2 + ny} />
    </g>
  );
}

/** How large the pentagram is drawn: its line, and where its middle stands. */
const STAR = { line: 200, y: 124 } as const;

/** The pentagram, the first length on the line to the right of its top, the second on the one to the left, its mirror image. */
function Star({ setup }: { setup: Setup }) {
  const hue = useChartHue();
  const { corners, near, far } = useMemo(() => pentagram(), []);
  const at = ([x, y]: Point): Point => [VIEW.middle + STAR.line * x, STAR.y + STAR.line * y];
  const ends: readonly (readonly [Point, Point])[] = [
    [corners[0], corners[2]],
    [corners[0], far],
    [corners[0], near],
    [near, far],
  ];
  const mirrored = ([x, y]: Point): Point => [-x, y];
  const [from, to] = ends[setup.first];
  const [from2, to2] = ends[setup.second];
  return (
    <g>
      <polygon
        points={[0, 2, 4, 1, 3].map((k) => at(corners[k]).join(",")).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <Tape from={at(from)} to={at(to)} hue={hue(HUES[0])} />
      <Tape from={at(mirrored(from2))} to={at(mirrored(to2))} hue={hue(HUES[1])} />
    </g>
  );
}

/** The front's drawing: pixels a foot, its columns and the space from one to the next, feet. */
const FRONT = { px: 2.7, columns: 8, left: 32, right: 408 } as const;
const [LOW_STEP, TOP_STEP, COLUMN] = WIDTHS_FT;
const PITCH = (TOP_STEP - 2 - COLUMN) / (FRONT.columns - 1);

const frontX = (feet: number) => VIEW.middle + FRONT.px * feet;
const frontY = (feet: number) => VIEW.foot - 8 - FRONT.px * feet;
/** The left edge of a column, feet from the middle. */
const columnAt = (k: number) => k * PITCH - TOP_STEP / 2 + 1;

/** One of the front's lengths: a height at its side of the building, with a thread to it, or a width where it is measured. */
function FrontTape({ place, side }: { place: number; side: 0 | 1 }) {
  const hue = useChartHue()(HUES[side]);
  if (place >= WIDTHS_FT.length) {
    const [low, high] = pairsOf(LEVELS_FT.length)[place - WIDTHS_FT.length];
    const x = side === 0 ? FRONT.left : FRONT.right;
    return (
      <g>
        {[low, high].map((level) => (
          <line
            key={level}
            x1={x}
            y1={frontY(LEVELS_FT[level])}
            x2={VIEW.middle}
            y2={frontY(LEVELS_FT[level])}
            stroke={hue}
            strokeDasharray="2 3"
          />
        ))}
        <Tape from={[x, frontY(LEVELS_FT[low])]} to={[x, frontY(LEVELS_FT[high])]} hue={hue} />
      </g>
    );
  }
  const spans: readonly (readonly [number, number, number])[] = [
    [-LOW_STEP / 2, LOW_STEP / 2, LEVELS_FT[0]],
    [-TOP_STEP / 2, TOP_STEP / 2, LEVELS_FT[1]],
    [columnAt(2), columnAt(2) + COLUMN, 20],
    [columnAt(4) + COLUMN, columnAt(5), 20],
  ];
  const [from, to, up] = spans[place];
  return <Tape from={[frontX(from), frontY(up)]} to={[frontX(to), frontY(up)]} hue={hue} />;
}

/** The front, only what is measured: three steps, eight columns, the beams on them, the gable. */
function Front({ setup }: { setup: Setup }) {
  const [, step, capital, beam, apex] = LEVELS_FT;
  const box = (key: string, from: number, wide: number, low: number, high: number) => (
    <rect
      key={key}
      x={frontX(from)}
      y={frontY(high)}
      width={FRONT.px * wide}
      height={FRONT.px * (high - low)}
      fill="var(--bg-surface)"
      stroke="currentColor"
      strokeOpacity={0.7}
    />
  );
  return (
    <g>
      {[0, 1, 2].map((k) => {
        const wide = LOW_STEP - (k * (LOW_STEP - TOP_STEP)) / 2;
        return box(`step ${k}`, -wide / 2, wide, (k * step) / 3, ((k + 1) * step) / 3);
      })}
      {Array.from({ length: FRONT.columns }, (_, k) => box(`column ${k}`, columnAt(k), COLUMN, step, capital))}
      {box("beam", -TOP_STEP / 2, TOP_STEP, capital, beam)}
      <polygon
        points={`${frontX(-TOP_STEP / 2)},${frontY(beam)} ${frontX(0)},${frontY(apex)} ${frontX(TOP_STEP / 2)},${frontY(beam)}`}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      <FrontTape place={setup.first} side={0} />
      <FrontTape place={setup.second} side={1} />
    </g>
  );
}

/** The sticks on their floor, numbered, the two shown in their colours. */
const STICKS = { left: 20, right: 420, foot: 212, long: 172, wide: 9 } as const;

function Sticks({ setup, shown }: Shown) {
  const hue = useChartHue();
  const pitch = (STICKS.right - STICKS.left) / setup.sticks;
  const fill = (k: number) => (k === setup.first ? hue(HUES[0]) : k === setup.second ? hue(HUES[1]) : "currentColor");
  return (
    <g>
      {shown.lengths.map((long, k) => {
        const x = STICKS.left + (k + 0.5) * pitch;
        const marked = k === setup.first || k === setup.second;
        return (
          <Fragment key={k}>
            <rect
              x={x - STICKS.wide / 2}
              y={STICKS.foot - STICKS.long * long}
              width={STICKS.wide}
              height={STICKS.long * long}
              fill={fill(k)}
              fillOpacity={marked ? 1 : 0.4}
            />
            <text x={x} y={STICKS.foot + 14} fontSize={12} textAnchor="middle" className="fill-current">
              {k + 1}
            </text>
          </Fragment>
        );
      })}
    </g>
  );
}

/** The two lengths shown, in their colours: the pentagram's in units of its line, the sticks' in cm, the Parthenon's in m. */
function Values({ setup, shown }: Shown) {
  const locale = useLocale();
  const hue = useChartHue();
  const said = (long: number) => {
    if (setup.thing === "pentagram") return formatNumber(long, 3, locale);
    if (setup.thing === "sticks") return `${formatNumber(100 * long, 1, locale)}\u00a0cm`;
    return `${formatNumber(long, 2, locale)}\u00a0m`;
  };
  return (
    <g fontSize={14} fontWeight={600} strokeWidth={0}>
      <text x={12} y={22} fill={hue(HUES[0])}>
        A: {said(shown.lengths[setup.first])}
      </text>
      <text x={VIEW.width - 12} y={22} textAnchor="end" fill={hue(HUES[1])}>
        B: {said(shown.lengths[setup.second])}
      </text>
    </g>
  );
}

/** Every pair's ratio as a line on one scale, the band of the tolerance about the ratio looked for, and the pair shown. */
function RatioScale({ setup, shown }: Shown) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lookedFor = TARGETS[setup.target];
  const share = setup.tolerance_pct / 100;
  const [from, to] = [scaleX(lookedFor * (1 - share)), scaleX(lookedFor * (1 + share))];
  const beyond = shown.ratios.filter((ratio) => ratio > SCALE.most).length;
  return (
    <g>
      <rect
        x={from}
        y={SCALE.top - 8}
        width={Math.max(1, to - from)}
        height={SCALE.y - SCALE.top + 8}
        fill={hue(HIT_HUE)}
        fillOpacity={0.25}
      />
      <text
        x={scaleX(lookedFor)}
        y={SCALE.top - 13}
        fontSize={14}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {SIGNS[setup.target]}
      </text>
      {shown.ratios.map(
        (ratio, k) =>
          ratio <= SCALE.most && (
            <line
              key={k}
              x1={scaleX(ratio)}
              y1={SCALE.top + 14}
              x2={scaleX(ratio)}
              y2={SCALE.y}
              stroke="currentColor"
              strokeOpacity={0.55}
            />
          ),
      )}
      {shown.hits.map(([i, j]) => {
        const x = scaleX(ratioOf(shown.lengths[i], shown.lengths[j]));
        return (
          <line
            key={`${i} ${j}`}
            x1={x}
            y1={SCALE.top}
            x2={x}
            y2={SCALE.y}
            stroke={hue(HIT_HUE)}
            strokeWidth={2.5}
            data-testid="hit"
          />
        );
      })}
      <line x1={SCALE.left} y1={SCALE.y} x2={SCALE.right} y2={SCALE.y} stroke="currentColor" />
      {SCALE_TICKS.map((tick) => (
        <text key={tick} x={scaleX(tick)} y={SCALE.y + 24} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(tick, tick === 1.5 ? 1 : 0, locale)}
        </text>
      ))}
      {shown.ratio <= SCALE.most && (
        <path
          d={`M ${scaleX(shown.ratio)} ${SCALE.y + 2} l 5 8 h -10 z`}
          className="fill-current"
          data-testid="shown-ratio"
        />
      )}
      {beyond > 0 && (
        <text x={SCALE.right} y={SCALE.top - 13} fontSize={12} textAnchor="end" className="fill-current">
          {t("experiments.goldenratio.view.beyond", { number: String(beyond) })}
        </text>
      )}
    </g>
  );
}

/** The thing with the two lengths laid on it, and below it the ratios of all its pairs. */
export function MeasureView({ setup, shown }: Shown) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t(`experiments.goldenratio.view_${setup.thing}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {setup.thing === "pentagram" && <Star setup={setup} />}
      {setup.thing === "parthenon" && <Front setup={setup} />}
      {setup.thing === "sticks" && <Sticks setup={setup} shown={shown} />}
      <Values setup={setup} shown={shown} />
      <RatioScale setup={setup} shown={shown} />
    </svg>
  );
}

/** The trick's frame: the tolerance across, every tick ten times the last, the hits up. */
const FINE = { width: 440, height: 282, left: 40, right: 424, top: 16, foot: 232, most: 12 } as const;
const FINE_TICKS = [0.01, 0.1, 1, 10] as const;
const HIT_TICKS = [0, 3, 6, 9, 12] as const;

const fineX = (tolerance: number) =>
  FINE.left +
  (Math.log(tolerance / TOLERANCE_MIN) / Math.log(TOLERANCE_MAX / TOLERANCE_MIN)) * (FINE.right - FINE.left);
const fineY = (hits: number) => FINE.foot - (hits / FINE.most) * (FINE.foot - FINE.top);

/** The Parthenon's columns and height are rounded to whole feet: finer than this, percent, the rounding decides what hits. */
const FEET_KNOWN_PCT = 1;

/** The path of the hits of a thing as the tolerance grows from `finest`: a step up at every pair's own distance from the golden ratio. */
function stairs(thing: "pentagram" | "parthenon", finest: number): string {
  const all = { thing, sticks: 2, seed: 0, target: "phi", tolerance_pct: TOLERANCE_MAX, first: 0, second: 1 } as const;
  const steps = figures(all)
    .ratios.map((ratio) => 100 * Math.abs(ratio / TARGETS.phi - 1))
    .filter((off) => off <= TOLERANCE_MAX)
    .sort((a, b) => a - b);
  const already = steps.filter((off) => off <= finest).length;
  return [
    `M ${fineX(finest)} ${fineY(already)}`,
    ...steps.slice(already).map((off, k) => `H ${fineX(off)} V ${fineY(already + k + 1)}`),
    `H ${FINE.right}`,
  ].join(" ");
}

/** What the sticks give on average, for as many pairs as the Parthenon has. */
function lotsPath(): string {
  const pairs = pairsOf(WIDTHS_FT.length + pairsOf(LEVELS_FT.length).length).length;
  return Array.from({ length: 61 }, (_, k) => {
    const tolerance = TOLERANCE_MIN * (TOLERANCE_MAX / TOLERANCE_MIN) ** (k / 60);
    return `${k === 0 ? "M" : "L"} ${fineX(tolerance)} ${fineY(pairs * chance("phi", tolerance))}`;
  }).join(" ");
}

/** How many pairs hit the golden ratio, the finer the ruler: the pentagram's stay, the sticks' go, the Parthenon's are known to 1 percent only. */
export function FineRulerView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(
    () => [
      { key: "pentagram", path: stairs("pentagram", TOLERANCE_MIN), hue: 2, dash: undefined },
      { key: "parthenon", path: stairs("parthenon", FEET_KNOWN_PCT), hue: 0, dash: undefined },
      { key: "lots", path: lotsPath(), hue: 1, dash: "6 4" },
    ],
    [],
  );
  return (
    <svg
      viewBox={`0 0 ${FINE.width} ${FINE.height}`}
      role="img"
      aria-label={t("experiments.goldenratio.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={12} className="fill-current">
        {HIT_TICKS.map((hits) => (
          <Fragment key={hits}>
            <line
              x1={FINE.left}
              y1={fineY(hits)}
              x2={FINE.right}
              y2={fineY(hits)}
              stroke="currentColor"
              strokeOpacity={hits === 0 ? 1 : 0.15}
            />
            <text x={FINE.left - 7} y={fineY(hits) + 4} textAnchor="end">
              {hits}
            </text>
          </Fragment>
        ))}
        {FINE_TICKS.map((tick) => (
          <text
            key={tick}
            x={fineX(tick)}
            y={FINE.foot + 18}
            textAnchor={tick === 10 ? "end" : tick === 0.01 ? "start" : "middle"}
          >
            {`${formatNumber(tick, tick === 0.01 ? 2 : tick === 0.1 ? 1 : 0, locale)}\u00a0%`}
          </text>
        ))}
        <text x={(FINE.left + FINE.right) / 2} y={FINE.foot + 39} fontSize={13} textAnchor="middle">
          {t("experiments.goldenratio.trick.axis")}
        </text>
      </g>
      {curves.map((curve, k) => (
        <Fragment key={curve.key}>
          <path d={curve.path} fill="none" stroke={hue(curve.hue)} strokeWidth={2.5} strokeDasharray={curve.dash} />
          <line
            x1={FINE.left + 12}
            y1={29 + 17 * k}
            x2={FINE.left + 38}
            y2={29 + 17 * k}
            stroke={hue(curve.hue)}
            strokeWidth={2.5}
            strokeDasharray={curve.dash}
          />
          <text x={FINE.left + 46} y={33 + 17 * k} fontSize={13} className="fill-current">
            {t(`experiments.goldenratio.trick.${curve.key}`)}
          </text>
        </Fragment>
      ))}
    </svg>
  );
}
