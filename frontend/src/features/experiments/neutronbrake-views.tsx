/**
 * The drawings of the page of the neutron's brake: `HitView`, `JourneyChart`, `TransferChart`, and an energy as words.
 *
 * Apart from `neutronbrake-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `neutronbrake-sections.tsx` the text below it. Every way and energy drawn is the port's (`simulate/neutronbrake.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  NUCLEI,
  START_EV,
  THERMAL_EV,
  bounce,
  mostLoss,
  offsetOf,
  type NeutronFigures,
  type Nucleus,
  type Setup,
} from "./simulate/neutronbrake";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = { neutron: 4, nucleus: 0 } as const;

/** A number to three digits, in the reader's language. */
export function threeDigits(value: number, locale: string): string {
  const digits = value > 0 ? Math.min(7, Math.max(0, 2 - Math.floor(Math.log10(value)))) : 0;
  return formatNumber(value, digits, locale);
}

const UNITS = [
  ["MeV", 1e6],
  ["keV", 1e3],
  ["eV", 1],
] as const;

/** An energy as the page writes it: in MeV, keV or eV, whichever leaves the number at one or more. */
export function energyText(ev: number, locale: string): string {
  const [unit, size] = UNITS.find(([, one]) => ev >= one) ?? UNITS[2];
  return `${threeDigits(ev / size, locale)}\u00a0${unit}`;
}

/** The scene in its own units: the nucleus at rest in the middle, a way of `leg` before the hit and, at full speed, after it. */
const HIT = { width: 480, height: 284, cx: 230, cy: 196, neutron: 10, leg: 100 } as const;

const radiusOf = (nucleus: Nucleus) => HIT.neutron * Math.cbrt(NUCLEI[nucleus]);

/** Where the two balls are at `phase` of a hit, 0 to 1, touching at one half; speeds as the port's `bounce` has them. */
function placesAt(nucleus: Nucleus, offset: number, phase: number) {
  const apart = HIT.neutron + radiusOf(nucleus);
  const touch = { x: HIT.cx - apart * Math.sqrt(1 - offset * offset), y: HIT.cy - apart * offset };
  const after = bounce(NUCLEI[nucleus], offset);
  const gone = Math.max(0, 2 * phase - 1) * HIT.leg;
  const come = Math.min(1, 2 * phase) * HIT.leg;
  const from = { x: touch.x - HIT.leg, y: touch.y };
  return {
    from,
    touch,
    neutron:
      phase < 0.5
        ? { x: from.x + come, y: from.y }
        : { x: touch.x + gone * after.neutron[0], y: touch.y + gone * after.neutron[1] },
    nucleus: { x: HIT.cx + gone * after.nucleus[0], y: HIT.cy + gone * after.nucleus[1] },
  };
}

/** One hit from the side: the neutron comes from the left, the nucleus waits; dashed the way before, solid the ways after. */
export function HitView({
  setup,
  energies,
  index,
  phase,
}: {
  setup: Setup;
  energies: readonly number[];
  /** Which hit, from 0, and how far into it, 0 to 1. */
  index: number;
  phase: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.neutronbrake.scene.${key}`);
  const { from, touch, neutron, nucleus } = placesAt(setup.nucleus, offsetOf(setup, index), phase);
  const over = phase >= 0.5;
  const red = hue(HUE.neutron);
  const blue = hue(HUE.nucleus);
  return (
    <svg
      viewBox={`0 0 ${HIT.width} ${HIT.height}`}
      role="img"
      aria-label={t("experiments.neutronbrake.view_hit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={21} fontSize={14} className="fill-current">
        {`${s("before")} ${energyText(energies[index], locale)}`}
      </text>
      {over && (
        <text x={HIT.width - 12} y={21} fontSize={14} fontWeight={600} textAnchor="end" className="fill-current">
          {`${s("after")} ${energyText(energies[index + 1], locale)}`}
        </text>
      )}
      <line x1={from.x} y1={from.y} x2={touch.x} y2={touch.y} stroke={red} strokeWidth={2} strokeDasharray="3 5" />
      <circle cx={from.x} cy={from.y} r={HIT.neutron} fill="none" stroke={red} strokeOpacity={0.5} />
      <circle
        cx={nucleus.x}
        cy={nucleus.y}
        r={radiusOf(setup.nucleus)}
        fill={blue}
        fillOpacity={0.75}
        stroke="currentColor"
      />
      {over && (
        <>
          <line x1={HIT.cx} y1={HIT.cy} x2={nucleus.x} y2={nucleus.y} stroke="currentColor" strokeWidth={2} />
          <line x1={touch.x} y1={touch.y} x2={neutron.x} y2={neutron.y} stroke={red} strokeWidth={3} />
        </>
      )}
      <circle cx={neutron.x} cy={neutron.y} r={HIT.neutron} fill={red} stroke="currentColor" />
      <circle cx={18} cy={270} r={6} fill={red} stroke="currentColor" />
      <text x={30} y={275} fontSize={14} className="fill-current">
        {s("neutron")}
      </text>
      <text x={HIT.width - 12} y={275} fontSize={14} textAnchor="end" className="fill-current">
        {`${s("nucleus")} ${t(`experiments.neutronbrake.play.nuclei.${setup.nucleus}`)}`}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units: the energy upwards by powers of ten, the hits to the right. */
const CHART = { width: 360, height: 248, left: 50, right: 342, top: 12, base: 204, high: 1e7, low: 1e-3 } as const;
const chartY = (ev: number) => {
  const share = Math.log(Math.max(ev, CHART.low) / CHART.low) / Math.log(CHART.high / CHART.low);
  return CHART.base - share * (CHART.base - CHART.top);
};
const LEVELS = [
  [1e6, "1 MeV"],
  [1e3, "1 keV"],
  [1, "1 eV"],
] as const;

/** The places of an axis's numbers from 0 to `most`: whole, round, six steps at most. */
function roundTicks(most: number): number[] {
  const size = 10 ** Math.floor(Math.log10(Math.max(1, most / 6)));
  const step = [1, 2, 5, 10].map((k) => k * size).find((k) => most / k <= 6) ?? most;
  return Array.from({ length: Math.floor(most / step) + 1 }, (_, i) => i * step);
}

/** The energies `from` to `to` as a line: stairs while there are few, and no more corners than the drawing can show. */
function stairs(energies: readonly number[], from: number, to: number, x: (hit: number) => number): string {
  const skip = Math.max(1, Math.floor(energies.length / 400));
  const corners: string[] = [];
  for (let hit = from; hit <= to; hit += 1) {
    if ((hit - from) % skip !== 0 && hit !== to) continue;
    if (skip === 1 && hit > from) corners.push(`${x(hit).toFixed(1)},${chartY(energies[hit - 1]).toFixed(1)}`);
    corners.push(`${x(hit).toFixed(1)},${chartY(energies[hit]).toFixed(1)}`);
  }
  return corners.join(" ");
}

/** The neutron's energy after every hit: done in colour, to come faint; dashed what chance gives on average. */
export function JourneyChart({
  setup,
  energies,
  shown,
}: {
  setup: Setup;
  energies: readonly number[];
  shown: NeutronFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top } = CHART;
  const x = (hit: number) => left + (hit / shown.total) * (right - left);
  // To the mark at most, or to the last of this neutron's hits.
  const last = Math.min(shown.total, shown.usual_hits);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.neutronbrake.view_journey")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {LEVELS.map(([ev, name]) => (
        <g key={name}>
          <line x1={left} y1={chartY(ev)} x2={right} y2={chartY(ev)} stroke="currentColor" strokeOpacity={0.15} />
          <text x={left - 7} y={chartY(ev) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {name}
          </text>
        </g>
      ))}
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <line
        x1={left}
        y1={chartY(THERMAL_EV)}
        x2={right}
        y2={chartY(THERMAL_EV)}
        stroke="currentColor"
        strokeDasharray="2 3"
      />
      <text x={left + 6} y={chartY(THERMAL_EV) - 5} fontSize={11} className="fill-current">
        {t("experiments.neutronbrake.journey.warm")}
      </text>
      {roundTicks(shown.total).map((hit) => (
        <text key={hit} x={x(hit)} y={base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(hit, 0, locale)}
        </text>
      ))}
      <text x={(left + right) / 2} y={base + 33} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.neutronbrake.journey.hits")}
      </text>
      {setup.way === "chance" && (
        <line
          x1={left}
          y1={chartY(START_EV)}
          x2={x(last)}
          y2={chartY(START_EV * Math.exp(-shown.decrement * last))}
          stroke="currentColor"
          strokeOpacity={0.7}
          strokeDasharray="6 4"
        />
      )}
      <polyline
        points={stairs(energies, shown.hits, shown.total, x)}
        fill="none"
        stroke={hue(HUE.neutron)}
        strokeOpacity={0.35}
        strokeWidth={1.6}
      />
      <polyline points={stairs(energies, 0, shown.hits, x)} fill="none" stroke={hue(HUE.neutron)} strokeWidth={2.4} />
      <circle cx={x(shown.hits)} cy={chartY(shown.energy_ev)} r={4.5} fill={hue(HUE.neutron)} stroke="currentColor" />
    </svg>
  );
}

/** The trick's frame, in its own units: the nucleus's mass to the right by powers of ten, the share given up upwards. */
const TRANSFER = { width: 360, height: 252, left: 44, right: 344, top: 38, base: 206, low: 0.02, high: 500 } as const;
const transferX = (mass: number) =>
  TRANSFER.left +
  (Math.log(mass / TRANSFER.low) / Math.log(TRANSFER.high / TRANSFER.low)) * (TRANSFER.right - TRANSFER.left);
const transferY = (share: number) => TRANSFER.base - share * (TRANSFER.base - TRANSFER.top);
const CURVE = Array.from({ length: 121 }, (_, i) => TRANSFER.low * (TRANSFER.high / TRANSFER.low) ** (i / 120));
const curveOf = (share: number) =>
  CURVE.map((mass) => `${transferX(mass).toFixed(1)},${transferY(share * mostLoss(mass)).toFixed(1)}`).join(" ");
const SIGNS: Readonly<Record<Nucleus, string>> = {
  hydrogen: "H",
  deuterium: "D",
  carbon: "C",
  oxygen: "O",
  lead: "Pb",
};

/** What a hit takes, by the nucleus's mass: in the middle, and dashed on average; the page's five nuclei as dots. */
export function TransferChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = TRANSFER;
  return (
    <svg
      viewBox={`0 0 ${TRANSFER.width} ${TRANSFER.height}`}
      role="img"
      aria-label={t("experiments.neutronbrake.view_transfer")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={14} fontSize={11} className="fill-current">
        {t("experiments.neutronbrake.transfer.lost")}
      </text>
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={left}
            y1={transferY(share)}
            x2={right}
            y2={transferY(share)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 1 : 0.15}
          />
          <text x={left - 5} y={transferY(share) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${100 * share}\u00a0%`}
          </text>
        </g>
      ))}
      <line x1={transferX(1)} y1={top} x2={transferX(1)} y2={base} stroke="currentColor" strokeOpacity={0.3} />
      {[0.1, 1, 10, 100].map((mass) => (
        <text key={mass} x={transferX(mass)} y={base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(mass, mass < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={(left + right) / 2} y={base + 34} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.neutronbrake.transfer.mass")}
      </text>
      <polyline points={curveOf(1)} fill="none" stroke={hue(HUE.neutron)} strokeWidth={2.4} />
      <polyline points={curveOf(0.5)} fill="none" stroke={hue(HUE.neutron)} strokeWidth={1.6} strokeDasharray="5 4" />
      {Object.entries(NUCLEI).map(([name, mass]) => (
        <g key={name}>
          <circle
            cx={transferX(mass)}
            cy={transferY(mostLoss(mass))}
            r={4}
            fill={hue(HUE.nucleus)}
            stroke="currentColor"
          />
          <text
            x={transferX(mass) + 7}
            y={transferY(mostLoss(mass)) - 4}
            fontSize={12}
            fontWeight={600}
            className="fill-current"
          >
            {SIGNS[name as Nucleus]}
          </text>
        </g>
      ))}
    </svg>
  );
}
