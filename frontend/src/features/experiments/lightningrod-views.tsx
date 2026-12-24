/**
 * The drawings of the lightning rod's page: `SceneView`, `ShareChart`.
 *
 * Apart from `lightningrod-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `lightningrod-sections.tsx` the text below it, and this file the drawings.
 * Every place drawn is the port's (`simulate/lightningrod.ts`); only the
 * leader's zigzag above the ball is made up.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  CLASSES,
  HALF_M,
  RADIUS_M,
  figures,
  rest,
  rodPlaces,
  type LightningFigures,
  type Setup,
} from "./simulate/lightningrod";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's blue for what the ball cannot reach, orange for the lightning, red for the roof it does reach. */
const SHADOW_HUE = 2;
const FLASH_HUE = 3;
const OPEN_HUE = 4;

/** The scene: 60 m to either side and 100 m up at four units a metre, and the ground's band under it. */
const SCENE = { side: 60, up: 100, scale: 4, band: 30 };
const WIDTH = 2 * SCENE.side * SCENE.scale;
const GROUND_Y = SCENE.up * SCENE.scale;
/** How finely the ball is rolled for the shadow, and how finely its edge is drawn, m. */
const ROLL_M = 0.5;
const EDGE_M = 1;
/** The leader's zigzag: a bend every so many metres, and how far aside each is, m. */
const BEND_M = 7;
const BENDS = [0, 1.6, -1.1, 2.3, 0.4, -1.9, 1.2, -0.6, 2, -1.5];

const px = (x: number) => (x + SCENE.side) * SCENE.scale;
const py = (y: number) => GROUND_Y - y * SCENE.scale;
const point = (x: number, y: number) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`;

/** The upper edge of all the ball never enters, rolled from far left to far right. */
function shadowEdge(s: Setup): string {
  const r = s.radius_m;
  const from = -SCENE.side - r;
  const balls = Array.from({ length: Math.round((-2 * from) / ROLL_M) + 1 }, (_, k) => {
    const x = from + k * ROLL_M;
    return { x, head: rest(s, x).head_m };
  });
  const edge = Array.from({ length: (2 * SCENE.side) / EDGE_M + 1 }, (_, k) => {
    const x = -SCENE.side + k * EDGE_M;
    const lowest = balls.reduce((low, ball) => {
      const aside = Math.abs(ball.x - x);
      return aside < r ? Math.min(low, ball.head - Math.sqrt(r ** 2 - aside ** 2)) : low;
    }, SCENE.up);
    return point(x, Math.max(0, lowest));
  });
  return [point(-SCENE.side, 0), ...edge, point(SCENE.side, 0)].join(" ");
}

/** The space the ball cannot reach, the house, its rods, and in red the roof the ball touches. */
function House({ setup, open }: { setup: Setup; open: [number, number][] }) {
  const hue = useChartHue();
  const { radius_m, rods, rod_m, house_m } = setup;
  // Not while the ball rolls: the shadow does not ask where the leader is.
  const shadow = useMemo(
    () => shadowEdge({ radius_m, rods, rod_m, house_m, leader_m: 0 }),
    [radius_m, rods, rod_m, house_m],
  );
  return (
    <g>
      <polygon points={shadow} fill={hue(SHADOW_HUE)} fillOpacity={0.28} data-shadow />
      <rect
        x={px(-HALF_M)}
        y={py(house_m)}
        width={2 * HALF_M * SCENE.scale}
        height={house_m * SCENE.scale}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {rodPlaces(rods).map((x) => (
        <line
          key={x}
          x1={px(x)}
          y1={py(house_m)}
          x2={px(x)}
          y2={py(house_m + rod_m)}
          stroke="currentColor"
          strokeWidth={3}
          data-rod
        />
      ))}
      {open.map(([a, b]) => (
        <line
          key={a}
          x1={px(a)}
          y1={py(house_m)}
          x2={px(b)}
          y2={py(house_m)}
          stroke={hue(OPEN_HUE)}
          strokeWidth={7}
          strokeLinecap="round"
          data-open
        />
      ))}
    </g>
  );
}

/** The leader down to its head, the ball round the head, and the last jump to what the ball touches. */
function Leader({ setup, shown }: { setup: Setup; shown: LightningFigures }) {
  const hue = useChartHue();
  const { head_m, x_m, y_m } = shown.rest;
  const x = setup.leader_m;
  const count = Math.max(1, Math.ceil((SCENE.up - head_m) / BEND_M));
  const way = Array.from({ length: count + 1 }, (_, k) => {
    const y = Math.min(SCENE.up, head_m + k * BEND_M);
    return point(x + BENDS[k % BENDS.length], y);
  });
  return (
    <g>
      <circle
        cx={px(x)}
        cy={py(head_m)}
        r={setup.radius_m * SCENE.scale}
        fill={hue(FLASH_HUE)}
        fillOpacity={0.07}
        stroke="currentColor"
        strokeDasharray="6 4"
      />
      <polyline points={way.join(" ")} fill="none" stroke={hue(FLASH_HUE)} strokeWidth={2.5} strokeLinejoin="bevel" />
      <line x1={px(x)} y1={py(head_m)} x2={px(x_m)} y2={py(y_m)} stroke={hue(FLASH_HUE)} strokeWidth={4} data-jump />
      <circle cx={px(x)} cy={py(head_m)} r={5} fill={hue(FLASH_HUE)} stroke="currentColor" />
      <circle cx={px(x_m)} cy={py(y_m)} r={6} fill="none" stroke={hue(FLASH_HUE)} strokeWidth={3} />
    </g>
  );
}

/**
 * The house from the side with its rods, the leader coming down and round its
 * head the ball as large as the last jump; tinted what the ball never enters.
 */
export function SceneView({ setup, shown }: { setup: Setup; shown: LightningFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const text = GROUND_Y + 20;
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${GROUND_Y + SCENE.band}`}
      role="img"
      aria-label={t("experiments.lightningrod.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <House setup={setup} open={shown.open_roof} />
      <Leader setup={setup} shown={shown} />
      {/* The ground stands before the ball: it touches the line and goes no deeper. */}
      <rect x={0} y={GROUND_Y} width={WIDTH} height={SCENE.band} fill="var(--bg-surface-2)" />
      <line x1={0} y1={GROUND_Y} x2={WIDTH} y2={GROUND_Y} stroke="currentColor" strokeWidth={2} />
      <path
        d={`M12,${text - 9} v8 M12,${text - 5} h${10 * SCENE.scale} m0,-4 v8`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={18 + 10 * SCENE.scale} y={text} fontSize={14} className="fill-current">
        10 m
      </text>
      <text x={WIDTH - 12} y={text} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.lightningrod.scene.radius", { r: formatNumber(setup.radius_m, 0, locale) })}
      </text>
    </svg>
  );
}

/** The chart in its own units, and the tops its axis can have, per cent: the first the curve stays under. */
const CHART = { width: 320, height: 186, left: 34, right: 308, top: 32, base: 154 };
const TOPS = [20, 40, 100];

/**
 * How many of the leaders that come to the house or its rods come to the roof,
 * over the striking distance: with the rods set, the four levels marked.
 */
export function ShareChart({ setup, shown }: { setup: Setup; shown: LightningFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [low, high] = RADIUS_M;
  const radii = Array.from({ length: 81 }, (_, k) => low + (k * (high - low)) / 80);
  const shares = radii.map((radius_m) => 100 * figures({ ...setup, radius_m }).roof_share);
  const top = TOPS.find((value) => Math.max(...shares) <= value) ?? 100;
  const x = (r: number) => CHART.left + ((r - low) / (high - low)) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - (share / top) * (CHART.base - CHART.top);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lightningrod.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 1, 2, 3, 4].map((k) => (
        <g key={k}>
          <line
            x1={CHART.left}
            y1={y((k * top) / 4)}
            x2={CHART.right}
            y2={y((k * top) / 4)}
            stroke="currentColor"
            strokeOpacity={k === 0 ? 0.9 : 0.2}
          />
          <text x={CHART.left - 4} y={y((k * top) / 4) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {formatNumber((k * top) / 4, 0, locale)}
          </text>
        </g>
      ))}
      {CLASSES.map(([name, radius]) => (
        <g key={name}>
          <line
            x1={x(radius)}
            y1={CHART.top}
            x2={x(radius)}
            y2={CHART.base + 3}
            stroke="currentColor"
            strokeOpacity={0.5}
            strokeDasharray="2 3"
          />
          <text x={x(radius)} y={CHART.top - 5} fontSize={9} textAnchor="middle" className="fill-current">
            {name}
          </text>
          <text x={x(radius)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
            {radius}
          </text>
        </g>
      ))}
      <polyline
        points={shares.map((share, k) => `${x(radii[k]).toFixed(1)},${y(share).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(OPEN_HUE)}
        strokeWidth={2.2}
      />
      <circle
        cx={x(setup.radius_m)}
        cy={y(100 * shown.roof_share)}
        r={4.5}
        fill={hue(FLASH_HUE)}
        stroke="currentColor"
      />
      <text x={6} y={12} fontSize={9} className="fill-current">
        {t("experiments.lightningrod.chart.axis")}
      </text>
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.lightningrod.chart.across")}
      </text>
    </svg>
  );
}
