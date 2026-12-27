/**
 * The drawings of the house of cards' page: `HouseView`, `NeedChart`, `TrickView`. The page (`cardhouse-page.tsx`) holds
 * the state and the play, `cardhouse-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/cardhouse.ts`); only the fall is drawn by hand, and the caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  baseNeed,
  MOST_STOREYS,
  needed,
  ridgeLoads,
  slope,
  WIDEST_DEG,
  type CardhouseFigures,
  type Setup,
} from "./simulate/cardhouse";
import { STAGE, VIEW_FRAME } from "./stage";

const NEED_HUE = 4;
const GRIP_HUE = 1;
const TOP_HUE = 2;

/** The scene in its own units: the house stands on `ground`, `tall` and `wide` are the most room it takes. */
const SCENE = { width: 560, height: 318, middle: 300, ground: 256, tall: 220, wide: 480, card: 130 };
/** The two gauges under the ground: their rows, where the bars begin, and the length of a coefficient of 1. */
const GAUGE = { rows: [280, 303], left: 316, scale: 230 };

/** One card as it is drawn: its middle, its turn from level in degrees, and whether its feet need more than there is. */
interface Drawn {
  x: number;
  y: number;
  turn: number;
  over: boolean;
}

/** Every card of the standing house, storey by storey from below: each pair, then the cards laid across. */
function standing(setup: Setup, span: number, long: number): Drawn[] {
  const { lean_deg: lean, storeys } = setup;
  const wide = span * long;
  const high = long * Math.cos((lean * Math.PI) / 180);
  const cards: Drawn[] = [];
  for (let s = 0; s < storeys; s++) {
    const loads = ridgeLoads(storeys - s);
    const grip = s === 0 ? setup.table : setup.card;
    const foot = SCENE.ground - s * high;
    loads.forEach((load, k) => {
      const x = SCENE.middle + (k - (loads.length - 1) / 2) * wide;
      const over = needed(lean, load) > grip;
      cards.push({ x: x - wide / 4, y: foot - high / 2, turn: lean - 90, over });
      cards.push({ x: x + wide / 4, y: foot - high / 2, turn: 90 - lean, over });
      if (k > 0) cards.push({ x: x - wide / 2, y: foot - high, turn: 0, over: false });
    });
  }
  return cards;
}

/** Where card `i` of so many lies once the house is down: in layers, each card a little askew. */
function lying(card: Drawn, i: number, long: number): Drawn {
  const perLayer = Math.max(3, Math.floor(SCENE.wide / long) + 2);
  const turn = (((i * 37) % 13) - 6) * 0.8;
  const lift = (Math.abs(Math.sin((turn * Math.PI) / 180)) * long) / 2;
  const x = SCENE.middle + (card.x - SCENE.middle) * 1.25;
  return { ...card, x, y: SCENE.ground - 3 - lift - 3.5 * Math.floor(i / perLayer), turn };
}

/** The friction needed as a bar in the frame of the friction there is, with its words at the left. */
function Gauge({ row, text, need, grip }: { row: number; text: string; need: number; grip: number }) {
  const hue = useChartHue();
  const locale = useLocale();
  const { t } = useTranslation();
  const y = GAUGE.rows[row];
  return (
    <g>
      <rect x={GAUGE.left} y={y - 6} width={need * GAUGE.scale} height={12} fill={hue(NEED_HUE)} />
      <rect
        x={GAUGE.left}
        y={y - 8}
        width={grip * GAUGE.scale}
        height={16}
        fill="none"
        stroke={hue(GRIP_HUE)}
        strokeWidth={2}
      />
      <text x={GAUGE.left - 8} y={y + 5} fontSize={16} textAnchor="end" className="fill-current">
        {t(`experiments.cardhouse.scene.${text}`, {
          need: formatNumber(need, 2, locale),
          there: formatNumber(grip, 2, locale),
        })}
      </text>
    </g>
  );
}

/** Under the two feet of the busiest pair: how hard they push outwards for the weight on them. */
function Thrust({ x, half, need }: { x: number; half: number; need: number }) {
  const hue = useChartHue();
  const y = SCENE.ground + 8;
  const long = 6 + need * 40;
  return (
    <g stroke={hue(NEED_HUE)} strokeWidth={2.5} fill="none" strokeLinecap="round">
      {[-1, 1].map((side) => {
        const from = x + side * half;
        const to = from + side * long;
        return (
          <path key={side} d={`M${from} ${y}H${to}M${to - side * 5} ${y - 4}L${to} ${y}L${to - side * 5} ${y + 4}`} />
        );
      })}
    </g>
  );
}

/** The house from the side, to scale. `fall` runs from 0, standing, to 1, all its cards on the table. */
export function HouseView({ setup, at, fall }: { setup: Setup; at: CardhouseFigures; fall: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = setup.storeys;
  const high = Math.cos((setup.lean_deg * Math.PI) / 180);
  const long = Math.min(SCENE.card, SCENE.tall / (n * high), SCENE.wide / Math.max(n * at.span, (n - 2) * at.span + 1));
  const cards = standing(setup, at.span, long);
  const done = fall * fall;
  // The busiest pair of the lowest storey: the middle one, or the left of the two in the middle.
  const busiest = SCENE.middle + (Math.floor((n - 1) / 2) - (n - 1) / 2) * at.span * long;
  const s = (key: string, o: Record<string, string>) => t(`experiments.cardhouse.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.cardhouse.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={SCENE.ground + 1} x2={SCENE.width} y2={SCENE.ground + 1} stroke="currentColor" strokeWidth={2} />
      {cards.map((card, i) => {
        const down = lying(card, i, long);
        const x = card.x + (down.x - card.x) * done;
        const y = card.y + (down.y - card.y) * done;
        const turn = card.turn + (down.turn - card.turn) * done;
        return (
          <line
            key={i}
            x1={-long / 2}
            x2={long / 2}
            transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(2)})`}
            stroke={card.over ? hue(NEED_HUE) : "currentColor"}
            strokeWidth={card.over ? 3.5 : 2.5}
            strokeLinecap="round"
          />
        );
      })}
      {fall === 0 && <Thrust x={busiest} half={(at.span * long) / 2} need={at.needed} />}
      <Gauge row={0} text="table" need={at.needed} grip={setup.table} />
      {at.upstairs !== null && <Gauge row={1} text="card" need={at.upstairs} grip={setup.card} />}
      <text x={10} y={22} fontSize={16} className="fill-current">
        {s("cards", { n: formatNumber(at.cards, 0, locale) })}
      </text>
      <text x={10} y={42} fontSize={16} className="fill-current">
        {s("height", { cm: formatNumber(at.height_cm, 0, locale) })}
      </text>
    </svg>
  );
}

const CHART = { width: 320, height: 212, left: 34, right: 308, top: 58, base: 180 };

/** The friction the lowest storey needs over the number of storeys, up to the ceiling, and what the table gives. */
export function NeedChart({ setup, at }: { setup: Setup; at: CardhouseFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = 1.1 * Math.max(setup.table, at.ceiling);
  const x = (storeys: number) => CHART.left + ((storeys - 0.5) / MOST_STOREYS) * (CHART.right - CHART.left);
  const y = (need: number) => CHART.base - (need / most) * (CHART.base - CHART.top);
  // No laid card reaches across: there is no second storey to draw.
  const highest = setup.lean_deg <= WIDEST_DEG ? MOST_STOREYS : 1;
  const dots = Array.from({ length: highest }, (_, k) => ({ n: k + 1, need: baseNeed(setup.lean_deg, k + 1) }));
  const c = (key: string, o?: Record<string, string>) => t(`experiments.cardhouse.chart.${key}`, o);
  const rows = [
    { key: "need", color: hue(NEED_HUE), dash: undefined },
    { key: "ceiling", color: hue(TOP_HUE), dash: "2 3" },
    { key: "table", color: hue(GRIP_HUE), dash: "6 3" },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.cardhouse.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map((row, k) => (
        <g key={row.key}>
          <line
            x1={8}
            x2={26}
            y1={11 + 13 * k}
            y2={11 + 13 * k}
            stroke={row.color}
            strokeWidth={2}
            strokeDasharray={row.dash}
          />
          <text x={31} y={14 + 13 * k} fontSize={9.5} className="fill-current">
            {c(row.key, { deg: formatNumber(setup.lean_deg, 1, locale) })}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top - 6} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[
        { key: "ceiling", value: at.ceiling, color: hue(TOP_HUE), dash: "2 3" },
        { key: "table", value: setup.table, color: hue(GRIP_HUE), dash: "6 3" },
      ].map((line) => (
        <line
          key={line.key}
          x1={CHART.left}
          x2={CHART.right}
          y1={y(line.value)}
          y2={y(line.value)}
          stroke={line.color}
          strokeWidth={2}
          strokeDasharray={line.dash}
        />
      ))}
      <polyline
        points={dots.map((d) => `${x(d.n).toFixed(1)},${y(d.need).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(NEED_HUE)}
        strokeWidth={2}
      />
      {dots.map((d) => (
        <g key={d.n}>
          <circle cx={x(d.n)} cy={y(d.need)} r={d.n === setup.storeys ? 5.5 : 3} fill={hue(NEED_HUE)} />
          <text x={x(d.n)} y={CHART.base + 13} fontSize={9.5} textAnchor="middle" className="fill-current">
            {d.n}
          </text>
        </g>
      ))}
      <text x={CHART.left - 4} y={y(setup.table) + 3} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(setup.table, 2, locale)}
      </text>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.base + 26}
        fontSize={9.5}
        textAnchor="middle"
        className="fill-current"
      >
        {c("storeys")}
      </text>
    </svg>
  );
}

/** The map of the trick: the lean from upright to the widest of a house, a coefficient of friction up to `most`. */
const MAP = { width: 320, height: 196, left: 34, right: 308, top: 28, base: 164, most: 0.65 };
const LEANS = Array.from({ length: 31 }, (_, deg) => deg);

/** Which lean stands on which table: no pair, a low house only, or, in the model, any height. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (deg: number) => MAP.left + (deg / WIDEST_DEG) * (MAP.right - MAP.left);
  const y = (friction: number) => MAP.base - (friction / MAP.most) * (MAP.base - MAP.top);
  const curve = (share: number) => LEANS.map((deg) => `${x(deg).toFixed(1)},${y(share * slope(deg)).toFixed(1)}`);
  const c = (key: string) => t(`experiments.cardhouse.trick.${key}`);
  return (
    <svg
      viewBox={`0 0 ${MAP.width} ${MAP.height}`}
      role="img"
      aria-label={t("experiments.cardhouse.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={[...curve(1), ...curve(0.5).reverse()].join(" ")}
        fill={hue(NEED_HUE)}
        fillOpacity={0.15}
        stroke="none"
      />
      <polyline points={curve(1).join(" ")} fill="none" stroke={hue(TOP_HUE)} strokeWidth={2} />
      <polyline points={curve(0.5).join(" ")} fill="none" stroke={hue(NEED_HUE)} strokeWidth={2} />
      <line x1={MAP.left} y1={MAP.base} x2={MAP.right} y2={MAP.base} stroke="currentColor" />
      <line x1={MAP.left} y1={MAP.top} x2={MAP.left} y2={MAP.base} stroke="currentColor" />
      <text x={8} y={16} fontSize={10} className="fill-current">
        {c("friction")}
      </text>
      {[0.2, 0.4, 0.6].map((mark) => (
        <text key={mark} x={MAP.left - 5} y={y(mark) + 3.5} fontSize={9.5} textAnchor="end" className="fill-current">
          {formatNumber(mark, 1, locale)}
        </text>
      ))}
      {[0, 10, 20, 30].map((deg) => (
        <text key={deg} x={x(deg)} y={MAP.base + 13} fontSize={9.5} textAnchor="middle" className="fill-current">
          {`${deg}°`}
        </text>
      ))}
      <text x={x(2)} y={y(0.46)} fontSize={10} fontWeight={600} className="fill-current">
        {c("any")}
      </text>
      <text x={x(29.7)} y={y(0.325)} fontSize={10} fontWeight={600} textAnchor="end" className="fill-current">
        {c("low")}
      </text>
      <text x={x(29.7)} y={y(0.04)} fontSize={10} fontWeight={600} textAnchor="end" className="fill-current">
        {c("none")}
      </text>
      <text
        x={(MAP.left + MAP.right) / 2}
        y={MAP.base + 27}
        fontSize={9.5}
        textAnchor="middle"
        className="fill-current"
      >
        {c("lean")}
      </text>
    </svg>
  );
}
