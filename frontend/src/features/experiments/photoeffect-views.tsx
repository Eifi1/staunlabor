/**
 * The drawings of light knocking electrons out: `SceneView`, `EnergyView`,
 * `CurrentView`, `MillikanView`.
 *
 * Apart from `photoeffect-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `photoeffect-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/photoeffect.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import {
  currentA,
  edgeNm,
  figures,
  flight,
  frequencyThz,
  leavesWithEv,
  METALS,
  MILLIKAN,
  MILLIKAN_EDGE_THZ,
  millikanV,
  place,
  quantumEv,
  stopV,
  type PhotoeffectFigures,
  type Tube,
} from "./simulate/photoeffect";
import { STAGE, VIEW_FRAME } from "./stage";

/** The electrons keep one colour on the whole page. */
const ELECTRON_HUE = 0;
const ZINC_HUE = 2;

/** From here on the eye sees nothing: the light is drawn in the ink of the page. */
const SEEN_FROM_NM = 390;

/** The light's colour on the screen, at full strength; null where the eye sees nothing. */
function lightColour(nm: number): string | null {
  if (nm < SEEN_FROM_NM) return null;
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}

const PREFIXES = [
  { from: 1e-3, unit: "mA" },
  { from: 1e-6, unit: "µA" },
  { from: 1e-9, unit: "nA" },
  { from: 1e-12, unit: "pA" },
  { from: 1e-15, unit: "fA" },
] as const;

/** A current as one reads it off a meter: about three digits and the unit that suits it. */
export function amperes(a: number): { value: number; digits: number; unit: string } {
  if (a <= 0) return { value: 0, digits: 0, unit: "pA" };
  const { from, unit } = PREFIXES.find((p) => a >= p.from) ?? PREFIXES[PREFIXES.length - 1];
  const value = a / from;
  return { value, digits: value < 10 ? 2 : value < 100 ? 1 : 0, unit };
}

/** The tube in its own units: the plate's and the collector's faces, the lit part, the lamp. */
const SCENE = { width: 560, height: 280, plate: 92, collector: 452, top: 78, foot: 196 };
const LAMP = { x: 270, y: 32 };
/** The picture's quanta: places for so many leave the lamp a second, and one is so long under way, s. */
const PLACES_PER_S = 14;
const LIGHT_S = 0.9;
/** Of the drawn quanta that could, this share frees an electron: far more than in the experiment. */
const DRAWN_YIELD = 0.6;
/** An unbraked electron of 1 eV crosses the picture in this time; none is followed longer than the second, s. */
const CROSS_S = 0.8;
const FOLLOWED_S = 12;

/** A number from 0 to 1 that looks random and is the same for the same `k`: the picture's dice. */
const drawn = (k: number, step: number) => (((k * step) % 1) + 1) % 1;
const heightOf = (k: number) => SCENE.top + 8 + drawn(k, 0.6180339887498949) * (SCENE.foot - SCENE.top - 16);

/** Of the places that leave the lamp this share is filled: more light, more quanta, but by no means to scale. */
const filled = (quantaPerS: number) => Math.min(1, Math.max(0.12, (Math.log10(quantaPerS) - 9) / 9.5));

/** What is under way at `clock`: the quanta on their way to the plate, and the electrons they freed. */
function underWay(tube: Tube, shown: PhotoeffectFigures, clock: number) {
  const quanta: { x: number; y: number; k: number }[] = [];
  const electrons: { x: number; y: number; k: number }[] = [];
  const last = Math.floor(clock * PLACES_PER_S);
  for (let k = last; k > last - (LIGHT_S + FOLLOWED_S) * PLACES_PER_S; k--) {
    if (drawn(k, 0.7548776662466927) >= filled(shown.quanta_per_s)) continue;
    const age = clock - k / PLACES_PER_S;
    const y = heightOf(k);
    if (age < LIGHT_S) {
      const way = age / LIGHT_S;
      quanta.push({ x: LAMP.x + (SCENE.plate - LAMP.x) * way, y: LAMP.y + (y - LAMP.y) * way, k });
      continue;
    }
    if (!shown.frees || drawn(k, 0.5698402909980532) >= DRAWN_YIELD) continue;
    const energy = leavesWithEv(shown.stop_v, drawn(k, 0.3247179572447461));
    const since = (age - LIGHT_S) / CROSS_S;
    if (energy <= 0 || since >= flight(energy, tube.brake_v)) continue;
    const across = place(energy, tube.brake_v, since);
    electrons.push({ x: SCENE.plate + 4 + across * (SCENE.collector - SCENE.plate - 8), y, k });
  }
  return { quanta, electrons };
}

/** The glass tube, its two plates and the wires to the meter under it. */
function Apparatus({ meter }: { meter: ReactNode }) {
  const { plate, collector, top, foot, height } = SCENE;
  const wire = height - 34;
  return (
    <g fill="none" stroke="currentColor">
      <rect x={52} y={top - 18} width={collector - 12} height={foot - top + 36} rx={26} strokeOpacity={0.55} />
      <rect x={plate - 9} y={top} width={9} height={foot - top} fill="currentColor" fillOpacity={0.7} stroke="none" />
      <rect x={collector} y={top} width={5} height={foot - top} fill="currentColor" fillOpacity={0.7} stroke="none" />
      <path d={`M${plate - 5},${foot}V${wire}H${244}M${276},${wire}H${collector + 2}V${foot}`} strokeOpacity={0.55} />
      <circle cx={260} cy={wire} r={16} />
      <text x={260} y={wire + 5} fontSize={15} textAnchor="middle" className="fill-current" stroke="none">
        A
      </text>
      <g stroke="none" fontSize={16} className="fill-current">
        {meter}
      </g>
    </g>
  );
}

/**
 * The tube, slowed down: the lamp's quanta fly to the plate, each drawn in the
 * light's colour (ultraviolet in the page's ink); where one frees an electron it
 * flies towards the collector, and back if the voltage turns it round. Under the
 * tube the meter's current and the braking voltage. The electrons' speeds and ways
 * are the model's, their number is the picture's.
 */
export function SceneView({ tube, clock }: { tube: Tube; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.photoeffect.scene.${key}`, o);
  const shown = figures(tube);
  const { quanta, electrons } = underWay(tube, shown, clock);
  const colour = lightColour(tube.wavelength_nm);
  const now = amperes(shown.current_a);
  const nm = formatNumber(tube.wavelength_nm, 1, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.photoeffect.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Apparatus
        meter={
          <>
            <text x={288} y={SCENE.height - 12}>
              {s("current", { i: `${formatNumber(now.value, now.digits, locale)} ${now.unit}` })}
            </text>
            <text x={232} y={SCENE.height - 12} textAnchor="end">
              {s("brake", { u: formatNumber(tube.brake_v, 2, locale) })}
            </text>
          </>
        }
      />
      <g stroke="currentColor" strokeWidth={1.5}>
        <path
          d={`M${LAMP.x - 6},${LAMP.y - 14}l20,8l-10,24l-20,-8z`}
          fill={colour ?? "var(--bg-surface-2)"}
          strokeLinejoin="round"
        />
      </g>
      <text x={LAMP.x + 26} y={LAMP.y + 5} fontSize={16} className="fill-current">
        {s(colour ? "light" : "unseen", { nm })}
      </text>
      <g fontSize={16} className="fill-current">
        <text x={12} y={53}>
          {s("plate")}
        </text>
        <text x={SCENE.width - 12} y={53} textAnchor="end">
          {s("collector")}
        </text>
      </g>
      <g fill="none" strokeWidth={2.4} strokeLinecap="round" stroke={colour ?? "currentColor"}>
        {quanta.map(({ x, y, k }) => {
          const turn = (Math.atan2(heightOf(k) - LAMP.y, SCENE.plate - LAMP.x) * 180) / Math.PI;
          return (
            <path
              key={k}
              d="M-9,0q2.25,-6 4.5,0t4.5,0t4.5,0t4.5,0"
              transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${turn.toFixed(1)})`}
            />
          );
        })}
      </g>
      <g fill={hue(ELECTRON_HUE)}>
        {electrons.map(({ x, y, k }) => (
          <circle key={k} cx={x} cy={y} r={4.2} />
        ))}
      </g>
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 190, left: 32, right: 308, base: 160, top: 26 };

interface Tick {
  at: number;
  text: string;
}

/** The two axes with their numbers and words: what goes up over the left one, what goes right under its end. */
function Axes({ up, along, across, high }: { up: string; along: string; across: Tick[]; high: Tick[] }) {
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {across.map(({ at, text }) => (
        <text key={text} x={at} y={CHART.base + 11} textAnchor="middle">
          {text}
        </text>
      ))}
      {high.map(({ at, text }) => (
        <text key={text} x={CHART.left - 4} y={at + 3} textAnchor="end">
          {text}
        </text>
      ))}
      <text x={4} y={11}>
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 5} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

const points = (at: readonly (readonly [number, number])[]) =>
  at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/**
 * One quantum's energy against what is asked of an electron: from the metal's
 * floor the arrow of `h·f`; beside it the step `W` out of the plate and the slope
 * the braking voltage adds on the way to the collector. Where the arrow is longer
 * than the step, the fastest electron flies on at its height, to the collector or
 * to where the slope reaches it.
 */
export function EnergyView({ tube, shown }: { tube: Tube; shown: PhotoeffectFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const e = (key: string) => t(`experiments.photoeffect.energy.${key}`);
  const ev = (v: number) => formatNumber(v, 2, locale);
  const wall = { x: 112, end: 284 };
  const crest = tube.work_ev + tube.brake_v;
  const span = Math.max(6.6, crest + 0.4);
  const y = (energy: number) => CHART.base - (energy / span) * (CHART.base - CHART.top - 8);
  const [tip, step] = [y(shown.quantum_ev), y(tube.work_ev)];
  const reaches = tube.brake_v > 0 ? Math.min(1, shown.stop_v / tube.brake_v) : 1;
  const colour = lightColour(tube.wavelength_nm) ?? "currentColor";
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height - 13}`}
      role="img"
      aria-label={t("experiments.photoeffect.view_energy")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={e("axis")}
        along=""
        across={[
          { at: 72, text: e("inside") },
          { at: 198, text: e("between") },
        ]}
        high={[0, 2, 4, 6].map((v) => ({ at: y(v), text: formatNumber(v, 0, locale) }))}
      />
      <path
        d={`M${wall.x},${CHART.base}V${step}L${wall.end},${y(crest)}V${CHART.base}z`}
        fill="currentColor"
        fillOpacity={0.12}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <path
        d={`M72,${CHART.base}V${tip + 6}m-5,2l5,-8l5,8`}
        fill="none"
        stroke={colour}
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <g fontSize={9} className="fill-current">
        <text x={72} y={tip - 5} textAnchor="middle">
          h·f = {ev(shown.quantum_ev)}
        </text>
        <text x={wall.x + 6} y={CHART.base - 8}>
          W = {ev(tube.work_ev)}
        </text>
        {tube.brake_v > 0 && (
          <text x={wall.end - 6} y={CHART.base - 8} textAnchor="end">
            W + e·U = {ev(crest)}
          </text>
        )}
      </g>
      {shown.frees && (
        <g stroke={hue(ELECTRON_HUE)} fill={hue(ELECTRON_HUE)}>
          <line
            x1={wall.x}
            y1={tip}
            x2={wall.x + reaches * (wall.end - wall.x)}
            y2={tip}
            strokeWidth={2}
            strokeDasharray="5 3"
          />
          <circle cx={wall.x + reaches * (wall.end - wall.x)} cy={tip} r={4.2} />
        </g>
      )}
    </svg>
  );
}

/** The current's chart ends at this voltage, the braking slider's end too, V. */
export const MOST_U = 5;

/**
 * The current that still arrives over the braking voltage: the light set (thick)
 * and the same light at half its power (thin). Twice the light is twice as high,
 * yet both end at the same voltage. The dot is the voltage set. Where the light
 * frees nothing, the line lies on the axis and says so.
 */
export function CurrentView({ tube, shown }: { tube: Tube; shown: PhotoeffectFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.photoeffect.chart.${key}`);
  const x = (volts: number) => CHART.left + (volts / MOST_U) * (CHART.right - CHART.left);
  const share = (volts: number) =>
    shown.full_current_a > 0 ? currentA({ ...tube, brake_v: volts }) / shown.full_current_a : 0;
  const y = (part: number) => CHART.base - part * (CHART.base - CHART.top - 6);
  const volts = [...Array.from({ length: 60 }, (_, k) => (shown.stop_v * k) / 59), MOST_U];
  const curve = (part: number) => points(volts.map((v) => [x(v), y(part * share(v))]));
  const full = amperes(shown.full_current_a);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.photoeffect.view_current")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={c("axis_current")}
        along={c("axis_brake")}
        across={[0, 1, 2, 3, 4, 5].map((v) => ({ at: x(v), text: formatNumber(v, 0, locale) }))}
        high={[{ at: y(0), text: "0" }]}
      />
      {shown.frees ? (
        <>
          <polyline points={curve(0.5)} fill="none" stroke={hue(ELECTRON_HUE)} strokeWidth={1.1} />
          <polyline points={curve(1)} fill="none" stroke={hue(ELECTRON_HUE)} strokeWidth={2.4} />
          <text x={CHART.left + 8} y={y(1) - 2} fontSize={9} className="fill-current">
            {`${formatNumber(full.value, full.digits, locale)} ${full.unit}`}
          </text>
          <line
            x1={x(shown.stop_v)}
            y1={CHART.base}
            x2={x(shown.stop_v)}
            y2={CHART.base - 22}
            stroke="currentColor"
            strokeDasharray="2 3"
          />
          <text
            x={x(shown.stop_v)}
            y={CHART.base - 27}
            fontSize={9}
            textAnchor={shown.stop_v > 3.6 ? "end" : "start"}
            className="fill-current"
          >
            U₀ = {formatNumber(shown.stop_v, 2, locale)} V
          </text>
        </>
      ) : (
        <>
          <line x1={x(0)} y1={y(0)} x2={x(MOST_U)} y2={y(0)} stroke={hue(ELECTRON_HUE)} strokeWidth={2.4} />
          <text x={x(MOST_U / 2)} y={96} fontSize={11} textAnchor="middle" className="fill-current">
            {c("nothing")}
          </text>
        </>
      )}
      <circle cx={x(tube.brake_v)} cy={y(share(tube.brake_v))} r={4.5} fill={hue(ELECTRON_HUE)} />
    </svg>
  );
}

/** Millikan's chart: the frequencies, THz, and the voltages, V, it spans. */
const THZ = { from: 400, to: 1300 };
const TOP_V = 3.5;

/**
 * Millikan's line of 1916: the voltage that stops the electrons over the light's
 * frequency, his six readings on sodium with the contact voltage added (dots), the
 * line of slope `h/e` from the edge he found, and the page's zinc: another edge,
 * the same slope.
 */
export function MillikanView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.photoeffect.line.${key}`);
  const x = (thz: number) => CHART.left + ((thz - THZ.from) / (THZ.to - THZ.from)) * (CHART.right - CHART.left);
  const y = (volts: number) => CHART.base - (volts / TOP_V) * (CHART.base - CHART.top);
  const nm = (thz: number) => frequencyThz(thz);
  const line = (workEv: number, to: number) =>
    points([
      [x(frequencyThz(edgeNm(workEv))), y(0)],
      [x(to), y(stopV(workEv, nm(to)))],
    ]);
  const sodium = quantumEv(nm(MILLIKAN_EDGE_THZ));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.photoeffect.view_millikan")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes
        up={c("axis_volts")}
        along={c("axis_frequency")}
        across={[400, 600, 800, 1000, 1200].map((v) => ({ at: x(v), text: formatNumber(v, 0, locale) }))}
        high={[0, 1, 2, 3].map((v) => ({ at: y(v), text: formatNumber(v, 0, locale) }))}
      />
      <polyline points={line(sodium, 1230)} fill="none" stroke={hue(ELECTRON_HUE)} strokeWidth={1.6} />
      <polyline points={line(METALS.zinc, THZ.to)} fill="none" stroke={hue(ZINC_HUE)} strokeWidth={1.6} />
      {MILLIKAN.map(([angstrom, reading]) => (
        <circle
          key={angstrom}
          cx={x(frequencyThz(angstrom / 10))}
          cy={y(millikanV(reading))}
          r={3.4}
          fill={hue(ELECTRON_HUE)}
        />
      ))}
      <g fontSize={9} className="fill-current">
        <text x={x(760)} y={y(2.1)} textAnchor="end">
          {c("sodium")}
        </text>
        <text x={x(1110)} y={y(0.75)} textAnchor="end">
          {c("zinc")}
        </text>
      </g>
    </svg>
  );
}
