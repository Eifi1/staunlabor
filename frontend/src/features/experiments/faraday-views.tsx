/**
 * The drawings of the magnet that turns light: `BenchView`, `SpectrumView`, `TrickChart`.
 *
 * Apart from `faraday-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `faraday-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/faraday.ts`), every colour
 * `colour.ts`'s.
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { WAVELENGTHS_NM, css, onScreen, type Rgb } from "./simulate/colour";
import {
  BLUE_NM,
  COIL_LENGTH_M,
  GREEN_NM,
  RED_NM,
  brightness,
  fieldPathTM,
  lineRgb,
  spectrum,
  verdetRadTM,
  type FaradayFigures,
  type Setup,
} from "./simulate/faraday";
import { STAGE, VIEW_FRAME } from "./stage";

/** The bench in its own units: the beam's line, the arrows' row, each part's place along it. */
const BENCH = {
  width: 560,
  height: 212,
  mid: 100,
  row: 36,
  lamp: 26,
  polariser: 84,
  splitter: 138,
  coilFrom: 168,
  coilTo: 400,
  mirror: 414,
  analyser: 462,
  screen: 526,
  r: 20,
  label: 146,
  down: 58,
} as const;
const ROOM = "#0b0d12";
const INK = "#c9ced8";
const SHEET = "#2b3342";
const COPPER = "#c98a4b";
/** Each sample's tint in the coil, drawn faintly. */
const TINT: Record<Setup["sample"], string> = {
  water: "#5aa0e0",
  flint: "#c8d6e8",
  heavy: "#e8d9a0",
  garnet: "#cfe6a8",
};
/** The places along the sample the arrows show the light's plane at: start to end. */
const STEPS = [0, 0.25, 0.5, 0.75, 1] as const;

const PX_PER_M = (BENCH.coilTo - BENCH.coilFrom) / COIL_LENGTH_M;
const screenColour = (rgb: readonly number[]) => css(onScreen(rgb));

/** The light's plane at a share of the way through the sample, `times` over (twice there and
 *  back): one arrow per colour, red under green under blue, or one white arrow while the three
 *  lie within half a degree of each other. */
function arrowsAt(setup: Setup, along: number, times = 1): { key: string; deg: number; colour: string }[] {
  const arrow = (nm: number) => ({
    key: String(nm),
    deg: times * planeDeg(setup, nm, along),
    colour: screenColour(lineRgb(nm)),
  });
  if (setup.light === "line") return [arrow(setup.nm)];
  const [red, green, blue] = [RED_NM, GREEN_NM, BLUE_NM].map(arrow);
  if (Math.abs(blue.deg - red.deg) < 0.5) return [{ ...green, key: "white", colour: screenColour([1, 1, 1]) }];
  return [red, green, blue];
}

/** The light's plane at a share of the way through the sample, for colour `nm`, in degrees. */
function planeDeg(setup: Setup, nm: number, along: number): number {
  const half = setup.length_m / 2;
  const turned = verdetRadTM(setup.sample, nm) * fieldPathTM(setup.current_a, -half, -half + along * setup.length_m);
  return (turned * 180) / Math.PI;
}

/** A double arrow through its middle at `deg` from the upright, as long as `half` either way: the light's plane. */
function Plane({ x, y, deg, half, colour }: { x: number; y: number; deg: number; half: number; colour: string }) {
  const head = (tip: number, sign: number) => `M${x},${tip} L${x - 3},${tip + 5 * sign} L${x + 3},${tip + 5 * sign} Z`;
  return (
    <g transform={`rotate(${deg.toFixed(2)} ${x} ${y})`} stroke={colour} fill={colour}>
      <line x1={x} y1={y - half + 2} x2={x} y2={y + half - 2} strokeWidth={1.6} />
      <path d={head(y - half, 1)} stroke="none" />
      <path d={head(y + half, -1)} stroke="none" />
    </g>
  );
}

/** A filter face on: its sheet and its lines along its axis. */
function Filter({ x, y, deg, clip }: { x: number; y: number; deg: number; clip: string }) {
  const lines = [-12, -6, 0, 6, 12];
  return (
    <g>
      <clipPath id={clip}>
        <circle cx={x} cy={y} r={BENCH.r} />
      </clipPath>
      <circle cx={x} cy={y} r={BENCH.r} fill={SHEET} fillOpacity={0.9} />
      <g clipPath={`url(#${clip})`} transform={`rotate(${deg} ${x} ${y})`}>
        {lines.map((dx) => (
          <line key={dx} x1={x + dx} y1={y - BENCH.r} x2={x + dx} y2={y + BENCH.r} stroke={INK} strokeOpacity={0.4} />
        ))}
      </g>
      <circle cx={x} cy={y} r={BENCH.r} fill="none" stroke={INK} strokeWidth={1.4} />
    </g>
  );
}

/** The coil from the side round its sample: the turns, the sample's tint, the field's arrow. */
function Coil({ setup, shown, locale }: { setup: Setup; shown: FaradayFigures; locale: string }) {
  const { mid, coilFrom, coilTo } = BENCH;
  const centre = (coilFrom + coilTo) / 2;
  const half = (setup.length_m * PX_PER_M) / 2;
  const turns = Array.from({ length: 24 }, (_, k) => coilFrom + 5 + (k * (coilTo - coilFrom - 10)) / 23);
  const sign = Math.sign(setup.current_a);
  return (
    <g>
      <rect x={centre - half} y={mid - 14} width={2 * half} height={28} fill={TINT[setup.sample]} fillOpacity={0.35} />
      {turns.map((x) => (
        <ellipse key={x} cx={x} cy={mid} rx={3.5} ry={24} fill="none" stroke={COPPER} strokeWidth={1.6} />
      ))}
      {sign !== 0 && (
        <g stroke={INK} fill={INK}>
          <line x1={centre - 34 * sign} y1={mid + 34} x2={centre + 34 * sign} y2={mid + 34} strokeWidth={1.4} />
          <path
            d={`M${centre + 34 * sign},${mid + 30} L${centre + 42 * sign},${mid + 34} L${centre + 34 * sign},${mid + 38} Z`}
          />
          <text x={centre + 48} y={mid + 38} fontSize={10} stroke="none">
            {`B ${formatNumber(Math.abs(shown.centre_t) * 1000, 0, locale)} mT`}
          </text>
        </g>
      )}
    </g>
  );
}

/**
 * The bench from the side, in a dark room: the lamp, the first filter (its
 * axis upright), the coil with the sample in its middle, the analyser and the
 * screen; with the mirror, a half-silvered plate before the coil sends the
 * light that came back down to the analyser and the screen. Above the coil the
 * light's plane at five places through the sample, for blue, green and red in
 * white light (or the one colour), drawn over the analyser as it arrives
 * there; the beams in the light's colour, behind the analyser as bright as it is.
 */
export function BenchView({ setup, shown }: { setup: Setup; shown: FaradayFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const id = useId();
  const { mid, row, coilFrom, coilTo } = BENCH;
  const mirror = setup.passes === 2;
  const at = mirror ? { x: BENCH.splitter, y: mid + BENCH.down } : { x: BENCH.analyser, y: mid };
  const screen = mirror ? { x: BENCH.splitter, y: mid + BENCH.down + 40 } : { x: BENCH.screen, y: mid };
  const polarised = screenColour(setup.light === "white" ? [1, 1, 1] : lineRgb(setup.nm));
  const through = screenColour(shown.rgb);
  const label = (key: string, o?: Record<string, string>) => t(`experiments.faraday.play.labels.${key}`, o);
  const sample = t(`experiments.faraday.play.sample_${setup.sample}`);
  const cm = formatNumber(setup.length_m * 100, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${BENCH.width} ${BENCH.height}`}
      role="img"
      aria-label={t("experiments.faraday.view_bench")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={BENCH.width} height={BENCH.height} rx={8} fill={ROOM} />
      <rect x={BENCH.lamp} y={mid - 3} width={BENCH.polariser - BENCH.lamp} height={6} fill={screenColour([1, 1, 1])} />
      <rect
        x={BENCH.polariser}
        y={mid - 3}
        width={(mirror ? BENCH.mirror : at.x) - BENCH.polariser}
        height={6}
        fill={polarised}
      />
      {mirror ? (
        <>
          <rect
            x={BENCH.splitter}
            y={mid + 4}
            width={BENCH.mirror - BENCH.splitter}
            height={3}
            fill={polarised}
            fillOpacity={0.7}
          />
          <rect x={at.x - 3} y={mid} width={6} height={at.y - mid} fill={polarised} />
          <line
            x1={BENCH.splitter - 12}
            y1={mid - 14}
            x2={BENCH.splitter + 12}
            y2={mid + 14}
            stroke={INK}
            strokeWidth={2}
          />
          <rect x={BENCH.mirror} y={mid - 26} width={5} height={52} fill={INK} />
          <rect x={at.x - 3} y={at.y} width={6} height={screen.y - at.y} fill={through} />
        </>
      ) : (
        <rect x={at.x} y={mid - 3} width={screen.x - at.x} height={6} fill={through} />
      )}
      <circle cx={BENCH.lamp} cy={mid} r={16} fill={screenColour([1, 1, 1])} fillOpacity={0.25} />
      <circle cx={BENCH.lamp} cy={mid} r={9} fill={screenColour([1, 1, 1])} />
      <Filter x={BENCH.polariser} y={mid} deg={0} clip={`${id}-front`} />
      <Coil setup={setup} shown={shown} locale={locale} />
      {STEPS.map((step, k) => {
        const x = coilFrom + 24 + (k * (coilTo - coilFrom - 48)) / (STEPS.length - 1);
        const z = (coilFrom + coilTo) / 2 + (step - 0.5) * setup.length_m * PX_PER_M;
        return (
          <g key={step}>
            <line x1={x} y1={row + 14} x2={z} y2={mid - 26} stroke={INK} strokeOpacity={0.25} strokeDasharray="2 3" />
            <circle cx={x} cy={row} r={14} fill="none" stroke={INK} strokeOpacity={0.4} />
            {arrowsAt(setup, step).map((a) => (
              <Plane key={a.key} x={x} y={row} deg={a.deg} half={11} colour={a.colour} />
            ))}
          </g>
        );
      })}
      <Filter x={at.x} y={at.y} deg={setup.analyser_deg} clip={`${id}-back`} />
      {arrowsAt(setup, 1, setup.passes).map((a) => (
        <Plane key={a.key} x={at.x} y={at.y} deg={a.deg} half={15} colour={a.colour} />
      ))}
      <circle cx={screen.x} cy={screen.y} r={12} fill={through} stroke={INK} strokeWidth={1.2} />
      <g fontSize={11} fill={INK} textAnchor="middle">
        <text x={BENCH.lamp} y={BENCH.label}>
          {label("lamp")}
        </text>
        <text x={BENCH.polariser} y={BENCH.label}>
          {label("polariser")}
        </text>
        <text x={(coilFrom + coilTo) / 2 + (mirror ? 40 : 0)} y={BENCH.label + 18}>
          {label("coil", { sample, cm })}
        </text>
        <text
          x={mirror ? at.x + 30 : at.x}
          y={mirror ? at.y + 4 : BENCH.label}
          textAnchor={mirror ? "start" : "middle"}
        >
          {label("analyser")}
          <tspan x={mirror ? at.x + 30 : at.x} dy={13}>
            {`${formatNumber(setup.analyser_deg, 1, locale)}°`}
          </tspan>
        </text>
        <text
          x={mirror ? screen.x + 20 : screen.x}
          y={mirror ? screen.y + 4 : BENCH.label}
          textAnchor={mirror ? "start" : "middle"}
        >
          {label("screen")}
        </text>
        {mirror && (
          <text x={BENCH.mirror + 2} y={mid + 42}>
            {label("mirror")}
          </text>
        )}
      </g>
    </svg>
  );
}

/** The spectrum's frame, in its own units, and the colours it shows: 400 to 700 nm. */
const BARS = { width: 360, height: 150, left: 30, right: 270, base: 118, top: 18, swatch: 312 };
const VISIBLE = WAVELENGTHS_NM.map((nm, k) => [nm, k] as const).filter(([nm]) => nm >= 400 && nm <= 700);

/** The spectrum's top: the least of 1, 2, 5, 10, 20, 50 and 100 % above the largest share, so a
 *  faint light still shows which colours come through. */
function scaleTop(most: number): number {
  return [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1].find((top) => most <= top) ?? 1;
}

/** A colour at full brightness, its hue kept: the light's colour however faint it is. */
function hueOf(rgb: Rgb): Rgb {
  const top = Math.max(...rgb);
  // Below a millionth there is no light to have a colour: crossed and no current, cos² 90° is 10⁻³³.
  return top > 1e-6 ? [rgb[0] / top, rgb[1] / top, rgb[2] / top] : [0, 0, 0];
}

/**
 * The light behind the analyser colour by colour: for each wavelength the share
 * the analyser lets through (Malus with its own turn), each bar in its own
 * colour, dimmed where the light is one line; at the right the light seen, as
 * bright as it is and at full brightness.
 */
export function SpectrumView({ setup, shown }: { setup: Setup; shown: FaradayFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shares = spectrum(setup);
  const step = (BARS.right - BARS.left) / VISIBLE.length;
  const top = scaleTop(Math.max(...VISIBLE.map(([, k]) => shares[k])));
  const y = (s: number) => BARS.base - (s / top) * (BARS.base - BARS.top);
  const s = (key: string) => t(`experiments.faraday.spectrum.${key}`);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.faraday.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {VISIBLE.map(([nm, k], i) => {
        const lit = setup.light === "white" || Math.abs(nm - setup.nm) < 2.5;
        return (
          <rect
            key={nm}
            x={BARS.left + i * step}
            y={y(shares[k])}
            width={step + 0.3}
            height={BARS.base - y(shares[k])}
            fill={screenColour(lineRgb(nm))}
            fillOpacity={lit ? 1 : 0.18}
          />
        );
      })}
      <line x1={BARS.left} y1={BARS.base} x2={BARS.right} y2={BARS.base} stroke="currentColor" />
      <line x1={BARS.left} y1={BARS.top} x2={BARS.left} y2={BARS.base} stroke="currentColor" />
      <g fontSize={9} className="fill-current">
        <text x={BARS.left - 3} y={BARS.top + 3} textAnchor="end">
          {`${formatNumber(100 * top, 0, locale)} %`}
        </text>
        <text x={BARS.left - 3} y={BARS.base} textAnchor="end">
          0
        </text>
        <text x={BARS.left} y={BARS.base + 12}>
          {`${formatNumber(400, 0, locale)} nm`}
        </text>
        <text x={BARS.right} y={BARS.base + 12} textAnchor="end">
          {`${formatNumber(700, 0, locale)} nm`}
        </text>
        <text x={(BARS.left + BARS.right) / 2} y={BARS.height - 6} textAnchor="middle">
          {s("axis")}
        </text>
        <text x={BARS.swatch} y={BARS.top + 2} textAnchor="middle">
          {s("seen")}
        </text>
        <text x={BARS.swatch} y={BARS.top + 66} textAnchor="middle">
          {s("hue")}
        </text>
        <text x={BARS.swatch} y={BARS.top + 52} textAnchor="middle">
          {`${formatNumber(100 * shown.brightness, 1, locale)} %`}
        </text>
      </g>
      <rect
        x={BARS.swatch - 18}
        y={BARS.top + 8}
        width={36}
        height={30}
        rx={4}
        fill={screenColour(shown.rgb)}
        stroke="currentColor"
      />
      <rect
        x={BARS.swatch - 18}
        y={BARS.top + 72}
        width={36}
        height={30}
        rx={4}
        fill={screenColour(hueOf(shown.rgb))}
        stroke="currentColor"
      />
    </svg>
  );
}

/** The trick's chart, in its own units. */
const CHART = { width: 340, height: 180, left: 34, right: 326, base: 146, top: 18 };
const OFF_HUE = 0;
const ON_HUE = 2;

/**
 * How much light the analyser lets through over its angle, with the current
 * off (dashed) and on (solid): the curve slides sideways by the turn, so at
 * 90°, crossed, it no longer is dark; the dot is darkest with the current on.
 */
export function TrickChart({ setup, shown }: { setup: Setup; shown: FaradayFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (deg: number) => CHART.left + (deg / 180) * (CHART.right - CHART.left);
  const y = (s: number) => CHART.base - s * (CHART.base - CHART.top);
  const angles = Array.from({ length: 181 }, (_, k) => k);
  const curve = (current: number) =>
    angles
      .map((a) => `${x(a).toFixed(1)},${y(brightness({ ...setup, current_a: current, analyser_deg: a })).toFixed(1)}`)
      .join(" ");
  const c = (key: string) => t(`experiments.faraday.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.faraday.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={x(90)}
        y1={CHART.top}
        x2={x(90)}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="2 3"
      />
      <polyline points={curve(0)} fill="none" stroke={hue(OFF_HUE)} strokeWidth={1.6} strokeDasharray="5 4" />
      <polyline points={curve(setup.current_a)} fill="none" stroke={hue(ON_HUE)} strokeWidth={2} />
      <circle cx={x(shown.dark_deg)} cy={y(shown.remnant)} r={3.5} fill={hue(ON_HUE)} />
      <g fontSize={9} className="fill-current">
        <text x={CHART.left - 3} y={CHART.top + 3} textAnchor="end">
          100 %
        </text>
        <text x={CHART.left - 3} y={CHART.base} textAnchor="end">
          0
        </text>
        {[0, 45, 90, 135, 180].map((deg) => (
          <text key={deg} x={x(deg)} y={CHART.base + 12} textAnchor="middle">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        ))}
        <text x={x(90) + 4} y={CHART.top + 10}>
          {c("crossed")}
        </text>
        <text x={CHART.right} y={CHART.height - 4} textAnchor="end">
          {c("axis")}
        </text>
      </g>
    </svg>
  );
}
