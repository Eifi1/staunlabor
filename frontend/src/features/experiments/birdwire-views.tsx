/**
 * The drawings of the page of the bird on the wire: `SceneView`, `VoltageView`, `CurrentView`.
 *
 * Apart from `birdwire-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state,
 * `birdwire-sections.tsx` the text below it. Every number drawn is the port's (`simulate/birdwire.ts`); the bird, the
 * mast and the distances are drawn freely, as the caption says.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { quantity } from "./birdwire-units";
import { BREATH_A, FEET_CM, type Perch, type PerchFigures, type Touch } from "./simulate/birdwire";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's red for a way through the bird, blue for the conductors, purple for the eagle's mark. */
const WAY_HUE = 4;
const WIRE_HUE = 2;
const MARK_HUE = 1;

/** The scene: the two conductors' heights, the ground, the mast's near side and thickness, where an insulator begins. */
const SCENE = { width: 640, height: 324, upper: 72, lower: 220, ground: 306, mast: 560, mastWide: 14, string: 528 };
/** Where the bird's middle is: anywhere on its wire, or so near the mast that its beak reaches it. */
const PLACE: Record<Touch, number> = { wire: 350, earth: 488, other: 350 };
/** Half the feet's distance as drawn, at the slider's ends. */
const STANCE = [8, 34] as const;

/** Words over whatever runs behind them. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4 } as const;

/** The head's middle and the beak's tip, from the bird's middle on its wire. */
function headOf(touch: Touch) {
  if (touch === "other") return { x: 34, y: -114, tip: [36, SCENE.upper - SCENE.lower + 3] as const };
  return { x: 38, y: -92, tip: [touch === "earth" ? SCENE.mast - PLACE.earth : 70, -88] as const };
}

/** The bird, its feet on the lower conductor `half` to either side of its middle; and the way a current takes. */
function Bird({ touch, half, way }: { touch: Touch; half: number; way: string }) {
  const head = headOf(touch);
  const [tipX, tipY] = head.tip;
  const beak =
    touch === "other"
      ? `M${head.x - 8},${head.y - 11} L${tipX},${tipY} L${head.x + 11},${head.y - 9} Z`
      : `M${head.x + 11},${head.y - 8} L${tipX},${tipY} L${head.x + 11},${head.y + 8} Z`;
  return (
    <g transform={`translate(${PLACE[touch]} ${SCENE.lower})`}>
      <g stroke="currentColor" strokeWidth={4} strokeLinecap="round" fill="none">
        <path d={`M-10,-36 L${-half},-3 M8,-36 L${half},-3`} />
      </g>
      <path d="M-34,-52 L-78,-28 L-70,-42 L-80,-48 L-38,-66 Z" className="fill-current" />
      <path d={`M14,-62 L${head.x},${head.y}`} stroke="currentColor" strokeWidth={28} strokeLinecap="round" />
      <ellipse cx={-4} cy={-56} rx={44} ry={25} transform="rotate(-18 -4 -56)" className="fill-current" />
      <circle cx={head.x} cy={head.y} r={17} className="fill-current" />
      <path d={beak} className="fill-current" />
      {touch === "wire" ? null : (
        <polyline
          points={`${-half},-3 -8,-40 14,-62 ${head.x},${head.y} ${tipX},${tipY}`}
          fill="none"
          stroke={way}
          strokeWidth={5}
          strokeLinejoin="round"
          strokeLinecap="round"
          data-testid="birdwire-way"
        />
      )}
      <circle cx={head.x + 6} cy={head.y - 3} r={3} fill="var(--bg-surface-2)" />
    </g>
  );
}

/** The mast, joined to the ground, and an insulator before it for each conductor. */
function Mast() {
  const { upper, lower, ground, mast, mastWide, string, width } = SCENE;
  return (
    <g>
      <line x1={0} y1={ground} x2={width} y2={ground} stroke="currentColor" strokeWidth={3} />
      <rect x={mast} y={24} width={mastWide} height={ground - 24} className="fill-current" />
      {[upper, lower].map((y) => (
        <g key={y} stroke="currentColor" strokeWidth={2}>
          <line x1={string} y1={y} x2={mast} y2={y} />
          {[6, 14, 22].map((x) => (
            <ellipse key={x} cx={string + x} cy={y} rx={3} ry={9} fill="var(--bg-surface-2)" />
          ))}
        </g>
      ))}
    </g>
  );
}

/** A measure between two heights at the drawing's left, its words beside it. */
function Measure({ from, to, says }: { from: number; to: number; says: string }) {
  const middle = (from + to) / 2;
  return (
    <g>
      <path
        d={`M22,${from + 5} V${to - 5} M17,${from + 12} L22,${from + 5} L27,${from + 12} M17,${to - 12} L22,${to - 5} L27,${to - 12}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={36} y={middle + 6} fontSize={17} className="fill-current" style={HALO}>
        {says}
      </text>
    </g>
  );
}

/** Two conductors at a mast, a bird on the lower one, and the voltages between everything it could touch. */
export function SceneView({ perch, shown }: { perch: Perch; shown: PerchFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, upper, lower, ground, string } = SCENE;
  const word = (key: string, volts: number) =>
    t(`experiments.birdwire.scene.${key}`, { volts: quantity(volts, "V", locale) });
  const share = Math.log(perch.feet_cm / FEET_CM[0]) / Math.log(FEET_CM[1] / FEET_CM[0]);
  const half = STANCE[0] + share * (STANCE[1] - STANCE[0]);
  const middle = PLACE[perch.touch];
  const thick = Math.max(3, shown.wire_mm / 3);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.birdwire.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Mast />
      {[upper, lower].map((y) => (
        <line key={y} x1={0} y1={y} x2={string} y2={y} stroke={hue(WIRE_HUE)} strokeWidth={thick} />
      ))}
      <Bird touch={perch.touch} half={half} way={hue(WAY_HUE)} />
      <path
        d={`M${middle - half},${lower + 9} v8 h${2 * half} v-8`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text
        x={middle}
        y={lower + 38}
        fontSize={17}
        fontWeight={600}
        textAnchor="middle"
        className="fill-current"
        style={HALO}
      >
        {quantity(shown.feet_v, "V", locale)}
      </text>
      <Measure from={upper} to={lower} says={word("between", shown.other_v)} />
      <Measure from={lower} to={ground} says={word("earth", shown.earth_v)} />
    </svg>
  );
}

/** Bars on a logarithmic scale: the frame, the first row's words, a row's height, the bar's. */
const BARS = { width: 340, left: 12, right: 328, top: 26, row: 34, bar: 9 };

/** The scale's names: a power of ten as a number with its prefix, in every language the same. */
const TICKS: Record<number, string> = {
  [-9]: "1\u00a0n",
  [-6]: "1\u00a0µ",
  [-3]: "1\u00a0m",
  0: "1\u00a0",
  3: "1\u00a0k",
  6: "1\u00a0M",
};

interface Bar {
  key: string;
  value: number;
  /** The one the bird has across it, or through it, now. */
  now?: boolean;
}

/** One quantity on several ways, each a bar with its words and its number above it; a mark goes down through them. */
function LogBars({
  part,
  unit,
  bars,
  ends,
  mark,
}: {
  part: "volts" | "amps";
  unit: string;
  bars: Bar[];
  /** The scale's ends as powers of ten, a whole number of thousands apart. */
  ends: readonly [number, number];
  /** A current to compare with, A. */
  mark?: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, row, bar } = BARS;
  const [low, high] = ends;
  const base = top + bars.length * row;
  const at = (value: number) => {
    const share = (Math.log10(value) - low) / (high - low);
    return left + Math.min(1, Math.max(0, share)) * (right - left);
  };
  const ticks = Array.from({ length: (high - low) / 3 + 1 }, (_, i) => low + 3 * i);
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${base + 22}`}
      role="img"
      aria-label={t(`experiments.birdwire.view_${part}`)}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {mark === undefined ? null : (
        <g>
          <line x1={at(mark)} y1={16} x2={at(mark)} y2={base} stroke={hue(MARK_HUE)} strokeWidth={1.5} />
          <text x={right} y={12} fontSize={10} textAnchor="end" className="fill-current">
            {t("experiments.birdwire.amps.mark", { amps: `${formatNumber(1000 * mark, 1, locale)}\u00a0mA` })}
          </text>
        </g>
      )}
      {bars.map(({ key, value, now }, i) => (
        <g key={key}>
          <text x={left} y={top + row * i + 10} fontSize={10} className="fill-current" style={HALO}>
            {t(`experiments.birdwire.${part}.${key}`)}
          </text>
          <text
            x={right}
            y={top + row * i + 10}
            fontSize={10}
            fontWeight={600}
            textAnchor="end"
            className="fill-current"
            style={HALO}
          >
            {quantity(value, unit, locale)}
          </text>
          <rect
            x={left}
            y={top + row * i + 15}
            width={value > 0 ? at(value) - left : 0}
            height={bar}
            rx={2}
            fill={hue(now ? WAY_HUE : WIRE_HUE)}
          />
        </g>
      ))}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      {ticks.map((power, i) => (
        <g key={power}>
          <line x1={at(10 ** power)} y1={base} x2={at(10 ** power)} y2={base + 3} stroke="currentColor" />
          <text
            x={at(10 ** power)}
            y={base + 14}
            fontSize={9}
            textAnchor={i === 0 ? "start" : i === ticks.length - 1 ? "end" : "middle"}
            className="fill-current"
          >
            {TICKS[power]}
            {unit}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The voltages between two points a bird could touch at once, the one it does in red. */
export function VoltageView({ perch, shown }: { perch: Perch; shown: PerchFigures }) {
  return (
    <LogBars
      part="volts"
      unit="V"
      ends={[-6, 6]}
      bars={[
        { key: "feet", value: shown.feet_v, now: perch.touch === "wire" },
        { key: "earth", value: shown.earth_v, now: perch.touch === "earth" },
        { key: "other", value: shown.other_v, now: perch.touch === "other" },
      ]}
    />
  );
}

/** The currents through the bird on each way, and where Nelson's eagle breathed faster. */
export function CurrentView({ shown }: { shown: PerchFigures }) {
  return (
    <LogBars
      part="amps"
      unit="A"
      ends={[-9, 0]}
      mark={BREATH_A}
      bars={[
        { key: "feet", value: shown.feet_a },
        { key: "charge", value: shown.charge_a },
        { key: "earth", value: shown.earth_a, now: true },
        { key: "other", value: shown.other_a, now: true },
      ]}
    />
  );
}
