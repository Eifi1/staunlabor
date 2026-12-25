/**
 * The drawings of the page of the sail in one's own wind: `CartView`, `TurnChart`, `WaysView`.
 *
 * Apart from `fanboat-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `fanboat-sections.tsx` the text below it. Every number drawn is the port's (`simulate/fanboat.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { KEPT, TURNS_DEG, pushShare, wayM, type Cart, type CartFigures } from "./simulate/fanboat";
import { STAGE, VIEW_FRAME } from "./stage";

const FAN_HUE = 1;
const SAIL_HUE = 2;
const NET_HUE = 3;
const AIR_HUE = 0;

/** The scene in its own units, seen from above: the track's middle, how far a metre is drawn, the ruler's height. */
const SCENE = { width: 560, height: 300, middle: 280, lane: 106, metre: 165, ruler: 203 };
/** The cart around its own middle: half its length and width, the fan's place, the way to the sail, half the jet's width. */
const CART = { half: 76, wide: 26, fan: -55, sail: 110, jet: 40, over: 4 };
/** The air: strips beside each other, dots in each, how far a dot runs, how far it is seen past the sail's edge. */
const AIR = { strips: 8, dots: 5, run: 250, past: 45, through: 95, per_m_s: 30 };
const STRIPS = Array.from({ length: AIR.strips }, (_, i) => (2 * i + 1) / AIR.strips - 1);
/** The pushes under the cart: the rows' first line, their distance, naught's place, the fan's push drawn this long. */
const PUSH = { top: 240, row: 22, fan: 65 };

/** The sail from above: half its width, the angle its edges are bent back by, and how deep it is `y` from its middle. */
function sailShape(cart: Cart) {
  const half = CART.jet * cart.caught + CART.over;
  const bend = ((cart.turn_deg - 90) * Math.PI) / 180;
  const radius = bend > 0.001 ? half / Math.sin(bend) : null;
  const depth = (y: number) => (radius === null ? 0 : radius - Math.sqrt(radius * radius - y * y));
  return { half, bend, radius, depth };
}

/** Where a dot is after running `s` from the fan, `strip` from the jet's middle (−1 to 1); `null` once it is out of sight. */
function dotAt(cart: Cart, strip: number, s: number): readonly [number, number] | null {
  const y = strip * CART.jet;
  if (Math.abs(strip) > cart.caught) return s <= CART.sail + AIR.through ? [s, y] : null;
  const sail = sailShape(cart);
  const side = Math.sign(y);
  const reach = CART.sail - sail.depth(Math.abs(y));
  if (s <= reach) return [s, y];
  const after = (s - reach) * cart.kept;
  const along = sail.half - Math.abs(y);
  if (after <= along) {
    const now = Math.abs(y) + after;
    return [CART.sail - sail.depth(now) - 3, side * now];
  }
  const past = after - along;
  if (past > AIR.past) return null;
  const edge = CART.sail - sail.depth(sail.half) - 3;
  return [edge - past * Math.sin(sail.bend), side * (sail.half + past * Math.cos(sail.bend))];
}

/** The fan's air, drawn so many times slower than it is. */
function Air({ cart, clock }: { cart: Cart; clock: number }) {
  const hue = useChartHue();
  const ran = clock * cart.jet_m_s * AIR.per_m_s;
  return (
    <>
      {STRIPS.flatMap((strip, i) =>
        Array.from({ length: AIR.dots }, (_, k) => {
          const s = (ran + ((k + (i % 2) / 2) * AIR.run) / AIR.dots) % AIR.run;
          const at = dotAt(cart, strip, s);
          return at && <circle key={`${i}-${k}`} cx={at[0]} cy={at[1]} r={2.6} fill={hue(AIR_HUE)} />;
        }),
      )}
    </>
  );
}

/** The cart from above, its middle at the origin: the board, the fan, the sail standing or laid down. */
function CartFromAbove({ cart, clock }: { cart: Cart; clock: number }) {
  const hue = useChartHue();
  const { half, radius, depth } = sailShape(cart);
  const edge = CART.sail - depth(half);
  const sail =
    radius === null
      ? `M${CART.sail},${-half} V${half}`
      : `M${edge},${-half} A${radius},${radius} 0 0 1 ${edge},${half}`;
  const blade = Math.max(8, CART.jet * Math.abs(Math.cos(5 * clock)));
  return (
    <>
      {[-1, 1].flatMap((end) =>
        [-1, 1].map((side) => (
          <rect
            key={`${end}${side}`}
            x={end * 52 - 11}
            y={side * (CART.wide + 4) - 4}
            width={22}
            height={8}
            rx={2}
            className="fill-current"
          />
        )),
      )}
      <rect
        x={-CART.half}
        y={-CART.wide}
        width={2 * CART.half}
        height={2 * CART.wide}
        rx={6}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <g transform={`translate(${CART.fan} 0)`}>
        {cart.caught === 0 ? (
          <rect
            x={CART.sail - 38}
            y={-20}
            width={40}
            height={40}
            fill={hue(SAIL_HUE)}
            fillOpacity={0.25}
            stroke={hue(SAIL_HUE)}
          />
        ) : (
          <path d={sail} fill="none" stroke={hue(SAIL_HUE)} strokeWidth={5} strokeLinecap="round" />
        )}
        <rect x={-16} y={-7} width={14} height={14} rx={3} className="fill-current" />
        <ellipse cx={0} cy={0} rx={3} ry={blade} fill={hue(FAN_HUE)} />
        <Air cart={cart} clock={clock} />
      </g>
    </>
  );
}

/** One push: its name, an arrow from naught, right for forward, and its size. */
function PushRow({
  row,
  name,
  value,
  long,
  colour,
}: {
  row: number;
  name: string;
  value: number;
  long: number;
  colour: string;
}) {
  const locale = useLocale();
  const y = PUSH.top + row * PUSH.row;
  const tip = SCENE.middle + long;
  const head = Math.sign(long) * Math.min(8, Math.abs(long));
  return (
    <g>
      <text x={8} y={y + 4} fontSize={13} className="fill-current">
        {name}
      </text>
      {Math.abs(long) > 0.5 && (
        <>
          <line x1={SCENE.middle} y1={y} x2={tip - head} y2={y} stroke={colour} strokeWidth={5} />
          <path d={`M${tip},${y} l${-head},-7 v14 Z`} fill={colour} />
        </>
      )}
      <text x={SCENE.width - 8} y={y + 4} fontSize={13} textAnchor="end" className="fill-current">
        {`${formatNumber(Math.abs(value), 3, locale)} N`}
      </text>
    </g>
  );
}

/** The cart on its track from above, `clock` seconds after its start, and the pushes on it. */
export function CartView({ cart, shown, clock }: { cart: Cart; shown: CartFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const seconds = Math.min(clock, shown.metre_s ?? clock);
  const x = SCENE.middle + SCENE.metre * wayM(shown.end_m_s, shown.settle_s, seconds);
  const push = (key: string) => t(`experiments.fanboat.push.${key}`);
  const { fan_n, sail_n, net_n } = shown;
  const long = (value: number) => (PUSH.fan * value) / fan_n;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fanboat.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-1, 1].map((side) => (
        <line
          key={side}
          x1={0}
          y1={SCENE.lane + side * (CART.wide + 4)}
          x2={SCENE.width}
          y2={SCENE.lane + side * (CART.wide + 4)}
          stroke="currentColor"
          strokeOpacity={0.3}
          strokeWidth={2}
        />
      ))}
      <g transform={`translate(${x.toFixed(1)} ${SCENE.lane})`}>
        <CartFromAbove cart={cart} clock={clock} />
      </g>
      {shown.metre_s !== null && (
        <text x={8} y={20} fontSize={14} className="fill-current">
          {`${formatNumber(seconds, 1, locale)} s`}
        </text>
      )}
      <line
        x1={SCENE.middle - SCENE.metre}
        y1={SCENE.ruler}
        x2={SCENE.middle + SCENE.metre}
        y2={SCENE.ruler}
        stroke="currentColor"
      />
      {[-1, -0.5, 0, 0.5, 1].map((at) => (
        <line
          key={at}
          x1={SCENE.middle + at * SCENE.metre}
          y1={SCENE.ruler}
          x2={SCENE.middle + at * SCENE.metre}
          y2={SCENE.ruler + 5}
          stroke="currentColor"
        />
      ))}
      {[-1, 0, 1].map((at) => (
        <text
          key={at}
          x={SCENE.middle + at * SCENE.metre}
          y={SCENE.ruler + 18}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {`${formatNumber(at, 0, locale)} m`}
        </text>
      ))}
      <path d={`M${x.toFixed(1)},${SCENE.ruler} l-6,-9 h12 Z`} className="fill-current" />
      <line
        x1={SCENE.middle}
        y1={PUSH.top - 10}
        x2={SCENE.middle}
        y2={PUSH.top + 2 * PUSH.row + 10}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <PushRow row={0} name={push("fan")} value={fan_n} long={long(-fan_n)} colour={hue(FAN_HUE)} />
      <PushRow row={1} name={push("sail")} value={sail_n} long={long(sail_n)} colour={hue(SAIL_HUE)} />
      <PushRow row={2} name={push("net")} value={net_n} long={long(net_n)} colour={hue(NET_HUE)} />
    </svg>
  );
}

/** The chart in its own units: the whole push up and down. */
const CHART = { width: 330, height: 206, left: 46, right: 314, top: 12, base: 168 };
const POINTS = 40;

/** What is left of the fan's push over how far the sail turns the air: this sail's curve and the most there could be. */
export function TurnChart({ cart, shown }: { cart: Cart; shown: CartFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [from, to] = TURNS_DEG;
  const x = (turn: number) => CHART.left + ((turn - from) / (to - from)) * (CHART.right - CHART.left);
  const y = (share: number) => (CHART.top + CHART.base) / 2 - (share * (CHART.base - CHART.top)) / 2;
  const curve = (caught: number, kept: number) =>
    Array.from({ length: POINTS + 1 }, (_, i) => {
      const turn = from + ((to - from) * i) / POINTS;
      return `${x(turn).toFixed(1)},${y(pushShare(caught, turn, kept)).toFixed(1)}`;
    }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.fanboat.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" />
      <polyline points={curve(1, 1)} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 4" />
      <polyline points={curve(cart.caught, cart.kept)} fill="none" stroke={hue(NET_HUE)} strokeWidth={3} />
      <circle cx={x(cart.turn_deg)} cy={y(shown.share)} r={5} fill={hue(NET_HUE)} stroke="currentColor" />
      <text x={CHART.left + 8} y={y(0.9)} fontSize={11} className="fill-current">
        {t("experiments.fanboat.chart.most")}
      </text>
      {[-1, -0.5, 0, 0.5, 1].map((share) => (
        <text key={share} x={CHART.left - 5} y={y(share) + 4} fontSize={10} textAnchor="end" className="fill-current">
          {`${formatNumber(100 * share, 0, locale)} %`}
        </text>
      ))}
      {[90, 110, 130, 150, 170].map((turn) => (
        <text key={turn} x={x(turn)} y={CHART.base + 15} fontSize={10} textAnchor="middle" className="fill-current">
          {`${turn}°`}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 30} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.fanboat.chart.axis")}
      </text>
    </svg>
  );
}

/** The trick's bars in their own units: a name over each. */
const WAYS = { width: 330, top: 8, row: 36, left: 10, long: 262 };

/** The same fan four ways: turned round without a sail, and blowing into three sails. */
export function WaysView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Without a sail the whole push is there, backward: with the fan turned round it is forward.
  const ways = [
    { key: "round", share: -pushShare(0, 90, KEPT), colour: hue(FAN_HUE) },
    { key: "ideal", share: pushShare(1, 120, 1), colour: hue(SAIL_HUE) },
    { key: "cup", share: pushShare(1, 120, KEPT), colour: hue(SAIL_HUE) },
    { key: "flat", share: pushShare(1, 90, KEPT), colour: hue(SAIL_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${WAYS.width} ${2 * WAYS.top + ways.length * WAYS.row}`}
      role="img"
      aria-label={t("experiments.fanboat.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ways.map((way, i) => {
        const y = WAYS.top + i * WAYS.row;
        const long = WAYS.long * Math.max(0, way.share);
        return (
          <g key={way.key}>
            <text x={WAYS.left} y={y + 12} fontSize={11} className="fill-current">
              {t(`experiments.fanboat.ways.${way.key}`)}
            </text>
            <line x1={WAYS.left} y1={y + 16} x2={WAYS.left} y2={y + 31} stroke="currentColor" />
            <rect x={WAYS.left} y={y + 17} width={long} height={13} fill={way.colour} />
            <text x={WAYS.left + long + 6} y={y + 28} fontSize={11} className="fill-current">
              {`${formatNumber(100 * Math.max(0, way.share), 0, locale)} %`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
