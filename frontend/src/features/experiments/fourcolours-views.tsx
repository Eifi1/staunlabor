/**
 * The drawings of the trick behind the four colours: `SchwyzView` (one canton
 * and the seven round it, which three colours cannot paint) and `BeforeView`
 * (how many painted neighbours each canton meets, in the constitution's order
 * and in the peeled one).
 *
 * Apart from `fourcolours-map.tsx`, the map itself, for the size limits
 * (Marcel, 2026-12-11). Who borders on whom and the two orders are the port's
 * (`simulate/fourcolours.ts`); the ring round Schwyz is this drawing's.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { usePot } from "./fourcolours-map";
import { atlas, CANTONS, listedOrder, paintedBefore, peeledOrder } from "./simulate/fourcolours";
import { STAGE, VIEW_FRAME } from "./stage";

const WHEEL = { width: 480, height: 270, x: 240, y: 135, hub: 44, rim: 122 } as const;
/** Round Schwyz, clockwise from the north; each borders on the next. */
const ROUND = ["ZH", "SG", "GL", "UR", "NW", "LU", "ZG"] as const;

/** A sector of the ring, `k` of `n`, the first centred at the top. */
function sector(k: number, n: number): string {
  const at = (radius: number, turn: number) => {
    const angle = 2 * Math.PI * turn;
    return `${(WHEEL.x + radius * Math.sin(angle)).toFixed(1)} ${(WHEEL.y - radius * Math.cos(angle)).toFixed(1)}`;
  };
  const [from, to] = [(k - 0.5) / n, (k + 0.5) / n];
  const { hub, rim } = WHEEL;
  return `M${at(hub, from)}L${at(rim, from)}A${rim} ${rim} 0 0 1 ${at(rim, to)}L${at(hub, to)}A${hub} ${hub} 0 0 0 ${at(hub, from)}z`;
}

/** Schwyz and its seven neighbours: two colours in turn come together at the last one. */
export function SchwyzView() {
  const { t } = useTranslation();
  const pot = usePot();
  const line = { stroke: "var(--text-primary)", strokeWidth: 1.6 };
  const name = (x: number, y: number, text: string) => (
    <text
      x={x}
      y={y + 6}
      fontSize={17}
      fontWeight={600}
      textAnchor="middle"
      fill="var(--text-primary)"
      stroke="var(--bg-surface)"
      strokeWidth={3}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${WHEEL.width} ${WHEEL.height}`}
      role="img"
      aria-label={t("experiments.fourcolours.view_schwyz")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ROUND.map((canton, k) => {
        const angle = (2 * Math.PI * k) / ROUND.length;
        const middle = (WHEEL.hub + WHEEL.rim) / 2;
        return (
          <g key={canton}>
            <path d={sector(k, ROUND.length)} fill={pot(k === ROUND.length - 1 ? 3 : 1 + (k % 2))} {...line} />
            {name(WHEEL.x + middle * Math.sin(angle), WHEEL.y - middle * Math.cos(angle), canton)}
          </g>
        );
      })}
      <circle cx={WHEEL.x} cy={WHEEL.y} r={WHEEL.hub} fill={pot(4)} {...line} />
      {name(WHEEL.x, WHEEL.y, "SZ")}
    </svg>
  );
}

const BARS = { width: 480, left: 26, right: 472, unit: 13, top: 24, panel: 142, most: 7 } as const;
const FEW_HUE = 2;
const MANY_HUE = 6;
const net = atlas("swiss").net;
const ORDERS = [
  { key: "listed", order: listedOrder(net) },
  { key: "peeled", order: peeledOrder(net) },
] as const;

/** For each canton in turn a bar as high as its painted neighbours are many; up to the dashed line four colours do. */
export function BeforeView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const slot = (BARS.right - BARS.left) / CANTONS.length;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${2 * BARS.panel}`}
      role="img"
      aria-label={t("experiments.fourcolours.view_before")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ORDERS.map(({ key, order }, panel) => {
        const foot = BARS.top + BARS.most * BARS.unit + panel * BARS.panel;
        const yOf = (count: number) => foot - count * BARS.unit;
        return (
          <g key={key}>
            <text x={BARS.left} y={yOf(BARS.most) - 8} fontSize={12.5} fontWeight={600} fill="var(--text-primary)">
              {t(`experiments.fourcolours.before.${key}`)}
            </text>
            {[0, 3, 6].map((count) => (
              <text
                key={count}
                x={BARS.left - 8}
                y={yOf(count) + 4}
                fontSize={11}
                textAnchor="end"
                className="fill-current"
              >
                {count}
              </text>
            ))}
            {paintedBefore(net, order).map((count, k) => (
              <g key={order[k]}>
                <rect
                  x={BARS.left + k * slot + 1.5}
                  y={yOf(count)}
                  width={slot - 3}
                  height={count * BARS.unit}
                  fill={hue(count > 3 ? MANY_HUE : FEW_HUE)}
                />
                <text
                  x={BARS.left + (k + 0.5) * slot}
                  // In two rows, or two letters under each bar would touch.
                  y={foot + (k % 2 ? 23 : 12)}
                  fontSize={11}
                  textAnchor="middle"
                  className="fill-current"
                >
                  {CANTONS[order[k]]}
                </text>
              </g>
            ))}
            <path d={`M${BARS.left} ${foot}H${BARS.right}`} stroke="currentColor" />
            <path d={`M${BARS.left} ${yOf(3)}H${BARS.right}`} stroke="var(--text-primary)" strokeDasharray="5 4" />
          </g>
        );
      })}
    </svg>
  );
}
