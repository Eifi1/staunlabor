/**
 * The drawings of the sweet spot's page: `SceneView`, `HandChart`, `TrickView`.
 *
 * The page (`sweetspot-page.tsx`) holds the state and the play,
 * `sweetspot-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/sweetspot.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { bendM, buzzMS, figures, joltMS, middleM, type Rod } from "./simulate/sweetspot";
import { STAGE, VIEW_FRAME } from "./stage";

/** How long after the blow the rod is followed, s: longer, and its turn would be no small one. */
export const SHOWN_S = 0.015;

const ROD_HUE = 1;
const JOLT_HUE = 0;
const BUZZ_HUE = 2;
const HAND_HUE = 4;

/** The scene in its own units: the rod's ends, its height at rest, the strip with the marks. */
const SCENE = { width: 400, height: 262, left: 20, right: 380, rest: 142, strip: 236 } as const;
/** How many times too far the bending is drawn: true to scale it would be a few units. */
const BENT = 4;
/** Pieces the bent rod is drawn in. */
const PIECES = 48;
/** The dark handle, m. */
const HANDLE_M = 0.12;

/** A mark on the strip under the rod: a small wedge and its word, above the line or below it. */
function Mark({ x, word, hue, above = false }: { x: number; word: string; hue: string; above?: boolean }) {
  const y = SCENE.strip;
  // Words near an end stay inside the drawing; "centro di percussione", above, is the longest.
  const at = Math.min(SCENE.width - (above ? 74 : 36), Math.max(24, x));
  return (
    <g>
      <path d={above ? `M${x},${y} l-5,-9 h10 z` : `M${x},${y} l-5,9 h10 z`} fill={hue} />
      <text x={at} y={above ? y - 13 : y + 21} textAnchor="middle" fontSize={12.5} className="fill-current">
        {word}
      </text>
    </g>
  );
}

/** The blow from below, and its word on the side where there is room. */
function Blow({ x, word }: { x: number; word: string }) {
  const foot = SCENE.rest + 48;
  const left = x > SCENE.width / 2;
  return (
    <g>
      <path
        d={`M${x},${foot} V${SCENE.rest + 9} m-6,8 l6,-8 l6,8`}
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <text
        x={left ? x - 9 : x + 9}
        y={foot}
        textAnchor={left ? "end" : "start"}
        fontSize={12.5}
        className="fill-current"
      >
        {word}
      </text>
    </g>
  );
}

/**
 * The loose rod `t` seconds after the blow: where it lay (dashed), how it has
 * moved, turned and bent (the bending four times too far), the hand's place on
 * it, the weight, and under it the centre of percussion and the node.
 */
export function SceneView({ rod, t }: { rod: Rod; t: number }) {
  const { t: say } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = useMemo(() => figures(rod), [rod]);
  const scale = (SCENE.right - SCENE.left) / rod.length_m;
  const x = (m: number) => SCENE.left + m * scale;
  const y = (m: number) => SCENE.rest - (joltMS(rod, m) * t + BENT * bendM(rod, m, t)) * scale;
  const line = (from: number, to: number) =>
    Array.from({ length: PIECES + 1 }, (_, k) => {
      const m = Math.min(rod.length_m, from + ((to - from) * k) / PIECES);
      return `${x(m).toFixed(1)},${y(m).toFixed(1)}`;
    }).join(" ");
  const word = (key: string, o?: Record<string, string>) => say(`experiments.sweetspot.scene.${key}`, o) as string;
  const heavy = 10 + 14 * Math.sqrt(Math.min(1, rod.weight_kg / 0.5));
  const lie = { fill: "none", strokeLinecap: "round" } as const;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={say("experiments.sweetspot.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={17} fontSize={12.5} className="fill-current">
        {word("after", { ms: formatNumber(t * 1000, 1, locale) })}
      </text>
      <line
        x1={x(0)}
        y1={SCENE.rest}
        x2={x(rod.length_m)}
        y2={SCENE.rest}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 5"
      />
      <Blow x={x(rod.hit_m)} word={word("blow")} />
      <polyline points={line(0, rod.length_m)} stroke={hue(ROD_HUE)} strokeWidth={9} {...lie} />
      <polyline
        points={line(0, Math.min(HANDLE_M, rod.length_m))}
        stroke="currentColor"
        strokeOpacity={0.55}
        strokeWidth={9}
        {...lie}
      />
      {rod.weight_kg > 0 && (
        <rect
          x={x(rod.weight_at_m) - 7}
          y={y(rod.weight_at_m) - heavy / 2}
          width={14}
          height={heavy}
          rx={3}
          fill="currentColor"
          stroke="var(--bg-surface-2)"
        />
      )}
      <circle
        cx={x(rod.grip_m)}
        cy={y(rod.grip_m)}
        r={7}
        fill={hue(HAND_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2}
      />
      <line x1={x(0)} y1={SCENE.strip} x2={x(rod.length_m)} y2={SCENE.strip} stroke="currentColor" />
      <Mark x={x(rod.grip_m)} word={word("hand")} hue={hue(HAND_HUE)} />
      {shown.percussion_m !== null && (
        <Mark x={x(shown.percussion_m)} word={word("percussion")} hue={hue(JOLT_HUE)} above />
      )}
      <Mark x={x(shown.node_m)} word={word("node")} hue={hue(BUZZ_HUE)} />
    </svg>
  );
}

/** The chart's frame, in its own units; a point every centimetre and a half. */
const CHART = { width: 320, height: 200, left: 34, right: 308, base: 162, top: 40, points: 48 } as const;

/** How fast the grip is thrown and how fast it quivers, for a blow at every place along the rod, and
 *  the blow chosen: each comes down to naught at a place of its own. */
export function HandChart({ rod }: { rod: Rod }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(() => {
    const at = (hit: number): [number, number] => {
      const struck = { ...rod, hit_m: hit };
      return [Math.abs(joltMS(struck, rod.grip_m)), Math.abs(buzzMS(struck, rod.grip_m))];
    };
    const { percussion_m, node_m } = figures(rod);
    // The two places themselves among the points, so that the curves reach the ground there.
    // The last point held to the rod: 0.73 · 48 / 48 is a hair over 0.73, and the port refuses a blow beside it.
    const hits = Array.from({ length: CHART.points + 1 }, (_, k) =>
      Math.min(rod.length_m, (rod.length_m * k) / CHART.points),
    );
    hits.push(node_m, percussion_m ?? node_m);
    hits.sort((a, b) => a - b);
    return { rows: hits.map((hit) => [hit, ...at(hit)] as const), here: at(rod.hit_m) };
  }, [rod]);
  const top = 1.05 * Math.max(1, ...curves.rows.map(([, jolt, buzz]) => Math.max(jolt, buzz)));
  const x = (m: number) => CHART.left + (m / rod.length_m) * (CHART.right - CHART.left);
  const y = (v: number) => CHART.base - (v / top) * (CHART.base - CHART.top);
  const word = (key: string) => t(`experiments.sweetspot.chart.${key}`);
  const step = top > 8 ? 5 : top > 3 ? 2 : 1;
  const lines = [
    { key: "jolt", at: 1, hue: hue(JOLT_HUE), x: CHART.left, dash: undefined },
    { key: "buzz", at: 2, hue: hue(BUZZ_HUE), x: CHART.left + 136, dash: "7 3" },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.sweetspot.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={6} y={14} fontSize={11} className="fill-current">
        {word("axis_speed")}
      </text>
      {lines.map((l) => (
        <g key={l.key}>
          <line x1={l.x} y1={26} x2={l.x + 18} y2={26} stroke={l.hue} strokeWidth={2.5} strokeDasharray={l.dash} />
          <text x={l.x + 23} y={30} fontSize={11} className="fill-current">
            {word(l.key)}
          </text>
        </g>
      ))}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => k * step).map((v) => (
        <text key={v} x={CHART.left - 5} y={y(v) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      <line
        x1={x(rod.hit_m)}
        y1={CHART.top}
        x2={x(rod.hit_m)}
        y2={CHART.base}
        stroke="currentColor"
        strokeDasharray="2 3"
      />
      {lines.map((l) => (
        <g key={l.key}>
          <polyline
            points={curves.rows.map((row) => `${x(row[0]).toFixed(1)},${y(row[l.at]).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={l.hue}
            strokeWidth={2.5}
            strokeDasharray={l.dash}
          />
          <circle cx={x(rod.hit_m)} cy={y(curves.here[l.at - 1])} r={4} fill={l.hue} />
        </g>
      ))}
      {[0, 20, 40, 60].map((cm) => (
        <text key={cm} x={x(cm / 100)} y={CHART.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {cm}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={11} textAnchor="end" className="fill-current">
        {word("axis_hit")}
      </text>
    </svg>
  );
}

/** The trick's drawing: three rods one under the other, the words on the left, units for a metre a second. */
const TRICK = { width: 320, height: 204, left: 112, right: 306, first: 54, row: 64, speed: 5 } as const;

/** A blow on the centre of percussion taken apart: the rod pushed along, the rod turned about its
 *  middle, and both at once, with the grip where it was; each with the grip's speed. */
export function TrickView({ rod }: { rod: Rod }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const struck = { ...rod, hit_m: figures(rod).percussion_m ?? rod.hit_m };
  const push = joltMS(struck, middleM(struck));
  const scale = (TRICK.right - TRICK.left) / rod.length_m;
  const x = (m: number) => TRICK.left + m * scale;
  const rows = [
    { key: "push", v: () => push },
    { key: "turn", v: (m: number) => joltMS(struck, m) - push },
    { key: "both", v: (m: number) => joltMS(struck, m) },
  ];
  const signed = (v: number) => {
    const size = formatNumber(Math.abs(v), 1, locale);
    return `${Math.abs(v) < 0.05 ? "" : v > 0 ? "+" : "−"}${size} m/s`;
  };
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.sweetspot.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, v }, k) => {
        const rest = TRICK.first + k * TRICK.row;
        const y = (m: number) => rest - v(m) * TRICK.speed;
        return (
          <g key={key}>
            <text x={8} y={rest - 4} fontSize={12} className="fill-current">
              {t(`experiments.sweetspot.trick.${key}`)}
            </text>
            <text x={8} y={rest + 12} fontSize={12} fontWeight={700} className="fill-current">
              {signed(v(rod.grip_m))}
            </text>
            <line
              x1={x(0)}
              y1={rest}
              x2={x(rod.length_m)}
              y2={rest}
              stroke="currentColor"
              strokeOpacity={0.6}
              strokeDasharray="4 4"
            />
            <line
              x1={x(0)}
              y1={y(0)}
              x2={x(rod.length_m)}
              y2={y(rod.length_m)}
              stroke={hue(ROD_HUE)}
              strokeWidth={6}
              strokeLinecap="round"
            />
            <circle
              cx={x(rod.grip_m)}
              cy={y(rod.grip_m)}
              r={5}
              fill={hue(HAND_HUE)}
              stroke="var(--bg-surface-2)"
              strokeWidth={1.5}
            />
          </g>
        );
      })}
    </svg>
  );
}
