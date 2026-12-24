/**
 * The drawings of the linkages' page: `LinkageView`, `TrickView`.
 *
 * Apart from `linkage-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `linkage-sections.tsx` the text below it, and this file the drawings.
 * Every pin and way is the port's (`simulate/linkage.ts`). The rods are to scale; beside them the
 * same way of the pen stands with its sideways error enlarged.
 */

import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CRANK_CM, joints, lineCm, powerCm2, SLACK_MM, type Kind, type Point, type Setup } from "./simulate/linkage";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours of the long rods, the short ones, the crank and the pen's way. */
const LONG_HUE = 0;
const SHORT_HUE = 4;
const CRANK_HUE = 2;
const WAY_HUE = 1;

/** The rods, in units a cm: the middle's height, where Watt's middle and the cell's O stand. */
const SCENE = { width: 560, height: 310, y: 142, cm: 4.4, watt: 150, cell: 78, foot: 300 };
/** The error beside them: its middle, half its width, and how many mm that is. */
const GLASS = { x: 446, half: 88, mm: 5, top: 6, bottom: 278 };
const GLASS_MM = GLASS.half / GLASS.mm;
/** The places the ways are drawn from, degrees of the drive. */
const ROUND = Array.from({ length: 241 }, (_, i) => i * 1.5);

const upY = (cm: number) => SCENE.y - cm * SCENE.cm;

const middleOf = (setup: Setup) => (setup.linkage === "watt" ? SCENE.watt : SCENE.cell);

const wayOf = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** The rods as pairs of pins, with their colour, and which pins stand fixed. */
const RODS: Record<Kind, readonly (readonly [from: number, to: number, hue: number])[]> = {
  watt: [
    [0, 1, LONG_HUE],
    [3, 2, LONG_HUE],
    [1, 2, SHORT_HUE],
  ],
  peaucellier: [
    [0, 3, LONG_HUE],
    [0, 4, LONG_HUE],
    [2, 3, SHORT_HUE],
    [2, 4, SHORT_HUE],
    [3, 5, SHORT_HUE],
    [4, 5, SHORT_HUE],
    [1, 2, CRANK_HUE],
  ],
};
const FIXED: Record<Kind, readonly number[]> = { watt: [0, 3], peaucellier: [0, 1] };
const MOVING: Record<Kind, readonly number[]> = { watt: [1, 2], peaucellier: [2, 3, 4] };
/** The letters of the text, beside the cell's pins: which pin, and where the letter stands from it. */
const LETTERS = [
  ["O", 0, -16, 6],
  ["Q", 1, 0, 25],
  ["C", 2, -13, -11],
  ["P", 5, 16, 6],
] as const;

/** A pin that stands fixed: a stand with a hatched foot. */
function Stand({ x, y }: { x: number; y: number }) {
  return (
    <path
      d={`M${x},${y} l-7,11 h14 z M${x - 10},${y + 11} h20`}
      fill="var(--bg-surface)"
      stroke="currentColor"
      strokeWidth={1.75}
    />
  );
}

/** The pen's way with its error enlarged, the millimetre that counts as straight, and the pen. */
function Glass({ setup, ways, pen }: { setup: Setup; ways: readonly Point[]; pen: Point }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId().replace(/:/g, "");
  const line = lineCm(setup);
  const across = (x: number) => (x - line) * 10 * GLASS_MM;
  const off = across(pen[0]);
  const outside = Math.abs(off) > GLASS.half;
  const slack = SLACK_MM * GLASS_MM;
  const height = GLASS.bottom - GLASS.top;
  return (
    <>
      <clipPath id={clip}>
        <rect x={GLASS.x - GLASS.half} y={GLASS.top} width={2 * GLASS.half} height={height} />
      </clipPath>
      <rect
        x={GLASS.x - GLASS.half}
        y={GLASS.top}
        width={2 * GLASS.half}
        height={height}
        fill="var(--bg-surface)"
        stroke="currentColor"
      />
      <rect
        x={GLASS.x - slack}
        y={GLASS.top}
        width={2 * slack}
        height={height}
        fill="currentColor"
        fillOpacity={0.14}
      />
      <polyline
        points={wayOf(ways.map(([x, y]) => [GLASS.x + across(x), upY(y)]))}
        clipPath={`url(#${clip})`}
        fill="none"
        stroke={hue(WAY_HUE)}
        strokeWidth={3}
      />
      <circle
        cx={GLASS.x + Math.min(GLASS.half, Math.max(-GLASS.half, off))}
        cy={upY(pen[1])}
        r={6}
        fill={outside ? "var(--bg-surface)" : "currentColor"}
        stroke={outside ? "currentColor" : "var(--bg-surface)"}
        strokeWidth={2}
      />
      {[-GLASS.mm, 0, GLASS.mm].map((mm) => (
        <text
          key={mm}
          x={GLASS.x + mm * GLASS_MM}
          y={SCENE.foot}
          fontSize={16}
          textAnchor="middle"
          className="fill-current"
        >
          {mm === GLASS.mm ? `${formatNumber(mm, 0, locale)} mm` : formatNumber(mm, 0, locale)}
        </text>
      ))}
      <text x={SCENE.watt} y={SCENE.foot} fontSize={16} textAnchor="middle" className="fill-current">
        {t(`experiments.linkage.scene.${setup.linkage}`)}
      </text>
    </>
  );
}

/**
 * The linkage with the pen's whole way and the arcs its other pins run on, and beside it the same
 * way with its error enlarged forty times. Given `onPen`, the pen is taken by mouse or finger.
 */
export function LinkageView({
  setup,
  turn,
  onPen,
}: {
  setup: Setup;
  turn: number;
  /** The place, cm, the pen is pulled to. */
  onPen?: (target: Point) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [holding, setHolding] = useState(false);
  const grab = useRef(false);
  const round = useMemo(() => ROUND.map((degrees) => joints(setup, degrees)), [setup]);
  const ways = useMemo(() => round.map((all) => all[all.length - 1]), [round]);
  const middle = middleOf(setup);
  const place = ([x, y]: Point): Point => [middle + x * SCENE.cm, upY(y)];
  const all = joints(setup, turn);
  const pen = all[all.length - 1];
  const at = all.map(place);
  const [penX, penY] = at[at.length - 1];
  const release = () => {
    grab.current = false;
    setHolding(false);
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.linkage.view_rods")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onPen ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (!grab.current || !onPen) return;
        const to = svgPoint(e.currentTarget, e.clientX, e.clientY);
        if (to) onPen([(to[0] - middle) / SCENE.cm, (SCENE.y - to[1]) / SCENE.cm]);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {MOVING[setup.linkage].map((pin) => (
        <polyline
          key={pin}
          points={wayOf(round.map((pose) => place(pose[pin])))}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeDasharray="2 5"
        />
      ))}
      <polyline points={wayOf(ways.map(place))} fill="none" stroke={hue(WAY_HUE)} strokeWidth={3} />
      {RODS[setup.linkage].map(([from, to, colour]) => (
        <line
          key={`${from}-${to}`}
          x1={at[from][0]}
          y1={at[from][1]}
          x2={at[to][0]}
          y2={at[to][1]}
          stroke={hue(colour)}
          strokeWidth={5}
          strokeLinecap="round"
        />
      ))}
      {FIXED[setup.linkage].map((pin) => (
        <Stand key={pin} x={at[pin][0]} y={at[pin][1]} />
      ))}
      {at.slice(0, -1).map(([x, y], pin) => (
        <circle key={pin} cx={x} cy={y} r={3.5} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={1.75} />
      ))}
      <g
        ref={onPen ? holdTouch : undefined}
        className={onPen ? (holding ? "cursor-grabbing" : "cursor-grab") : undefined}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          if (!onPen) return;
          e.currentTarget.ownerSVGElement?.setPointerCapture?.(e.pointerId);
          grab.current = true;
          setHolding(true);
        }}
      >
        {/* A larger, unseen target round the pen, for a finger. */}
        <circle cx={penX} cy={penY} r={26} fill="transparent" />
        <circle cx={penX} cy={penY} r={7} fill="currentColor" stroke="var(--bg-surface)" strokeWidth={2} />
      </g>
      {setup.linkage === "peaucellier" &&
        LETTERS.map(([letter, pin, dx, dy]) => (
          <text
            key={letter}
            x={at[pin][0] + dx}
            y={at[pin][1] + dy}
            fontSize={16}
            textAnchor="middle"
            className="pointer-events-none fill-current"
            stroke="var(--bg-surface-2)"
            strokeWidth={4}
            paintOrder="stroke"
          >
            {letter}
          </text>
        ))}
      <Glass setup={setup} ways={ways} pen={pen} />
    </svg>
  );
}

/** The trick's drawing, in units a cm: where O stands, and the three distances OC it shows, cm. */
const TRICK = { width: 340, height: 196, x: 36, y: 128, cm: 4.4 };
const NEARS = [20, 17.5, 15] as const;

/**
 * C's circle through O and the line it becomes: three rays from O, each with C on the circle and P on
 * the line, and beside each the two distances, whose product is always the same.
 */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const power = powerCm2(setup);
  const line = power / (2 * CRANK_CM);
  const x = (cm: number) => TRICK.x + cm * TRICK.cm;
  const y = (cm: number) => TRICK.y - cm * TRICK.cm;
  const n = (v: number) => formatNumber(v, Number.isInteger(v) ? 0 : Number.isInteger(v * 10) ? 1 : 2, locale);
  const rays = NEARS.map((near) => {
    const angle = Math.acos(near / (2 * CRANK_CM));
    const far = power / near;
    const to = (cm: number): Point => [x(cm * Math.cos(angle)), y(cm * Math.sin(angle))];
    return { near, far, c: to(near), p: to(far) };
  });
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.linkage.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <circle
        cx={x(CRANK_CM)}
        cy={y(0)}
        r={CRANK_CM * TRICK.cm}
        fill="none"
        stroke={hue(CRANK_HUE)}
        strokeWidth={2.5}
      />
      <line x1={x(line)} y1={8} x2={x(line)} y2={TRICK.height - 8} stroke={hue(WAY_HUE)} strokeWidth={2.5} />
      {rays.map(({ near, far, c, p }) => (
        <g key={near}>
          <line x1={x(0)} y1={y(0)} x2={p[0]} y2={p[1]} stroke="currentColor" strokeOpacity={0.7} />
          <circle cx={c[0]} cy={c[1]} r={4} fill="currentColor" />
          <circle cx={p[0]} cy={p[1]} r={4} fill="currentColor" />
          <text x={p[0] + 10} y={p[1] + 4.5} fontSize={13} className="fill-current">
            {`${n(near)} · ${n(far)} = ${n(power)}`}
          </text>
        </g>
      ))}
      <circle cx={x(0)} cy={y(0)} r={4} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={1.75} />
      <text x={x(0) - 14} y={y(0) + 5} fontSize={13} textAnchor="middle" className="fill-current">
        O
      </text>
      <text x={rays[0].c[0] - 14} y={rays[0].c[1] + 16} fontSize={13} textAnchor="middle" className="fill-current">
        C
      </text>
      <text x={rays[0].p[0] + 10} y={rays[0].p[1] + 22} fontSize={13} className="fill-current">
        P
      </text>
    </svg>
  );
}
