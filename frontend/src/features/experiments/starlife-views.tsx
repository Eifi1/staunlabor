/**
 * The drawings of the page on how long stars live: `ClusterView`, `LifeChart`, `FuelView`.
 *
 * Apart from `starlife-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `starlife-sections.tsx` the text below it, and this
 * file the drawings. Every place drawn is the port's (`simulate/starlife.ts`), a star's
 * colour the glowing body's (`simulate/glow.ts`); how many stars the cluster has, and that
 * they are spread evenly, is the picture's.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css } from "./simulate/colour";
import { screen } from "./simulate/glow";
import {
  COMPUTED,
  lifetimeMyr,
  luminositySun,
  radiusSun,
  temperatureK,
  type Setup,
  type StarlifeFigures,
} from "./simulate/starlife";
import { STAGE, VIEW_FRAME } from "./stage";

/** The page's lightest and heaviest star, suns: the slider's ends and the cluster's. */
export const MASSES = { least: 0.1, most: 40 } as const;

/** The map is a night sky in the light appearance too: the stars' colours are seen in the dark. */
const DARK = "rgb(12 12 18)";
const PALE = "rgb(214 214 224)";
const GOLD = "rgb(255 206 92)";

/** The map in its own units, and its ends: K from left to right, brightness from the bottom up. */
const MAP = { width: 560, height: 298, left: 62, right: 540, top: 30, base: 248 };
const KELVIN = { left: 45_000, right: 2500 } as const;
const LIGHT = { base: 1e-4, top: 1e6 } as const;

/** Where `v` lies between `from` and `to` on a logarithmic scale, 0 to 1. */
const share = (v: number, from: number, to: number) => Math.log(v / from) / Math.log(to / from);
const mapX = (tK: number) => MAP.left + share(tK, KELVIN.left, KELVIN.right) * (MAP.right - MAP.left);
const mapY = (light: number) => MAP.base - share(light, LIGHT.base, LIGHT.top) * (MAP.base - MAP.top);

/** The glowing body's colour is reckoned up to 20 000 K; hotter ones look the same. */
const HOTTEST_K = 20_000;

/** A star on the map: its place, its colour, and a size that grows with its radius, not in scale. */
function placed(mass: number) {
  const tK = temperatureK(mass);
  return {
    mass,
    lasts: lifetimeMyr(mass),
    x: mapX(tK),
    y: mapY(luminositySun(mass)),
    r: 2.6 * radiusSun(mass) ** 0.3,
    colour: css(screen({ temperature_k: Math.min(tK, HOTTEST_K), law: "planck" })),
  };
}

const STARS = 56;
/** The cluster: as many light stars as heavy ones, evenly from the lightest to the heaviest. */
const CLUSTER = Array.from({ length: STARS }, (_, k) =>
  placed(MASSES.least * (MASSES.most / MASSES.least) ** (k / (STARS - 1))),
);

/** The map's scales and their names. */
function MapAxes() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <g fontSize={15} fill={PALE}>
      <path d={`M${MAP.left},${MAP.top}V${MAP.base}H${MAP.right}`} fill="none" stroke={PALE} strokeOpacity={0.6} />
      {[40_000, 20_000, 10_000, 5000, 3000].map((tK) => (
        <text key={tK} x={mapX(tK)} y={MAP.base + 17} textAnchor="middle">
          {formatNumber(tK, 0, locale)}
        </text>
      ))}
      {[0.01, 1, 100, 10_000].map((light) => (
        <text key={light} x={MAP.left - 6} y={mapY(light) + 5} textAnchor="end">
          {formatSig(light, locale)}
        </text>
      ))}
      <text x={8} y={17}>
        {t("experiments.starlife.map.up")}
      </text>
      <text x={(MAP.left + MAP.right) / 2} y={MAP.height - 9} textAnchor="middle">
        {t("experiments.starlife.map.along")}
      </text>
    </g>
  );
}

/**
 * The cluster on the astronomers' map, bright ones up, hot ones left: every star in the
 * colour of its surface, a burnt-out one an empty ring where it stood; the reader's star with
 * a ring and its name, the heaviest one still burning in a dashed ring.
 */
export function ClusterView({ setup, shown, age }: { setup: Setup; shown: StarlifeFigures; age: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const m = (key: string, o?: Record<string, string>) => t(`experiments.starlife.map.${key}`, o);
  const own = placed(setup.mass_sun);
  const last = placed(Math.min(MASSES.most, shown.turnoff_sun));
  // The line of stars falls to the right: under it on the left there is room for a name, and
  // over it on the right for a star too near the left edge, but clear of the scale's name.
  const name = own.x < 190 ? { x: own.x + 13, y: Math.max(33, own.y - 6) } : { x: own.x - 11, y: own.y + 16 };
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.starlife.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={MAP.width} height={MAP.height} rx={8} fill={DARK} />
      <MapAxes />
      {CLUSTER.map((star) =>
        star.lasts > setup.age_myr ? (
          <circle key={star.mass} cx={star.x} cy={star.y} r={star.r} fill={star.colour} data-part="burning" />
        ) : (
          <circle
            key={star.mass}
            cx={star.x}
            cy={star.y}
            r={star.r}
            fill="none"
            stroke={PALE}
            strokeOpacity={0.4}
            data-part="burnt"
          />
        ),
      )}
      <circle cx={last.x} cy={last.y} r={last.r + 6} fill="none" stroke={GOLD} strokeWidth={2} strokeDasharray="4 3" />
      <circle cx={own.x} cy={own.y} r={own.r} fill={shown.burning ? own.colour : DARK} />
      <circle cx={own.x} cy={own.y} r={own.r + 3} fill="none" stroke={PALE} strokeWidth={2} />
      <g fontSize={15} fill={PALE}>
        <text {...name} textAnchor={own.x < 190 ? "start" : "end"}>
          {m("own")}
        </text>
        <text x={MAP.right - 4} y={50} textAnchor="end">
          {age}
        </text>
        <text x={MAP.right - 4} y={71} textAnchor="end" fill={GOLD}>
          {m("last", { mass: formatNumber(shown.turnoff_sun, 1, locale) })}
        </text>
      </g>
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 190, left: 48, right: 308, base: 158, top: 24 };
const chartX = (v: number, from: number, to: number) => CHART.left + share(v, from, to) * (CHART.right - CHART.left);
const chartY = (v: number, from: number, to: number) => CHART.base - share(v, from, to) * (CHART.base - CHART.top);
const points = (at: readonly (readonly [number, number])[]) =>
  at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const RULE_HUE = 0;
const AGE_HUE = 1;
const BURN_HUE = 3;

/** A chart's two scales, their numbers and names, in the text's ink. */
function ChartAxes({
  xs,
  ys,
  x,
  y,
  up,
  along,
}: {
  xs: readonly number[];
  ys: readonly number[];
  x: (v: number) => number;
  y: (v: number) => number;
  up: string;
  along: string;
}) {
  const locale = useLocale();
  return (
    <g fontSize={9} className="fill-current">
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {xs.map((v) => (
        <text key={v} x={x(v)} y={CHART.base + 11} textAnchor="middle">
          {formatSig(v, locale)}
        </text>
      ))}
      {ys.map((v) => (
        <text key={v} x={CHART.left - 4} y={y(v) + 3} textAnchor="end">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <text x={4} y={11}>
        {up}
      </text>
      <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
        {along}
      </text>
    </g>
  );
}

const LIVES = { base: 0.5, top: 2e6 } as const;
const RULE = Array.from({ length: 121 }, (_, k) => MASSES.least * (MASSES.most / MASSES.least) ** (k / 120));

/**
 * How long a star lasts over its mass, both scales in powers of ten: the rule as a line, the
 * calculated stars as rings, the cluster's age dashed, the reader's star a full dot.
 */
export function LifeChart({ setup, shown }: { setup: Setup; shown: StarlifeFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.starlife.chart.${key}`);
  const x = (mass: number) => chartX(mass, MASSES.least, MASSES.most);
  const y = (myr: number) => chartY(myr, LIVES.base, LIVES.top);
  const age = y(setup.age_myr);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.starlife.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={age} x2={CHART.right} y2={age} stroke={hue(AGE_HUE)} strokeDasharray="5 3" />
      <polyline
        points={points(RULE.map((mass) => [x(mass), y(lifetimeMyr(mass))]))}
        fill="none"
        stroke={hue(RULE_HUE)}
        strokeWidth={2}
      />
      {COMPUTED.filter(([mass]) => mass <= MASSES.most).map(([mass, myr]) => (
        <circle key={mass} cx={x(mass)} cy={y(myr)} r={2.4} fill="none" stroke="currentColor" />
      ))}
      <circle cx={x(setup.mass_sun)} cy={y(shown.lifetime_myr)} r={4.5} fill={hue(RULE_HUE)} />
      <ChartAxes xs={[0.1, 1, 10, 40]} ys={[1, 100, 10_000, 1_000_000]} x={x} y={y} up={c("up")} along={c("along")} />
      {/* Over its line in a young cluster, where the axis is close below; under it later, where the rule's line is close above. */}
      <text x={CHART.left + 5} y={setup.age_myr < 30 ? age - 4 : age + 10} fontSize={9} className="fill-current">
        {c("age")}
      </text>
    </svg>
  );
}

const FUEL = { least: 1, most: 20, top: 1e5, star: 10 } as const;
const HEAVY = Array.from({ length: 81 }, (_, k) => FUEL.most ** (k / 80));

/**
 * Why the big one loses: its fuel grows as its mass, what it burns far more steeply, both in
 * the Sun's. At ten suns the gap between the two is how many times sooner it is empty.
 */
export function FuelView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f = (key: string) => t(`experiments.starlife.fuel.${key}`);
  const x = (mass: number) => chartX(mass, FUEL.least, FUEL.most);
  const y = (times: number) => chartY(times, 1, FUEL.top);
  const burns = luminositySun(FUEL.star);
  const at = x(FUEL.star);
  const times = (n: number) => `${formatSig(n, locale, 2)}×`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.starlife.view_fuel")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fill="none" strokeWidth={2}>
        <polyline points={points(HEAVY.map((mass) => [x(mass), y(mass)]))} stroke={hue(RULE_HUE)} />
        <polyline points={points(HEAVY.map((mass) => [x(mass), y(luminositySun(mass))]))} stroke={hue(BURN_HUE)} />
      </g>
      <line x1={at} y1={y(FUEL.star)} x2={at} y2={y(burns)} stroke="currentColor" strokeDasharray="3 2" />
      <circle cx={at} cy={y(FUEL.star)} r={4} fill={hue(RULE_HUE)} />
      <circle cx={at} cy={y(burns)} r={4} fill={hue(BURN_HUE)} />
      <ChartAxes xs={[1, 2, 5, 10, 20]} ys={[1, 100, 10_000]} x={x} y={y} up={f("up")} along={f("along")} />
      <g fontSize={9} className="fill-current">
        <text x={at - 8} y={y(FUEL.star) - 6} textAnchor="end">
          {`${f("fuel")} ${times(FUEL.star)}`}
        </text>
        <text x={at - 8} y={y(burns) - 4} textAnchor="end">
          {`${f("burns")} ${times(burns)}`}
        </text>
        <text x={at + 5} y={(y(burns) + y(FUEL.star)) / 2 + 3}>
          {times(burns / FUEL.star)}
        </text>
      </g>
    </svg>
  );
}
