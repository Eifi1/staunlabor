/**
 * The drawings of the curling stone's page: `SceneView`, `RingView`, `TrickView`.
 *
 * Apart from `curling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `curling-sections.tsx` the text below it. Every number drawn is the port's (`simulate/curling.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CURL_M,
  CURL_TURNS,
  GLASS_WAY_M,
  POINTS,
  SHOT_M,
  STONE_RPM,
  figures,
  friction,
  shares,
  track,
  type Moment,
  type Setup,
} from "./simulate/curling";
import { STAGE, VIEW_FRAME } from "./stage";

const THING_HUE = 0;
const REAL_HUE = 1;
const PUSH_HUE = 4;
const DEGREES = 180 / Math.PI;

/** The scene in its own units: where the hand lets go and the straight line, and of each thing the units a metre
 *  forwards, how many times wider a metre to the side is drawn, and its drawn radius. */
const SCENE = { width: 560, height: 310, x0: 50, cy: 155 } as const;
const SCALE = {
  stone: { perM: 16.5, wider: 4, r: 15, goal: SHOT_M },
  glass: { perM: 400, wider: 2.5, r: 13, goal: GLASS_WAY_M },
} as const;
/** Where the measured stones' box begins and ends, m forwards, and how far its words stand from the line, m. */
const REAL_BOX = { from: 26.5, to: 29.5, words: 2.1 } as const;

/** The measured drift, "0.7 to 1.3 m", in the reader's language. */
function useReal(): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const [low, high] = CURL_M.map((m) => formatNumber(m, 1, locale));
  return t("experiments.curling.scene.real", { low, high });
}

/** The box in which real stones come to rest, on the side they curl to. */
function RealBox({ down }: { down: 1 | -1 }) {
  const hue = useChartHue();
  const real = useReal();
  const { perM, wider } = SCALE.stone;
  const y = (m: number) => SCENE.cy + down * m * perM * wider;
  return (
    <g>
      <rect
        x={SCENE.x0 + REAL_BOX.from * perM}
        y={Math.min(y(CURL_M[0]), y(CURL_M[1]))}
        width={(REAL_BOX.to - REAL_BOX.from) * perM}
        height={(CURL_M[1] - CURL_M[0]) * perM * wider}
        rx={4}
        fill={hue(REAL_HUE)}
        fillOpacity={0.2}
        stroke={hue(REAL_HUE)}
        strokeDasharray="5 3"
        strokeWidth={1.5}
      />
      <text
        x={SCENE.width - 10}
        y={y(REAL_BOX.words) + 4}
        fontSize={13}
        fontWeight={600}
        textAnchor="end"
        fill={hue(REAL_HUE)}
      >
        {real}
      </text>
    </g>
  );
}

/** The stone with its handle or the glass with a mark on its rim, from above, turned by `angle`. */
function Thing({ thing, x, y, angle }: { thing: Setup["thing"]; x: number; y: number; angle: number }) {
  const hue = useChartHue();
  const { r } = SCALE[thing];
  return (
    <g transform={`translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${(angle * DEGREES).toFixed(1)})`}>
      <circle r={r} fill="var(--bg-surface-2)" />
      <circle r={r} fill={hue(THING_HUE)} fillOpacity={0.35} stroke="currentColor" strokeWidth={2} />
      {thing === "stone" ? (
        <line x1={-2} x2={r - 3} stroke="currentColor" strokeWidth={5} strokeLinecap="round" />
      ) : (
        <>
          <circle r={r - 4} fill="none" stroke="currentColor" strokeWidth={1} />
          <circle cx={r} r={3.5} fill="currentColor" />
        </>
      )}
    </g>
  );
}

/** The table or the ice from above, the thing let go at the left: the whole path dotted, what is done of it drawn,
 *  the straight line dashed, and for the stone the box in which real ones come to rest. */
export function SceneView({ setup, run, now }: { setup: Setup; run: readonly Moment[]; now: Moment }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { perM, wider, goal } = SCALE[setup.thing];
  const x = (m: Moment) => SCENE.x0 + m.forward_m * perM;
  const y = (m: Moment) => SCENE.cy + m.right_m * perM * wider;
  const line = (moments: readonly Moment[]) => moments.map((m) => `${x(m).toFixed(1)},${y(m).toFixed(1)}`).join(" ");
  const goalX = SCENE.x0 + goal * perM;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t(`experiments.curling.view_scene_${setup.thing}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={SCENE.x0}
        y1={SCENE.cy}
        x2={SCENE.width - 12}
        y2={SCENE.cy}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="6 5"
      />
      <line x1={goalX} y1={SCENE.cy - 9} x2={goalX} y2={SCENE.cy + 9} stroke="currentColor" strokeWidth={2} />
      {setup.thing === "stone" && <RealBox down={setup.way === "cw" ? 1 : -1} />}
      <polyline points={line(run)} fill="none" stroke={hue(THING_HUE)} strokeWidth={2} strokeDasharray="2 4" />
      <polyline
        points={line([...run.filter((m) => m.t_s < now.t_s), now])}
        fill="none"
        stroke={hue(THING_HUE)}
        strokeWidth={3}
      />
      <Thing thing={setup.thing} x={x(now)} y={y(now)} angle={now.angle} />
      <text x={12} y={22} fontSize={13} className="fill-current">
        {t("experiments.curling.scene.left")}
      </text>
      <text x={12} y={SCENE.height - 12} fontSize={13} className="fill-current">
        {t("experiments.curling.scene.right")}
      </text>
    </svg>
  );
}

/** The ring's drawing: its middle and radius, the rim's speed over the slide's as drawn, and a mean arrow's length. */
const RING = { width: 320, height: 212, cx: 176, cy: 102, r: 60, rim: 0.7, arrow: 21, point: 60, push: 90 } as const;

/** The ring from above, sliding to the right: at every second point the friction against the way it moves there, and
 *  in the middle what is left over to the side. The turning is drawn faster than a stone's, or nothing would show. */
export function RingView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const ring = shares(setup);
  const rim = setup.rpm > 0 ? RING.rim : 0;
  const down = setup.way === "cw" ? 1 : -1;
  const side = friction(ring, rim, 1)[1];
  const left = Math.abs(side) > 1e-9;
  const arrows = (ring.length === 1 ? ring : ring.filter((_, k) => k % 2 === 0)).map(([share, cos, sin]) => {
    const [ahead, across] = [1 - rim * sin, rim * cos];
    const long = (ring.length === 1 ? RING.point : share * POINTS * RING.arrow) / Math.hypot(ahead, across);
    const [x, y] = [RING.cx + RING.r * cos, RING.cy + down * RING.r * sin];
    return { x, y, tipX: x - long * ahead, tipY: y - down * long * across };
  });
  const words = !left ? "none" : side * down > 0 ? "right" : "left";
  return (
    <svg
      viewBox={`0 0 ${RING.width} ${RING.height}`}
      role="img"
      aria-label={t("experiments.curling.view_ring")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        {(["friction", "push"] as const).map((key) => (
          <marker
            key={key}
            id={`curling-${key}`}
            viewBox="0 0 8 8"
            refX={7}
            refY={4}
            markerWidth={4.5}
            markerHeight={4.5}
            orient="auto"
          >
            <path d="M0,0 L8,4 L0,8 Z" fill={key === "push" ? hue(PUSH_HUE) : "currentColor"} />
          </marker>
        ))}
      </defs>
      <circle cx={RING.cx} cy={RING.cy} r={RING.r} fill="none" stroke={hue(THING_HUE)} strokeWidth={5} />
      {arrows.map((a) => (
        <line
          key={`${a.x},${a.y}`}
          x1={a.x}
          y1={a.y}
          x2={a.tipX}
          y2={a.tipY}
          stroke="currentColor"
          strokeWidth={2}
          markerEnd="url(#curling-friction)"
        />
      ))}
      {left && (
        <line
          x1={RING.cx}
          y1={RING.cy}
          x2={RING.cx}
          y2={RING.cy + down * Math.sign(side) * Math.min(48, 14 + RING.push * Math.abs(side))}
          stroke={hue(PUSH_HUE)}
          strokeWidth={5}
          markerEnd="url(#curling-push)"
        />
      )}
      <text x={RING.width - 8} y={14} fontSize={11} textAnchor="end" className="fill-current">
        {`${t("experiments.curling.ring.ahead")} →`}
      </text>
      <text
        x={RING.width / 2}
        y={RING.height - 8}
        fontSize={12}
        fontWeight={600}
        textAnchor="middle"
        fill={hue(PUSH_HUE)}
      >
        {t(`experiments.curling.ring.${words}`)}
      </text>
    </svg>
  );
}

/** The chart: its frame, its axes' ends and marks, and the usual turns of a stone. */
const CHART = { width: 320, height: 210, left: 34, right: 308, base: 174, top: 24, most: 1.8 } as const;
const TICKS = { turns: [0, 2.5, 5, 7.5, 10], drift: [0, 0.5, 1, 1.5], usual: 2.5, runs: 6 } as const;

/** How far a stone would drift over its turns, gripped hardest at the back of the ring or at the rearmost point
 *  alone, against the drift measured on real stones. */
export function TrickView({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const real = useReal();
  const x = (turns: number) => CHART.left + (turns / CURL_TURNS) * (CHART.right - CHART.left);
  const y = (m: number) => CHART.base - (m / CHART.most) * (CHART.base - CHART.top);
  const curve = (grip: Setup["grip"]) =>
    Array.from({ length: TICKS.runs + 1 }, (_, k) => {
      const setup: Setup = { ...start, way: "cw", grip, back: 1, rpm: (STONE_RPM[1] * k) / TICKS.runs };
      const f = figures(setup, track(setup));
      return `${x(f.turns).toFixed(1)},${y(f.right_m).toFixed(1)}`;
    }).join(" ");
  const words = (key: string) => t(`experiments.curling.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.curling.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={y(CURL_M[1])}
        width={CHART.right - CHART.left}
        height={y(CURL_M[0]) - y(CURL_M[1])}
        fill={hue(REAL_HUE)}
        fillOpacity={0.25}
      />
      <line
        x1={x(TICKS.usual)}
        y1={CHART.base}
        x2={x(TICKS.usual)}
        y2={y(CURL_M[1])}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <polyline points={curve("ring")} fill="none" stroke={hue(THING_HUE)} strokeWidth={2.5} />
      <polyline points={curve("point")} fill="none" stroke={hue(PUSH_HUE)} strokeWidth={2.5} />
      <text x={CHART.left + 4} y={y(CURL_M[1]) - 5} fontSize={9} fontWeight={600} fill={hue(REAL_HUE)}>
        {real}
      </text>
      <text x={x(7.9)} y={y(1.68)} fontSize={9.5} fontWeight={600} textAnchor="end" fill={hue(PUSH_HUE)}>
        {words("point")}
      </text>
      <text x={CHART.right} y={y(0.42)} fontSize={9.5} fontWeight={600} textAnchor="end" fill={hue(THING_HUE)}>
        {words("ring")}
      </text>
      <text x={4} y={12} fontSize={9.5} className="fill-current">
        {words("axis")}
      </text>
      {TICKS.drift.map((m) => (
        <text key={m} x={CHART.left - 5} y={y(m) + 3} fontSize={9.5} textAnchor="end" className="fill-current">
          {formatNumber(m, 1, locale)}
        </text>
      ))}
      {TICKS.turns.map((n) => (
        <text key={n} x={x(n)} y={CHART.base + 13} fontSize={9.5} textAnchor="middle" className="fill-current">
          {formatNumber(n, n % 1 === 0 ? 0 : 1, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 7} fontSize={9.5} textAnchor="end" className="fill-current">
        {words("foot")}
      </text>
    </svg>
  );
}
