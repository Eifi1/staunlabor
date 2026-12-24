/**
 * The drawings of the lamp that takes all colours: `SceneView`, `LightView`, `TwinView`.
 *
 * Apart from `sodium-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `sodium-sections.tsx` the text below it, and this
 * file the drawings. Every colour of a thing is the port's (`simulate/sodium.ts`); only the
 * room's shade behind the things is the drawing's.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { css, linearRgb, matching, onScreen, WAVELENGTHS_NM } from "./simulate/colour";
import { lines, reflectance, screen, THINGS, type Eye, type Light, type Look, type Thing } from "./simulate/sodium";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units. */
const SCENE = { width: 560, height: 300, table: 224 };
/** A shirt hung by its shoulders, 120 wide, from its own top left corner. */
const SHIRT = "M40,0Q60,14 80,0L120,24L106,54L92,46V130H28V46L14,54L0,24Z";
const INK = "rgb(0 0 0 / 0.55)";

type Inks = Record<Thing, string>;

const inksOf = (light: Light, eye: Eye): Inks =>
  Object.fromEntries(THINGS.map((thing) => [thing, css(screen(light, thing, eye))])) as Inks;

/** The room in one lamp's light. */
function Room({ inks }: { inks: Inks }) {
  const { width, height, table } = SCENE;
  return (
    <>
      <rect width={width} height={height} fill={inks.white} />
      <rect width={width} height={table} fill="black" fillOpacity={0.5} />
      <ellipse cx={width / 2} cy={40} rx={190} ry={120} fill={inks.white} fillOpacity={0.14} />
      <ellipse cx={width / 2} cy={40} rx={95} ry={70} fill={inks.white} fillOpacity={0.2} />
      <path d={`M${width / 2},0V16M${width / 2 - 36},42L${width / 2 - 14},16h28l22,26z`} stroke={INK} fill={INK} />
      <ellipse cx={width / 2} cy={42} rx={30} ry={10} fill={inks.white} />
      <path d="M0,54Q90,70 200,64M360,64Q470,70 560,54" fill="none" stroke={INK} strokeWidth={2} />
      <g stroke={INK}>
        <path d={SHIRT} transform="translate(48 60)" fill={inks.red} data-part="red" />
        <path d={SHIRT} transform="translate(392 60)" fill={inks.green} data-part="green" />
      </g>
      <g fill="black" fillOpacity={0.22}>
        <ellipse cx={204} cy={264} rx={46} ry={8} />
        <ellipse cx={280} cy={270} rx={34} ry={6} />
        <ellipse cx={346} cy={272} rx={32} ry={6} />
        <ellipse cx={424} cy={270} rx={56} ry={7} />
      </g>
      <g stroke={INK}>
        <path
          d="M178,150h52l-6,28q28,20 22,54q-4,30 -16,32h-52q-12,-2 -16,-32q-6,-34 22,-54zM230,160q38,0 34,34q-4,24 -20,30"
          fill={inks.blue}
          data-part="blue"
        />
        {/* The handle's inside shows the wall behind it. */}
        <path d="M229,172q24,-2 22,20q-2,14 -9,18q-4,-16 -16,-28z" fill={inks.white} />
        <path d="M229,172q24,-2 22,20q-2,14 -9,18q-4,-16 -16,-28z" fill="black" fillOpacity={0.5} stroke="none" />
        <path d="M246,250q4,-22 34,-22q30,0 34,20l8,3l-8,4q-6,16 -34,16q-30,0 -34,-21z" fill={inks.yellow} />
        <circle cx={350} cy={242} r={30} fill={inks.orange} data-part="orange" />
        <path d="M388,254q0,-18 28,-16q30,4 58,2q24,0 24,16q-2,18 -34,18q-76,2 -76,-20z" fill={inks.purple} />
      </g>
      <path d="M496,250l14,-10M344,218l10,-8" stroke={INK} strokeWidth={4} strokeLinecap="round" />
    </>
  );
}

/**
 * Two shirts on a line, a jug and fruit on a white cloth, in the chosen lamp's light; with
 * `other`, that light from `border` (0 to 1 of the width) on, side by side for the preview.
 */
export function SceneView({ look, eye, other, border = 0.5 }: { look: Look; eye: Eye; other?: Look; border?: number }) {
  const { t } = useTranslation();
  const clip = useId();
  const { width, height } = SCENE;
  const at = border * width;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.sodium.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Room inks={inksOf(lines(look), eye)} />
      {other && (
        <>
          <clipPath id={clip}>
            <rect x={at} width={width - at} height={height} />
          </clipPath>
          <g clipPath={`url(#${clip})`}>
            <Room inks={inksOf(lines(other), eye)} />
          </g>
          <line x1={at} y1={0} x2={at} y2={height} stroke="white" strokeWidth={3} />
        </>
      )}
    </svg>
  );
}

/** One wavelength's colour, as strong as the screen has it. */
function spectral(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((channel) => channel / top)));
}

const CHART = { width: 320, height: 190, left: 32, right: 308, top: 22, base: 156 };
const FROM_NM = WAVELENGTHS_NM[0];
const TO_NM = WAVELENGTHS_NM[WAVELENGTHS_NM.length - 1];
const chartX = (nm: number) => CHART.left + ((nm - FROM_NM) / (TO_NM - FROM_NM)) * (CHART.right - CHART.left);
const chartY = (share: number) => CHART.base - share * (CHART.base - CHART.top);
/** No line is drawn narrower than this, in the chart's units. */
const THINNEST = 2.6;

/** Each wavelength of a light as a bar, the strongest 1: where it stands, how high, how wide, its colour. */
function barsOf(light: Light, x: (nm: number) => number) {
  const top = Math.max(...light.map(([, strength]) => strength));
  // The bars of a wide lamp touch; a lone line keeps a width one sees.
  const step = light.length > 2 ? x(light[1][0]) - x(light[0][0]) + 0.3 : THINNEST;
  const wide = light.length > 2 ? Math.max(step, 0.6) : step;
  return light.map(([nm, strength]) => ({ nm, high: strength / top, left: x(nm) - wide / 2, wide, ink: spectral(nm) }));
}

/** The lamp's light, pale, the share of it the thing throws back, a line, and what is left of it, strong. */
export function LightView({ look }: { look: Look }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, base, height, width } = CHART;
  const bars = barsOf(lines(look), chartX);
  const curve = WAVELENGTHS_NM.map(
    (nm) => `${chartX(nm).toFixed(1)},${chartY(reflectance(look.thing, nm)).toFixed(1)}`,
  );
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.sodium.view_curve")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g shapeRendering="geometricPrecision">
        {bars.map(({ nm, high, left: x, wide, ink }) => {
          const back = high * reflectance(look.thing, nm);
          return (
            <g key={nm} fill={ink}>
              <rect x={x} y={chartY(high)} width={wide} height={base - chartY(high)} fillOpacity={0.28} />
              <rect x={x} y={chartY(back)} width={wide} height={base - chartY(back)} />
            </g>
          );
        })}
      </g>
      <polyline points={curve.join(" ")} fill="none" stroke="currentColor" strokeWidth={2} />
      <g fontSize={10} className="fill-current">
        <path d={`M${left},${CHART.top}V${base}H${right}`} fill="none" stroke="currentColor" />
        {[0, 0.5, 1].map((share) => (
          <text key={share} x={left - 4} y={chartY(share) + 3} textAnchor="end">
            {formatNumber(100 * share, 0, locale)}
          </text>
        ))}
        {[400, 500, 600, 700].map((nm) => (
          <text key={nm} x={chartX(nm)} y={base + 13} textAnchor="middle">
            {nm}
          </text>
        ))}
        <text x={4} y={12}>
          {t("experiments.sodium.curve.up")}
        </text>
        <text x={right} y={height - 6} textAnchor="end">
          {t("experiments.sodium.curve.along")}
        </text>
      </g>
    </svg>
  );
}

const TWIN = { width: 360, height: 236, half: 180 };
const PAIR = ["sodium", "twin"] as const;

/** The trick: the two lamps' one yellow, the wavelengths it is made of, and what it does to two shirts. */
export function TwinView({ start }: { start: Look }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.sodium.sweet.${key}`);
  const x = (nm: number) => 20 + ((nm - 500) / 180) * 140;
  return (
    <svg
      viewBox={`0 0 ${TWIN.width} ${TWIN.height}`}
      role="img"
      aria-label={t("experiments.sodium.view_twin")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {PAIR.map((lamp, k) => {
        const light = lines({ ...start, lamp });
        const inks = inksOf(light, "camera");
        return (
          <g key={lamp} transform={`translate(${k * TWIN.half} 0)`}>
            <text x={90} y={17} fontSize={12} textAnchor="middle" className="fill-current">
              {w(k === 0 ? "left" : "right")}
            </text>
            <rect x={20} y={26} width={140} height={34} rx={4} fill={inks.white} />
            <g>
              {barsOf(light, x).map(({ nm, high, left, wide, ink }) => (
                <rect key={nm} x={left} y={112 - 40 * high} width={wide} height={40 * high} fill={ink} />
              ))}
              <line x1={20} y1={112} x2={160} y2={112} stroke="currentColor" />
              {[550, 640].map((nm) => (
                <text key={nm} x={x(nm)} y={124} fontSize={10} textAnchor="middle" className="fill-current">
                  {nm}
                </text>
              ))}
            </g>
            <rect x={6} y={132} width={168} height={98} rx={4} fill="rgb(18 18 22)" />
            <path d={SHIRT} transform="translate(14 140) scale(0.6)" fill={inks.red} />
            <path d={SHIRT} transform="translate(94 140) scale(0.6)" fill={inks.green} />
          </g>
        );
      })}
    </svg>
  );
}
