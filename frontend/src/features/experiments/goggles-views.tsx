/**
 * The drawings of the prism goggles' page: `SceneView`, `MissChart`, `TrickChart`.
 *
 * Apart from `goggles-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `goggles-sections.tsx`
 * the text below it, and this file the drawings. Each view's own comment says
 * what it shows. Every number drawn is the port's (`simulate/goggles.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { asideM, RING_M, type GogglesFigures, type Run, type Throw } from "./simulate/goggles";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the wall's line, the thrower's eyes, the room either side. */
const SCENE = { width: 560, height: 260, wall: 44, eye: 210, cx: 280, half: 250 };
/** The marks drawn: the last ones, older ones fainter. */
const MARKS = 24;
const WORN_HUE = 0;
const BARE_HUE = 3;
const SEEN_HUE = 1;
const LEARN_HUE = 4;

/** A throw on its way: its share of the flight done, 0 to 1; null when it has landed. */
export type Flight = number | null;

/** The thrower from above: shoulders, head and, when worn, the goggles in front. */
function Thrower({ x, y, worn, color }: { x: number; y: number; worn: boolean; color: string }) {
  return (
    <g aria-hidden>
      <ellipse cx={x} cy={y + 12} rx={26} ry={10} className="fill-current" fillOpacity={0.35} />
      <circle cx={x} cy={y + 6} r={11} className="fill-current" fillOpacity={0.7} />
      {worn && <rect x={x - 12} y={y - 9} width={24} height={6} rx={2} fill={color} />}
    </g>
  );
}

/** The ring seen from above: a short bar on the wall, 40 cm across, dashed where it is only seen. */
function RingBar({ x, width, dashed, color }: { x: number; width: number; dashed?: boolean; color?: string }) {
  return (
    <line
      x1={x - width / 2}
      y1={SCENE.wall}
      x2={x + width / 2}
      y2={SCENE.wall}
      stroke={color ?? "currentColor"}
      strokeWidth={dashed ? 3 : 5}
      strokeDasharray={dashed ? "5 3" : undefined}
      strokeLinecap="round"
    />
  );
}

/** How many metres either side of the ring the scene shows: room for the shift, the marks and the ring. */
function halfWidthM(shown: GogglesFigures, marks: Throw[]): number {
  const far = marks.reduce((most, t) => Math.max(most, Math.abs(t.aside_m)), 0);
  return 1.15 * Math.max(0.3, shown.shift_m, far, RING_M);
}

/**
 * The exhibit from above: the thrower at the foot, the wall at the top with the
 * ring where it hangs and, dashed, where the goggles show it; the light from
 * the ring to the eye and the line along which the eye takes it to come; the
 * last throws' marks on the wall (with the goggles filled, without them hollow,
 * older ones fainter), the last one's flight, and where the hand aims next.
 * Stretched sideways: to scale, the goggles' 17° left the ring, its double and
 * the marks a few pixels apart on a phone, so the width has a scale of its own.
 */
export function SceneView({
  shown,
  run,
  worn,
  distance,
  flight,
}: {
  shown: GogglesFigures;
  run: Run;
  worn: boolean;
  distance: number;
  flight: Flight;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const p = (key: string) => t(`experiments.goggles.play.${key}`);
  const marks = run.throws.slice(-MARKS);
  const scale = SCENE.half / halfWidthM(shown, marks);
  const x = (m: number) => SCENE.cx + m * scale;
  const seen = worn ? shown.shift_m : 0;
  const aim = asideM((worn ? shown.deviation_deg : 0) - run.correction_deg, distance);
  const last = run.throws.at(-1);
  // The aim's words halfway down its line, on the side away from the ring.
  const aimLabel = { x: SCENE.cx + 0.45 * (x(aim) - SCENE.cx), y: SCENE.wall + 0.55 * (SCENE.eye - SCENE.wall) };
  const flying = flight !== null && last !== undefined;
  const landed = flying ? marks.slice(0, -1) : marks;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.goggles.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={SCENE.wall} x2={SCENE.width} y2={SCENE.wall} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={SCENE.cx} y1={SCENE.eye} x2={x(0)} y2={SCENE.wall} stroke={hue(SEEN_HUE)} strokeWidth={1.5} />
      {seen > 0 && (
        <>
          <line
            x1={SCENE.cx}
            y1={SCENE.eye}
            x2={x(seen)}
            y2={SCENE.wall}
            stroke={hue(SEEN_HUE)}
            strokeDasharray="5 4"
            strokeWidth={1.5}
          />
          <RingBar x={x(seen)} width={RING_M * scale} dashed color={hue(SEEN_HUE)} />
          <text x={x(seen)} y={SCENE.wall - 12} fontSize={15} textAnchor="middle" fill={hue(SEEN_HUE)}>
            {p("seen")}
          </text>
        </>
      )}
      <RingBar x={x(0)} width={RING_M * scale} />
      <text x={x(0)} y={SCENE.wall - 12} fontSize={15} textAnchor="middle" className="fill-current">
        {p("ring")}
      </text>
      <line
        x1={SCENE.cx}
        y1={SCENE.eye}
        x2={x(aim)}
        y2={SCENE.wall}
        stroke={hue(LEARN_HUE)}
        strokeOpacity={0.7}
        strokeDasharray="2 4"
        strokeWidth={2}
      />
      <text x={aimLabel.x + 6} y={aimLabel.y} fontSize={14} fill={hue(LEARN_HUE)}>
        {p("aim")}
      </text>
      {landed.map((mark, k) => (
        <circle
          key={run.throws.length - landed.length + k}
          cx={x(mark.aside_m)}
          cy={SCENE.wall + 8}
          r={k === landed.length - 1 && !flying ? 6 : 4}
          fill={mark.worn ? hue(WORN_HUE) : "none"}
          stroke={hue(mark.worn ? WORN_HUE : BARE_HUE)}
          strokeWidth={2}
          opacity={0.35 + (0.65 * (k + 1)) / landed.length}
        />
      ))}
      {flying && (
        <circle
          cx={SCENE.cx + (x(last.aside_m) - SCENE.cx) * flight}
          cy={SCENE.eye + (SCENE.wall + 8 - SCENE.eye) * flight}
          r={7 - 2 * flight}
          fill={hue(last.worn ? WORN_HUE : BARE_HUE)}
        />
      )}
      <Thrower x={SCENE.cx} y={SCENE.eye} worn={worn} color={hue(SEEN_HUE)} />
      <text x={SCENE.cx + 34} y={SCENE.eye + 22} fontSize={15} className="fill-current">
        {p("you")}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 190, left: 38, right: 310, top: 16, base: 166 };

/**
 * Every throw's miss at the wall, in cm, over its number: dots (with the
 * goggles filled, without them hollow), the run without the scatter as a line,
 * the band within which the ball goes through the ring, and the stretches
 * thrown with the goggles shaded.
 */
export function MissChart({ run, expected, clear }: { run: Run; expected: Run; clear: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.goggles.chart.${key}`);
  const n = run.throws.length;
  const span = Math.max(30, n);
  const most = Math.max(
    1.2 * clear,
    ...run.throws.map((k) => Math.abs(k.aside_m)),
    ...expected.throws.map((k) => Math.abs(k.aside_m)),
  );
  const mid = (CHART.top + CHART.base) / 2;
  const x = (k: number) => CHART.left + ((k + 0.5) / span) * (CHART.right - CHART.left);
  const y = (m: number) => mid - (m / most) * (mid - CHART.top);
  const step = (CHART.right - CHART.left) / span;
  const line = expected.throws.map((k, i) => `${x(i).toFixed(1)},${y(k.aside_m).toFixed(1)}`).join(" ");
  const cm = (m: number) => formatNumber(100 * m, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.goggles.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {run.throws.map((k, i) =>
        k.worn ? (
          <rect
            key={`w${i}`}
            x={x(i) - step / 2}
            y={CHART.top}
            width={step + 0.2}
            height={CHART.base - CHART.top}
            fill={hue(WORN_HUE)}
            fillOpacity={0.07}
          />
        ) : null,
      )}
      <rect
        x={CHART.left}
        y={y(clear)}
        width={CHART.right - CHART.left}
        height={y(-clear) - y(clear)}
        className="fill-current"
        fillOpacity={0.12}
      />
      <line x1={CHART.left} y1={mid} x2={CHART.right} y2={mid} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <polyline points={line} fill="none" stroke={hue(LEARN_HUE)} strokeWidth={1.5} />
      {run.throws.map((k, i) => (
        <circle
          key={i}
          cx={x(i)}
          cy={y(k.aside_m)}
          r={n > 120 ? 1.5 : 2.6}
          fill={k.worn ? hue(WORN_HUE) : "none"}
          stroke={hue(k.worn ? WORN_HUE : BARE_HUE)}
          strokeWidth={1.2}
        />
      ))}
      <text x={CHART.right - 2} y={y(clear) + 10} fontSize={9} textAnchor="end" className="fill-current">
        {c("ring")}
      </text>
      <text x={CHART.left - 4} y={CHART.top + 6} fontSize={9} textAnchor="end" className="fill-current">
        {cm(most)}
      </text>
      <text x={CHART.left - 4} y={mid + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.left - 4} y={CHART.base} fontSize={9} textAnchor="end" className="fill-current">
        {`−${cm(most)}`}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {`${c("axis_throw")} ${formatNumber(span, 0, locale)}`}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {c("axis_miss")}
      </text>
    </svg>
  );
}

/** The trick's chart, in its own units, and its throws: thirty with the goggles, thirty without. */
const TRICK = { width: 320, height: 180, left: 30, right: 310, top: 22, base: 160, on: 30, off: 30 };

/**
 * The miss without the scatter, thirty throws with the goggles and thirty
 * without, in degrees (a solid line), and the correction the hand has learned
 * (dashed): through the goggles the two add up to the shift; once they are off
 * the correction alone is the miss, to the other side.
 */
export function TrickChart({ run, shift }: { run: Run; shift: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.goggles.trick.${key}`);
  const span = TRICK.on + TRICK.off;
  const most = 1.1 * Math.max(shift, 1);
  const mid = (TRICK.top + TRICK.base) / 2;
  const x = (i: number) => TRICK.left + (i / (span - 1)) * (TRICK.right - TRICK.left);
  const y = (deg: number) => mid - (deg / most) * (mid - TRICK.top);
  const path = (of: (one: Throw) => number) =>
    run.throws.map((one, i) => `${x(i).toFixed(1)},${y(of(one)).toFixed(1)}`).join(" ");
  const off = (x(TRICK.on - 1) + x(TRICK.on)) / 2;
  const deg = (v: number) => `${formatNumber(v, 0, locale)}°`;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.goggles.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={mid} x2={TRICK.right} y2={mid} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={off} y1={TRICK.top - 8} x2={off} y2={TRICK.base} stroke="currentColor" strokeDasharray="3 3" />
      <polyline points={path((one) => one.miss_deg)} fill="none" stroke={hue(WORN_HUE)} strokeWidth={2} />
      <polyline
        points={path((one) => one.correction_deg)}
        fill="none"
        stroke={hue(LEARN_HUE)}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      <text x={off - 4} y={TRICK.top - 10} fontSize={10} textAnchor="end" className="fill-current">
        {w("on")}
      </text>
      <text x={off + 4} y={TRICK.top - 10} fontSize={10} className="fill-current">
        {w("off")}
      </text>
      <text x={x(3)} y={y(shift) - 4} fontSize={10} fill={hue(WORN_HUE)}>
        {w("miss")}
      </text>
      <text x={x(TRICK.on - 2)} y={y(shift * 0.55)} fontSize={10} textAnchor="end" fill={hue(LEARN_HUE)}>
        {w("learned")}
      </text>
      <text x={TRICK.left - 4} y={y(shift) + 3} fontSize={9} textAnchor="end" className="fill-current">
        {deg(shift)}
      </text>
      <text x={TRICK.left - 4} y={mid + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={TRICK.left - 4} y={y(-shift) + 3} fontSize={9} textAnchor="end" className="fill-current">
        {`−${deg(shift)}`}
      </text>
    </svg>
  );
}

/** The trick's throws: thirty with the goggles, then thirty without. */
export const TRICK_THROWS: readonly boolean[] = [
  ...Array.from({ length: TRICK.on }, () => true),
  ...Array.from({ length: TRICK.off }, () => false),
];
