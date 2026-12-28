/**
 * The drawings of the page on the hair-raising ball: `MachineView`, `ClimbChart`, `InsideView`. `hairraiser-page.tsx` holds the state and the
 * play, `hairraiser-sections.tsx` the text. Every number drawn is the port's (`simulate/hairraiser.ts`); the shape a hair takes between
 * lying and standing is this drawing's own, from the pull over the weight.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { advance, timeToS, type Machine, type MachineFigures } from "./simulate/hairraiser";
import { STAGE, VIEW_FRAME } from "./stage";

const CHARGE_HUE = 2;
const LEAK_HUE = 1;
const SPARK_HUE = 4;

/** The machine in its own units: the ball's middle, how far ball and hair reach at most, the lower roller, the belt's half width. */
const SCENE = { width: 360, height: 350, x: 180, y: 165, reach: 130, foot: 316, belt: 9 } as const;
/** The hairs' roots, degrees from the crown: sixteen, none exactly on it. */
const ROOTS = Array.from({ length: 16 }, (_, k) => 12 * k - 90);
const HAIR_STEPS = 16;
/** The charges on the belt: their distance at 20 µC/m². */
const GAP = 22;
/** As many charges on the ball's edge when the air is about to give way. */
const EDGE = 24;

/**
 * One hair from its root, `lift` the pull over its weight: every piece goes where the pull outwards and the weight together point, along
 * the ball where that would lead into it.
 */
function hairPath(rootDeg: number, radius: number, length: number, lift: number): string {
  const root = (rootDeg * Math.PI) / 180;
  let [x, y] = [radius * Math.sin(root), -radius * Math.cos(root)];
  const points = [[x, y]];
  const step = length / HAIR_STEPS;
  for (let k = 0; k < HAIR_STEPS; k += 1) {
    const away = Math.hypot(x, y);
    const [ux, uy] = [x / away, y / away];
    let [dx, dy] = [lift * ux, lift * uy + 1];
    const out = dx * ux + dy * uy;
    if (away <= radius + 0.5 && out < 0) [dx, dy] = [dx - out * ux, dy - out * uy];
    const size = Math.hypot(dx, dy) || 1;
    [x, y] = [x + (step * dx) / size, y + (step * dy) / size];
    const now = Math.hypot(x, y);
    if (now < radius) [x, y] = [(x * radius) / now, (y * radius) / now];
    points.push([x, y]);
  }
  return points.map(([px, py]) => `${(SCENE.x + px).toFixed(1)},${(SCENE.y + py).toFixed(1)}`).join(" ");
}

/** The motor's foot, the two rollers and the belt with the charges it carries up on its right side. */
function Belt({ machine, way }: { machine: Machine; way: number }) {
  const hue = useChartHue();
  const { x, y, foot, belt } = SCENE;
  const gap = (GAP * 20) / machine.charge_uc;
  const count = Math.ceil((foot - y) / gap);
  return (
    <g>
      <rect x={x - 34} y={foot + 12} width={68} height={14} rx={3} className="fill-current" fillOpacity={0.5} />
      <line x1={x - belt} y1={y} x2={x - belt} y2={foot} stroke="currentColor" strokeWidth={2} />
      <line x1={x + belt} y1={y} x2={x + belt} y2={foot} stroke="currentColor" strokeWidth={2} />
      {[y, foot].map((cy) => (
        <circle key={cy} cx={x} cy={cy} r={belt} fill="none" stroke="currentColor" strokeWidth={2} />
      ))}
      {Array.from({ length: count + 1 }, (_, k) => foot - k * gap - (way % gap))
        .filter((cy) => cy > y)
        .map((cy, k) => (
          <circle key={k} cx={x + belt} cy={cy} r={3.2} fill={hue(CHARGE_HUE)} />
        ))}
    </g>
  );
}

/** The spark from the ball to an earthed one beside it. */
function Spark({ radius, on }: { radius: number; on: boolean }) {
  const hue = useChartHue();
  const [x1, y1] = [SCENE.x + 0.72 * radius, SCENE.y + 0.72 * radius];
  const [x2, y2] = [326, 288];
  const jags = [0, 6, -5, 7, -6, 4, 0].map((off, k, all) => {
    const share = k / (all.length - 1);
    return `${(x1 + (x2 - x1) * share + off).toFixed(1)},${(y1 + (y2 - y1) * share - off).toFixed(1)}`;
  });
  return (
    <g>
      <line x1={x2} y1={y2} x2={x2} y2={342} stroke="currentColor" strokeWidth={2} />
      <line x1={x2 - 12} y1={342} x2={x2 + 12} y2={342} stroke="currentColor" strokeWidth={2} />
      <circle cx={x2} cy={y2} r={7} className="fill-current" />
      {on && <polyline points={jags.join(" ")} fill="none" stroke={hue(SPARK_HUE)} strokeWidth={2.5} />}
    </g>
  );
}

/**
 * The machine: the belt from the motor's roller to the one inside the ball, the charges it carries, the ball with its charge and its hair,
 * the leak down the column (as wide as its share of what the belt brings), the earthed ball beside it, the voltage and a scale.
 */
export function MachineView({
  machine,
  shown,
  kv,
  way,
  spark,
}: {
  machine: Machine;
  shown: MachineFigures;
  kv: number;
  /** How far the belt has gone, in the drawing's units. */
  way: number;
  /** Whether a spark has just fallen. */
  spark: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.hairraiser.scene.${key}`);
  const perCm = SCENE.reach / (machine.radius_cm + machine.hair_cm);
  const radius = machine.radius_cm * perCm;
  const charges = kv > 0 ? Math.max(1, Math.round(EDGE * Math.min(1, kv / shown.spark_kv))) : 0;
  const leak = Math.min(1.5, kv / shown.leak_kv);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.hairraiser.view_machine")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Belt machine={machine} way={way} />
      <circle
        cx={SCENE.x}
        cy={SCENE.y}
        r={radius}
        className="fill-current"
        fillOpacity={0.12}
        stroke="currentColor"
        strokeWidth={2.5}
      />
      {/* The comb that takes the charge off the belt, joined to the ball's inside. */}
      <line
        x1={SCENE.x + SCENE.belt + 3}
        y1={SCENE.y}
        x2={SCENE.x + radius}
        y2={SCENE.y}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="3 2"
      />
      {ROOTS.map((deg) => (
        <polyline
          key={deg}
          points={hairPath(deg, radius, machine.hair_cm * perCm, shown.lift)}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.3}
        />
      ))}
      {Array.from({ length: charges }, (_, k) => (2 * Math.PI * (k + 0.5)) / charges).map((a, k) => (
        <circle
          key={k}
          cx={SCENE.x + radius * Math.sin(a)}
          cy={SCENE.y - radius * Math.cos(a)}
          r={3.2}
          fill={hue(CHARGE_HUE)}
        />
      ))}
      {leak > 0.01 && (
        <line
          x1={SCENE.x - 22}
          y1={SCENE.y + radius + 6}
          x2={SCENE.x - 22}
          y2={SCENE.foot + 10}
          stroke={hue(LEAK_HUE)}
          strokeWidth={0.6 + 2.4 * leak}
          strokeDasharray="2 5"
        />
      )}
      <Spark radius={radius} on={spark} />
      <text x={12} y={26} fontSize={18} fontWeight={700} className="fill-current">
        {`${formatNumber(kv, 0, locale)}\u00a0kV`}
      </text>
      <text x={SCENE.x - 32} y={310} fontSize={12} textAnchor="end" fill={hue(LEAK_HUE)}>
        {s("leak")}
      </text>
      <text x={SCENE.x + 18} y={310} fontSize={12} className="fill-current">
        {s("belt")}
      </text>
      <text x={12} y={326} fontSize={12} className="fill-current">
        {`10\u00a0cm`}
      </text>
      <line x1={12} y1={333} x2={12 + 10 * perCm} y2={333} stroke="currentColor" strokeWidth={3} />
    </svg>
  );
}

const CHART = { width: 360, height: 210, left: 24, right: 348, top: 42, base: 178 } as const;
const CHART_STEPS = 80;

/** A limit's line and its name; beyond the chart's top the name alone, with an arrow. */
function Limit({
  kv,
  top,
  label,
  right,
  hue,
}: {
  kv: number;
  top: number;
  label: string;
  right: boolean;
  hue: string;
}) {
  const inside = kv <= top;
  const y = CHART.base - (Math.min(kv, top) / top) * (CHART.base - CHART.top);
  return (
    <g>
      {inside && (
        <line x1={CHART.left} y1={y} x2={CHART.right} y2={y} stroke={hue} strokeWidth={1.5} strokeDasharray="5 3" />
      )}
      <text
        x={right ? CHART.right : CHART.left + 6}
        y={inside ? y - 6 : 32}
        fontSize={11}
        textAnchor={right ? "end" : "start"}
        className="fill-current"
      >
        {inside ? label : `↑ ${label}`}
      </text>
    </g>
  );
}

/**
 * The climb from the empty ball: up to the leak's limit, or to the air's, where the spark empties it. The dot is the ball now; above what
 * this climb reaches (after a slider was moved) it stands at the right edge.
 */
export function ClimbChart({ machine, shown, kv }: { machine: Machine; shown: MachineFigures; kv: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.hairraiser.chart.${key}`, values);
  const n = (v: number) => formatNumber(v, 0, locale);
  const span = shown.spark_s === null ? 5 * shown.tau_s : 1.1 * shown.spark_s;
  const top = 1.25 * shown.full_kv;
  const x = (s: number) => CHART.left + (Math.min(s, span) / span) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (Math.min(v, top) / top) * (CHART.base - CHART.top);
  const end = shown.spark_s ?? span;
  const points = Array.from({ length: CHART_STEPS }, (_, k) => {
    const s = (k / CHART_STEPS) * end;
    return `${x(s).toFixed(1)},${y(advance(machine, 0, s)[0]).toFixed(1)}`;
  });
  points.push(
    `${x(end).toFixed(1)},${y(shown.spark_s === null ? advance(machine, 0, end)[0] : shown.spark_kv).toFixed(1)}`,
  );
  if (shown.spark_s !== null) points.push(`${x(end).toFixed(1)},${CHART.base}`);
  const now = timeToS(machine, kv);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hairraiser.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={15} fontSize={11} className="fill-current">
        {c("voltage")}
      </text>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <Limit
        kv={shown.leak_kv}
        top={top}
        label={c("leak", { kv: n(shown.leak_kv) })}
        right={false}
        hue={hue(LEAK_HUE)}
      />
      <Limit kv={shown.spark_kv} top={top} label={c("spark", { kv: n(shown.spark_kv) })} right hue={hue(SPARK_HUE)} />
      <polyline points={points.join(" ")} fill="none" stroke={hue(CHARGE_HUE)} strokeWidth={2.2} />
      <circle cx={now === null ? CHART.right : x(now)} cy={y(kv)} r={5} fill={hue(CHARGE_HUE)} />
      <text x={CHART.left} y={196} fontSize={11} textAnchor="middle" className="fill-current">
        0
      </text>
      <text x={(CHART.left + CHART.right) / 2} y={196} fontSize={11} textAnchor="middle" className="fill-current">
        {c("time")}
      </text>
      <text x={CHART.right} y={196} fontSize={11} textAnchor="end" className="fill-current">
        {`${formatNumber(span, 1, locale)}\u00a0s`}
      </text>
    </svg>
  );
}

const INSIDE = { width: 360, height: 200, y: 82, r: 44, left: 100, right: 270 } as const;

/** Lines of the field round a ball: away from it on every side but where `skip` says. */
function Field({ x, skip }: { x: number; skip: number }) {
  return (
    <>
      {[0, 45, 90, 135, 180, 225, 270, 315]
        .filter((deg) => deg !== skip)
        .map((deg) => {
          const [cos, sin] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
          return (
            <line
              key={deg}
              x1={x + (INSIDE.r + 5) * cos}
              y1={INSIDE.y - (INSIDE.r + 5) * sin}
              x2={x + (INSIDE.r + 25) * cos}
              y2={INSIDE.y - (INSIDE.r + 25) * sin}
              stroke="currentColor"
              strokeWidth={1.6}
              markerEnd="url(#hairraiser-field)"
            />
          );
        })}
    </>
  );
}

/** The trick: a charge brought to the charged ball from outside is pushed back; inside the hollow ball nothing pushes it, and it goes to
 *  the wall. */
export function InsideView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.hairraiser.scene.${key}`);
  const { y, r, left, right } = INSIDE;
  const charge = hue(CHARGE_HUE);
  return (
    <svg
      viewBox={`0 0 ${INSIDE.width} ${INSIDE.height}`}
      role="img"
      aria-label={t("experiments.hairraiser.view_inside")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker
          id="hairraiser-field"
          viewBox="0 0 8 8"
          refX={7}
          refY={4}
          markerWidth={5}
          markerHeight={5}
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
        <marker id="hairraiser-push" viewBox="0 0 8 8" refX={7} refY={4} markerWidth={5} markerHeight={5} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={charge} />
        </marker>
      </defs>
      {[left, right].map((x) => (
        <circle key={x} cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeWidth={4} />
      ))}
      <Field x={left} skip={180} />
      <Field x={right} skip={270} />
      <circle cx={left - r - 14} cy={y} r={6} fill={charge} />
      <line
        x1={left - r - 22}
        y1={y}
        x2={8}
        y2={y}
        stroke={charge}
        strokeWidth={2.4}
        markerEnd="url(#hairraiser-push)"
      />
      <circle cx={right} cy={y} r={6} fill={charge} />
      <line
        x1={right + 9}
        y1={y}
        x2={right + r - 5}
        y2={y}
        stroke={charge}
        strokeWidth={2.4}
        markerEnd="url(#hairraiser-push)"
      />
      <text x={left - 8} y={174} fontSize={12} textAnchor="middle" className="fill-current">
        {s("outside")}
      </text>
      <text x={left - 8} y={190} fontSize={12} textAnchor="middle" className="fill-current">
        {s("outside_then")}
      </text>
      <text x={right} y={174} fontSize={12} textAnchor="middle" className="fill-current">
        {s("inside")}
      </text>
      <text x={right} y={190} fontSize={12} textAnchor="middle" className="fill-current">
        {s("inside_then")}
      </text>
    </svg>
  );
}
