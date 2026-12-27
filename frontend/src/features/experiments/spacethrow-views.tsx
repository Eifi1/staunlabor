/**
 * The drawings of the page of throwing to get about in space: `SceneView`, `GapChart`.
 *
 * Apart from `spacethrow-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `spacethrow-sections.tsx` the text below it. Every place drawn is the port's (`simulate/spacethrow.ts`); ship,
 * astronaut and tools are signs, larger than the scale of the distance.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { place, STILL_M_S, THROW_EVERY_S, type Place, type Setup, type SpaceThrowFigures } from "./simulate/spacethrow";
import { STAGE, VIEW_FRAME } from "./stage";

/** The astronaut's hue, and the tools'. */
const HER = 0;
const TOOL = 2;

/** The scene: the hull's edge, her place at the ship and at her farthest, the heights of her, her arrow and the distance. */
const SCENE = { width: 360, height: 184, hull: 60, home: 80, far: 298, body: 88, arrow: 20, load: 34, line: 152 };
/** Half as wide as she is drawn, from the hull's edge to her middle once she is there. */
const REACH = SCENE.home - SCENE.hull;
/** How long an arrow stays beside her hand after a throw, s: sped up, the tool itself is out of the view in a moment. */
const FLUNG_S = 5;

/** The moment drawn: before the first throw she has thrown nothing. */
export function momentOf(setup: Setup, seconds: number | null): Place {
  if (seconds !== null) return place(setup, seconds);
  return { gap_m: setup.gap_m, home_m_s: -setup.drift_m_s, thrown: 0, tools_m: [] };
}

/** The ship: a hull with a hatch and two windows, cut off by the frame's left edge. */
function Ship({ label }: { label: string }) {
  return (
    <g>
      <path
        d={`M-4,42 H36 Q${SCENE.hull},42 ${SCENE.hull},66 V100 Q${SCENE.hull},124 36,124 H-4 Z`}
        fill="currentColor"
      />
      <rect x={42} y={70} width={12} height={28} rx={4} fill="var(--bg-surface-2)" />
      <circle cx={14} cy={62} r={6} fill="var(--bg-surface-2)" />
      <circle cx={14} cy={104} r={6} fill="var(--bg-surface-2)" />
      <text x={6} y={139} fontSize={11} className="fill-current">
        {label}
      </text>
    </g>
  );
}

/** The astronaut, seen from the side of her throw: helmet, pack, suit. */
function Astronaut({ x, fill }: { x: number; fill: string }) {
  const y = SCENE.body;
  return (
    <g stroke={fill} strokeLinecap="round">
      <rect x={x - 11} y={y - 14} width={22} height={27} rx={6} fill={fill} />
      <path d={`M${x - 5},${y + 12} V${y + 32} M${x + 5},${y + 12} V${y + 32}`} strokeWidth={7} />
      <path d={`M${x - 10},${y - 8} L${x - 17},${y + 6} M${x + 10},${y - 8} L${x + 17},${y - 8}`} strokeWidth={5} />
      <circle cx={x} cy={y - 23} r={10} fill="var(--bg-surface-2)" strokeWidth={3} />
    </g>
  );
}

/** The tools she still has, in rows of five above her head. */
function Load({ x, left, fill }: { x: number; left: number; fill: string }) {
  return (
    <>
      {Array.from({ length: left }, (_, k) => {
        const row = Math.floor(k / 5);
        const inRow = Math.min(5, left - 5 * row);
        return (
          <rect
            key={k}
            x={x + (k % 5) * 9 - (inRow * 9 - 2) / 2}
            y={SCENE.load + row * 9}
            width={7}
            height={7}
            rx={1.5}
            fill={fill}
          />
        );
      })}
    </>
  );
}

/** Ship and astronaut `seconds` after the first throw (null: before it), the thrown tools as far as the view goes. */
export function SceneView({
  setup,
  shown,
  seconds,
}: {
  setup: Setup;
  shown: SpaceThrowFigures;
  seconds: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = momentOf(setup, seconds);
  const x = (m: number) => SCENE.home + (m / shown.farthest_m) * (SCENE.far - SCENE.home);
  const gap = Math.max(0, at.gap_m);
  const her = x(gap);
  const fastest = Math.max(setup.drift_m_s, Math.abs(shown.home_m_s), Math.abs(at.home_m_s));
  const moves = Math.abs(at.home_m_s) > STILL_M_S;
  const arrow = moves ? 14 + (26 * Math.abs(at.home_m_s)) / fastest : 0;
  const tip = her - Math.sign(at.home_m_s) * arrow;
  const flung = seconds !== null && at.thrown > 0 && seconds - (at.thrown - 1) * THROW_EVERY_S < FLUNG_S;
  const out = setup.way === "away" ? 1 : -1;
  const middle = Math.max(SCENE.hull + 24, (SCENE.hull + her - REACH) / 2);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.spacethrow.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker id="spacethrow-tip" viewBox="0 0 8 8" refX={6} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="currentColor" />
        </marker>
        <marker id="spacethrow-tool" viewBox="0 0 8 8" refX={6} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(TOOL)} />
        </marker>
      </defs>
      <Ship label={t("experiments.spacethrow.names.ship")} />
      {at.tools_m.map((m, k) =>
        m > 0 && x(m) < SCENE.width + 8 ? (
          <rect key={k} x={x(m) - 5} y={SCENE.body - 13} width={10} height={10} rx={2} fill={hue(TOOL)} />
        ) : null,
      )}
      <Astronaut x={her} fill={hue(HER)} />
      <Load x={her} left={setup.tools - at.thrown} fill={hue(TOOL)} />
      {flung && (
        <line
          x1={her + out * 24}
          y1={SCENE.body - 8}
          x2={her + out * 50}
          y2={SCENE.body - 8}
          stroke={hue(TOOL)}
          strokeWidth={4}
          markerEnd="url(#spacethrow-tool)"
        />
      )}
      {moves && (
        <line
          x1={her}
          y1={SCENE.arrow}
          x2={tip}
          y2={SCENE.arrow}
          stroke="currentColor"
          strokeWidth={3}
          markerEnd="url(#spacethrow-tip)"
        />
      )}
      <path
        d={`M${SCENE.hull},${SCENE.line - 5} v10 M${SCENE.hull},${SCENE.line} H${her - REACH} m0,-5 v10`}
        fill="none"
        stroke="currentColor"
      />
      <text x={middle} y={SCENE.line + 20} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(gap, 1, locale)} m`}
      </text>
    </svg>
  );
}

/** The chart of the distance: its frame. */
const CHART = { width: 340, height: 190, left: 40, right: 326, top: 30, base: 162 };

/** How far she is from the ship over the time since the first throw, a dot at each throw. */
export function GapChart({
  setup,
  shown,
  seconds,
}: {
  setup: Setup;
  shown: SpaceThrowFigures;
  seconds: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const x = (s: number) => left + (s / shown.run_s) * (right - left);
  const y = (m: number) => base - (Math.max(0, m) / shown.farthest_m) * (base - top);
  const throws = useMemo(
    () =>
      Array.from({ length: setup.tools }, (_, k) => k * THROW_EVERY_S)
        .filter((s) => s < shown.run_s)
        .map((s) => ({ s, m: place(setup, s).gap_m })),
    [setup, shown],
  );
  const now = seconds ?? 0;
  const done = seconds === null ? [] : throws.filter((dot) => dot.s <= now);
  const points = [...done, { s: now, m: momentOf(setup, seconds).gap_m }];
  const ticks = [shown.farthest_m, 0];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.spacethrow.view_gap")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top - 6} V${base} H${right}`} fill="none" stroke="currentColor" />
      {seconds !== null && (
        <polyline
          points={points.map((p) => `${x(p.s).toFixed(1)},${y(p.m).toFixed(1)}`).join(" ")}
          fill="none"
          stroke={hue(HER)}
          strokeWidth={2.5}
        />
      )}
      {done.map((dot) => (
        <circle key={dot.s} cx={x(dot.s)} cy={y(dot.m)} r={4} fill={hue(TOOL)} />
      ))}
      <text x={6} y={15} fontSize={11} className="fill-current">
        {t("experiments.spacethrow.gap.axis")}
      </text>
      {ticks.map((m) => (
        <text key={m} x={left - 6} y={y(m) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(m, m > 0 && m < 100 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={left} y={base + 18} fontSize={11} className="fill-current">
        0
      </text>
      <text x={right} y={base + 18} fontSize={11} textAnchor="end" className="fill-current">
        {`${formatNumber(shown.run_s, 0, locale)} s`}
      </text>
    </svg>
  );
}
