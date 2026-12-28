/**
 * The drawings of the moving train's page: `CarView`, the fall seen from inside, and `PlatformView`, the same fall seen from the platform.
 *
 * The page (`movingtrain-page.tsx`) holds the state and the play, `movingtrain-sections.tsx` the text below it. Every place of the ball and of
 * the train is the port's (`simulate/movingtrain.ts`); the car, its windows and the trees outside are only a picture.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, moment, type Moment, type Setup } from "./simulate/movingtrain";
import { STAGE, VIEW_FRAME } from "./stage";

const f1 = (v: number) => v.toFixed(1);
/** The ball's radius in both drawings. */
const BALL = 6;
/** The ceiling over the floor, m. */
const CEILING_M = 2.4;
/** The ball leaves a shadow of itself so often, s. */
const FLASH_S = 0.1;
/** So little beside the foot is drawn and told as "at the foot", m. */
export const AT_FOOT_M = 0.0005;

/** The moments of the flashes up to now, the first at the letting go. */
function flashes(setup: Setup, t: number): Moment[] {
  return Array.from({ length: Math.floor(t / FLASH_S + 1e-9) + 1 }, (_, k) => moment(setup, k * FLASH_S));
}

/** The inside of the car in its own units: the gripper in the middle, the floor, how many units a metre is. */
const CAR = { width: 360, height: 238, x: 180, floor: 206, metre: 72, font: 13 } as const;
const ROOF = CAR.floor - CEILING_M * CAR.metre;
/** The two windows, and the trees outside: so far apart, and so many units on for a metre's ride. */
const WINDOW = { y: 62, width: 96, height: 66, at: [22, 242] } as const;
const TREES = { apart: 150, metre: 12 } as const;

/** What a window shows: meadow and trees, which stay behind as the train runs to the right. */
function Outside({ x, gone }: { x: number; gone: number }) {
  // Seen through both windows it is one landscape: the second begins where it stands.
  const first = Math.floor((x + gone) / TREES.apart);
  return (
    <svg x={x} y={WINDOW.y} width={WINDOW.width} height={WINDOW.height}>
      <rect width={WINDOW.width} height={WINDOW.height} fill="#bfe3f7" />
      <rect y={46} width={WINDOW.width} height={20} fill="#8fbf6a" />
      {[0, 1, 2].map((k) => {
        const at = (first + k) * TREES.apart - gone - x;
        return (
          <g key={first + k} transform={`translate(${f1(at)} 0)`}>
            <rect x={-2.5} y={34} width={5} height={18} fill="#7a5a3a" />
            <circle cy={27} r={13} fill="#4c8a3f" />
          </g>
        );
      })}
    </svg>
  );
}

/** The gripper: a rod from the ceiling with two fingers over the ball, closed until the ball is let go. */
function Gripper({ x, roof, top, open }: { x: number; roof: number; top: number; open: boolean }) {
  const wide = open ? 11 : 7;
  return (
    <path
      d={`M${f1(x)},${f1(roof)} V${f1(top - 7)} M${f1(x - wide)},${f1(top + 4)} V${f1(top - 7)} H${f1(x + wide)} V${f1(top + 4)}`}
      fill="none"
      stroke="var(--text-primary)"
      strokeWidth={2.5}
    />
  );
}

/** The fall as someone in the train sees it: the car stands, the country runs past, and the ball falls beside a plumb line. */
export function CarView({ setup, t: now }: { setup: Setup; t: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.movingtrain.scene.${key}`, o);
  const here = moment(setup, now);
  const fall = figures(setup).fall_s;
  const x = (m: Moment) => CAR.x + m.ahead_m * CAR.metre;
  const y = (m: Moment) => CAR.floor - m.height_m * CAR.metre - BALL;
  const down = now >= fall;
  const cm = formatNumber(100 * Math.abs(here.ahead_m), 1, locale);
  const where = Math.abs(here.ahead_m) < AT_FOOT_M ? "foot" : here.ahead_m > 0 ? "ahead" : "behind";
  return (
    <svg
      viewBox={`0 0 ${CAR.width} ${CAR.height}`}
      role="img"
      aria-label={t("experiments.movingtrain.view_car")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={CAR.font} className="fill-current">
        <text x={10} y={19}>
          {s("inside")}
        </text>
        <text x={CAR.width - 10} y={19} textAnchor="end">
          {s("direction")}
        </text>
      </g>
      {WINDOW.at.map((at) => (
        <g key={at}>
          <Outside x={at} gone={here.train_m * TREES.metre} />
          <rect
            x={at}
            y={WINDOW.y}
            width={WINDOW.width}
            height={WINDOW.height}
            rx={4}
            fill="none"
            stroke="currentColor"
            strokeWidth={3}
          />
        </g>
      ))}
      <path d={`M0,${f1(ROOF)} H${CAR.width} M0,${CAR.floor} H${CAR.width}`} stroke="currentColor" strokeWidth={4} />
      {/* Marks on the floor, 10 cm apart; the long one is the spot below the gripper. */}
      <path
        d={Array.from({ length: 15 }, (_, k) => `M${f1(CAR.x + (k - 7) * 0.1 * CAR.metre)},${CAR.floor} v7`).join(" ")}
        stroke="currentColor"
      />
      <path d={`M${CAR.x},${CAR.floor} v11`} stroke="var(--text-primary)" strokeWidth={3} />
      <path
        d={`M${CAR.x},${f1(CAR.floor - setup.height_m * CAR.metre)} V${CAR.floor}`}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <Gripper x={CAR.x} roof={ROOF} top={CAR.floor - setup.height_m * CAR.metre - 2 * BALL} open={now > 0} />
      {flashes(setup, now).map((m, k) => (
        <circle key={k} cx={x(m)} cy={y(m)} r={BALL} fill={hue(1)} fillOpacity={0.3} />
      ))}
      <circle data-testid="ball" cx={x(here)} cy={y(here)} r={BALL} fill={hue(1)} />
      <g fontSize={CAR.font} fill="var(--text-primary)" className="tabular-nums">
        <text x={10} y={CAR.height - 7}>
          {s("time", { time: formatNumber(Math.min(now, fall), 2, locale) })}
        </text>
        {down && (
          <text x={CAR.width - 10} y={CAR.height - 7} textAnchor="end">
            {s(where, { way: cm })}
          </text>
        )}
      </g>
    </svg>
  );
}

/** The view from the platform in its own units: the floor, how many units a metre of height is, and the margins. */
const SIDE_ON = { width: 360, height: 238, left: 8, right: 352, floor: 178, metre: 58, font: 13 } as const;
/** The piece of the car that is drawn reaches so far to both sides of the gripper; the picture is never shorter than that, m. */
const PIECE_M = 1.2;
const LEAST_M = 6;

/** The round step that puts at most seven marks on `metres`. */
const stepFor = (metres: number) => [1, 2, 5, 10].find((step) => metres / step <= 7) ?? 20;

/** Where the drawing begins and ends, m from the letting go: room for the piece of the car at both ends of its way. */
function reach(setup: Setup): readonly [number, number] {
  const { train_m, ball_m } = figures(setup);
  const last = Math.max(train_m, ball_m) + PIECE_M + 0.1;
  const spare = Math.max(0, LEAST_M - last - PIECE_M - 0.1);
  return [-PIECE_M - 0.1 - spare / 2, last + spare / 2];
}

/** The same fall as someone on the platform sees it: the car runs past, and the ball falls along half a parabola. */
export function PlatformView({ setup, t: now }: { setup: Setup; t: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.movingtrain.scene.${key}`);
  const [from, to] = useMemo(() => reach(setup), [setup]);
  const fall = figures(setup).fall_s;
  const time = Math.min(now, fall);
  const here = moment(setup, time);
  const x = (metres: number) => SIDE_ON.left + ((metres - from) / (to - from)) * (SIDE_ON.right - SIDE_ON.left);
  const y = (height: number) => SIDE_ON.floor - height * SIDE_ON.metre - BALL;
  const roof = SIDE_ON.floor - CEILING_M * SIDE_ON.metre;
  const path = Array.from({ length: 41 }, (_, k) => moment(setup, (time * k) / 40))
    .map((m, k) => `${k ? "L" : "M"}${f1(x(m.ball_m))},${f1(y(m.height_m))}`)
    .join(" ");
  const step = stepFor(to - from);
  const marks = Array.from({ length: Math.floor((to - 0.3 * step) / step) + 1 }, (_, k) => k * step);
  const piece = { x: x(here.train_m - PIECE_M), width: x(here.train_m + PIECE_M) - x(here.train_m - PIECE_M) };
  return (
    <svg
      viewBox={`0 0 ${SIDE_ON.width} ${SIDE_ON.height}`}
      role="img"
      aria-label={t("experiments.movingtrain.view_platform")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={10} y={19} fontSize={SIDE_ON.font} className="fill-current">
        {s("outside")}
      </text>
      <rect
        x={piece.x}
        y={roof}
        width={piece.width}
        height={SIDE_ON.floor - roof}
        fill={hue(0)}
        fillOpacity={0.12}
        stroke={hue(0)}
        strokeWidth={2.5}
      />
      <path d={`M0,${SIDE_ON.floor + 2} H${SIDE_ON.width}`} stroke="currentColor" strokeWidth={2} />
      {flashes(setup, time).map((m, k) => (
        <g key={k}>
          <path
            d={`M${f1(x(m.train_m))},${f1(y(setup.height_m))} V${SIDE_ON.floor}`}
            stroke={hue(0)}
            strokeOpacity={0.6}
            strokeDasharray="3 4"
          />
          <circle cx={x(m.train_m)} cy={y(setup.height_m)} r={2.5} fill={hue(0)} />
          <circle cx={x(m.ball_m)} cy={y(m.height_m)} r={BALL} fill={hue(1)} fillOpacity={0.3} />
        </g>
      ))}
      <path
        d={`M${f1(x(here.train_m))},${f1(y(setup.height_m))} V${SIDE_ON.floor}`}
        stroke={hue(0)}
        strokeWidth={1.5}
        strokeDasharray="3 4"
      />
      <path d={path} fill="none" stroke={hue(1)} strokeWidth={2} />
      <Gripper x={x(here.train_m)} roof={roof} top={y(setup.height_m) - BALL} open={now > 0} />
      <circle cx={x(here.ball_m)} cy={y(here.height_m)} r={BALL} fill={hue(1)} />
      <g fontSize={SIDE_ON.font} className="fill-current">
        {marks.map((metres) => (
          <g key={metres}>
            <path d={`M${f1(x(metres))},${SIDE_ON.floor + 2} v6`} stroke="currentColor" />
            <text x={x(metres)} y={SIDE_ON.floor + 23} textAnchor="middle">
              {formatNumber(metres, 0, locale)}
            </text>
          </g>
        ))}
        <text x={SIDE_ON.width - 10} y={SIDE_ON.height - 10} textAnchor="end">
          {s("axis")}
        </text>
      </g>
    </svg>
  );
}
