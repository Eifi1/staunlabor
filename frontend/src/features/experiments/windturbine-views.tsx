/**
 * The drawings of the page on the wheel in the wind: `SceneView`, `PowerChart`, `TrickView`.
 * The page holds the state and the play, `windturbine-sections.tsx` the text below it. Every
 * number drawn is the port's (`simulate/windturbine.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BEST_REST,
  BETZ,
  caughtShare,
  CUT_IN,
  CUT_OUT,
  figures,
  GAP,
  givenShare,
  machineWM2,
  marks,
  radiusShare,
  ratedWM2,
  REACH,
  throughShare,
  windWM2,
  type Wheel,
} from "./simulate/windturbine";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the air of the tube, what is caught, the reference machine. */
const AIR_HUE = 0;
const CAUGHT_HUE = 1;
const MACHINE_HUE = 2;
/** Words that may lie on a line keep the frame's colour round them. */
const ON_LINE = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;

/** The scene in its own units: the wheel's middle and radius, the ground, the rows under it, the bar. */
const SCENE = {
  width: 560,
  height: 352,
  cx: 280,
  cy: 124,
  r: 50,
  ground: 246,
  bar: 306,
  left: 20,
  right: 540,
} as const;
/** The air's rows: in the tube, shares of its radius; round it, steps of its radius squared. */
const INNER = [-0.8, -0.3, 0.3, 0.8] as const;
const OUTER = { rows: 5, step: 1.1, most: 2.32 } as const;
/** How far the wheel turns, radians, for each of its radii the free wind goes. */
const TURN = 0.8;

const px = (x: number) => SCENE.cx + x * SCENE.r;
const py = (y: number) => SCENE.cy + y * SCENE.r;

/** The tube's outline: along its upper edge, back along its lower one. */
function tubePath(rest: number): string {
  const xs = Array.from({ length: 57 }, (_, i) => -REACH + (i * 2 * REACH) / 56);
  const edge = (side: number) => xs.map((x) => `${px(x).toFixed(1)},${py(side * radiusShare(rest, x)).toFixed(1)}`);
  return `M${edge(-1).join(" L")} L${edge(1).reverse().join(" L")} Z`;
}

/** The air as dots, each let go at the left as long after the last as its neighbours: in the
 *  tube they crowd where they slow down, outside they keep the wind's pace and make room. */
function Air({ rest, way }: { rest: number; way: number }) {
  const hue = useChartHue();
  const shift = (way / GAP) % 1;
  const outside = Array.from({ length: OUTER.rows }, (_, k) => (k + 1) * OUTER.step);
  return (
    <g aria-hidden>
      {marks(rest, shift).flatMap((x, i) =>
        INNER.map((row) => (
          <circle key={`${i}:${row}`} cx={px(x)} cy={py(row * radiusShare(rest, x))} r={2.2} fill={hue(AIR_HUE)} />
        )),
      )}
      {marks(1, shift).flatMap((x, i) => {
        const pushed = radiusShare(rest, x) ** 2;
        return outside.flatMap((more) => {
          const y = Math.sqrt(pushed + more);
          if (y > OUTER.most) return [];
          return [-1, 1].map((side) => (
            <circle
              key={`${i}:${side * more}`}
              cx={px(x)}
              cy={py(side * y)}
              r={1.8}
              className="fill-current"
              fillOpacity={0.45}
            />
          ));
        });
      })}
    </g>
  );
}

/** The wheel from the side on its tower: three blades going round, seen edge on. */
function Turbine({ turn }: { turn: number }) {
  const { cx, cy, r, ground } = SCENE;
  return (
    <g stroke="currentColor" strokeLinecap="round" aria-hidden>
      <line x1={0} y1={ground} x2={SCENE.width} y2={ground} strokeWidth={2} />
      <line x1={cx + 12} y1={cy + 3} x2={cx + 12} y2={ground} strokeWidth={5} />
      <line x1={cx + 3} y1={cy} x2={cx + 22} y2={cy} strokeWidth={9} />
      <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} strokeWidth={1} strokeDasharray="3 3" />
      {[0, 1, 2].map((k) => (
        <line key={k} x1={cx} y1={cy} x2={cx} y2={cy - r * Math.cos(turn + (k * 2 * Math.PI) / 3)} strokeWidth={4.5} />
      ))}
    </g>
  );
}

/** The wind through the wheel's circle shared out: caught, still moving behind, gone round. */
function ShareBar({ caught, left, round }: { caught: number; left: number; round: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const wide = SCENE.right - SCENE.left;
  const best = SCENE.left + BETZ * wide;
  const percent = (v: number) => `${formatNumber(100 * v, 1, locale)} %`;
  const parts = [
    { key: "caught", share: caught, from: 0, fill: hue(CAUGHT_HUE), opacity: 0.9 },
    { key: "left", share: left, from: caught, fill: hue(AIR_HUE), opacity: 0.7 },
    { key: "round", share: round, from: caught + left, fill: "currentColor", opacity: 0.35 },
  ];
  return (
    <g>
      {parts.map(({ key, share, from, fill, opacity }, k) => (
        <g key={key}>
          <rect
            x={SCENE.left + from * wide}
            y={SCENE.bar}
            width={share * wide}
            height={16}
            fill={fill}
            opacity={opacity}
          />
          <rect x={SCENE.left + k * 180} y={SCENE.bar + 27} width={11} height={11} fill={fill} opacity={opacity} />
          <text x={SCENE.left + 16 + k * 180} y={SCENE.bar + 38} fontSize={14} className="fill-current">
            {`${t(`experiments.windturbine.play.share.${key}`)} ${percent(share)}`}
          </text>
        </g>
      ))}
      <line x1={best} y1={SCENE.bar - 4} x2={best} y2={SCENE.bar + 20} stroke="currentColor" strokeWidth={2} />
      <text x={best} y={SCENE.bar - 7} fontSize={14} textAnchor="middle" className="fill-current">
        {`${t("experiments.windturbine.play.share.most")} ${percent(BETZ)}`}
      </text>
    </g>
  );
}

/**
 * The wheel from the side in the wind that blows from the left: the tube of air that goes
 * through it, wider where it is slower, the air outside making room, the speeds ahead, at the
 * wheel and behind, and the wind through the circle shared out as a bar.
 */
export function SceneView({ wheel, way }: { wheel: Wheel; way: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(wheel);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.windturbine.play.${key}`, o);
  const places = [
    { key: "ahead", x: 14, anchor: "start", speed: wheel.wind_m_s },
    { key: "at_wheel", x: SCENE.cx, anchor: "middle", speed: shown.wheel_m_s },
    { key: "behind", x: SCENE.width - 14, anchor: "end", speed: shown.behind_m_s },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.windturbine.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={tubePath(wheel.rest)} fill={hue(AIR_HUE)} fillOpacity={0.14} stroke={hue(AIR_HUE)} strokeWidth={1.5} />
      <Air rest={wheel.rest} way={way} />
      <Turbine turn={way * TURN} />
      {places.map(({ key, x, anchor, speed }) => (
        <g key={key}>
          <text x={x} y={263} textAnchor={anchor} fontSize={14} className="fill-current">
            {p(key, { m: formatNumber(wheel.diameter_m, 0, locale) })}
          </text>
          <text x={x} y={280} textAnchor={anchor} fontSize={14} fontWeight={700} className="fill-current">
            {`${formatNumber(speed, 1, locale)} m/s`}
          </text>
        </g>
      ))}
      <ShareBar caught={shown.caught_share} left={shown.left_share} round={shown.round_share} />
    </svg>
  );
}

/** The chart's frame, in its own units; the strongest wind and the most power it shows. */
const CHART = { width: 320, height: 200, left: 36, right: 310, base: 160, top: 26, wind: 30, most: 1000 } as const;

/** The power through a square metre over the wind: in the wind, the most a wheel can take of it, and
 *  the reference machine's current; dots for this wind, the braking set and the machine. */
export function PowerChart({ wheel }: { wheel: Wheel }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const word = (key: string) => t(`experiments.windturbine.chart.${key}`);
  const x = (v: number) => CHART.left + (Math.min(v, CHART.wind) / CHART.wind) * (CHART.right - CHART.left);
  const y = (w: number) => CHART.base - (w / CHART.most) * (CHART.base - CHART.top);
  const cube = (share: number) => {
    const end = (CHART.most / (share * windWM2(1))) ** (1 / 3);
    return Array.from({ length: 41 }, (_, i) => (i / 40) * end)
      .map((v) => `${x(v).toFixed(1)},${y(share * windWM2(v)).toFixed(1)}`)
      .join(" ");
  };
  const winds = Array.from({ length: 89 }, (_, i) => CUT_IN + i * 0.25);
  const machine = [
    `${x(0)},${y(0)}`,
    `${x(CUT_IN)},${y(0)}`,
    ...winds.map((v) => `${x(v).toFixed(1)},${y(machineWM2(v)).toFixed(1)}`),
    `${x(CUT_OUT)},${y(0)}`,
    `${x(CHART.wind)},${y(0)}`,
  ].join(" ");
  const caught = caughtShare(wheel.rest) * windWM2(wheel.wind_m_s);
  const here = x(wheel.wind_m_s);
  const label = { fontSize: 11, className: "fill-current" } as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.windturbine.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {/* From below the two curves' words, which it would otherwise run through. */}
      <line x1={here} y1={CHART.top + 16} x2={here} y2={CHART.base} stroke="currentColor" strokeDasharray="2 3" />
      <polyline points={cube(1)} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <polyline points={cube(BETZ)} fill="none" stroke={hue(CAUGHT_HUE)} strokeWidth={1.5} strokeDasharray="5 3" />
      <polyline points={machine} fill="none" stroke={hue(MACHINE_HUE)} strokeWidth={2} />
      <circle cx={here} cy={y(machineWM2(wheel.wind_m_s))} r={3.6} fill={hue(MACHINE_HUE)} />
      {caught <= CHART.most && <circle cx={here} cy={y(caught)} r={4} fill={hue(CAUGHT_HUE)} />}
      <text x={138} y={CHART.top + 10} textAnchor="end" {...ON_LINE} {...label}>
        {word("wind_line")}
      </text>
      <text x={170} y={CHART.top + 10} {...ON_LINE} {...label}>
        {word("best_line")}
      </text>
      <text x={CHART.right} y={y(ratedWM2()) - 6} textAnchor="end" {...ON_LINE} {...label}>
        {word("machine_line")}
      </text>
      {[0, 5, 10, 15, 20, 25, 30].map((v) => (
        <text key={v} x={x(v)} y={CHART.base + 14} textAnchor="middle" {...label}>
          {v}
        </text>
      ))}
      <text x={CHART.left - 4} y={CHART.top + 4} textAnchor="end" {...label}>
        {formatNumber(CHART.most, 0, locale)}
      </text>
      <text x={CHART.right} y={CHART.height - 8} textAnchor="end" {...label}>
        {word("axis_wind")}
      </text>
      <text x={6} y={13} {...label}>
        {word("axis_power")}
      </text>
    </svg>
  );
}

/** The trick's frame, in its own units. */
const TRICK = { width: 320, height: 238, left: 40, right: 300, base: 150, top: 16 } as const;

/** Why there is a best braking: the air that comes through grows with what is left of the wind behind,
 *  what it gives up shrinks, and the wheel catches the two multiplied, most with a third left. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const word = (key: string) => t(`experiments.windturbine.trick.${key}`);
  const percent = (v: number, digits = 0) => `${formatNumber(100 * v, digits, locale)} %`;
  const x = (rest: number) => TRICK.left + rest * (TRICK.right - TRICK.left);
  const y = (share: number) => TRICK.base - share * (TRICK.base - TRICK.top);
  const curves = [
    { key: "through", share: throughShare, stroke: hue(AIR_HUE), width: 1.8, dash: undefined },
    { key: "given", share: givenShare, stroke: "currentColor", width: 1.8, dash: "5 3" },
    { key: "caught", share: caughtShare, stroke: hue(CAUGHT_HUE), width: 3, dash: undefined },
  ];
  const label = { fontSize: 11, className: "fill-current" } as const;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.windturbine.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      {curves.map(({ key, share, stroke, width, dash }, k) => {
        const points = Array.from({ length: 51 }, (_, i) => i / 50);
        const row = 198 + k * 15;
        return (
          <g key={key}>
            <polyline
              points={points.map((r) => `${x(r).toFixed(1)},${y(share(r)).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={stroke}
              strokeWidth={width}
              strokeDasharray={dash}
            />
            <line
              x1={10}
              y1={row - 4}
              x2={30}
              y2={row - 4}
              stroke={stroke}
              strokeWidth={width}
              strokeDasharray={dash}
            />
            <text x={36} y={row} {...label}>
              {word(key)}
            </text>
          </g>
        );
      })}
      <circle cx={x(BEST_REST)} cy={y(BETZ)} r={5.5} fill="none" stroke={hue(CAUGHT_HUE)} strokeWidth={2} />
      <text x={x(BEST_REST)} y={y(BETZ) + 20} textAnchor="middle" fontWeight={700} {...label}>
        {percent(BETZ, 1)}
      </text>
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={TRICK.left - 4} y={y(share) + 4} textAnchor="end" {...label}>
          {percent(share)}
        </text>
      ))}
      {[0, 0.25, 0.5, 0.75, 1].map((rest) => (
        <text key={rest} x={x(rest)} y={TRICK.base + 17} textAnchor="middle" {...label}>
          {percent(rest)}
        </text>
      ))}
      <text x={TRICK.right + 14} y={TRICK.base + 31} textAnchor="end" {...label}>
        {word("axis")}
      </text>
    </svg>
  );
}
