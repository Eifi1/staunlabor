/**
 * The drawings of the page of the twelve fifths: `CircleView`, `KeyBars`, `BeatStrips`, `TrickChart`.
 *
 * Apart from `temperament-page.tsx` (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `temperament-sections.tsx` the text below
 * it. Every number drawn is the port's (`simulate/temperament.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  C_AT,
  EQUAL_CT,
  FIFTH_CT,
  figures,
  laidFifths,
  MEANTONE_CT,
  NARROWED_MOST,
  NOTES,
  OCTAVE_CT,
  THIRD_CT,
  type Tuning,
  type TuningFigures,
} from "./simulate/temperament";
import { STAGE, VIEW_FRAME } from "./stage";

const THIRD_HUE = 0;
const FIFTH_HUE = 2;
const GAP_HUE = 4;
/** Under this a miss or an error is naught to every figure on the page (ct). */
export const HAIR_CT = 0.05;

/** The circle in its own units: one turn is an octave, C at the top, up is clockwise. */
const CIRCLE = { width: 420, height: 300, cx: 165, cy: 150, r: 112, label: 129, side: 316 } as const;

function at(ct: number, r: number = CIRCLE.r): readonly [number, number] {
  const a = (2 * Math.PI * ct) / OCTAVE_CT;
  return [CIRCLE.cx + r * Math.sin(a), CIRCLE.cy - r * Math.cos(a)];
}

const point = ([x, y]: readonly [number, number]) => `${x.toFixed(2)},${y.toFixed(2)}`;

/** The gap between the twelfth fifth's end and the start: an arc along the circle, a hollow dot, its size in words. */
function Gap({ start, miss }: { start: number; miss: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [x, y] = at(start + miss);
  const sign = miss > 0 ? "+" : "−";
  return (
    <g>
      <path
        d={`M${point(at(start))} A${CIRCLE.r},${CIRCLE.r} 0 0 ${miss > 0 ? 1 : 0} ${point([x, y])}`}
        fill="none"
        stroke={hue(GAP_HUE)}
        strokeWidth={7}
      />
      <circle cx={x} cy={y} r={5} fill="var(--bg-surface-2)" stroke={hue(GAP_HUE)} strokeWidth={2.5} />
      <text x={CIRCLE.side} y={CIRCLE.cy - 2} fontSize={16} fontWeight={700} fill={hue(GAP_HUE)}>
        {`${sign}${formatNumber(Math.abs(miss), 1, locale)} ct`}
      </text>
      <text x={CIRCLE.side} y={CIRCLE.cy + 14} fontSize={10.5} className="fill-current">
        {t(`experiments.temperament.play.${miss > 0 ? "over_short" : "under_short"}`)}
      </text>
    </g>
  );
}

/** The key's triad as a triangle, and beside its upper two corners the places a pure third and fifth would have. */
function Triad({ places, root }: { places: readonly number[]; root: number }) {
  const hue = useChartHue();
  const corners = [root, (root + 4) % NOTES, (root + 1) % NOTES].map((i) => point(at(places[i])));
  return (
    <g>
      <polygon
        points={corners.join(" ")}
        fill={hue(THIRD_HUE)}
        fillOpacity={0.14}
        stroke={hue(THIRD_HUE)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      {[THIRD_CT, FIFTH_CT].map((pure) => {
        const [x1, y1] = at(places[root] + pure, CIRCLE.r - 16);
        const [x2, y2] = at(places[root] + pure, CIRCLE.r + 6);
        return <line key={pure} x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={2} />;
      })}
    </g>
  );
}

/**
 * The fifths laid one on the other round a circle that is an octave: a line a
 * fifth, narrowed ones in colour; after the twelfth the gap to the start, to
 * scale, and the chosen key's triad with the pure third's and fifth's places.
 */
export function CircleView({ tuning, shown }: { tuning: Tuning; shown: TuningFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const places = shown.places_ct;
  const fifths = laidFifths(tuning);
  const whole = tuning.laid === NOTES;
  return (
    <svg
      viewBox={`0 0 ${CIRCLE.width} ${CIRCLE.height}`}
      role="img"
      aria-label={t("experiments.temperament.view_circle")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={CIRCLE.cx} cy={CIRCLE.cy} r={CIRCLE.r} fill="none" stroke="currentColor" strokeOpacity={0.35} />
      {fifths.slice(0, tuning.laid).map((size, i) => {
        const [x1, y1] = at(places[i]);
        const [x2, y2] = at(places[i] + size);
        const narrowed = FIFTH_CT - size > 1e-6;
        const newest = !whole && i === tuning.laid - 1;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={narrowed ? hue(FIFTH_HUE) : "currentColor"}
            strokeOpacity={newest ? 1 : 0.6}
            strokeWidth={newest ? 3 : 1.5}
          />
        );
      })}
      {whole && <Triad places={places} root={tuning.key} />}
      {whole && Math.abs(shown.miss_ct) >= HAIR_CT && <Gap start={places[0]} miss={shown.miss_ct} />}
      {places.map((ct, i) => {
        if (i > tuning.laid) return null;
        const [x, y] = at(ct);
        const [lx, ly] = at(ct, CIRCLE.label);
        const chosen = whole && i === tuning.key;
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={3.5} className="fill-current" />
            <text
              x={lx}
              y={ly + 4.5}
              fontSize={13}
              fontWeight={chosen ? 700 : 400}
              textAnchor="middle"
              className="fill-current"
            >
              {t(`experiments.temperament.notes.n${i}`)}
            </text>
          </g>
        );
      })}
      {!whole && (
        <text x={CIRCLE.side} y={CIRCLE.cy + 5} fontSize={14} className="fill-current">
          {t("experiments.temperament.play.laid_short", { n: String(tuning.laid) })}
        </text>
      )}
    </svg>
  );
}

/** The bars in their own units, and the errors they span (ct): the slider's worst is 54. */
const BARS = { width: 420, height: 212, left: 32, right: 414, top: 26, base: 184, low: -25, high: 60 } as const;
const TICKS = [-20, 0, 20, 40, 60];

/** Every key's third and fifth against the pure ones, in cents: up is too wide, down too narrow; the chosen key shaded. */
export function KeyBars({ shown, root }: { shown: TuningFigures; root: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const b = (key: string) => t(`experiments.temperament.bars.${key}`);
  const y = (ct: number) => BARS.top + ((BARS.high - ct) / (BARS.high - BARS.low)) * (BARS.base - BARS.top);
  const step = (BARS.right - BARS.left) / NOTES;
  const kinds = [
    { key: "third", errors: shown.thirds_ct, colour: hue(THIRD_HUE), dx: 5, legend: BARS.left },
    { key: "fifth", errors: shown.fifths_ct, colour: hue(FIFTH_HUE), dx: 17, legend: BARS.left + 170 },
  ];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.temperament.view_bars")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={BARS.left + root * step}
        y={BARS.top - 4}
        width={step}
        height={BARS.height - BARS.top}
        rx={4}
        className="fill-current"
        fillOpacity={0.12}
      />
      {TICKS.map((ct) => (
        <g key={ct}>
          <line
            x1={BARS.left}
            y1={y(ct)}
            x2={BARS.right}
            y2={y(ct)}
            stroke="currentColor"
            strokeOpacity={ct === 0 ? 1 : 0.2}
          />
          <text x={BARS.left - 5} y={y(ct) + 3.5} fontSize={11.5} textAnchor="end" className="fill-current">
            {formatNumber(ct, 0, locale)}
          </text>
        </g>
      ))}
      {kinds.map(({ key, errors, colour, dx, legend }) => (
        <g key={key}>
          <rect x={legend} y={5} width={10} height={10} fill={colour} />
          <text x={legend + 15} y={14} fontSize={12.5} className="fill-current">
            {b(key)}
          </text>
          {errors.map((ct, i) => (
            <rect
              key={i}
              x={BARS.left + i * step + dx}
              y={Math.min(y(0), y(ct)) - (Math.abs(ct) < HAIR_CT ? 1.5 : 0)}
              width={10}
              height={Math.max(3, Math.abs(y(ct) - y(0)))}
              fill={colour}
            />
          ))}
        </g>
      ))}
      {shown.places_ct.map((_, i) => (
        <text
          key={i}
          x={BARS.left + (i + 0.5) * step}
          y={BARS.height - 9}
          fontSize={12.5}
          fontWeight={i === root ? 700 : 400}
          textAnchor="middle"
          className="fill-current"
        >
          {t(`experiments.temperament.notes.n${i}`)}
        </text>
      ))}
    </svg>
  );
}

/** The strips in their own units, two seconds long; each row's middle and the swing's half height. */
const STRIPS = { width: 420, height: 142, left: 10, right: 410, half: 18, seconds: 2, samples: 1200 } as const;

/** The loudness of two partials that nearly meet, for `beats` a second, as a band that swells and fades. */
function band(beats: number, middle: number): string {
  const edge = (sign: number) =>
    Array.from({ length: STRIPS.samples + 1 }, (_, k) => {
      const s = (STRIPS.seconds * k) / STRIPS.samples;
      const x = STRIPS.left + ((STRIPS.right - STRIPS.left) * k) / STRIPS.samples;
      const loud = Math.abs(Math.cos(Math.PI * beats * s));
      return `${x.toFixed(1)},${(middle - sign * STRIPS.half * loud).toFixed(1)}`;
    });
  return [...edge(1), ...edge(-1).reverse()].join(" ");
}

/** The beats of the key's third and fifth over two seconds: a level band is a pure interval. */
export function BeatStrips({ shown }: { shown: TuningFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = [
    { key: "third_rate", beats: shown.third_beats, colour: hue(THIRD_HUE), label: 14 },
    { key: "fifth_rate", beats: shown.fifth_beats, colour: hue(FIFTH_HUE), label: 78 },
  ];
  return (
    <svg
      viewBox={`0 0 ${STRIPS.width} ${STRIPS.height}`}
      role="img"
      aria-label={t("experiments.temperament.view_beats")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, beats, colour, label }) => (
        <g key={key}>
          <text x={STRIPS.left} y={label} fontSize={12.5} className="fill-current">
            {t(`experiments.temperament.bars.${key}`, { n: formatNumber(beats, 1, locale) })}
          </text>
          <polygon points={band(beats, label + 26)} fill={colour} fillOpacity={0.75} />
        </g>
      ))}
      <text x={STRIPS.right} y={STRIPS.height - 5} fontSize={11.5} textAnchor="end" className="fill-current">
        {`${STRIPS.seconds} s`}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: the narrowing across, the errors up (ct). */
const TRICK = { width: 420, height: 236, left: 36, right: 408, top: 32, base: 204, low: -30, high: 56 } as const;

/**
 * What a chain's narrowing does: the eleven fifths, the third on C and the last
 * fifth, each a straight line; each is pure (a dot) at a place of its own.
 */
export function TrickChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const k = (key: string) => t(`experiments.temperament.trick.${key}`);
  const x = (ct: number) => TRICK.left + (ct / NARROWED_MOST) * (TRICK.right - TRICK.left);
  const y = (ct: number) => TRICK.top + ((TRICK.high - ct) / (TRICK.high - TRICK.low)) * (TRICK.base - TRICK.top);
  const ends = [0, NARROWED_MOST].map((narrowed_ct) => figures({ kind: "chain", narrowed_ct, key: C_AT, laid: NOTES }));
  const lines = [
    { key: "eleven", of: (f: TuningFigures) => f.fifths_ct[C_AT], colour: hue(FIFTH_HUE), dash: undefined },
    { key: "third", of: (f: TuningFigures) => f.thirds_ct[C_AT], colour: hue(THIRD_HUE), dash: undefined },
    { key: "last", of: (f: TuningFigures) => f.fifths_ct[NOTES - 1], colour: hue(GAP_HUE), dash: "7 3" },
  ].map(({ of, ...rest }) => {
    const [from, to] = ends.map(of);
    return { ...rest, from, to, pure: (NARROWED_MOST * from) / (from - to) };
  });
  const marks = [
    { key: "pythagorean", ct: 0, row: 12, anchor: "start" },
    { key: "equal", ct: EQUAL_CT, row: 25, anchor: "middle" },
    { key: "meantone", ct: MEANTONE_CT, row: 12, anchor: "middle" },
  ] as const;
  const names = [
    { key: "third", x: x(0.35), y: y(24), anchor: "start" },
    { key: "last", x: x(4.6), y: y(34), anchor: "end" },
    { key: "eleven", x: x(3.6), y: y(-13), anchor: "middle" },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.temperament.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-20, 0, 20, 40].map((ct) => (
        <g key={ct}>
          <line
            x1={TRICK.left}
            y1={y(ct)}
            x2={TRICK.right}
            y2={y(ct)}
            stroke="currentColor"
            strokeOpacity={ct === 0 ? 1 : 0.2}
          />
          <text x={TRICK.left - 5} y={y(ct) + 3.5} fontSize={11.5} textAnchor="end" className="fill-current">
            {formatNumber(ct, 0, locale)}
          </text>
        </g>
      ))}
      {marks.map(({ key, ct, row, anchor }) => (
        <g key={key}>
          <line
            x1={x(ct)}
            y1={row + 4}
            x2={x(ct)}
            y2={TRICK.base}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray="2 3"
          />
          <text x={x(ct)} y={row} fontSize={12.5} textAnchor={anchor} className="fill-current">
            {k(key)}
          </text>
        </g>
      ))}
      {lines.map(({ key, from, to, colour, dash, pure }) => (
        <g key={key}>
          <line
            x1={x(0)}
            y1={y(from)}
            x2={x(NARROWED_MOST)}
            y2={y(to)}
            stroke={colour}
            strokeWidth={2.5}
            strokeDasharray={dash}
          />
          <circle cx={x(pure)} cy={y(0)} r={5} fill={colour} />
        </g>
      ))}
      {names.map(({ key, x: nx, y: ny, anchor }) => (
        <text key={key} x={nx} y={ny} fontSize={12.5} textAnchor={anchor} className="fill-current">
          {k(key)}
        </text>
      ))}
      {[0, 2, 4, 6].map((ct) => (
        <text key={ct} x={x(ct)} y={TRICK.base + 13} fontSize={11.5} textAnchor="middle" className="fill-current">
          {formatNumber(ct, 0, locale)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 5} fontSize={11.5} textAnchor="end" className="fill-current">
        {k("axis")}
      </text>
    </svg>
  );
}
