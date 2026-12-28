/**
 * The drawings of the page of the wall that is suddenly gone: `SceneView`, `GaugeChart` and `TrickView`.
 *
 * Apart from `dambreak-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `dambreak-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/dambreak.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { depthAt, FIELD_M, moment, type DamFigures, type Moment, type Setup } from "./simulate/dambreak";
import { STAGE, VIEW_FRAME } from "./stage";

const WATER_HUE = 0;
const PLACE_HUE = 1;
const WALL_HUE = 2;
const GROUND = "rgb(128,116,104)";
const WALL = "rgb(150,150,156)";
const POLE = { light: "rgb(244,244,240)", red: "rgb(200,62,52)" } as const;

/** How many times as high as wide everything is drawn. */
const HIGHER = 4;
/** The scene in its own units: from half the field in the lake to all of it below the wall, and the ground's height. */
const VIEW = { width: 360, height: 214, left: 8, right: 352, ground: 174 } as const;
const PER_M = (VIEW.right - VIEW.left) / (1.5 * FIELD_M);
const UP_PER_M = HIGHER * PER_M;
/** The pole: its height, m, and its marks. */
const MARKS_M = [0, 5, 10, 15, 20] as const;
const MARK_M = 5;

const xOf = (m: number) => VIEW.left + PER_M * (m + FIELD_M / 2);
const yOf = (m: number) => VIEW.ground - UP_PER_M * m;

/** Places from one to another, closer together towards the far end, where the tip is steep. */
const places = (from: number, to: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) => to - (to - from) * (1 - i / count) ** 2);

/** The water's surface from the lake's far edge to the front, as places and depths, m. */
function surface(setup: Setup, t: number, at: Moment): { x: number; depth: number }[] {
  const line = [
    { x: -FIELD_M / 2, depth: setup.depth_m },
    ...places(at.dip_m, at.join_m, 40).map((x) => ({ x, depth: depthAt(setup, x, t) })),
  ];
  if (at.front_m > at.join_m) {
    line.push(...places(at.join_m, at.front_m, 24).map((x) => ({ x, depth: depthAt(setup, x, t) })));
  }
  return line;
}

const drawn = (line: readonly { x: number; depth: number }[]) =>
  line.map(({ x, depth }) => `${xOf(x).toFixed(1)},${yOf(depth).toFixed(1)}`).join(" ");

/** The wall: whole before the break, afterwards only its outline and the lake's old surface. */
function Wall({ setup, dip, gone }: { setup: Setup; dip: number; gone: boolean }) {
  const top = yOf(1.06 * setup.depth_m);
  const wall = { x: xOf(0), y: top, width: 7, height: VIEW.ground - top };
  if (!gone) return <rect {...wall} fill={WALL} stroke="currentColor" />;
  const level = yOf(setup.depth_m);
  return (
    <g fill="none" stroke="currentColor" strokeOpacity={0.6} strokeDasharray="4 3">
      <rect {...wall} />
      <line x1={xOf(dip)} y1={level} x2={xOf(0)} y2={level} />
    </g>
  );
}

/** The measuring pole, red and white, five metres a mark. */
function Pole({ place }: { place: number }) {
  return (
    <g stroke="rgb(60,60,60)" strokeWidth={0.5}>
      {MARKS_M.map((m, i) => (
        <rect
          key={m}
          x={xOf(place) - 2.5}
          y={yOf(m + MARK_M)}
          width={5}
          height={UP_PER_M * MARK_M}
          fill={i % 2 ? POLE.light : POLE.red}
        />
      ))}
    </g>
  );
}

/** A small arrowhead that points down at a place on the water. */
function Pointer({ x, y }: { x: number; y: number }) {
  return <polygon points={`${x},${y} ${x - 5},${y - 8} ${x + 5},${y - 8}`} fill="currentColor" />;
}

/** The lake, the wall or its outline, the water running out, the pole, and what the ground's drag has kept back. */
export function SceneView({ setup, t: time, at, shown }: { setup: Setup; t: number; at: Moment; shown: DamFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, value: number) =>
    t(`experiments.dambreak.scene.${key}`, { value: formatNumber(value, 1, locale) });
  const gone = time > 0;
  const smooth = { ...setup, drag: 0 };
  const water = gone
    ? drawn(surface(setup, time, at))
    : drawn([
        { x: -FIELD_M / 2, depth: setup.depth_m },
        { x: 0, depth: setup.depth_m },
      ]);
  const end = xOf(at.front_m).toFixed(1);
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.dambreak.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${VIEW.left},${VIEW.ground} ${water} ${end},${VIEW.ground}`}
        fill={hue(WATER_HUE)}
        fillOpacity={0.4}
      />
      <polyline points={water} fill="none" stroke={hue(WATER_HUE)} strokeWidth={2} />
      <rect x={VIEW.left} y={VIEW.ground} width={VIEW.right - VIEW.left} height={4} fill={GROUND} />
      <Wall setup={setup} dip={at.dip_m} gone={gone} />
      {gone && setup.drag > 0 && (
        <polyline
          points={drawn(places(at.join_m, at.ideal_front_m, 24).map((x) => ({ x, depth: depthAt(smooth, x, time) })))}
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      )}
      <Pole place={setup.place_m} />
      {gone && (
        <>
          <circle cx={xOf(0)} cy={yOf(shown.wall_depth_m)} r={4} fill={hue(WALL_HUE)} stroke="currentColor" />
          <Pointer x={xOf(at.dip_m)} y={yOf(setup.depth_m) - 5} />
          <Pointer x={xOf(at.front_m)} y={VIEW.ground - 10} />
          <g fontSize={13} className="fill-current">
            <text x={10} y={18}>
              {w("dip", shown.wave_m_s)}
            </text>
            <text x={350} y={18} textAnchor="end">
              {w("front", at.front_m_s)}
            </text>
            <text x={10} y={36}>
              {w("wall", shown.wall_depth_m)}
            </text>
            <text x={350} y={36} textAnchor="end">
              {w("pole", at.place_depth_m)}
            </text>
          </g>
        </>
      )}
      <g fontSize={12} className="fill-current" textAnchor="middle">
        {[-100, 0, 100, 200, 300].map((m) => (
          <text key={m} x={xOf(m)} y={VIEW.ground + 18}>
            {formatNumber(m, 0, locale)}
          </text>
        ))}
        <text x={VIEW.width / 2} y={VIEW.height - 6}>
          {t("experiments.dambreak.scene.axis")}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 250, left: 40, right: 346, top: 56, foot: 202 } as const;
/** How many points a gauge's line has over the whole run. */
const READINGS = 120;

/** The depth where the wall stood and at the pole, from the break up to now, as two gauges would have written it down. */
export function GaugeChart({ setup, t: time, shown }: { setup: Setup; t: number; shown: DamFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.dambreak.chart.${key}`);
  const across = (s: number) => CHART.left + ((CHART.right - CHART.left) * s) / shown.end_s;
  const down = (m: number) => CHART.foot - ((CHART.foot - CHART.top) * m) / setup.depth_m;
  const times = Array.from({ length: READINGS }, (_, i) => (time * (i + 1)) / READINGS);
  const step = shown.end_s > 12 ? 5 : 2;
  const seconds = Array.from({ length: Math.floor(shown.end_s / step) + 1 }, (_, i) => i * step);
  const gauges = [
    { key: "wall", x: 0, hue: hue(WALL_HUE), y: 20 },
    { key: "pole", x: setup.place_m, hue: hue(PLACE_HUE), y: 39 },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.dambreak.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        {[0, 0.5, 1].map((share) => (
          <g key={share}>
            <line
              x1={CHART.left}
              y1={down(share * setup.depth_m)}
              x2={CHART.right}
              y2={down(share * setup.depth_m)}
              stroke="currentColor"
              strokeOpacity={share === 0 ? 1 : 0.2}
            />
            <text x={CHART.left - 6} y={down(share * setup.depth_m) + 4} textAnchor="end">
              {formatNumber(share * setup.depth_m, 1, locale)}
            </text>
          </g>
        ))}
        {seconds.map((s) => (
          <g key={s}>
            <line x1={across(s)} y1={CHART.foot} x2={across(s)} y2={CHART.foot + 5} stroke="currentColor" />
            <text x={across(s)} y={CHART.foot + 19} textAnchor="middle">
              {formatNumber(s, 0, locale)}
            </text>
          </g>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 9} textAnchor="middle">
          {w("axis")}
        </text>
      </g>
      {gauges.map((gauge) => (
        <g key={gauge.key}>
          <line x1={12} y1={gauge.y - 4} x2={34} y2={gauge.y - 4} stroke={gauge.hue} strokeWidth={2.5} />
          <text x={41} y={gauge.y} fontSize={13} className="fill-current">
            {w(gauge.key)}
          </text>
          {time > 0 && (
            <>
              <polyline
                points={times
                  .map((s) => `${across(s).toFixed(1)},${down(depthAt(setup, gauge.x, s)).toFixed(1)}`)
                  .join(" ")}
                fill="none"
                stroke={gauge.hue}
                strokeWidth={2.5}
              />
              <circle
                cx={across(time)}
                cy={down(depthAt(setup, gauge.x, time))}
                r={4.5}
                fill={gauge.hue}
                stroke="currentColor"
              />
            </>
          )}
        </g>
      ))}
    </svg>
  );
}

/** The trick's picture: the water without friction at three moments, and its heights and widths in the drawing's own units. */
const MOMENTS_S = [3, 6, 9] as const;
const TRICK = { width: 360, height: 196, left: 10, wall: 144, ground: 152, perM: 0.8, upPerM: 5.5 } as const;

/** The water at three moments, one over the other: every curve goes through the same point, where the wall stood. */
export function TrickView({ depth_m }: { depth_m: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const setup: Setup = { depth_m, drag: 0, place_m: 150 };
  const after = (s: number) => t("experiments.dambreak.trick.after", { value: formatNumber(s, 0, locale) });
  const x = (m: number) => TRICK.wall + TRICK.perM * m;
  const y = (m: number) => TRICK.ground - TRICK.upPerM * m;
  const level = y(depth_m);
  const wall = y((4 / 9) * depth_m);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.dambreak.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.ground} x2={350} y2={TRICK.ground} stroke={GROUND} strokeWidth={3} />
      <line x1={TRICK.left} y1={wall} x2={TRICK.wall} y2={wall} stroke="currentColor" strokeDasharray="4 3" />
      {MOMENTS_S.map((s, i) => {
        const at = moment(setup, s);
        const line = [
          { place: (TRICK.left - TRICK.wall) / TRICK.perM, depth: depth_m },
          ...places(at.dip_m, at.front_m, 40).map((place) => ({ place, depth: depthAt(setup, place, s) })),
        ];
        return (
          <g key={s}>
            <polyline
              points={line.map((p) => `${x(p.place).toFixed(1)},${y(p.depth).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={hue(WATER_HUE)}
              strokeOpacity={1 - 0.25 * i}
              strokeWidth={2.5}
            />
            <g fontSize={13} className="fill-current" textAnchor="middle">
              <text x={x(at.dip_m)} y={level - 9}>
                {after(s)}
              </text>
              <text x={x(at.front_m)} y={TRICK.ground + 18}>
                {after(s)}
              </text>
            </g>
          </g>
        );
      })}
      <circle cx={TRICK.wall} cy={wall} r={5} fill={hue(WALL_HUE)} stroke="currentColor" />
      <g fontSize={13} className="fill-current">
        <text x={TRICK.left + 2} y={wall + 17}>
          {t("experiments.dambreak.trick.depth", { value: formatNumber((4 / 9) * depth_m, 1, locale) })}
        </text>
        <text x={TRICK.wall} y={TRICK.ground + 36} textAnchor="middle">
          {t("experiments.dambreak.trick.wall")}
        </text>
      </g>
    </svg>
  );
}
