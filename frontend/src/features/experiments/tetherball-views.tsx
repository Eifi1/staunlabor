/**
 * The drawings of the page of the cord that winds up: `PairView`, `SpeedChart`, `AngleView`.
 *
 * Apart from `tetherball-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `tetherball-sections.tsx` the text below it. Every number drawn is the port's (`simulate/tetherball.ts`); only
 * `AngleView` is a sketch, its slant far larger than the real one, as its caption says.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { cordAt, figures, place, WAYS, type Setup, type TetherballFigures, type Way } from "./simulate/tetherball";
import { STAGE, VIEW_FRAME } from "./stage";

const HUES: Record<Way, number> = { tube: 4, pole: 2 };

/** The scene: each ball's half, the middle's height, the whole cord's drawn length, the lines of words. */
const SCENE = { width: 640, height: 336, half: 320, cy: 172, cord: 120, title: 26, foot: 324 };
/** The ball's drawn radius, the least radius a pole is drawn with, the arrow's length at the first speed. */
const BALL_R = 9;
const POLE_R = 2.5;
const ARROW = 26;
/** How much of a turn the trail behind a ball shows, and through how many points. */
const TRAIL = { turn: 0.8, points: 48 };

function Arrowhead({ id, fill }: { id: string; fill: string }) {
  return (
    <marker id={id} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={4.5} markerHeight={4.5} orient="auto">
      <path d="M0,0 L8,4 L0,8 Z" fill={fill} />
    </marker>
  );
}

/** One ball from above, `seconds` after the start: the tube or the pole, the cord, the trail, the speed as an arrow. */
function Half({ setup, shown, seconds, way }: { setup: Setup; shown: TetherballFigures; seconds: number; way: Way }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const colour = useChartHue()(HUES[way]);
  const cx = SCENE.half * (WAYS.indexOf(way) + 0.5);
  const scale = SCENE.cord / setup.cord_m;
  const x = (m: number) => cx + m * scale;
  const y = (m: number) => SCENE.cy - m * scale;
  const now = Math.min(seconds, shown.end_s);
  const at = place(setup, way, cordAt(setup, now));
  const { speed_m_s, turns_s } = shown[way];
  const back = Math.min(now, TRAIL.turn / turns_s);
  const trail = Array.from({ length: TRAIL.points + 1 }, (_, i) => {
    const was = place(setup, way, cordAt(setup, now - (back * i) / TRAIL.points));
    return `${x(was.x).toFixed(1)},${y(was.y).toFixed(1)}`;
  });
  const long = (ARROW * speed_m_s) / setup.speed_m_s + BALL_R;
  const poleR = Math.max(POLE_R, setup.pole_m * scale);
  return (
    <g>
      <text x={cx} y={SCENE.title} fontSize={20} textAnchor="middle" className="fill-current">
        {t(`experiments.tetherball.names.${way}`)}
      </text>
      <circle
        cx={cx}
        cy={SCENE.cy}
        r={SCENE.cord}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="4 5"
      />
      <polyline points={trail.join(" ")} fill="none" stroke={colour} strokeOpacity={0.45} strokeWidth={3} />
      {way === "pole" ? (
        <circle cx={cx} cy={SCENE.cy} r={poleR} className="fill-current" stroke={colour} strokeWidth={2} />
      ) : (
        <circle cx={cx} cy={SCENE.cy} r={6} fill="none" stroke="currentColor" strokeWidth={2.5} />
      )}
      <line x1={x(at.foot_x)} y1={y(at.foot_y)} x2={x(at.x)} y2={y(at.y)} stroke="currentColor" strokeWidth={2} />
      <line
        x1={x(at.x)}
        y1={y(at.y)}
        x2={x(at.x) + long * at.along_x}
        y2={y(at.y) - long * at.along_y}
        stroke={colour}
        strokeWidth={4}
        markerEnd={`url(#tetherball-${way})`}
      />
      <circle cx={x(at.x)} cy={y(at.y)} r={BALL_R} fill={colour} />
      <text x={cx} y={SCENE.foot} fontSize={20} fontWeight={600} textAnchor="middle" className="fill-current">
        {`${formatNumber(speed_m_s, 1, locale)} m/s`}
      </text>
    </g>
  );
}

/** Both balls from above, `seconds` after the start, on cords equally long: through the tube, round the pole. */
export function PairView({ setup, shown, seconds }: { setup: Setup; shown: TetherballFigures; seconds: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.tetherball.view_pair")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        {WAYS.map((way) => (
          <Arrowhead key={way} id={`tetherball-${way}`} fill={hue(HUES[way])} />
        ))}
      </defs>
      {WAYS.map((way) => (
        <Half key={way} setup={setup} shown={shown} seconds={seconds} way={way} />
      ))}
    </svg>
  );
}

/** The speed chart: its frame, and how many points a line is drawn through. */
const CHART = { width: 340, height: 196, left: 40, right: 322, base: 156, top: 30, points: 40 };

/** Each ball's speed over the cord left, from the whole cord as far as the run has come. */
export function SpeedChart({ setup, cord }: { setup: Setup; cord: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top } = CHART;
  const end = setup.cord_m * setup.left;
  // At least half as much again as the first speed, or a run that ends soon would draw its lines through the names.
  const most = setup.speed_m_s * Math.max(1.5, 1.08 / setup.left);
  const x = (l: number) => left + ((setup.cord_m - l) / (setup.cord_m - end)) * (right - left);
  const y = (v: number) => base - (v / most) * (base - top);
  const cords = Array.from(
    { length: CHART.points + 1 },
    (_, i) => setup.cord_m - ((setup.cord_m - cord) * i) / CHART.points,
  );
  const metres = (l: number) => `${formatNumber(l, 2, locale)} m`;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tetherball.view_speed")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      {WAYS.map((way, i) => (
        <g key={way}>
          <polyline
            points={cords.map((l) => `${x(l).toFixed(1)},${y(figures(setup, l)[way].speed_m_s).toFixed(1)}`).join(" ")}
            fill="none"
            stroke={hue(HUES[way])}
            strokeWidth={2.5}
          />
          <circle cx={x(cord)} cy={y(figures(setup, cord)[way].speed_m_s)} r={4.5} fill={hue(HUES[way])} />
          <line
            x1={left + 10}
            y1={top + 4 + 14 * i}
            x2={left + 26}
            y2={top + 4 + 14 * i}
            stroke={hue(HUES[way])}
            strokeWidth={2.5}
          />
          <text x={left + 31} y={top + 7 + 14 * i} fontSize={9} className="fill-current">
            {t(`experiments.tetherball.names.${way}`)}
          </text>
        </g>
      ))}
      <text x={left - 7} y={y(setup.speed_m_s) + 3} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(setup.speed_m_s, 1, locale)}
      </text>
      <text x={left - 7} y={base + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={left} y={base + 14} fontSize={9} className="fill-current">
        {metres(setup.cord_m)}
      </text>
      <text x={right} y={base + 14} fontSize={9} textAnchor="end" className="fill-current">
        {metres(end)}
      </text>
      <text x={6} y={14} fontSize={9} className="fill-current">
        {t("experiments.tetherball.speed.up")}
      </text>
      <text x={right} y={CHART.height - 10} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.tetherball.speed.along")}
      </text>
    </svg>
  );
}

/** The sketch of the angles: the cord's height and length, the path's length, the pole's radius, the tube path's slant. */
const SKETCH = { width: 340, height: 176, y: 140, cord: 95, path: 58, pole: 26, slant: 0.35 };

/** Why one pull works and the other does not: the cord's pull and the ball's path, at right angles or not. */
export function AngleView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { y, cord, path, pole, slant } = SKETCH;
  const word = (key: string) => t(`experiments.tetherball.angle.${key}`);
  const long = Math.hypot(1, slant);
  return (
    <svg
      viewBox={`0 0 ${SKETCH.width} ${SKETCH.height}`}
      role="img"
      aria-label={t("experiments.tetherball.view_angle")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <Arrowhead id="tetherball-pull" fill="currentColor" />
        {WAYS.map((way) => (
          <Arrowhead key={way} id={`tetherball-path-${way}`} fill={hue(HUES[way])} />
        ))}
      </defs>
      {WAYS.map((way, i) => {
        const middle = 170 * i + 42;
        const x = middle + cord;
        const inward = way === "tube" ? slant / long : 0;
        const up = way === "tube" ? 1 / long : 1;
        const tip = [x - path * inward, y - path * up];
        return (
          <g key={way}>
            <text x={170 * i + 85} y={18} fontSize={11} textAnchor="middle" className="fill-current">
              {t(`experiments.tetherball.names.${way}`)}
            </text>
            {way === "pole" ? (
              <circle
                cx={middle}
                cy={y - pole}
                r={pole}
                className="fill-current"
                fillOpacity={0.2}
                stroke="currentColor"
              />
            ) : (
              <circle cx={middle} cy={y} r={6} fill="none" stroke="currentColor" strokeWidth={2} />
            )}
            <line x1={middle} y1={y} x2={x} y2={y} stroke="currentColor" strokeWidth={1.2} />
            <line
              x1={x}
              y1={y}
              x2={x - 44}
              y2={y}
              stroke="currentColor"
              strokeWidth={3}
              markerEnd="url(#tetherball-pull)"
            />
            <line
              x1={x}
              y1={y}
              x2={tip[0]}
              y2={tip[1]}
              stroke={hue(HUES[way])}
              strokeWidth={3}
              markerEnd={`url(#tetherball-path-${way})`}
            />
            <circle cx={x} cy={y} r={6} fill={hue(HUES[way])} />
            <text x={x - 24} y={y + 17} fontSize={10} textAnchor="middle" className="fill-current">
              {word("pull")}
            </text>
            {/* On the inner side: to the right of the pole's path a longer word leaves the drawing. */}
            <text x={tip[0] - 9} y={tip[1] + 4} fontSize={10} textAnchor="end" className="fill-current">
              {word("path")}
            </text>
            <text x={x - 16} y={y - 9} fontSize={10} textAnchor="end" className="fill-current">
              {way === "tube" ? "< 90°" : "90°"}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
