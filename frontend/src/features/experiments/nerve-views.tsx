/**
 * The drawings of the spark in the nerve: `FibreView` (the stretch of fibre
 * from the side, the depolarization along it now, the stimulated end and the
 * electrode), `TraceView` (the depolarization at the electrode over the run)
 * and `TrickView` (the speed over the diameter, with and without myelin, on
 * logarithmic axes).
 *
 * Apart from `nerve-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `nerve-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/nerve.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOYD_KALU_M_S_PER_UM,
  COMPARTMENTS,
  ELECTRODE,
  MOST_MYELIN_UM,
  STEP_MS,
  STIMULATED,
  STIMULATED_NODES,
  SQUID_MEASURED_M_S,
  SQUID_UM,
  pacePerMs,
  spacingMm,
  type Fibre,
  type NerveFigures,
  type NerveRun,
} from "./simulate/nerve";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: the pulse, the myelin, the fibre without it. */
export const PULSE_HUE = 4;
export const MYELIN_HUE = 0;
const BARE_HUE = 2;

/** The depolarization's axis, mV, in both views. */
const LOW_MV = -15;
const HIGH_MV = 110;
const MV_TICKS = [0, 50, 100];

/** The fibre view's frame: the curve above, the fibre below it. */
const FIBRE = { width: 400, height: 214, left: 40, right: 388, top: 16, base: 122, axis: 160, half: 6 };

const xOfCompartment = (k: number) => FIBRE.left + (k / (COMPARTMENTS - 1)) * (FIBRE.right - FIBRE.left);
const yOfFibre = (u: number) => FIBRE.base - ((u - LOW_MV) / (HIGH_MV - LOW_MV)) * (FIBRE.base - FIBRE.top);

/** The sheath in pieces, a node's gap between two (with myelin). */
function Sheath({ hue }: { hue: string }) {
  const step = (FIBRE.right - FIBRE.left) / (COMPARTMENTS - 1);
  return (
    <g fill={hue} fillOpacity={0.35}>
      {Array.from({ length: COMPARTMENTS - 1 }, (_, k) => (
        <rect
          key={k}
          x={xOfCompartment(k) + 0.6}
          y={FIBRE.axis - 2.2 * FIBRE.half}
          width={step - 1.2}
          height={4.4 * FIBRE.half}
          rx={2}
        />
      ))}
    </g>
  );
}

/**
 * The stretch of fibre from the side: the depolarization along it now as a
 * curve, the axon under it coloured by it, the sheath in pieces where it has
 * myelin, the stimulated end and the electrode marked, the stretch's length.
 */
export function FibreView({ profile, myelin, shown }: { profile: number[]; myelin: boolean; shown: NerveFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const step = (FIBRE.right - FIBRE.left) / (COMPARTMENTS - 1);
  const curve = profile.map((u, k) => `${xOfCompartment(k).toFixed(1)},${yOfFibre(u).toFixed(1)}`).join(" ");
  const lifted = xOfCompartment((myelin ? STIMULATED_NODES : STIMULATED) - 1);
  const electrode = xOfCompartment(ELECTRODE);
  const digits = shown.length_mm < 10 ? 2 : 1;
  return (
    <svg
      viewBox={`0 0 ${FIBRE.width} ${FIBRE.height}`}
      role="img"
      aria-label={t("experiments.nerve.view_fibre")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={FIBRE.left}
        y1={yOfFibre(0)}
        x2={FIBRE.right}
        y2={yOfFibre(0)}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      {MV_TICKS.map((mv) => (
        <text key={mv} x={FIBRE.left - 4} y={yOfFibre(mv) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(mv, 0, locale)}
        </text>
      ))}
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.nerve.fibre.axis_mv")}
      </text>
      <polyline points={curve} fill="none" stroke={hue(PULSE_HUE)} strokeWidth={2} />
      {profile.map((u, k) => (
        <rect
          key={k}
          x={xOfCompartment(k) - step / 2}
          y={FIBRE.axis - FIBRE.half}
          width={step + 0.3}
          height={2 * FIBRE.half}
          fill={hue(PULSE_HUE)}
          fillOpacity={Math.min(1, Math.max(0, u / 100))}
        />
      ))}
      <rect
        x={FIBRE.left - step / 2}
        y={FIBRE.axis - FIBRE.half}
        width={FIBRE.right - FIBRE.left + step}
        height={2 * FIBRE.half}
        fill="none"
        stroke={myelin ? "currentColor" : hue(BARE_HUE)}
        strokeWidth={1}
      />
      {myelin && <Sheath hue={hue(MYELIN_HUE)} />}
      <path
        d={`M ${FIBRE.left - step / 2} ${FIBRE.axis + 18} v 4 H ${lifted + step / 2} v -4`}
        fill="none"
        stroke="currentColor"
      />
      <text x={FIBRE.left} y={FIBRE.axis + 33} fontSize={9} className="fill-current">
        {t("experiments.nerve.fibre.stimulus")}
      </text>
      <line x1={electrode} y1={FIBRE.axis + FIBRE.half + 2} x2={electrode} y2={FIBRE.axis + 22} stroke="currentColor" />
      <circle cx={electrode} cy={FIBRE.axis + FIBRE.half + 2} r={2.5} className="fill-current" />
      <text x={electrode} y={FIBRE.axis + 33} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.nerve.fibre.electrode")}
      </text>
      <text x={FIBRE.right} y={FIBRE.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.nerve.fibre.length", { mm: formatNumber(shown.length_mm, digits, locale) })}
      </text>
    </svg>
  );
}

/** The trace's frame in its own units. */
const TRACE = { width: 400, height: 190, left: 40, right: 388, top: 14, foot: 158 };

/** About five round ticks up to `end` ms. */
function timeTicks(end: number): number[] {
  const raw = end / 5;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
  return Array.from({ length: Math.floor(end / step + 1e-9) + 1 }, (_, i) => i * step);
}

/**
 * The depolarization at the electrode over the run, drawn up to now; the
 * stimuli as marks on the time axis, the moment as a dashed line.
 */
export function TraceView({ r, now }: { r: NerveRun; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xOf = (ms: number) => TRACE.left + (Math.min(ms, r.end_ms) / r.end_ms) * (TRACE.right - TRACE.left);
  const yOf = (u: number) => TRACE.foot - ((u - LOW_MV) / (HIGH_MV - LOW_MV)) * (TRACE.foot - TRACE.top);
  const upto = Math.min(r.trace.length - 1, Math.floor(now / STEP_MS + 1e-9));
  const every = Math.max(1, Math.ceil(r.trace.length / 600));
  const points: string[] = [];
  for (let k = 0; k <= upto; k += every) points.push(`${xOf(k * STEP_MS).toFixed(1)},${yOf(r.trace[k]).toFixed(1)}`);
  points.push(`${xOf(upto * STEP_MS).toFixed(1)},${yOf(r.trace[upto]).toFixed(1)}`);
  const stimuli = r.stimulus.second_ms === null ? [0] : [0, r.stimulus.second_ms];
  return (
    <svg
      viewBox={`0 0 ${TRACE.width} ${TRACE.height}`}
      role="img"
      aria-label={t("experiments.nerve.view_trace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRACE.left} y1={TRACE.foot} x2={TRACE.right} y2={TRACE.foot} stroke="currentColor" />
      <line x1={TRACE.left} y1={TRACE.top} x2={TRACE.left} y2={TRACE.foot} stroke="currentColor" />
      <line x1={TRACE.left} y1={yOf(0)} x2={TRACE.right} y2={yOf(0)} stroke="currentColor" strokeOpacity={0.3} />
      {MV_TICKS.map((mv) => (
        <text key={mv} x={TRACE.left - 4} y={yOf(mv) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(mv, 0, locale)}
        </text>
      ))}
      {timeTicks(r.end_ms).map((ms) => (
        <text key={ms} x={xOf(ms)} y={TRACE.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(ms, ms % 1 === 0 ? 0 : 1, locale)}
        </text>
      ))}
      <text x={TRACE.right} y={TRACE.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.nerve.trace.axis_ms")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.nerve.fibre.axis_mv")}
      </text>
      {stimuli.map((ms) => (
        <path key={ms} d={`M ${xOf(ms)} ${TRACE.foot} l -4 7 h 8 z`} className="fill-current" />
      ))}
      <polyline points={points.join(" ")} fill="none" stroke={hue(PULSE_HUE)} strokeWidth={2} />
      <line x1={xOf(now)} y1={TRACE.top} x2={xOf(now)} y2={TRACE.foot} stroke="currentColor" strokeDasharray="2 3" />
    </svg>
  );
}

/** The trick's frame, its axes from 0.1 µm to 1 mm and from 0.1 to 300 m/s, both logarithmic. */
const TRICK = {
  width: 320,
  height: 230,
  left: 44,
  right: 308,
  top: 14,
  foot: 192,
  dLow: -1,
  dHigh: 3,
  vLow: -1,
  vHigh: 2.5,
};

/** A fibre's speed as the page computes it: the chain's pace times its spacing. */
const speedOf = (f: Fibre) => pacePerMs(f.myelin) * spacingMm(f);

/**
 * The trick: the speed over the whole fibre's diameter, without myelin (the
 * root of it) and with (proportional), Boyd and Kalu's 5.6 m/s per µm dashed,
 * the C fibres' range as a box, the squid's measured 21.2 m/s as a ring, the
 * reader's fibre as a dot.
 */
export function TrickView({ fibre }: { fibre: Fibre }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xOf = (d: number) =>
    TRICK.left + ((Math.log10(d) - TRICK.dLow) / (TRICK.dHigh - TRICK.dLow)) * (TRICK.right - TRICK.left);
  const yOf = (v: number) =>
    TRICK.foot - ((Math.log10(v) - TRICK.vLow) / (TRICK.vHigh - TRICK.vLow)) * (TRICK.foot - TRICK.top);
  const line = (from: number, to: number, speed: (d: number) => number) =>
    [from, to].map((d) => `${xOf(d).toFixed(1)},${yOf(speed(d)).toFixed(1)}`).join(" ");
  const bare = line(0.1, 1000, (d) => speedOf({ diameter_um: d, myelin: false }));
  const sheathed = line(1, MOST_MYELIN_UM, (d) => speedOf({ diameter_um: d, myelin: true }));
  const measured = line(1, 20, (d) => BOYD_KALU_M_S_PER_UM * d);
  const label = (v: number) => formatNumber(v, v < 1 ? 1 : 0, locale);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.nerve.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.foot} x2={TRICK.right} y2={TRICK.foot} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.foot} stroke="currentColor" />
      {[0.1, 1, 10, 100, 1000].map((d) => (
        <text key={d} x={xOf(d)} y={TRICK.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {label(d)}
        </text>
      ))}
      {[0.1, 1, 10, 100].map((v) => (
        <text key={v} x={TRICK.left - 4} y={yOf(v) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {label(v)}
        </text>
      ))}
      <text x={TRICK.right} y={TRICK.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.nerve.trick.axis_um")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.nerve.trick.axis_speed")}
      </text>
      <rect
        x={xOf(0.2)}
        y={yOf(2)}
        width={xOf(1.5) - xOf(0.2)}
        height={yOf(0.5) - yOf(2)}
        fill={hue(BARE_HUE)}
        fillOpacity={0.15}
        stroke={hue(BARE_HUE)}
        strokeDasharray="3 2"
      />
      <text x={xOf(0.2) + 3} y={yOf(2) + 11} fontSize={9} fill={hue(BARE_HUE)}>
        {t("experiments.nerve.trick.c_fibres")}
      </text>
      <polyline points={measured} fill="none" stroke={hue(MYELIN_HUE)} strokeWidth={1.5} strokeDasharray="5 4" />
      <polyline points={bare} fill="none" stroke={hue(BARE_HUE)} strokeWidth={2.2} />
      <polyline points={sheathed} fill="none" stroke={hue(MYELIN_HUE)} strokeWidth={2.2} />
      <text x={xOf(30)} y={yOf(14)} fontSize={9} fill={hue(BARE_HUE)}>
        {t("experiments.nerve.trick.bare")}
      </text>
      <text x={xOf(0.45)} y={yOf(40)} fontSize={9} fill={hue(MYELIN_HUE)}>
        {t("experiments.nerve.trick.sheathed")}
      </text>
      <circle
        cx={xOf(SQUID_UM)}
        cy={yOf(SQUID_MEASURED_M_S)}
        r={4}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text
        x={xOf(SQUID_UM) - 6}
        y={yOf(SQUID_MEASURED_M_S) - 7}
        fontSize={9}
        textAnchor="end"
        className="fill-current"
      >
        {t("experiments.nerve.trick.squid")}
      </text>
      <circle cx={xOf(fibre.diameter_um)} cy={yOf(speedOf(fibre))} r={4.5} fill={hue(PULSE_HUE)} />
    </svg>
  );
}
