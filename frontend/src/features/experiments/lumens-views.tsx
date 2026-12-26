/**
 * The drawings of the lamps' page: `LampView` (the lamp and where 100 W of its power go, a square a watt), `SpectrumChart` (what
 * it sends at each wavelength, beside the eye) and `BestChart` (what a glowing body can give at most, over its temperature).
 *
 * Apart from `lumens-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state,
 * `lumens-sections.tsx` the text. Every number drawn is the port's (`simulate/lumens.ts`); how far the lamp's glow reaches on the
 * screen is the picture's.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen } from "./simulate/colour";
import { VISIBLE_FROM_NM, VISIBLE_TO_NM } from "./simulate/glow";
import { figures, MELTS_K, spectrum, WIRE_K, type Lamp, type LampFigures } from "./simulate/lumens";
import { STAGE, VIEW_FRAME } from "./stage";

/** The lamp hangs in a dark room in the light appearance too. */
const DARK = "rgb(12 12 18)";
const PALE = "rgb(214 214 224)";
const INFRARED = "rgb(150 52 40)";
const ULTRAVIOLET = "rgb(150 110 230)";
const KEPT = "rgb(104 108 122)";

/** The page's words and the language numbers are written in. */
export function useLumensWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values?: Record<string, string>) => t(`experiments.lumens.${key}`, values);
  return { say, locale };
}

const lightOf = (f: LampFigures) => css([f.red, f.green, f.blue]);

/** The squares: ten rows of ten, a watt each. */
const GRID = { x: 192, y: 36, cell: 15 } as const;

interface Part {
  key: "visible" | "infrared" | "ultraviolet" | "kept";
  watts: number;
  fill: string;
}

/** Where 100 W go, in the order the squares are filled. */
const partsOf = (f: LampFigures): Part[] => [
  { key: "visible", watts: 100 * f.visible, fill: lightOf(f) },
  { key: "infrared", watts: 100 * f.infrared, fill: INFRARED },
  { key: "ultraviolet", watts: 100 * f.ultraviolet, fill: ULTRAVIOLET },
  { key: "kept", watts: 100 * f.kept, fill: KEPT },
];

/** A hundred squares, each filled by the watts that fall into it: one that two parts share is divided. */
function Squares({ parts }: { parts: Part[] }) {
  const pieces = parts.flatMap((part, i) => {
    const from = parts.slice(0, i).reduce((sum, one) => sum + one.watts, 0);
    const to = Math.min(100, from + part.watts);
    return Array.from({ length: 100 }, (_, k) => {
      const left = Math.max(from, k);
      const right = Math.min(to, k + 1);
      return { id: `${part.key}-${k}`, k, left: left - k, wide: right - left, fill: part.fill };
    }).filter((piece) => piece.wide > 1e-6);
  });
  const inner = GRID.cell - 2;
  return (
    <g>
      {pieces.map(({ id, k, left, wide, fill }) => (
        <rect
          key={id}
          x={GRID.x + (k % 10) * GRID.cell + 1 + left * inner}
          y={GRID.y + Math.floor(k / 10) * GRID.cell + 1}
          width={wide * inner}
          height={inner}
          fill={fill}
        />
      ))}
    </g>
  );
}

/** The bulb: a wire, three crystals or a glass in one colour, with a glow that grows with the lumens. */
function Bulb({ lamp, f }: { lamp: Lamp; f: LampFigures }) {
  const light = lightOf(f);
  const glow = Math.min(1, 0.15 + 0.85 * Math.sqrt(f.of_most));
  return (
    <g>
      <defs>
        <radialGradient id="lumens-halo">
          <stop offset="20%" stopColor={light} stopOpacity={0.8} />
          <stop offset="100%" stopColor={light} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={92} cy={76} r={74} fill="url(#lumens-halo)" opacity={glow} data-part="glow" />
      <path
        d="M78 118C76 104 58 98 58 74A34 34 0 0 1 126 74C126 98 108 104 106 118Z"
        fill={lamp.kind === "line" ? light : PALE}
        fillOpacity={lamp.kind === "line" ? 0.75 : 0.08}
        stroke={PALE}
        strokeWidth={1.5}
      />
      {lamp.kind === "wire" && (
        <g fill="none" strokeLinejoin="round">
          <path d="M86 118L78 78M98 118L106 78" stroke={PALE} />
          <path d="M78 78l3-8l4 10l4-10l3 10l4-10l3 10l4-10l3 8" stroke={light} strokeWidth={2.5} />
        </g>
      )}
      {lamp.kind === "led" && (
        <g>
          <path d="M74 112H110L106 104H78Z" fill={KEPT} />
          {[80, 89, 98].map((x) => (
            <rect key={x} x={x} y={98} width={6} height={6} fill={light} />
          ))}
        </g>
      )}
      <rect x={78} y={118} width={28} height={20} rx={2} fill={KEPT} />
      <path d="M78 125H106M78 131H106" stroke={DARK} />
      <path d="M85 138H99L95 144H89Z" fill={PALE} />
    </g>
  );
}

/** The lamp on 100 W, its lumens, and where the watts go. */
export function LampView({ lamp, f }: { lamp: Lamp; f: LampFigures }) {
  const { say, locale } = useLumensWords();
  const parts = partsOf(f);
  const lumens = 100 * f.lm_w;
  // The four names: two and two, the longest at the right.
  const spots = [
    { x: 14, y: 216 },
    { x: 14, y: 238 },
    { x: 156, y: 216 },
    { x: 156, y: 238 },
  ];
  return (
    <svg viewBox="0 0 360 252" role="img" aria-label={say("view_lamp")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <rect width={360} height={252} rx={8} fill={DARK} />
      <Bulb lamp={lamp} f={f} />
      <g fill={PALE}>
        <text x={92} y={172} fontSize={19} fontWeight={600} textAnchor="middle">
          {say("lamp.lumens", { lm: formatNumber(lumens, lumens < 100 ? 1 : 0, locale) })}
        </text>
        <text x={92} y={189} fontSize={12} textAnchor="middle">
          {say("lamp.from")}
        </text>
        <text x={GRID.x + 5 * GRID.cell} y={25} fontSize={12} fontWeight={600} textAnchor="middle">
          {say("lamp.title")}
        </text>
      </g>
      <Squares parts={parts} />
      {parts.map(({ key, watts, fill }, i) => (
        <g key={key}>
          <rect x={spots[i].x} y={spots[i].y - 9} width={10} height={10} fill={fill} />
          <text x={spots[i].x + 15} y={spots[i].y} fontSize={11.5} fill={PALE}>
            {say(`lamp.${key}`, { watts: formatNumber(watts, 1, locale) })}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The charts' frame in their own units. */
const CHART = { width: 330, height: 212, left: 34, right: 316, top: 48, base: 170 } as const;
const tall = CHART.base - CHART.top;

const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** A line's name above the chart, beside a piece of it. */
function Key({ row, name, colour, dash }: { row: number; name: string; colour: string; dash?: string }) {
  const y = 13 + 15 * row;
  return (
    <g>
      <line x1={10} y1={y} x2={30} y2={y} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
      <text x={36} y={y + 4} fontSize={11} className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** The axis below with its figures and what stands along it. */
function Along({ ticks, name }: { ticks: readonly { x: number; name: string }[]; name: string }) {
  return (
    <g className="fill-current" fontSize={11} textAnchor="middle">
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      {ticks.map((tick) => (
        <text key={tick.x} x={tick.x} y={CHART.base + 15}>
          {tick.name}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 33}>
        {name}
      </text>
    </g>
  );
}

/** The wavelengths the spectrum's chart spans, nm, and the step its curves are drawn in. */
const WAVES = { from: 300, to: 3000, step: 10 } as const;
const waveX = (nm: number) => CHART.left + ((nm - WAVES.from) / (WAVES.to - WAVES.from)) * (CHART.right - CHART.left);
const NMS = Array.from({ length: (WAVES.to - WAVES.from) / WAVES.step + 1 }, (_, k) => WAVES.from + WAVES.step * k);

/** One wavelength's colour, as strong as the screen has it. */
function spectral(nm: number): string {
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}
const RAINBOW = NMS.filter((nm) => nm >= VISIBLE_FROM_NM && nm < VISIBLE_TO_NM).map((nm) => ({
  nm,
  colour: spectral(nm + WAVES.step / 2),
}));
const EYE = points(
  NMS.filter((nm) => nm <= 800).map((nm) => [waveX(nm), CHART.base - tall * matching(nm)[1]] as const),
);

/** What the lamp sends at each wavelength, its highest point as high as the chart, and what the eye makes of a watt there. */
export function SpectrumChart({ lamp }: { lamp: Lamp }) {
  const { say, locale } = useLumensWords();
  const hue = useChartHue();
  const line = lamp.kind === "line";
  const sent = NMS.map((nm) => ({ nm, power: spectrum(lamp, nm) }));
  const top = Math.max(...sent.map((one) => one.power));
  const y = (power: number) => (line ? CHART.base : CHART.base - (tall * power) / top);
  const curve = sent.map((one) => [waveX(one.nm), y(one.power)] as const);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_spectrum")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key row={0} name={say("spectrum.lamp")} colour={hue(0)} />
      <Key row={1} name={say("spectrum.eye")} colour="currentColor" dash="5 3" />
      {line ? (
        <line
          x1={waveX(lamp.wavelength_nm)}
          y1={CHART.base}
          x2={waveX(lamp.wavelength_nm)}
          y2={CHART.top}
          stroke={spectral(lamp.wavelength_nm)}
          strokeWidth={4}
        />
      ) : (
        <>
          <polygon
            points={`${CHART.left},${CHART.base} ${points(curve)} ${CHART.right},${CHART.base}`}
            fill={INFRARED}
            fillOpacity={0.3}
          />
          <g shapeRendering="crispEdges">
            {RAINBOW.map(({ nm, colour }) => {
              const high = CHART.base - y(spectrum(lamp, nm + WAVES.step / 2));
              return (
                <rect
                  key={nm}
                  x={waveX(nm)}
                  y={CHART.base - high}
                  width={waveX(WAVES.from + WAVES.step) - CHART.left + 0.2}
                  height={high}
                  fill={colour}
                />
              );
            })}
          </g>
          <polyline points={points(curve)} fill="none" stroke={hue(0)} strokeWidth={2} />
        </>
      )}
      <polyline points={EYE} fill="none" stroke="currentColor" strokeWidth={1.6} strokeDasharray="5 3" />
      <Along
        ticks={[500, 1000, 1500, 2000, 2500, 3000].map((nm) => ({ x: waveX(nm), name: formatNumber(nm, 0, locale) }))}
        name={say("spectrum.along")}
      />
    </svg>
  );
}

const STEPS = 65;
const heatX = (kelvin: number) =>
  CHART.left + ((kelvin - WIRE_K[0]) / (WIRE_K[1] - WIRE_K[0])) * (CHART.right - CHART.left);
/** The chart's scale: 100 lm/W as high as it is. */
const lumensY = (lmW: number) => CHART.base - (tall * lmW) / 100;

/** Lumens a watt of a glowing body over its temperature; no tungsten wire stays solid in the shaded part. The dot is the page's wire. */
export function BestChart({ lamp }: { lamp: Lamp }) {
  const { say, locale } = useLumensWords();
  const hue = useChartHue();
  const curve = useMemo(
    () =>
      Array.from({ length: STEPS + 1 }, (_, k) => {
        const kelvin = WIRE_K[0] + ((WIRE_K[1] - WIRE_K[0]) * k) / STEPS;
        const f = figures({ kind: "wire", temperature_k: kelvin, light_share: 1, wavelength_nm: 555 });
        return [heatX(kelvin), lumensY(f.lm_w)] as const;
      }),
    [],
  );
  const melts = heatX(MELTS_K);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key row={0} name={say("trick.body")} colour={hue(0)} />
      <text x={8} y={37} fontSize={11} className="fill-current">
        {say("trick.up")}
      </text>
      <rect x={melts} y={CHART.top} width={CHART.right - melts} height={tall} fill="currentColor" fillOpacity={0.09} />
      <text x={(melts + CHART.right) / 2} y={CHART.base - 9} fontSize={11} textAnchor="middle" className="fill-current">
        {say("trick.melts")}
      </text>
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 50, 100].map((lmW) => (
        <text key={lmW} x={CHART.left - 5} y={lumensY(lmW) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {lmW}
        </text>
      ))}
      <polyline points={points(curve)} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      {lamp.kind === "wire" && (
        <circle
          cx={heatX(lamp.temperature_k)}
          cy={lumensY(figures(lamp).lm_w)}
          r={4.5}
          fill={hue(0)}
          stroke="currentColor"
        />
      )}
      <Along
        ticks={[2000, 4000, 6000, 8000].map((kelvin) => ({
          x: heatX(kelvin),
          name: formatNumber(kelvin, 0, locale),
        }))}
        name={say("trick.along")}
      />
    </svg>
  );
}
