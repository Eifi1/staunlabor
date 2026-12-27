/**
 * The drawings of the kite's page: `SkyView`, `ForcesView`, `AngleChart`.
 *
 * Apart from `kitefly-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `kitefly-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/kitefly.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, WIND_M_S, type KiteflyFigures, type Moment, type Setup, type State } from "./simulate/kitefly";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The forces' colours, the kite in the first of them. */
const HUES = { lift: 0, drag: 1, weight: 2, pull: 3 } as const;

/** A place in the drawing, in its own units. */
export type Spot = readonly [number, number];

/** The sky in its own units: four to the metre, the hand's place, the ground a little below it. */
const SKY = { width: 360, height: 252, metre: 4, handX: 44, handY: 228, ground: 236 } as const;
/** The kite is drawn this long, about seven times its size, and this far from the knot its lines meet in. */
const SAIL = { half: 14, off: 9, tail: 34 } as const;

const at = (x_m: number, y_m: number): Spot => [SKY.handX + SKY.metre * x_m, SKY.handY - SKY.metre * y_m];
const line = (...spots: Spot[]) => spots.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The kite from the side, its lines meeting where the string is tied: tilted to the wind it feels, the tail blown behind it. */
function Kite({ knot, now, tiltDeg }: { knot: Spot; now: Moment; tiltDeg: number }) {
  const hue = useChartHue();
  const felt = (now.felt_deg * Math.PI) / 180;
  // The surface lies along the felt wind, its front raised by the tilt.
  const lean = felt - (tiltDeg * Math.PI) / 180;
  const along: Spot = [Math.cos(lean), -Math.sin(lean)];
  const above: Spot = [-Math.sin(lean), -Math.cos(lean)];
  const spot = (back: number, up: number): Spot => [
    knot[0] + along[0] * back + above[0] * up,
    knot[1] + along[1] * back + above[1] * up,
  ];
  const front = spot(-SAIL.half + 3, SAIL.off);
  const rear = spot(SAIL.half + 3, SAIL.off);
  const blown = (far: number, side: number): Spot => [
    rear[0] + Math.cos(felt) * far + Math.sin(felt) * side,
    rear[1] - Math.sin(felt) * far + Math.cos(felt) * side,
  ];
  const [a, b, c, d] = [blown(8, 7), blown(16, 2), blown(24, -3), blown(SAIL.tail, 3)];
  return (
    <g>
      <polyline
        points={line(spot(-6, SAIL.off), knot, spot(9, SAIL.off))}
        fill="none"
        stroke="currentColor"
        strokeWidth={0.8}
      />
      <path
        d={`M${line(rear)} Q${line(a)} ${line(b)} Q${line(c)} ${line(d)}`}
        fill="none"
        stroke={hue(HUES.drag)}
        strokeWidth={2}
      />
      <path
        data-testid="kite"
        d={`M${line(front)} Q${line(spot(0, SAIL.off + 7))} ${line(rear)} Z`}
        fill={hue(HUES.lift)}
        stroke={hue(HUES.lift)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
    </g>
  );
}

/** Who holds the line, sitting on the ground. */
function Flyer() {
  const { handX: x, handY: y, ground } = SKY;
  return (
    <g stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" fill="none">
      <circle cx={x - 13} cy={y - 19} r={4.5} fill="currentColor" stroke="none" />
      <polyline
        points={line([x - 13, y - 14], [x - 13, ground - 3], [x - 3, ground - 6], [x + 3, ground - 1])}
        strokeLinejoin="round"
      />
      <line x1={x - 1} y1={y} x2={x - 13} y2={y - 10} />
    </g>
  );
}

/** The wind from the left, longer arrows for more of it. */
function WindArrows({ wind }: { wind: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const long = 8 + 4 * wind;
  return (
    <g stroke="currentColor" className="fill-current">
      {[34, 46, 58].map((y) => (
        <path key={y} d={`M10,${y} h${long} m-5,-3.5 l5,3.5 l-5,3.5`} fill="none" strokeWidth={1.6} />
      ))}
      <text x={10} y={22} fontSize={13} stroke="none">
        {t("experiments.kitefly.sky.wind", { wind: `${formatNumber(wind, 1, locale)}${NBSP}m/s` })}
      </text>
    </g>
  );
}

/** The meadow from the side, four units to the metre: who holds the line, the line, the kite and the way it came. */
export function SkyView({
  setup,
  state,
  now,
  trail,
}: {
  setup: Setup;
  state: State;
  now: Moment;
  trail: readonly Spot[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const hand: Spot = [SKY.handX, SKY.handY];
  const knot = at(state.x_m, state.y_m);
  // A line longer than the way to the kite hangs through; how far is drawn, not worked out.
  const slack = Math.max(0, state.line_m - Math.hypot(state.x_m, state.y_m));
  const low = Math.min(SKY.ground, (hand[1] + knot[1]) / 2 + 2 * Math.min(20, SKY.metre * slack));
  return (
    <svg
      viewBox={`0 0 ${SKY.width} ${SKY.height}`}
      role="img"
      aria-label={t("experiments.kitefly.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[10, 20, 30, 40, 50].map((height) => (
        <g key={height}>
          <line
            x1={height > 40 ? 100 : 78}
            x2={SKY.width}
            y1={at(0, height)[1]}
            y2={at(0, height)[1]}
            stroke="currentColor"
            strokeOpacity={0.25}
          />
          <text x={SKY.width - 6} y={at(0, height)[1] - 3} fontSize={12} textAnchor="end" className="fill-current">
            {`${formatNumber(height, 0, locale)}${NBSP}m`}
          </text>
        </g>
      ))}
      <rect
        x={0}
        y={SKY.ground}
        width={SKY.width}
        height={SKY.height - SKY.ground}
        fill="currentColor"
        fillOpacity={0.3}
      />
      <WindArrows wind={setup.wind_m_s} />
      {trail.length > 1 && (
        <polyline
          points={line(...trail.map(([x, y]) => at(x, y)))}
          fill="none"
          stroke={hue(HUES.lift)}
          strokeOpacity={0.6}
          strokeWidth={1.5}
          strokeDasharray="1 5"
          strokeLinecap="round"
        />
      )}
      <path
        d={`M${line(hand)} Q${line([(hand[0] + knot[0]) / 2, low])} ${line(knot)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <Flyer />
      <Kite knot={knot} now={now} tiltDeg={setup.tilt_deg} />
    </svg>
  );
}

const ARROWS = { width: 340, height: 220, x: 100, y: 112, long: 82, words: 212 } as const;

/** An arrow from the kite: `angle` in degrees from downwind, turning upward, with its letter beyond the point. */
function Arrow({ angle, long, hue, letter }: { angle: number; long: number; hue: string; letter: string }) {
  if (long < 5) return null;
  const turn = (angle * Math.PI) / 180;
  const spot = (far: number, side: number): Spot => [
    ARROWS.x + Math.cos(turn) * far + Math.sin(turn) * side,
    ARROWS.y - Math.sin(turn) * far + Math.cos(turn) * side,
  ];
  const [x, y] = spot(long + 11, 0);
  const tip = Math.min(9, long);
  return (
    <g>
      <line
        x1={ARROWS.x}
        y1={ARROWS.y}
        x2={spot(long - tip, 0)[0]}
        y2={spot(long - tip, 0)[1]}
        stroke={hue}
        strokeWidth={4}
      />
      <polygon points={line(spot(long, 0), spot(long - tip, 5), spot(long - tip, -5))} fill={hue} />
      <text x={x} y={y + 5} fontSize={14} fontWeight={600} textAnchor="middle" className="fill-current">
        {letter}
      </text>
    </g>
  );
}

/** The four forces on the kite at this moment, the largest always drawn as long, their newtons beside them. */
export function ForcesView({ now, weight }: { now: Moment; weight: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const forces = [
    { key: "lift", letter: "L", newtons: now.lift_n, angle: now.felt_deg + 90 },
    { key: "drag", letter: "D", newtons: now.drag_n, angle: now.felt_deg },
    { key: "weight", letter: "W", newtons: weight, angle: -90 },
    { key: "pull", letter: "T", newtons: now.pull_n, angle: now.angle_deg + 180 },
  ] as const;
  const most = Math.max(...forces.map(({ newtons }) => newtons));
  return (
    <svg
      viewBox={`0 0 ${ARROWS.width} ${ARROWS.height}`}
      role="img"
      aria-label={t("experiments.kitefly.view_forces")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {forces.map(({ key, letter, newtons, angle }) => (
        <Arrow key={key} angle={angle} long={(ARROWS.long * newtons) / most} hue={hue(HUES[key])} letter={letter} />
      ))}
      <circle cx={ARROWS.x} cy={ARROWS.y} r={5} fill="currentColor" />
      {forces.map(({ key, letter, newtons }, k) => (
        <g key={key} className="fill-current">
          <rect x={ARROWS.words} y={26 + 46 * k} width={6} height={32} fill={hue(HUES[key])} />
          <text x={ARROWS.words + 12} y={37 + 46 * k} fontSize={12}>
            {`${letter}: ${t(`experiments.kitefly.forces.${key}`)}`}
          </text>
          <text x={ARROWS.words + 12} y={55 + 46 * k} fontSize={14} fontWeight={600}>
            {`${formatNumber(newtons, 1, locale)}${NBSP}N`}
          </text>
        </g>
      ))}
    </svg>
  );
}

const CHART = { width: 340, height: 216, left: 42, right: 330, top: 32, base: 172, deg: 70 } as const;
const windAt = (wind: number) => CHART.left + ((CHART.right - CHART.left) * wind) / WIND_M_S[1];
const angleAt = (deg: number) => CHART.base - ((CHART.base - CHART.top) * deg) / CHART.deg;
/** The winds a curve is drawn through, a tenth of a metre a second apart. */
const WINDS = Array.from({ length: 111 }, (_, k) => 1 + k / 10);

/** One kite's line angle in every wind, and the angle it never passes. */
function Curve({ setup, hue }: { setup: Setup; hue: string }) {
  const limit = angleAt(figures(setup).limit_deg);
  const points = WINDS.map((wind): Spot => {
    const { angle_deg } = figures({ ...setup, wind_m_s: Math.min(WIND_M_S[1], wind) });
    return [windAt(wind), angleAt(angle_deg)];
  });
  return (
    <g stroke={hue} fill="none">
      <line x1={CHART.left} x2={CHART.right} y1={limit} y2={limit} strokeDasharray="3 4" />
      <polyline points={line(...points)} strokeWidth={2.5} />
    </g>
  );
}

/** The line's angle over the wind: one kite with its place now, or several beside each other, each with its word. */
export function AngleChart({
  name,
  kites,
  shown,
}: {
  name: string;
  kites: readonly { setup: Setup; label?: string }[];
  /** The one kite's balance, for the dot. */
  shown?: KiteflyFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={name}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={17} fontSize={12} className="fill-current">
        {t("experiments.kitefly.chart.angle")}
      </text>
      {[0, 20, 40, 60].map((deg) => (
        <g key={deg}>
          <line
            x1={CHART.left}
            x2={CHART.right}
            y1={angleAt(deg)}
            y2={angleAt(deg)}
            stroke="currentColor"
            strokeOpacity={deg === 0 ? 1 : 0.2}
          />
          <text x={CHART.left - 6} y={angleAt(deg) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        </g>
      ))}
      {[0, 2, 4, 6, 8, 10, 12].map((wind) => (
        <text
          key={wind}
          x={windAt(wind)}
          y={CHART.base + 17}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(wind, 0, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 9}
        fontSize={12}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.kitefly.chart.wind")}
      </text>
      {kites.map(({ setup, label }, k) => (
        <g key={k}>
          <Curve setup={setup} hue={hue(k)} />
          {label && (
            <>
              <line x1={196} x2={214} y1={126 + 20 * k} y2={126 + 20 * k} stroke={hue(k)} strokeWidth={3} />
              <text x={220} y={130 + 20 * k} fontSize={12} className="fill-current">
                {label}
              </text>
            </>
          )}
        </g>
      ))}
      {shown && (
        <circle
          data-testid="here"
          cx={windAt(kites[0].setup.wind_m_s)}
          cy={angleAt(shown.angle_deg)}
          r={6}
          fill={hue(0)}
          stroke="currentColor"
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}
