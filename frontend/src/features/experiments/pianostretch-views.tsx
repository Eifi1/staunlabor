/**
 * The drawings of the page of the piano whose octaves are too wide: `OctaveView`, `KeyboardChart`, `PartialChart`.
 *
 * Apart from `pianostretch-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `pianostretch-sections.tsx` the text below
 * it. Every number drawn is the port's (`simulate/pianostretch.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  A4_KEY,
  OCTAVE,
  partialHz,
  stiffness,
  tuned,
  type OctaveFigures,
  type Pair,
  type Rule,
  type Strings,
} from "./simulate/pianostretch";
import { STAGE, VIEW_FRAME } from "./stage";

const UPPER_HUE = 0;
const OTHER_HUE = 2;

/** One row a pair: its name, the two partials over their distance, two seconds of their beats, the beats a second. */
const VIEW = { width: 420, height: 250, top: 30, row: 41, name: 10, count: 412, foot: 218 } as const;
const GAP = { mid: 118, half: 60, tall: 13 } as const;
const BAND = { left: 206, right: 350, half: 13, seconds: 2, samples: 480, quickest: 20 } as const;
/** What the distances' scale may end at, cents. */
const SPANS = [5, 10, 20, 50, 100, 200] as const;

/** The band's outline: as wide as the two partials together are loud, over two seconds. */
function bandPath(beatsHz: number, y: number): string {
  const at = (i: number) => BAND.left + ((BAND.right - BAND.left) * i) / BAND.samples;
  const half = (i: number) =>
    1 + (BAND.half - 1) * Math.abs(Math.cos((Math.PI * beatsHz * BAND.seconds * i) / BAND.samples));
  const ends = Array.from({ length: BAND.samples + 1 }, (_, i) => i);
  const over = ends.map((i) => `${at(i).toFixed(1)},${(y - half(i)).toFixed(1)}`);
  const under = ends.reverse().map((i) => `${at(i).toFixed(1)},${(y + half(i)).toFixed(1)}`);
  return `M${over.join("L")}L${under.join("L")}Z`;
}

/** The loudness of one pair over two seconds; a plain pale bar where it swings too fast to be drawn. */
function BeatBand({ pair, silent, y }: { pair: Pair; silent: boolean; y: number }) {
  const hue = useChartHue();
  const quick = pair.beats_hz > BAND.quickest;
  const path = useMemo(() => (quick ? "" : bandPath(pair.beats_hz, y)), [quick, pair.beats_hz, y]);
  if (quick) {
    return (
      <rect
        x={BAND.left}
        y={y - BAND.half}
        width={BAND.right - BAND.left}
        height={2 * BAND.half}
        fill="currentColor"
        fillOpacity={0.22}
      />
    );
  }
  return <path d={path} fill={silent ? hue(UPPER_HUE) : "currentColor"} fillOpacity={silent ? 1 : 0.65} />;
}

/** One pair of partials: the lower string's in the middle, the upper string's where it lies beside it. */
function PairRow({ pair, silent, span, y }: { pair: Pair; silent: boolean; span: number; y: number }) {
  const hue = useChartHue();
  const locale = useLocale();
  const x = GAP.mid + (GAP.half * pair.offset_cents) / span;
  return (
    <g opacity={pair.audible ? 1 : 0.35} data-pair={pair.number}>
      <text x={VIEW.name} y={y + 4.5} fontSize={13} fontWeight={600} className="fill-current">
        {`${2 * pair.number}:${pair.number}`}
      </text>
      <rect
        x={Math.min(x, GAP.mid)}
        y={y - GAP.tall}
        width={Math.abs(x - GAP.mid)}
        height={2 * GAP.tall}
        fill={hue(UPPER_HUE)}
        fillOpacity={0.18}
      />
      <line
        x1={GAP.mid}
        y1={y - GAP.tall}
        x2={GAP.mid}
        y2={y + GAP.tall}
        stroke="currentColor"
        strokeWidth={5}
        strokeOpacity={0.55}
      />
      <line x1={x} y1={y - GAP.tall} x2={x} y2={y + GAP.tall} stroke={hue(UPPER_HUE)} strokeWidth={2.2} />
      {pair.audible && <BeatBand pair={pair} silent={silent} y={y} />}
      <text x={VIEW.count} y={y + 4.5} fontSize={12.5} textAnchor="end" className="fill-current">
        {pair.audible ? `${formatNumber(pair.beats_hz, pair.beats_hz < 9.95 ? 1 : 0, locale)}/s` : "–"}
      </text>
    </g>
  );
}

/** The five pairs of partials that two strings an octave apart have in common, each with its beats. */
export function OctaveView({ shown }: { shown: OctaveFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const furthest = Math.max(...shown.pairs.map((pair) => Math.abs(pair.offset_cents)));
  const span = SPANS.find((most) => furthest <= most) ?? SPANS[SPANS.length - 1];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.pianostretch.view_octave")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shown.pairs.map((pair, i) => (
        <PairRow
          key={pair.number}
          pair={pair}
          silent={shown.silent.includes(pair.number)}
          span={span}
          y={VIEW.top + i * VIEW.row}
        />
      ))}
      <path
        d={`M${GAP.mid - GAP.half},${VIEW.foot}H${GAP.mid + GAP.half}M${BAND.left},${VIEW.foot}H${BAND.right}`}
        stroke="currentColor"
        fill="none"
      />
      {[-1, 0, 1].map((side) => (
        <g key={side}>
          <line
            x1={GAP.mid + side * GAP.half}
            y1={VIEW.foot}
            x2={GAP.mid + side * GAP.half}
            y2={VIEW.foot + 4}
            stroke="currentColor"
          />
          <text
            x={GAP.mid + side * GAP.half}
            y={VIEW.foot + 17}
            fontSize={11}
            textAnchor="middle"
            className="fill-current"
          >
            {`${side > 0 ? "+" : ""}${formatNumber(side * span, 0, locale)}${side > 0 ? " ct" : ""}`}
          </text>
        </g>
      ))}
      <text x={BAND.left} y={VIEW.foot + 17} fontSize={11} className="fill-current">
        0
      </text>
      <text x={BAND.right} y={VIEW.foot + 17} fontSize={11} textAnchor="end" className="fill-current">
        {`${BAND.seconds} s`}
      </text>
    </svg>
  );
}

/** The keyboard: its keys from left to right, how far each A ends from its place by the numbers, cents. */
const KEYBOARD = { width: 420, height: 250, left: 40, right: 408, top: 12, foot: 222, cents: [-40, 50] } as const;
const LAST_KEY = 88;
const NOTES = [1, 13, 25, 37, 49, 61, 73, 85] as const;
const LINES: readonly { rule: Rule; hue: number | null; dash?: string; width: number }[] = [
  { rule: "second", hue: OTHER_HUE, dash: "7 4", width: 1.8 },
  { rule: "first", hue: null, dash: "2 3", width: 1.8 },
  { rule: "tuner", hue: UPPER_HUE, width: 2.6 },
];

const keyX = (key: number) => KEYBOARD.left + ((key - 1) / (LAST_KEY - 1)) * (KEYBOARD.right - KEYBOARD.left);
const centsY = (cents: number) =>
  KEYBOARD.foot -
  ((cents - KEYBOARD.cents[0]) / (KEYBOARD.cents[1] - KEYBOARD.cents[0])) * (KEYBOARD.foot - KEYBOARD.top);

/** The three rules named beside a stroke of their line, in the corner no curve reaches. */
function KeyboardLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <>
      {[...LINES].reverse().map(({ rule, hue: index, dash, width }, i) => (
        <g key={rule}>
          <line
            x1={KEYBOARD.left + 10}
            y1={24 + 17 * i}
            x2={KEYBOARD.left + 38}
            y2={24 + 17 * i}
            stroke={index === null ? "currentColor" : hue(index)}
            strokeDasharray={dash}
            strokeWidth={width}
          />
          <text x={KEYBOARD.left + 45} y={28 + 17 * i} fontSize={11.5} className="fill-current">
            {t(`experiments.pianostretch.legend.${rule}`)}
          </text>
        </g>
      ))}
    </>
  );
}

/** What the octaves add up to, tuned from A4 outwards by three rules; the grey field is the octave that is played. */
export function KeyboardChart({ strings, octaveKey }: { strings: Strings; octaveKey: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const locale = useLocale();
  const curves = useMemo(() => LINES.map((line) => ({ ...line, keys: tuned(strings, line.rule) })), [strings]);
  return (
    <svg
      viewBox={`0 0 ${KEYBOARD.width} ${KEYBOARD.height}`}
      role="img"
      aria-label={t("experiments.pianostretch.view_keyboard")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={keyX(octaveKey)}
        y={KEYBOARD.top}
        width={keyX(octaveKey + OCTAVE) - keyX(octaveKey)}
        height={KEYBOARD.foot - KEYBOARD.top}
        fill="currentColor"
        fillOpacity={0.12}
      />
      {[-40, -20, 0, 20, 40].map((cents) => (
        <g key={cents}>
          <line
            x1={KEYBOARD.left}
            y1={centsY(cents)}
            x2={KEYBOARD.right}
            y2={centsY(cents)}
            stroke="currentColor"
            strokeOpacity={cents === 0 ? 0.8 : 0.2}
          />
          <text x={KEYBOARD.left - 6} y={centsY(cents) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${cents > 0 ? "+" : ""}${formatNumber(cents, 0, locale)}`}
          </text>
        </g>
      ))}
      {NOTES.map((key, i) => (
        <text
          key={key}
          x={keyX(key)}
          y={KEYBOARD.foot + 18}
          fontSize={11}
          fontWeight={key === A4_KEY ? 700 : 400}
          textAnchor="middle"
          className="fill-current"
        >
          {`A${i}`}
        </text>
      ))}
      {curves.map(({ rule, hue: index, dash, width, keys }) => (
        <g key={rule} stroke={index === null ? "currentColor" : hue(index)} data-rule={rule}>
          <polyline
            points={keys.map(([key, cents]) => `${keyX(key).toFixed(1)},${centsY(cents).toFixed(1)}`).join(" ")}
            fill="none"
            strokeWidth={width}
            strokeDasharray={dash}
          />
          {rule === "tuner" &&
            keys.map(([key, cents]) => (
              <circle key={key} cx={keyX(key)} cy={centsY(cents)} r={3.6} fill={hue(UPPER_HUE)} stroke="none" />
            ))}
        </g>
      ))}
      <KeyboardLegend />
    </svg>
  );
}

/** The trick: how far the first ten partials of two of the grand's strings lie above the whole multiples, cents. */
const SHARP = { width: 420, height: 226, left: 40, right: 384, top: 14, foot: 190, most: 60 } as const;
const PARTIALS = Array.from({ length: 10 }, (_, i) => i + 1);
const STRUNG = [
  { note: "A4", key: A4_KEY, hue: UPPER_HUE },
  { note: "A0", key: 1, hue: OTHER_HUE },
] as const;

const partialX = (n: number) => SHARP.left + ((n - 1) / (PARTIALS.length - 1)) * (SHARP.right - SHARP.left);
const sharpY = (cents: number) => SHARP.foot - (cents / SHARP.most) * (SHARP.foot - SHARP.top);
/** How far partial `n` lies above `n` times the first, cents. */
const sharpCents = (key: number, n: number) => 1200 * Math.log2(partialHz(1, stiffness("grand", key), n) / n);

export function PartialChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${SHARP.width} ${SHARP.height}`}
      role="img"
      aria-label={t("experiments.pianostretch.view_partials")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 20, 40, 60].map((cents) => (
        <g key={cents}>
          <line
            x1={SHARP.left}
            y1={sharpY(cents)}
            x2={SHARP.right}
            y2={sharpY(cents)}
            stroke="currentColor"
            strokeOpacity={cents === 0 ? 0.8 : 0.2}
          />
          <text x={SHARP.left - 12} y={sharpY(cents) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {cents === 0 ? "0" : `+${formatNumber(cents, 0, locale)}`}
          </text>
        </g>
      ))}
      {PARTIALS.map((n) => (
        <text key={n} x={partialX(n)} y={SHARP.foot + 18} fontSize={11} textAnchor="middle" className="fill-current">
          {n}
        </text>
      ))}
      {STRUNG.map(({ note, key, hue: index }) => (
        <g key={note} fill={hue(index)}>
          {PARTIALS.map((n) => (
            <g key={n}>
              <line
                x1={partialX(n)}
                y1={sharpY(0)}
                x2={partialX(n)}
                y2={sharpY(sharpCents(key, n))}
                stroke={hue(index)}
                strokeWidth={note === "A0" ? 5 : 1.6}
              />
              <circle cx={partialX(n)} cy={sharpY(sharpCents(key, n))} r={4} />
            </g>
          ))}
          <text x={SHARP.right + 9} y={sharpY(sharpCents(key, 10)) + 4} fontSize={12.5} fontWeight={600}>
            {note}
          </text>
        </g>
      ))}
    </svg>
  );
}
