/**
 * The drawings of the page `fluorescence`: `SceneView`, `SpectrumView`, `LevelView`, `ShirtView`.
 *
 * Apart from `fluorescence-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `fluorescence-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows. Every number drawn is the port's (`simulate/fluorescence.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { css, linearRgb, matching, onScreen, tristimulus, WAVELENGTHS_NM } from "./simulate/colour";
import {
  absorbs,
  BRIGHTENERS,
  byDay,
  CLOTH,
  DYES,
  LAMP_FROM_NM,
  LAMP_TO_NM,
  returned,
  SHIRT_FROM_NM,
  SHIRT_TO_NM,
  STEP_NM,
  THINGS,
  type FluorescenceFigures,
  type Setup,
  type Thing,
} from "./simulate/fluorescence";
import { STAGE, VIEW_FRAME } from "./stage";

/** The room is dark in the light appearance too: a glow is seen in the dark. */
const DARK = "rgb(12 12 18)";
const PALE = "rgb(214 214 224)";
/** Up to here the lamp is drawn as invisible, nm. */
const UNSEEN_TO_NM = 380;

/** One wavelength's colour at full strength; the ultraviolet's a grey. */
function spectral(nm: number): string {
  if (nm < UNSEEN_TO_NM) return "rgb(128 128 140)";
  const rgb = linearRgb(matching(nm));
  const top = Math.max(...rgb);
  return css(onScreen(rgb.map((c) => c / top)));
}

/** The colour of each thing's own light, the brightest of red, green and blue as 1, not yet encoded. A quantum
 *  of short light carries more, so the counts are divided by their wavelength. */
const OWN = Object.fromEntries(
  THINGS.map((thing) => {
    const { emits, emits_from_nm } = DYES[thing];
    const power = WAVELENGTHS_NM.map((nm) => (emits[Math.round((nm - emits_from_nm) / STEP_NM)] ?? 0) / nm);
    const rgb = linearRgb(tristimulus(power));
    const top = Math.max(...rgb);
    return [thing, rgb.map((c) => Math.max(0, c / top))];
  }),
) as Record<Thing, number[]>;
const FULL = Object.fromEntries(THINGS.map((thing) => [thing, css(onScreen(OWN[thing]))])) as Record<Thing, string>;

/** What little is seen of a thing that does not glow. */
const UNLIT = 0.17;
/** A thing's colour when it sends out `share` quanta for each of the lamp's. */
const glowing = (thing: Thing, share: number) =>
  css(onScreen(OWN[thing].map((c) => c * share)).map((c) => Math.max(UNLIT, c)));

const points = (at: readonly (readonly [number, number])[]) =>
  at.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The scene in its own units, and the middle of each thing. */
const SCENE = { width: 560, height: 300, table: 262, lamp: 280 };
const MIDDLE: Record<Thing, number> = { shirt: 100, tonic: 262, yellow: 398, pink: 492 };
const SHIRT = "M74,96L38,116L48,150L66,142V232H134V142L152,150L162,116L126,96Q100,116 74,96Z";
const NOTE = { x: 350, y: 158, width: 188, height: 92 };
/** The note's yellow print, three waves, and its pink one, a flower of lines. */
const WAVES = [184, 204, 224].map((y) => `M362,${y}q9,-14 18,0t18,0t18,0t18,0`).join("");
const FLOWER = Array.from({ length: 8 }, (_, k) => {
  const a = (k * Math.PI) / 8;
  const [dx, dy] = [30 * Math.cos(a), 30 * Math.sin(a)];
  return `M${(492 - dx).toFixed(1)},${(204 - dy).toFixed(1)}L${(492 + dx).toFixed(1)},${(204 + dy).toFixed(1)}`;
}).join("");

/** The lamp over the table and its light: in its colour, or as grey dashes where no eye sees it. */
function Lamp({ nm }: { nm: number }) {
  const colour = spectral(nm);
  const seen = nm >= UNSEEN_TO_NM;
  return (
    <g>
      {seen && <path d={`M256,30H304L540,${SCENE.table}H20Z`} fill={colour} fillOpacity={0.1} />}
      <g stroke={colour} strokeOpacity={seen ? 0.35 : 0.5} strokeDasharray={seen ? undefined : "2 7"}>
        {[90, 180, 262, 370, 470].map((x) => (
          <line
            key={x}
            x1={SCENE.lamp + (x - SCENE.lamp) * 0.1}
            y1={34}
            x2={SCENE.lamp + (x - SCENE.lamp) * 0.34}
            y2={82}
          />
        ))}
      </g>
      <path d="M280,0V8M250,28L262,8H298L310,28Z" fill="rgb(70 70 84)" stroke={PALE} strokeWidth={1.5} />
      <rect x={254} y={27} width={52} height={5} rx={2} fill={colour} />
    </g>
  );
}

/** One thing, its glow over what little is seen of it in the dark. */
function Item({ thing, nm }: { thing: Thing; nm: number }) {
  const share = returned(thing, nm);
  const fill = glowing(thing, share);
  if (thing === "yellow") return <path data-glow={thing} d={WAVES} fill="none" stroke={fill} strokeWidth={7} />;
  if (thing === "pink") return <path data-glow={thing} d={FLOWER} fill="none" stroke={fill} strokeWidth={4} />;
  if (thing === "shirt") {
    return (
      <g>
        <ellipse cx={100} cy={164} rx={82} ry={84} fill={FULL.shirt} fillOpacity={0.2 * share} />
        <path data-glow={thing} d={SHIRT} fill={fill} stroke={PALE} strokeOpacity={0.5} strokeLinejoin="round" />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx={262} cy={200} rx={62} ry={74} fill={FULL.tonic} fillOpacity={0.2 * share} />
      <path data-glow={thing} d="M233,158H291L285,258H239Z" fill={fill} />
      <path d="M230,134L238,260H286L294,134" fill="none" stroke={PALE} strokeOpacity={0.8} strokeWidth={2} />
    </g>
  );
}

/**
 * The dark room: over the table a lamp of one wavelength, under it the shirt on its line, the glass of tonic water
 * and an invented banknote printed with the two markers' dyes. Drawn as through a filter that holds the lamp's own
 * light back, so what is bright is the things' own light; the one looked at has a line under its name.
 */
export function SceneView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.fluorescence.scene.${key}`, o);
  const nm = setup.lamp_nm;
  const chosen = MIDDLE[setup.thing];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fluorescence.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} fill={DARK} />
      <Lamp nm={nm} />
      <g stroke={PALE} strokeOpacity={0.6}>
        <path d="M16,92Q100,102 184,92" fill="none" />
        <line x1={14} y1={SCENE.table} x2={546} y2={SCENE.table} />
      </g>
      <rect {...NOTE} rx={3} fill="rgb(30 30 38)" stroke={PALE} strokeOpacity={0.6} />
      {THINGS.map((thing) => (
        <Item key={thing} thing={thing} nm={nm} />
      ))}
      <g fill={PALE} fontSize={16}>
        <text x={14} y={26}>
          {s("lamp", { nm: formatNumber(nm, 0, locale) })}
        </text>
        {nm < UNSEEN_TO_NM && (
          <text x={14} y={47}>
            {s("unseen")}
          </text>
        )}
        {THINGS.map((thing) => (
          <text key={thing} x={MIDDLE[thing]} y={282} textAnchor="middle">
            {s(thing)}
          </text>
        ))}
      </g>
      <line x1={chosen - 28} y1={290} x2={chosen + 28} y2={290} stroke={PALE} strokeWidth={3} strokeLinecap="round" />
    </svg>
  );
}

/** The small charts' frame, in its own units. */
const CHART = { width: 320, left: 30, right: 310 };
const SPECTRUM = { from: LAMP_FROM_NM, to: 720, left: 12, top: 24, foot: 132 };

/**
 * One dye's two measured spectra over the wavelength: grey with a line what it swallows, in its colours what it sends
 * out, each with its greatest value as high as the picture; and the lamp as a dashed line.
 */
export function SpectrumView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.fluorescence.chart.${key}`);
  const { from, to, left, top, foot } = SPECTRUM;
  const x = (nm: number) => left + ((nm - from) / (to - from)) * (CHART.right - left);
  const y = (part: number) => foot - part * (foot - top);
  const { emits, emits_from_nm } = DYES[setup.thing];
  const takes = Array.from({ length: (LAMP_TO_NM - from) / STEP_NM + 1 }, (_, k) => {
    const nm = from + STEP_NM * k;
    return [x(nm), y(absorbs(setup.thing, nm))] as const;
  });
  const wide = x(from + STEP_NM) - left + 0.3;
  const lamp = x(setup.lamp_nm);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} 178`}
      role="img"
      aria-label={t("experiments.fluorescence.view_spectrum")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g shapeRendering="crispEdges">
        {emits.map((part, k) => {
          const nm = emits_from_nm + STEP_NM * k;
          return (
            <rect key={nm} x={x(nm) - wide / 2} y={y(part)} width={wide} height={foot - y(part)} fill={spectral(nm)} />
          );
        })}
        {Array.from({ length: (to - from) / STEP_NM }, (_, k) => from + STEP_NM * k).map((nm) => (
          <rect key={nm} x={x(nm)} y={foot + 2} width={wide} height={5} fill={spectral(nm + STEP_NM / 2)} />
        ))}
      </g>
      <polygon
        points={points([[left, foot], ...takes, [x(LAMP_TO_NM), foot]])}
        fill="currentColor"
        fillOpacity={0.18}
      />
      <polyline points={points(takes)} fill="none" stroke="currentColor" strokeWidth={1.6} />
      <line x1={left} y1={foot} x2={CHART.right} y2={foot} stroke="currentColor" />
      <line x1={lamp} y1={15} x2={lamp} y2={foot} stroke="currentColor" strokeWidth={1.6} strokeDasharray="4 3" />
      <g fontSize={9} className="fill-current">
        <text x={Math.max(lamp, 30)} y={11} textAnchor="middle">
          {c("lamp")}
        </text>
        {[300, 400, 500, 600, 700].map((nm) => (
          <text key={nm} x={x(nm)} y={foot + 17} textAnchor="middle">
            {nm}
          </text>
        ))}
        <text x={CHART.right} y={foot + 28} textAnchor="end">
          {c("axis")}
        </text>
        <rect x={left} y={166} width={10} height={7} fillOpacity={0.18} stroke="currentColor" />
        <text x={left + 15} y={173}>
          {c("takes")}
        </text>
        <rect x={160} y={166} width={10} height={7} fill={FULL[setup.thing]} />
        <text x={175} y={173}>
          {c("sends")}
        </text>
      </g>
    </svg>
  );
}

const LEVELS = { most: 4.4, top: 20, foot: 146, lamp: 104, own: 236 };

/** An upright arrow from `from` to `to`. */
function Arrow({
  x,
  from,
  to,
  colour,
  faint,
}: {
  x: number;
  from: number;
  to: number;
  colour: string;
  faint?: boolean;
}) {
  const back = to < from ? 6.5 : -6.5;
  return (
    <path
      d={`M${x},${from}V${to}m-4.5,${back}l4.5,${-back}l4.5,${back}`}
      fill="none"
      stroke={colour}
      strokeWidth={3}
      strokeDasharray={faint ? "3 5" : undefined}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  );
}

/**
 * One quantum's way as heights of energy: up with the lamp's, down in small steps that warm the dye, and down again
 * as light of the thing's own. Where the dye hardly swallows the lamp's light, its arrow is dotted and nothing follows.
 */
export function LevelView({ setup, shown }: { setup: Setup; shown: FluorescenceFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const l = (key: string, o?: Record<string, string>) => t(`experiments.fluorescence.levels.${key}`, o);
  const ev = (v: number) => `${formatNumber(v, 2, locale)} eV`;
  const y = (v: number) => LEVELS.foot - (v / LEVELS.most) * (LEVELS.foot - LEVELS.top);
  const [lamp, own] = [y(shown.lamp_ev), y(shown.light_ev)];
  const steps = 5;
  const [run, fall] = [(LEVELS.own - LEVELS.lamp - 24) / steps, (own - lamp) / steps];
  const warms = shown.loss_ev >= 0.05;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} 168`}
      role="img"
      aria-label={t("experiments.fluorescence.view_levels")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor">
        <line x1={CHART.left} y1={LEVELS.top - 4} x2={CHART.left} y2={LEVELS.foot} />
        <line x1={CHART.left} y1={LEVELS.foot} x2={CHART.right} y2={LEVELS.foot} strokeWidth={2} />
        <line x1={204} y1={own} x2={CHART.right} y2={own} strokeWidth={2} strokeOpacity={shown.glows ? 1 : 0.35} />
      </g>
      <Arrow x={LEVELS.lamp} from={LEVELS.foot - 2} to={lamp} colour={spectral(setup.lamp_nm)} faint={!shown.glows} />
      {shown.glows && <Arrow x={LEVELS.own} from={own + 2} to={LEVELS.foot - 3} colour={FULL[setup.thing]} />}
      {shown.glows && warms && (
        <path
          data-part="warmth"
          d={`M${LEVELS.lamp + 10},${lamp}${`h${run.toFixed(1)}v${fall.toFixed(2)}`.repeat(steps)}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.4}
        />
      )}
      <g fontSize={9} className="fill-current">
        {[0, 1, 2, 3, 4].map((v) => (
          <text key={v} x={CHART.left - 4} y={y(v) + 3} textAnchor="end">
            {formatNumber(v, 0, locale)}
          </text>
        ))}
        <text x={4} y={10}>
          {l("axis")}
        </text>
        <text x={LEVELS.lamp - 9} y={y(shown.lamp_ev / 2) + 3} textAnchor="end">
          {ev(shown.lamp_ev)}
        </text>
        <text x={LEVELS.lamp} y={LEVELS.foot + 14} textAnchor="middle">
          {l("lamp")}
        </text>
        <text x={LEVELS.own} y={LEVELS.foot + 14} textAnchor="middle">
          {l("own")}
        </text>
        {shown.glows ? (
          <text x={LEVELS.own + 9} y={y(shown.light_ev / 2) + 3}>
            {ev(shown.light_ev)}
          </text>
        ) : (
          <text x={LEVELS.lamp + 12} y={y(0.7)}>
            {l("passes")}
          </text>
        )}
        {shown.glows && warms && (
          <text x={CHART.right} y={Math.min((lamp + own) / 2 + 3, own - 5)} textAnchor="end">
            {l("warmth", { ev: ev(shown.loss_ev) })}
          </text>
        )}
      </g>
    </svg>
  );
}

const SHIRTS = { left: 34, top: 22, foot: 148, most: 1.3 };
const LINES = [
  { key: "none", hue: 1 },
  { key: "some", hue: 2 },
  { key: "more", hue: 0 },
] as const;

/**
 * The shirt by day: how much light of each wavelength leaves it for what falls on it, without brightener, with some
 * and with more; dashed the line above which more leaves than falls.
 */
export function ShirtView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.fluorescence.shirt.${key}`, o);
  const { left, top, foot, most } = SHIRTS;
  const x = (nm: number) => left + ((nm - SHIRT_FROM_NM) / (SHIRT_TO_NM - SHIRT_FROM_NM)) * (CHART.right - left);
  const y = (part: number) => foot - (part / most) * (foot - top);
  const shirts = BRIGHTENERS.map(byDay);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} 190`}
      role="img"
      aria-label={t("experiments.fluorescence.view_shirt")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor">
        <path d={`M${left},${top}V${foot}H${CHART.right}`} fill="none" />
        <line x1={left} y1={y(1)} x2={CHART.right} y2={y(1)} strokeDasharray="4 3" />
      </g>
      {shirts.map(({ factors }, k) => (
        <polyline
          key={LINES[k].key}
          points={points(factors.map((part, i) => [x(SHIRT_FROM_NM + STEP_NM * i), y(part)] as const))}
          fill="none"
          stroke={hue(LINES[k].hue)}
          strokeWidth={2.2}
        />
      ))}
      <g fontSize={9} className="fill-current">
        {[0, 0.5, 1].map((part) => (
          <text key={part} x={left - 4} y={y(part) + 3} textAnchor="end">
            {formatNumber(100 * part, 0, locale)}
          </text>
        ))}
        {[400, 500, 600, 700].map((nm) => (
          <text key={nm} x={x(nm)} y={foot + 11} textAnchor={nm === SHIRT_TO_NM ? "end" : "middle"}>
            {nm}
          </text>
        ))}
        <text x={4} y={10}>
          {w("up")}
        </text>
        <text x={CHART.right} y={foot + 22} textAnchor="end">
          {w("along")}
        </text>
        <text x={CHART.right} y={y(1) - 5} textAnchor="end">
          {w("falls")}
        </text>
        {shirts.map(({ peak }, k) => (
          <g key={LINES[k].key}>
            <line
              x1={left + 94 * k}
              y1={182}
              x2={left + 94 * k + 12}
              y2={182}
              stroke={hue(LINES[k].hue)}
              strokeWidth={2.2}
            />
            <text x={left + 94 * k + 16} y={185}>
              {w(LINES[k].key, { peak: formatNumber(100 * (k === 0 ? CLOTH : peak), 0, locale) })}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
