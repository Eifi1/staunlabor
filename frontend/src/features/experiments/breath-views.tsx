/**
 * The drawings of Caesar's last breath's page: `SceneView`, `ShareChart`, `LadderView`, and
 * `amount` and `inWords`, a count as a number or before a power of ten.
 *
 * Apart from `breath-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `breath-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/breath.ts`).
 */

import { splitPowerOfTen, superscriptNumber } from "@eifi1/ui-kit";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ARM, bars, BREATH_L, FEW, figures, GLASS_L, STEP, type BreathFigures, type Mix } from "./simulate/breath";
import { STAGE, VIEW_FRAME } from "./stage";

/** The marked molecules' colour, and the air's and the water's. */
const MARK_HUE = 4;
const PLAIN_HUE = 2;

/** A count for a tile: as it is up to a hundred thousand, beyond (and far below one) a figure
 *  before a power of ten, which stands with the unit. */
export function amount(n: number): { value: number; digits: number; unit?: string } {
  if (n === 0) return { value: 0, digits: 0 };
  if (n < 0.01 || n >= 1e5) {
    const { mantissa, exponent } = splitPowerOfTen(n, { digits: 2 });
    return { value: mantissa, digits: 2, unit: `·10${superscriptNumber(exponent)}` };
  }
  return { value: n, digits: Number.isInteger(n) || n >= 100 ? 0 : 2 };
}

/** The same as one piece of text. */
export function inWords(n: number, locale: string): string {
  const { value, digits, unit } = amount(n);
  return `${formatNumber(value, digits, locale)}${unit ?? ""}`;
}

type Shape = "breath" | "glass" | "drop";

/** What the portion taken out looks like: a breath, or by its size a drop or a glass. */
export const shapeOf = (mix: Mix): Shape =>
  mix.into === "atmosphere" ? "breath" : mix.taken_l < 0.005 ? "drop" : "glass";

/** Whether a point of the square from −1 to 1 (y down) lies inside a shape, a little off its edge. */
function inside(shape: Shape, x: number, y: number): boolean {
  if (shape === "breath") return x * x + y * y < 0.86;
  if (shape === "glass") return Math.abs(x) < 0.6 - 0.12 * y && y > -0.6 && y < 0.9;
  return x * x + (y - 0.35) ** 2 < 0.3 || (y < 0.35 && y > -0.7 && Math.abs(x) < 0.34 * (y + 1));
}

/** A number in [0, 1) that looks thrown, the same for the same `k` and `phase`: molecules lie in no pattern. */
function thrown(k: number, phase: number): number {
  const v = Math.sin(k * 12.9898 + phase * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

/** `count` places thrown into a shape, another set for every `phase`. */
function placesIn(shape: Shape, count: number, phase: number): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 1; out.length < count && k < 40 * (count + 10); k += 1) {
    const x = 2 * thrown(2 * k, phase) - 1;
    const y = 2 * thrown(2 * k + 1, phase) - 1;
    if (inside(shape, x, y)) out.push([x, y]);
  }
  return out;
}

/** The scene in its own units: the whole on the left, the portion on the right. */
const SCENE = { width: 560, height: 264, wholeX: 118, portionX: 420, y: 134, r: 92, earth: 52, sky: 84 };
/** The dots drawn in a portion, the most marked ones among them, and those drawn in the whole. */
const DOTS = 200;
const MOST_MARKED = 40;
const IN_WHOLE = 36;
const PLAIN_PLACES: Record<Shape, [number, number][]> = {
  breath: placesIn("breath", DOTS, 0.13),
  glass: placesIn("glass", DOTS, 0.13),
  drop: placesIn("drop", DOTS, 0.13),
};

const TURN = Math.PI * (3 - Math.sqrt(5));
/** The marked molecules' places in the whole: in the ring of air, or in the basin of water. */
const IN_AIR = Array.from({ length: IN_WHOLE }, (_, k): [number, number] => {
  const far = SCENE.earth + 6 + ((k * 0.7548776662466927 + 0.3) % 1) * (SCENE.sky - SCENE.earth - 12);
  return [SCENE.wholeX + far * Math.cos(k * TURN), SCENE.y + far * Math.sin(k * TURN)];
});
const IN_WATER = Array.from({ length: IN_WHOLE }, (_, k): [number, number] => [
  SCENE.wholeX - 84 + 168 * ((k * 0.7548776662466927 + 0.4) % 1),
  SCENE.y - 26 + 80 * ((k * 0.5698402909980532 + 0.2) % 1),
]);

const smooth = (u: number) => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};

/** The whole: the earth in its ring of air, or a basin of water with a waved top. */
function WholeBody({ air }: { air: boolean }) {
  const hue = useChartHue();
  const { wholeX: x, y, earth, sky } = SCENE;
  if (air) {
    return (
      <>
        <circle cx={x} cy={y} r={sky} fill={hue(PLAIN_HUE)} fillOpacity={0.16} />
        <circle cx={x} cy={y} r={earth} className="fill-current" fillOpacity={0.3} stroke="currentColor" />
      </>
    );
  }
  const top = y - 40;
  const waves = Array.from({ length: 6 }, (_, k) => `q8,${k % 2 ? 10 : -10} 16,0 t16,0`).join(" ");
  return (
    <path
      d={`M${x - 96},${top} ${waves} V${y + 64} Q${x},${y + 82} ${x - 96},${y + 64} Z`}
      fill={hue(PLAIN_HUE)}
      fillOpacity={0.2}
      stroke={hue(PLAIN_HUE)}
    />
  );
}

/** The portion's outline: a breath of air, a glass, a drop. */
function PortionBody({ shape }: { shape: Shape }) {
  const hue = useChartHue();
  const { portionX, y, r } = SCENE;
  const at = `translate(${portionX},${y}) scale(${r})`;
  const line = { stroke: "currentColor", strokeWidth: 0.022, fill: hue(PLAIN_HUE), fillOpacity: 0.08 };
  if (shape === "breath") return <circle transform={at} r={1} strokeDasharray="0.05 0.05" {...line} />;
  if (shape === "drop") {
    return (
      <path
        transform={at}
        d="M0,-1 C.1,-.6 .62,-.15 .62,.35 A.62,.62 0 1 1 -.62,.35 C-.62,-.15 -.1,-.6 0,-1 Z"
        {...line}
      />
    );
  }
  return (
    <g transform={at}>
      <path d="M-.69,-.66 L-.52,.95 H.52 L.69,-.66 Z" {...line} stroke="none" />
      <path d="M-.72,-.95 L-.52,.95 H.52 L.72,-.95" {...line} fill="none" />
    </g>
  );
}

/**
 * The whole on the left with the marked molecules spread through it, the portion taken out
 * on the right: `DOTS` plain dots for its countless molecules, and every marked one it holds
 * drawn large (at most `MOST_MARKED`). On the way (`flight` from 0 to 1) the dots cross over.
 */
export function SceneView({
  mix,
  shown,
  marked,
  phase,
  flight,
}: {
  mix: Mix;
  shown: BreathFigures;
  /** Marked molecules in the portion last taken, or null before the first. */
  marked: number | null;
  /** Another set of places for every portion. */
  phase: number;
  flight: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.breath.scene.${key}`, o);
  const shape = shapeOf(mix);
  const air = mix.into === "atmosphere";
  const { width, height, wholeX, portionX, y, r } = SCENE;
  const spread = air ? IN_AIR : IN_WATER;
  const from: [number, number] = [wholeX + SCENE.sky, y];
  const dot = ([px, py]: [number, number], k: number, big: boolean) => {
    const u = smooth(flight * 1.8 - 0.8 * ((k * 0.618) % 1));
    if (u <= 0) return null;
    return (
      <circle
        key={`${big ? "m" : "p"}${k}`}
        cx={from[0] + (portionX + px * r - from[0]) * u}
        cy={from[1] + (y + py * r - from[1]) * u}
        r={big ? 5.5 : 1.8}
        fill={big ? hue(MARK_HUE) : "currentColor"}
        fillOpacity={big ? 1 : 0.5}
      />
    );
  };
  const drawn = marked === null ? 0 : Math.min(marked, MOST_MARKED);
  const landed = marked !== null && flight >= 1;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.breath.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <WholeBody air={air} />
      {spread.map(([cx, cy], k) => (
        <circle key={k} cx={cx} cy={cy} r={3.2} fill={hue(MARK_HUE)} />
      ))}
      <PortionBody shape={shape} />
      {marked !== null && PLAIN_PLACES[shape].map((place, k) => dot(place, k, false))}
      {placesIn(shape, drawn, phase + 0.5).map((place, k) => dot(place, k, true))}
      <g stroke="currentColor" strokeWidth={2} fill="none">
        <path d={`M232,${height - 34} H306 m-9,-6 l9,6 l-9,6`} />
      </g>
      <g className="fill-current" textAnchor="middle" fontSize={15}>
        <text x={wholeX} y={24}>
          {s(mix.into)}
        </text>
        <text x={wholeX} y={height - 12}>
          {s("marked", { n: inWords(shown.poured, locale) })}
        </text>
        <text x={portionX} y={24}>
          {s(shape)}
        </text>
        {landed && (
          <text x={portionX} y={height - 12} fontWeight={700} fill={hue(MARK_HUE)}>
            {s("marked", { n: inWords(marked, locale) })}
          </text>
        )}
      </g>
    </svg>
  );
}

/** The chart in its own units. */
const CHART = { width: 320, height: 170, left: 40, right: 312, base: 134, top: 22 };

/** The numbers written under the bars: few enough not to touch. */
function everyNth(size: number): number {
  return size <= 12 ? 1 : size <= 24 ? 2 : 5;
}

/**
 * How often a portion holds how many marked molecules: Poisson's chances as outlines, the
 * portions taken so far as filled bars. Many on average, the bars stand for the difference
 * from it, from four spreads below to four above.
 */
export function ShareChart({
  shown,
  counts,
  takes,
}: {
  shown: BreathFigures;
  counts: readonly number[];
  takes: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.breath.chart.${key}`);
  const chances = bars(shown.expected);
  const shares = counts.map((n) => (takes > 0 ? n / takes : 0));
  const most = Math.max(...chances, ...shares);
  const many = shown.expected > FEW;
  const size = chances.length;
  const wide = (CHART.right - CHART.left) / size;
  const tall = (share: number) => (share / most) * (CHART.base - CHART.top);
  const nth = everyNth(size);
  const labels = many
    ? [0, ARM, 2 * ARM].map((j) => {
        const off = (j - ARM) * STEP * shown.spread;
        return {
          j,
          text: j === ARM ? inWords(shown.expected, locale) : `${off < 0 ? "−" : "+"}${inWords(Math.abs(off), locale)}`,
        };
      })
    : chances
        .map((_, j) => ({ j, text: `${j}${j === size - 1 ? "+" : ""}` }))
        .filter(({ j }) => j % nth === 0 || nth === 1);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.breath.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shares.map((share, j) => (
        <rect
          key={j}
          x={CHART.left + j * wide + wide * 0.14}
          y={CHART.base - tall(share)}
          width={wide * 0.72}
          height={tall(share)}
          fill={hue(MARK_HUE)}
          fillOpacity={0.55}
        />
      ))}
      {chances.map((chance, j) => (
        <rect
          key={j}
          x={CHART.left + j * wide + wide * 0.06}
          y={CHART.base - tall(chance)}
          width={wide * 0.88}
          height={tall(chance)}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.3}
        />
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <g className="fill-current" fontSize={10}>
        <text x={CHART.left - 4} y={CHART.top + 4} textAnchor="end">
          {`${formatNumber(100 * most, 0, locale)} %`}
        </text>
        <text x={CHART.left - 4} y={CHART.base} textAnchor="end">
          0
        </text>
        {labels.map(({ j, text }) => (
          <text
            key={j}
            x={many && j === 0 ? CHART.left : many && j > ARM ? CHART.right : CHART.left + (j + 0.5) * wide}
            y={CHART.base + 13}
            textAnchor={many && j === 0 ? "start" : many && j > ARM ? "end" : "middle"}
          >
            {text}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 7} textAnchor="middle">
          {c(many ? "axis_many" : "axis")}
        </text>
        <text x={4} y={12}>
          {c("share")}
        </text>
      </g>
    </svg>
  );
}

/** The two ladders of powers of ten, from one molecule to the whole. */
const LADDER = { width: 340, height: 178, left: 16, right: 324, most: 47, base: 152 };

/**
 * One molecule, a portion and the whole on a scale of powers of ten: the air's two steps are
 * alike, so about one molecule comes back; the water's first is three powers of ten longer
 * than its second, so a thousand do.
 */
export function LadderView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (count: number) => LADDER.left + (Math.log10(count) / LADDER.most) * (LADDER.right - LADDER.left);
  const l = (key: string) => t(`experiments.breath.ladder.${key}`);
  const row = (y: number, mix: Mix, portion: string, whole: string) => {
    const f = figures(mix);
    const stops = [1, f.taken, f.whole];
    const steps = [f.taken, f.portions];
    return (
      <g key={whole}>
        {steps.map((step, k) => (
          <g key={k}>
            <line
              x1={x(stops[k])}
              y1={y}
              x2={x(stops[k + 1])}
              y2={y}
              stroke={hue(k === 0 ? MARK_HUE : PLAIN_HUE)}
              strokeWidth={5}
            />
            <text x={(x(stops[k]) + x(stops[k + 1])) / 2} y={y - 9} textAnchor="middle" fontSize={11}>
              {`× ${inWords(step, locale)}`}
            </text>
          </g>
        ))}
        {stops.map((stop, k) => (
          <circle key={k} cx={x(stop)} cy={y} r={5} />
        ))}
        {[l("molecule"), l(portion), l(whole)].map((name, k) => (
          <text
            key={name}
            x={k === 0 ? LADDER.left - 6 : k === 2 ? LADDER.right + 6 : x(stops[k])}
            y={y + 18}
            textAnchor={k === 0 ? "start" : k === 2 ? "end" : "middle"}
            fontSize={11}
          >
            {name}
          </text>
        ))}
      </g>
    );
  };
  return (
    <svg
      viewBox={`0 0 ${LADDER.width} ${LADDER.height}`}
      role="img"
      aria-label={t("experiments.breath.view_ladder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current">
        {row(34, { into: "atmosphere", poured_l: BREATH_L, taken_l: BREATH_L }, "breath", "atmosphere")}
        {row(100, { into: "sea", poured_l: GLASS_L, taken_l: GLASS_L }, "glass", "sea")}
        <line x1={LADDER.left} y1={LADDER.base} x2={LADDER.right} y2={LADDER.base} stroke="currentColor" />
        {[0, 10, 20, 30, 40].map((power) => (
          <g key={power}>
            <line
              x1={x(10 ** power)}
              y1={LADDER.base - 3}
              x2={x(10 ** power)}
              y2={LADDER.base + 3}
              stroke="currentColor"
            />
            <text x={x(10 ** power)} y={LADDER.base + 16} textAnchor="middle" fontSize={10}>
              {power === 0 ? "1" : `10${superscriptNumber(power)}`}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
