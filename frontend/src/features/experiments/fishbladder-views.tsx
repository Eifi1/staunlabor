/**
 * The drawings of the fish and its bubble of gas: `FishView`, `SizeChart`.
 *
 * The page (`fishbladder-page.tsx`) holds the state and the play, `fishbladder-sections.tsx` the text below it, and this file the
 * drawings. Each view's own comment says what it shows. Every number drawn is the port's (`simulate/fishbladder.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DEEPEST_M, PERCH_DROP, ratioAt, type Fish, type FishFigures } from "./simulate/fishbladder";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const EASY_HUE = 2;
const BLADDER_HUE = 1;
const LOST_HUE = 3;

/** The scene in its own units: the water with its depths at the left, the fish drawn large at the right. */
const SCENE = { width: 560, height: 330 };
const SEA = { left: 44, right: 144, top: 34, bottom: 300 };
const DEPTHS = [0, 20, 40, 60, 80, 100];
/** The large fish: the bladder's middle and its half axes at the right size, and where the push begins above and below the body. */
const LARGE = { x: 398, y: 152, rx: 56, ry: 15, above: 110, below: 220 };
/** The bladder is drawn no larger than at so many times the right size: more would not fit into the fish. */
const DRAWN_RATIO = 4;
/** The push's arrow at a whole bladder too much or too little, and the least push that gets one, g. */
const ARROW = { long: 70, least_g: 0.5 };

const seaY = (metres: number) => SEA.top + (metres / DEEPEST_M) * (SEA.bottom - SEA.top);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** Whole metres without decimals, others with one. */
const metresDigits = (metres: number) => (Number.isInteger(metres) ? 0 : 1);

/** The water: its depths, the fish in it, and where it swims at no extra cost, and where a perch would no longer swim freely. */
function Sea({ fish, shown }: { fish: Fish; shown: FishFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const width = SEA.right - SEA.left;
  const bands = [
    { key: "lost", from: 0, to: shown.perch_top_m, colour: hue(LOST_HUE), opacity: 0.25 },
    { key: "easy", from: shown.easy_top_m, to: shown.easy_bottom_m, colour: hue(EASY_HUE), opacity: 0.5 },
  ];
  const level = seaY(fish.balance_m);
  const words = clamp(level - 4, SEA.top + 14, SEA.bottom - 20);
  const x = (SEA.left + SEA.right) / 2;
  const y = seaY(fish.depth_m);
  return (
    <g>
      <rect
        x={SEA.left}
        y={SEA.top}
        width={width}
        height={SEA.bottom - SEA.top}
        fill={hue(WATER_HUE)}
        fillOpacity={0.12}
      />
      {bands.map(({ key, from, to, colour, opacity }) => (
        <rect
          key={key}
          x={SEA.left}
          y={seaY(from)}
          width={width}
          height={seaY(Math.min(to, DEEPEST_M)) - seaY(from)}
          fill={colour}
          fillOpacity={opacity}
        />
      ))}
      <path d={`M${SEA.left},${SEA.top} H${SEA.right}`} stroke={hue(WATER_HUE)} strokeWidth={3} />
      <text x={6} y={16} fontSize={15} className="fill-current">
        {t("experiments.fishbladder.chart.depth")}
      </text>
      {DEPTHS.map((metres) => (
        <text
          key={metres}
          x={SEA.left - 6}
          y={seaY(metres) + 5}
          fontSize={15}
          textAnchor="end"
          className="fill-current"
        >
          {metres}
        </text>
      ))}
      <line
        x1={SEA.left}
        y1={level}
        x2={SEA.right + 10}
        y2={level}
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <text x={SEA.right + 16} y={words} fontSize={15} className="fill-current">
        {t("experiments.fishbladder.scene.balance")}
      </text>
      <text x={SEA.right + 16} y={words + 18} fontSize={15} className="fill-current tabular-nums">
        {`${formatNumber(fish.balance_m, metresDigits(fish.balance_m), locale)}\u00a0m`}
      </text>
      <path
        d={`M${x - 24},${y} Q${x - 4},${y - 14} ${x + 13},${y - 2} L${x + 24},${y - 9} V${y + 9} L${x + 13},${y + 2} Q${x - 4},${y + 14} ${x - 24},${y} Z`}
        className="fill-current"
      />
    </g>
  );
}

/** The fish drawn large: the bladder in it, the size that would be right as a dashed line, and the push as an arrow. */
function LargeFish({ shown }: { shown: FishFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // A volume grows as the cube of its length.
  const scale = Math.cbrt(Math.min(shown.ratio, DRAWN_RATIO));
  const up = shown.lift_g > 0;
  const long = ARROW.long * Math.min(1, Math.abs(shown.ratio - 1));
  const from = up ? LARGE.above : LARGE.below;
  const tip = up ? from - long : from + long;
  const back = Math.min(9, long) * (up ? 1 : -1);
  const push = Math.abs(shown.lift_g);
  return (
    <g>
      <path
        d="M276,165 C322,100 440,100 500,158 L540,128 L531,165 L540,202 L500,172 C440,230 322,230 276,165 Z"
        className="fill-current stroke-current"
        fillOpacity={0.12}
        strokeWidth={2}
      />
      <circle cx={299} cy={157} r={4} className="fill-current" />
      <ellipse
        cx={LARGE.x}
        cy={LARGE.y}
        rx={LARGE.rx * scale}
        ry={LARGE.ry * scale}
        fill={hue(BLADDER_HUE)}
        fillOpacity={0.7}
      />
      <ellipse
        cx={LARGE.x}
        cy={LARGE.y}
        rx={LARGE.rx}
        ry={LARGE.ry}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="4 3"
      />
      {push >= ARROW.least_g && (
        <>
          <path
            d={`M${LARGE.x},${from} V${tip} M${LARGE.x - 7},${tip + back} L${LARGE.x},${tip} L${LARGE.x + 7},${tip + back}`}
            fill="none"
            stroke={hue(BLADDER_HUE)}
            strokeWidth={4}
          />
          <text x={LARGE.x + 16} y={up ? 78 : 260} fontSize={15} className="fill-current tabular-nums">
            {`${formatNumber(push, 0, locale)}\u00a0g`}
          </text>
        </>
      )}
      <text x={408} y={318} fontSize={15} textAnchor="middle" className="fill-current tabular-nums">
        {t("experiments.fishbladder.scene.sizes", {
          now: formatNumber(shown.bladder_ml, 0, locale),
          right: formatNumber(shown.right_ml, 0, locale),
        })}
      </text>
    </g>
  );
}

/**
 * The fish at its depth: at the left in the water, with the depth at which its gas would balance it and the depths it can swim to; at the
 * right large, with its bladder and the push that comes of it.
 */
export function FishView({ fish, shown }: { fish: Fish; shown: FishFigures }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.fishbladder.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Sea fish={fish} shown={shown} />
      <LargeFish shown={shown} />
    </svg>
  );
}

/** The chart's frame, in its own units, and the largest share of the right size it shows. */
const CHART = { width: 320, height: 212, left: 40, right: 308, top: 26, base: 172, most: 3 };
const SHARES = [0, 100, 200, 300];
const STEPS = 80;

/**
 * The bladder's size over the depth, in per cent of the right one, for fishes in balance at `balances`: each curve crosses the full line
 * at its own depth only. The dashed line is the size up to which a perch swims freely. With `depth` a dot marks the fish now, on the first curve.
 */
export function SizeChart({
  balances,
  depth,
  label,
}: {
  balances: readonly number[];
  depth?: number;
  /** The drawing's name. */
  label: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (metres: number) => CHART.left + (metres / DEEPEST_M) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - (Math.min(share, CHART.most) / CHART.most) * (CHART.base - CHART.top);
  const curve = (balance: number) => {
    // From where the curve comes down into the frame.
    const first = Math.max(0, (10 + balance) / CHART.most - 10);
    return Array.from({ length: STEPS + 1 }, (_, i) => {
      const metres = first + (i / STEPS) * (DEEPEST_M - first);
      return `${x(metres).toFixed(1)},${y(ratioAt(balance, metres)).toFixed(1)}`;
    }).join(" ");
  };
  const held = y(1 / (1 - PERCH_DROP));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={4} y={14} fontSize={10} className="fill-current">
        {t("experiments.fishbladder.chart.size")}
      </text>
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <line x1={CHART.left} y1={y(1)} x2={CHART.right} y2={y(1)} stroke="currentColor" />
      <line x1={CHART.left} y1={held} x2={CHART.right} y2={held} stroke={hue(LOST_HUE)} strokeDasharray="5 3" />
      {SHARES.map((share) => (
        <text
          key={share}
          x={CHART.left - 9}
          y={y(share / 100) + 3.5}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {share}
        </text>
      ))}
      {DEPTHS.map((metres) => (
        <text key={metres} x={x(metres)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {metres}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.base + 28}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.fishbladder.chart.depth")}
      </text>
      {balances.map((balance, i) => (
        <g key={balance}>
          <polyline points={curve(balance)} fill="none" stroke={hue(i)} strokeWidth={2.5} />
          <circle cx={x(balance)} cy={y(1)} r={3} fill={hue(i)} />
          {depth === undefined && (
            <text x={x(balance) + 3} y={held - 5} fontSize={11} className="fill-current">
              {`${formatNumber(balance, 0, locale)}\u00a0m`}
            </text>
          )}
        </g>
      ))}
      {depth !== undefined && (
        <circle
          cx={x(depth)}
          cy={y(ratioAt(balances[0], depth))}
          r={5}
          fill={hue(BLADDER_HUE)}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}
