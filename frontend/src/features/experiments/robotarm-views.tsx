/**
 * The drawings of the page on the arm that reckons backwards: `TableView` (the table from above with the arm, the ring it reaches and the
 * cup, which can be dragged) and `TrickView` (the elbow's angle over the cup's distance). Every number drawn is the port's
 * (`simulate/robotarm.ts`). The page (`robotarm-page.tsx`) holds the state and the play, `robotarm-sections.tsx` the text below it.
 */

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, places, type ArmFigures, type Pose, type Setup } from "./simulate/robotarm";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues of the arm, of its other answer and of the cup. */
const HUES = { arm: 0, other: 1, cup: 2 } as const;

/** The table in its own units: the shoulder's place, units a cm, and the strip above it for the two angles. */
const TABLE = { width: 360, height: 388, strip: 28, x: 180, y: 208, cm: 1.89 } as const;
/** The cup's size and the fork's round it, units. */
const CUP = { radius: 9, fork: 14, grab: 24 } as const;

const onTable = (x_cm: number, y_cm: number): [number, number] => [
  TABLE.x + x_cm * TABLE.cm,
  TABLE.y - y_cm * TABLE.cm,
];

/** A circle about the shoulder, as a path. */
function circle(radius_cm: number): string {
  const r = radius_cm * TABLE.cm;
  return `M${TABLE.x - r},${TABLE.y} a${r},${r} 0 1 0 ${2 * r},0 a${r},${r} 0 1 0 ${-2 * r},0 Z`;
}

/** All the hand can reach: a ring, or a whole disc where the links are of one length. */
function Ring({ inner_cm, outer_cm }: { inner_cm: number; outer_cm: number }) {
  const way = inner_cm > 0 ? `${circle(outer_cm)} ${circle(inner_cm)}` : circle(outer_cm);
  return (
    <path
      d={way}
      fillRule="evenodd"
      fill="currentColor"
      fillOpacity={0.12}
      stroke="currentColor"
      strokeOpacity={0.6}
      strokeDasharray="3 4"
    />
  );
}

/** The two links and the fork at their end. */
function Arm({ setup, pose, colour, faint = false }: { setup: Setup; pose: Pose; colour: string; faint?: boolean }) {
  const [elbowX, elbowY, handX, handY] = places(setup, pose);
  const elbow = onTable(elbowX, elbowY);
  const hand = onTable(handX, handY);
  const along = [(hand[0] - elbow[0]) / setup.fore_cm / TABLE.cm, (hand[1] - elbow[1]) / setup.fore_cm / TABLE.cm];
  const palm = [hand[0] - CUP.fork * along[0], hand[1] - CUP.fork * along[1]];
  // The fork's two tips, a quarter turn to either side of the palm.
  const tips = [1, -1].map((s) => [hand[0] - s * CUP.fork * along[1], hand[1] + s * CUP.fork * along[0]]);
  const at = ([x, y]: number[]) => `${x.toFixed(2)},${y.toFixed(2)}`;
  return (
    <g
      fill="none"
      stroke={colour}
      strokeWidth={faint ? 3 : 8}
      strokeDasharray={faint ? "7 5" : undefined}
      strokeLinecap={faint ? "butt" : "round"}
    >
      <path d={`M${TABLE.x},${TABLE.y} L${at(elbow)}`} />
      <path d={`M${at(elbow)} L${at(palm)}`} strokeWidth={faint ? 3 : 6} />
      <path d={`M${at(tips[0])} A${CUP.fork},${CUP.fork} 0 0 1 ${at(tips[1])}`} strokeWidth={faint ? 2 : 4} />
      <circle cx={elbow[0]} cy={elbow[1]} r={5} fill="var(--bg-surface)" strokeWidth={2} strokeDasharray="none" />
    </g>
  );
}

/** The cup from above, its handle to the right. */
function Cup({ x, y, colour }: { x: number; y: number; colour: string }) {
  return (
    <g stroke={colour} strokeWidth={2.5}>
      <circle cx={x + CUP.radius + 2} cy={y} r={3} fill="none" />
      <circle cx={x} cy={y} r={CUP.radius} fill="var(--bg-surface)" />
      <circle cx={x} cy={y} r={CUP.radius - 4} fill={colour} stroke="none" />
    </g>
  );
}

/** The table from above; `pose` is the arm's as drawn, which may still be on its way to the figures' own. */
export function TableView({
  setup,
  shown,
  pose,
  onCup,
}: {
  setup: Setup;
  shown: ArmFigures;
  pose: Pose;
  /** The place, cm, the cup is pulled to. */
  onCup?: (x_cm: number, y_cm: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [holding, setHolding] = useState(false);
  const grab = useRef(false);
  const [cupX, cupY] = onTable(setup.x_cm, setup.y_cm);
  const reckons = setup.who === "arm";
  // Plus naught: a hair below it reads 0, not −0.
  const degrees = (deg: number) => `${formatNumber(Math.round(10 * deg) / 10 + 0, 1, locale)}°`;
  const release = () => {
    grab.current = false;
    setHolding(false);
  };
  return (
    <svg
      viewBox={`0 0 ${TABLE.width} ${TABLE.height}`}
      role="img"
      aria-label={t("experiments.robotarm.view_table")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onCup ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (!grab.current || !onCup) return;
        const to = svgPoint(e.currentTarget, e.clientX, e.clientY);
        if (to) onCup((to[0] - TABLE.x) / TABLE.cm, (TABLE.y - to[1]) / TABLE.cm);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <line
        x1={-TABLE.width}
        x2={2 * TABLE.width}
        y1={TABLE.strip}
        y2={TABLE.strip}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <Ring inner_cm={shown.inner_cm} outer_cm={shown.outer_cm} />
      {reckons && (
        <line
          x1={TABLE.x}
          y1={TABLE.y}
          x2={cupX}
          y2={cupY}
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="2 4"
        />
      )}
      <Cup x={cupX} y={cupY} colour={hue(HUES.cup)} />
      {reckons && shown.place === "inside" && (
        <Arm setup={setup} pose={setup.side === "left" ? shown.right : shown.left} colour={hue(HUES.other)} faint />
      )}
      <Arm setup={setup} pose={pose} colour={hue(HUES.arm)} />
      <circle cx={TABLE.x} cy={TABLE.y} r={9} fill="var(--bg-surface)" stroke={hue(HUES.arm)} strokeWidth={4} />
      {onCup && (
        <circle
          ref={holdTouch}
          cx={cupX}
          cy={cupY}
          r={CUP.grab}
          fill="transparent"
          className={holding ? "cursor-grabbing" : "cursor-grab"}
          onPointerDown={(e: PointerEvent<SVGCircleElement>) => {
            e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
            grab.current = true;
            setHolding(true);
          }}
        />
      )}
      <g fontSize={15} className="fill-current">
        <text x={10} y={20}>
          {`${t("experiments.robotarm.play.shoulder")} ${degrees(pose.shoulder_deg)}`}
        </text>
        <text x={TABLE.width - 10} y={20} textAnchor="end">
          {`${t("experiments.robotarm.play.elbow")} ${degrees(pose.elbow_deg)}`}
        </text>
      </g>
    </svg>
  );
}

/** The trick's chart in its own units: the distance to 80 cm, the angle to half a turn either way. */
const TRICK = { width: 360, height: 268, left: 44, right: 348, top: 30, base: 224, most_cm: 80 } as const;
/** The arm the page starts with, which the texts beside the chart speak of, the cup straight ahead. */
const START: Setup = {
  upper_cm: 40,
  fore_cm: 30,
  x_cm: 0,
  y_cm: 50,
  who: "arm",
  side: "right",
  shoulder_deg: 0,
  elbow_deg: 0,
};
/** The two centimetres compared, from the first to the second of each, cm. */
const STEPS: readonly [number, number][] = [
  [50, 51],
  [69, 70],
];
const trickX = (cm: number) => TRICK.left + (cm / TRICK.most_cm) * (TRICK.right - TRICK.left);
const trickY = (deg: number) => (TRICK.top + TRICK.base) / 2 - (deg / 360) * (TRICK.base - TRICK.top);
const bendAt = (cm: number) => figures({ ...START, y_cm: cm }).right.elbow_deg;

/** Both branches from the inner rim to the outer, closer points where they are steep. */
function branches(): { left: string; right: string } {
  const { inner_cm, outer_cm } = figures(START);
  const spots = Array.from({ length: 121 }, (_, k) => {
    const cm = (inner_cm + outer_cm) / 2 - ((outer_cm - inner_cm) / 2) * Math.cos((k / 120) * Math.PI);
    return [cm, bendAt(cm)];
  });
  const line = (sign: number) =>
    spots.map(([cm, deg]) => `${trickX(cm).toFixed(2)},${trickY(sign * deg).toFixed(2)}`).join(" ");
  return { left: line(-1), right: line(1) };
}

/** The elbow's angle over the cup's distance: two answers that meet at the rims. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lines = useMemo(() => branches(), []);
  const name = (key: string) => t(`experiments.robotarm.chart.${key}`);
  const legend = [
    ["right", HUES.arm, 60],
    ["left", HUES.other, -60],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.robotarm.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${TRICK.left},${TRICK.top} V${TRICK.base} H${TRICK.right} M${TRICK.left},${trickY(0)} H${TRICK.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <polyline points={lines.right} fill="none" stroke={hue(HUES.arm)} strokeWidth={2.5} strokeLinejoin="round" />
      <polyline points={lines.left} fill="none" stroke={hue(HUES.other)} strokeWidth={2.5} strokeLinejoin="round" />
      {STEPS.map(([from, to]) => {
        const [high, low] = [bendAt(from), bendAt(to)];
        return (
          <g key={from}>
            <line
              x1={trickX(from)}
              y1={trickY(high)}
              x2={trickX(to)}
              y2={trickY(low)}
              stroke="currentColor"
              strokeWidth={7}
              strokeLinecap="round"
            />
            <text x={trickX(to) + 7} y={trickY(high)} fontSize={12} className="fill-current">
              {`${formatNumber(high - low, 1, locale)}°`}
            </text>
          </g>
        );
      })}
      <g fontSize={11.5} className="fill-current">
        <text x={8} y={18}>
          {name("angle")}
        </text>
        <text x={TRICK.right} y={TRICK.height - 8} textAnchor="end">
          {name("distance")}
        </text>
        {[-180, -90, 0, 90, 180].map((deg) => (
          <text key={deg} x={TRICK.left - 5} y={trickY(deg) + 4} textAnchor="end">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        ))}
        {[0, 10, 30, 50, 70].map((cm) => (
          <text key={cm} x={trickX(cm)} y={TRICK.base + 15} textAnchor="middle">
            {formatNumber(cm, 0, locale)}
          </text>
        ))}
        {legend.map(([key, colour, deg]) => (
          <g key={key}>
            <line
              x1={TRICK.left + 10}
              x2={TRICK.left + 28}
              y1={trickY(deg) - 4}
              y2={trickY(deg) - 4}
              stroke={hue(colour)}
              strokeWidth={3}
            />
            <text x={TRICK.left + 34} y={trickY(deg)}>
              {name(key)}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
