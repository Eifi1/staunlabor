/**
 * The drawings of the hammer thrower's page: `SceneView`, `PullChart`, `TrickView`.
 *
 * Apart from `hammerthrow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `hammerthrow-sections.tsx` the text below it. Lengths are to scale within each drawing; the person is a
 * sketch whose centre of mass is where the port says (`simulate/hammerthrow.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { CENTRE_UP_M, figures, type HammerFigures, type Throw } from "./simulate/hammerthrow";
import { STAGE, VIEW_FRAME } from "./stage";

const BALL_HUE = 1;
const CENTRE_HUE = 3;
const PULL_HUE = 4;

/** The scene: from the side on the left (the axis' place, the ground, pixels a metre), from above on the right. */
const SCENE = { width: 480, height: 250 } as const;
const SIDE_VIEW = { x: 78, ground: 215, scale: 88 } as const;
const TOP_VIEW = { x: 372, y: 118, scale: 48 } as const;
/** The sketch of the person, metres along the body from the feet; how far ahead of the shoulders the hands are. */
const BODY = { hips: 0.92, shoulders: 1.45, head: 1.67, reach: 0.62, hands_up: 1.1 } as const;
/** The pull and the speed whose arrows are drawn at full length. */
const FULL_PULL_N = 5000;
const FULL_MS = 31;

interface Point {
  x: number;
  y: number;
}

/** A point `along` metres up a body that leans back by `lean` radians from `foot`. */
function upBody(foot: Point, lean: number, along: number, scale: number): Point {
  return { x: foot.x - along * scale * Math.sin(lean), y: foot.y - along * scale * Math.cos(lean) };
}

/** A person as a sketch, leaning back stiffly from the feet, the arms out to `hands`. */
function Person({ foot, lean, scale, hands }: { foot: Point; lean: number; scale: number; hands: Point }) {
  const [hips, shoulders, head] = [BODY.hips, BODY.shoulders, BODY.head].map((m) => upBody(foot, lean, m, scale));
  return (
    <g stroke="currentColor" strokeLinecap="round" strokeOpacity={0.75} aria-hidden>
      <line x1={foot.x} y1={foot.y - 2} x2={hips.x} y2={hips.y} strokeWidth={0.09 * scale} />
      <line x1={hips.x} y1={hips.y} x2={shoulders.x} y2={shoulders.y} strokeWidth={0.18 * scale} />
      <line x1={shoulders.x} y1={shoulders.y} x2={hands.x} y2={hands.y} strokeWidth={0.06 * scale} />
      <circle cx={head.x} cy={head.y} r={0.11 * scale} className="fill-current" fillOpacity={0.75} stroke="none" />
    </g>
  );
}

function ArrowHead({ id, color }: { id: string; color: string }) {
  return (
    <marker id={id} viewBox="0 0 8 8" refX={5} refY={4} markerWidth={3.6} markerHeight={3.6} orient="auto">
      <path d="M0,0 L8,4 L0,8 Z" fill={color} />
    </marker>
  );
}

/** The thrower from the side, the camera turning along: the common axis, the body behind it, the wire and its two pulls. */
function FromTheSide({ thrown, shown, head }: { thrown: Throw; shown: HammerFigures; head: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, ground, scale } = SIDE_VIEW;
  const foot = { x, y: ground };
  const lean = (shown.lean_deg * Math.PI) / 180;
  const centre = upBody(foot, lean, CENTRE_UP_M, scale);
  const level = ground - BODY.hands_up * scale;
  const hands = { x: upBody(foot, lean, BODY.shoulders, scale).x + BODY.reach * scale, y: level };
  const ball = x + thrown.radius_m * scale;
  const pull = 10 + 18 * Math.min(1, shown.pull_n / FULL_PULL_N);
  const arrow = { stroke: hue(PULL_HUE), strokeWidth: 3.5, markerEnd: `url(#${head})` };
  return (
    <g>
      <line x1={8} y1={ground} x2={262} y2={ground} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={x} y1={34} x2={x} y2={ground + 7} stroke="currentColor" strokeDasharray="5 4" />
      <line x1={hands.x} y1={level} x2={ball} y2={level} stroke="currentColor" strokeWidth={1.2} />
      <Person foot={foot} lean={lean} scale={scale} hands={hands} />
      <line x1={hands.x + 4} y1={level} x2={hands.x + 4 + pull} y2={level} {...arrow} />
      <line x1={ball - 9} y1={level} x2={ball - 9 - pull} y2={level} {...arrow} />
      <circle cx={ball} cy={level} r={7} fill={hue(BALL_HUE)} />
      <circle cx={centre.x} cy={centre.y} r={5} fill={hue(CENTRE_HUE)} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
      <text x={(hands.x + ball) / 2} y={level - 14} fontSize={13} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.pull_n, 0, locale)}\u00a0N`}
      </text>
      <text x={8} y={22} fontSize={13} className="fill-current">
        {t("experiments.hammerthrow.scene.behind", { cm: formatNumber(100 * shown.back_m, 1, locale) })}
      </text>
      <text x={x} y={ground + 25} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.hammerthrow.scene.axis")}
      </text>
    </g>
  );
}

/** Both from above: the ball's wide circle, the thrower's small one, the ball's speed as an arrow along its path. */
function FromAbove({
  thrown,
  shown,
  turned,
  head,
}: {
  thrown: Throw;
  shown: HammerFigures;
  turned: number;
  head: string;
}) {
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y, scale } = TOP_VIEW;
  const [r, b] = [thrown.radius_m * scale, shown.back_m * scale];
  const free = turned >= thrown.turns;
  return (
    <g>
      <g transform={`translate(${x},${y}) rotate(${(-360 * (turned % 1)).toFixed(2)})`}>
        <circle r={r} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeDasharray="4 4" />
        <ellipse cx={-b} rx={8} ry={15} className="fill-current" fillOpacity={0.35} />
        <path d={`M${-b},-13 L${28 - b},0 L${-b},13`} fill="none" stroke="currentColor" strokeWidth={3} />
        <line x1={28 - b} y1={0} x2={r} y2={0} stroke="currentColor" strokeWidth={1.2} />
        <circle r={b} fill="none" stroke={hue(CENTRE_HUE)} strokeWidth={1.2} />
        <circle cx={-b} r={3.5} fill={hue(CENTRE_HUE)} />
        {free && (
          <line x1={r} y1={-8} x2={r} y2={-108} stroke={hue(BALL_HUE)} strokeDasharray="3 4" strokeWidth={1.5} />
        )}
        <line
          x1={r}
          y1={-7}
          x2={r}
          y2={-7 - 30 * Math.min(1, shown.speed_ms / FULL_MS)}
          stroke={hue(BALL_HUE)}
          strokeWidth={3}
          markerEnd={`url(#${head})`}
        />
        <circle cx={r} r={6} fill={hue(BALL_HUE)} />
      </g>
      <path d={`M${x - 4},${y} h8 M${x},${y - 4} v8`} stroke="currentColor" strokeWidth={1.4} />
      <text x={x} y={242} fontSize={13} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.speed_ms, 1, locale)}\u00a0m/s`}
      </text>
    </g>
  );
}

/** Thrower and hammer `turned` turns on: from the side with the common axis, and from above. */
export function SceneView({ thrown, shown, turned }: { thrown: Throw; shown: HammerFigures; turned: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const id = useId();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.hammerthrow.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <ArrowHead id={`${id}-pull`} color={hue(PULL_HUE)} />
        <ArrowHead id={`${id}-speed`} color={hue(BALL_HUE)} />
      </defs>
      <FromTheSide thrown={thrown} shown={shown} head={`${id}-pull`} />
      <FromAbove thrown={thrown} shown={shown} turned={turned} head={`${id}-speed`} />
    </svg>
  );
}

/** The chart in its own units. */
const CHART = { width: 340, height: 190, left: 40, right: 326, base: 156, top: 30 } as const;

/** The pull over the turns, counted in the thrower's own weight, the ball's speed written at every whole turn. */
export function PullChart({ thrown, shown, turned }: { thrown: Throw; shown: HammerFigures; turned: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const marks = Array.from({ length: thrown.turns + 1 }, (_, turn) => ({ turn, at: figures(thrown, turn) }));
  const top = Math.max(1.2, marks[thrown.turns].at.weights * 1.12);
  const every = top > 6 ? 2 : 1;
  const levels = Array.from({ length: Math.floor(top / every) + 1 }, (_, k) => k * every);
  const x = (turn: number) => CHART.left + (turn / thrown.turns) * (CHART.right - CHART.left);
  const y = (weights: number) => CHART.base - (weights / top) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.hammerthrow.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {levels.map((level) => (
        <g key={level}>
          <line
            x1={CHART.left}
            y1={y(level)}
            x2={CHART.right}
            y2={y(level)}
            stroke="currentColor"
            strokeOpacity={level === 0 ? 1 : 0.25}
          />
          <text x={CHART.left - 6} y={y(level) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${level}×`}
          </text>
        </g>
      ))}
      <line
        x1={x(0)}
        y1={y(marks[0].at.weights)}
        x2={x(thrown.turns)}
        y2={y(marks[thrown.turns].at.weights)}
        stroke={hue(PULL_HUE)}
        strokeWidth={2}
      />
      {marks.map(({ turn, at }) => (
        <g key={turn}>
          <circle cx={x(turn)} cy={y(at.weights)} r={2.5} fill={hue(PULL_HUE)} />
          <text
            x={turn === 0 ? x(0) + 7 : x(turn) + 3}
            y={turn === 0 ? y(at.weights) + 15 : y(at.weights) - 9}
            fontSize={10}
            textAnchor={turn === 0 ? "start" : "end"}
            className="fill-current"
            stroke="var(--bg-surface-2)"
            strokeWidth={3}
            paintOrder="stroke"
          >
            {`${formatNumber(at.speed_ms, 1, locale)}\u00a0m/s`}
          </text>
          <text x={x(turn)} y={CHART.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
            {turn}
          </text>
        </g>
      ))}
      <circle cx={x(turned)} cy={y(shown.weights)} r={5} fill={hue(PULL_HUE)} />
      <text x={6} y={14} fontSize={11} className="fill-current">
        {t("experiments.hammerthrow.chart.axis_pull")}
      </text>
      <text x={CHART.right} y={CHART.height - 5} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.hammerthrow.chart.axis_turns")}
      </text>
    </svg>
  );
}

/** The trick's drawing: two people at one ground, the feet's places, pixels a metre, the pull's arrow. */
const TRICK = { width: 360, height: 200, ground: 145, scale: 58, standing: 122, turning: 222, pull: 76 } as const;

/** The same pull and the same weight, as arrows at the centre of mass: standing still, and circling the common axis. */
export function TrickView({ thrown }: { thrown: Throw }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const { ground, scale } = TRICK;
  const shown = figures(thrown, thrown.turns);
  const weight = TRICK.pull / shown.weights;
  const people = [
    { key: "standing", x: TRICK.standing, deg: shown.stand_deg, label: 88 },
    { key: "turning", x: TRICK.turning, deg: shown.lean_deg, label: 268 },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.hammerthrow.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <ArrowHead id={`${id}-pull`} color={hue(PULL_HUE)} />
        <ArrowHead id={`${id}-weight`} color="currentColor" />
      </defs>
      <line x1={8} y1={ground} x2={TRICK.width - 8} y2={ground} stroke="currentColor" strokeOpacity={0.5} />
      <line x1={TRICK.turning} y1={26} x2={TRICK.turning} y2={ground + 7} stroke="currentColor" strokeDasharray="5 4" />
      {people.map(({ key, x, deg, label }) => {
        const foot = { x, y: ground };
        const lean = (deg * Math.PI) / 180;
        const centre = upBody(foot, lean, CENTRE_UP_M, scale);
        const ball = x + thrown.radius_m * scale;
        return (
          <g key={key}>
            <Person foot={foot} lean={lean} scale={scale} hands={{ x: centre.x + 0.5 * scale, y: centre.y }} />
            {key === "turning" && (
              <>
                <line x1={centre.x} y1={centre.y} x2={ball} y2={centre.y} stroke="currentColor" strokeWidth={1.2} />
                <circle cx={ball} cy={centre.y} r={6} fill={hue(BALL_HUE)} />
              </>
            )}
            <line
              x1={centre.x}
              y1={centre.y}
              x2={centre.x + TRICK.pull}
              y2={centre.y}
              stroke={hue(PULL_HUE)}
              strokeWidth={3}
              markerEnd={`url(#${id}-pull)`}
            />
            <line
              x1={centre.x}
              y1={centre.y}
              x2={centre.x}
              y2={centre.y + weight}
              stroke="currentColor"
              strokeWidth={3}
              markerEnd={`url(#${id}-weight)`}
            />
            <circle cx={centre.x} cy={centre.y} r={4.5} fill={hue(CENTRE_HUE)} />
            <text x={label} y={ground + 38} fontSize={13} textAnchor="middle" className="fill-current">
              {t(`experiments.hammerthrow.trick.${key}`, { deg: formatNumber(deg, 0, locale) })}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
