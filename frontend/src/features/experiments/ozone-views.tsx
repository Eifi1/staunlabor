/**
 * The drawings of the thin shield: `SceneView` (the air up to 60 km with its ozone, three rays of
 * ultraviolet coming down through it, beside it the same ozone pressed together at a ruler),
 * `ProfileView` (the ozone over the height, and what the chlorine changes of it) and `TrickView`
 * (the two rings: ozone split and whole again, chlorine that comes back).
 *
 * Apart from `ozone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `ozone-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/ozone.ts`); the rays' slant is this file's and no measured angle.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DOBSON, LAYERS, LAYER_CM, MARK_LAYER, RAYS_NM, passed, type ShieldFigures, type Sky } from "./simulate/ozone";
import { STAGE, VIEW_FRAME } from "./stage";

const OZONE_HUE = 0;
const CHLORINE_HUE = 1;
const RAY_HUES = [4, 1, 2] as const;
const RAY_NAMES = ["UV-C", "UV-B", "UV-A"] as const;

const SCENE = { width: 400, height: 290, left: 44, right: 286, top: 44, ground: 238 };
const RULER = { left: 322, right: 362, mm: 7 };
/** The density, in molecules per cm³, at which the veil is at its thickest. */
const DENSE = 9e12;
/** How far a ray's foot stands from its head with the sun lowest, in the drawing's units. */
const SLANT = 46;

const kmOf = (layer: number) => LAYERS - 0.5 - layer;

/** A share as the page says it: one digit, and "< 0.1" where that would read naught. */
export function shareText(share: number, locale: string): string {
  const percent = 100 * share;
  if (percent > 0 && percent < 0.05) return `< ${formatNumber(0.1, 1, locale)}`;
  return formatNumber(percent, percent >= 99.95 ? 0 : 1, locale);
}

/** The share of a ray that is left at the head of every `step`th layer. */
function shares(ray: number, ozone: readonly number[], sky: Sky, step: number): { from: number; share: number }[] {
  let du = 0;
  const parts = [];
  for (let from = 0; from < LAYERS; from += step) {
    parts.push({ from, share: passed(RAYS_NM[ray], du, sky.sun_deg) });
    for (let k = from; k < from + step; k += 1) du += (ozone[k] * LAYER_CM) / DOBSON;
  }
  return parts;
}

/** One ray, paler from layer to layer by what the ozone above has taken. */
function Ray({ ray, ozone, sky, x }: { ray: number; ozone: readonly number[]; sky: Sky; x: number }) {
  const hue = useChartHue();
  const { top, ground } = SCENE;
  const slant = SLANT * Math.cos((sky.sun_deg * Math.PI) / 180);
  const step = 2;
  const yOf = (layer: number) => top + (layer / LAYERS) * (ground - top);
  const xOf = (layer: number) => x + slant * (layer / LAYERS - 0.5);
  const parts = shares(ray, ozone, sky, step);
  return (
    <g stroke={hue(RAY_HUES[ray])} strokeWidth={7} data-testid={`ray-${ray}`}>
      {parts
        .filter(({ share }) => share > 0.004)
        .map(({ from, share }) => (
          <line
            key={from}
            x1={xOf(from)}
            y1={yOf(from)}
            x2={xOf(from + step)}
            y2={yOf(from + step)}
            strokeOpacity={share}
          />
        ))}
    </g>
  );
}

/** The same ozone pressed together at the ground, in millimetres on a ruler. */
function Pressed({ mm }: { mm: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { top, ground } = SCENE;
  const { left, right } = RULER;
  const yOf = (value: number) => ground - (value / RULER.mm) * (ground - top);
  const middle = (left + right) / 2;
  return (
    <g>
      <text x={middle} y={top - 26} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.ozone.scene.pressed")}
      </text>
      <path d={`M${left},${top} V${ground} H${right}`} fill="none" stroke="currentColor" />
      {[0, 2, 4, 6].map((value) => (
        <g key={value}>
          <line x1={left - 4} y1={yOf(value)} x2={left} y2={yOf(value)} stroke="currentColor" />
          <text x={left - 7} y={yOf(value) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {value}
          </text>
        </g>
      ))}
      <text x={left - 7} y={top - 2} fontSize={11} textAnchor="end" className="fill-current">
        mm
      </text>
      <rect
        x={left + 1}
        y={yOf(mm)}
        width={right - left}
        height={ground - yOf(mm)}
        fill={hue(OZONE_HUE)}
        fillOpacity={0.75}
        data-testid="pressed"
      />
      <text x={middle} y={ground + 18} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(mm, 1, locale)} mm`}
      </text>
    </g>
  );
}

/**
 * The air from the ground to 60 km, its ozone as a veil, three rays of ultraviolet that pale on
 * their way down, how much of each arrives, and all that ozone pressed together at a ruler.
 */
export function SceneView({ sky, ozone, shown }: { sky: Sky; ozone: readonly number[]; shown: ShieldFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, ground } = SCENE;
  const layer = (ground - top) / LAYERS;
  const slant = SLANT * Math.cos((sky.sun_deg * Math.PI) / 180);
  const xs = [0, 1, 2].map((k) => left + ((k + 0.5) / 3) * (right - left));
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.ozone.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ozone.map((x, k) => (
        <rect
          key={k}
          x={left}
          y={top + k * layer}
          width={right - left}
          height={layer}
          shapeRendering="crispEdges"
          fill={hue(OZONE_HUE)}
          fillOpacity={0.6 * Math.min(1, x / DENSE)}
        />
      ))}
      {[0, 20, 40, 60].map((km) => {
        const y = ground - (km / LAYERS) * (ground - top);
        return (
          <g key={km}>
            <line x1={left - 4} y1={y} x2={left} y2={y} stroke="currentColor" />
            <text x={left - 7} y={y + 4} fontSize={11} textAnchor="end" className="fill-current">
              {km}
            </text>
          </g>
        );
      })}
      <text x={left - 7} y={top - 12} fontSize={11} textAnchor="end" className="fill-current">
        km
      </text>
      <line x1={left} y1={top} x2={left} y2={ground} stroke="currentColor" />
      {xs.map((x, ray) => (
        <g key={ray}>
          <Ray ray={ray} ozone={ozone} sky={sky} x={x} />
          <text x={x - slant / 2} y={top - 19} fontSize={11} textAnchor="middle" className="fill-current">
            {RAY_NAMES[ray]}
          </text>
          <text x={x - slant / 2} y={top - 6} fontSize={11} textAnchor="middle" className="fill-current">
            {`${RAYS_NM[ray]} nm`}
          </text>
          <text
            x={x + slant / 2}
            y={ground + 18}
            fontSize={13}
            fontWeight={600}
            textAnchor="middle"
            className="fill-current"
          >
            {`${shareText(shown.rays[ray] < 1e-9 ? 0 : shown.rays[ray], locale)} %`}
          </text>
        </g>
      ))}
      <line x1={left} y1={ground} x2={right} y2={ground} stroke="currentColor" strokeWidth={2.5} />
      <text x={(left + right) / 2} y={ground + 37} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.ozone.scene.ground")}
      </text>
      <Pressed mm={shown.mm} />
    </svg>
  );
}

const CHART = { width: 400, height: 216, top: 14, foot: 170 };
const LEFT = { left: 34, right: 206, most: 9e12 };
const RIGHT = { left: 236, right: 386, low: -80, high: 10 };

/** Left the ozone over the height, now and as oxygen alone would have it; right what the chlorine changes. */
export function ProfileView({
  ozone,
  settled,
  clean,
  chapman,
}: {
  ozone: readonly number[];
  settled: readonly number[];
  clean: readonly number[];
  chapman: readonly number[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, top, foot } = CHART;
  const yOf = (km: number) => foot - (km / LAYERS) * (foot - top);
  const xOf = (x: number) => LEFT.left + (x / LEFT.most) * (LEFT.right - LEFT.left);
  const cOf = (v: number) => RIGHT.left + ((v - RIGHT.low) / (RIGHT.high - RIGHT.low)) * (RIGHT.right - RIGHT.left);
  const line = (column: readonly number[], at: (x: number) => number) =>
    column.map((x, k) => `${at(x).toFixed(1)},${yOf(kmOf(k)).toFixed(1)}`).join(" ");
  const change = settled.map((x, k) => 100 * (x / clean[k] - 1));
  const axis = (x: number, text: string) => (
    <text key={`${x}-${text}`} x={x} y={foot + 14} fontSize={11} textAnchor="middle" className="fill-current">
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.ozone.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 20, 40, 60].map((km) => (
        <g key={km}>
          <line x1={LEFT.left} y1={yOf(km)} x2={LEFT.right} y2={yOf(km)} stroke="currentColor" strokeOpacity={0.15} />
          <line x1={RIGHT.left} y1={yOf(km)} x2={RIGHT.right} y2={yOf(km)} stroke="currentColor" strokeOpacity={0.15} />
          <text x={LEFT.left - 5} y={yOf(km) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {km === 60 ? "km" : km}
          </text>
        </g>
      ))}
      <path
        d={`M${LEFT.left},${top} V${foot} H${LEFT.right} M${RIGHT.left},${foot} H${RIGHT.right} M${cOf(0)},${top} V${foot}`}
        fill="none"
        stroke="currentColor"
      />
      <polygon
        points={`${LEFT.left},${yOf(60)} ${line(ozone, xOf)} ${LEFT.left},${foot}`}
        fill={hue(OZONE_HUE)}
        fillOpacity={0.3}
      />
      <polyline points={line(ozone, xOf)} fill="none" stroke={hue(OZONE_HUE)} strokeWidth={2.4} data-testid="now" />
      <polyline points={line(chapman, xOf)} fill="none" stroke="currentColor" strokeWidth={1.4} strokeDasharray="5 4" />
      <polyline points={line(change, cOf)} fill="none" stroke={hue(CHLORINE_HUE)} strokeWidth={2.4} />
      <circle cx={cOf(change[MARK_LAYER])} cy={yOf(kmOf(MARK_LAYER))} r={4.5} fill={hue(CHLORINE_HUE)} />
      {[0, 4, 8].map((n) => axis(xOf(n * 1e12), String(n)))}
      {[-80, -40, 0].map((v) => axis(cOf(v), formatNumber(v, 0, locale)))}
      <text x={(LEFT.left + LEFT.right) / 2} y={foot + 33} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.ozone.chart.density")}
      </text>
      <text x={(RIGHT.left + RIGHT.right) / 2} y={foot + 33} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.ozone.chart.change")}
      </text>
    </svg>
  );
}

const TRICK = { width: 400, height: 226, y: 122, r: 50 };
const RINGS = { shield: 100, chlorine: 300 } as const;

/** Half a ring from `from` to `from + 180` degrees, clockwise, ending short of the next thing with a head. */
function arc(cx: number, from: number): string {
  const at = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(cx + TRICK.r * Math.cos(a)).toFixed(1)},${(TRICK.y + TRICK.r * Math.sin(a)).toFixed(1)}`;
  };
  return `M${at(from + 28)} A${TRICK.r},${TRICK.r} 0 0 1 ${at(from + 150)}`;
}

/** Two things that turn into each other, and what each half of the ring takes and gives. */
function Ring({
  cx,
  hue,
  title,
  ends,
  over,
  under,
}: {
  cx: number;
  hue: string;
  title: string;
  ends: readonly [string, string];
  over: readonly [string, string];
  under: readonly [string, string];
}) {
  const { y, r } = TRICK;
  const words = (at: number, text: string, bold = false) => (
    <text
      x={cx}
      y={at}
      fontSize={12}
      fontWeight={bold ? 600 : 400}
      textAnchor="middle"
      className="fill-current"
      key={`${at}`}
    >
      {text}
    </text>
  );
  return (
    <g>
      <text x={cx} y={20} fontSize={13} fontWeight={600} textAnchor="middle" fill={hue}>
        {title}
      </text>
      <g fill="none" stroke={hue} strokeWidth={3}>
        <path d={arc(cx, 180)} markerEnd="url(#ozone-head)" />
        <path d={arc(cx, 0)} markerEnd="url(#ozone-head)" />
      </g>
      {ends.map((name, k) => (
        <text
          key={name}
          x={cx + (k === 0 ? -r : r)}
          y={y + 5}
          fontSize={15}
          fontWeight={600}
          textAnchor="middle"
          className="fill-current"
        >
          {name}
        </text>
      ))}
      {words(y - r - 26, over[0])}
      {words(y - r - 10, over[1], true)}
      {words(y + r + 21, under[0])}
      {words(y + r + 37, under[1], true)}
    </g>
  );
}

/** The trick: ozone split by light is whole again within a second, and the chlorine atom comes back too. */
export function TrickView({ shown }: { shown: ShieldFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, n?: string) => t(`experiments.ozone.trick.${key}`, { n });
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.ozone.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="ozone-head" viewBox="0 0 8 8" refX={4} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" className="fill-current" />
        </marker>
      </defs>
      <Ring
        cx={RINGS.shield}
        hue={hue(OZONE_HUE)}
        title={s("shield")}
        ends={["O₃", "O + O₂"]}
        over={[s("light"), s("min", formatNumber(shown.split_s / 60, 1, locale))]}
        under={[s("self"), s("s", formatNumber(shown.rejoin_s, 1, locale))]}
      />
      <Ring
        cx={RINGS.chlorine}
        hue={hue(CHLORINE_HUE)}
        title={s("chlorine")}
        ends={["Cl", "ClO"]}
        over={["+ O₃", "− O₂"]}
        under={["+ O", "− O₂"]}
      />
    </svg>
  );
}
