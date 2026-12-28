/**
 * The drawings of the page about antimatter: `MeetingView`, `EnergyView`, `LadderView`.
 *
 * Apart from `antimatter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `antimatter-sections.tsx` the text below it. Every number drawn is the port's (`simulate/antimatter.ts`), but for the counts of antiprotons in
 * the traps and all that CERN ever made, which are the sources' and stand in the engine's test.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { energy, massText, written } from "./antimatter-format";
import { FACTORY_PER_H, HOURS_A_YEAR, PROTON_KG, type AntimatterFigures, type Kind } from "./simulate/antimatter";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The hues of what comes out, the same in every drawing. */
const HUES = { gamma: 1, electrons: 3, neutrinos: 4, matter: 2, antimatter: 0, electric: 5 } as const;

const MEETING = { width: 340, height: 240, x: 170, y: 118, apart: 126, reach: 104, ball: 9 } as const;
/** The part of the play in which the two come together. */
const APPROACH = 0.4;
/** How far from the middle a pion decays in the drawing, as a part of the way of what it leaves. */
const DECAY = 0.4;

/** A line outward from the middle: from one part of the way to another, straight or as a wave, at `deg` (0 to the right, 90 up). */
interface Ray {
  deg: number;
  from: number;
  to: number;
  look: "gamma" | "pion" | "electrons" | "neutrinos";
}

/** What comes out of one meeting: two photons, or five pions, of which two turn into photons and three leave neutrinos and an electron. */
const RAYS: Record<Kind, readonly Ray[]> = {
  positrons: [
    { deg: 60, from: 0, to: 1, look: "gamma" },
    { deg: 240, from: 0, to: 1, look: "gamma" },
  ],
  antihydrogen: [
    ...[90, 232].flatMap((deg): Ray[] => [
      { deg: deg - 13, from: 0, to: 1, look: "gamma" },
      { deg: deg + 13, from: 0, to: 1, look: "gamma" },
    ]),
    ...[38, 142, 300].flatMap((deg): Ray[] => [
      { deg, from: 0, to: DECAY, look: "pion" },
      { deg: deg + 5, from: DECAY, to: 1, look: "neutrinos" },
      { deg: deg - 12, from: DECAY, to: 0.8, look: "electrons" },
    ]),
  ],
};

const at = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return [MEETING.x + r * Math.cos(a), MEETING.y - r * Math.sin(a)] as const;
};
const point = ([x, y]: readonly [number, number]) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** A ray as far as `out` of the whole way; nothing before it begins. A decay's rays start where the pion's own line ends. */
function rayPath(ray: Ray, out: number): string | null {
  const start = ray.from * MEETING.reach;
  const end = Math.min(ray.to, out) * MEETING.reach;
  if (end <= start) return null;
  if (ray.look !== "gamma") {
    const born = ray.look === "neutrinos" ? ray.deg - 5 : ray.look === "electrons" ? ray.deg + 12 : ray.deg;
    return `M${point(at(born, start))} L${point(at(ray.deg, end))}`;
  }
  const a = (ray.deg * Math.PI) / 180;
  const points = [];
  for (let r = start; r <= end; r += 2) {
    const [x, y] = at(ray.deg, r);
    const swing = 4 * Math.sin((2 * Math.PI * r) / 12);
    points.push(point([x + swing * Math.sin(a), y + swing * Math.cos(a)]));
  }
  return `M${points.join(" L")}`;
}

/** One particle meets its opposite: they come together, are gone, and what comes out flies apart, as far as `share` of the play. */
export function MeetingView({ kind, shown, share }: { kind: Kind; shown: AntimatterFigures; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.antimatter.scene.${key}`);
  const met = share >= APPROACH;
  const out = met ? (share - APPROACH) / (1 - APPROACH) : 0;
  const gap = MEETING.ball + (MEETING.apart - MEETING.ball) * (1 - Math.min(1, share / APPROACH));
  const { x, y, apart } = MEETING;
  const pair = [
    { key: kind === "positrons" ? "positron" : "antiproton", side: -1, colour: hue(HUES.antimatter) },
    { key: kind === "positrons" ? "electron" : "proton", side: 1, colour: hue(HUES.matter) },
  ];
  const colours = {
    gamma: hue(HUES.gamma),
    pion: "currentColor",
    electrons: hue(HUES.electrons),
    neutrinos: hue(HUES.neutrinos),
  };
  return (
    <svg
      viewBox={`0 0 ${MEETING.width} ${MEETING.height}`}
      role="img"
      aria-label={t(`experiments.antimatter.view_meeting_${kind}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {RAYS[kind].map((ray) => {
        const d = rayPath(ray, out);
        return (
          d && (
            <path
              key={`${ray.look}${ray.deg}`}
              d={d}
              fill="none"
              stroke={colours[ray.look]}
              strokeWidth={2.5}
              strokeDasharray={ray.look === "neutrinos" ? "2 5" : undefined}
            />
          )
        );
      })}
      {pair.map(({ key, side, colour }) => (
        <g key={key}>
          <circle
            cx={x + side * (met ? apart : gap)}
            cy={y}
            r={MEETING.ball}
            fill={met ? "none" : colour}
            stroke={met ? "currentColor" : colour}
            strokeDasharray={met ? "3 3" : undefined}
          />
          <text x={x + side * apart} y={y + 28} textAnchor="middle" fontSize={13} className="fill-current">
            {s(key)}
          </text>
        </g>
      ))}
      <g fontSize={13} className="fill-current">
        {out === 1 && kind === "positrons" && (
          <>
            <text x={232} y={34}>
              γ {formatNumber(500 * shown.meeting_mev, 0, locale)}
              {NBSP}keV
            </text>
            <text x={108} y={212} textAnchor="end">
              γ {formatNumber(500 * shown.meeting_mev, 0, locale)}
              {NBSP}keV
            </text>
          </>
        )}
        {out === 1 && kind === "antihydrogen" && (
          <>
            <text x={x} y={24} textAnchor="middle">
              γ
            </text>
            <text x={98} y={205} textAnchor="middle">
              γ
            </text>
            {[43, 147, 305].map((deg) => {
              const [nx, ny] = at(deg, MEETING.reach + 11);
              return (
                <text key={deg} x={nx} y={ny + 4} textAnchor="middle">
                  ν
                </text>
              );
            })}
          </>
        )}
      </g>
    </svg>
  );
}

const ENERGY = {
  width: 340,
  height: 236,
  left: 10,
  right: 330,
  bar: 24,
  first: 28,
  second: 82,
  list: 136,
  row: 22,
} as const;

/** Where the energy goes: above what comes out, below what an imagined power station makes of it, to one scale. */
export function EnergyView({ shown }: { shown: AntimatterFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const e = (key: string) => t(`experiments.antimatter.energy.${key}`);
  const long = (joules: number) => ((ENERGY.right - ENERGY.left) * joules) / shown.energy_j;
  const parts = [
    { key: "gamma", joules: shown.gamma_j, colour: hue(HUES.gamma) },
    { key: "electrons", joules: shown.electrons_j, colour: hue(HUES.electrons) },
    { key: "neutrinos", joules: shown.neutrinos_j, colour: hue(HUES.neutrinos) },
  ];
  const starts = parts.map((_, k) =>
    parts.slice(0, k).reduce((sum, part) => sum + long(part.joules), ENERGY.left as number),
  );
  const rows = [...parts, { key: "electric", joules: shown.electric_j, colour: hue(HUES.electric) }];
  return (
    <svg
      viewBox={`0 0 ${ENERGY.width} ${ENERGY.height}`}
      role="img"
      aria-label={t("experiments.antimatter.view_energy")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {parts.map(({ key, joules, colour }, k) => (
        <rect key={key} x={starts[k]} y={ENERGY.first} width={long(joules)} height={ENERGY.bar} fill={colour} />
      ))}
      <rect
        x={ENERGY.left}
        y={ENERGY.second}
        width={long(shown.electric_j)}
        height={ENERGY.bar}
        fill={hue(HUES.electric)}
      />
      {[ENERGY.first, ENERGY.second].map((y) => (
        <rect
          key={y}
          x={ENERGY.left}
          y={y}
          width={ENERGY.right - ENERGY.left}
          height={ENERGY.bar}
          fill="none"
          stroke="currentColor"
        />
      ))}
      <g fontSize={13} className="fill-current">
        <text x={ENERGY.left} y={20}>
          {e("out")}
        </text>
        <text x={ENERGY.right} y={20} textAnchor="end">
          {written(energy(shown.energy_j), locale)}
        </text>
        <text x={ENERGY.left} y={74}>
          {e("station")}
        </text>
        {rows.map(({ key, joules, colour }, k) => {
          const y = ENERGY.list + ENERGY.row * k;
          return (
            <g key={key}>
              <rect x={ENERGY.left} y={y - 10} width={12} height={12} fill={colour} />
              <text x={ENERGY.left + 20} y={y}>
                {e(key)}
              </text>
              <text x={ENERGY.right} y={y} textAnchor="end">
                {joules > 0 ? written(energy(joules), locale) : "0"}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

const LADDER = { width: 340, height: 252, left: 14, right: 326, first: 24, row: 48 } as const;
/** The powers of ten of a gram at the ladder's ends. */
const DECADES = [-22, 0] as const;
/** Antiprotons driven across CERN's site in March 2026, and the most that a trap holds; and the most, in grams, that CERN had made by 2011. */
const LORRY = 92;
const TRAP = 1e9;
const EVER_G = 10e-9;
const PROTON_G = 1000 * PROTON_KG;

/** What there has ever been of antimatter beside the page's own amount, on a scale on which every mark is a hundred times the one before. */
export function LadderView({ shown }: { shown: AntimatterFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const l = (key: string) => t(`experiments.antimatter.ladder.${key}`);
  const x = (grams: number) =>
    LADDER.left + ((Math.log10(grams) - DECADES[0]) / (DECADES[1] - DECADES[0])) * (LADDER.right - LADDER.left);
  const rows = [
    { key: "lorry", grams: LORRY * PROTON_G },
    { key: "trap", grams: TRAP * PROTON_G },
    { key: "year", grams: FACTORY_PER_H * HOURS_A_YEAR * PROTON_G },
    { key: "ever", grams: EVER_G },
    { key: "yours", grams: shown.mass_g },
  ];
  return (
    <svg
      viewBox={`0 0 ${LADDER.width} ${LADDER.height}`}
      role="img"
      aria-label={t("experiments.antimatter.view_ladder")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, grams }, k) => {
        const y = LADDER.first + LADDER.row * k;
        const own = key === "yours";
        return (
          <g key={key}>
            <g fontSize={13} className="fill-current" fontWeight={own ? 600 : undefined}>
              <text x={LADDER.left - 4} y={y}>
                {l(key)}
              </text>
              <text x={LADDER.right + 4} y={y} textAnchor="end">
                {key === "ever" ? `<${NBSP}` : ""}
                {massText(grams, locale)}
              </text>
            </g>
            <path d={`M${LADDER.left},${y + 17} H${LADDER.right}`} stroke="currentColor" strokeOpacity={0.5} />
            {Array.from({ length: 12 }, (_, i) => (
              <path
                key={i}
                d={`M${x(10 ** (DECADES[0] + 2 * i)).toFixed(1)},${y + 13} v8`}
                stroke="currentColor"
                strokeOpacity={0.5}
              />
            ))}
            <circle
              cx={x(grams)}
              cy={y + 17}
              r={own ? 7 : 5}
              fill={hue(own ? HUES.antimatter : HUES.gamma)}
              stroke="currentColor"
            />
          </g>
        );
      })}
    </svg>
  );
}
