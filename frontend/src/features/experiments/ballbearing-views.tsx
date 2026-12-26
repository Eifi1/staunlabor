/**
 * The drawings of the ball bearing's page: `BearingView`, `CoastChart`, `TrickView`.
 *
 * Apart from `ballbearing-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `ballbearing-sections.tsx` the text below it, and this file the drawings. Turns, loads and times are the port's
 * (`simulate/ballbearing.ts`). The bearing is drawn to scale; it turns once in some seconds, whatever its speed is set to.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ballLoads, PITCH_MM, SHAFT_MM, type Bearing, type BearingFigures } from "./simulate/ballbearing";
import { STAGE, VIEW_FRAME } from "./stage";

const DRIVEN_HUE = 0;
const LOAD_HUE = 1;
const CAGE_HUE = 2;

const f1 = (v: number) => v.toFixed(1);

/** The bearing from the side: its middle, pixels for a millimetre, its outside; the column of counters beside it. */
const SCENE = { width: 480, height: 300, x: 146, y: 150, px: 5, outside_mm: 26, column: 304 } as const;

/** A ring between two radii, mm, with a mark across it `deg` clockwise from the top. */
function Ring({ from, to, deg, driven }: { from: number; to: number; deg: number; driven: boolean }) {
  const hue = useChartHue();
  const { x, y, px } = SCENE;
  const ink = driven ? hue(DRIVEN_HUE) : "currentColor";
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={(px * (from + to)) / 2}
        fill="none"
        stroke={ink}
        strokeOpacity={0.25}
        strokeWidth={px * (to - from)}
      />
      {[from, to].map((radius) => (
        <circle key={radius} cx={x} cy={y} r={px * radius} fill="none" stroke={ink} strokeWidth={1.5} />
      ))}
      <line
        x1={x}
        y1={y - px * from}
        x2={x}
        y2={y - px * to}
        stroke={ink}
        strokeWidth={5}
        transform={`rotate(${f1(deg)} ${x} ${y})`}
      />
    </g>
  );
}

/** The balls: filled as strongly as they are loaded, each with a line that shows its own turning, the first one ringed. */
function Balls({ bearing, shown, turned }: { bearing: Bearing; shown: BearingFigures; turned: number }) {
  const hue = useChartHue();
  const { x, y, px } = SCENE;
  const inner = bearing.driven === "inner";
  const round = 360 * shown.cage_ratio * turned;
  // Rolling, a ball turns against the inner ring's way and with the outer's.
  const own = round + (inner ? -1 : 1) * 360 * shown.ball_ratio * turned;
  const loads = ballLoads(bearing, round);
  const [reach, r] = [(px * PITCH_MM) / 2, (px * bearing.ball_mm) / 2];
  return (
    <g>
      <circle cx={x} cy={y} r={reach} fill="none" stroke={hue(CAGE_HUE)} strokeOpacity={0.6} strokeWidth={2} />
      {loads.map((load, k) => {
        // The first ball starts where the load presses: at the bottom under a shaft, at the top on an axle.
        const a = ((round + (360 * k) / bearing.balls + (inner ? 90 : -90)) * Math.PI) / 180;
        const [bx, by] = [x + reach * Math.cos(a), y + reach * Math.sin(a)];
        return (
          <g key={k}>
            <circle cx={f1(bx)} cy={f1(by)} r={r} fill="var(--bg-surface)" />
            <circle
              cx={f1(bx)}
              cy={f1(by)}
              r={r}
              fill={hue(LOAD_HUE)}
              fillOpacity={Math.min(1, load / shown.heaviest_n)}
              stroke={k === 0 ? hue(CAGE_HUE) : "currentColor"}
              strokeWidth={k === 0 ? 4 : 1.5}
            />
            <line
              x1={f1(bx)}
              y1={f1(by)}
              x2={f1(bx)}
              y2={f1(by - 0.8 * r)}
              stroke="currentColor"
              strokeWidth={2}
              transform={`rotate(${f1(own % 360)} ${f1(bx)} ${f1(by)})`}
            />
          </g>
        );
      })}
    </g>
  );
}

/** An arrow straight down, `long` pixels to its tip. */
function Down({ x, y, long, stroke }: { x: number; y: number; long: number; stroke: string }) {
  const tip = y + long;
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={tip - 8} stroke={stroke} strokeWidth={4} />
      <polygon points={`${x},${tip} ${x - 7},${tip - 11} ${x + 7},${tip - 11}`} fill={stroke} />
    </g>
  );
}

/** The three counters beside the bearing, and what the arrow and the filled balls mean. */
function Counters({ bearing, shown, turned }: { bearing: Bearing; shown: BearingFigures; turned: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.ballbearing.scene.${key}`);
  const { column } = SCENE;
  const rows = [
    { key: bearing.driven, turns: turned, ink: hue(DRIVEN_HUE) },
    { key: "cage", turns: shown.cage_ratio * turned, ink: hue(CAGE_HUE) },
    { key: "ball", turns: shown.ball_ratio * turned, ink: "currentColor" },
  ];
  return (
    <g>
      {rows.map(({ key, turns, ink }, i) => (
        <g key={key}>
          <line x1={column - 8} y1={22 + 62 * i} x2={column - 8} y2={66 + 62 * i} stroke={ink} strokeWidth={4} />
          <text x={column} y={36 + 62 * i} fontSize={14} className="fill-current">
            {s(key)}
          </text>
          <text x={column} y={62 + 62 * i} fontSize={22} fontWeight={600} className="fill-current">
            {formatNumber(turns, 2, locale)}
          </text>
        </g>
      ))}
      <Down x={column + 4} y={218} long={26} stroke={hue(LOAD_HUE)} />
      <text x={column + 20} y={236} fontSize={14} className="fill-current">
        {s("load")}
      </text>
      <circle cx={column + 4} cy={264} r={8} fill={hue(LOAD_HUE)} stroke="currentColor" strokeWidth={1.5} />
      <text x={column + 20} y={269} fontSize={14} className="fill-current">
        {s("carries")}
      </text>
    </g>
  );
}

/** The bearing after `turned` turns of the ring that turns. */
export function BearingView({ bearing, shown, turned }: { bearing: Bearing; shown: BearingFigures; turned: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const inner = bearing.driven === "inner";
  const deg = (360 * turned) % 360;
  const { x, y, px } = SCENE;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.ballbearing.view_bearing")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ring from={(PITCH_MM + bearing.ball_mm) / 2} to={SCENE.outside_mm} deg={inner ? 0 : deg} driven={!inner} />
      <Ring from={SHAFT_MM} to={(PITCH_MM - bearing.ball_mm) / 2} deg={inner ? deg : 0} driven={inner} />
      <Balls bearing={bearing} shown={shown} turned={turned} />
      {inner ? (
        <Down x={x} y={y - 24} long={52} stroke={hue(LOAD_HUE)} />
      ) : (
        [-1, 1].map((side) => (
          <Down key={side} x={x + side * (px * SCENE.outside_mm + 7)} y={y - 24} long={52} stroke={hue(LOAD_HUE)} />
        ))
      )}
      <Counters bearing={bearing} shown={shown} turned={turned} />
    </svg>
  );
}

const CHART = { width: 480, height: 190, left: 12, right: 468, row: 58, bar: 20 } as const;

/** Seconds as the page prints them: in seconds, minutes or hours. */
function timeText(seconds: number, locale: string): string {
  if (seconds < 300) return `${formatNumber(seconds, seconds < 10 ? 1 : 0, locale)}\u00a0s`;
  const minutes = seconds / 60;
  if (minutes < 90) return `${formatNumber(minutes, minutes < 10 ? 1 : 0, locale)}\u00a0min`;
  return `${formatNumber(minutes / 60, 1, locale)}\u00a0h`;
}

/** How long the wheel coasts: on balls, on oiled and on dry steel, as bars on one scale. */
export function CoastChart({ shown }: { shown: BearingFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, row, bar } = CHART;
  const rows = [
    { key: "rolling", seconds: shown.rolling_s, ink: hue(CAGE_HUE) },
    { key: "oiled", seconds: shown.oiled_s, ink: hue(LOAD_HUE) },
    { key: "dry", seconds: shown.dry_s, ink: hue(LOAD_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.ballbearing.view_coast")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map(({ key, seconds, ink }, i) => (
        <g key={key}>
          <text x={left} y={24 + row * i} fontSize={14} className="fill-current">
            {t(`experiments.ballbearing.chart.${key}`)}
          </text>
          <text x={right} y={24 + row * i} fontSize={14} fontWeight={600} textAnchor="end" className="fill-current">
            {timeText(seconds, locale)}
          </text>
          <rect
            x={left}
            y={32 + row * i}
            width={f1((seconds / shown.rolling_s) * (right - left))}
            height={bar}
            fill={ink}
          />
        </g>
      ))}
    </svg>
  );
}

/** The sketch: a ball of radius `r` between two straightened rings, its arrows from `x` on, `half` long at its middle. */
const TRICK = { width: 460, height: 212, x: 96, y: 105, r: 50, half: 75 } as const;

/** An arrow to the right, `long` pixels to its tip. */
function Right({ y, long, stroke }: { y: number; long: number; stroke: string }) {
  const tip = TRICK.x + long;
  return (
    <g>
      <line x1={TRICK.x} y1={y} x2={tip - 8} y2={y} stroke={stroke} strokeWidth={4} />
      <polygon points={`${tip},${y} ${tip - 11},${y - 7} ${tip - 11},${y + 7}`} fill={stroke} />
    </g>
  );
}

/** Why the balls go half as fast: still at the one ring, as fast as the other there, and in between in the middle. */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.ballbearing.scene.${key}`);
  const { x, y, r, half } = TRICK;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.ballbearing.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={14} y={y - r - 14} width={432} height={14} fill={hue(DRIVEN_HUE)} fillOpacity={0.3} />
      <rect x={14} y={y + r} width={432} height={14} fill="currentColor" fillOpacity={0.3} />
      <circle cx={x} cy={y} r={r} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={2} />
      <line x1={x} y1={y - r} x2={x} y2={y + r} stroke="currentColor" strokeWidth={1.5} />
      <line
        x1={x}
        y1={y + r}
        x2={x + 2 * half}
        y2={y - r}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <Right y={y - r} long={2 * half} stroke={hue(DRIVEN_HUE)} />
      <Right y={y} long={half} stroke={hue(CAGE_HUE)} />
      <circle cx={x} cy={y + r} r={5} fill="currentColor" />
      <text x={x + 2 * half + 6} y={y - r + 22} fontSize={14} className="fill-current">
        {s("full")}
      </text>
      <text x={x + half + 20} y={y + 5} fontSize={14} className="fill-current">
        {s("half")}
      </text>
      <text x={x + 36} y={y + r - 5} fontSize={14} className="fill-current">
        {s("still")}
      </text>
    </svg>
  );
}
