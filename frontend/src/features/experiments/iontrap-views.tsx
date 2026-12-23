/**
 * The drawings of the ion trap's page: `SaddleView`, `TrackChart`, `EdgeView`, `TrickView`.
 *
 * Apart from `iontrap-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `iontrap-sections.tsx` the text below it, and this file
 * the drawings. Every number drawn is the port's (`simulate/iontrap.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { EDGE_Q, FLIPS, IONS, qOf, type Ion, type Track, type Trap } from "./simulate/iontrap";
import { STAGE, VIEW_FRAME } from "./stage";

const ION_HUE = 1;
const PLUS_HUE = 4;
const MINUS_HUE = 2;

/** The scene in its own units: a slanted look at the saddle above and, under it, at the four
 *  rods from their ends. `s` is the way to the rods, `tilt` how flat a circle lies. */
const SCENE = { width: 560, height: 372, cx: 280, saddle: 104, floor: 272, s: 122, tilt: 0.42, rise: 46 };
const TURN = (32 * Math.PI) / 180;
/** A rod's radius: its surface stands where the model's ion hits, one away from the middle. */
const ROD_R = 0.3;
const ROD_AT = 1 + ROD_R;

/** A point of the trap at a height, on the drawing. */
function place(x: number, y: number, middle: number, up = 0): [number, number] {
  const across = x * Math.cos(TURN) - y * Math.sin(TURN);
  const along = x * Math.sin(TURN) + y * Math.cos(TURN);
  return [SCENE.cx + SCENE.s * across, middle + SCENE.s * SCENE.tilt * along - up];
}

const line = (points: readonly (readonly [number, number])[]) =>
  points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

const RINGS = [0.25, 0.5, 0.75, 1];
const SPOKES = 16;

/** The saddle of the ion's energy at `lean`: 1 uphill towards the rods A, −1 towards B. */
function Saddle({ lean }: { lean: number }) {
  const at = (r: number, a: number) => {
    const [x, y] = [r * Math.cos(a), r * Math.sin(a)];
    return place(x, y, SCENE.saddle, SCENE.rise * lean * (x * x - y * y));
  };
  const angles = Array.from({ length: 49 }, (_, k) => (k * 2 * Math.PI) / 48);
  return (
    <g fill="none" stroke="currentColor">
      <polygon points={line(angles.map((a) => at(1, a)))} className="fill-current" fillOpacity={0.07} stroke="none" />
      {RINGS.map((r) => (
        <polyline
          key={r}
          points={line(angles.map((a) => at(r, a)))}
          strokeOpacity={r === 1 ? 0.9 : 0.35}
          strokeWidth={r === 1 ? 2 : 1}
        />
      ))}
      {Array.from({ length: SPOKES / 2 }, (_, k) => (k * 2 * Math.PI) / SPOKES).map((a) => (
        <polyline
          key={a}
          points={line([-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1].map((r) => at(r, a)))}
          strokeOpacity={0.35}
        />
      ))}
    </g>
  );
}

/** The four rods seen from their ends, each pair with its sign and as strong as the voltage is now. */
function Rods({ lean }: { lean: number }) {
  const hue = useChartHue();
  const rods = [
    { name: "A", x: ROD_AT, y: 0, sign: lean },
    { name: "A", x: -ROD_AT, y: 0, sign: lean },
    { name: "B", x: 0, y: ROD_AT, sign: -lean },
    { name: "B", x: 0, y: -ROD_AT, sign: -lean },
  ];
  return (
    <g>
      {rods.map(({ name, x, y, sign }) => {
        const [cx, cy] = place(x, y, SCENE.floor);
        const outwards = cx < SCENE.cx ? -1 : 1;
        return (
          <g key={`${name}${x}${y}`}>
            <ellipse
              cx={cx}
              cy={cy}
              rx={ROD_R * SCENE.s}
              ry={ROD_R * SCENE.s * SCENE.tilt}
              fill={hue(sign >= 0 ? PLUS_HUE : MINUS_HUE)}
              fillOpacity={0.1 + 0.6 * Math.abs(sign)}
              stroke="currentColor"
              strokeWidth={1.5}
            />
            <text x={cx} y={cy + 6} fontSize={18} fontWeight={700} textAnchor="middle" className="fill-current">
              {Math.abs(sign) < 0.05 ? "0" : sign > 0 ? "+" : "−"}
            </text>
            <text x={cx + outwards * 49} y={cy + 5} fontSize={15} textAnchor="middle" className="fill-current">
              {name}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * One moment in the trap: above, the ion as a ball on the saddle of its electrical energy, which
 * tips over as the voltage changes sign; below, the four rods from their ends with the signs of
 * their voltage, the ion between them and its way so far.
 */
export function SaddleView({ lean, path, upTo }: { lean: number; path: Track; upTo: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [x, y] = [path.x[upTo], path.y[upTo]];
  const [bx, by] = place(x, y, SCENE.saddle, SCENE.rise * lean * (x * x - y * y));
  const [fx, fy] = place(x, y, SCENE.floor);
  const stride = Math.max(1, Math.ceil(upTo / 500));
  const way: [number, number][] = [];
  for (let i = 0; i < upTo; i += stride) way.push(place(path.x[i], path.y[i], SCENE.floor));
  way.push([fx, fy]);
  const label = (key: string) => t(`experiments.iontrap.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.iontrap.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Saddle lean={lean} />
      <line x1={bx} y1={by} x2={fx} y2={fy} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="3 4" />
      <circle cx={bx} cy={by - 6} r={8} fill={hue(ION_HUE)} stroke="currentColor" />
      <Rods lean={lean} />
      <polyline points={line(way)} fill="none" stroke={hue(ION_HUE)} strokeOpacity={0.8} strokeWidth={1.6} />
      <circle cx={fx} cy={fy} r={5} fill={hue(ION_HUE)} stroke="currentColor" />
      <text x={10} y={22} fontSize={15} className="fill-current">
        {label("energy")}
      </text>
      <text x={10} y={SCENE.height - 12} fontSize={15} className="fill-current">
        {label("rods")}
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 176, left: 26, right: 330, top: 22, base: 146 };

/**
 * The ion's way over time in both directions, between the rods (the two lines at the edge), up to
 * where it meets one; the dot is now. The axis ends after the flips watched, or a little past the
 * moment the ion is lost.
 */
export function TrackChart({ trap, path, upTo }: { trap: Trap; path: Track; upTo: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.iontrap.chart.${key}`);
  const span = path.hit === null ? FLIPS : Math.min(FLIPS, 1.25 * path.hit);
  const x = (flips: number) => CHART.left + (flips / span) * (CHART.right - CHART.left);
  const middle = (CHART.top + CHART.base) / 2;
  const y = (share: number) => middle - (share * (CHART.base - CHART.top)) / 2;
  const at = (i: number) => (i === path.x.length - 1 && path.hit !== null ? path.hit : i * path.step);
  const curve = (values: readonly number[]) =>
    line(values.map((v, i) => [x(at(i)), y(v)] as const).filter((_, i) => i % 2 === 0 || i === values.length - 1));
  const end = (span / trap.mhz) * 1000;
  /** Where the path ends: at the rod it met, whichever pair that is. */
  const [endX, endY] = [path.x[path.x.length - 1], path.y[path.y.length - 1]];
  const wall = Math.abs(endY) > Math.abs(endX) ? endY : endX;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.iontrap.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[1, -1].map((side) => (
        <line key={side} x1={CHART.left} y1={y(side)} x2={CHART.right} y2={y(side)} stroke="currentColor" />
      ))}
      <line x1={CHART.left} y1={middle} x2={CHART.right} y2={middle} stroke="currentColor" strokeOpacity={0.3} />
      <polyline points={curve(path.x)} fill="none" stroke={hue(MINUS_HUE)} strokeWidth={1.4} />
      <polyline points={curve(path.y)} fill="none" stroke={hue(ION_HUE)} strokeWidth={1.6} />
      <circle cx={x(at(upTo))} cy={y(path.x[upTo])} r={3.5} fill={hue(MINUS_HUE)} />
      <circle cx={x(at(upTo))} cy={y(path.y[upTo])} r={3.5} fill={hue(ION_HUE)} />
      {path.hit !== null && (
        <path d={`M${x(path.hit) - 4},${y(wall) - 4} l8,8 m0,-8 l-8,8`} stroke="currentColor" strokeWidth={2} />
      )}
      <text x={CHART.left} y={CHART.top - 8} fontSize={10} className="fill-current">
        {c("rod")}
      </text>
      <text x={CHART.right} y={CHART.top - 8} fontSize={10} textAnchor="end" fill={hue(MINUS_HUE)}>
        {c("a")}
      </text>
      <text x={CHART.right} y={CHART.base + 13} fontSize={10} textAnchor="end" fill={hue(ION_HUE)}>
        {c("b")}
      </text>
      <text x={CHART.left} y={CHART.height - 6} fontSize={10} className="fill-current">
        0
      </text>
      <text x={CHART.right} y={CHART.height - 4} fontSize={10} textAnchor="end" className="fill-current">
        {`${path.hit !== null ? "" : `${t("experiments.iontrap.chart.flips", { n: String(FLIPS) })} · `}${formatNumber(end, 0, locale)} ns`}
      </text>
    </svg>
  );
}

const LANES = { width: 340, height: 128, left: 82, right: 326, top: 22, lane: 25, most: 1.4 };

/**
 * Where each of the three ions stands on the scale of `q` at this voltage and frequency, and how
 * far a flipping field holds (the tinted part); past the scale's end an arrow. The ion chosen is
 * filled. In a still field nothing is tinted: it holds none.
 */
export function EdgeView({ trap }: { trap: Trap }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (q: number) => LANES.left + (Math.min(q, LANES.most) / LANES.most) * (LANES.right - LANES.left);
  const foot = LANES.top + 3 * LANES.lane;
  const holds = trap.field === "flip";
  return (
    <svg
      viewBox={`0 0 ${LANES.width} ${LANES.height}`}
      role="img"
      aria-label={t("experiments.iontrap.view_edge")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {holds && (
        <rect
          x={x(0)}
          y={LANES.top}
          width={x(EDGE_Q) - x(0)}
          height={foot - LANES.top}
          fill={hue(ION_HUE)}
          fillOpacity={0.18}
        />
      )}
      <line x1={x(EDGE_Q)} y1={LANES.top} x2={x(EDGE_Q)} y2={foot} stroke="currentColor" strokeDasharray="4 3" />
      <text x={x(EDGE_Q)} y={LANES.top - 7} fontSize={10} textAnchor="middle" className="fill-current">
        {`q = ${formatNumber(EDGE_Q, 3, locale)}`}
      </text>
      {(Object.keys(IONS) as Ion[]).map((ion, k) => {
        const q = qOf({ ...trap, ion });
        const y = LANES.top + (k + 0.5) * LANES.lane;
        const chosen = ion === trap.ion;
        const past = q > LANES.most;
        return (
          <g key={ion}>
            <text x={LANES.left - 8} y={y + 4} fontSize={11} textAnchor="end" className="fill-current">
              {t(`experiments.iontrap.play.ions.${ion}`)}
            </text>
            <line x1={x(0)} y1={y} x2={LANES.right} y2={y} stroke="currentColor" strokeOpacity={0.35} />
            {past ? (
              <path
                d={`M${LANES.right - 9},${y - 5} l9,5 l-9,5 z`}
                fill={hue(ION_HUE)}
                fillOpacity={chosen ? 1 : 0.3}
                stroke={hue(ION_HUE)}
              />
            ) : (
              <circle
                cx={x(q)}
                cy={y}
                r={5}
                fill={hue(ION_HUE)}
                fillOpacity={chosen ? 1 : 0.3}
                stroke={hue(ION_HUE)}
                strokeWidth={1.5}
              />
            )}
          </g>
        );
      })}
      <text x={x(0)} y={foot + 14} fontSize={10} textAnchor="middle" className="fill-current">
        0
      </text>
      <text x={LANES.right} y={foot + 14} fontSize={10} textAnchor="end" className="fill-current">
        {`q ${formatNumber(LANES.most, 1, locale)}`}
      </text>
    </svg>
  );
}

const TRICK = { width: 340, height: 204, left: 20, right: 320, place: 40, force: 128, high: 40 };

/**
 * Why pushing in and pulling out do not cancel, over two flips: above, the ion's shiver about its
 * place (its first approximation, `1 + (q/2)·cos`), below, the field's push at that place; the
 * push inwards falls where the ion is farther out and is the larger.
 */
export function TrickView({ trap }: { trap: Trap }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.iontrap.trick.${key}`, o);
  const half = qOf(trap) / 2;
  const steps = Array.from({ length: 161 }, (_, i) => i / 80);
  const x = (flips: number) => TRICK.left + (flips / 2) * (TRICK.right - TRICK.left);
  const out = (flips: number) => 1 + half * Math.cos(2 * Math.PI * flips);
  /** Up in the drawing is outwards, for the place and for the push. */
  const push = (flips: number) => -Math.cos(2 * Math.PI * flips) * out(flips);
  const area = (inward: boolean) =>
    line([
      [x(0), TRICK.force],
      ...steps.map((f) => {
        const v = inward ? Math.min(0, push(f)) : Math.max(0, push(f));
        return [x(f), TRICK.force - TRICK.high * v] as [number, number];
      }),
      [x(2), TRICK.force],
    ]);
  const times = (v: number) => ({ times: formatNumber(v, 2, locale) });
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.iontrap.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={TRICK.left}
        y1={TRICK.place}
        x2={TRICK.right}
        y2={TRICK.place}
        stroke="currentColor"
        strokeOpacity={0.35}
      />
      <polyline
        points={line(steps.map((f) => [x(f), TRICK.place - 45 * (out(f) - 1)]))}
        fill="none"
        stroke={hue(ION_HUE)}
        strokeWidth={2}
      />
      <polygon points={area(true)} fill={hue(PLUS_HUE)} fillOpacity={0.45} stroke={hue(PLUS_HUE)} />
      <polygon points={area(false)} fill={hue(MINUS_HUE)} fillOpacity={0.45} stroke={hue(MINUS_HUE)} />
      <line x1={TRICK.left} y1={TRICK.force} x2={TRICK.right} y2={TRICK.force} stroke="currentColor" />
      <text x={x(1)} y={18} fontSize={10} textAnchor="middle" className="fill-current">
        {s("farther")}
      </text>
      <text x={x(0.5)} y={TRICK.place + 26} fontSize={10} textAnchor="middle" className="fill-current">
        {s("nearer")}
      </text>
      <text x={x(1)} y={TRICK.height - 6} fontSize={10} textAnchor="middle" className="fill-current">
        {s("inwards", times(1 + half))}
      </text>
      <text
        x={x(0.5)}
        y={TRICK.force - TRICK.high * (1 - half) - 6}
        fontSize={10}
        textAnchor="middle"
        className="fill-current"
      >
        {s("outwards", times(1 - half))}
      </text>
    </svg>
  );
}
