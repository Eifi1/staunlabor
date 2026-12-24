/**
 * The drawings of how thin is thin: `WaterView` (the water from above, the oil's
 * patch and the ruler across it), `StandingView` (the oil's molecules on the
 * water from the side, as high as the reader's ruler makes them) and
 * `EveryPatchView` (seven patches from a dish to a pond, oil against area).
 *
 * Apart from `oilfilm-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `oilfilm-sections.tsx` the
 * text below it. How wide the patch is and how high the film comes out is the
 * port's (`simulate/oilfilm.ts`); how the edge frays, where the powder lies and a
 * molecule's look are this file's.
 */

import { useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FIRST_COLOUR_NM,
  MEASURED,
  PLACES,
  heightNm,
  type OilFigures,
  type PlaceName,
  type Reading,
} from "./simulate/oilfilm";
import { STAGE, VIEW_FRAME } from "./stage";

const FILM_HUE = 0;
const RULER_HUE = 2;
const OIL = "#f2b134";
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;

/** What a place's lengths are read in: how many of it to the metre, its digits, a tick of the ruler, m. */
export const LENGTH: Record<PlaceName, { unit: string; per_m: number; digits: number; tick_m: number }> = {
  dish: { unit: "cm", per_m: 100, digits: 1, tick_m: 0.01 },
  tub: { unit: "cm", per_m: 100, digits: 1, tick_m: 0.05 },
  pond: { unit: "m", per_m: 1, digits: 0, tick_m: 5 },
};

/** The water from above, in the drawing's own units. */
const WATER = { width: 640, height: 400, x: 320, y: 200, r: 188 };

/** How far the edge strays at an angle, −1 to 1: nothing where the ruler lies. */
const fray = (a: number) => (Math.sin(3 * a) + 0.6 * Math.sin(7 * a) + 0.5 * Math.sin(11 * a)) / 2.1;

/** The powder: evenly strewn over the water (the sunflower's angle), from the middle outwards. */
const GRAINS = Array.from({ length: 620 }, (_, i) => ({
  far: Math.sqrt((i + 0.5) / 620) * 0.985,
  turn: i * 2.399963229728653,
}));

/** The patch's edge at an angle, in the drawing's units: frayed, and never past the water's. */
const edgeAt = (radius: number, error: number, angle: number) => Math.min(WATER.r, radius * (1 + error * fray(angle)));

function patchPath(radius: number, error: number): string {
  const points = Array.from({ length: 180 }, (_, i) => {
    const a = (i / 180) * 2 * Math.PI;
    const r = edgeAt(radius, error, a);
    return `${(WATER.x + r * Math.cos(a)).toFixed(1)},${(WATER.y + r * Math.sin(a)).toFixed(1)}`;
  });
  return `M${points.join(" L")} Z`;
}

/** Every grain as a dot, or a wave on the pond: pushed to the edge where the oil has come. */
function grainPath(radius: number, error: number, waves: boolean): string {
  return GRAINS.map(({ far, turn }, i) => {
    const angle = turn % (2 * Math.PI);
    const edge = edgeAt(radius, error, angle);
    const lain = far * WATER.r;
    if (waves && (lain < edge + 8 || lain > WATER.r - 9 || i % 3)) return "";
    // The rim's width is the drawing's: the grains swept up lie in a narrow ring.
    const r = lain < edge ? Math.min(WATER.r - 2, edge + 2 + (5 * lain) / Math.max(edge, 1)) : lain;
    const x = (WATER.x + r * Math.cos(angle) - (waves ? 7 : 0)).toFixed(1);
    const y = (WATER.y + r * Math.sin(angle)).toFixed(1);
    return waves ? `M${x},${y} q3.5,-5 7,0 t7,0` : `M${x},${y} h0.01`;
  }).join("");
}

/** The ruler from one jaw to the other, its ticks, and what it reads. */
function Ruler({ place, reach, words }: { place: PlaceName; reach: number; words: string }) {
  const { water_m } = PLACES[place];
  const tick = (LENGTH[place].tick_m / water_m) * 2 * WATER.r;
  const ticks = Math.floor((2 * reach) / tick + 1e-9);
  const left = WATER.x - reach;
  return (
    <g className="text-primary">
      <rect
        x={left}
        y={WATER.y}
        width={2 * reach}
        height={24}
        fill="var(--bg-surface-2)"
        fillOpacity={0.85}
        stroke="currentColor"
      />
      {Array.from({ length: ticks + 1 }, (_, i) => (
        <line
          key={i}
          x1={left + i * tick}
          y1={WATER.y}
          x2={left + i * tick}
          y2={WATER.y + (i % 5 ? 8 : 14)}
          stroke="currentColor"
        />
      ))}
      {[-1, 1].map((side) => (
        <line
          key={side}
          x1={WATER.x + side * reach}
          y1={WATER.y - 44}
          x2={WATER.x + side * reach}
          y2={WATER.y + 44}
          stroke="currentColor"
          strokeWidth={3}
        />
      ))}
      <text
        x={WATER.x}
        y={WATER.y - 58}
        fontSize={22}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
        {...HALO}
      >
        {words}
      </text>
    </g>
  );
}

/**
 * The water from above: the oil's patch, its edge frayed by the reader's error, the
 * powder it has pushed aside (on the pond the waves it has stilled) and the ruler,
 * whose right jaw a hand can take. `spread` is the patch as it grows, 0 to 1.
 */
export function WaterView({
  reading,
  shown,
  spread = 1,
  onRead,
}: {
  reading: Reading;
  shown: OilFigures;
  spread?: number;
  onRead?: (width: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const held = useRef(false);
  const { place, error } = reading;
  const scale = (2 * WATER.r) / PLACES[place].water_m;
  const radius = (shown.patch_m * scale * spread) / 2;
  const reach = (reading.read_m * scale) / 2;
  const { unit, per_m, digits } = LENGTH[place];

  const readAt = (event: PointerEvent<SVGSVGElement>) => {
    const p = held.current ? svgPoint(event.currentTarget, event.clientX, event.clientY) : null;
    if (p) onRead?.((2 * Math.max(0, p[0] - WATER.x)) / scale);
  };
  const grab = (event: PointerEvent<SVGGElement>) => {
    event.currentTarget.ownerSVGElement?.setPointerCapture?.(event.pointerId);
    held.current = true;
  };
  const release = () => {
    held.current = false;
  };
  return (
    <svg
      viewBox={`0 0 ${WATER.width} ${WATER.height}`}
      role="img"
      aria-label={t(`experiments.oilfilm.view_water.${place}`)}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      onPointerMove={onRead ? readAt : undefined}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <circle cx={WATER.x} cy={WATER.y} r={WATER.r} fill="#3b82f6" fillOpacity={0.16} stroke="currentColor" />
      <path d={patchPath(radius, error)} fill={OIL} fillOpacity={0.3} stroke={hue(FILM_HUE)} strokeWidth={2} />
      <path
        d={grainPath(radius, error, place === "pond")}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeWidth={place === "pond" ? 1.4 : 2.6}
        strokeLinecap="round"
      />
      <Ruler place={place} reach={reach} words={`${formatNumber(reading.read_m * per_m, digits, locale)} ${unit}`} />
      {onRead && (
        <g ref={holdTouch} className="cursor-ew-resize text-primary" onPointerDown={grab}>
          <circle cx={WATER.x + reach} cy={WATER.y - 44} r={26} fill="transparent" />
          <circle
            cx={WATER.x + reach}
            cy={WATER.y - 44}
            r={9}
            fill={hue(RULER_HUE)}
            stroke="currentColor"
            strokeWidth={2}
          />
        </g>
      )}
    </svg>
  );
}

/** The water from the side: so many units to the nanometre, the water's level, the highest film that fits. */
const SIDE_ON = { width: 640, height: 236, left: 62, right: 600, level: 186, px: 48, most_nm: 3.4 };
/** Fewer units than this to a molecule, and the row is drawn as one band. */
const NARROW = 4;

/** One molecule: its head in the water, its tail folded into the block it takes up. */
function Standing({ x, width, high }: { x: number; width: number; high: number }) {
  const head = Math.min(6, width * 0.22);
  const bends = 9;
  const wide = Math.min(7, width * 0.2);
  const tail = Array.from({ length: bends + 1 }, (_, i) => {
    const up = head + ((high - head - 5) * i) / bends;
    return `${(x + width / 2 + (i % 2 ? wide : -wide)).toFixed(1)},${(SIDE_ON.level - Math.max(head, up)).toFixed(1)}`;
  });
  return (
    <g data-testid="molecule">
      <rect
        x={x + 0.75}
        y={SIDE_ON.level - high}
        width={width - 1.5}
        height={high}
        rx={Math.min(6, width / 5)}
        fill={OIL}
        fillOpacity={0.3}
        stroke={OIL}
      />
      <path d={`M${tail.join(" L")}`} fill="none" stroke="currentColor" strokeWidth={1.6} />
      <circle cx={x + width / 2} cy={SIDE_ON.level} r={head} fill="#d6453d" />
    </g>
  );
}

/**
 * The film from the side as the reader's figures make it: one block to a molecule,
 * as high as the film came out and as many times narrower as the reader says; the
 * bar at the right runs over what the ruler's error leaves open, and the dashed
 * line is what Langmuir measured.
 */
export function StandingView({ reading, shown }: { reading: Reading; shown: OilFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, level, px, most_nm } = SIDE_ON;
  const yOf = (nm: number) => level - Math.min(nm, most_nm) * px;
  const high = Math.min(shown.film_nm, most_nm) * px;
  const wide = (shown.film_nm * px) / reading.slender;
  const known = PLACES[reading.place].film_nm;
  const blocks = wide < NARROW ? 0 : Math.max(1, Math.floor((right - left) / wide));
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.oilfilm.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={level} width={width} height={height - level} fill="#3b82f6" fillOpacity={0.22} />
      <line x1={left} y1={level} x2={right} y2={level} stroke="#3b82f6" strokeWidth={2} />
      {[0, 1, 2, 3].map((nm) => (
        <g key={nm} className="fill-current">
          <line x1={left - 8} y1={yOf(nm)} x2={left - 2} y2={yOf(nm)} stroke="currentColor" />
          <text x={left - 12} y={yOf(nm) + 6} fontSize={17} textAnchor="end">
            {nm ? n(nm, 0) : "0 nm"}
          </text>
        </g>
      ))}
      {blocks === 0 ? (
        <rect x={left} y={level - Math.max(high, 1.5)} width={right - left} height={Math.max(high, 1.5)} fill={OIL} />
      ) : (
        Array.from({ length: blocks }, (_, i) => (
          <Standing key={i} x={left + i * wide} width={Math.min(wide, right - left)} high={high} />
        ))
      )}
      <line
        x1={left}
        y1={yOf(known)}
        x2={right}
        y2={yOf(known)}
        stroke={hue(FILM_HUE)}
        strokeWidth={2}
        strokeDasharray="8 5"
      />
      {shown.low_nm < most_nm && (
        <path
          d={`M${right + 12},${yOf(shown.low_nm)} H${right + 24} M${right + 18},${yOf(shown.low_nm)} V${yOf(shown.high_nm)} M${right + 12},${yOf(shown.high_nm)} H${right + 24}`}
          fill="none"
          stroke={hue(RULER_HUE)}
          strokeWidth={3}
        />
      )}
      {shown.film_nm > most_nm && (
        <text
          x={(left + right) / 2}
          y={44}
          fontSize={22}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
          {...HALO}
        >
          {`↑ ${n(shown.film_nm, shown.film_nm < 10 ? 2 : 0)} nm`}
        </text>
      )}
      <text x={left} y={height - 14} fontSize={17} className="fill-current">
        {t("experiments.oilfilm.side.water")}
      </text>
      <text x={right} y={height - 14} fontSize={17} fontWeight={600} textAnchor="end" fill={hue(FILM_HUE)}>
        {t("experiments.oilfilm.side.langmuir", { film: n(known, 2) })}
      </text>
    </svg>
  );
}

/** The chart's box in its own units; its axes in powers of ten: nL of oil, m² of water. */
const CHART = { width: 360, height: 270, left: 52, right: 348, top: 26, foot: 226 };
const OILS = { low: 0.5, high: 7.3 };
const AREAS = { low: -2.4, high: 4.2 };
const xOf = (nl: number) =>
  CHART.left + ((Math.log10(nl) - OILS.low) / (OILS.high - OILS.low)) * (CHART.right - CHART.left);
const yOfArea = (m2: number) =>
  CHART.foot - ((Math.log10(m2) - AREAS.low) / (AREAS.high - AREAS.low)) * (CHART.foot - CHART.top);
const areaOf = (nl: number, nm: number) => (nl * 1e-12) / (nm * 1e-9);

/** Every patch anyone has told of, from a dish to a pond: the oil to the right, the water it covers upwards. */
export function EveryPatchView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.oilfilm.chart.${key}`, o);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const { left, right, top, foot } = CHART;
  const line = (nm: number) => {
    // From the left edge or the foot, whichever the line meets first, to the right edge.
    const from = Math.max(10 ** OILS.low, 10 ** AREAS.low * nm * 1e3);
    const to = 10 ** OILS.high;
    return { x1: xOf(from), y1: yOfArea(areaOf(from, nm)), x2: xOf(to), y2: yOfArea(areaOf(to, nm)) };
  };
  const oils = [
    { nl: 10, label: `${n(10)} nL` },
    { nl: 1e3, label: `${n(1)} µL` },
    { nl: 1e5, label: `${n(100)} µL` },
    { nl: 1e7, label: `${n(10)} mL` },
  ];
  const areas = [0.01, 1, 100, 1e4].map((m2) => ({ m2, label: m2 < 1 ? `${n(m2 * 1e4)} cm²` : `${n(m2)} m²` }));
  const names = [
    { key: "school", x: left + 7, y: yOfArea(0.0177) - 14, anchor: "start" },
    { key: "rayleigh", x: xOf(900) + 9, y: yOfArea(0.554) + 12, anchor: "start" },
    { key: "franklin", x: xOf(2e6) - 9, y: yOfArea(2023) - 6, anchor: "end" },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.oilfilm.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={9.5}>
        {areas.map(({ m2, label }) => (
          <g key={label}>
            <line x1={left} y1={yOfArea(m2)} x2={right} y2={yOfArea(m2)} stroke="currentColor" strokeOpacity={0.14} />
            <text x={left - 4} y={yOfArea(m2) + 3} textAnchor="end">
              {label}
            </text>
          </g>
        ))}
        <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
        {oils.map(({ nl, label }) => (
          <text key={label} x={xOf(nl)} y={foot + 14} textAnchor="middle">
            {label}
          </text>
        ))}
        <text x={right} y={foot + 31} fontSize={10} textAnchor="end">
          {c("oil")}
        </text>
        <text x={left - 44} y={top - 11} fontSize={10}>
          {c("area")}
        </text>
      </g>
      <line {...line(PLACES.pond.film_nm)} stroke={hue(FILM_HUE)} strokeWidth={2} />
      <line {...line(FIRST_COLOUR_NM)} stroke="currentColor" strokeDasharray="4 4" />
      <text
        x={xOf(3e4)}
        y={yOfArea(areaOf(3e4, FIRST_COLOUR_NM)) + 26}
        fontSize={10}
        className="fill-current"
        {...HALO}
      >
        {c("colour", { film: n(FIRST_COLOUR_NM) })}
      </text>
      <text
        x={xOf(1.5e4)}
        y={yOfArea(areaOf(1.5e4, 1.3)) - 14}
        fontSize={10}
        textAnchor="end"
        fill={hue(FILM_HUE)}
        {...HALO}
      >
        {c("one", { film: n(PLACES.pond.film_nm, 1) })}
      </text>
      <line x1={xOf(2e6)} y1={yOfArea(2023)} x2={xOf(5e6)} y2={yOfArea(2023)} stroke={hue(RULER_HUE)} strokeWidth={3} />
      {MEASURED.map(([, oil, width]) => (
        <circle
          key={oil}
          cx={xOf(oil)}
          cy={yOfArea(areaOf(oil, heightNm(oil, width)))}
          r={4}
          fill={hue(RULER_HUE)}
          stroke="var(--bg-surface-2)"
        />
      ))}
      {names.map(({ key, x, y, anchor }) => (
        <text
          key={key}
          x={x}
          y={y}
          fontSize={10}
          fontWeight={600}
          textAnchor={anchor}
          className="fill-current"
          {...HALO}
        >
          {c(key)}
        </text>
      ))}
    </svg>
  );
}
