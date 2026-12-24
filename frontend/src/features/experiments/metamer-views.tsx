/**
 * The drawings of yellow without yellow: `SceneView`, `SpectraView`, `ConesView`, `GamutView`.
 *
 * Apart from `metamer-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `metamer-sections.tsx` the text below it, and this file the drawings. The colours of both halves are the
 * port's (`simulate/metamer.ts`), as near as the reader's own screen comes to them.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { css, linearRgb, matching, onScreen, WAVELENGTHS_NM } from "./simulate/colour";
import {
  chromaticity,
  cones,
  EYES,
  figures,
  LAMPS,
  LAMPS_NM,
  ORDINARY_XY,
  THINGS,
  wantedLight,
  type Eye,
  type MetamerFigures,
  type Setup,
  type Target,
} from "./simulate/metamer";
import { STAGE, VIEW_FRAME } from "./stage";

const inkOf = (xyz: readonly number[]) => css(onScreen(linearRgb(xyz)));

/** A light's colour with its strongest channel at `level`: a lamp's glow, a wavelength in the spectrum. */
function glow(xyz: readonly number[], level = 1): string {
  const rgb = linearRgb(xyz);
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((channel) => (level * channel) / top)));
}

const SCENE = { width: 560, height: 290, middle: 280, thing: 138 };
/** What is matched, drawn round its middle. */
const SHAPES: Record<Target, string> = {
  yellow:
    "M-118,0C-104,-8 -100,-22 -88,-40C-60,-84 60,-84 88,-40C100,-22 104,-8 118,0C104,8 100,22 88,40C60,84 -60,84 -88,40C-100,22 -104,8 -118,0Z",
  orange: "M-82,0A82,82 0 1 1 82,0A82,82 0 1 1 -82,0Z",
  blue: "M-34,-84H34L26,-52C74,-30 84,10 62,52L44,84H-44L-62,52C-84,10 -74,-30 -26,-52Z",
  white: "M-92,-80H92V80H-92Z",
  pure: "M-78,0A78,78 0 1 1 78,0A78,78 0 1 1 -78,0Z",
};
const GLASS = { x: 466, y: 182, r: 46 };
const BACK = "rgb(43 45 49)";
const PALE = "rgb(232 232 236)";

/** The screen's three lamps under a magnifying glass, each as bright as its level. */
function Magnifier({ levels }: { levels: readonly number[] }) {
  const clip = useId();
  const { x, y, r } = GLASS;
  return (
    <g>
      <path d={`M${x - r + 3},${y - 16}L352,152`} stroke={PALE} strokeWidth={1.5} fill="none" />
      <circle cx={347} cy={150} r={5} fill="none" stroke={PALE} strokeWidth={1.5} />
      <clipPath id={clip}>
        <circle cx={x} cy={y} r={r} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={x - r} y={y - r} width={2 * r} height={2 * r} fill="black" />
        {levels.map((level, k) => (
          <rect
            key={k}
            x={x - 38 + 27 * k}
            y={y - r}
            width={22}
            height={2 * r}
            fill={glow(LAMPS[k], level)}
            data-lamp={k}
          />
        ))}
      </g>
      <circle cx={x} cy={y} r={r} fill="none" stroke={PALE} strokeWidth={3} />
    </g>
  );
}

/** The thing, its left half in daylight, its right half on the screen: one thing as soon as the two lights are alike. */
export function SceneView({ setup, shown }: { setup: Setup; shown: MetamerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const clip = useId();
  const { width, height, middle, thing } = SCENE;
  const nm = formatNumber(setup.nm, 0, locale);
  const halves = [
    { key: "wanted", x: 0, ink: inkOf(shown.wanted_xyz) },
    { key: "mixed", x: middle, ink: inkOf(shown.mixed_xyz) },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.metamer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={width} height={height} fill={BACK} />
      {/* The screen, cut open where the two halves meet. */}
      <path d={`M${middle},30H544V246H${middle}`} fill="none" stroke="rgb(120 124 132)" strokeWidth={8} />
      <path d="M392,250h40l10,26h-60z" fill="rgb(120 124 132)" />
      {halves.map(({ key, x, ink }) => (
        <g key={key}>
          <clipPath id={`${clip}${key}`}>
            <rect x={x} width={middle} height={height} />
          </clipPath>
          <g clipPath={`url(#${clip}${key})`}>
            <path d={SHAPES[setup.target]} transform={`translate(${middle} ${thing})`} fill={ink} data-half={key} />
          </g>
        </g>
      ))}
      <Magnifier levels={[setup.red, setup.green, setup.blue]} />
      <g fontSize={14} textAnchor="middle" fill={PALE}>
        <text x={140} y={20}>
          {t(`experiments.metamer.scene.${setup.target}`, { nm })}
        </text>
        <text x={412} y={20}>
          {t("experiments.metamer.scene.screen")}
        </text>
      </g>
    </svg>
  );
}

const SPECTRA = { width: 360, height: 256, left: 16, right: 348, rows: [114, 222], tall: 70 };
const FROM = WAVELENGTHS_NM[0];
const TO = WAVELENGTHS_NM[WAVELENGTHS_NM.length - 1];
const alongX = (nm: number) => SPECTRA.left + ((nm - FROM) / (TO - FROM)) * (SPECTRA.right - SPECTRA.left);
const CONE_NAMES = ["L", "M", "S"] as const;
const CONE_INKS = ["rgb(209 73 91)", "rgb(58 143 90)", "rgb(74 123 208)"];
/** Each kind of cone's sensitivity over the wavelength, its greatest 1. */
const SENSITIVE = [0, 1, 2].map((k) => {
  const all = WAVELENGTHS_NM.map((nm) => cones(matching(nm))[k]);
  const top = Math.max(...all);
  return { peak: WAVELENGTHS_NM[all.indexOf(top)], shares: all.map((v) => v / top) };
});

/** The wavelengths of the two lights, one over the other, and the sensitivities of the cones this eye has. */
export function SpectraView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, left, right, rows, tall } = SPECTRA;
  const light = wantedLight(setup);
  const top = Math.max(...light.map(([, strength]) => strength));
  // The bars of daylight touch; a lone line keeps a width one sees.
  const wide = light.length > 1 ? alongX(light[1][0]) - alongX(light[0][0]) + 0.3 : 4;
  const lamps = [setup.red, setup.green, setup.blue].map((level, k) => ({ nm: LAMPS_NM[k], high: level, wide: 4 }));
  const bars = [light.map(([nm, strength]) => ({ nm, high: strength / top, wide })), lamps];
  const names = [
    t(`experiments.metamer.scene.${setup.target}`, { nm: formatNumber(setup.nm, 0, locale) }),
    t("experiments.metamer.scene.screen"),
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.metamer.view_spectra")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map((base, row) => (
        <g key={base}>
          {bars[row].map(({ nm, high, wide: w }) => (
            <rect
              key={nm}
              x={alongX(nm) - w / 2}
              y={base - tall * high}
              width={w}
              height={tall * high}
              fill={glow(matching(nm))}
            />
          ))}
          {EYES[setup.eye].map((k) => (
            <g key={k} fill="none" stroke={CONE_INKS[k]} strokeWidth={1.8}>
              <polyline
                points={SENSITIVE[k].shares
                  .map((v, i) => `${alongX(WAVELENGTHS_NM[i]).toFixed(1)},${(base - tall * v).toFixed(1)}`)
                  .join(" ")}
              />
              <text
                x={alongX(SENSITIVE[k].peak) + [7, -7, 0][k]}
                y={base - tall - 3}
                fontSize={11}
                fill={CONE_INKS[k]}
                stroke="none"
                textAnchor="middle"
              >
                {CONE_NAMES[k]}
              </text>
            </g>
          ))}
          <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
          <text x={left} y={base - tall - 20} fontSize={12} className="fill-current">
            {names[row]}
          </text>
        </g>
      ))}
      <g fontSize={10} textAnchor="middle" className="fill-current">
        {[400, 500, 600, 700].map((nm) => (
          <text key={nm} x={alongX(nm)} y={rows[1] + 13}>
            {nm}
          </text>
        ))}
        <text x={right} y={height - 6} textAnchor="end">
          {t("experiments.metamer.spectra.along")}
        </text>
      </g>
    </svg>
  );
}

const CONES = { width: 360, height: 186, base: 146, tall: 112, bar: 36 };

/** What each kind of cone answers to the thing, left, and to the screen, right. */
export function ConesView({ eye, shown }: { eye: Eye; shown: MetamerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { width, height, base, tall, bar } = CONES;
  const pairs = [
    { key: "wanted", answers: shown.wanted, ink: inkOf(shown.wanted_xyz) },
    { key: "mixed", answers: shown.mixed, ink: inkOf(shown.mixed_xyz) },
  ];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.metamer.view_cones")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={16} y1={base} x2={width - 16} y2={base} stroke="currentColor" />
      {CONE_NAMES.map((name, k) => {
        const x = 70 + 110 * k;
        const there = EYES[eye].includes(k);
        return (
          <g key={name} textAnchor="middle" className="fill-current">
            {there ? (
              pairs.map(({ key, answers, ink }, side) => {
                const high = (tall * Math.max(0, answers[k])) / 100;
                const from = x - bar - 2 + side * (bar + 4);
                return (
                  <g key={key}>
                    <rect x={from} y={base - high} width={bar} height={high} fill={ink} stroke="currentColor" />
                    <text x={from + bar / 2} y={base - high - 5} fontSize={11}>
                      {formatNumber(answers[k], 1, locale)}
                    </text>
                  </g>
                );
              })
            ) : (
              <>
                <rect
                  x={x - bar - 2}
                  y={base - 60}
                  width={2 * bar + 4}
                  height={60}
                  fill="none"
                  stroke="currentColor"
                  strokeDasharray="4 4"
                />
                <text x={x} y={base - 26} fontSize={12}>
                  {t("experiments.metamer.cones.missing")}
                </text>
              </>
            )}
            <text x={x} y={base + 16} fontSize={13} fontWeight={600} style={{ fill: CONE_INKS[k] }}>
              {name}
            </text>
            <text x={x} y={base + 31} fontSize={10}>
              {t(`experiments.metamer.cones.${name}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The chart: x from 0 to 0.8, y from 0 to 0.9, 300 px a unit. */
const CHART = { left: 40, bottom: 290, scale: 300, width: 340, height: 312 };
const toChart = ([x, y]: readonly [number, number]): [number, number] => [
  CHART.left + CHART.scale * x,
  CHART.bottom - CHART.scale * y,
];
const pointsOf = (places: readonly (readonly [number, number])[]) => places.map((p) => toChart(p).join(",")).join(" ");
/** The pure colours' edge, every 5 nm from 380 to 700 nm. */
const LOCUS = WAVELENGTHS_NM.filter((nm) => nm <= 700).map((nm) => chromaticity(matching(nm)));
/** The pure colours marked on it, nm, and where each name stands from its point. */
const MARKED: readonly (readonly [number, number, number])[] = [
  [467, 8, 8],
  [500, 8, 4],
  [532, 6, -6],
  [580, 8, -2],
  [630, 8, 4],
];
/** Where each thing's name stands from its point, and which end of it. */
const NAMED: Record<(typeof THINGS)[number], [number, number, "start" | "end"]> = {
  yellow: [-9, 4, "end"],
  orange: [-9, 4, "end"],
  blue: [9, 4, "start"],
  white: [7, -6, "start"],
};
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 3 } as const;
const PLAIN: Omit<Setup, "target"> = { nm: 580, eye: "all", red: 0, green: 0, blue: 0 };

/** The trick: every colour by its place, the pure ones round the edge, and what three lamps can mix within a triangle. */
export function GamutView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const things = THINGS.map((target) => ({ target, xyz: figures({ ...PLAIN, target }).wanted_xyz }));
  const [left, base] = toChart([0, 0]);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.metamer.view_gamut")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path
        d={`M${left},${toChart([0, 0.9])[1]}V${base}H${toChart([0.8, 0])[0]}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <g fontSize={10} className="fill-current">
        {[0, 0.2, 0.4, 0.6, 0.8].map((v) => (
          <g key={v}>
            <text x={toChart([v, 0])[0]} y={base + 14} textAnchor="middle">
              {formatNumber(v, 1, locale)}
            </text>
            <text x={left - 6} y={toChart([0, v])[1] + 4} textAnchor="end">
              {formatNumber(v, 1, locale)}
            </text>
          </g>
        ))}
        <text x={toChart([0.8, 0])[0] + 8} y={base + 4} fontSize={13} fontStyle="italic">
          x
        </text>
        <text x={left - 18} y={toChart([0, 0.9])[1] + 4} fontSize={13} fontStyle="italic">
          y
        </text>
      </g>
      <g fill="none" stroke="currentColor">
        <polygon points={pointsOf(LOCUS)} strokeWidth={1.2} strokeOpacity={0.7} />
        <polygon points={pointsOf(LAMPS.map(chromaticity))} strokeWidth={2} />
        <polygon points={pointsOf(ORDINARY_XY)} strokeWidth={1.5} strokeDasharray="5 3" />
        <path d="M188,26h22" strokeWidth={2} />
        <path d="M188,44h22" strokeWidth={1.5} strokeDasharray="5 3" />
      </g>
      <g fontSize={11} className="fill-current">
        <text x={215} y={30}>
          {t("experiments.metamer.gamut.lasers")}
        </text>
        <text x={215} y={48}>
          {t("experiments.metamer.gamut.ordinary")}
        </text>
      </g>
      {MARKED.map(([nm, dx, dy]) => {
        const [x, y] = toChart(chromaticity(matching(nm)));
        return (
          <g key={nm}>
            <circle cx={x} cy={y} r={3.5} fill={glow(matching(nm))} stroke="currentColor" />
            <text x={x + dx} y={y + dy} fontSize={10} className="fill-current" style={HALO}>
              {`${nm} nm`}
            </text>
          </g>
        );
      })}
      {things.map(({ target, xyz }) => {
        const [x, y] = toChart(chromaticity(xyz));
        const [dx, dy, anchor] = NAMED[target];
        return (
          <g key={target}>
            <circle cx={x} cy={y} r={5} fill={inkOf(xyz)} stroke="currentColor" />
            <text x={x + dx} y={y + dy} fontSize={11} textAnchor={anchor} className="fill-current" style={HALO}>
              {t(`experiments.metamer.play.targets.${target}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
