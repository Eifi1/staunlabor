/**
 * The drawings of the page of the bola round a post: `SceneView`, `TurnsChart`, `SplitView`.
 *
 * Apart from `bolas-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `bolas-sections.tsx` the text below it. Every number drawn is the port's (`simulate/bolas.ts`); only `SplitView` is
 * a sketch, and the slack cord's bend, which says no more than that it is slack.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { BALL_M, BALLS, place, type BolasFigures, type Place, type Setup } from "./simulate/bolas";
import { STAGE, VIEW_FRAME } from "./stage";

/** Each ball's hue, by its number. */
const HUES = [0, 2, 4] as const;
const KS = Array.from({ length: BALLS }, (_, k) => k);

/** The scene: the post's place, the drawn way from the knot to a ball, the least a ball and a post are drawn with. */
const SCENE = { width: 490, height: 324, cx: 330, cy: 162, reach: 125, ball: 7, post: 5, label: 17 };
/** How many points a turn of a path is drawn through. */
const PER_TURN = 40;

function Arrowhead({ id, fill }: { id: string; fill: string }) {
  return (
    <marker id={id} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={4.5} markerHeight={4.5} orient="auto">
      <path d="M0,0 L8,4 L0,8 Z" fill={fill} />
    </marker>
  );
}

/** One moment on a ball's way once the knot has struck: when, and the part of its turns done by then. */
interface Moment {
  seconds: number;
  part: number;
}

/** The moments a ball's winding is drawn through, evenly in its turns: evenly in time the last turns would be polygons. */
function moments(setup: Setup, shown: BolasFigures, k: number): Moment[] {
  const { taut_s, wound_s } = shown.balls[k];
  if (wound_s === null) return [{ seconds: taut_s, part: 0 }];
  const last = setup.cord_m / shown.quicker;
  const steps = Math.ceil(shown.turns * PER_TURN);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const free = setup.cord_m - ((setup.cord_m - last) * i) / steps;
    const time = (setup.cord_m ** 2 - free ** 2) / (setup.cord_m ** 2 - last ** 2);
    return { seconds: taut_s + time * (wound_s - taut_s), part: i / steps };
  });
}

/** A cord from its foot to its ball: straight when taut, bent by the length it has too much when slack. */
function cordPath(at: Place, x: (m: number) => number, y: (m: number) => number): string {
  const [fx, fy, bx, by] = [x(at.foot_x), y(at.foot_y), x(at.x), y(at.y)];
  if (at.phase !== "slack") return `M${fx},${fy} L${bx},${by}`;
  const far = Math.max(1, Math.hypot(bx - fx, by - fy));
  const bend = Math.sqrt(Math.max(0, SCENE.reach ** 2 - far ** 2));
  const [cx, cy] = [(fx + bx) / 2 - ((by - fy) / far) * bend, (fy + by) / 2 + ((bx - fx) / far) * bend];
  return `M${fx},${fy} Q${cx.toFixed(1)},${cy.toFixed(1)} ${bx},${by}`;
}

/** The bola from above, `seconds` after the knot struck the post (before it: less than naught), each ball's way behind it. */
export function SceneView({ setup, shown, seconds }: { setup: Setup; shown: BolasFigures; seconds: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const scale = SCENE.reach / Math.hypot(setup.cord_m, setup.post_m);
  const x = (m: number) => SCENE.cx + m * scale;
  const y = (m: number) => SCENE.cy - m * scale;
  const ways = useMemo(
    () =>
      KS.map((k) =>
        [{ seconds: 0, part: 0 }, ...moments(setup, shown, k)].map((m) => {
          const at = place(setup, k, m.seconds);
          return { seconds: m.seconds, x: at.x, y: at.y };
        }),
      ),
    [setup, shown],
  );
  const places = KS.map((k) => place(setup, k, seconds));
  const ballR = Math.max(SCENE.ball, BALL_M * scale);
  const knot = places[0].phase === "flies" ? places[0].foot_x : 0;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.bolas.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <Arrowhead id="bolas-flight" fill="currentColor" />
      </defs>
      {KS.map((k) => {
        const past = ways[k]
          .filter((m) => m.seconds <= seconds)
          .map((m) => `${x(m.x).toFixed(1)},${y(m.y).toFixed(1)}`);
        const here = `${x(places[k].x).toFixed(1)},${y(places[k].y).toFixed(1)}`;
        return seconds < 0 ? null : (
          <polyline
            key={k}
            points={[...past, here].join(" ")}
            fill="none"
            stroke={hue(HUES[k])}
            strokeOpacity={0.45}
            strokeWidth={1.8}
          />
        );
      })}
      <circle cx={SCENE.cx} cy={SCENE.cy} r={Math.max(SCENE.post, setup.post_m * scale)} className="fill-current" />
      {seconds < 0 && (
        <line
          x1={x(knot)}
          y1={SCENE.cy}
          x2={x(knot) + 52}
          y2={SCENE.cy}
          stroke="currentColor"
          strokeWidth={4}
          markerEnd="url(#bolas-flight)"
        />
      )}
      {places.map((at, k) => (
        <path key={k} d={cordPath(at, x, y)} fill="none" stroke="currentColor" strokeWidth={2} />
      ))}
      {places.map((at, k) => {
        const [dx, dy] = [x(at.x) - x(at.foot_x), y(at.y) - y(at.foot_y)];
        const far = Math.hypot(dx, dy);
        const out = far + ballR + SCENE.label - SCENE.ball;
        return (
          <g key={k}>
            <circle cx={x(at.x)} cy={y(at.y)} r={ballR} fill={hue(HUES[k])} />
            {/* Close to the post the three numbers would lie on one another. */}
            {far > 0.35 * SCENE.reach && (
              <text
                x={x(at.foot_x) + (dx / far) * out}
                y={y(at.foot_y) + (dy / far) * out + 5}
                fontSize={14}
                fontWeight={600}
                textAnchor="middle"
                className="fill-current"
              >
                {k + 1}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** The turns chart: its frame, and where its words stand. */
const CHART = { width: 340, height: 212, left: 34, right: 326, top: 40, base: 188 };

/** How often each cord has gone round, up counterclockwise and down clockwise, over the time since the strike. */
export function TurnsChart({ setup, shown, seconds }: { setup: Setup; shown: BolasFigures; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const middle = (top + base) / 2;
  const x = (s: number) => left + (s / shown.run_s) * (right - left);
  const y = (turns: number) => middle - (turns / shown.turns) * (middle - top - 4);
  const lines = useMemo(() => KS.map((k) => moments(setup, shown, k)), [setup, shown]);
  const most = formatNumber(shown.turns, 1, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.bolas.view_turns")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} M${left},${middle} H${right}`} fill="none" stroke="currentColor" />
      {KS.map((k) => {
        const now = Math.max(0, seconds);
        const at = place(setup, k, now);
        const way = Math.sign(shown.balls[k].across_m_s);
        const done = lines[k]
          .filter((m) => m.seconds <= now)
          .map((m) => `${x(m.seconds).toFixed(1)},${y(way * m.part * shown.turns).toFixed(1)}`);
        const end = `${x(now).toFixed(1)},${y(at.turns).toFixed(1)}`;
        const across = left + 100 * k;
        return (
          <g key={k}>
            {seconds > 0 && (
              <polyline
                points={[`${left},${middle}`, ...done, end].join(" ")}
                fill="none"
                stroke={hue(HUES[k])}
                strokeWidth={2.5}
              />
            )}
            <line x1={across} y1={10} x2={across + 16} y2={10} stroke={hue(HUES[k])} strokeWidth={2.5} />
            <text x={across + 21} y={13.5} fontSize={10} className="fill-current">
              {t("experiments.bolas.names.ball", { number: String(k + 1) })}
            </text>
          </g>
        );
      })}
      <text x={left} y={31} fontSize={10} className="fill-current">
        {t("experiments.bolas.turns.up")}
      </text>
      <text x={left} y={base + 15} fontSize={10} className="fill-current">
        {t("experiments.bolas.turns.down")}
      </text>
      <text x={right} y={base + 15} fontSize={10} textAnchor="end" className="fill-current">
        {`${formatNumber(shown.run_s, 1, locale)} s`}
      </text>
      {[
        { at: shown.turns, says: most },
        { at: 0, says: "0" },
        { at: -shown.turns, says: most },
      ].map((tick) => (
        <text key={tick.at} x={left - 6} y={y(tick.at) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {tick.says}
        </text>
      ))}
    </svg>
  );
}

/** The sketch of a ball as its cord pulls taut: the cord's ends, the tip of its velocity. */
const SKETCH = { width: 340, height: 168, postX: 34, ballX: 190, y: 118, tipX: 252, tipY: 34 };

/** What the cord takes of a ball's velocity, and what it leaves. */
export function SplitView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { postX, ballX, y, tipX, tipY } = SKETCH;
  const word = (key: string) => t(`experiments.bolas.split.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SKETCH.width} ${SKETCH.height}`}
      role="img"
      aria-label={t("experiments.bolas.view_split")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <Arrowhead id="bolas-ink" fill="currentColor" />
        <Arrowhead id="bolas-kept" fill={hue(HUES[1])} />
      </defs>
      <path
        d={`M${ballX},${tipY} H${tipX} V${y}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 4"
      />
      <line x1={postX} y1={y} x2={ballX} y2={y} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={postX} cy={y} r={11} className="fill-current" />
      <line x1={ballX} y1={y} x2={tipX} y2={tipY} stroke="currentColor" strokeWidth={2} markerEnd="url(#bolas-ink)" />
      <line
        x1={ballX}
        y1={y}
        x2={tipX}
        y2={y}
        stroke="currentColor"
        strokeWidth={2.5}
        strokeDasharray="5 3"
        markerEnd="url(#bolas-ink)"
      />
      <line x1={ballX} y1={y} x2={ballX} y2={tipY} stroke={hue(HUES[1])} strokeWidth={4} markerEnd="url(#bolas-kept)" />
      <circle cx={ballX} cy={y} r={7} fill={hue(HUES[1])} />
      <text x={(postX + ballX) / 2} y={y - 7} fontSize={11} textAnchor="middle" className="fill-current">
        {word("cord")}
      </text>
      <text x={tipX + 5} y={tipY + 1} fontSize={11} className="fill-current">
        {word("flight")}
      </text>
      <text x={ballX - 14} y={tipY + 30} fontSize={11} textAnchor="end" className="fill-current">
        {word("across")}
      </text>
      <text x={(ballX + tipX) / 2} y={y + 24} fontSize={11} textAnchor="middle" className="fill-current">
        {word("along")}
      </text>
    </svg>
  );
}
