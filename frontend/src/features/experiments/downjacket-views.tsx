/**
 * The drawings of the jacket's page: `SceneView` (a person, two lumps of ice and a thermometer, three of the four in the same
 * down), `MeltChart` (what is left of both lumps over time) and `ShareChart` (what the jacket lets through over its thickness);
 * and how hours are written (`hoursText`).
 *
 * Apart from `downjacket-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `downjacket-sections.tsx` the text. Every number drawn is the port's (`simulate/downjacket.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ICE_M, layer, THICKNESS_CM, type Filling, type JacketFigures, type Setup } from "./simulate/downjacket";
import { STAGE, VIEW_FRAME } from "./stage";

/** Down, dry and wet, ice and its water, and heat: the same in both themes. */
const DOWN: Record<Filling, string> = { dry: "rgb(122 160 205)", wet: "rgb(66 96 138)" };
const ICE = "rgb(226 242 250)";
const WATER = "rgb(150 196 226)";
const HEAT = "rgb(222 98 48)";
/** How long the chart is where nothing melts, h. */
const COLD_SPAN_H = 24;

/** The hours the time axis has: until the last ice in the jacket is gone. */
export const spanH = (f: JacketFigures) => f.melt_h ?? COLD_SPAN_H;

/** What is left of a lump that lasts `melt` hours, naught to one; all of it where it does not melt. */
const leftOf = (hours: number, melt: number | null) => (melt === null ? 1 : Math.max(0, 1 - hours / melt));

export const hoursText = (hours: number, locale: string) =>
  `${formatNumber(hours, hours < 99.95 ? 1 : 0, locale)}\u00a0h`;

/** The page's words and the language numbers are written in. */
export function useJacketWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.downjacket.${key}`, values);
  return { say, locale };
}

/** The balls' scale, units a centimetre, and the ice's radius in it; where a heat arrow starts, from the ball's middle. */
const PER_CM = 3.4;
const ICE_R = 100 * ICE_M * PER_CM;
const FROM = 52;
/** The person's scale, units a centimetre: 1.7 m tall in 204. */
const BODY_PER_CM = 1.2;

/** Heat on its way, from `x1` to `x2` at one height, the thicker the more. */
function Arrow({ x1, x2, y, width }: { x1: number; x2: number; y: number; width: number }) {
  const way = Math.sign(x2 - x1);
  const head = 4 + width;
  return (
    <g>
      <line x1={x1} y1={y} x2={x2 - way * head} y2={y} stroke={HEAT} strokeWidth={width} />
      <path d={`M${x2} ${y}L${x2 - way * head} ${y - head * 0.7}V${y + head * 0.7}Z`} fill={HEAT} />
    </g>
  );
}

/** The person's trunk and limbs as strokes, so that a wider stroke behind them is the jacket. */
const BODY = [
  { d: "M88 92V146", wide: 32 },
  { d: "M72 88L56 118L62 146", wide: 11 },
  { d: "M104 88L120 118L114 146", wide: 11 },
  { d: "M80 156L77 228", wide: 14 },
  { d: "M96 156L99 228", wide: 14 },
] as const;

/** The person, face free in the drawing, and the heat that leaves. */
function Person({ f, filling }: { f: JacketFigures; filling: Filling }) {
  const { say, locale } = useJacketWords();
  const more = 2 * f.thick_cm * BODY_PER_CM;
  const width = 0.3 * Math.sqrt(f.loss_w);
  const round = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <g>
      <text x={88} y={20} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
        {say("scene.person")}
      </text>
      {more > 0 && (
        <g stroke={DOWN[filling]} {...round}>
          <circle cx={88} cy={50} r={15 + more / 2} fill={DOWN[filling]} stroke="none" />
          {BODY.map(({ d, wide }) => (
            <path key={d} d={d} strokeWidth={wide + more} />
          ))}
        </g>
      )}
      <g stroke="rgb(214 160 128)" {...round}>
        <circle cx={88} cy={50} r={15} fill="rgb(214 160 128)" stroke="none" />
        {BODY.map(({ d, wide }) => (
          <path key={d} d={d} strokeWidth={wide} />
        ))}
      </g>
      {[82, 120].map((y) => (
        <g key={y}>
          <Arrow x1={42} x2={12} y={y} width={width} />
          <Arrow x1={134} x2={164} y={y} width={width} />
        </g>
      ))}
      <text x={88} y={258} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
        {say("scene.loss", { watts: formatNumber(f.loss_w, 0, locale) })}
      </text>
    </g>
  );
}

/** A ball of down of the page's thickness, hollow as wide as the ice. */
function Down({ x, y, thick, filling }: { x: number; y: number; thick: number; filling: Filling }) {
  return (
    <>
      {thick > 0 && <circle cx={x} cy={y} r={ICE_R + thick * PER_CM} fill={DOWN[filling]} />}
      <circle cx={x} cy={y} r={ICE_R} fill="var(--bg-surface)" />
    </>
  );
}

/** A lump of ice in its bag, in down or not: what is left, and the heat that gets in. */
function Lump({ x, name, left, watts, children }: LumpProps) {
  const { say, locale } = useJacketWords();
  const y = 74;
  const width = 2.4 * Math.sqrt(watts);
  return (
    <g>
      <text x={x} y={20} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
        {name}
      </text>
      {children}
      <circle cx={x} cy={y} r={ICE_R} fill={WATER} stroke="currentColor" />
      {left > 0 && <circle cx={x} cy={y} r={ICE_R * Math.cbrt(left)} fill={ICE} />}
      {watts > 0 && left > 0 && (
        <>
          <Arrow x1={x - FROM} x2={x - ICE_R + 3} y={y} width={width} />
          <Arrow x1={x + FROM} x2={x + ICE_R - 3} y={y} width={width} />
        </>
      )}
      <text x={x} y={130} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
        {say("scene.left", { share: formatNumber(100 * left, 0, locale) })}
      </text>
    </g>
  );
}

interface LumpProps {
  x: number;
  name: string;
  left: number;
  watts: number;
  children?: ReactNode;
}

/** The thermometer in the empty jacket: as warm as the air, whatever the jacket. */
function Thermometer({ setup, thick }: { setup: Setup; thick: number }) {
  const { say, locale } = useJacketWords();
  const [x, y] = [232, 210];
  const column = 5 + (12 * (setup.air_c + 30)) / 60;
  return (
    <g>
      <Down x={x} y={y} thick={thick} filling={setup.filling} />
      <rect x={x - 2.5} y={y - 13} width={5} height={22} rx={2.5} fill="var(--bg-surface)" stroke="currentColor" />
      <circle cx={x} cy={y + 10} r={4.5} fill={HEAT} stroke="currentColor" />
      <line x1={x} y1={y + 8} x2={x} y2={y + 6 - column} stroke={HEAT} strokeWidth={2} />
      <text x={286} y={206} fontSize={12} className="fill-current">
        {say("scene.empty")}
      </text>
      <text x={286} y={224} fontSize={13} fontWeight={600} className="fill-current">
        {`${formatNumber(setup.air_c, 0, locale)}\u00a0°C`}
      </text>
    </g>
  );
}

/** The person, both lumps of ice and the thermometer, `hours` after the start; orange is heat on its way. */
export function SceneView({ setup, f, hours }: { setup: Setup; f: JacketFigures; hours: number }) {
  const { say, locale } = useJacketWords();
  return (
    <svg viewBox="0 0 400 268" role="img" aria-label={say("view_scene")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <Person f={f} filling={setup.filling} />
      <Lump x={232} name={say("scene.wrapped")} left={leftOf(hours, f.melt_h)} watts={f.ice_w}>
        <Down x={232} y={74} thick={f.thick_cm} filling={setup.filling} />
      </Lump>
      <Lump x={342} name={say("scene.bare")} left={leftOf(hours, f.bare_melt_h)} watts={f.bare_ice_w} />
      <text x={287} y={152} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {say("scene.after", { time: hoursText(hours, locale) })}
      </text>
      <Thermometer setup={setup} thick={f.thick_cm} />
    </svg>
  );
}

/** The charts' frame in their own units. */
const CHART = { width: 330, height: 216, left: 42, right: 312, top: 58, base: 174 } as const;
const across = (share: number) => CHART.left + share * (CHART.right - CHART.left);
const up = (share: number) => CHART.base - share * (CHART.base - CHART.top);

const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** Both axes with their figures, naught to a hundred per cent, and what stands along each. */
function Axes({ xs, along, above }: { xs: readonly { at: number; name: string }[]; along: string; above: string }) {
  return (
    <g className="fill-current" fontSize={11}>
      <text x={8} y={46}>
        {above}
      </text>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 50, 100].map((percent) => (
        <text key={percent} x={CHART.left - 8} y={up(percent / 100) + 4} textAnchor="end">
          {percent}
        </text>
      ))}
      {xs.map(({ at, name }) => (
        <text key={at} x={across(at)} y={CHART.base + 15} textAnchor="middle">
          {name}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 33} textAnchor="middle">
        {along}
      </text>
    </g>
  );
}

/** A line's name above the chart, beside a piece of it. */
function Key({ row, name, colour, dash }: { row: number; name: string; colour: string; dash?: string }) {
  const y = 12 + 15 * row;
  return (
    <g>
      <line x1={10} y1={y} x2={30} y2={y} stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
      <text x={36} y={y + 4} fontSize={11} className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** What is left of both lumps of ice over the hours until the last of the wrapped one is gone; the dots are now. */
export function MeltChart({ f, hours }: { f: JacketFigures; hours: number }) {
  const { say, locale } = useJacketWords();
  const hue = useChartHue();
  const span = spanH(f);
  const line = (melt: number | null) =>
    points([0, Math.min(span, melt ?? span), span].map((h) => [across(h / span), up(leftOf(h, melt))] as const));
  const digits = span < 20 ? 1 : 0;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_melt")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key row={0} name={say("melt.wrapped")} colour={hue(0)} />
      <Key row={1} name={say("melt.bare")} colour={hue(1)} dash="6 3" />
      <Axes
        xs={[0, 0.5, 1].map((at) => ({ at, name: at === 0 ? "0" : formatNumber(at * span, digits, locale) }))}
        along={say("melt.along")}
        above={say("melt.up")}
      />
      <polyline points={line(f.melt_h)} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      <polyline points={line(f.bare_melt_h)} fill="none" stroke={hue(1)} strokeWidth={2.5} strokeDasharray="6 3" />
      {[f.melt_h, f.bare_melt_h].map((melt, i) => (
        <circle
          key={i === 0 ? "wrapped" : "bare"}
          cx={across(hours / span)}
          cy={up(leftOf(hours, melt))}
          r={4.5}
          fill={hue(i)}
          stroke="currentColor"
        />
      ))}
    </svg>
  );
}

const SAMPLES = 60;

/** How much of the heat still passes over the filling's thickness, out of the person and into the ice; the dots are the page's. */
export function ShareChart({ setup }: { setup: Setup }) {
  const { say, locale } = useJacketWords();
  const hue = useChartHue();
  const most = THICKNESS_CM[1];
  const curve = Array.from({ length: SAMPLES + 1 }, (_, i) => ({
    x: across(i / SAMPLES),
    ...layer((most * i) / SAMPLES, setup.filling),
  }));
  const here = layer(setup.thickness_cm, setup.filling);
  const x = across(setup.thickness_cm / most);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Key row={0} name={say("trick.person")} colour={hue(0)} />
      <Key row={1} name={say("trick.ice")} colour={hue(1)} dash="6 3" />
      <Axes
        xs={[0, 2, 4, 6].map((cm) => ({ at: cm / most, name: formatNumber(cm, 0, locale) }))}
        along={say("trick.along")}
        above={say("trick.up")}
      />
      <polyline points={points(curve.map((c) => [c.x, up(c.person)]))} fill="none" stroke={hue(0)} strokeWidth={2.5} />
      <polyline
        points={points(curve.map((c) => [c.x, up(c.ice)]))}
        fill="none"
        stroke={hue(1)}
        strokeWidth={2.5}
        strokeDasharray="6 3"
      />
      <circle cx={x} cy={up(here.person)} r={4.5} fill={hue(0)} stroke="currentColor" />
      <circle cx={x} cy={up(here.ice)} r={4.5} fill={hue(1)} stroke="currentColor" />
    </svg>
  );
}
