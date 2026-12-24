/**
 * The drawings of the forearm's page: `ArmView`, `TrickView`.
 *
 * Apart from `forearm-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `forearm-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/forearm.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ANCHOR_CM, ANGLES, ATTACHES_CM, FIBRE_CM, G0, figures, type ArmFigures, type Setup } from "./simulate/forearm";
import { STAGE, VIEW_FRAME } from "./stage";

const MUSCLE_HUE = 0;
const JOINT_HUE = 2;

/** The scene in its own units: the elbow, units a centimetre, the string under the forearm, the bars at the right. */
const SCENE = { width: 360, height: 280, x: 80, y: 100, cm: 2.5, string: 40, bars: 224, long: 124 } as const;
/** How far from the elbow the hand is drawn, cm: where OpenStax's book lies. */
const HAND_CM = 38;

/** A point of the forearm, `cm` from the elbow, at `angle` degrees to the upper arm. */
function along(cm: number, angle: number): { x: number; y: number } {
  const theta = (angle * Math.PI) / 180;
  return { x: SCENE.x + SCENE.cm * cm * Math.sin(theta), y: SCENE.y - SCENE.cm * cm * Math.cos(theta) };
}

/** Bones, muscle and what it holds; the muscle's lever arm from the joint to its line, the load's under everything. */
function Arm({ setup, shown }: { setup: Setup; shown: ArmFigures }) {
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y, cm } = SCENE;
  const anchor = { x, y: y - cm * ANCHOR_CM };
  const hand = along(HAND_CM, setup.angle_deg);
  const hook = along(setup.attach_cm, setup.angle_deg);
  const load = along(setup.reach_cm, setup.angle_deg);
  const [bent, straight] = ANGLES.map((angle) => along(setup.reach_cm, angle));
  // The foot of the perpendicular from the elbow on the muscle's line.
  const [dx, dy] = [anchor.x - hook.x, anchor.y - hook.y];
  const way = ((x - hook.x) * dx + (y - hook.y) * dy) / (dx * dx + dy * dy);
  const foot = { x: hook.x + way * dx, y: hook.y + way * dy };
  const bag = load.y + SCENE.string;
  return (
    <g strokeLinecap="round">
      <path
        d={`M${straight.x},${straight.y} A${cm * setup.reach_cm},${cm * setup.reach_cm} 0 0 0 ${bent.x},${bent.y}`}
        fill="none"
        stroke="currentColor"
        strokeDasharray="1 5"
        strokeWidth={1.5}
      />
      <line x1={anchor.x} y1={anchor.y - 6} x2={x} y2={y} stroke="currentColor" strokeOpacity={0.3} strokeWidth={13} />
      <line x1={x} y1={y} x2={hand.x} y2={hand.y} stroke="currentColor" strokeOpacity={0.3} strokeWidth={11} />
      <circle cx={hand.x} cy={hand.y} r={7} className="fill-current" fillOpacity={0.45} />
      <line
        x1={hook.x}
        y1={hook.y}
        x2={anchor.x}
        y2={anchor.y}
        stroke={hue(MUSCLE_HUE)}
        strokeWidth={5}
        data-testid="muscle"
      />
      <path
        d={`M${hook.x},${hook.y} L${foot.x},${foot.y} L${x},${y}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        data-testid="lever"
      />
      <circle cx={x} cy={y} r={6} fill={hue(JOINT_HUE)} />
      {setup.load_kg > 0 && (
        <g>
          <line x1={load.x} y1={load.y} x2={load.x} y2={bag} stroke="currentColor" strokeWidth={1.5} />
          <rect
            x={load.x - 25}
            y={bag}
            width={50}
            height={24}
            rx={4}
            fill="var(--bg-surface-2)"
            stroke="currentColor"
            strokeWidth={1.5}
          />
          <text x={load.x} y={bag + 16} fontSize={11.5} fontWeight={700} textAnchor="middle" className="fill-current">
            {`${formatNumber(setup.load_kg, 1, locale)} kg`}
          </text>
        </g>
      )}
      <text x={x - 14} y={y + 4} fontSize={12} textAnchor="end" className="fill-current">
        {`${formatNumber(setup.angle_deg, 0, locale)}°`}
      </text>
      <path
        d={`M${x},268 H${load.x} M${x},264 v8 M${load.x},264 v8`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={load.x + 7} y={272} fontSize={12} className="fill-current">
        {`${formatNumber(shown.load_lever_cm, 1, locale)} cm`}
      </text>
    </g>
  );
}

/** The arm with its load, and the three forces as bars, the greatest of them the longest. */
export function ArmView({ setup, shown }: { setup: Setup; shown: ArmFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const forces = [
    { key: "load", value: setup.load_kg * G0, fill: "currentColor" },
    { key: "muscle", value: shown.muscle_n, fill: hue(MUSCLE_HUE) },
    { key: "joint", value: shown.joint_n, fill: hue(JOINT_HUE) },
  ];
  const most = Math.max(1, ...forces.map(({ value }) => value));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.forearm.view_arm")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Arm setup={setup} shown={shown} />
      {forces.map(({ key, value, fill }, i) => (
        <g key={key} transform={`translate(${SCENE.bars},${36 + 58 * i})`}>
          <text fontSize={11.5} className="fill-current">
            {t(`experiments.forearm.scene.${key}`)}
          </text>
          <text y={17} fontSize={14} fontWeight={700} className="fill-current" data-testid={`force-${key}`}>
            {`${formatNumber(value, 0, locale)} N`}
          </text>
          <rect y={23} width={(SCENE.long * value) / most} height={8} rx={2} fill={fill} />
        </g>
      ))}
    </svg>
  );
}

/** The trick's two charts over one another: where they run, and the lower one's height, cm. */
const CHART = { width: 360, height: 300, from: 52, to: 340, pull: [32, 130], way: [178, 262], most: 34 } as const;
/** The places along the forearm the curves are drawn through, cm. */
const PLACES = Array.from({ length: 73 }, (_, i) => ATTACHES_CM[0] + i / 4);

/** A round step that fits once to twice and a half under `top`: 1, 2 or 5 and noughts. */
function roundStep(top: number): number {
  const tens = 10 ** Math.floor(Math.log10(top));
  const lead = top / tens;
  return lead >= 5 ? 2 * tens : lead >= 2 ? tens : tens / 2;
}

/** One chart of the two: its axis, its gridlines with their numbers, the curve, and the reader's setting on it. */
function Curve({
  box,
  top,
  ticks,
  value,
  at,
  colour,
}: {
  box: readonly [number, number];
  top: number;
  ticks: number[];
  value: (attachCm: number) => number;
  at: number;
  colour: string;
}) {
  const locale = useLocale();
  const { from, to } = CHART;
  const x = (cm: number) => from + ((to - from) * (cm - ATTACHES_CM[0])) / (ATTACHES_CM[1] - ATTACHES_CM[0]);
  const y = (v: number) => box[1] - ((box[1] - box[0]) * v) / top;
  return (
    <g>
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={from} y1={y(tick)} x2={to} y2={y(tick)} stroke="currentColor" strokeOpacity={tick ? 0.25 : 1} />
          <text x={from - 6} y={y(tick) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(tick, 0, locale)}
          </text>
        </g>
      ))}
      <polyline
        points={PLACES.map((cm) => `${x(cm).toFixed(1)},${y(value(cm)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={colour}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <circle cx={x(at)} cy={y(value(at))} r={5} fill={colour} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
      {[2, 5, 10, 15, 20].map((cm) => (
        <text key={cm} x={x(cm)} y={box[1] + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(cm, 0, locale)}
        </text>
      ))}
    </g>
  );
}

/** The bargain: over the place where the muscle is hooked on, its pull and how much shorter it must get. */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, value: string) => t(`experiments.forearm.trick.${key}`, { value });
  const at = (attachCm: number) => figures({ ...setup, attach_cm: attachCm });
  const shown = figures(setup);
  const most = Math.max(1, at(ATTACHES_CM[0]).muscle_n);
  const step = roundStep(most);
  const { from, to, way } = CHART;
  const fibre = way[1] - ((way[1] - way[0]) * FIBRE_CM) / CHART.most;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.forearm.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={18} fontSize={12} fontWeight={700} className="fill-current">
        {s("pull", formatNumber(shown.muscle_n, 0, locale))}
      </text>
      <Curve
        box={CHART.pull}
        top={most}
        ticks={[0, step, 2 * step].filter((tick) => tick <= most)}
        value={(cm) => at(cm).muscle_n}
        at={setup.attach_cm}
        colour={hue(MUSCLE_HUE)}
      />
      <text x={12} y={168} fontSize={12} fontWeight={700} className="fill-current">
        {s("way", formatNumber(shown.shorten_cm, 1, locale))}
      </text>
      <Curve
        box={way}
        top={CHART.most}
        ticks={[0, 20, 30]}
        value={(cm) => at(cm).shorten_cm}
        at={setup.attach_cm}
        colour={hue(JOINT_HUE)}
      />
      <line x1={from} y1={fibre} x2={to} y2={fibre} stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 4" />
      <text x={to - 2} y={fibre + 16} fontSize={11} textAnchor="end" className="fill-current">
        {s("fibre", formatNumber(FIBRE_CM, 1, locale))}
      </text>
      <text x={(from + to) / 2} y={294} fontSize={11.5} textAnchor="middle" className="fill-current">
        {t("experiments.forearm.trick.axis")}
      </text>
    </svg>
  );
}
