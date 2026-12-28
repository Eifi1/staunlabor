/**
 * The drawings of the page of elements for the blink of an eye: `SearchView`, `ChainView`, `IslandView`.
 *
 * Apart from `superheavy-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `superheavy-sections.tsx` the text below it. Every number drawn is the port's (`simulate/superheavy.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { timeReading } from "./atomhop-units";
import { ISOTOPES, SHELL, TARGETS, type Decay, type Element } from "./simulate/superheavy";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = { beam: 0, atom: 2 } as const;

const DIGITS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** A nucleus as chemists write it: its mass number raised, then the symbol. */
const nucleus = (mass: number, symbol: string) => [...String(mass)].map((d) => DIGITS[Number(d)]).join("") + symbol;

/** What flies, and what it flies at. */
const PARTNERS: Record<Element, readonly [string, string]> = {
  moscovium: [nucleus(48, "Ca"), nucleus(TARGETS.moscovium[0], "Am")],
  oganesson: [nucleus(48, "Ca"), nucleus(TARGETS.oganesson[0], "Cf")],
  nihonium: [nucleus(70, "Zn"), nucleus(TARGETS.nihonium[0], "Bi")],
  unknown: [nucleus(50, "Ti"), nucleus(TARGETS.unknown[0], "Bk")],
};

const LAB = { width: 340, height: 186, beam: 44, target: 100, stop: 222, detector: 304, gap: 11, speed: 40 };
/** The way of a new nucleus: through the magnets, away from the beam, into the detector. */
const BENT = `M${LAB.target + 6},${LAB.beam} H134 Q176,${LAB.beam} 214,62 L${LAB.detector - 4},86`;
const STRIP = { left: 16, right: 324, top: 126, base: 152 };

interface SearchViewProps {
  element: Element;
  /** The days at which atoms are seen, all of the search's. */
  seen: readonly number[];
  days: number;
  passed: number;
  /** Seconds of the drawing's own clock, which moves the beam. */
  clock: number;
  /** An atom has just arrived. */
  fresh: boolean;
}

/** The beam, the foil, the magnets and the detector, with their words. */
function Apparatus({ element, clock, fresh }: Pick<SearchViewProps, "element" | "clock" | "fresh">) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [ion, foil] = PARTNERS[element];
  const { beam, target, stop, detector, gap } = LAB;
  const shift = (clock * LAB.speed) % gap;
  const ions = Array.from({ length: Math.floor((stop - 8) / gap) }, (_, i) => 6 + i * gap + shift).filter(
    (x) => x < stop - 4,
  );
  const words = [
    { key: "beam", x: 44, y: 70 },
    { key: "target", x: target, y: 82 },
    { key: "magnets", x: 172, y: 15 },
    { key: "detector", x: detector - 4, y: 58 },
  ];
  return (
    <>
      <rect
        x={132}
        y={22}
        width={80}
        height={56}
        rx={4}
        fill="currentColor"
        fillOpacity={0.08}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <path d={BENT} fill="none" stroke={hue(HUE.atom)} strokeWidth={1.4} strokeDasharray="4 3" />
      {ions.map((x, i) => (
        <circle key={i} cx={x} cy={beam} r={1.8} fill={hue(HUE.beam)} />
      ))}
      <rect x={target - 2} y={beam - 18} width={4} height={36} fill="currentColor" />
      <rect x={stop} y={beam - 9} width={6} height={18} fill="currentColor" fillOpacity={0.6} />
      <rect x={detector} y={66} width={5} height={40} fill="currentColor" />
      {fresh && <circle cx={detector - 6} cy={86} r={5.5} fill={hue(HUE.atom)} />}
      <text x={44} y={30} fontSize={12} textAnchor="middle" className="fill-current">
        {ion}
      </text>
      <text x={target} y={19} fontSize={12} textAnchor="middle" className="fill-current">
        {foil}
      </text>
      {words.map(({ key, x, y }) => (
        <text key={key} x={x} y={y} fontSize={10} textAnchor="middle" className="fill-current">
          {t(`experiments.superheavy.lab.${key}`)}
        </text>
      ))}
    </>
  );
}

/** The search: the apparatus above, and below it the days, with a mark for each atom seen so far. */
export function SearchView({ element, seen, days, passed, clock, fresh }: SearchViewProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = STRIP;
  const at = (day: number) => left + (day / days) * (right - left);
  // Thousands of atoms fall on a few hundred places: each place is drawn once.
  const marks = [...new Set(seen.filter((day) => day <= passed).map((day) => Math.round(2 * at(day)) / 2))];
  return (
    <svg
      viewBox={`0 0 ${LAB.width} ${LAB.height}`}
      role="img"
      aria-label={t("experiments.superheavy.view_search")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Apparatus element={element} clock={clock} fresh={fresh} />
      <text x={left} y={top - 8} fontSize={10} className="fill-current">
        {t("experiments.superheavy.lab.seen")}
      </text>
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={left} y1={base} x2={at(passed)} y2={base} stroke="currentColor" strokeWidth={3} />
      <path d={marks.map((x) => `M${x},${top} V${base - 2}`).join(" ")} stroke={hue(HUE.atom)} strokeWidth={1.6} />
      <path d={`M${left},${base} v5 M${right},${base} v5`} stroke="currentColor" strokeOpacity={0.6} />
      <text x={left} y={base + 17} fontSize={10} textAnchor="middle" className="fill-current">
        0
      </text>
      <text x={right} y={base + 17} fontSize={10} textAnchor="middle" className="fill-current">
        {formatNumber(days, 0, locale)}
      </text>
      <text x={(left + right) / 2} y={base + 17} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.superheavy.lab.days")}
      </text>
    </svg>
  );
}

/** The times' axis: from a millionth of a second to eleven days, a power of ten every `decade`. */
const LIFE = {
  width: 340,
  height: 220,
  left: 58,
  decade: 18.4,
  low: -6,
  high: 6,
  top: 40,
  row: 21,
  base: 186,
  value: 332,
};
const MARKS = [
  [1e-6, "1 µs"],
  [1e-3, "1 ms"],
  [1, "1 s"],
  [60, "1 min"],
  [3600, "1 h"],
] as const;

/** Where a time stands; one beyond the axis, at its end. */
const lifeX = (seconds: number) =>
  LIFE.left + (Math.min(LIFE.high, Math.max(LIFE.low, Math.log10(Math.max(seconds, 1e-9)))) - LIFE.low) * LIFE.decade;

/** The last atom's way down: how long each nucleus lived, beside its half-life. */
export function ChainView({ steps, empty }: { steps: readonly Decay[]; empty: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, top, row, base } = LIFE;
  return (
    <svg
      viewBox={`0 0 ${LIFE.width} ${LIFE.height}`}
      role="img"
      aria-label={t("experiments.superheavy.view_chain")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={16} cy={14} r={4} fill={hue(HUE.atom)} />
      <text x={26} y={17.5} fontSize={10} className="fill-current">
        {t("experiments.superheavy.chain.lived")}
      </text>
      <line x1={180} y1={7} x2={180} y2={21} stroke="currentColor" strokeWidth={2} />
      <text x={188} y={17.5} fontSize={10} className="fill-current">
        {t("experiments.superheavy.chain.half_life")}
      </text>
      <line x1={left} y1={base} x2={lifeX(1e6)} y2={base} stroke="currentColor" />
      {MARKS.map(([seconds, label]) => (
        <g key={label}>
          <line
            x1={lifeX(seconds)}
            y1={steps.length > 0 ? 30 : base - 4}
            x2={lifeX(seconds)}
            y2={base + 4}
            stroke="currentColor"
            strokeOpacity={0.2}
          />
          <text x={lifeX(seconds)} y={base + 16} fontSize={10} textAnchor="middle" className="fill-current">
            {label}
          </text>
        </g>
      ))}
      <text x={(left + lifeX(1e6)) / 2} y={base + 30} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.superheavy.chain.axis")}
      </text>
      {steps.length === 0 && (
        <text x={LIFE.width / 2} y={112} fontSize={12} textAnchor="middle" className="fill-current">
          {empty}
        </text>
      )}
      {steps.map(({ symbol, mass, life_s, half_life_s, split }, i) => {
        const y = top + i * row;
        const x = lifeX(life_s);
        const lived = timeReading(life_s);
        return (
          <g key={mass}>
            <text x={left - 6} y={y + 4} fontSize={12} textAnchor="end" className="fill-current">
              {nucleus(mass, symbol)}
            </text>
            <line x1={left} y1={y} x2={x} y2={y} stroke={hue(HUE.atom)} strokeWidth={1.6} strokeOpacity={0.6} />
            <line
              x1={lifeX(half_life_s)}
              y1={y - 7}
              x2={lifeX(half_life_s)}
              y2={y + 7}
              stroke="currentColor"
              strokeWidth={2}
            />
            {(split ? [-4, 4] : [0]).map((off) => (
              <circle key={off} cx={x} cy={y + off} r={split ? 3.4 : 4} fill={hue(HUE.atom)} />
            ))}
            <text x={LIFE.value} y={y + 4} fontSize={11} textAnchor="end" className="fill-current">
              {`${formatNumber(lived.value, lived.digits, locale)}\u00a0${lived.unit}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const MAP = {
  width: 340,
  height: 226,
  left: 48,
  column: 9.2,
  row: 15,
  top: 10,
  fewest: 156,
  lightest: 110,
  heaviest: 118,
};
const ROWS = ["Ds", "Rg", "Cn", "Nh", "Fl", "Mc", "Lv", "Ts", "Og"];
/** The colour's steps by half-life: up to how many seconds, and how strong. */
const STEPS = [
  { below: 1e-3, strength: 0.16, label: "< 1 ms" },
  { below: 0.1, strength: 0.4, label: "< 100 ms" },
  { below: 10, strength: 0.68, label: "< 10 s" },
  { below: Infinity, strength: 1, label: "≥ 10 s" },
] as const;
const strengthOf = (seconds: number) => (STEPS.find(({ below }) => seconds < below) ?? STEPS[3]).strength;

/** The known isotopes from element 110 on by protons and neutrons, coloured by half-life, and where the island is expected. */
export function IslandView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, column, row, top } = MAP;
  const x = (neutrons: number) => left + (neutrons - MAP.fewest) * column;
  const y = (protons: number) => top + (MAP.heaviest - protons) * row;
  const foot = y(MAP.lightest) + row;
  const boxes = useMemo(() => ISOTOPES.map(([z, n, life]) => ({ z, n, strength: strengthOf(life) })), []);
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.superheavy.view_island")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ROWS.map((symbol, i) => (
        <text
          key={symbol}
          x={left - 6}
          y={y(MAP.lightest + i) + 11}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {`${MAP.lightest + i} ${symbol}`}
        </text>
      ))}
      <ellipse
        cx={x(SHELL) + column / 2}
        cy={y(113) + row / 2}
        rx={2.6 * column}
        ry={2.2 * row}
        fill={hue(HUE.beam)}
        fillOpacity={0.18}
        stroke={hue(HUE.beam)}
        strokeDasharray="4 3"
      />
      {boxes.map(({ z, n, strength }) => (
        <rect
          key={`${z}-${n}`}
          x={x(n) + 0.5}
          y={y(z) + 0.5}
          width={column - 1}
          height={row - 1}
          fill={hue(HUE.atom)}
          fillOpacity={strength}
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeWidth={0.6}
        />
      ))}
      <line x1={left} y1={foot + 2} x2={x(187)} y2={foot + 2} stroke="currentColor" strokeOpacity={0.6} />
      {[160, 165, 170, 177, SHELL].map((neutrons) => (
        <text
          key={neutrons}
          x={x(neutrons) + column / 2}
          y={foot + 14}
          fontSize={10}
          textAnchor="middle"
          className="fill-current"
        >
          {neutrons}
        </text>
      ))}
      <text x={(left + x(187)) / 2} y={foot + 28} fontSize={10} textAnchor="middle" className="fill-current">
        {t("experiments.superheavy.island.axis")}
      </text>
      {STEPS.map(({ label, strength }, i) => (
        <g key={label}>
          <rect
            x={10 + i * 82}
            y={foot + 37}
            width={10}
            height={10}
            fill={hue(HUE.atom)}
            fillOpacity={strength}
            stroke="currentColor"
            strokeOpacity={0.5}
          />
          <text x={25 + i * 82} y={foot + 46} fontSize={10} className="fill-current">
            {label}
          </text>
        </g>
      ))}
      <ellipse
        cx={17}
        cy={foot + 61}
        rx={8}
        ry={5}
        fill={hue(HUE.beam)}
        fillOpacity={0.18}
        stroke={hue(HUE.beam)}
        strokeDasharray="3 2"
      />
      <text x={31} y={foot + 64.5} fontSize={10} className="fill-current">
        {t("experiments.superheavy.island.expected")}
      </text>
    </svg>
  );
}
