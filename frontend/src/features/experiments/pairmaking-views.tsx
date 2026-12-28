/**
 * The drawings of the page about matter out of light: `ChamberView`, `AccountView`, `PairsChart`, `MomentumView`, and how its energies and radii are
 * written.
 *
 * Apart from `pairmaking-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `pairmaking-sections.tsx` the text below it. Every number drawn is the port's (`simulate/pairmaking.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, REST_MEV, type Flyer, type MetalName, type PairFigures, type Setup } from "./simulate/pairmaking";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
export const METAL_NAMES: readonly MetalName[] = ["aluminium", "copper", "lead"];
/** The hues of the photon and of what it turns into, the same in every drawing. */
const HUES = { photon: 1, positron: 0, electron: 3 } as const;
const METAL_HUES: Record<MetalName, number> = { aluminium: 2, copper: 4, lead: 5 };

/** An energy as the page writes it: three decimals of a MeV, or electronvolts where those would show naught. */
export const energyText = (mev: number, locale: string) =>
  mev > 0 && mev < 0.0005
    ? `${formatNumber(1e6 * mev, 0, locale)}${NBSP}eV`
    : `${formatNumber(mev, 3, locale)}${NBSP}MeV`;

/** A radius: millimetres under a centimetre, whole centimetres from a hundred on. */
export function radiusText(cm: number, locale: string): string {
  if (cm < 1) return `${formatNumber(10 * cm, cm > 0 && cm < 0.1 ? 2 : 1, locale)}${NBSP}mm`;
  return `${formatNumber(cm, cm < 100 ? 1 : 0, locale)}${NBSP}cm`;
}

const CHAMBER = {
  width: 340,
  height: 312,
  left: 10,
  right: 330,
  top: 28,
  bottom: 284,
  x: 100,
  y: 156,
  scale: 13,
} as const;
/** The plate's half width, and the photon's wave on its way to it: its length and height. */
const PLATE = 7;
const WAVE = { length: 12, height: 6 } as const;
/** The part of the flight that is the photon's. */
const ARRIVAL = 0.35;
/** A track is drawn in so many steps, each as long at most as this, cm. */
const STEPS = 90;
const LONGEST_CM = 0.4;

/** A track from the nucleus straight on and round, until it leaves the chamber or is back at the metal: points in the drawing. */
function trackOf({ radius_cm }: Flyer, up: number): string[] {
  const points = [`${CHAMBER.x},${CHAMBER.y}`];
  if (radius_cm <= 0) return points;
  const turn = Math.min(Math.PI / STEPS, LONGEST_CM / radius_cm);
  for (let k = 1; k <= STEPS; k += 1) {
    const x = CHAMBER.x + CHAMBER.scale * radius_cm * Math.sin(k * turn);
    const y = CHAMBER.y - up * CHAMBER.scale * radius_cm * (1 - Math.cos(k * turn));
    if (x > CHAMBER.right || y < CHAMBER.top || y > CHAMBER.bottom) break;
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return points;
}

/** The photon's wave from the left wall to `end`. */
function wavePath(end: number): string {
  const points = [];
  for (let x: number = CHAMBER.left; x <= end; x += 2) {
    const y = CHAMBER.y + WAVE.height * Math.sin((2 * Math.PI * (x - CHAMBER.left)) / WAVE.length);
    points.push(`${x},${y.toFixed(1)}`);
  }
  return `M${points.join(" L")}`;
}

/** One new particle: its track as far as `share` of it, and itself while it flies. */
function Track({ flyer, up, share, colour }: { flyer: Flyer; up: number; share: number; colour: string }) {
  const all = trackOf(flyer, up);
  const drawn = all.slice(0, 1 + Math.round(share * (all.length - 1)));
  const [x, y] = drawn[drawn.length - 1].split(",");
  return (
    <>
      <polyline points={drawn.join(" ")} fill="none" stroke={colour} strokeWidth={3} strokeLinecap="round" />
      {(share < 1 || all.length === 1) && <circle cx={x} cy={y} r={5} fill={colour} stroke="currentColor" />}
    </>
  );
}

/** The chamber with the metal across it: the photon comes from the left, and what it turns into goes on, as far as `share` of the flight. */
export function ChamberView({ setup, shown, share }: { setup: Setup; shown: PairFigures; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, bottom, x, y } = CHAMBER;
  const s = (key: string, values?: Record<string, string>) => t(`experiments.pairmaking.scene.${key}`, values);
  const { pair } = shown;
  const born = pair !== null && share >= ARRIVAL;
  const since = Math.min(1, Math.max(0, (share - ARRIVAL) / (1 - ARRIVAL)));
  const front = pair ? left + (x - left) * Math.min(1, share / ARRIVAL) : left + (right - left) * share;
  return (
    <svg
      viewBox={`0 0 ${CHAMBER.width} ${CHAMBER.height}`}
      role="img"
      aria-label={t(`experiments.pairmaking.view_chamber_${pair ? "pair" : "none"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={top} width={right - left} height={bottom - top} fill="none" stroke="currentColor" />
      <g stroke="currentColor" strokeOpacity={0.35}>
        {[60, 112, 200, 252].flatMap((cy) =>
          [50, 150, 200, 250, 300].map((cx) => (
            <path key={`${cx},${cy}`} d={`M${cx - 4},${cy - 4} l8,8 M${cx + 4},${cy - 4} l-8,8`} />
          )),
        )}
      </g>
      <rect x={x - PLATE} y={top} width={2 * PLATE} height={bottom - top} className="fill-current" fillOpacity={0.35} />
      <path
        d={wavePath(front)}
        fill="none"
        stroke={hue(HUES.photon)}
        strokeWidth={2}
        strokeOpacity={born ? 0.45 : 1}
        strokeDasharray={born ? "3 3" : undefined}
      />
      {pair && born && (
        <>
          <Track flyer={pair.positron} up={1} share={since} colour={hue(HUES.positron)} />
          <Track flyer={pair.electron} up={-1} share={since} colour={hue(HUES.electron)} />
        </>
      )}
      <circle cx={x} cy={y} r={3.5} className="fill-current" />
      <g fontSize={13} className="fill-current">
        <text x={left} y={19}>
          γ {energyText(setup.photon_mev, locale)}
        </text>
        <text x={x} y={bottom + 18} textAnchor="middle">
          {t(`experiments.pairmaking.metals.${setup.metal}`)}
        </text>
        <text x={right} y={19} textAnchor="end">
          {pair ? s("positron", { radius: radiusText(pair.positron.radius_cm, locale) }) : s("none")}
        </text>
        {pair && (
          <text x={right} y={bottom + 18} textAnchor="end">
            {s("electron", { radius: radiusText(pair.electron.radius_cm, locale) })}
          </text>
        )}
      </g>
    </svg>
  );
}

const ACCOUNT = {
  width: 340,
  height: 214,
  left: 10,
  right: 330,
  bar: 24,
  first: 28,
  second: 82,
  list: 134,
  row: 20,
} as const;

/** What the photon's energy pays for: the photon above, the two masses and the two motions below, to one scale. */
export function AccountView({ setup, shown }: { setup: Setup; shown: PairFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const a = (key: string) => t(`experiments.pairmaking.account.${key}`);
  const { pair } = shown;
  const long = (mev: number) => ((ACCOUNT.right - ACCOUNT.left) * mev) / Math.max(setup.photon_mev, 2 * REST_MEV);
  const parts = [
    { key: "mass_electron", mev: REST_MEV, colour: hue(HUES.electron), opacity: 1 },
    { key: "mass_positron", mev: REST_MEV, colour: hue(HUES.positron), opacity: 1 },
    { key: "motion_electron", mev: pair?.electron.kinetic_mev ?? null, colour: hue(HUES.electron), opacity: 0.45 },
    { key: "motion_positron", mev: pair?.positron.kinetic_mev ?? null, colour: hue(HUES.positron), opacity: 0.45 },
  ];
  const starts = parts.map((_, k) =>
    parts.slice(0, k).reduce<number>((sum, part) => sum + long(part.mev ?? 0), ACCOUNT.left),
  );
  return (
    <svg
      viewBox={`0 0 ${ACCOUNT.width} ${ACCOUNT.height}`}
      role="img"
      aria-label={t("experiments.pairmaking.view_account")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={ACCOUNT.left}
        y={ACCOUNT.first}
        width={long(setup.photon_mev)}
        height={ACCOUNT.bar}
        fill={hue(HUES.photon)}
      />
      {parts.map(({ key, mev, colour, opacity }, k) => (
        <rect
          key={key}
          x={starts[k]}
          y={ACCOUNT.second}
          width={long(mev ?? 0)}
          height={ACCOUNT.bar}
          fill={pair ? colour : "none"}
          fillOpacity={opacity}
          stroke="currentColor"
          strokeDasharray={pair ? undefined : "4 3"}
        />
      ))}
      <g fontSize={13} className="fill-current">
        <text x={ACCOUNT.left} y={20}>
          {a("photon")}
        </text>
        <text x={ACCOUNT.right} y={20} textAnchor="end">
          {energyText(setup.photon_mev, locale)}
        </text>
        <text x={ACCOUNT.left} y={74}>
          {a(pair ? "becomes" : "needs")}
        </text>
        {parts.map(({ key, mev, colour, opacity }, k) => {
          const y = ACCOUNT.list + ACCOUNT.row * k;
          return (
            <g key={key}>
              <rect x={ACCOUNT.left} y={y - 10} width={12} height={12} fill={colour} fillOpacity={opacity} />
              <text x={ACCOUNT.left + 20} y={y}>
                {a(key)}
              </text>
              <text x={ACCOUNT.right} y={y} textAnchor="end">
                {mev === null ? "–" : energyText(mev, locale)}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

const CHART = { width: 340, height: 262, left: 42, right: 328, top: 34, base: 210 } as const;
/** The chart's ends: the photon's energy, MeV, and the pairs of a thousand photons. */
const ENDS = [1, 20] as const;
const MOST_PAIRS = 500;

/** How many of a thousand photons make a pair in a centimetre of each metal, over their energy, with the page's own setting. */
export function PairsChart({ setup, shown }: { setup: Setup; shown: PairFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (mev: number) =>
    CHART.left + (Math.log(mev / ENDS[0]) / Math.log(ENDS[1] / ENDS[0])) * (CHART.right - CHART.left);
  const y = (pairs: number) => CHART.base - (pairs / MOST_PAIRS) * (CHART.base - CHART.top);
  const curves = useMemo(
    () =>
      METAL_NAMES.map((metal) => ({
        metal,
        points: Array.from({ length: 61 }, (_, k) => {
          const mev = Math.min(ENDS[1], ENDS[0] * (ENDS[1] / ENDS[0]) ** (k / 60));
          return [mev, figures({ photon_mev: mev, share_pct: 50, field_t: 0.1, metal }).pairs_in_1000] as const;
        }),
      })),
    [],
  );
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pairmaking.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {t("experiments.pairmaking.chart.pairs")}
        </text>
        <text x={CHART.right} y={CHART.base + 40} textAnchor="end">
          {t("experiments.pairmaking.chart.energy")}
        </text>
        {[0, 100, 200, 300, 400, 500].map((value) => (
          <text key={value} x={CHART.left - 7} y={y(value) + 4} textAnchor="end">
            {formatNumber(value, 0, locale)}
          </text>
        ))}
        {[1, 2, 5, 10, 20].map((mev) => (
          <text key={mev} x={x(mev)} y={CHART.base + 19} textAnchor="middle">
            {formatNumber(mev, 0, locale)}
          </text>
        ))}
        {METAL_NAMES.map((metal, k) => (
          <g key={metal}>
            <line
              x1={CHART.left + 12}
              x2={CHART.left + 32}
              y1={48 + 18 * k}
              y2={48 + 18 * k}
              stroke={hue(METAL_HUES[metal])}
              strokeWidth={3}
            />
            <text x={CHART.left + 38} y={52 + 18 * k}>
              {t(`experiments.pairmaking.metals.${metal}`)}
            </text>
          </g>
        ))}
      </g>
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {curves.map(({ metal, points }) => (
        <polyline
          key={metal}
          points={points.map(([mev, pairs]) => `${x(mev).toFixed(1)},${y(pairs).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(METAL_HUES[metal])}
          strokeWidth={2.5}
        />
      ))}
      {setup.photon_mev >= ENDS[0] && (
        <circle
          cx={x(setup.photon_mev)}
          cy={y(shown.pairs_in_1000)}
          r={5}
          fill={hue(METAL_HUES[setup.metal])}
          stroke="currentColor"
        />
      )}
    </svg>
  );
}

const PUSH = { width: 340, height: 186, left: 10, right: 330, bar: 20, first: 52, row: 50 } as const;
/** The photons of the trick's drawing, MeV. */
const PUSHES = [1.1, 2.614, 10] as const;

/** The momentum of three photons, and the most of it that their pairs can carry; the rest is the nucleus's. */
export function MomentumView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const m = (key: string) => t(`experiments.pairmaking.push.${key}`);
  const whole = PUSH.right - PUSH.left;
  return (
    <svg
      viewBox={`0 0 ${PUSH.width} ${PUSH.height}`}
      role="img"
      aria-label={t("experiments.pairmaking.view_push")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        <rect x={PUSH.left} y={9} width={12} height={12} fill={hue(HUES.positron)} />
        <text x={PUSH.left + 18} y={20}>
          {m("pair")}
        </text>
        <rect x={PUSH.right - 12} y={9} width={12} height={12} fill="none" stroke="currentColor" />
        <text x={PUSH.right - 18} y={20} textAnchor="end">
          {m("nucleus")}
        </text>
        {PUSHES.map((photon_mev, k) => {
          const carried = figures({ photon_mev, share_pct: 50, field_t: 0.1, metal: "lead" }).pair?.carried ?? 0;
          const y = PUSH.first + PUSH.row * k;
          return (
            <g key={photon_mev}>
              <text x={PUSH.left} y={y}>
                γ {formatNumber(photon_mev, photon_mev === 2.614 ? 3 : 1, locale)}
                {NBSP}MeV
              </text>
              <text x={PUSH.right} y={y} textAnchor="end">
                {formatNumber(100 * carried, 1, locale)}
                {NBSP}%
              </text>
              <rect x={PUSH.left} y={y + 6} width={whole * carried} height={PUSH.bar} fill={hue(HUES.positron)} />
              <rect x={PUSH.left} y={y + 6} width={whole} height={PUSH.bar} fill="none" stroke="currentColor" />
            </g>
          );
        })}
      </g>
    </svg>
  );
}
