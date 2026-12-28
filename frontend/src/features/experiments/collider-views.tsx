/**
 * The drawings of the page of the two protons: `HitView`, `LadderView`, `MatchChart`, and an energy as words.
 *
 * Apart from `collider-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `collider-sections.tsx` the text below it. Every energy and direction drawn is the port's (`simulate/collider.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MADE_GEV, beamFor, freeGev, tracks, type CollisionFigures, type Setup, type Way } from "./simulate/collider";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = { beam: 4, free: 0 } as const;

/** The units by the energy from which they are used, GeV, and their size: GeV up to 10 000, as the slider has it. */
const UNITS = [
  ["PeV", 1e6, 1e6],
  ["TeV", 1e4, 1e3],
  ["GeV", 1, 1],
  ["MeV", 0, 1e-3],
] as const;

/** An energy in the unit that reads best, to three digits at least. */
export function energyParts(gev: number): { value: number; digits: number; unit: string } {
  const [unit, , size] = UNITS.find(([, from]) => gev >= from) ?? UNITS[3];
  const value = gev / size;
  const digits = value > 0 ? Math.min(3, Math.max(0, 2 - Math.floor(Math.log10(value)))) : 0;
  return { value, digits, unit };
}

export function energyText(gev: number, locale: string): string {
  const { value, digits, unit } = energyParts(gev);
  return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
}

/** The scene in its own units: the two meet in the middle, at `touch` of the clock; below it the bar of the energy given. */
const HIT = { width: 480, height: 286, cx: 240, cy: 114, proton: 10, reach: 98, from: 180, touch: 0.45 } as const;
const BAR = { left: 20, right: 460, top: 234, height: 18 } as const;

/** The two protons on their way, until they touch. */
function Protons({ way, clock }: { way: Way; clock: number }) {
  const hue = useChartHue();
  const { cx, cy, proton, from, touch } = HIT;
  const gap = proton + (1 - clock / touch) * from;
  const other = way === "headon" ? cx + gap : cx + proton;
  return (
    <>
      <line x1={cx - proton - from} y1={cy} x2={cx - gap} y2={cy} stroke={hue(HUE.beam)} strokeDasharray="3 5" />
      {way === "headon" && (
        <line x1={cx + proton + from} y1={cy} x2={other} y2={cy} stroke={hue(HUE.beam)} strokeDasharray="3 5" />
      )}
      {[cx - gap, other].map((x, i) => (
        <circle key={i === 0 ? "beam" : "other"} cx={x} cy={cy} r={proton} fill={hue(HUE.beam)} stroke="currentColor" />
      ))}
    </>
  );
}

/** The fragments after the hit, `grown` 0 to 1 of their way. */
function Fragments({ setup, grown }: { setup: Setup; grown: number }) {
  const hue = useChartHue();
  const { cx, cy, reach } = HIT;
  const ways = useMemo(() => tracks(setup), [setup]);
  const long = 10 + (reach - 10) * grown;
  return (
    <>
      {ways.map((deg, i) => {
        const x = cx + long * Math.cos((deg * Math.PI) / 180);
        const y = cy - long * Math.sin((deg * Math.PI) / 180);
        return (
          <g key={i}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke={hue(HUE.free)} strokeWidth={2} />
            <circle cx={x} cy={y} r={3.5} fill={hue(HUE.free)} stroke="currentColor" strokeWidth={0.5} />
          </g>
        );
      })}
      <circle cx={cx} cy={cy} r={5} fill="currentColor" />
    </>
  );
}

/** One collision from the side, and under it the energy given: what is free for new particles, and what flies on. */
export function HitView({ setup, shown, clock }: { setup: Setup; shown: CollisionFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.collider.scene.${key}`);
  const beam = `${s("proton")} ${energyText(setup.beam_gev, locale)}`;
  const split = BAR.left + ((BAR.right - BAR.left) * shown.free_gev) / shown.given_gev;
  return (
    <svg
      viewBox={`0 0 ${HIT.width} ${HIT.height}`}
      role="img"
      aria-label={t("experiments.collider.view_hit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={21} fontSize={14} className="fill-current">
        {beam}
      </text>
      <text x={HIT.width - 12} y={21} fontSize={14} textAnchor="end" className="fill-current">
        {setup.way === "headon" ? beam : s("rests")}
      </text>
      {clock < HIT.touch ? (
        <Protons way={setup.way} clock={clock} />
      ) : (
        <Fragments setup={setup} grown={(clock - HIT.touch) / (1 - HIT.touch)} />
      )}
      <rect
        x={BAR.left}
        y={BAR.top}
        width={BAR.right - BAR.left}
        height={BAR.height}
        fill={hue(HUE.beam)}
        fillOpacity={0.3}
      />
      <rect x={BAR.left} y={BAR.top} width={split - BAR.left} height={BAR.height} fill={hue(HUE.free)} />
      <rect
        x={BAR.left}
        y={BAR.top}
        width={BAR.right - BAR.left}
        height={BAR.height}
        fill="none"
        stroke="currentColor"
      />
      <text x={BAR.left} y={BAR.top - 6} fontSize={14} fontWeight={600} className="fill-current">
        {`${s("free")} ${energyText(shown.free_gev, locale)}`}
      </text>
      <text x={BAR.right} y={BAR.top + BAR.height + 17} fontSize={14} textAnchor="end" className="fill-current">
        {shown.onward_gev > 0 ? `${s("onward")} ${energyText(shown.onward_gev, locale)}` : s("nothing_onward")}
      </text>
    </svg>
  );
}

/** The ladder's frame, in its own units: the energy to the right by powers of ten, a row for each particle. */
const LADDER = {
  width: 360,
  height: 204,
  left: 134,
  right: 346,
  top: 52,
  row: 23,
  base: 160,
  low: 0.03,
  high: 3e4,
} as const;
const ladderX = (gev: number) =>
  LADDER.left + (Math.log(gev / LADDER.low) / Math.log(LADDER.high / LADDER.low)) * (LADDER.right - LADDER.left);

/** What the free energy is enough for: the particles by their rest energy, and how far either way of colliding gets. */
export function LadderView({ way, shown }: { way: Way; shown: CollisionFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, row, base } = LADDER;
  const free = hue(HUE.free);
  const headonX = ladderX(shown.headon_gev);
  const lines = [
    // The names on two rows: head-on's line passes to the right of the other name.
    { key: "headon", x: headonX, y: 14, anchor: headonX > 220 ? "end" : "start" },
    { key: "resting", x: ladderX(shown.resting_gev), y: 29, anchor: "end" },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${LADDER.width} ${LADDER.height}`}
      role="img"
      aria-label={t("experiments.collider.view_ladder")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={36} width={ladderX(shown.free_gev) - left} height={base - 36} fill={free} fillOpacity={0.14} />
      {Object.entries(MADE_GEV).map(([name, gev], i) => {
        const y = top + i * row;
        return (
          <g key={name}>
            <text x={left - 6} y={y + 4} fontSize={11} textAnchor="end" className="fill-current">
              {t(`experiments.collider.made.${name}`)}
            </text>
            <line x1={left} y1={y} x2={ladderX(gev)} y2={y} stroke="currentColor" strokeOpacity={0.3} />
            <circle
              cx={ladderX(gev)}
              cy={y}
              r={5}
              fill={gev <= shown.free_gev ? free : "var(--bg-surface-2)"}
              stroke="currentColor"
            />
          </g>
        );
      })}
      {lines.map(({ key, x, y, anchor }) => (
        <g key={key}>
          <line
            x1={x}
            y1={y + 4}
            x2={x}
            y2={base}
            stroke={key === way ? free : "currentColor"}
            strokeWidth={key === way ? 3 : 1.2}
            strokeDasharray={key === way ? undefined : "4 3"}
          />
          <text
            x={x}
            y={y}
            fontSize={11}
            fontWeight={key === way ? 600 : 400}
            textAnchor={anchor}
            className="fill-current"
          >
            {t(`experiments.collider.ways.${key}`)}
          </text>
        </g>
      ))}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {[0.1, 10, 1000].map((gev) => (
        <g key={gev}>
          <line x1={ladderX(gev)} y1={base} x2={ladderX(gev)} y2={base + 4} stroke="currentColor" />
          <text x={ladderX(gev)} y={base + 16} fontSize={11} textAnchor="middle" className="fill-current">
            {formatNumber(gev, gev < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      <text x={right} y={base + 34} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.collider.ladder.axis")}
      </text>
    </svg>
  );
}

/** The trick's frame, in its own units: the energy each moving proton has to the right, what is free upwards, by powers of ten. */
const MATCH = { width: 360, height: 252, left: 50, right: 336, top: 26, base: 206 } as const;
const MATCH_X = [0.1, 1e9] as const;
const MATCH_Y = [0.01, 1e5] as const;
/** The LHC's beam, GeV. */
const LHC_GEV = 6800;
const matchX = (gev: number) =>
  MATCH.left + (Math.log(gev / MATCH_X[0]) / Math.log(MATCH_X[1] / MATCH_X[0])) * (MATCH.right - MATCH.left);
const matchY = (gev: number) =>
  MATCH.base - (Math.log(gev / MATCH_Y[0]) / Math.log(MATCH_Y[1] / MATCH_Y[0])) * (MATCH.base - MATCH.top);
const curveOf = (way: Way, most: number) =>
  Array.from({ length: 61 }, (_, i) => MATCH_X[0] * (most / MATCH_X[0]) ** (i / 60))
    .map((gev) => `${matchX(gev).toFixed(1)},${matchY(freeGev(way, gev)).toFixed(1)}`)
    .join(" ");
const HEADON_CURVE = curveOf("headon", 1e4);
const RESTING_CURVE = curveOf("resting", MATCH_X[1]);

/** What is free by the energy of a beam, both ways, and the way to the right from the LHC to the single beam that would match it. */
export function MatchChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = MATCH;
  const free = freeGev("headon", LHC_GEV);
  const rival = beamFor("resting", free);
  return (
    <svg
      viewBox={`0 0 ${MATCH.width} ${MATCH.height}`}
      role="img"
      aria-label={t("experiments.collider.view_match")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={14} fontSize={11} className="fill-current">
        {t("experiments.collider.match.free")}
      </text>
      {(
        [
          [1, "1 GeV"],
          [1e3, "1 TeV"],
        ] as const
      ).map(([gev, name]) => (
        <g key={name}>
          <line x1={left} y1={matchY(gev)} x2={right} y2={matchY(gev)} stroke="currentColor" strokeOpacity={0.15} />
          <text x={left - 5} y={matchY(gev) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {name}
          </text>
        </g>
      ))}
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {(
        [
          [1, "1 GeV"],
          [1e3, "1 TeV"],
          [1e6, "1 PeV"],
          [1e9, "1 EeV"],
        ] as const
      ).map(([gev, name]) => (
        <text key={name} x={matchX(gev)} y={base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {name}
        </text>
      ))}
      <text x={(left + right) / 2} y={base + 34} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.collider.match.beam")}
      </text>
      <polyline points={HEADON_CURVE} fill="none" stroke={hue(HUE.free)} strokeWidth={2.4} />
      <polyline points={RESTING_CURVE} fill="none" stroke={hue(HUE.beam)} strokeWidth={2.4} />
      <text x={matchX(100) - 10} y={matchY(200) - 6} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.collider.ways.headon")}
      </text>
      <text x={matchX(1e4)} y={matchY(freeGev("resting", 1e4)) + 24} fontSize={11} className="fill-current">
        {t("experiments.collider.ways.resting")}
      </text>
      <line
        x1={matchX(LHC_GEV)}
        y1={matchY(free)}
        x2={matchX(rival)}
        y2={matchY(free)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <circle cx={matchX(LHC_GEV)} cy={matchY(free)} r={4.5} fill={hue(HUE.free)} stroke="currentColor" />
      <circle cx={matchX(rival)} cy={matchY(free)} r={4.5} fill={hue(HUE.beam)} stroke="currentColor" />
      <text
        x={(matchX(LHC_GEV) + matchX(rival)) / 2 + 8}
        y={matchY(free) - 8}
        fontSize={12}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
      >
        {`×\u00a0${formatNumber(100 * Math.round(rival / LHC_GEV / 100), 0, locale)}`}
      </text>
    </svg>
  );
}
