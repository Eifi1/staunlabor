/**
 * The drawings of the leaf and its light: `LeafView` (the leaf with what goes in and out, and
 * beside it a day's making against a day's burning), `CurveChart` (what each leaf keeps over the
 * light), `BalanceChart` (a day's sugar over the light, both leaves) and `ColourView` (red,
 * green and blue in weak and in strong light).
 *
 * Apart from `leaf-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `leaf-sections.tsx` the text below it, and this file the
 * drawings. Every number drawn is the port's (`simulate/leaf.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COLOURS,
  DAY_H,
  extra,
  figures,
  LEAVES,
  MOST_LIGHT,
  type Colour,
  type Kind,
  type LeafFigures,
  type Setup,
} from "./simulate/leaf";
import { STAGE, VIEW_FRAME } from "./stage";

const SUN_HUE = 3;
const SHADE_HUE = 1;
const HUE_OF: Readonly<Record<Kind, number>> = { sun: SUN_HUE, shade: SHADE_HUE };
/** Things in their own colours: the light, the leaf, what is made and what is burnt. */
const LIGHT = "#fbbf24";
const LEAF: Readonly<Record<Kind, string>> = { sun: "#7fae3a", shade: "#2f7d4a" };
const MADE = "#4a9d4f";
const BURNT = "#d9663b";
/** Letters over a line: a rim in the frame's own colour. */
const RIM = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;

// ── the leaf and its day ─────────────────────────────────────────────────────

const SCENE = { width: 480, height: 300 };
/** The leaf's half of the scene: its middle, the rays' ends, the gases' two paths. */
const PLANT = { x: 102, y: 140, raysTop: 34, raysFoot: 96, in: 58, out: 146, gasTop: 178, gasFoot: 244 };
const RAYS = 10;
/** The day's half: midnight to midnight, what is made above the line, what is burnt below. */
const DAY = { left: 244, right: 468, top: 36, foot: 226 };
/** An arrow's thickness for the most a leaf takes up, 26 µmol/(m²·s), and for the least that shows. */
const ARROW = { most: 20, full: 26, least: 1.5 };

const thickness = (rate: number) =>
  rate > 0 ? Math.max(ARROW.least, ARROW.most * Math.sqrt(Math.min(1, rate / ARROW.full))) : 0;

/** Carbon dioxide on its way up into the leaf or down out of it, the thicker the more. */
function Gas({ x, rate, up, fill }: { x: number; rate: number; up: boolean; fill: string }) {
  const thick = thickness(rate);
  if (thick === 0) return null;
  const [from, to] = up ? [PLANT.gasFoot, PLANT.gasTop] : [PLANT.gasTop, PLANT.gasFoot];
  const head = 8 + thick * 0.6;
  const neck = to + (up ? head : -head);
  const wide = thick / 2 + 5;
  return (
    <path
      d={`M${x - thick / 2},${from} V${neck} H${x - wide} L${x},${to} L${x + wide},${neck} H${x + thick / 2} V${from} Z`}
      fill={fill}
    />
  );
}

/** The leaf under its light: the sun's small and light green, the shade's broad and dark. */
function Plant({ setup, shown }: { setup: Setup; shown: LeafFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.leaf.scene.${key}`);
  const n = (v: number, digits = 1) => formatNumber(v, digits, locale);
  const { x, y } = PLANT;
  const rays = setup.light_umol > 0 ? Math.min(RAYS, Math.round(1 + 2.7 * Math.log10(1 + setup.light_umol))) : 0;
  const size = setup.kind === "sun" ? 0.86 : 1.05;
  return (
    <g>
      <g stroke={LIGHT} strokeWidth={3} strokeLinecap="round">
        {Array.from({ length: rays }, (_, k) => {
          const at = x + (k - (rays - 1) / 2) * 15;
          return <line key={k} x1={at + 12} y1={PLANT.raysTop} x2={at} y2={PLANT.raysFoot} />;
        })}
      </g>
      <g transform={`translate(${x},${y}) scale(${size})`} strokeLinecap="round">
        <path
          d="M-84,14 C-52,-34 34,-46 78,-14 C44,30 -30,42 -84,14 Z"
          fill={LEAF[setup.kind]}
          stroke="currentColor"
          strokeWidth={1.6}
        />
        <path
          d="M-94,20 C-50,10 20,-2 66,-11 M-46,9 L-30,-15 M-14,2 L2,-24 M18,-4 L34,-26 M-46,9 L-28,24 M-14,2 L6,20 M18,-4 L38,10"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.4}
        />
      </g>
      <Gas x={PLANT.in} rate={shown.gross} up fill={MADE} />
      <Gas x={PLANT.out} rate={shown.breath} up={false} fill={BURNT} />
      <g fontSize={12} className="fill-current" textAnchor="middle">
        <text x={x} y={22}>
          {`${n(setup.light_umol)} µmol/(m²·s)`}
        </text>
        <text x={PLANT.in} y={262}>
          {w("in")}
        </text>
        <text x={PLANT.out} y={262}>
          {w("out")}
        </text>
        <text x={PLANT.in} y={280} fontWeight={600}>
          {n(shown.gross)}
        </text>
        <text x={PLANT.out} y={280} fontWeight={600}>
          {n(shown.breath)}
        </text>
      </g>
    </g>
  );
}

/** A day from midnight to midnight: the light's hours round noon, the green made in them, the red burnt in all. */
function Day({ setup, shown }: { setup: Setup; shown: LeafFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, o: Record<string, string>) => t(`experiments.leaf.scene.${key}`, o);
  const g = (v: number) => formatNumber(v, 1, locale);
  const { left, right, top, foot } = DAY;
  const x = (hour: number) => left + (hour / DAY_H) * (right - left);
  const [dawn, dusk] = [(DAY_H - setup.hours) / 2, (DAY_H + setup.hours) / 2];
  const line = top + ((foot - top) * shown.gross) / (shown.gross + shown.breath);
  return (
    <g>
      <rect x={left} y={top} width={right - left} height={foot - top} className="fill-current" fillOpacity={0.14} />
      <rect x={x(dawn)} y={top} width={x(dusk) - x(dawn)} height={foot - top} fill={LIGHT} fillOpacity={0.3} />
      <rect x={x(dawn)} y={top} width={x(dusk) - x(dawn)} height={line - top} fill={MADE} />
      <rect x={left} y={line} width={right - left} height={foot - line} fill={BURNT} />
      <line x1={left} x2={right} y1={line} y2={line} stroke="currentColor" strokeWidth={1.6} />
      <rect x={left} y={top} width={right - left} height={foot - top} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        {[0, 6, 12, 18, 24].map((hour) => (
          <text key={hour} x={x(hour)} y={foot + 14} textAnchor={hour === 0 ? "start" : hour === 24 ? "end" : "middle"}>
            {hour === 24 ? "24 h" : formatNumber(hour, 0, locale)}
          </text>
        ))}
      </g>
      <g fontSize={12} className="fill-current">
        <rect x={left} y={13} width={11} height={11} fill={MADE} />
        <text x={left + 17} y={23}>
          {w("made", { g: g(shown.made_g) })}
        </text>
        <rect x={left} y={252} width={11} height={11} fill={BURNT} />
        <text x={left + 17} y={262}>
          {w("burnt", { g: g(shown.burnt_g) })}
        </text>
        <text x={left + 17} y={282} fontWeight={600}>
          {w("left", { g: g(shown.left_g) })}
        </text>
      </g>
    </g>
  );
}

/** The leaf in its light, and its day beside it: it grows if the green area is larger than the red. */
export function LeafView({ setup, shown }: { setup: Setup; shown: LeafFigures }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.leaf.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Plant setup={setup} shown={shown} />
      <Day setup={setup} shown={shown} />
    </svg>
  );
}

// ── the curve ────────────────────────────────────────────────────────────────

const CHART = { width: 440, height: 300, left: 34, right: 424, top: 24, base: 232, lowest: -3 };
const POINTS = 100;
/** Up to this light the chart shows only the dim end, where the leaves break even. */
const DIM = { end: 200, most: 11, ticks: [0, 50, 100, 150, 200], rates: [0, 5, 10] };
const BRIGHT = { end: MOST_LIGHT, most: 23, ticks: [0, 500, 1000, 1500, 2000], rates: [0, 5, 10, 15, 20] };

const KINDS: readonly Kind[] = ["sun", "shade"];

/** The two leaves' names under a chart, each with its line. */
function Names({ y, chosen }: { y: number; chosen?: Kind }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <g fontSize={12} className="fill-current">
      {KINDS.map((kind, k) => (
        <g key={kind}>
          <line
            x1={34 + k * 200}
            x2={56 + k * 200}
            y1={y - 4}
            y2={y - 4}
            stroke={hue(HUE_OF[kind])}
            strokeWidth={kind === chosen ? 4 : 2.2}
          />
          <text x={62 + k * 200} y={y}>
            {t(`experiments.leaf.kinds.${kind}`)}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * What a square metre of each leaf keeps a second over the light, the chosen one thicker, a dot at
 * the light set. In dim light the chart shows the dim end alone, with the two break-even lights.
 */
export function CurveChart({ setup, shown }: { setup: Setup; shown: LeafFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.leaf.chart.${key}`);
  const { left, right, top, base, lowest } = CHART;
  const span = setup.light_umol <= DIM.end ? DIM : BRIGHT;
  const x = (light: number) => left + (light / span.end) * (right - left);
  const y = (rate: number) => base - ((rate - lowest) / (span.most - lowest)) * (base - top);
  const curve = (kind: Kind) =>
    Array.from({ length: POINTS + 1 }, (_, k) => {
      const light = (k / POINTS) * span.end;
      return `${x(light).toFixed(1)},${y(figures({ ...setup, kind, light_umol: light }).net).toFixed(1)}`;
    }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.leaf.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <line x1={left} x2={right} y1={y(0)} y2={y(0)} stroke="currentColor" strokeDasharray="4 3" />
      {KINDS.map((kind) => (
        <polyline
          key={kind}
          points={curve(kind)}
          fill="none"
          stroke={hue(HUE_OF[kind])}
          strokeWidth={kind === setup.kind ? 3.4 : 1.8}
        />
      ))}
      <circle
        cx={x(setup.light_umol)}
        cy={y(shown.net)}
        r={6}
        fill={hue(HUE_OF[setup.kind])}
        stroke="currentColor"
        strokeWidth={1.6}
      />
      <g fontSize={11} className="fill-current">
        <text x={4} y={14}>
          {c("up")}
        </text>
        <text x={right} y={base + 32} textAnchor="end">
          {c("along")}
        </text>
        {span.rates.map((rate) => (
          <text key={rate} x={left - 5} y={y(rate) + 4} textAnchor="end">
            {formatNumber(rate, 0, locale)}
          </text>
        ))}
        {span.ticks.map((light) => (
          <text key={light} x={x(light)} y={base + 15} textAnchor={light === span.end ? "end" : "middle"}>
            {formatNumber(light, 0, locale)}
          </text>
        ))}
        {span === DIM &&
          KINDS.map((kind) => (
            <g key={kind}>
              <line
                x1={x(LEAVES[kind].even)}
                x2={x(LEAVES[kind].even)}
                y1={y(0)}
                y2={y(0) + 18}
                stroke="currentColor"
              />
              <text x={x(LEAVES[kind].even)} y={y(0) + 29} textAnchor="middle" {...RIM}>
                {formatNumber(LEAVES[kind].even, 0, locale)}
              </text>
            </g>
          ))}
      </g>
      <Names y={286} chosen={setup.kind} />
    </svg>
  );
}

// ── the trick: a day's sum over the light ────────────────────────────────────

const SUM = { width: 440, height: 290, left: 34, right: 424, top: 24, base: 222, lowest: -7, most: 27 };
/** The day the trick speaks of: twelve hours of light. */
const HOURS = 12;

/** A day's sugar over the light, both leaves: where each breaks even, and where they change places. */
export function BalanceChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.leaf.balance.${key}`);
  const { left, right, top, base, lowest, most } = SUM;
  const x = (light: number) => left + (Math.log10(light) / Math.log10(MOST_LIGHT)) * (right - left);
  const y = (grams: number) => base - ((grams - lowest) / (most - lowest)) * (base - top);
  const day = (kind: Kind, light: number) => figures({ kind, light_umol: light, hours: HOURS });
  const curve = (kind: Kind) =>
    Array.from({ length: POINTS + 1 }, (_, k) => {
      const light = Math.min(MOST_LIGHT, MOST_LIGHT ** (k / POINTS));
      return `${x(light).toFixed(1)},${y(day(kind, light).left_g).toFixed(1)}`;
    }).join(" ");
  const n = (v: number) => formatNumber(v, 0, locale);
  const [sun, shade] = [day("sun", 1), day("shade", 1)];
  const level = sun.level_umol;
  return (
    <svg
      viewBox={`0 0 ${SUM.width} ${SUM.height}`}
      role="img"
      aria-label={t("experiments.leaf.view_balance")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <line x1={left} x2={right} y1={y(0)} y2={y(0)} stroke="currentColor" strokeDasharray="4 3" />
      {KINDS.map((kind) => (
        <polyline key={kind} points={curve(kind)} fill="none" stroke={hue(HUE_OF[kind])} strokeWidth={2.6} />
      ))}
      <g fontSize={11} className="fill-current">
        <text x={4} y={14}>
          {c("up")}
        </text>
        <text x={right} y={base + 32} textAnchor="end">
          {c("along")}
        </text>
        {[-5, 0, 5, 10, 15, 20, 25].map((grams) => (
          <text key={grams} x={left - 5} y={y(grams) + 4} textAnchor="end">
            {n(grams)}
          </text>
        ))}
        {[1, 10, 100, 1000].map((light) => (
          <text key={light} x={x(light)} y={base + 15} textAnchor="middle">
            {n(light)}
          </text>
        ))}
        {shade.need_umol !== null && (
          <>
            <line x1={x(shade.need_umol)} x2={x(shade.need_umol)} y1={y(0)} y2={y(0) + 17} stroke="currentColor" />
            <text x={x(shade.need_umol)} y={y(0) + 28} textAnchor="middle" {...RIM}>
              {n(shade.need_umol)}
            </text>
          </>
        )}
        {sun.need_umol !== null && (
          <text x={x(sun.need_umol) + 4} y={y(0) + 14}>
            {n(sun.need_umol)}
          </text>
        )}
        {level !== null && (
          <>
            <circle cx={x(level)} cy={y(day("sun", level).left_g)} r={4} fill="none" stroke="currentColor" />
            <text x={x(level) + 9} y={y(day("sun", level).left_g) + 13}>
              {n(level)}
            </text>
          </>
        )}
      </g>
      <Names y={276} />
    </svg>
  );
}

// ── the colours ──────────────────────────────────────────────────────────────

const COLOUR_ROWS: readonly { colour: Colour; fill: string }[] = [
  { colour: "red", fill: "#d9483b" },
  { colour: "green", fill: "#4a9d4f" },
  { colour: "blue", fill: "#3f6fd1" },
];
/** Weak and strong light, µmol/(m²·s): the ends of what the source reports. */
const WEAK = 30;
const STRONG = 1300;
const GRID = { width: 420, height: 190, names: 10, first: 74, apart: 40, bar: 18, columns: [92, 202, 312], whole: 62 };

/** Red, green and blue: how much a leaf absorbs, and what a thousand more photons bring in weak and in strong light. */
export function ColourView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.leaf.colours.${key}`);
  const { names, first, apart, bar, columns, whole } = GRID;
  const most = (light: number) => Math.max(...COLOUR_ROWS.map(({ colour }) => extra(colour, light)));
  const cells = (colour: Colour) => {
    const [weak, strong] = [extra(colour, WEAK), extra(colour, STRONG)];
    const absorbed = COLOURS[colour][2];
    return [
      { key: "absorbed", share: absorbed, text: `${formatNumber(100 * absorbed, 0, locale)} %` },
      { key: "weak", share: weak / most(WEAK), text: formatNumber(weak, 0, locale) },
      { key: "strong", share: strong / most(STRONG), text: formatNumber(strong, 1, locale) },
    ];
  };
  return (
    <svg
      viewBox={`0 0 ${GRID.width} ${GRID.height}`}
      role="img"
      aria-label={t("experiments.leaf.view_colours")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        {["absorbed", "weak", "strong"].map((key, k) =>
          [1, 2].map((line) => (
            <text key={`${key}${line}`} x={columns[k]} y={10 + line * 15}>
              {w(`${key}_${line}`)}
            </text>
          )),
        )}
      </g>
      {COLOUR_ROWS.map(({ colour, fill }, row) => {
        const y = first + row * apart;
        return (
          <g key={colour} fontSize={12} className="fill-current">
            <text x={names} y={y + 13}>
              {w(colour)}
            </text>
            {cells(colour).map(({ key, share, text }, k) => (
              <g key={key}>
                <rect x={columns[k]} y={y} width={share * whole} height={bar} fill={fill} />
                <text x={columns[k] + share * whole + 4} y={y + 13}>
                  {text}
                </text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
