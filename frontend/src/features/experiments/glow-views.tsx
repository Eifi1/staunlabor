/**
 * The drawings of the glowing body: `SceneView`, `CurveView`, `LeadView`.
 *
 * Apart from `glow-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `glow-sections.tsx` the text
 * below it, and this file the drawings. Every colour and height drawn is the port's
 * (`simulate/glow.ts`, `simulate/colour.ts`); how bright the picture is, is the
 * picture's, since no screen spans a glow's range.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import {
  DRAPER_K,
  figures,
  levels,
  radiance,
  screen,
  VISIBLE_FROM_NM,
  VISIBLE_TO_NM,
  type Glow,
  type GlowFigures,
} from "./simulate/glow";
import { ZERO_C } from "./simulate/thermal";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene is a dark room in the light appearance too: a glow is seen in the dark. */
const DARK = "rgb(12 12 18)";
const PALE = "rgb(214 214 224)";

/** One wavelength's colour, as strong as the screen has it. */
function spectral(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}
const STEP_NM = 5;
const RAINBOW = Array.from({ length: (VISIBLE_TO_NM - VISIBLE_FROM_NM) / STEP_NM }, (_, k) => {
  const nm = VISIBLE_FROM_NM + STEP_NM * (k + 0.5);
  return { nm, colour: spectral(nm) };
});

/** The scene in its own units: the ball, the prism, the light behind it. */
const SCENE = { width: 560, height: 270, left: 262, right: 540, top: 34, base: 206 };
const BALL = { x: 104, y: 120, r: 50 };
const nmX = (nm: number) =>
  SCENE.left + ((nm - VISIBLE_FROM_NM) / (VISIBLE_TO_NM - VISIBLE_FROM_NM)) * (SCENE.right - SCENE.left);

const FAINTEST = figures({ temperature_k: DRAPER_K, law: "planck" }).luminance_cd_m2;
/** How strongly the picture shows a glow, 0 to 1: a fifth at Draper's point, a fifth more
 *  for every tenfold of light, full from there on; nothing under it. */
function shownAt(shown: GlowFigures): number {
  if (shown.stage === "cold") return 0;
  return Math.min(1, 0.2 + 0.2 * Math.log10(shown.luminance_cd_m2 / FAINTEST));
}

/** The light behind the prism: at each wavelength as high as the light is strong, the
 *  strongest visible one full. */
function Fan({ glow, bright }: { glow: Glow; bright: number }) {
  const light = RAINBOW.map(({ nm, colour }) => ({ nm, colour, light: radiance(glow, nm) }));
  const top = Math.max(...light.map((one) => one.light));
  const wide = nmX(VISIBLE_FROM_NM + STEP_NM) - SCENE.left;
  return (
    <g opacity={bright} shapeRendering="crispEdges">
      {light.map((one) => {
        const high = (one.light / top) * (SCENE.base - SCENE.top);
        return (
          <rect
            key={one.nm}
            x={nmX(one.nm) - wide / 2}
            y={SCENE.base - high}
            width={wide + 0.4}
            height={high}
            fill={one.colour}
          />
        );
      })}
    </g>
  );
}

/**
 * The body in a dark room, in the colour its light adds up to, and that light behind a
 * prism. Below Draper's point both are dark: the ball is only an outline.
 */
export function SceneView({ glow, shown }: { glow: Glow; shown: GlowFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) => t(`experiments.glow.scene.${key}`);
  const bright = shownAt(shown);
  const colour = css(screen(glow));
  const whole = (value: number) => formatNumber(value, 0, locale);
  const prism = 214;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.glow.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <radialGradient id="glow-halo">
          <stop offset="45%" stopColor={colour} stopOpacity={0.55} />
          <stop offset="100%" stopColor={colour} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={SCENE.width} height={SCENE.height} rx={8} fill={DARK} />
      <circle cx={BALL.x} cy={BALL.y} r={BALL.r * 1.95} fill="url(#glow-halo)" opacity={bright} />
      <line x1={BALL.x} y1={BALL.y} x2={prism} y2={BALL.y} stroke={colour} strokeWidth={3} opacity={bright * 0.8} />
      <circle cx={BALL.x} cy={BALL.y} r={BALL.r} fill={DARK} stroke={PALE} strokeOpacity={0.5} />
      <circle cx={BALL.x} cy={BALL.y} r={BALL.r} fill={colour} fillOpacity={bright} data-part="body" />
      <path
        d={`M${prism - 17},${BALL.y + 16}h34l-17,-32z`}
        fill={PALE}
        fillOpacity={0.18}
        stroke={PALE}
        strokeLinejoin="round"
      />
      <Fan glow={glow} bright={bright} />
      <line x1={SCENE.left} y1={SCENE.base} x2={SCENE.right} y2={SCENE.base} stroke={PALE} />
      <g fontSize={15} fill={PALE} textAnchor="middle">
        <text x={BALL.x} y={SCENE.height - 40} fontSize={18}>
          {whole(glow.temperature_k)} K
        </text>
        <text x={BALL.x} y={SCENE.height - 18}>
          {whole(glow.temperature_k - ZERO_C)} °C
        </text>
        {[400, 500, 600, 700].map((nm) => (
          <text key={nm} x={nmX(nm)} y={SCENE.base + 17}>
            {nm}
          </text>
        ))}
        <text x={(SCENE.left + SCENE.right) / 2} y={SCENE.height - 18}>
          {s("wave")}
        </text>
        {bright === 0 && (
          <text x={(SCENE.left + SCENE.right) / 2} y={BALL.y + 5}>
            {s("nothing")}
          </text>
        )}
      </g>
    </svg>
  );
}

/** The charts' frame, in its own units. */
const CHART = { width: 320, height: 190, left: 32, right: 308, base: 158, top: 26 };

const points = (at: readonly (readonly [number, number])[]) =>
  at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The whole light's chart spans a tenth of a micrometre to a hundred, nm. */
const WAVES = { from: 100, to: 100_000 };
/** No curve is followed higher than this, its own highest point taken as 1. */
const CEILING = 1.06;
/** The old account's ink; Planck's line is the text's, since the chart hues hold a green. */
const OLD_HUE = 3;

/**
 * All the light over the wavelength, on a logarithmic scale, stretched so that Planck's
 * hill is always as high as the chart; the visible part in its colours. The other
 * account dashed: at long waves the two are one line, towards short ones the old one
 * leaves the picture.
 */
export function CurveView({ glow }: { glow: Glow }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.glow.curve.${key}`);
  const planck: Glow = { ...glow, law: "planck" };
  const old: Glow = { ...glow, law: "old" };
  const peak = figures(planck).peak_nm ?? WAVES.from;
  const top = radiance(planck, peak);
  const x = (nm: number) => CHART.left + (Math.log(nm / WAVES.from) / Math.log(WAVES.to / WAVES.from)) * 276;
  const y = (share: number) => CHART.base - (share / CEILING) * (CHART.base - CHART.top);
  const line = (account: Glow, from: number) => {
    const steps = 140;
    const nms = Array.from({ length: steps + 1 }, (_, k) => from * (WAVES.to / from) ** (k / steps));
    return points(nms.map((nm) => [x(nm), y(radiance(account, nm) / top)]));
  };
  // Where the old account's light, 2ckT/λ⁴, reaches the chart's ceiling.
  const leaves = Math.max(WAVES.from, peak * (radiance(old, peak) / top / CEILING) ** 0.25);
  const wide = x(VISIBLE_FROM_NM + STEP_NM) - x(VISIBLE_FROM_NM);
  const drawn = (law: Glow["law"]) =>
    law === glow.law ? { strokeWidth: 2.4 } : { strokeWidth: 1.4, strokeDasharray: "5 3" };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.glow.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fillOpacity={0.55} shapeRendering="crispEdges">
        {RAINBOW.map(({ nm, colour }) => (
          <rect
            key={nm}
            x={x(nm - STEP_NM / 2)}
            y={CHART.top}
            width={wide}
            height={CHART.base - CHART.top}
            fill={colour}
          />
        ))}
      </g>
      <polyline points={line(old, leaves)} fill="none" stroke={hue(OLD_HUE)} {...drawn("old")} />
      <polyline points={line(planck, WAVES.from)} fill="none" stroke="currentColor" {...drawn("planck")} />
      <g fontSize={9} className="fill-current">
        <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
        <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
        {[100, 1000, 10_000, 100_000].map((nm) => (
          <text key={nm} x={x(nm)} y={CHART.base + 11} textAnchor={nm === WAVES.to ? "end" : "middle"}>
            {formatNumber(nm / 1000, nm < 1000 ? 1 : 0, locale)}
          </text>
        ))}
        <text x={4} y={11}>
          {c("up")}
        </text>
        <text x={(x(VISIBLE_FROM_NM) + x(VISIBLE_TO_NM)) / 2} y={CHART.top - 4} textAnchor="middle">
          {c("visible")}
        </text>
        <text x={CHART.right} y={CHART.height - 7} textAnchor="end">
          {c("along")}
        </text>
      </g>
    </svg>
  );
}

/** The three lights' own inks, one for the light and the dark appearance. */
const INKS = { red: "rgb(218 72 62)", green: "rgb(44 152 82)", blue: "rgb(76 126 238)" };
/** The temperatures the trick's chart spans, K. */
const HEAT = { from: 1000, to: 12_000, steps: 120 };
const TEMPERATURES = Array.from(
  { length: HEAT.steps + 1 },
  (_, k) => HEAT.from * (HEAT.to / HEAT.from) ** (k / HEAT.steps),
);

/**
 * Red, green and blue light over the temperature, the strongest of the three always
 * full: red leads, then for a little while green, then blue. Under it the colour the
 * whole light adds up to. Where green leads, the other two are close under it.
 */
export function LeadView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.glow.lead.${key}`);
  const x = (tK: number) => CHART.left + (Math.log(tK / HEAT.from) / Math.log(HEAT.to / HEAT.from)) * 276;
  const y = (share: number) => CHART.base - share * (CHART.base - CHART.top);
  const at = TEMPERATURES.map((tK) => ({ tK, three: levels({ temperature_k: tK, law: "planck" }) }));
  const leads = at.filter(({ three }) => three[1] === 1);
  const [from, to] = [x(leads[0].tK), x(leads[leads.length - 1].tK)];
  const curve = (which: 0 | 1 | 2) => points(at.map(({ tK, three }) => [x(tK), y(three[which])]));
  const wide = (CHART.right - CHART.left) / HEAT.steps;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height + 8}`}
      role="img"
      aria-label={t("experiments.glow.view_lead")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={from}
        y={CHART.top}
        width={to - from}
        height={CHART.base - CHART.top}
        fill={INKS.green}
        fillOpacity={0.16}
      />
      <g fill="none" strokeWidth={2}>
        <polyline points={curve(0)} stroke={INKS.red} />
        <polyline points={curve(1)} stroke={INKS.green} />
        <polyline points={curve(2)} stroke={INKS.blue} />
      </g>
      {at.slice(0, -1).map(({ tK }) => (
        <rect
          key={tK}
          x={x(tK)}
          y={CHART.base + 2}
          width={wide + 0.3}
          height={9}
          fill={css(screen({ temperature_k: tK, law: "planck" }))}
        />
      ))}
      <g fontSize={9} className="fill-current">
        <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
        <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
        {[0, 0.5, 1].map((share) => (
          <text key={share} x={CHART.left - 4} y={y(share) + 3} textAnchor="end">
            {formatNumber(share * 100, 0, locale)}
          </text>
        ))}
        {[1000, 2000, 5000, 12_000].map((tK) => (
          <text key={tK} x={x(tK)} y={CHART.base + 21} textAnchor={tK === HEAT.to ? "end" : "middle"}>
            {formatNumber(tK, 0, locale)}
          </text>
        ))}
        <text x={4} y={11}>
          {c("up")}
        </text>
        <text x={CHART.right} y={CHART.height + 1} textAnchor="end">
          {c("along")}
        </text>
        <text x={(from + to) / 2} y={CHART.top - 4} textAnchor="middle">
          {c("green_leads")}
        </text>
        <text x={x(1500)} y={y(1) + 12} textAnchor="middle">
          {c("red")}
        </text>
        <text x={x(2700)} y={y(0.52) - 6} textAnchor="end">
          {c("green")}
        </text>
        <text x={x(3300)} y={y(0.2)}>
          {c("blue")}
        </text>
      </g>
    </svg>
  );
}
