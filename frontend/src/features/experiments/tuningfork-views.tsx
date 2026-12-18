/**
 * The drawings of the tuning fork's page: `ForkView`, `FieldView`, `SpectrumView`, `TrickView`.
 *
 * Apart from `tuningfork-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `tuningfork-sections.tsx` the text below it, and this file the drawings.
 * Every number drawn is the port's (`simulate/tuningfork.ts`); each view's own
 * comment says what it shows.
 */

import { useRef, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  MODES,
  decibels,
  heard,
  nodes,
  pattern,
  pureS,
  shape,
  type Ear,
  type Fork,
  type Strike,
} from "./simulate/tuningfork";
import { STAGE, VIEW_FRAME } from "./stage";

/** Each mode's colour, the fundamental first. */
const HUES = [0, 1, 4] as const;
/** The lowest a blow may land on the page, a share of the tine from the yoke. */
export const AT_LOWEST = 0.2;

/** The fork from the side, lying, in its own units: drawn to scale, `scale`
 *  units a metre from the yoke at `yoke`, so the slider's longest tines (80 cm)
 *  reach `yoke + 240`; the stem to the left. */
const SIDEV = { width: 320, height: 170, yoke: 66, cy: 88, scale: 300, stem: 46, swing: 18 };
/** The gap between the tines, in tine thicknesses (not in the model: drawn only). */
const GAP = 2.5;
const POINTS = 32;

function tines(fork: Fork) {
  const w = fork.thickness_m * SIDEV.scale;
  const gap = GAP * w;
  const tip = SIDEV.yoke + fork.length_m * SIDEV.scale;
  return { w, tip, upper: SIDEV.cy - gap / 2 - w / 2, lower: SIDEV.cy + gap / 2 + w / 2 };
}

/** The tine's bend in mode `n` at `share` of the widest drawn, as points, outward positive. */
function bent(fork: Fork, n: number, share: number, y: number, out: number): string {
  const { tip } = tines(fork);
  return Array.from({ length: POINTS + 1 }, (_, i) => {
    const xi = i / POINTS;
    const x = SIDEV.yoke + xi * (tip - SIDEV.yoke);
    return `${x.toFixed(1)},${(y + out * SIDEV.swing * share * (shape(n, xi) / 2)).toFixed(1)}`;
  }).join(" ");
}

/** The fork from the side, lying: the stem, the yoke and the two tines at
 *  rest; along each tine every mode's bend as wide as it swings now (`shares`,
 *  over the widest at the blow), mirrored; the clang's and the third's nodes;
 *  the mallet where it struck. Given `onStrike`, a tap on a tine strikes it there. */
export function ForkView({
  fork,
  at,
  shares,
  onStrike,
}: {
  fork: Fork;
  at: number;
  shares: readonly number[];
  onStrike?: (at: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const { w, tip, upper, lower } = tines(fork);
  const xOf = (xi: number) => SIDEV.yoke + xi * (tip - SIDEV.yoke);
  const tap = (e: MouseEvent<SVGSVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p || !onStrike) return;
    const [x, y] = p;
    if (x < SIDEV.yoke || x > tip + 6 || y < upper - w - 24 || y > lower + w + 24) return;
    onStrike(Math.min(1, Math.max(AT_LOWEST, (x - SIDEV.yoke) / (tip - SIDEV.yoke))));
  };
  const mallet = xOf(at);
  const above = upper - w / 2;
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${SIDEV.width} ${SIDEV.height}`}
      role={onStrike ? "group" : "img"}
      aria-label={t("experiments.tuningfork.view_fork")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onStrike ? "cursor-crosshair select-none" : ""}`}
      onClick={onStrike ? tap : undefined}
    >
      <g className="fill-current" fillOpacity={0.25}>
        <rect x={SIDEV.yoke} y={upper - w / 2} width={tip - SIDEV.yoke} height={w} />
        <rect x={SIDEV.yoke} y={lower - w / 2} width={tip - SIDEV.yoke} height={w} />
        <rect x={SIDEV.yoke - w} y={upper - w / 2} width={w} height={lower - upper + w} rx={w / 2} />
        <rect x={SIDEV.yoke - w - SIDEV.stem} y={SIDEV.cy - w * 0.4} width={SIDEV.stem} height={w * 0.8} rx={2} />
      </g>
      {Array.from({ length: MODES }, (_, i) => (
        <g key={i} fill="none" stroke={hue(HUES[i])} strokeWidth={i === 0 ? 2.4 : 1.6} strokeLinejoin="round">
          <polyline points={bent(fork, i + 1, shares[i] ?? 0, upper - w / 2, -1)} />
          <polyline points={bent(fork, i + 1, shares[i] ?? 0, lower + w / 2, 1)} />
        </g>
      ))}
      {[2, 3].flatMap((n) =>
        nodes(n).flatMap((xi) =>
          [upper, lower].map((y) => (
            <circle
              key={`${n}-${xi}-${y}`}
              cx={xOf(xi)}
              cy={y}
              r={2.6}
              fill="none"
              stroke={hue(HUES[n - 1])}
              strokeWidth={1.4}
            />
          )),
        ),
      )}
      <g stroke="currentColor" strokeWidth={1.8} aria-hidden>
        <line x1={mallet} y1={above - 30} x2={mallet} y2={above - 6} />
        <circle cx={mallet} cy={above - 34} r={5} className="fill-current" />
      </g>
    </svg>
  );
}

/** The view from above, in its own units: the pattern's 0 dB at radius `r`, `floor` at the middle. */
const FIELD = { size: 240, c: 120, r: 96, floor: -40, step: 3 };
const radiusOf = (db: number) => FIELD.r * (1 + Math.max(db, FIELD.floor) / -FIELD.floor);

/** Mode `n`'s pattern round the fork turned by `turnDeg`, as a closed path. */
function lobes(kr: number, turnDeg: number): string {
  const steps = 360 / FIELD.step;
  const points = Array.from({ length: steps }, (_, i) => {
    const a = i * FIELD.step;
    const r = radiusOf(decibels(pattern(kr, a - turnDeg)));
    const rad = (a * Math.PI) / 180;
    return `${(FIELD.c + r * Math.cos(rad)).toFixed(1)},${(FIELD.c - r * Math.sin(rad)).toFixed(1)}`;
  });
  return `M${points.join("L")}Z`;
}

/** The fork seen from above, along its stem: its two tines turned by
 *  `turnDeg` against the ear on the right; round it the fundamental's pattern
 *  (solid) and the clang's (dashed) at the ear's distance, dB rings every
 *  10 dB down to −40; the ray to the ear and the fundamental's level there. */
export function FieldView({
  krs,
  turnDeg,
  distanceLabel,
}: {
  krs: readonly number[];
  turnDeg: number;
  distanceLabel: string;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const atEar = radiusOf(decibels(pattern(krs[0], -turnDeg)));
  return (
    <svg
      viewBox={`0 0 ${FIELD.size} ${FIELD.size}`}
      role="img"
      aria-label={t("experiments.tuningfork.view_field")}
      className={`${VIEW_FRAME} aspect-square ${STAGE.wide}`}
    >
      {[0, -10, -20, -30].map((db) => (
        <circle
          key={db}
          cx={FIELD.c}
          cy={FIELD.c}
          r={radiusOf(db)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.3}
          strokeDasharray={db === 0 ? undefined : "2 3"}
        />
      ))}
      <text x={FIELD.c + 3} y={FIELD.c - FIELD.r - 3} fontSize={9} className="fill-current">
        0 dB
      </text>
      <text x={FIELD.c + 3} y={FIELD.c - radiusOf(-20) - 3} fontSize={9} className="fill-current">
        −20 dB
      </text>
      <path d={lobes(krs[1], turnDeg)} fill="none" stroke={hue(HUES[1])} strokeWidth={1.3} strokeDasharray="5 3" />
      <path d={lobes(krs[0], turnDeg)} fill={hue(HUES[0])} fillOpacity={0.12} stroke={hue(HUES[0])} strokeWidth={2.2} />
      <line x1={FIELD.c} y1={FIELD.c} x2={FIELD.size - 14} y2={FIELD.c} stroke="currentColor" strokeDasharray="3 3" />
      <g transform={`rotate(${-turnDeg} ${FIELD.c} ${FIELD.c})`} className="fill-current">
        <rect x={FIELD.c - 13} y={FIELD.c - 9} width={6} height={18} rx={1} />
        <rect x={FIELD.c + 7} y={FIELD.c - 9} width={6} height={18} rx={1} />
        <path
          d={`M${FIELD.c - 26},${FIELD.c}h8M${FIELD.c + 18},${FIELD.c}h8`}
          stroke="currentColor"
          strokeWidth={1.4}
          markerEnd=""
        />
      </g>
      <circle cx={FIELD.c + atEar} cy={FIELD.c} r={4} fill={hue(HUES[0])} />
      <circle cx={FIELD.size - 10} cy={FIELD.c} r={6} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={FIELD.size - 6} y={FIELD.size - 6} fontSize={9} textAnchor="end" className="fill-current">
        {distanceLabel}
      </text>
    </svg>
  );
}

/** The spectrum's frame, in its own units: 20 Hz to 20 kHz across, +10 to −60 dB up. */
const SPEC = {
  width: 320,
  height: 150,
  left: 34,
  right: 310,
  top: 12,
  base: 116,
  lo: 20,
  hi: 20_000,
  ceil: 10,
  floor: -60,
};
const specX = (f: number) =>
  SPEC.left + (Math.log10(Math.min(SPEC.hi, Math.max(SPEC.lo, f)) / SPEC.lo) / 3) * (SPEC.right - SPEC.left);
const specY = (db: number) =>
  SPEC.top +
  ((SPEC.ceil - Math.max(SPEC.floor, Math.min(SPEC.ceil, db))) / (SPEC.ceil - SPEC.floor)) * (SPEC.base - SPEC.top);

/** The three modes at the ear now: a bar each at its tone, as high as its
 *  level over the fundamental's along the tines at the blow; dashed, 40 dB
 *  under the fundamental now, where an overtone counts as gone. */
export function SpectrumView({ tones, levels }: { tones: readonly number[]; levels: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const pure = levels[0] - 40;
  return (
    <svg
      viewBox={`0 0 ${SPEC.width} ${SPEC.height}`}
      role="img"
      aria-label={t("experiments.tuningfork.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, -20, -40, -60].map((db) => (
        <g key={db}>
          <line
            x1={SPEC.left}
            y1={specY(db)}
            x2={SPEC.right}
            y2={specY(db)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={SPEC.left - 4} y={specY(db) + 3} fontSize={8} textAnchor="end" className="fill-current">
            {db === 0 ? "0" : `−${-db}`}
          </text>
        </g>
      ))}
      {[100, 1000, 10_000].map((f) => (
        <text key={f} x={specX(f)} y={SPEC.height - 4} fontSize={8} textAnchor="middle" className="fill-current">
          {f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`}
        </text>
      ))}
      {pure > SPEC.floor && (
        <line
          x1={specX(tones[0])}
          y1={specY(pure)}
          x2={SPEC.right}
          y2={specY(pure)}
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      )}
      {tones.map((f, i) =>
        f <= SPEC.hi ? (
          <g key={i}>
            <rect
              x={specX(f) - 4}
              y={specY(levels[i])}
              width={8}
              height={Math.max(0, specY(SPEC.floor) - specY(levels[i]))}
              fill={hue(HUES[i])}
            />
            <text x={specX(f)} y={SPEC.base + 12} fontSize={8} textAnchor="middle" className="fill-current">
              {formatNumber(f, 0, locale)}
            </text>
          </g>
        ) : null,
      )}
      <text x={SPEC.left} y={SPEC.top - 3} fontSize={8} className="fill-current">
        {t("experiments.tuningfork.spectrum.axis_db")}
      </text>
    </svg>
  );
}

/** The trick's frame: 0 to 3 s across, 0 to −60 dB down. */
const TRICK = { width: 320, height: 160, left: 34, right: 310, top: 14, base: 126, span: 3, floor: -60 };
const trickX = (s: number) => TRICK.left + (s / TRICK.span) * (TRICK.right - TRICK.left);
const trickY = (db: number) => TRICK.top + (Math.max(TRICK.floor, db) / TRICK.floor) * (TRICK.base - TRICK.top);

/** A level's line in the trick's frame, cut where it reaches the floor (it is straight in decibels). */
function untilFloor(times: readonly number[], levels: readonly number[]): string {
  const points: string[] = [];
  for (let k = 0; k < times.length; k++) {
    if (levels[k] < TRICK.floor) {
      const share = k === 0 ? 0 : (levels[k - 1] - TRICK.floor) / (levels[k - 1] - levels[k]);
      const s = k === 0 ? times[0] : times[k - 1] + share * (times[k] - times[k - 1]);
      points.push(`${trickX(s).toFixed(1)},${trickY(TRICK.floor).toFixed(1)}`);
      break;
    }
    points.push(`${trickX(times[k]).toFixed(1)},${trickY(levels[k]).toFixed(1)}`);
  }
  return points.join(" ");
}

/** The trick: each mode's level after a hard blow at the tip, along the tines
 *  close by, over three seconds; straight lines in decibels, steeper the higher
 *  the mode; a dashed line where the tone is pure. */
export function TrickView({ fork, strike, ear }: { fork: Fork; strike: Strike; ear: Ear }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const times = Array.from({ length: 61 }, (_, i) => (i * TRICK.span) / 60);
  const curves = times.map((s) => heard(fork, strike, ear, s).map(decibels));
  const pure = pureS(fork, strike, ear);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.tuningfork.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, -20, -40, -60].map((db) => (
        <g key={db}>
          <line
            x1={TRICK.left}
            y1={trickY(db)}
            x2={TRICK.right}
            y2={trickY(db)}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={TRICK.left - 4} y={trickY(db) + 3} fontSize={8} textAnchor="end" className="fill-current">
            {db === 0 ? "0" : `−${-db}`}
          </text>
        </g>
      ))}
      {[0, 1, 2, 3].map((s) => (
        <text key={s} x={trickX(s)} y={TRICK.base + 12} fontSize={8} textAnchor="middle" className="fill-current">
          {`${s} s`}
        </text>
      ))}
      {Array.from({ length: MODES }, (_, i) => (
        <polyline
          key={i}
          points={untilFloor(
            times,
            curves.map((levels) => levels[i]),
          )}
          fill="none"
          stroke={hue(HUES[i])}
          strokeWidth={2}
        />
      ))}
      <line
        x1={trickX(pure)}
        y1={TRICK.top}
        x2={trickX(pure)}
        y2={TRICK.base}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={trickX(pure) + 3} y={TRICK.top + 8} fontSize={8} className="fill-current">
        {t("experiments.tuningfork.trick.pure", { s: formatNumber(pure, 2, locale) })}
      </text>
      <text x={TRICK.left} y={TRICK.top - 4} fontSize={8} className="fill-current">
        {t("experiments.tuningfork.trick.axis_db")}
      </text>
    </svg>
  );
}
