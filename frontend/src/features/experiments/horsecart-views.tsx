/**
 * The drawings of the page about the horse and the cart: `SceneView`, the two on their way, `PairsView`, horse, cart and ground set apart
 * with the forces on each, and `GripChart`, what ice gives back of the hooves' push.
 *
 * The page (`horsecart-page.tsx`) holds the state and the play, `horsecart-sections.tsx` the text below it. Every number drawn is the
 * port's (`simulate/horsecart.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, type Forces, type Ground, type Setup } from "./simulate/horsecart";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const FRAME = `${VIEW_FRAME} ${STAGE.wide}`;
const TURN = 2 * Math.PI;

/** What the pairs' drawing sets side by side: the three bodies, or horse and cart as one. */
export type Bodies = "apart" | "together";

/** The horse's legs: the hip's or shoulder's place and where in the step the leg is, a walk's four beats. */
const LEGS: readonly (readonly [number, number])[] = [
  [28, 0],
  [33, 0.5],
  [64, 0.25],
  [69, 0.75],
];

/** A horse from the side, 100 wide and 84 high, its hooves at y = 0 and its breast to the right; `step` counts its strides. */
function Horse({ x, y, scale, step }: { x: number; y: number; scale: number; step: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill="currentColor" stroke="currentColor">
      {LEGS.map(([hip, beat]) => {
        const swing = Math.sin(TURN * (step + beat));
        const lift = Math.max(0, Math.cos(TURN * (step + beat)));
        // Standing, the leg is straight; on its way forward the knee goes ahead and the hoof leaves the ground.
        const still = step === 0;
        const hoof = still ? hip : hip + 9 * swing;
        const knee = still ? hip : hip + 5 * swing + 4 * lift;
        return (
          <polyline
            key={hip}
            points={`${hip},-34 ${knee.toFixed(1)},-17 ${hoof.toFixed(1)},${still ? -1 : (-1 - 5 * lift).toFixed(1)}`}
            fill="none"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
      <path
        stroke="none"
        d="M20,-42 C20,-54 30,-56 42,-54 C52,-52 58,-55 64,-59 L78,-79 L80,-84 L84,-79 L98,-66 C100,-62 97,-59 93,-60 L83,-64 L77,-47 C75,-36 70,-31 62,-30 C50,-27 42,-29 34,-30 C24,-30 20,-34 20,-42 Z"
      />
      <path d="M22,-50 C12,-50 13,-38 9,-24" fill="none" strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}

/** A cart from the side, 74 wide, its wheels on y = 0; `turned` is how far they have rolled, in turns. */
function Cart({ x, y, scale, turned }: { x: number; y: number; scale: number; turned: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} stroke="currentColor" fill="none" strokeWidth={2.5}>
      <path d="M0,-46 H74 L70,-23 H4 Z" fill="var(--bg-surface-2)" strokeLinejoin="round" />
      <path d="M2,-35 H72" strokeWidth={1.5} />
      {[18, 56].map((hub) => (
        <g key={hub} transform={`translate(${hub} -12) rotate(${((turned % 1) * 360).toFixed(1)})`}>
          <circle r={11} fill="var(--bg-surface-2)" />
          <path d="M-11,0 H11 M0,-11 V11" strokeWidth={1.5} />
        </g>
      ))}
    </g>
  );
}

/** The scene: so many units a metre, the ground's line, a post every so many metres; the wheels' girth and a stride, m. */
const SCENE = { metre: 40, ground: 150, post: 4 } as const;
const GIRTH_M = (TURN * 11 * 1.25) / SCENE.metre;
const STRIDE_M = 1.8;
/** The ground's colour under the line. */
const GROUND_FILL: Record<Ground, string> = { firm: "#a08058", ice: "#9cc8e0", smooth: "#c9d6e4" };

/** How the two have moved: the way gone, m, and how long the hooves have been slipping, s, a stride a second. */
interface Moved {
  way: number;
  slippedS: number;
}
const strides = ({ way, slippedS }: Moved) => way / STRIDE_M + slippedS;

/** The two on their way, the camera going along: the posts and the marks on the ground pass by. */
export function SceneView({ ground, speed, moved }: { ground: Ground; speed: number; moved: Moved }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, value: string) => t(`experiments.horsecart.view.${key}`, { value });
  const { way } = moved;
  const gone = (way % SCENE.post) * SCENE.metre;
  const { ground: y } = SCENE;
  return (
    <svg viewBox="0 0 400 180" role="img" aria-label={t("experiments.horsecart.view_scene")} className={FRAME}>
      <text x={12} y={22} fontSize={14} fontWeight={600} className="fill-current">
        {p("speed", formatNumber(speed * 3.6, 1, locale))}
      </text>
      <text x={388} y={22} fontSize={14} textAnchor="end" className="fill-current">
        {p("way", formatNumber(way, 1, locale))}
      </text>
      {[0, 1, 2, 3].map((k) => (
        <path
          key={k}
          d={`M${(k * SCENE.post * SCENE.metre + 30 - gone).toFixed(1)},${y} v-34`}
          stroke="currentColor"
          strokeWidth={3}
          opacity={0.3}
        />
      ))}
      <rect x={0} y={y} width={400} height={180 - y} fill={GROUND_FILL[ground]} opacity={0.7} />
      <path d={`M0,${y} H400`} stroke="currentColor" strokeWidth={2} />
      {Array.from({ length: 12 }, (_, k) => (
        <path
          key={k}
          d={`M${(k * SCENE.metre + 10 - (gone % SCENE.metre)).toFixed(1)},${y + 9} l-7,9`}
          stroke="currentColor"
          strokeWidth={1.5}
          opacity={0.6}
        />
      ))}
      <path d={`M145,${y - 38} L262,${y - 54}`} stroke="currentColor" strokeWidth={2.5} />
      <Cart x={55} y={y} scale={1.25} turned={way / GIRTH_M} />
      <Horse x={202} y={y} scale={1.15} step={strides(moved)} />
      <path d={`M273,${y - 34} L281,${y - 71}`} stroke="var(--bg-surface-2)" strokeWidth={3} />
    </svg>
  );
}

/** A force as the page writes it, to the newton; naught without a sign. */
export function newtonText(newtons: number, locale: string): string {
  return `${formatNumber(newtons, 0, locale)}${NBSP}N`;
}

/** What is left of a force on and one back, with its sign: worked out from the rounded figures, so that it agrees with the arrows' numbers. */
function sumText(on: number, back: number, locale: string): string {
  const newtons = Math.round(on) - Math.round(back);
  const sign = newtons === 0 ? "" : newtons > 0 ? "+" : "−";
  return `${sign}${newtonText(Math.abs(newtons), locale)}`;
}

/** The longest arrow, and what it stands for: the least of these the push does not pass. */
const LONGEST = 64;
const SCALES = [250, 500, 1000, 2000, 4000] as const;

/** A force: where it takes hold, which way and how long, its number over or under it. A force of naught is a dot. */
function Arrow({
  x,
  y,
  length,
  label,
  labelY,
  color,
  faint = false,
}: {
  x: number;
  y: number;
  length: number;
  label: string;
  labelY: number;
  color: string;
  faint?: boolean;
}) {
  const way = Math.sign(length);
  const head = Math.min(11, Math.abs(length));
  const tip = x + length;
  const neck = tip - way * head;
  // The number stands over the middle of the longest arrow, wherever this one ends.
  const side = labelY < y ? y - 11 : y + 20;
  return (
    <g opacity={faint ? 0.6 : 1}>
      {Math.abs(length) < 0.5 ? (
        <circle cx={x} cy={y} r={3} fill={color} />
      ) : (
        <>
          <path d={`M${x},${y} H${neck}`} stroke={color} strokeWidth={5} strokeDasharray={faint ? "5 4" : undefined} />
          <path d={`M${tip},${y} L${neck},${y - 7} V${y + 7} Z`} fill={color} />
        </>
      )}
      <text x={x + (way * LONGEST) / 2} y={side} fontSize={13} textAnchor="middle" className="fill-current">
        {label}
      </text>
    </g>
  );
}

/** Horse, cart and ground set apart, each with the forces on it alone; a pair has one colour. Together, the traces' pair is inside. */
export function PairsView({
  forces,
  scaleN,
  bodies,
  moved,
}: {
  forces: Forces;
  scaleN: number;
  bodies: Bodies;
  moved: Moved;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.horsecart.view.${key}`);
  const { ground_n, trace_n, wheels_n } = forces;
  const full = SCALES.find((most) => scaleN <= most) ?? SCALES[SCALES.length - 1];
  const long = (newtons: number) => (newtons / full) * LONGEST;
  const [hooves, traces, wheels] = [0, 1, 2].map((k) => ({ color: hue(k) }));
  const words = (x: number, y: number, name: string, on: number, back: number) => (
    <text x={x} textAnchor="middle" className="fill-current">
      <tspan x={x} y={y} fontSize={14} fontWeight={600}>
        {name}
      </tspan>
      <tspan x={x} y={y + 19} fontSize={13}>
        {`${p("sum")}${NBSP}${sumText(on, back, locale)}`}
      </tspan>
    </text>
  );
  const together = bodies === "together";
  return (
    <svg viewBox="0 0 400 320" role="img" aria-label={t("experiments.horsecart.view_pairs")} className={FRAME}>
      {together ? (
        <>
          <rect x={5} y={5} width={390} height={190} rx={8} fill="none" stroke="currentColor" strokeDasharray="6 5" />
          {words(200, 26, p("together"), ground_n, wheels_n)}
        </>
      ) : (
        <>
          {words(110, 26, p("cart"), trace_n, wheels_n)}
          {words(300, 26, p("horse"), ground_n, trace_n)}
        </>
      )}
      <Cart x={76} y={150} scale={0.92} turned={moved.way / GIRTH_M} />
      <Horse x={262} y={150} scale={0.78} step={strides(moved)} />
      <Arrow
        {...traces}
        x={144}
        y={112}
        length={long(trace_n)}
        label={newtonText(trace_n, locale)}
        labelY={0}
        faint={together}
      />
      <Arrow
        {...traces}
        x={276}
        y={112}
        length={-long(trace_n)}
        label={newtonText(trace_n, locale)}
        labelY={0}
        faint={together}
      />
      <Arrow {...wheels} x={76} y={160} length={-long(wheels_n)} label={newtonText(wheels_n, locale)} labelY={999} />
      <Arrow {...hooves} x={318} y={160} length={long(ground_n)} label={newtonText(ground_n, locale)} labelY={999} />
      <rect x={5} y={212} width={390} height={100} rx={4} fill="currentColor" opacity={0.12} />
      <path d="M5,212 H395" stroke="currentColor" strokeWidth={2} />
      <Arrow {...wheels} x={76} y={226} length={long(wheels_n)} label={newtonText(wheels_n, locale)} labelY={999} />
      <Arrow {...hooves} x={318} y={226} length={-long(ground_n)} label={newtonText(ground_n, locale)} labelY={999} />
      {words(200, 280, p("ground"), wheels_n, ground_n)}
    </svg>
  );
}

/** The chart: the hooves' push along, up to 1200 N, what the ice gives back upwards, up to 800 N. */
const CHART = { left: 48, right: 372, top: 66, base: 222, along: 1200, up: 800 } as const;
const chartX = (n: number) => CHART.left + (n / CHART.along) * (CHART.right - CHART.left);
const chartY = (n: number) => CHART.base - (n / CHART.up) * (CHART.base - CHART.top);

/** What ice gives back of the hooves' push, for the start's horse, against what the start's cart takes to set off. */
export function GripChart({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.horsecart.chart.${key}`);
  const { line, needs } = useMemo(() => {
    const on = (push_n: number) => figures({ ...start, ground: "ice", push_n });
    const { grip_n, rolling_n } = on(CHART.along);
    const pushes = [50, grip_n, grip_n + 0.01, CHART.along];
    const points = pushes.map((n) => `${chartX(n).toFixed(1)},${chartY(on(n).first.ground_n).toFixed(1)}`);
    return { line: [`${CHART.left},${CHART.base}`, ...points].join(" "), needs: rolling_n };
  }, [start]);
  const number = (n: number) => formatNumber(n, 0, locale);
  return (
    <svg
      viewBox="0 0 400 268"
      role="img"
      aria-label={t("experiments.horsecart.view_chart")}
      data-no-dock
      className={FRAME}
    >
      <path d="M10,16 h28" stroke={hue(0)} strokeWidth={3} />
      <text x={46} y={20} fontSize={13} className="fill-current">
        {p("gives")}
      </text>
      <path d="M10,36 h28" stroke={hue(2)} strokeWidth={2.5} strokeDasharray="6 4" />
      <text x={46} y={40} fontSize={13} className="fill-current">
        {p("needs")}
      </text>
      {[0, 250, 500, 750].map((n) => (
        <g key={n}>
          <path d={`M${CHART.left},${chartY(n)} H${CHART.right}`} stroke="currentColor" opacity={n ? 0.3 : 0.9} />
          <text x={CHART.left - 6} y={chartY(n) + 4} fontSize={12.5} textAnchor="end" className="fill-current">
            {number(n)}
          </text>
        </g>
      ))}
      <path
        d={`M${CHART.left},${chartY(needs)} H${CHART.right}`}
        stroke={hue(2)}
        strokeWidth={2.5}
        strokeDasharray="6 4"
      />
      <polyline points={line} fill="none" stroke={hue(0)} strokeWidth={3} strokeLinejoin="round" />
      {[0, 300, 600, 900, 1200].map((n) => (
        <text key={n} x={chartX(n)} y={CHART.base + 17} fontSize={12.5} textAnchor="middle" className="fill-current">
          {number(n)}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={258} fontSize={13} textAnchor="middle" className="fill-current">
        {p("push")}
      </text>
    </svg>
  );
}
