/**
 * The drawings of the propeller's page: `StreamView`, `SizeChart`; `powerText`, a power as the page writes it, and `dotsPerSecond`, the
 * drawing's pace.
 *
 * Apart from `propeller-page.tsx` (the size limits): the page holds the state and the play, `propeller-sections.tsx` the text below it.
 * Every number written is the port's (`simulate/propeller.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, type Propeller, type PropellerFigures } from "./simulate/propeller";
import { STAGE, VIEW_FRAME } from "./stage";

/** A power with its unit, watts below a kilowatt. */
export function powerText(watts: number, locale: string): string {
  if (watts < 1000) return `${formatNumber(watts, 0, locale)}\u00a0W`;
  return `${formatNumber(watts / 1000, watts < 99_950 ? 1 : 0, locale)}\u00a0kW`;
}

/** The scene in its own units: the window the stream is seen through (its top, its height), the disc's place, the axis in the window. */
const SCENE = { width: 400, height: 280, top: 28, tall: 204, disc: 196, axis: 102 };
/** The disc's half height: from the smallest disc to the largest, each doubling as much more. */
const HALF = { least: 18, more: 60, smallest_m: 0.3, times: 40 };
/** Dots this far apart in the jet; units a second for each m/s, and the most of them. */
const DOTS = { apart: 36, perSpeed: 6, fastest: 240 };
/** The lines the dots run on, as shares of the tube's half width: none on the axis, where the arrow is. */
const LANES = [-0.92, -0.62, -0.32, 0.32, 0.62, 0.92];
/** Where the medium goes slower than this share of its speed in the disc, no dots are drawn: they would stand crowded. */
const CALM = 0.3;
const STEP = 4;
const FLOW_HUE = 0;
const THRUST_HUE = 1;

/** How many dots pass a place in a second: the jet's own pace, slowed down. */
export function dotsPerSecond(shown: PropellerFigures): number {
  return Math.min(DOTS.fastest, DOTS.perSpeed * shown.jet_m_s) / DOTS.apart;
}

/** The disc's half height in the drawing. */
function halfOf(diameter_m: number): number {
  const share = Math.log(diameter_m / HALF.smallest_m) / Math.log(HALF.times);
  return HALF.least + HALF.more * Math.min(1.1, Math.max(0, share));
}

/**
 * The stream along the axis, a point each few units: how fast it goes, as a share of its speed in the disc, and how wide it is. Only the
 * ends and the disc are the model's; in between the speed rises as on the axis of an even ring of vortices, which is drawn, not reckoned.
 */
function streamOf(propeller: Propeller, shown: PropellerFigures, half: number) {
  const travel = propeller.speed_m_s / shown.disc_m_s;
  return Array.from({ length: SCENE.width / STEP + 1 }, (_, k) => {
    const x = k * STEP;
    const off = x - SCENE.disc;
    const share = travel + (1 - travel) * (1 + off / Math.hypot(off, half));
    return { x, share, half: half / Math.sqrt(share) };
  });
}

type Stream = ReturnType<typeof streamOf>;

/** Where the dots of one lane are, `phase` of a dot's distance on: evenly apart in time, so close where the stream is slow. */
function dotsOf(stream: Stream, shown: PropellerFigures, phase: number) {
  // The time from one dot to the next, in units of the drawing at the disc's speed.
  const every = DOTS.apart / (shown.jet_m_s / shown.disc_m_s);
  const dots: { x: number; half: number; faint: number }[] = [];
  const start = SCENE.disc / STEP;
  /** From the disc outwards, `way` 1 downstream and -1 upstream; a dot wherever another `every` has gone by. */
  const run = (way: 1 | -1) => {
    let time = 0;
    let next = way === 1 ? phase * every : (1 - phase) * every;
    for (let k = start; stream[k + way] !== undefined && stream[k].share > CALM; k += way) {
      const [here, there] = [stream[k], stream[k + way]];
      const long = (2 * STEP) / (here.share + there.share);
      while (next <= time + long) {
        const part = (next - time) / long;
        dots.push({
          x: here.x + way * STEP * part,
          half: here.half + (there.half - here.half) * part,
          faint: Math.min(1, (here.share - CALM) / 0.2),
        });
        next += every;
      }
      time += long;
    }
  };
  run(-1);
  run(1);
  return dots;
}

/** The disc edge on with its shaft, and the thrust as an arrow against the stream. */
function Disc({ half, thrust_n }: { half: number; thrust_n: number }) {
  const hue = useChartHue();
  const tip = SCENE.disc - 30 - Math.min(60, (50 * thrust_n) / 3000);
  const { axis, disc } = SCENE;
  return (
    <g>
      <line x1={disc} y1={axis} x2={disc + 34} y2={axis} stroke="currentColor" strokeWidth={5} strokeLinecap="round" />
      <ellipse
        cx={disc}
        cy={axis}
        rx={5}
        ry={half}
        fill="currentColor"
        fillOpacity={0.35}
        stroke="currentColor"
        strokeWidth={2}
      />
      <line x1={disc} y1={axis} x2={tip + 8} y2={axis} stroke={hue(THRUST_HUE)} strokeWidth={4} />
      <polygon points={`${tip},${axis} ${tip + 11},${axis - 6} ${tip + 11},${axis + 6}`} fill={hue(THRUST_HUE)} />
    </g>
  );
}

/**
 * The propeller from the side with the stream through it, from left to right: wide and slow before the disc, narrow and fast behind it;
 * below, how fast it goes far ahead, in the disc and far behind.
 */
export function StreamView({
  propeller,
  shown,
  phase,
}: {
  propeller: Propeller;
  shown: PropellerFigures;
  phase: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.propeller.scene.${key}`);
  const half = halfOf(propeller.diameter_m);
  const stream = streamOf(propeller, shown, half);
  // Outside the window it is cut off; a far point at rest is endlessly wide.
  const edge = (side: 1 | -1) =>
    stream.map((at) => `${at.x},${(SCENE.axis + side * Math.min(400, at.half)).toFixed(1)}`);
  const speeds = [
    { key: "ahead", x: 62, value: propeller.speed_m_s },
    { key: "disc", x: SCENE.disc, value: shown.disc_m_s },
    { key: "behind", x: 330, value: shown.jet_m_s },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.propeller.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={19} fontSize={13} className="fill-current">
        {`${s("thrust")} ${formatNumber(propeller.thrust_n, 0, locale)}\u00a0N`}
      </text>
      <text x={SCENE.width - 12} y={19} fontSize={13} textAnchor="end" className="fill-current">
        {`${s("power")} ${powerText(shown.power_w, locale)}`}
      </text>
      <svg x={0} y={SCENE.top} width={SCENE.width} height={SCENE.tall} overflow="hidden">
        <polygon
          points={[...edge(-1), ...edge(1).reverse()].join(" ")}
          fill={hue(FLOW_HUE)}
          fillOpacity={0.12}
          stroke={hue(FLOW_HUE)}
          strokeOpacity={0.6}
          strokeWidth={1.5}
        />
        {dotsOf(stream, shown, phase).flatMap((dot, k) =>
          LANES.map((lane) => (
            <circle
              key={`${k}:${lane}`}
              cx={dot.x}
              cy={SCENE.axis + lane * dot.half}
              r={2.4}
              fill={hue(FLOW_HUE)}
              fillOpacity={dot.faint}
            />
          )),
        )}
        <Disc half={half} thrust_n={propeller.thrust_n} />
      </svg>
      {speeds.map((at) => (
        <g key={at.key} className="fill-current">
          <text x={at.x} y={250} fontSize={12} textAnchor="middle">
            {s(at.key)}
          </text>
          <text x={at.x} y={269} fontSize={14} fontWeight={600} textAnchor="middle">
            {`${formatNumber(at.value, 1, locale)}\u00a0m/s`}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** The trick's chart: diameters from 0.3 to 12 m, least powers from 1 to 100 kW, both on logarithmic tracks. */
const CHART = { width: 400, height: 260, left: 44, right: 388, top: 34, base: 208, from: 0.3, to: 12, most: 100 };
/** The speed of the line under way, m/s. */
const CRUISE = 20;
const SIZES = Array.from({ length: 61 }, (_, k) => CHART.from * (CHART.to / CHART.from) ** (k / 60));

/** The least power over the disc's diameter for the page's thrust, at rest and at 20 m/s; on both lines the page's disc and four times it. */
export function SizeChart({ propeller }: { propeller: Propeller }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.propeller.chart.${key}`);
  const x = (size: number) =>
    CHART.left + (Math.log(size / CHART.from) / Math.log(CHART.to / CHART.from)) * (CHART.right - CHART.left);
  const y = (kw: number) => CHART.base - (Math.log(kw) / Math.log(CHART.most)) * (CHART.base - CHART.top);
  const kw = (size: number, speed: number) =>
    figures({ ...propeller, diameter_m: size, speed_m_s: speed }).power_w / 1000;
  const lines = [
    { key: "rest", speed: 0, hue: 0, label: { x: x(1.25), y: y(6.5), anchor: "end" as const }, below: true },
    {
      key: "cruise",
      speed: CRUISE,
      hue: 1,
      label: { x: CHART.right, y: y(20) + 18, anchor: "end" as const },
      below: false,
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.propeller.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[1, 3, 10, 30, 100].map((v) => (
        <g key={v}>
          <line
            x1={CHART.left}
            y1={y(v)}
            x2={CHART.right}
            y2={y(v)}
            stroke="currentColor"
            strokeOpacity={v === 1 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      {[0.5, 1, 2, 4, 8].map((v) => (
        <text key={v} x={x(v)} y={CHART.base + 18} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(v, v < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={8} y={18} fontSize={12} className="fill-current">
        {c("power")}
      </text>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 12}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {c("size")}
      </text>
      {lines.map((line) => (
        <g key={line.key}>
          <polyline
            points={SIZES.map((size) => `${x(size)},${y(kw(size, line.speed))}`).join(" ")}
            fill="none"
            stroke={hue(line.hue)}
            strokeWidth={2.5}
          />
          <text x={line.label.x} y={line.label.y} fontSize={12} textAnchor={line.label.anchor} className="fill-current">
            {c(line.key)}
          </text>
          {[propeller.diameter_m, 2 * propeller.diameter_m].map((size) => {
            const at = kw(size, line.speed);
            return (
              <g key={size}>
                <circle cx={x(size)} cy={y(at)} r={5} fill={hue(line.hue)} />
                <text
                  x={x(size) + (line.below ? -8 : 0)}
                  y={y(at) + (line.below ? 16 : -10)}
                  fontSize={12}
                  textAnchor={line.below ? "end" : "middle"}
                  className="fill-current"
                >
                  {formatNumber(at, 1, locale)}
                </text>
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
