/**
 * The drawings of the wheelbarrow's page: `BarrowView`, `PlaceChart`.
 *
 * Apart from `wheelbarrow-page.tsx` (the size limits): the page holds the state and the play, `wheelbarrow-sections.tsx` the text below
 * it. Every number drawn is the port's (`simulate/wheelbarrow.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, type Barrow, type BarrowFigures, type Way } from "./simulate/wheelbarrow";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the ground, the axle's place, 160 units a metre, 50 for a force as great as the weight, none over 75. */
const SCENE = { width: 400, height: 280, ground: 210, axle: 300, perM: 160, perWeight: 50, longest: 75 };
/** The bed behind the axle, m: where it begins and ends; the leg's place; how far the legs hang over the ground. */
const BED = { front: -0.08, end: 0.99, leg: 0.72, above: 0.1 } as const;
/** The load, drawn as a crate. */
const CRATE = 26;
const LOAD_HUE = 0;
const HAND_HUE = 1;
const WHEEL_HUE = 2;

/** An arrow from (x, y), `dx`, `dy` long; none where it would be shorter than its head. */
function Arrow({ x, y, dx, dy, colour }: { x: number; y: number; dx: number; dy: number; colour: string }) {
  const long = Math.hypot(dx, dy);
  if (long < 6) return null;
  const [ux, uy] = [dx / long, dy / long];
  const [ex, ey] = [x + dx, y + dy];
  const head = `${ex},${ey} ${ex - 8 * ux - 5 * uy},${ey - 8 * uy + 5 * ux} ${ex - 8 * ux + 5 * uy},${ey - 8 * uy - 5 * ux}`;
  return (
    <g>
      <line x1={x} y1={y} x2={ex - 6 * ux} y2={ey - 6 * uy} stroke={colour} strokeWidth={3.5} />
      <polygon points={head} fill={colour} />
    </g>
  );
}

/** The wheel, its spokes and the frame: a fork from the axle to the bed, the bed, a leg, the bar to the hands. */
function Frame({ barrow, bedY }: { barrow: Barrow; bedY: number }) {
  const { ground, axle, perM } = SCENE;
  const r = barrow.wheel_m * perM;
  const x = (behind: number) => axle - behind * perM;
  return (
    <g stroke="currentColor" strokeLinecap="round" fill="none">
      <circle cx={axle} cy={ground - r} r={r - 2} strokeWidth={4} />
      {[0, 1, 2].map((k) => {
        const [c, s] = [Math.cos((k * Math.PI) / 3), Math.sin((k * Math.PI) / 3)];
        const long = r - 4;
        return (
          <line
            key={k}
            x1={axle - long * c}
            y1={ground - r - long * s}
            x2={axle + long * c}
            y2={ground - r + long * s}
            strokeWidth={1.5}
            strokeOpacity={0.5}
          />
        );
      })}
      <path d={`M${x(BED.front)} ${bedY} L${axle} ${ground - r} L${x(0.35)} ${bedY}`} strokeWidth={3} />
      <line x1={x(BED.leg)} y1={bedY} x2={x(BED.leg)} y2={ground - BED.above * perM} strokeWidth={3} />
      <path
        d={`M${x(BED.front)} ${bedY} L${x(BED.end)} ${bedY} L${x(barrow.hands_m)} ${ground - barrow.handle_m * perM}`}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <circle cx={axle} cy={ground - r} r={4} className="fill-current" />
    </g>
  );
}

/**
 * The barrow from the side, to scale, the wheel to the right: the crate where the load lies, the kerb before the wheel (behind it where
 * the visitor has turned round and pulls), an arrow for the weight, one for the hands and one for what bears the wheel.
 */
export function BarrowView({ barrow, shown }: { barrow: Barrow; shown: BarrowFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { ground, axle, perM, perWeight, longest } = SCENE;
  const force = (key: string, value: number) =>
    `${t(`experiments.wheelbarrow.scene.${key}`)} ${formatNumber(value, 0, locale)}\u00a0N`;
  const bedY = ground - 2 * barrow.wheel_m * perM - 8;
  const loadX = axle - barrow.load_m * perM;
  /** An arrow's length for a force. */
  const long = (newton: number) => Math.min(longest, (newton / shown.weight_n) * perWeight);
  // Forwards is to the right; pulling, the edge and the forces along the ground change sides.
  const side = barrow.way === "pull" ? -1 : 1;
  const lean = (shown.lean_deg * Math.PI) / 180;
  const kerb = barrow.way === "level" ? 0 : barrow.kerb_m * perM;
  const edge = axle + side * barrow.wheel_m * Math.sin(lean) * perM;
  const hand = shown.hand_n > 0 ? long(shown.hand_n) / shown.hand_n : 0;
  const bears = long(shown.wheel_n);
  const legend = [
    { key: "hands", hue: HAND_HUE, value: shown.hand_n, x: 14, y: 20 },
    { key: "weight", hue: LOAD_HUE, value: shown.weight_n, x: 14, y: 38 },
    { key: "wheel", hue: WHEEL_HUE, value: shown.wheel_n, x: 236, y: 20 },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.wheelbarrow.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={ground} x2={SCENE.width} y2={ground} stroke="currentColor" strokeWidth={2} />
      {kerb > 0 && (
        <rect
          x={side > 0 ? edge : 0}
          y={ground - kerb}
          width={side > 0 ? SCENE.width - edge : edge}
          height={kerb}
          fill="currentColor"
          fillOpacity={0.35}
        />
      )}
      <Frame barrow={barrow} bedY={bedY} />
      <rect
        x={loadX - CRATE / 2}
        y={bedY - 2 - CRATE}
        width={CRATE}
        height={CRATE}
        rx={2}
        fill={hue(LOAD_HUE)}
        fillOpacity={0.35}
        stroke={hue(LOAD_HUE)}
        strokeWidth={2}
      />
      <Arrow x={loadX} y={bedY - 2 - CRATE / 2} dx={0} dy={perWeight} colour={hue(LOAD_HUE)} />
      <Arrow
        x={edge + side * bears * Math.sin(lean)}
        y={ground - kerb + bears * Math.cos(lean)}
        dx={-side * bears * Math.sin(lean)}
        dy={-bears * Math.cos(lean)}
        colour={hue(WHEEL_HUE)}
      />
      <circle cx={axle - barrow.hands_m * perM} cy={ground - barrow.handle_m * perM} r={6} fill={hue(HAND_HUE)} />
      <Arrow
        x={axle - barrow.hands_m * perM}
        y={ground - barrow.handle_m * perM}
        dx={side * shown.along_n * hand}
        dy={-shown.up_n * hand}
        colour={hue(HAND_HUE)}
      />
      {legend.map((entry) => (
        <g key={entry.key}>
          <circle cx={entry.x} cy={entry.y - 4} r={5} fill={hue(entry.hue)} />
          <text x={entry.x + 10} y={entry.y} fontSize={13} className="fill-current">
            {force(entry.key, entry.value)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's chart: the load's place from the axle to the bed's end, the hands' force from naught to 800 N. */
const CHART = { width: 400, height: 260, left: 44, right: 388, top: 34, base: 208, far: 0.9, most: 800 };
/** Each way's line, and its name's place: beside which point of it, and how far off. */
const LINES: readonly { way: Way; hue: number; dash?: string; at: number; dx: number; dy: number }[] = [
  { way: "level", hue: 0, at: 0.45, dx: 8, dy: 16 },
  { way: "push", hue: 1, at: 0.2, dx: 6, dy: -6 },
  { way: "pull", hue: 2, dash: "7 4", at: 0.02, dx: 0, dy: -8 },
];
/** The places a line is drawn through, m: each half centimetre. */
const PLACES = Array.from({ length: 181 }, (_, k) => k / 200);

/**
 * The hands' force over the load's place, on level ground, pushing over the kerb and pulling over it; on each line a dot where the hands
 * have least to do.
 */
export function PlaceChart({ barrow }: { barrow: Barrow }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.wheelbarrow.chart.${key}`);
  const x = (place: number) => CHART.left + (place / CHART.far) * (CHART.right - CHART.left);
  const y = (newton: number) => CHART.base - (newton / CHART.most) * (CHART.base - CHART.top);
  const at = (way: Way, place: number) => figures({ ...barrow, way, load_m: place });
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.wheelbarrow.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 200, 400, 600, 800].map((v) => (
        <g key={v}>
          <line
            x1={CHART.left}
            y1={y(v)}
            x2={CHART.right}
            y2={y(v)}
            stroke="currentColor"
            strokeOpacity={v === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 0.2, 0.4, 0.6, 0.8].map((v) => (
        <text key={v} x={x(v)} y={CHART.base + 18} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(100 * v, 0, locale)}
        </text>
      ))}
      <text x={8} y={18} fontSize={12} className="fill-current">
        {c("force")}
      </text>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {c("place")}
      </text>
      {LINES.map((line) => {
        const best = at(line.way, 0);
        return (
          <g key={line.way}>
            <polyline
              points={PLACES.map((place) => `${x(place)},${y(at(line.way, place).hand_n)}`).join(" ")}
              fill="none"
              stroke={hue(line.hue)}
              strokeWidth={2.5}
              strokeDasharray={line.dash}
            />
            <circle cx={x(best.best_m)} cy={y(best.best_n)} r={5} fill={hue(line.hue)} />
            <text
              x={x(line.at) + line.dx}
              y={y(at(line.way, line.at).hand_n) + line.dy}
              fontSize={12}
              className="fill-current"
            >
              {c(line.way)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
