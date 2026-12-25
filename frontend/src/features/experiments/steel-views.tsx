/**
 * The drawings of the page of "Hard by quenching": `CutView`, `RaceChart`,
 * `ThicknessChart`.
 *
 * `steel-page.tsx` holds the state and the play, `steel-sections.tsx` the text below
 * it. Every number drawn is the port's (`simulate/steel.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DRAPER_K, screen as glowOf } from "./simulate/glow";
import {
  EUTECTOID_C,
  FIRST,
  heldS,
  LAYERS,
  LEAST_MM,
  MARTENSITE_C,
  martensiteShare,
  MEDIA,
  middleHrc,
  MOST_MM,
  pearliteShare,
  START_C,
  STEPS,
  type Blade,
  type History,
  type Medium,
  type SteelFigures,
} from "./simulate/steel";
import { STAGE, VIEW_FRAME } from "./stage";

/** Each medium's place in the palette, and its line's dashes in the chart of thicknesses. */
const HUE: Record<Medium, number> = { furnace: 5, air: 4, oil: 3, water: 2 };
const DASH: Record<Medium, string | undefined> = { furnace: "2 3", air: "8 3 2 3", oil: "6 4", water: undefined };

/** Steel that no longer glows, and hot steel: the light's own colour, faded in from the first glow to the start. */
const GREY = [148, 152, 158] as const;
function steelColour(at: number): string {
  const kelvin = at + 273.15;
  const from = DRAPER_K;
  const full = START_C + 273.15;
  const part = Math.min(1, Math.max(0, (kelvin - from) / (full - from)));
  const light = part > 0 ? glowOf({ temperature_k: kelvin, law: "planck" }) : [0, 0, 0];
  const [r, g, b] = GREY.map((grey, k) => Math.round(grey + (255 * light[k] - grey) * part));
  return `rgb(${r}, ${g}, ${b})`;
}

/** Seconds, minutes or hours, whichever reads best. */
function clock(seconds: number, locale: string): string {
  if (seconds < 100) return `${formatSig(seconds, locale, 2)} s`;
  if (seconds < 6000) return `${formatNumber(seconds / 60, 0, locale)} min`;
  return `${formatNumber(seconds / 3600, 1, locale)} h`;
}

// ── the cut through the blade ────────────────────────────────────────────────

/** The scene in its own units: the blade from face to face, its top and foot, the medium's bands beside it, and the
 *  hardness under it. */
const CUT = { width: 480, height: 338, left: 74, right: 406, top: 36, foot: 156, band: 58, up: 214, base: 296 };
const MOST_HRC = 70;

/** The hardness from face to face, once the blade is cold. */
function Hardness({ shown, mirrored }: { shown: SteelFigures | null; mirrored: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = (hrc: number) => CUT.base - ((CUT.base - CUT.up) * hrc) / MOST_HRC;
  const x = (k: number) => CUT.left + ((CUT.right - CUT.left) * k) / (2 * LAYERS);
  const text = (hrc: number) => formatNumber(hrc, 0, locale);
  return (
    <g>
      <path d={`M${CUT.left},${CUT.up} V${CUT.base} H${CUT.right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={8} y={CUT.up - 8}>
          {t("experiments.steel.cut.hardness")}
        </text>
        {[20, 40, 60].map((hrc) => (
          <text key={hrc} x={CUT.left - 6} y={y(hrc) + 4} textAnchor="end">
            {hrc}
          </text>
        ))}
      </g>
      {shown && (
        <>
          <polyline
            points={mirrored.map((j, k) => `${x(k).toFixed(1)},${y(shown.hrc[j]).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(1)}
            strokeWidth={3}
          />
          <g fontSize={13} fontWeight={600} className="fill-current">
            <text x={x(LAYERS)} y={y(shown.hrc[0]) + (shown.hrc[0] < 25 ? -8 : 19)} textAnchor="middle">
              {text(shown.hrc[0])}
            </text>
            <text x={CUT.right + 6} y={y(shown.hrc[LAYERS]) + 5}>
              {text(shown.hrc[LAYERS])}
            </text>
          </g>
        </>
      )}
    </g>
  );
}

/** The three structures' names with a patch of each. */
function Structures({ colour }: { colour: string }) {
  const { t } = useTranslation();
  const at = CUT.height - 14;
  return (
    <g fontSize={12} className="fill-current">
      {(["austenite", "pearlite", "martensite"] as const).map((name, k) => (
        <g key={name}>
          <rect x={14 + 156 * k} y={at - 10} width={18} height={12} fill={colour} />
          {name !== "austenite" && (
            <rect x={14 + 156 * k} y={at - 10} width={18} height={12} fill={`url(#steel-${name})`} />
          )}
          <text x={38 + 156 * k} y={at}>
            {t(`experiments.steel.cut.${name}`)}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The blade cut through at moment `step` of its cooling, face to face, drawn equally wide whatever its thickness: each
 * layer in the colour it glows in, from below as much of it as is pearlite, from above as much as is martensite, the
 * austenite between them; under it, once cold, how hard each layer is.
 */
export function CutView({
  blade,
  whole,
  step,
  shown,
}: {
  blade: Blade;
  whole: History;
  step: number;
  shown: SteelFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.steel.cut.${key}`, o);
  const cold = step >= STEPS;
  const middle = (CUT.left + CUT.right) / 2;
  const wide = (CUT.right - CUT.left) / (2 * LAYERS + 1);
  const tall = CUT.foot - CUT.top;
  /** From the left face through the middle to the right one: the layers' numbers. */
  const mirrored = Array.from({ length: 2 * LAYERS + 1 }, (_, k) => Math.abs(k - LAYERS));
  const layers = whole.temps.map((layer, j) => {
    const pearlite = pearliteShare(whole.sums[j][step]);
    return { at: layer[step], pearlite, martensite: martensiteShare(pearlite, layer[step]) };
  });
  const degrees = (at: number) => formatNumber(at, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${CUT.width} ${CUT.height}`}
      role="img"
      aria-label={t("experiments.steel.view_cut")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <pattern id="steel-pearlite" width={6} height={6} patternUnits="userSpaceOnUse">
          <path d="M0,1.5 H6 M0,4.5 H6" stroke="#1f2937" strokeWidth={1.4} />
        </pattern>
        <pattern id="steel-martensite" width={12} height={12} patternUnits="userSpaceOnUse">
          <rect width={12} height={12} fill="#f8fafc" fillOpacity={0.55} />
          <path d="M1,11 L6,1 M5,12 L11,4 M8,3 L12,1 M0,5 L4,2" stroke="#1e3a8a" strokeWidth={1.1} />
        </pattern>
      </defs>
      {[CUT.left - CUT.band, CUT.right].map((x) => (
        <rect
          key={x}
          x={x}
          y={CUT.top}
          width={CUT.band}
          height={tall}
          fill={hue(HUE[blade.medium])}
          fillOpacity={blade.medium === "air" ? 0.08 : 0.3}
        />
      ))}
      {mirrored.map((j, k) => {
        const x = CUT.left + wide * k;
        const { at, pearlite, martensite } = layers[j];
        return (
          <g key={k}>
            <rect x={x} y={CUT.top} width={wide + 0.4} height={tall} fill={steelColour(at)} />
            <rect
              x={x}
              y={CUT.foot - tall * pearlite}
              width={wide}
              height={tall * pearlite}
              fill="url(#steel-pearlite)"
            />
            <rect x={x} y={CUT.top} width={wide} height={tall * martensite} fill="url(#steel-martensite)" />
          </g>
        );
      })}
      <rect
        x={CUT.left}
        y={CUT.top}
        width={CUT.right - CUT.left}
        height={tall}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <g fontSize={13} className="fill-current">
        <text x={CUT.left - CUT.band} y={24} fontWeight={600}>
          {t(`experiments.steel.media.${blade.medium}`)}
        </text>
        <text x={middle} y={24} textAnchor="middle">
          {`${formatNumber(blade.thickness_mm, 1, locale)} mm`}
        </text>
        <text x={CUT.right + CUT.band} y={24} textAnchor="end">
          {clock(whole.times[step], locale)}
        </text>
        <text x={middle} y={CUT.foot + 18} textAnchor="middle">
          {c("middle", { at: degrees(layers[0].at) })}
        </text>
        <text x={CUT.right + CUT.band} y={CUT.foot + 18} textAnchor="end">
          {c("face", { at: degrees(layers[LAYERS].at) })}
        </text>
      </g>
      <Hardness shown={cold ? shown : null} mirrored={mirrored} />
      <Structures colour={steelColour(20)} />
    </svg>
  );
}

// ── the race: cooling against pearlite ───────────────────────────────────────

const RACE = { width: 340, height: 226, left: 34, right: 326, top: 24, base: 190, from: -1, to: 5 };
/** The clock's marks, s. */
const CLOCK = [
  [1, "1 s"],
  [60, "1 min"],
  [3600, "1 h"],
  [36_000, "10 h"],
] as const;

/** Where the chart has a time, s, and a temperature, °C. */
const raceX = (t: number) =>
  RACE.left +
  ((RACE.right - RACE.left) * (Math.min(RACE.to, Math.max(RACE.from, Math.log10(t))) - RACE.from)) /
    (RACE.to - RACE.from);
const raceY = (at: number) => RACE.base - ((RACE.base - RACE.top) * at) / 900;

/** When held steel begins to become pearlite and when it is done, from `EUTECTOID_C` down to the martensite. */
const HELD = Array.from({ length: 100 }, (_, k) => EUTECTOID_C - 6 - ((EUTECTOID_C - 6 - MARTENSITE_C) * k) / 99);
const heldLine = (share: number) => HELD.map((at) => `${raceX(heldS(share, at)).toFixed(1)},${raceY(at).toFixed(1)}`);
const BEGINS = heldLine(FIRST);
const ENDS = heldLine(1 - FIRST);

/** The middle and the face as they cool, on a logarithmic clock, and between two curves the times at which steel held
 *  at one temperature becomes pearlite; the dashed line below, where martensite begins. */
export function RaceChart({ whole, step, medium }: { whole: History; step: number; medium: Medium }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.steel.race.${key}`);
  const line = (layer: readonly number[]) =>
    whole.times
      .slice(0, step + 1)
      .map((time, k) => [time, layer[k]] as const)
      .filter(([time]) => time >= 10 ** RACE.from)
      .map(([time, at]) => `${raceX(time).toFixed(1)},${raceY(at).toFixed(1)}`)
      .join(" ");
  const colour = hue(HUE[medium]);
  return (
    <svg
      viewBox={`0 0 ${RACE.width} ${RACE.height}`}
      role="img"
      aria-label={t("experiments.steel.view_race")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={[...BEGINS, ...[...ENDS].reverse()].join(" ")} fill="currentColor" fillOpacity={0.14} />
      <polyline points={BEGINS.join(" ")} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <polyline points={ENDS.join(" ")} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <line
        x1={RACE.left}
        x2={RACE.right}
        y1={raceY(MARTENSITE_C)}
        y2={raceY(MARTENSITE_C)}
        stroke="currentColor"
        strokeDasharray="5 3"
      />
      <polyline
        points={line(whole.temps[LAYERS])}
        fill="none"
        stroke={colour}
        strokeWidth={1.6}
        strokeDasharray="5 3"
      />
      <polyline points={line(whole.temps[0])} fill="none" stroke={colour} strokeWidth={3} />
      <path d={`M${RACE.left},${RACE.top} V${RACE.base} H${RACE.right}`} fill="none" stroke="currentColor" />
      <g fontSize={10} className="fill-current">
        <text x={4} y={13}>
          {c("up")}
        </text>
        {[200, 400, 600, 800].map((at) => (
          <text key={at} x={RACE.left - 4} y={raceY(at) + 3} textAnchor="end">
            {at}
          </text>
        ))}
        {CLOCK.map(([time, name]) => (
          <text key={name} x={raceX(time)} y={RACE.base + 14} textAnchor="middle">
            {name}
          </text>
        ))}
        <text x={RACE.right} y={RACE.height - 5} textAnchor="end">
          {c("along")}
        </text>
        <g stroke="var(--bg-surface-2)" strokeWidth={3} paintOrder="stroke" fontWeight={600}>
          <text x={raceX(4)} y={raceY(495)} textAnchor="middle">
            {t("experiments.steel.cut.pearlite")}
          </text>
          <text x={RACE.left + 5} y={raceY(MARTENSITE_C) + 14}>
            {t("experiments.steel.cut.martensite")}
          </text>
        </g>
      </g>
    </svg>
  );
}

// ── the trick: how thick the blade may be ────────────────────────────────────

const THICK = { width: 340, height: 214, left: 30, right: 326, top: 24, base: 180 };
const THICKNESSES = Array.from({ length: 40 }, (_, k) => LEAST_MM + ((MOST_MM - LEAST_MM) * k) / 39);
let middles: Record<Medium, number[]> | null = null;
/** The middle's hardness at every thickness, reckoned once, when first drawn. */
function middlesOf(): Record<Medium, number[]> {
  middles ??= {
    furnace: THICKNESSES.map((mm) => middleHrc("furnace", mm)),
    air: THICKNESSES.map((mm) => middleHrc("air", mm)),
    oil: THICKNESSES.map((mm) => middleHrc("oil", mm)),
    water: THICKNESSES.map((mm) => middleHrc("water", mm)),
  };
  return middles;
}
/** Where each line's name stands: mm, HRC, and which end is there. */
const NAMES: Record<Medium, readonly [number, number, "start" | "end"]> = {
  furnace: [40, 18, "end"],
  air: [40, 23, "end"],
  oil: [7.4, 52, "start"],
  water: [19, 56, "start"],
};

/** How hard the middle gets, over the blade's thickness, in each of the four. */
export function ThicknessChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.steel.thick.${key}`);
  const lines = middlesOf();
  const x = (mm: number) => THICK.left + ((THICK.right - THICK.left) * mm) / MOST_MM;
  const y = (hrc: number) => THICK.base - ((THICK.base - THICK.top) * hrc) / MOST_HRC;
  return (
    <svg
      viewBox={`0 0 ${THICK.width} ${THICK.height}`}
      role="img"
      aria-label={t("experiments.steel.view_thick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {MEDIA.map((medium) => (
        <polyline
          key={medium}
          points={lines[medium].map((hrc, k) => `${x(THICKNESSES[k]).toFixed(1)},${y(hrc).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(HUE[medium])}
          strokeWidth={2.5}
          strokeDasharray={DASH[medium]}
        />
      ))}
      <path d={`M${THICK.left},${THICK.top} V${THICK.base} H${THICK.right}`} fill="none" stroke="currentColor" />
      <g fontSize={10} className="fill-current">
        <text x={4} y={13}>
          {c("up")}
        </text>
        <text x={THICK.right} y={THICK.height - 5} textAnchor="end">
          {c("along")}
        </text>
        {[0, 20, 40, 60].map((hrc) => (
          <text key={hrc} x={THICK.left - 4} y={y(hrc) + 3} textAnchor="end">
            {hrc}
          </text>
        ))}
        {[10, 20, 30, 40].map((mm) => (
          <text key={mm} x={x(mm)} y={THICK.base + 14} textAnchor={mm === MOST_MM ? "end" : "middle"}>
            {mm}
          </text>
        ))}
        {MEDIA.map((medium) => (
          <text
            key={medium}
            x={x(NAMES[medium][0])}
            y={y(NAMES[medium][1])}
            textAnchor={NAMES[medium][2]}
            fontWeight={600}
          >
            {t(`experiments.steel.media.${medium}`)}
          </text>
        ))}
      </g>
    </svg>
  );
}
