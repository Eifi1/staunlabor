/**
 * The drawings of the rope round the bollard's page: `SceneView`, `AlongChart`, `TrickChart`.
 *
 * Apart from `capstan-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `capstan-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/capstan.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  angleRad,
  PAIRS,
  tensionN,
  TURN_RAD,
  type Bollard,
  type CapstanFigures,
  type Motion,
  type Pair,
} from "./simulate/capstan";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the post's middle, the quay's edge, the boat's bow, the hand's rope. */
const SCENE = { width: 560, height: 320, cx: 340, cy: 168, quay: 176, bow: 124, hand: 84 };
/** The post on screen: a radius of naught and per metre, at most; how far each turn lies outside the last. */
const POST = { r0: 22, perM: 160, most: 72, gap: 7 };
const ROPE_HUE = 3;
const WATER_HUE = 0;
const HAND_HUE = 4;
const LIMIT_HUE = 1;

/** A pull in N, or in kN from 10 kN on, with its unit. */
export function pullText(n: number, locale: string): string {
  if (n >= 10_000) return `${formatNumber(n / 1000, 1, locale)} kN`;
  if (n >= 10) return `${formatNumber(n, 0, locale)} N`;
  return `${formatNumber(n, n >= 0.1 ? 2 : 4, locale)} N`;
}

/** A number of turns: whole without decimals, a quarter turn with two. */
export function turnsText(n: number, locale: string): string {
  return formatNumber(n, Number.isInteger(n) ? 0 : 2, locale);
}

const postRadius = (b: Bollard) => Math.min(POST.most, POST.r0 + POST.perM * b.radius_m);

/** Where the rope touches the post `theta` round from the top, each turn a little further out. */
function onPost(b: Bollard, theta: number): [number, number] {
  const rho = postRadius(b) + (POST.gap * theta) / TURN_RAD;
  return [SCENE.cx + rho * Math.sin(theta), SCENE.cy - rho * Math.cos(theta)];
}

/** The rope's pieces round the post, each with its tension, from the boat's end to the hand's. */
function ropePieces(b: Bollard, moving: Motion) {
  const phi = angleRad(b);
  const count = Math.max(1, Math.ceil((phi / TURN_RAD) * 48));
  return Array.from({ length: count }, (_, i) => {
    const [a, z] = [(phi * i) / count, (phi * (i + 1)) / count];
    return { from: onPost(b, a), to: onPost(b, z), tension: tensionN(b, moving, (a + z) / 2) };
  });
}

/** A rope's width and strength of colour for its tension, on the log scale between the two ends. */
function inkOf(tension: number, low: number, high: number) {
  const share = high > low * 1.0001 ? Math.log(tension / low) / Math.log(high / low) : 0.5;
  const s = Math.min(1, Math.max(0, share));
  return { width: 1.6 + 4.4 * s, opacity: 0.4 + 0.6 * s };
}

/** A boat seen from above, its bow at (`x`, `y`) pointing right. */
function Boat({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x},${y} C${x - 22},${y - 22} ${x - 70},${y - 22} ${x - 100},${y - 16} L${x - 100},${y + 16} C${x - 70},${y + 22} ${x - 22},${y + 22} ${x},${y} Z`}
      className="fill-current"
      fillOpacity={0.25}
      stroke="currentColor"
      strokeWidth={1.5}
    />
  );
}

/**
 * The exhibit from above: the water and the quay, the boat on the left pulling
 * its line, the post with the rope wound round it, each turn drawn a little
 * further out so the turns can be counted, the rope as thick and as dark as it
 * is tense, and the hand at its other end; the two pulls as arrows. Running out
 * or hauled in, a dashed line runs along the rope (`runAt`, in the scene's units).
 */
export function SceneView({ bollard, shown, runAt }: { bollard: Bollard; shown: CapstanFigures; runAt: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const r = postRadius(bollard);
  const phi = angleRad(bollard);
  const [sx, sy] = onPost(bollard, 0);
  const [ex, ey] = onPost(bollard, phi);
  const [hx, hy] = [ex + SCENE.hand * Math.cos(phi), ey + SCENE.hand * Math.sin(phi)];
  const low = Math.min(shown.load_end_n, shown.hand_end_n, bollard.hand_n);
  const high = Math.max(shown.load_end_n, shown.hand_end_n, bollard.load_n);
  const pieces = ropePieces(bollard, shown.moving);
  const boatInk = inkOf(shown.load_end_n, low, high);
  const handInk = inkOf(shown.hand_end_n, low, high);
  const whole = [`M${SCENE.bow},${sy}`, `L${sx},${sy}`, ...pieces.map((p) => `L${p.to[0]},${p.to[1]}`), `L${hx},${hy}`];
  const word = t(`experiments.capstan.play.moving.${shown.moving}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.capstan.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="capstan-head" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(HAND_HUE)} />
        </marker>
      </defs>
      <rect x={0} y={0} width={SCENE.quay} height={SCENE.height} fill={hue(WATER_HUE)} fillOpacity={0.12} />
      <line x1={SCENE.quay} y1={0} x2={SCENE.quay} y2={SCENE.height} stroke="currentColor" strokeDasharray="6 4" />
      <Boat x={SCENE.bow - 4} y={sy} />
      <line
        x1={SCENE.bow}
        y1={sy}
        x2={sx}
        y2={sy}
        stroke={hue(ROPE_HUE)}
        strokeWidth={boatInk.width}
        strokeOpacity={boatInk.opacity}
      />
      <circle cx={SCENE.cx} cy={SCENE.cy} r={r} className="fill-current" fillOpacity={0.3} stroke="currentColor" />
      {pieces.map((p, i) => {
        const ink = inkOf(p.tension, low, high);
        return (
          <line
            key={i}
            x1={p.from[0]}
            y1={p.from[1]}
            x2={p.to[0]}
            y2={p.to[1]}
            stroke={hue(ROPE_HUE)}
            strokeWidth={ink.width}
            strokeOpacity={ink.opacity}
            strokeLinecap="round"
          />
        );
      })}
      <line
        x1={ex}
        y1={ey}
        x2={hx}
        y2={hy}
        stroke={hue(ROPE_HUE)}
        strokeWidth={handInk.width}
        strokeOpacity={handInk.opacity}
      />
      {shown.moving !== "rest" && (
        <path
          d={whole.join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.2}
          strokeDasharray="5 7"
          strokeDashoffset={shown.moving === "out" ? runAt : -runAt}
        />
      )}
      <circle cx={hx} cy={hy} r={7} fill={hue(HAND_HUE)} fillOpacity={0.8} />
      <line
        x1={hx}
        y1={hy}
        x2={hx + 26 * Math.cos(phi)}
        y2={hy + 26 * Math.sin(phi)}
        stroke={hue(HAND_HUE)}
        strokeWidth={2}
        markerEnd="url(#capstan-head)"
      />
      <line
        x1={SCENE.bow + 44}
        y1={sy - 10}
        x2={SCENE.bow + 14}
        y2={sy - 10}
        stroke={hue(HAND_HUE)}
        strokeWidth={2}
        markerEnd="url(#capstan-head)"
      />
      <text x={8} y={sy - 26} fontSize={13} className="fill-current">
        {`${t("experiments.capstan.play.boat_short")} ${pullText(bollard.load_n, locale)}`}
      </text>
      <text x={hx} y={hy + (Math.sin(phi) > 0.5 ? 24 : -14)} fontSize={13} textAnchor="middle" className="fill-current">
        {`${t("experiments.capstan.play.hand_short")} ${pullText(bollard.hand_n, locale)}`}
      </text>
      <text
        x={SCENE.width - 8}
        y={22}
        fontSize={14}
        fontWeight={700}
        textAnchor="end"
        fill={hue(shown.moving === "rest" ? ROPE_HUE : HAND_HUE)}
      >
        {word}
      </text>
      <text x={SCENE.width - 8} y={SCENE.height - 10} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.capstan.play.turns_short", { n: turnsText(bollard.turns, locale) })}
      </text>
    </svg>
  );
}

/** The charts' frame, in their own units. */
const CHART = { width: 320, height: 180, left: 46, right: 308, base: 148, top: 22 };

const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹";

/** The powers of ten between `low` and `high`, at most six of them (every second or third where more). */
function decades(low: number, high: number): number[] {
  const out: number[] = [];
  for (let e = Math.ceil(Math.log10(low)); e <= Math.floor(Math.log10(high)); e += 1) out.push(e);
  const every = Math.ceil(out.length / 6);
  return out.filter((e) => e % every === 0);
}

/** A tick's words: N or kN from 1 N up, a power of ten of a newton below. */
function tickText(e: number, locale: string): string {
  if (e >= 4) return `${formatNumber(10 ** (e - 3), 0, locale)} kN`;
  if (e >= 0) return `${formatNumber(10 ** e, 0, locale)} N`;
  const digits = [...String(-e)].map((d) => SUPERSCRIPT[Number(d)]).join("");
  return `10⁻${digits} N`;
}

/**
 * The tension along the rope, from where it leaves the post towards the boat
 * (left) to where it leaves towards the hand (right), on a log scale: a straight
 * line where friction works, flat where the rope lies idle. At rest the most the
 * friction could take, falling from the boat's pull, dashed; the hand's pull as a line.
 */
export function AlongChart({ bollard, shown }: { bollard: Bollard; shown: CapstanFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const phi = angleRad(bollard);
  const span = Math.max(1, Math.ceil(bollard.turns));
  const values = [shown.load_end_n, shown.hand_end_n, bollard.load_n, bollard.hand_n, shown.hold_n];
  const [lo, hi] = [Math.min(...values) / 1.5, Math.max(...values) * 1.5];
  const x = (theta: number) => CHART.left + (theta / (span * TURN_RAD)) * (CHART.right - CHART.left);
  const y = (n: number) => CHART.base - ((Math.log(n) - Math.log(lo)) / Math.log(hi / lo)) * (CHART.base - CHART.top);
  const steps = Array.from({ length: 61 }, (_, i) => (phi * i) / 60);
  const line = (f: (theta: number) => number) => steps.map((a) => `${x(a).toFixed(1)},${y(f(a)).toFixed(1)}`).join(" ");
  const limit = (a: number) => bollard.load_n * Math.exp(-bollard.mu_static * a);
  const ticks = decades(lo, hi);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.capstan.view_along")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {ticks.map((e) => (
        <g key={e}>
          <line
            x1={CHART.left}
            y1={y(10 ** e)}
            x2={CHART.right}
            y2={y(10 ** e)}
            stroke="currentColor"
            strokeOpacity={0.15}
          />
          <text x={CHART.left - 4} y={y(10 ** e) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {tickText(e, locale)}
          </text>
        </g>
      ))}
      {Array.from({ length: span + 1 }, (_, k) => (
        <text key={k} x={x(k * TURN_RAD)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(k, 0, locale)}
        </text>
      ))}
      <line x1={CHART.left} y1={y(bollard.hand_n)} x2={CHART.right} y2={y(bollard.hand_n)} stroke={hue(HAND_HUE)} />
      {phi > 0 && shown.moving === "rest" && (
        <polyline points={line(limit)} fill="none" stroke={hue(LIMIT_HUE)} strokeDasharray="4 3" />
      )}
      {phi > 0 && (
        <polyline
          points={line((a) => tensionN(bollard, shown.moving, a))}
          fill="none"
          stroke={hue(ROPE_HUE)}
          strokeWidth={2.2}
        />
      )}
      <circle cx={x(0)} cy={y(shown.load_end_n)} r={3.5} fill={hue(ROPE_HUE)} />
      <circle cx={x(phi)} cy={y(shown.hand_end_n)} r={3.5} fill={hue(HAND_HUE)} />
      <text x={CHART.left + 4} y={y(bollard.hand_n) - 4} fontSize={9} className="fill-current">
        {`${t("experiments.capstan.chart.hand_line")} ${pullText(bollard.hand_n, locale)}`}
      </text>
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.capstan.chart.axis_turns")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.capstan.chart.axis_tension")}
      </text>
    </svg>
  );
}

/** The trick's chart: up to five turns, the share the hand holds from one down to a millionth. */
const TRICK = { turns: 5, least: 1e-6 };
const TRICK_PAIRS: readonly Pair[] = ["euler", "climbing", "wire", "hmpe"];

/**
 * Why a few turns are enough: the share of the boat's pull the hand must give,
 * `e^(−μ·2πn)`, over the turns for each pair, on a log scale, where each is a
 * straight line (every turn the same factor). The dots on Euler's line are the
 * half turns of his table; the page's pair drawn thick.
 */
export function TrickChart({ pair }: { pair: Pair | "custom" }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (n: number) => CHART.left + (n / TRICK.turns) * (CHART.right - CHART.left);
  const y = (s: number) =>
    CHART.top + (Math.log(Math.max(s, TRICK.least)) / Math.log(TRICK.least)) * (CHART.base - CHART.top);
  const share = (p: Pair, n: number) => Math.exp(-PAIRS[p][0] * TURN_RAD * n);
  const halves = Array.from({ length: 2 * TRICK.turns }, (_, k) => (k + 1) / 2);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.capstan.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, -2, -4, -6].map((e) => (
        <text key={e} x={CHART.left - 4} y={y(10 ** e) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {e === 0 ? "1" : `10${["⁻²", "⁻⁴", "⁻⁶"][-e / 2 - 1]}`}
        </text>
      ))}
      {Array.from({ length: TRICK.turns + 1 }, (_, k) => (
        <text key={k} x={x(k)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(k, 0, locale)}
        </text>
      ))}
      {TRICK_PAIRS.map((p, k) => {
        const end = Math.min(TRICK.turns, Math.log(1 / TRICK.least) / (PAIRS[p][0] * TURN_RAD));
        return (
          <g key={p}>
            <line
              x1={x(0)}
              y1={y(1)}
              x2={x(end)}
              y2={y(share(p, end))}
              stroke={hue(k + 1)}
              strokeWidth={p === pair ? 3 : 1.5}
            />
            <text
              x={CHART.left + 6}
              y={CHART.base - 8 - 12 * (TRICK_PAIRS.length - 1 - k)}
              fontSize={9}
              fill={hue(k + 1)}
            >
              {t(`experiments.capstan.play.pairs.${p}`)}
            </text>
          </g>
        );
      })}
      {halves
        .filter((n) => share("euler", n) >= TRICK.least)
        .map((n) => (
          <circle key={n} cx={x(n)} cy={y(share("euler", n))} r={2.5} fill={hue(1)} />
        ))}
      <text x={CHART.right} y={CHART.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.capstan.chart.axis_turns")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {t("experiments.capstan.trick.axis_share")}
      </text>
    </svg>
  );
}
