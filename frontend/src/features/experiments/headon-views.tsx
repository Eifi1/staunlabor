/**
 * The drawings of the page of the two cars: `CrashView`, `SpeedLine`, `EnergyBars`.
 *
 * Apart from `headon-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `headon-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/headon.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, type HeadonFigures, type Moment, type Setup } from "./simulate/headon";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
/** The reader's car, and what comes the other way. */
const OWN_HUE = 0;
const OTHER_HUE = 1;

/** The scene: thirty units a metre, the first touch in the middle, the road of the two and that of the one with the wall. */
const SCENE = { width: 360, height: 252, x: 180, metre: 30, road: 124, below: 226, wall: 14 } as const;
/** The front that folds, and how much of it the drawing folds at most, in units. */
const FRONT = 33;
const MOST_CRUSH = 30;
/** From here on what comes the other way is drawn as a lorry, kg. */
const LORRY_KG = 3500;

interface Shape {
  /** The whole length, the height of the body over its floor, and of the floor over the road, in units. */
  long: number;
  high: number;
}
const CAR: Shape = { long: 132, high: 19 };
const LORRY: Shape = { long: 330, high: 74 };
const FLOOR = 8;

/** A vehicle that faces right, its whole front's end at naught and the road at naught, its front folded by `crush` units. */
function Vehicle({ shape, crush, fill }: { shape: Shape; crush: number; fill: string }) {
  const { long, high } = shape;
  const top = -FLOOR - high;
  const step = (FRONT - crush) / 4;
  const bulge = crush / 5;
  // The front's upper edge: straight while it is whole, a zigzag once it folds.
  const folds = [1, 2, 3].map((k) => `${-FRONT + k * step},${top + 3 - (k % 2 === 1 ? bulge : -bulge)}`).join(" ");
  const lorry = shape === LORRY;
  return (
    <g stroke="currentColor" strokeLinejoin="round">
      {!lorry && (
        <polygon
          points={`${-long + 14},${top} ${-long + 28},${top - 15} ${-58},${top - 15} ${-FRONT},${top}`}
          fill={fill}
          fillOpacity={0.35}
        />
      )}
      <polygon points={`${-long},${-FLOOR} ${-long},${top} ${-FRONT},${top} ${-FRONT},${-FLOOR}`} fill={fill} />
      <polygon
        data-testid="front"
        points={`${-FRONT},${-FLOOR} ${-FRONT},${top} ${folds} ${-crush},${top + 4} ${-crush},${-FLOOR}`}
        fill={fill}
        fillOpacity={0.6}
      />
      {(lorry ? [-46, -190, -216] : [-long + 24, -41]).map((x) => (
        <circle key={x} cx={x} cy={-FLOOR} r={FLOOR} fill="var(--bg-surface-2)" strokeWidth={3} />
      ))}
    </g>
  );
}

/** Where a vehicle stands whose front ends at `touch` and would end at `whole` if it were whole, facing `way`; both in metres. */
function placed(whole: number, touch: number, way: 1 | -1): { at: number; crush: number } {
  const crush = Math.min(MOST_CRUSH, Math.max(0, way * (whole - touch)) * SCENE.metre);
  const end = way * (whole - touch) > 0 ? SCENE.x + touch * SCENE.metre + way * crush : SCENE.x + whole * SCENE.metre;
  return { at: end, crush };
}

/** Above, the two cars on one road; below, the reader's car against a wall, by the same clock and to the same scale. */
export function CrashView({ setup, moment }: { setup: Setup; moment: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const own = placed(moment.own_m, moment.touch_m, 1);
  const other = placed(moment.other_m, moment.touch_m, -1);
  const wall = placed(moment.wall_m, 0, 1);
  const speed = (kmh: number) => `${formatNumber(Math.abs(kmh), 0, locale)}${NBSP}km/h`;
  const mass = (kg: number) => `${formatNumber(kg, 0, locale)}${NBSP}kg`;
  const put = ({ at }: { at: number }, road: number, way: number) =>
    `translate(${at.toFixed(2)} ${road}) scale(${way} 1)`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.headon.view_crash")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g data-testid="own" transform={put(own, SCENE.road, 1)}>
        <Vehicle shape={CAR} crush={own.crush} fill={hue(OWN_HUE)} />
      </g>
      <g data-testid="other" transform={put(other, SCENE.road, -1)}>
        <Vehicle shape={setup.other_kg > LORRY_KG ? LORRY : CAR} crush={other.crush} fill={hue(OTHER_HUE)} />
      </g>
      <g data-testid="against-wall" transform={put(wall, SCENE.below, 1)}>
        <Vehicle shape={CAR} crush={wall.crush} fill={hue(OWN_HUE)} />
      </g>
      <rect x={SCENE.x} y={SCENE.below - 62} width={SCENE.wall} height={62} className="fill-current" />
      <g stroke="currentColor" strokeWidth={2}>
        <line x1={0} y1={SCENE.road} x2={SCENE.width} y2={SCENE.road} />
        <line x1={0} y1={SCENE.below} x2={SCENE.width} y2={SCENE.below} />
        <line x1={SCENE.x} y1={SCENE.road} x2={SCENE.x} y2={SCENE.road + 9} />
      </g>
      <g className="fill-current" fontSize={14} fontWeight={600}>
        <text x={8} y={24}>
          {speed(moment.own_kmh)}
        </text>
        <text x={SCENE.width - 8} y={24} textAnchor="end">
          {speed(moment.other_kmh)}
        </text>
        <text x={8} y={SCENE.below - 56}>
          {speed(moment.wall_kmh)}
        </text>
      </g>
      <g className="fill-current" fontSize={13}>
        <text x={8} y={SCENE.road + 17}>
          {mass(setup.own_kg)}
        </text>
        <text x={SCENE.width - 8} y={SCENE.road + 17} textAnchor="end">
          {mass(setup.other_kg)}
        </text>
        <text x={8} y={SCENE.below + 17}>
          {mass(setup.own_kg)}
        </text>
        <text x={SCENE.x + SCENE.wall + 10} y={SCENE.below - 26}>
          {t("experiments.headon.scene.wall")}
        </text>
      </g>
    </svg>
  );
}

const LINE = { width: 340, height: 164, x: 170, unit: 1.5, y: 88 } as const;

/** The two speeds and the wreck's on one line, and how far each has to go to it; `shown` is naught while the crash is still to come. */
export function SpeedLine({ setup, shown }: { setup: Setup; shown: HeadonFigures | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (kmh: number) => LINE.x + LINE.unit * kmh;
  const cars = [
    { key: "own", from: setup.own_kmh, change: shown?.own_change_kmh, hue: OWN_HUE, arrow: -20, words: -29 },
    { key: "other", from: -setup.other_kmh, change: shown?.other_change_kmh, hue: OTHER_HUE, arrow: 20, words: 37 },
  ];
  return (
    <svg
      viewBox={`0 0 ${LINE.width} ${LINE.height}`}
      role="img"
      aria-label={t("experiments.headon.view_line")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={20} fontSize={12} className="fill-current">
        {t("experiments.headon.line.axis")}
      </text>
      <g className="fill-current" stroke="currentColor">
        <line x1={x(-100) - 8} y1={LINE.y} x2={x(100) + 8} y2={LINE.y} />
        {[-100, -50, 0, 50, 100].map((kmh) => (
          <g key={kmh}>
            <line x1={x(kmh)} y1={LINE.y - 5} x2={x(kmh)} y2={LINE.y + 5} />
            <text x={x(kmh)} y={LINE.height - 10} fontSize={12} textAnchor="middle" stroke="none">
              {formatNumber(kmh, 0, locale)}
            </text>
          </g>
        ))}
      </g>
      {cars.map((car) => (
        <g key={car.key}>
          {shown && car.change !== undefined && (
            <>
              <line
                x1={x(car.from)}
                y1={LINE.y + car.arrow}
                x2={x(shown.wreck_kmh)}
                y2={LINE.y + car.arrow}
                stroke={hue(car.hue)}
                strokeWidth={5}
              />
              <text
                x={Math.min(LINE.width - 108, Math.max(108, x((car.from + shown.wreck_kmh) / 2)))}
                y={LINE.y + car.words}
                fontSize={13}
                textAnchor="middle"
                className="fill-current"
              >
                {t(`experiments.headon.line.${car.key}`, { change: formatNumber(car.change, 1, locale) })}
              </text>
            </>
          )}
          <circle cx={x(car.from)} cy={LINE.y} r={7} fill={hue(car.hue)} stroke="currentColor" />
        </g>
      ))}
      {shown && (
        <line
          data-testid="wreck"
          x1={x(shown.wreck_kmh)}
          y1={LINE.y - 24}
          x2={x(shown.wreck_kmh)}
          y2={LINE.y + 24}
          stroke="currentColor"
          strokeWidth={3}
        />
      )}
    </svg>
  );
}

const BARS = { width: 340, height: 158, left: 10, long: 240, high: 16, step: 48 } as const;

/** What the front of one car takes up in the page's head-on crash, against a wall at its own speed and at twice that. */
export function EnergyBars({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const bars = [
    { key: "each", kj: figures(start).own_kj, hue: OWN_HUE },
    { key: "single", kj: figures({ ...start, wall_kmh: start.own_kmh }).wall_kj, hue: OTHER_HUE },
    { key: "twice", kj: figures({ ...start, wall_kmh: 2 * start.own_kmh }).wall_kj, hue: OTHER_HUE },
  ];
  const most = Math.max(...bars.map(({ kj }) => kj));
  const speeds: Record<string, string> = {
    speed: formatNumber(start.own_kmh, 0, locale),
    twice: formatNumber(2 * start.own_kmh, 0, locale),
  };
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.headon.view_bars")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bars.map((bar, k) => {
        const top = 28 + k * BARS.step;
        const long = (BARS.long * bar.kj) / most;
        return (
          <g key={bar.key} className="fill-current" fontSize={13}>
            <text x={BARS.left} y={top - 6}>
              {t(`experiments.headon.bars.${bar.key}`, speeds)}
            </text>
            <rect x={BARS.left} y={top} width={long} height={BARS.high} fill={hue(bar.hue)} />
            <text x={BARS.left + long + 6} y={top + 13}>
              {`${formatNumber(bar.kj, 0, locale)}${NBSP}kJ`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
