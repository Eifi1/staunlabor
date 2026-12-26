/**
 * The drawings of the hummingbird's page: `SceneView` (the bird from above over the fans its wings sweep, whether it hangs, and the
 * work of one beat) and `WorkChart` (that work over the mass, the page's six birds and the reader's).
 *
 * Apart from `hummingbird-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `hummingbird-sections.tsx` the text. Every number drawn is the port's (`simulate/hummingbird.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BIRDS,
  DOVE_J_KG,
  figures,
  LIMIT_J_KG,
  STROKE_RAD,
  type Bird,
  type BirdKey,
  type HoverFigures,
} from "./simulate/hummingbird";
import { STAGE, VIEW_FRAME } from "./stage";

/** What one beat asks for: little, much, too much; the bird: the same in both themes. */
const ASKS = { easy: "rgb(46 150 92)", edge: "rgb(214 148 36)", never: "rgb(206 72 56)" } as const;
const BODY = "rgb(38 128 116)";
const WING = "rgb(96 176 166)";

/** The birds the page offers, from the smallest to the largest. */
export const BIRD_KEYS = Object.keys(BIRDS) as BirdKey[];

/** The page's words and the language numbers are written in. */
export function useBirdWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  const say = (key: string, values: Record<string, string> = {}) => t(`experiments.hummingbird.${key}`, values);
  return { say, locale };
}

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** The middle of the bird from above, and a wing's length, in the drawing's units: every bird is drawn as large as this. */
const TOP = { x: 112, y: 116, wing: 84, shoulder: 6 } as const;
const HALF_BEAT = STROKE_RAD / 2;

/** The fan one wing sweeps, on the right of its shoulder. */
const FAN = (() => {
  const [x, y] = [TOP.wing * Math.cos(HALF_BEAT), TOP.wing * Math.sin(HALF_BEAT)].map((v) => v.toFixed(1));
  return `M0 0L${x} -${y}A${TOP.wing} ${TOP.wing} 0 0 1 ${x} ${y}Z`;
})();

/** The bird from above, its wings `phase` beats on. */
function BirdFromAbove({ bird, f, phase }: { bird: Bird; f: HoverFigures; phase: number }) {
  const half = bird.span_cm / 2;
  const broad = clamp((TOP.wing * bird.width_cm) / half, 4, 56) / 2;
  const body = clamp((17 * Math.cbrt(bird.mass_g / 1000)) / (bird.span_cm / 100), 8, 34);
  const angle = ((HALF_BEAT * 180) / Math.PI) * Math.cos(2 * Math.PI * phase);
  const long = TOP.wing;
  const wing = `M0 ${-broad}H${long * 0.6}Q${long} ${-broad} ${long} 0Q${long} ${broad} ${long * 0.6} ${broad}H0Z`;
  return (
    <g transform={`translate(${TOP.x} ${TOP.y})`}>
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1) translate(${TOP.shoulder} 0)`}>
          <path d={FAN} fill={ASKS[f.verdict]} opacity={0.22} />
          <path d={wing} fill={WING} stroke="currentColor" transform={`rotate(${angle.toFixed(1)})`} />
        </g>
      ))}
      <path d={`M-4 ${body * 0.8}L-7 ${body * 1.6}H7L4 ${body * 0.8}Z`} fill={BODY} stroke="currentColor" />
      <ellipse rx={Math.max(7, body * 0.42)} ry={body} fill={BODY} stroke="currentColor" />
      <path d={`M0 ${-body - 6}V${-1.7 * body - 6}`} stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
      <circle cy={-body - 1} r={6.5} fill={BODY} stroke="currentColor" />
    </g>
  );
}

/** The ground beside the bird, and how high it hangs over it: well up, just off it, or not at all. */
const SIDE_VIEW = { x: 310, ground: 196, up: { easy: 108, edge: 164, never: 189 } } as const;

/** The bird from the side: in the air with the air going down under it, or on the ground. */
function Height({ f }: { f: HoverFigures }) {
  const y = SIDE_VIEW.up[f.verdict];
  const { x, ground } = SIDE_VIEW;
  const long = clamp(6 * f.air_m_s, 6, 18);
  return (
    <g fill="none" stroke="currentColor" strokeWidth={2}>
      <path d={`M236 ${ground}H384`} />
      <path
        d={`M${x} ${y}q-14 -12 -30 -2M${x} ${y}q14 -12 30 -2`}
        stroke={WING}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <ellipse cx={x} cy={y} rx={7} ry={6} fill={BODY} />
      {f.verdict !== "never" &&
        [-26, -13, 13, 26].map((dx) => (
          <path key={dx} d={`M${x + dx} ${y + 9}v${long}m-3.5 -4l3.5 4l3.5 -4`} strokeWidth={1.5} />
        ))}
    </g>
  );
}

/** The bar of one beat's work: its left end, its units a J/kg, and where it stops. */
const BAR = { x: 20, y: 250, perJ: 6, most: 60 } as const;

/** What one beat asks of a kilogram of muscle, beside what a dove's gives and the most a muscle is thought to give. */
function WorkBar({ f }: { f: HoverFigures }) {
  const { say, locale } = useBirdWords();
  const marks = [
    { key: "dove", at: DOVE_J_KG },
    { key: "limit", at: LIMIT_J_KG },
  ];
  return (
    <g className="fill-current" fontSize={12}>
      <text x={BAR.x} y={BAR.y - 8} fontWeight={600}>
        {say("scene.work", { work: formatNumber(f.work_j_kg, 1, locale) })}
      </text>
      <rect
        x={BAR.x}
        y={BAR.y}
        width={BAR.most * BAR.perJ}
        height={15}
        fill="var(--bg-surface)"
        stroke="currentColor"
      />
      <rect
        x={BAR.x}
        y={BAR.y + 1}
        width={Math.min(f.work_j_kg, BAR.most) * BAR.perJ}
        height={13}
        fill={ASKS[f.verdict]}
      />
      {marks.map(({ key, at }) => (
        <g key={key}>
          <path
            d={`M${BAR.x + at * BAR.perJ} ${BAR.y - 4}v23`}
            stroke="currentColor"
            strokeWidth={2}
            strokeDasharray={key === "dove" ? "4 2" : undefined}
          />
          <text x={BAR.x + at * BAR.perJ} y={BAR.y + 32} textAnchor="middle">
            {say(`scene.${key}`, { work: formatNumber(at, 0, locale) })}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The hovering bird, its wings `phase` beats on. */
export function SceneView({ bird, f, phase }: { bird: Bird; f: HoverFigures; phase: number }) {
  const { say, locale } = useBirdWords();
  return (
    <svg viewBox="0 0 400 292" role="img" aria-label={say("view_scene")} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      <BirdFromAbove bird={bird} f={f} phase={phase} />
      <Height f={f} />
      <g className="fill-current" fontSize={12} textAnchor="middle">
        <text x={SIDE_VIEW.x} y={24} fontWeight={600}>
          {say("scene.beats", { beats: formatNumber(f.beats_hz, f.beats_hz < 10 ? 1 : 0, locale) })}
        </text>
        <text x={SIDE_VIEW.x} y={42}>
          {say("scene.air", { speed: formatNumber(f.air_m_s, 1, locale) })}
        </text>
        <text x={SIDE_VIEW.x} y={SIDE_VIEW.ground + 16}>
          {say(`scene.${f.verdict}`)}
        </text>
      </g>
      <WorkBar f={f} />
    </svg>
  );
}

/** The chart's frame in its own units, and what its axes run over, in powers of ten: 1 g to 100 kg, 1 to 100 J/kg. */
const CHART = { width: 330, height: 244, left: 36, right: 318, top: 32, base: 200, decades: 5, high: 2 } as const;
const across = (grams: number) => CHART.left + (Math.log10(grams) / CHART.decades) * (CHART.right - CHART.left);
const up = (work: number) => CHART.base - (Math.log10(work) / CHART.high) * (CHART.base - CHART.top);

/** Where each bird's name stands beside its dot, so that no two and no line meet. */
const NAME: Record<BirdKey, { dx: number; dy: number; anchor: "start" | "middle" | "end" }> = {
  hummingbird: { dx: 13, dy: 5, anchor: "start" },
  giant: { dx: 13, dy: 5, anchor: "start" },
  starling: { dx: 13, dy: 5, anchor: "start" },
  mallard: { dx: 9, dy: 21, anchor: "start" },
  goose: { dx: 10, dy: 16, anchor: "start" },
  swan: { dx: 0, dy: -13, anchor: "middle" },
};

function ChartAxes() {
  const { say, locale } = useBirdWords();
  const weights = [1, 10, 100, 1000, 10_000, 100_000];
  return (
    <g className="fill-current" fontSize={11}>
      <text x={8} y={18}>
        {say("chart.up")}
      </text>
      <path d={`M${CHART.left} ${CHART.top}V${CHART.base}H${CHART.right}`} fill="none" stroke="currentColor" />
      {[1, 10, 100].map((v) => (
        <text key={v} x={CHART.left - 5} y={up(v) + 4} textAnchor="end">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      {weights.map((v) => (
        <text key={v} x={across(v)} y={CHART.base + 16} textAnchor={v === 100_000 ? "end" : "middle"}>
          {v < 1000 ? `${v}\u00a0g` : `${v / 1000}\u00a0kg`}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={CHART.base + 34} textAnchor="middle">
        {say("chart.along")}
      </text>
    </g>
  );
}

/** One beat's work over the mass: the page's birds, the two lines, and a ring for the reader's own. */
export function WorkChart({ bird, f }: { bird: Bird; f: HoverFigures }) {
  const { say } = useBirdWords();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={say("view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartAxes />
      <g stroke="currentColor" strokeWidth={1.5}>
        <path d={`M${CHART.left} ${up(LIMIT_J_KG)}H${CHART.right}`} />
        <path d={`M${CHART.left} ${up(DOVE_J_KG)}H${CHART.right}`} strokeDasharray="6 3" />
      </g>
      <g className="fill-current" fontSize={11}>
        <text x={CHART.left + 5} y={up(LIMIT_J_KG) - 5}>
          {say("chart.limit")}
        </text>
        <text x={CHART.left + 5} y={up(DOVE_J_KG) - 5}>
          {say("chart.dove")}
        </text>
        {BIRD_KEYS.map((key) => {
          const [x, y] = [across(BIRDS[key].mass_g), up(figures(BIRDS[key]).work_j_kg)];
          const { dx, dy, anchor } = NAME[key];
          return (
            <g key={key}>
              <circle cx={x} cy={y} r={4} fill={hue(0)} />
              <text x={x + dx} y={y + dy} textAnchor={anchor}>
                {say(`birds.${key}`)}
              </text>
            </g>
          );
        })}
      </g>
      <circle
        cx={across(bird.mass_g)}
        cy={up(f.work_j_kg)}
        r={7}
        fill="none"
        stroke={ASKS[f.verdict]}
        strokeWidth={3}
      />
    </svg>
  );
}
