/**
 * The drawings of the page of what can be left out: `SpectrumView`, `BitsChart`, `TrickView`.
 *
 * Apart from `masking-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `masking-sections.tsx` the text below it. Every level, threshold and
 * bit drawn is the port's (`simulate/masking.ts`); pitches lie on the ear's own scale.
 */

import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  bark,
  CD_BITS,
  EDGES_HZ,
  heardOf,
  quietDb,
  thresholdDb,
  type Judged,
  type Kind,
  type MaskingFigures,
  type Tone,
} from "./simulate/masking";
import { STAGE, VIEW_FRAME } from "./stage";

const CURVE_HUE = 1;
const TONE_HUE = 0;

/** The spectrum's frame in its own units, and what it spans: Bark across, decibels up. */
const PLOT = { width: 440, height: 316, left: 38, right: 428, top: 18, base: 244 };
const BARKS = { from: -0.6, to: 24.8 } as const;
const LEVELS = { from: -10, to: 95 } as const;
/** The curves run over what a young ear hears, in so many steps. */
const CURVE_HZ = { from: 45, to: 15_500, steps: 260 } as const;
const TICKS_HZ = [100, 300, 1000, 3000, 10_000] as const;
const TICKS_DB = [0, 20, 40, 60, 80] as const;

/** A rim in the ground's colour, so that a letter stays readable where the curve runs behind it. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const hzX = (hz: number) => PLOT.left + ((bark(hz) - BARKS.from) / (BARKS.to - BARKS.from)) * (PLOT.right - PLOT.left);
const dbY = (db: number, base: number = PLOT.base) =>
  base - ((clamp(db, LEVELS.from, LEVELS.to) - LEVELS.from) / (LEVELS.to - LEVELS.from)) * (base - PLOT.top);

/** A curve over the pitches, its peaks hit exactly: `peaks` are the pitches it has a corner at. */
function curve(levelAt: (hz: number) => number, peaks: readonly number[], base: number = PLOT.base): string {
  const { from, to, steps } = CURVE_HZ;
  const pitches = Array.from({ length: steps + 1 }, (_, i) => from * (to / from) ** (i / steps));
  return [...pitches, ...peaks]
    .sort((a, b) => a - b)
    .map((hz) => `${hzX(hz).toFixed(1)},${dbY(levelAt(hz), base).toFixed(1)}`)
    .join(" ");
}

/** The pitches and levels along the spectrum's two edges. */
function Axes({ base = PLOT.base }: { base?: number }) {
  const locale = useLocale();
  return (
    <g fontSize={12}>
      {TICKS_DB.map((db) => (
        <Fragment key={db}>
          <line
            x1={PLOT.left}
            y1={dbY(db, base)}
            x2={PLOT.right}
            y2={dbY(db, base)}
            stroke="currentColor"
            strokeOpacity={0.16}
          />
          <text x={PLOT.left - 6} y={dbY(db, base) + 4} textAnchor="end" className="fill-current">
            {formatNumber(db, 0, locale)}
          </text>
        </Fragment>
      ))}
      <text x={PLOT.left - 6} y={PLOT.top} textAnchor="end" className="fill-current">
        dB
      </text>
      {TICKS_HZ.map((hz) => (
        <Fragment key={hz}>
          <line x1={hzX(hz)} y1={base} x2={hzX(hz)} y2={base + 4} stroke="currentColor" />
          <text x={hzX(hz)} y={base + 17} textAnchor="middle" className="fill-current">
            {hz === 10_000 ? `${formatNumber(hz, 0, locale)} Hz` : formatNumber(hz, 0, locale)}
          </text>
        </Fragment>
      ))}
      <line x1={PLOT.left} y1={base} x2={PLOT.right} y2={base} stroke="currentColor" />
    </g>
  );
}

/** One tone as a line with a dot on top: full where it is heard, hollow and broken where not. */
function Stem({ tone, name, left, radius }: { tone: Judged; name?: string; left?: boolean; radius: number }) {
  const hue = useChartHue();
  const heard = tone.state === "heard";
  const [x, y] = [hzX(tone.hz), dbY(tone.db)];
  return (
    <g>
      <line
        x1={x}
        y1={PLOT.base}
        x2={x}
        y2={y + radius}
        stroke={heard ? hue(TONE_HUE) : "currentColor"}
        strokeWidth={heard ? 2.2 : 1.2}
        strokeDasharray={heard ? undefined : "3 3"}
      />
      <circle
        cx={x}
        cy={y}
        r={radius}
        fill={heard ? hue(TONE_HUE) : "var(--bg-surface-2)"}
        stroke={heard ? hue(TONE_HUE) : "currentColor"}
        strokeWidth={1.6}
      />
      {name && (
        <text
          x={x + (left ? -11 : 11)}
          y={y + 5}
          fontSize={15}
          fontWeight={700}
          textAnchor={left ? "end" : "start"}
          {...HALO}
          className="fill-current"
        >
          {name}
        </text>
      )}
    </g>
  );
}

/** What the lines and dots mean, in two rows under the spectrum. */
function Key() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const v = (key: string) => t(`experiments.masking.view.${key}`);
  const [one, two] = [PLOT.base + 40, PLOT.base + 60];
  const [first, second] = [PLOT.left - 20, 230];
  return (
    <g fontSize={13} className="fill-current">
      <line x1={first} y1={one - 4} x2={first + 22} y2={one - 4} stroke={hue(CURVE_HUE)} strokeWidth={2.6} />
      <text x={first + 29} y={one}>
        {v("curve")}
      </text>
      <line
        x1={first}
        y1={two - 4}
        x2={first + 22}
        y2={two - 4}
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="5 4"
      />
      <text x={first + 29} y={two}>
        {v("quiet")}
      </text>
      <circle cx={second} cy={one - 4} r={5} fill={hue(TONE_HUE)} />
      <text x={second + 12} y={one}>
        {v("heard")}
      </text>
      <circle cx={second} cy={two - 4} r={4.5} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1.6} />
      <text x={second + 12} y={two}>
        {v("left_out")}
      </text>
    </g>
  );
}

/**
 * The sound taken apart into its tones, over the ear's own scale: every tone as high as it is
 * loud, the curve below which nothing is heard as long as it sounds, and dashed the curve in
 * quiet. What stands under the curve is hollow: it can be left out.
 */
export function SpectrumView({ kind, shown }: { kind: Kind; shown: MaskingFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const heard = heardOf(shown.tones);
  const peaks = heard.map(([hz]) => hz);
  const line = curve((hz) => thresholdDb(hz, heard), peaks);
  const [a, b] = shown.tones;
  const names = kind === "two" ? ["A", "B"] : [];
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.masking.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${hzX(CURVE_HZ.from)},${PLOT.base} ${line} ${hzX(CURVE_HZ.to)},${PLOT.base}`}
        fill={hue(CURVE_HUE)}
        fillOpacity={0.14}
      />
      <Axes />
      <polyline points={curve(quietDb, [])} fill="none" stroke="currentColor" strokeWidth={1.4} strokeDasharray="5 4" />
      <polyline points={line} fill="none" stroke={hue(CURVE_HUE)} strokeWidth={2.6} strokeLinejoin="round" />
      {shown.tones.map((tone, i) => (
        <Stem
          key={i}
          tone={tone}
          name={names[i]}
          // The lower of the two has its letter on the left, so the letters never meet; at the very
          // left, on the axis's figures, only while the other is near.
          left={(i === 0 ? a.hz <= b.hz : b.hz < a.hz) && (tone.hz > 90 || Math.max(a.hz, b.hz) < 3 * tone.hz)}
          radius={kind === "two" ? 6 : 3.6}
        />
      ))}
      <Key />
    </svg>
  );
}

/** The bars' frame: a bar for every critical band, as tall as the CD's sixteen bits. */
const BARS = { width: 440, height: 188, left: 38, right: 428, top: 30, base: 144 };

/**
 * The bits a number needs in each of the ear's twenty-four bands, against the sixteen a CD
 * spends everywhere: pale what the CD writes, full what is enough for this sound.
 */
export function BitsChart({ shown }: { shown: MaskingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.masking.chart.${key}`);
  const step = (BARS.right - BARS.left) / shown.bits.length;
  const bitY = (bits: number) => BARS.base - (bits / CD_BITS) * (BARS.base - BARS.top);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.masking.view_bits")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={BARS.left} y={BARS.top - 10} fontSize={12} className="fill-current">
        {c("cd")}
      </text>
      {[0, 8, CD_BITS].map((bits) => (
        <text key={bits} x={BARS.left - 6} y={bitY(bits) + 4} fontSize={12} textAnchor="end" className="fill-current">
          {formatNumber(bits, 0, locale)}
        </text>
      ))}
      {shown.bits.map((bits, band) => {
        const x = BARS.left + band * step;
        return (
          <g key={EDGES_HZ[band]}>
            <rect
              x={x + 1}
              y={BARS.top}
              width={step - 2}
              height={BARS.base - BARS.top}
              className="fill-current"
              fillOpacity={0.1}
            />
            {bits > 0 && (
              <>
                <rect x={x + 1} y={bitY(bits)} width={step - 2} height={BARS.base - bitY(bits)} fill={hue(TONE_HUE)} />
                <text x={x + step / 2} y={bitY(bits) - 4} fontSize={12} textAnchor="middle" className="fill-current">
                  {formatNumber(bits, 0, locale)}
                </text>
              </>
            )}
          </g>
        );
      })}
      <line x1={BARS.left} y1={BARS.base} x2={BARS.right} y2={BARS.base} stroke="currentColor" />
      {/* The edges at 100, 510, 1080, 3150 and 9500 Hz: where a round pitch of the spectrum is near. */}
      {[1, 5, 9, 16, 22].map((edge) => (
        <Fragment key={edge}>
          <line
            x1={BARS.left + edge * step}
            y1={BARS.base}
            x2={BARS.left + edge * step}
            y2={BARS.base + 4}
            stroke="currentColor"
          />
          <text
            x={BARS.left + edge * step}
            y={BARS.base + 17}
            fontSize={12}
            textAnchor="middle"
            className="fill-current"
          >
            {formatNumber(EDGES_HZ[edge], 0, locale)}
          </text>
        </Fragment>
      ))}
      <text x={BARS.right} y={BARS.base + 36} fontSize={12} textAnchor="end" className="fill-current">
        {c("axis")}
      </text>
    </svg>
  );
}

/** The trick's chart: the same scales, a lower foot, and the three levels of one tone. */
const TRICK = { height: 264, base: 238 };
const TRICK_HZ = 1000;
const TRICK_DB = [40, 60, 80] as const;

/**
 * Why the hidden tones lie above the loud one: what 1000 Hz hides at 40, 60 and 80 decibels.
 * The curve falls steeply to the left and gently to the right, and the louder the gentler.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const tr = (key: string) => t(`experiments.masking.trick.${key}`);
  const x = hzX(TRICK_HZ);
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.masking.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes base={TRICK.base} />
      <line x1={x} y1={dbY(80, TRICK.base)} x2={x} y2={TRICK.base} stroke="currentColor" strokeOpacity={0.4} />
      {TRICK_DB.map((db, i) => {
        const tone: Tone = [TRICK_HZ, db];
        return (
          <g key={db}>
            <polyline
              points={curve((hz) => thresholdDb(hz, [tone]), [TRICK_HZ], TRICK.base)}
              fill="none"
              stroke={hue(i)}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />
            <circle cx={x} cy={dbY(db, TRICK.base)} r={5} fill={hue(i)} />
            <text
              x={x - 20}
              y={dbY(db, TRICK.base) + 4}
              fontSize={13}
              fontWeight={600}
              textAnchor="end"
              className="fill-current"
            >
              {`${formatNumber(db, 0, locale)} dB`}
            </text>
          </g>
        );
      })}
      <text x={(PLOT.left + x) / 2} y={PLOT.top + 8} fontSize={13} textAnchor="middle" className="fill-current">
        {tr("below")}
      </text>
      <text x={(x + PLOT.right) / 2} y={PLOT.top + 8} fontSize={13} textAnchor="middle" className="fill-current">
        {tr("above")}
      </text>
    </svg>
  );
}
