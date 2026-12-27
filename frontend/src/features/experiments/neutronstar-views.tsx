/**
 * The drawings of the page of the squeezed star: `SpoonView`, `SpoonChart`; and `useAmounts`, which writes a mass, a length or a
 * number in the unit that suits it.
 *
 * Apart from `neutronstar-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `neutronstar-sections.tsx` the text below it. Every number drawn is the port's (`simulate/neutronstar.ts`); both halves of
 * the first drawing are to scale, each to its own.
 */

import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, NUCLEAR_SPOON_KG, RADIUS_KM, STARS, type Star, type StarName } from "./simulate/neutronstar";
import { STAGE, VIEW_FRAME } from "./stage";

type Kind = "mass" | "length" | "radius" | "speed" | "count";
/** The units, smallest first: from what on each is used, its size, and its name's key. */
const UNITS: Record<Kind, readonly (readonly [number, number, string])[]> = {
  mass: [
    [0, 1e-3, "g"],
    [1, 1, "kg"],
    [1e3, 1e3, "t"],
    [1e9, 1e9, "mt"],
    [1e12, 1e12, "bt"],
  ],
  length: [
    [0, 0.01, "cm"],
    [1, 1, "m"],
  ],
  radius: [[0, 1, "km"]],
  speed: [
    [0, 1, "ms"],
    [1e3, 1e3, "kms"],
  ],
  count: [
    [0, 1, "one"],
    [1e6, 1e6, "million"],
    [1e9, 1e9, "billion"],
  ],
};

/** An amount in its unit, three digits of it unless more are asked for: `split` for a tile, `say` for a sentence. */
export function useAmounts() {
  const { t } = useTranslation();
  const locale = useLocale();
  const split = (kind: Kind, value: number, figuresOf = 3) => {
    const [, size, key] = [...UNITS[kind]].reverse().find(([from]) => value >= from) ?? UNITS[kind][0];
    const shown = Number((value / size).toPrecision(figuresOf));
    const digits = Math.max(0, figuresOf - 1 - Math.floor(Math.log10(shown)));
    return { value: shown, digits, unit: key === "one" ? "" : t(`experiments.neutronstar.units.${key}`) };
  };
  const say = (kind: Kind, value: number, figuresOf?: number) => {
    const { value: shown, unit } = split(kind, value, figuresOf);
    return `${formatSig(shown, locale)}${unit && "\u00a0"}${unit}`;
  };
  return { split, say };
}

/** The first drawing: the frame, the ground both halves stand on, the star's middle and radius, the cube's corner and edge, and
 *  the middle of what stands beside it. */
const SCENE = {
  width: 460,
  height: 300,
  top: 32,
  ground: 200,
  low: 238,
  star: 117,
  r: 62,
  cube: 244,
  edge: 110,
  by: 416,
};
const EARTH_KM = 6371;
const EVEREST_KM = 8.849;

/** What stands beside the cube: its height, m, and from which edge of the cube on. */
const BESIDE = [
  { key: "pea", height: 0.008, from: 0 },
  { key: "apple", height: 0.08, from: 0.14 },
  { key: "person", height: 1.75, from: 1.2 },
  { key: "house", height: 10, from: 17 },
  { key: "tower", height: 330, from: 240 },
] as const;
type Beside = (typeof BESIDE)[number]["key"];

/** The thing beside the cube, `h` high, on the ground at the origin. */
function BesideShape({ name, h }: { name: Beside; h: number }) {
  if (name === "pea" || name === "apple") return <circle cy={-h / 2} r={h / 2} />;
  if (name === "person") {
    return (
      <>
        <circle cy={-0.91 * h} r={0.09 * h} />
        <rect x={-0.13 * h} y={-0.8 * h} width={0.26 * h} height={0.8 * h} rx={0.06 * h} />
      </>
    );
  }
  if (name === "house") {
    return <path d={`M${-0.4 * h},0 V${-0.6 * h} L0,${-h} L${0.4 * h},${-0.6 * h} V0 Z`} />;
  }
  return (
    <path
      d={`M${-0.19 * h},0 Q${-0.04 * h},${-0.4 * h} 0,${-h} Q${0.04 * h},${-0.4 * h} ${0.19 * h},0 H${0.1 * h} Q0,${-0.2 * h} ${-0.1 * h},0 Z`}
    />
  );
}

/** The star, always drawn as large, on the ground of the earth, which is to the same scale; and Mount Everest, once it shows. */
function StarHalf({ star, stands, colours }: { star: Star; stands: boolean; colours: readonly [string, string] }) {
  const { t } = useTranslation();
  const word = (key: string) => t(`experiments.neutronstar.scene.${key}`);
  const scale = SCENE.r / star.radius_km;
  const earth = Math.max(1.5, EARTH_KM * scale);
  const peak = EVEREST_KM * scale;
  const wide = earth > 18;
  return (
    <>
      {peak >= 4 && (
        <path
          d={`M${50 - 1.1 * peak},${SCENE.ground} L50,${SCENE.ground - peak} L${50 + 1.1 * peak},${SCENE.ground} Z`}
          className="fill-current"
          fillOpacity={0.45}
        />
      )}
      <circle cx={SCENE.star} cy={SCENE.ground + earth} r={earth} fill={colours[1]} fillOpacity={wide ? 0.35 : 1} />
      <circle
        cx={SCENE.star}
        cy={SCENE.ground - SCENE.r}
        r={SCENE.r}
        fill={stands ? colours[0] : "none"}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray={stands ? undefined : "5 4"}
      />
      <text
        x={wide ? SCENE.star : SCENE.star + earth + 8}
        y={228}
        fontSize={13}
        textAnchor={wide ? "middle" : "start"}
        className="fill-current"
      >
        {word(peak >= 4 ? "everest" : "earth")}
      </text>
    </>
  );
}

/** A cube of granite as heavy as the spoonful, and beside it a thing one knows, to the same scale. */
function CubeHalf({ edge, colour }: { edge: number; colour: string }) {
  const { t } = useTranslation();
  const beside = [...BESIDE].reverse().find(({ from }) => edge >= from) ?? BESIDE[0];
  const [left, right, top, e] = [SCENE.cube, SCENE.cube + SCENE.edge, SCENE.ground - SCENE.edge, 22];
  return (
    <>
      <line x1={236} y1={SCENE.ground} x2={452} y2={SCENE.ground} stroke="currentColor" />
      <g className="fill-current" stroke="currentColor" strokeLinejoin="round">
        <rect x={left} y={top} width={SCENE.edge} height={SCENE.edge} fillOpacity={0.35} />
        <path d={`M${left},${top} l${e},${-e} H${right + e} L${right},${top} Z`} fillOpacity={0.15} />
        <path d={`M${right},${top} l${e},${-e} V${SCENE.ground - e} L${right},${SCENE.ground} Z`} fillOpacity={0.55} />
      </g>
      <g transform={`translate(${SCENE.by},${SCENE.ground})`} fill={colour}>
        <BesideShape name={beside.key} h={(beside.height / edge) * SCENE.edge} />
      </g>
      <text x={452} y={228} fontSize={13} textAnchor="end" className="fill-current">
        {t(`experiments.neutronstar.scene.${beside.key}`)}
      </text>
    </>
  );
}

/** The star on the left, the cube on the right, and below them what the spoonful weighs. */
export function SpoonView({ star }: { star: Star }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { say } = useAmounts();
  const clip = useId().replace(/:/g, "");
  const { standing } = figures(star);
  const word = (key: string, value: string) => t(`experiments.neutronstar.scene.${key}`, { value });
  const half = (x: number, text: string): ReactNode => (
    <text x={x} y={21} fontSize={13} textAnchor="middle" className="fill-current">
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.neutronstar.view_spoon")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <clipPath id={clip}>
        <rect x={8} y={SCENE.top} width={218} height={SCENE.low - SCENE.top} />
      </clipPath>
      {half(SCENE.star, word("radius", say("radius", star.radius_km, 4)))}
      <g clipPath={`url(#${clip})`}>
        <StarHalf star={star} stands={standing !== null} colours={[hue(1), hue(0)]} />
      </g>
      {standing && half(343, word("cube", say("length", standing.cube_m)))}
      {standing && <CubeHalf edge={standing.cube_m} colour={hue(2)} />}
      <line x1={8} y1={246} x2={452} y2={246} stroke="currentColor" strokeOpacity={0.4} />
      <g className="fill-current">
        <ellipse cx={36} cy={274} rx={17} ry={10} />
        <path d="M50,272 L98,266 q5,0 5,4 q0,4 -5,4 L50,277 Z" />
      </g>
      <text x={282} y={281} fontSize={20} fontWeight={600} textAnchor="middle" className="fill-current">
        {standing ? word("weighs", say("mass", standing.spoon_kg)) : t("experiments.neutronstar.scene.falls")}
      </text>
    </svg>
  );
}

/** The second drawing: the frame, the plot's box, and what it spans upwards, kg. */
const PLOT = { width: 420, height: 262, left: 84, right: 408, top: 14, low: 212, least: 1e-5, most: 1e14 };
const ALONG = [10, 1000, 100_000];
const UP = [1, 1e3, 1e6, 1e9, 1e12];
/** Where each star's name stands from its point. The heaviest stands on the typical one's, so one name serves both. */
const NAMES: { star: StarName; name: string; dx: number; dy: number; anchor: "start" | "end" }[] = [
  { star: "sun", name: "sun", dx: -8, dy: 13, anchor: "end" },
  { star: "sirius", name: "sirius", dx: 9, dy: -4, anchor: "start" },
  { star: "typical", name: "neutron", dx: 6, dy: -11, anchor: "start" },
  { star: "heavy", name: "", dx: 0, dy: 0, anchor: "start" },
];

const share = (value: number, from: number, to: number) => Math.log(value / from) / Math.log(to / from);
const across = (km: number) => PLOT.left + share(km, ...RADIUS_KM) * (PLOT.right - PLOT.left);
const upwards = (kg: number) => PLOT.low - share(kg, PLOT.least, PLOT.most) * (PLOT.low - PLOT.top);

/** What a teaspoon weighs over the star's radius, both by tens: the line of the reader's mass, measured stars, and a nucleus. */
export function SpoonChart({ star }: { star: Star }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { say } = useAmounts();
  const word = (key: string) => t(`experiments.neutronstar.chart.${key}`);
  const shown = figures(star);
  const spoon = (at: Star) => figures(at).standing?.spoon_kg;
  const ends = [Math.max(RADIUS_KM[0], shown.limit_km * 1.001), RADIUS_KM[1]].map((radius_km) => {
    const kg = spoon({ ...star, radius_km }) ?? PLOT.most;
    return `${across(radius_km).toFixed(1)},${upwards(kg).toFixed(1)}`;
  });
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.neutronstar.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {UP.map((kg) => (
        <g key={kg}>
          <line
            x1={PLOT.left}
            y1={upwards(kg)}
            x2={PLOT.right}
            y2={upwards(kg)}
            stroke="currentColor"
            strokeOpacity={kg === 1e12 ? 0 : 0.2}
          />
          <text x={PLOT.left - 6} y={upwards(kg) + 4} fontSize={11.5} textAnchor="end" className="fill-current">
            {say("mass", kg)}
          </text>
        </g>
      ))}
      {ALONG.map((km) => (
        <g key={km}>
          <line x1={across(km)} y1={PLOT.low} x2={across(km)} y2={PLOT.low + 5} stroke="currentColor" />
          <text x={across(km)} y={PLOT.low + 18} fontSize={11.5} textAnchor="middle" className="fill-current">
            {say("radius", km)}
          </text>
        </g>
      ))}
      <path d={`M${PLOT.left},${PLOT.top} V${PLOT.low} H${PLOT.right}`} fill="none" stroke="currentColor" />
      <line
        x1={PLOT.left}
        y1={upwards(NUCLEAR_SPOON_KG)}
        x2={PLOT.right}
        y2={upwards(NUCLEAR_SPOON_KG)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="6 4"
      />
      <text x={PLOT.right} y={upwards(NUCLEAR_SPOON_KG) + 14} fontSize={11.5} textAnchor="end" className="fill-current">
        {word("nucleus")}
      </text>
      <polyline points={ends.join(" ")} fill="none" stroke={hue(1)} strokeWidth={2.5} />
      {NAMES.map(({ star: key, name, dx, dy, anchor }) => {
        const [x, y] = [across(STARS[key].radius_km), upwards(spoon(STARS[key]) ?? PLOT.most)];
        return (
          <g key={key}>
            <circle cx={x} cy={y} r={3.5} className="fill-current" />
            {name && (
              <text x={x + dx} y={y + dy} fontSize={11.5} textAnchor={anchor} className="fill-current">
                {word(name)}
              </text>
            )}
          </g>
        );
      })}
      {shown.standing && (
        <circle
          cx={across(star.radius_km)}
          cy={upwards(shown.standing.spoon_kg)}
          r={6.5}
          fill={hue(1)}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      )}
      <text x={(PLOT.left + PLOT.right) / 2} y={252} fontSize={11.5} textAnchor="middle" className="fill-current">
        {word("axis")}
      </text>
    </svg>
  );
}
