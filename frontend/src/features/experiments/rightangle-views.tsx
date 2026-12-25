/**
 * The drawings of the page of the pucks that part at a right angle: `SceneView`, `TriangleView`, `AngleChart`,
 * `TrickView`.
 *
 * Apart from `rightangle-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `rightangle-sections.tsx` the text below it. Every number drawn is the port's (`simulate/rightangle.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { OFFSETS, RADIUS_M, RUN_M, figures, place, type Hit, type RightangleFigures } from "./simulate/rightangle";
import { STAGE, VIEW_FRAME } from "./stage";

const PUSHED_HUE = 2;
const STRUCK_HUE = 4;

/** The table from above in its own units: where the struck puck rests, and the units a metre takes. */
const SCENE = { width: 440, height: 290, x: 190, y: 135, scale: 350, corner: 46 };

const RAD = Math.PI / 180;

/** The scene's place of a point on the table: `y` towards the struck puck's side, which is up. */
const at = (x: number, y: number): [number, number] => [SCENE.x + x * SCENE.scale, SCENE.y - y * SCENE.scale];

/** The angle between the two ways, drawn where they cross: a square corner for a right angle, else an arc. */
function Corner({ hit, shown }: { hit: Hit; shown: RightangleFigures }) {
  if (shown.pushed_deg === null || hit.offset === 0) return null;
  const [x1, y1] = place(hit, 0);
  const [cx, cy] = at(x1, y1);
  const r = SCENE.corner;
  // On the screen `y` runs down, and the pushed puck leaves downwards.
  const [ax, ay] = [r * Math.cos(shown.struck_deg * RAD), -r * Math.sin(shown.struck_deg * RAD)];
  const [bx, by] = [r * Math.cos(shown.pushed_deg * RAD), r * Math.sin(shown.pushed_deg * RAD)];
  const d =
    shown.outcome === "right"
      ? `M${cx + ax},${cy + ay} l${bx},${by} L${cx + bx},${cy + by}`
      : `M${cx + ax},${cy + ay} A${r},${r} 0 0 1 ${cx + bx},${cy + by}`;
  return <path d={d} fill="none" stroke="currentColor" strokeWidth={2} />;
}

/** The angle between the ways, and which puck is which, in the corner no puck gets to. */
function SceneWords({ hit, shown }: { hit: Hit; shown: RightangleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.rightangle.play.${key}`, values);
  const angle = shown.between_deg === null ? "–" : `${formatNumber(shown.between_deg, 1, locale)}°`;
  const times = formatNumber(hit.ratio, 2, locale);
  return (
    <g className="fill-current" fontSize={12}>
      <text x={10} y={22} fontSize={14} fontWeight={600}>
        {`${p("between_short")} ${angle}`}
      </text>
      <circle cx={16} cy={38} r={5} fill={hue(PUSHED_HUE)} />
      <text x={26} y={42}>
        {p("pushed")}
      </text>
      <circle cx={16} cy={56} r={5} fill={hue(STRUCK_HUE)} />
      <text x={26} y={60}>
        {p("struck", { times })}
      </text>
    </g>
  );
}

/**
 * The air table from above, to scale: the pushed puck comes from the left, the struck one rests; both ways, drawn as
 * far as the pucks get, the angle where they cross, and the pucks `t` seconds after the hit (before it, `t < 0`).
 */
export function SceneView({ hit, shown, t }: { hit: Hit; shown: RightangleFigures; t: number }) {
  const { t: words } = useTranslation();
  const hue = useChartHue();
  const span = RUN_M / hit.speed_m_s;
  const spots = [-span, 0, t, span].map((s) => {
    const [x1, y1, x2, y2] = place(hit, s);
    return { pushed: at(x1, y1), struck: at(x2, y2) };
  });
  const [start, met, now, end] = spots;
  const r = RADIUS_M * SCENE.scale;
  const line = (a: [number, number], b: [number, number], stroke: string, dash?: string) => (
    <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={stroke} strokeWidth={2} strokeDasharray={dash} />
  );
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={words("experiments.rightangle.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {line(start.pushed, met.pushed, hue(PUSHED_HUE))}
      {line(met.pushed, end.pushed, hue(PUSHED_HUE), "6 4")}
      {line(met.pushed, met.struck, "currentColor", "2 3")}
      {line(met.struck, end.struck, hue(STRUCK_HUE), "6 4")}
      {[met.pushed, met.struck].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      ))}
      <Corner hit={hit} shown={shown} />
      <circle cx={now.struck[0]} cy={now.struck[1]} r={r} fill={hue(STRUCK_HUE)} />
      <circle cx={now.pushed[0]} cy={now.pushed[1]} r={r} fill={hue(PUSHED_HUE)} />
      <SceneWords hit={hit} shown={shown} />
    </svg>
  );
}

/** An arrow whose head never is longer than the arrow. */
function Arrow({ from, to, colour }: { from: [number, number]; to: [number, number]; colour: string }) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  if (length < 0.5) return null;
  const head = Math.min(10, length);
  const turn = Math.atan2(to[1] - from[1], to[0] - from[0]) / RAD;
  return (
    <g transform={`translate(${from[0]} ${from[1]}) rotate(${turn.toFixed(2)})`}>
      <line x1={0} y1={0} x2={length - head} y2={0} stroke={colour} strokeWidth={3} />
      <path d={`M${length},0 l${-head},${-head / 2} v${head} Z`} fill={colour} />
    </g>
  );
}

/** The arrows of momentum in their own units: where the arrow before begins and ends, and its length. */
const TRIANGLE = { width: 320, height: 186, x: 112, y: 40, long: 130 };

/**
 * The momenta: the arrow before the hit on top, under it the two after it, one put on the other's end. Where they meet
 * lies on the solid half circle; on the dashed one, over the arrow before, the angle there is a right one (Thales).
 */
export function TriangleView({ shown }: { shown: RightangleFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.rightangle.triangle.${key}`);
  const { x, y, long } = TRIANGLE;
  const kept = long * Math.sqrt(shown.pushed_energy);
  const phi = (shown.pushed_deg ?? 0) * RAD;
  const corner: [number, number] = [x + kept * Math.cos(phi), y + kept * Math.sin(phi)];
  const tip: [number, number] = [x + long, y];
  const half = (share: number) => {
    const r = (long * share) / 2;
    return `M${tip[0] - 2 * r},${y} A${r},${r} 0 0 0 ${tip[0]},${y}`;
  };
  return (
    <svg
      viewBox={`0 0 ${TRIANGLE.width} ${TRIANGLE.height}`}
      role="img"
      aria-label={t("experiments.rightangle.view_triangle")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={half(shown.circle)} fill="none" stroke="currentColor" strokeOpacity={0.7} />
      <path d={half(1)} fill="none" stroke="currentColor" strokeDasharray="4 4" />
      <Arrow from={[x, y]} to={tip} colour="currentColor" />
      <Arrow from={[x, y]} to={corner} colour={hue(PUSHED_HUE)} />
      <Arrow from={corner} to={tip} colour={hue(STRUCK_HUE)} />
      <g className="fill-current" fontSize={11}>
        <text x={x + long / 2} y={26} textAnchor="middle">
          {w("before")}
        </text>
        <rect x={12} y={168} width={8} height={8} fill={hue(PUSHED_HUE)} />
        <text x={24} y={176}>
          {w("pushed")}
        </text>
        <rect x={168} y={168} width={8} height={8} fill={hue(STRUCK_HUE)} />
        <text x={180} y={176}>
          {w("struck")}
        </text>
      </g>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 186, left: 40, right: 300, top: 14, base: 144 };
/** The offsets the chart's line is worked out at. */
const STEPS = 48;

/** The angle between the ways for every offset: the reader's pucks as a line, the right angle dashed. */
export function AngleChart({ hit, shown }: { hit: Hit; shown: RightangleFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = OFFSETS[1];
  const x = (offset: number) => CHART.left + (offset / most) * (CHART.right - CHART.left);
  const y = (deg: number) => CHART.base - (deg / 180) * (CHART.base - CHART.top);
  const points: string[] = [];
  for (let k = 0; k <= STEPS; k += 1) {
    const offset = (most * k) / STEPS;
    const deg = figures({ ...hit, offset }).between_deg;
    if (deg !== null) points.push(`${x(offset).toFixed(1)},${y(deg).toFixed(1)}`);
  }
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.rightangle.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <polyline points={points.join(" ")} fill="none" stroke={hue(STRUCK_HUE)} strokeWidth={3} />
      <line x1={CHART.left} y1={y(90)} x2={CHART.right} y2={y(90)} stroke="currentColor" strokeDasharray="4 4" />
      {shown.between_deg !== null && (
        <circle cx={x(hit.offset)} cy={y(shown.between_deg)} r={5} fill={hue(PUSHED_HUE)} />
      )}
      <g className="fill-current" fontSize={11}>
        {[0, 90, 180].map((deg) => (
          <text key={deg} x={CHART.left - 5} y={y(deg) + 4} textAnchor="end">
            {`${deg}°`}
          </text>
        ))}
        {[0, 0.5, most].map((offset) => (
          <text key={offset} x={x(offset)} y={CHART.base + 15} textAnchor="middle">
            {`${formatNumber(100 * offset, 0, locale)} %`}
          </text>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 9} textAnchor="middle">
          {t("experiments.rightangle.chart.offset")}
        </text>
      </g>
    </svg>
  );
}

/** Pythagoras' drawing in its own units: the arrow before the hit, and the hit it shows. */
const SQUARES = { width: 220, height: 240, x: 62, y: 112, long: 100 };
const SHOWN: Hit = { offset: 0.5, ratio: 1, restitution: 1, speed_m_s: 0.5 };

/** The square on the side from `a` to `b`, on its left as one goes, and the share of the energy written in it. */
function Side({ a, b, colour, share }: { a: [number, number]; b: [number, number]; colour: string; share: number }) {
  const locale = useLocale();
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const corners = [a, b, [b[0] + dy, b[1] - dx], [a[0] + dy, a[1] - dx]];
  return (
    <g>
      <polygon
        points={corners.map((c) => c.map((v) => v.toFixed(1)).join(",")).join(" ")}
        fill={colour}
        fillOpacity={0.18}
        stroke={colour}
      />
      <text
        x={(a[0] + b[0] + dy) / 2}
        y={(a[1] + b[1] - dx) / 2 + 5}
        fontSize={13}
        textAnchor="middle"
        className="fill-current"
      >
        {`${formatNumber(100 * share, 0, locale)} %`}
      </text>
    </g>
  );
}

/** The page's hit as Pythagoras' figure: the squares on the arrows are the energies, a quarter and three quarters. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y, long } = SQUARES;
  const f = figures(SHOWN);
  const phi = (f.pushed_deg ?? 0) * RAD;
  const kept = long * Math.sqrt(f.pushed_energy);
  const from: [number, number] = [x, y];
  const to: [number, number] = [x + long, y];
  const corner: [number, number] = [x + kept * Math.cos(phi), y + kept * Math.sin(phi)];
  return (
    <svg
      viewBox={`0 0 ${SQUARES.width} ${SQUARES.height}`}
      role="img"
      aria-label={t("experiments.rightangle.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Side a={from} b={to} colour="currentColor" share={1} />
      <Side a={corner} b={from} colour={hue(PUSHED_HUE)} share={f.pushed_energy} />
      <Side a={to} b={corner} colour={hue(STRUCK_HUE)} share={f.struck_energy} />
      <Arrow from={from} to={to} colour="currentColor" />
      <Arrow from={from} to={corner} colour={hue(PUSHED_HUE)} />
      <Arrow from={corner} to={to} colour={hue(STRUCK_HUE)} />
    </svg>
  );
}
