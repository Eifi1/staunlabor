/**
 * The drawings of the page `antenna`: `AerialView`, the rod in its wave with the current on it; `ShareChart`, what arrives over
 * the rod's length, bare and with a coil; `RodsView`, the fitting rods of five radios, all to one scale. The page
 * (`antenna-page.tsx`) holds the state and the play, `antenna-sections.tsx` the text. Every number drawn is the port's
 * (`simulate/antenna.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { coilShare, figures, RESONANT_WAVES, share, wavelengthM, WAVES, type Setup } from "./simulate/antenna";
import { STAGE, VIEW_FRAME } from "./stage";

const WAVE_HUE = 1;
const CURRENT_HUE = 2;
const COIL_HUE = 4;

/** What one listens to, and its frequency, MHz: a middle one of each band. */
export const SERVICES = { fm: 100, dab: 200, phone900: 900, phone1800: 1800, wifi: 2442 } as const;
export type Service = keyof typeof SERVICES;
export const SERVICE_NAMES = Object.keys(SERVICES) as Service[];

/** A length in centimetres, a tenth of one below a metre. */
function useCentimetres() {
  const locale = useLocale();
  return (metres: number) => `${formatNumber(100 * metres, metres < 1 ? 1 : 0, locale)}\u00a0cm`;
}

/** The scene in its own units: a wavelength is `along` wide, a current as strong as the fitting rod's `up` high. */
const SCENE = { width: 560, height: 306, middle: 280, along: 340, up: 34, wave: 38, swing: 22, rod: 178, foot: 262 };

/** A round length, 1, 2 or 5 and noughts, for the scale: the longest under a third of the wavelength, m. */
function roundUnder(limit: number): number {
  const ten = 10 ** Math.floor(Math.log10(limit));
  return ([5, 2].find((n) => n * ten <= limit) ?? 1) * ten;
}

/** The radio wave over the whole width, its crest over the rod's middle, and the half of it between two noughts. */
function Wave({ halfM }: { halfM: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const centimetres = useCentimetres();
  const { width, middle, along, wave, swing } = SCENE;
  const line = Array.from({ length: 141 }, (_, i) => {
    const x = (i * width) / 140;
    return `${x},${(wave - swing * Math.cos((2 * Math.PI * (x - middle)) / along)).toFixed(1)}`;
  });
  const [from, to] = [middle - along / 4, middle + along / 4];
  return (
    <>
      <line x1={0} y1={wave} x2={width} y2={wave} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="2 5" />
      <polyline points={line.join(" ")} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={2.5} />
      <path d={`M${from},66 V76 H${to} V66`} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <text x={middle} y={94} fontSize={15} textAnchor="middle" className="fill-current">
        {t("experiments.antenna.scene.half", { cm: centimetres(halfM) })}
      </text>
    </>
  );
}

/** How strongly the current goes to and fro at every place of the rod, as a band around it. */
function Band({ waves, current }: { waves: number; current: number }) {
  const hue = useChartHue();
  const { middle, along, up, rod } = SCENE;
  const edge = (side: number) =>
    Array.from({ length: 121 }, (_, i) => {
      const place = side * (i / 120 - 0.5) * waves;
      const high = current * Math.abs(Math.sin(2 * Math.PI * (waves / 2 - Math.abs(place))));
      return `${(middle + along * place).toFixed(1)},${(rod - side * up * high).toFixed(1)}`;
    });
  return (
    <polygon
      points={[...edge(1), ...edge(-1)].join(" ")}
      fill={hue(CURRENT_HUE)}
      fillOpacity={0.35}
      stroke={hue(CURRENT_HUE)}
      strokeWidth={1.5}
    />
  );
}

/** The rod, cut in the middle, its two leads down to the receiver, and the coil in them where one is at work. */
function Rod({ waves, loaded }: { waves: number; loaded: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { middle, along, rod, foot } = SCENE;
  const half = (waves * along) / 2;
  return (
    <>
      {[-1, 1].map((side) => (
        <g key={side} stroke="currentColor">
          <line x1={middle + 3 * side} y1={rod} x2={middle + half * side} y2={rod} strokeWidth={5} />
          <line x1={middle + 3 * side} y1={rod} x2={middle + 3 * side} y2={foot} strokeWidth={1.5} />
        </g>
      ))}
      {loaded &&
        [0, 1, 2, 3].map((turn) => (
          <ellipse
            key={turn}
            cx={middle}
            cy={foot - 27 + 6 * turn}
            rx={11}
            ry={4}
            fill="none"
            stroke={hue(COIL_HUE)}
            strokeWidth={2.5}
          />
        ))}
      <rect x={middle - 18} y={foot} width={36} height={22} rx={4} className="fill-current" />
      <text x={middle + 24} y={foot + 16} fontSize={15} className="fill-current">
        {t("experiments.antenna.scene.receiver")}
      </text>
    </>
  );
}

/** The rod under its wave, to the wave's scale; a bar at the foot says what that is in centimetres. */
export function AerialView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const centimetres = useCentimetres();
  const f = figures(setup);
  const bar = roundUnder(f.wavelength_m / 3);
  const barWide = (bar / f.wavelength_m) * SCENE.along;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.antenna.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Wave halfM={f.half_m} />
      <Band waves={f.waves} current={f.current} />
      <Rod waves={f.waves} loaded={f.loaded} />
      <path
        d={`M16,272 V282 M16,277 H${16 + barWide} M${16 + barWide},272 V282`}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text x={16} y={299} fontSize={15} className="fill-current">
        {`${Math.round(100 * bar)}\u00a0cm`}
      </text>
      <text x={SCENE.width - 14} y={299} fontSize={15} textAnchor="end" className="fill-current">
        {t("experiments.antenna.scene.rod", { cm: centimetres(setup.length_m) })}
      </text>
    </svg>
  );
}

const CHART = { width: 320, height: 200, left: 38, right: 306, top: 30, base: 158 };

/** What arrives over the rod's length in wavelengths: the bare rod's curve whole, the coil's up to the length that needs none. */
export function ShareChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.antenna.chart.${key}`);
  const { left, right, top, base } = CHART;
  const x = (waves: number) => left + (waves / WAVES[1]) * (right - left);
  const y = (part: number) => base - part * (base - top);
  const curve = (value: (waves: number) => number, to: number) =>
    Array.from({ length: 181 }, (_, i) => WAVES[0] + ((to - WAVES[0]) * i) / 180)
      .map((waves) => `${x(waves).toFixed(1)},${y(value(waves)).toFixed(1)}`)
      .join(" ");
  const f = figures(setup);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.antenna.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {[0, 0.5, 1].map((part) => (
        <text key={part} x={left - 5} y={y(part) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(100 * part, 0, locale)}
        </text>
      ))}
      {[0.5, 1, 1.5].map((waves) => (
        <g key={waves}>
          <line x1={x(waves)} y1={top} x2={x(waves)} y2={base} stroke="currentColor" strokeOpacity={0.3} />
          <text x={x(waves)} y={base + 14} fontSize={10} textAnchor="middle" className="fill-current">
            {formatNumber(waves, 1, locale)}
          </text>
        </g>
      ))}
      <polyline
        points={curve((waves) => coilShare(waves)[0], RESONANT_WAVES)}
        fill="none"
        stroke={hue(COIL_HUE)}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <polyline points={curve(share, WAVES[1])} fill="none" stroke={hue(CURRENT_HUE)} strokeWidth={2} />
      <text x={left + 4} y={y(0.97)} fontSize={10} className="fill-current">
        {c("coil")}
      </text>
      <text x={x(0.6)} y={y(0.6)} fontSize={10} className="fill-current">
        {c("bare")}
      </text>
      <circle
        cx={x(f.waves)}
        cy={y(f.share)}
        r={4.5}
        fill={hue(f.loaded ? COIL_HUE : CURRENT_HUE)}
        stroke="currentColor"
      />
      <text x={6} y={16} fontSize={10} className="fill-current">
        {c("share")}
      </text>
      <text x={right} y={CHART.height - 10} fontSize={10} textAnchor="end" className="fill-current">
        {c("waves")}
      </text>
    </svg>
  );
}

/** The five rods: the longest is `longest` wide, all stand to one scale. */
const RODS = { width: 320, height: 152, left: 108, longest: 150, first: 24, apart: 26 };

/** The fitting rod of each service under the others, to one scale. */
export function RodsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const centimetres = useCentimetres();
  const fits = (service: Service) => RESONANT_WAVES * wavelengthM(SERVICES[service]);
  return (
    <svg
      viewBox={`0 0 ${RODS.width} ${RODS.height}`}
      role="img"
      aria-label={t("experiments.antenna.view_rods")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {SERVICE_NAMES.map((service, i) => {
        const y = RODS.first + i * RODS.apart;
        const wide = (fits(service) / fits("fm")) * RODS.longest;
        return (
          <g key={service} fontSize={11}>
            <text x={RODS.left - 8} y={y + 4} textAnchor="end" className="fill-current">
              {t(`experiments.antenna.play.services.${service}`)}
            </text>
            <line x1={RODS.left} y1={y} x2={RODS.left + wide} y2={y} stroke={hue(CURRENT_HUE)} strokeWidth={6} />
            <text x={RODS.left + wide + 6} y={y + 4} className="fill-current">
              {centimetres(fits(service))}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
