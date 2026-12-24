/**
 * The drawings of the page of ten violins, twice as loud: `ViolinsView`, `GainChart`, `StepChart`.
 *
 * Apart from `decibel-page.tsx` (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `decibel-sections.tsx` the text below it. Every level and every
 * "times as loud" drawn is the port's (`simulate/decibel.ts`).
 */

import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  COMPARED_M,
  DISTANCE_M,
  gainDb,
  levelDb,
  NOTICED_DB,
  PLAYERS,
  stepDb,
  type DecibelFigures,
  type Players,
} from "./simulate/decibel";
import { STAGE, VIEW_FRAME } from "./stage";

const LEVEL_HUE = 0;
const LOUD_HUE = 1;

/** The scene in its own units: the ground, the listener, the crowd's left edge at 1 m and at 50 m, its width. */
const SCENE = { width: 440, height: 290, ground: 146, listener: 34, near: 72, far: 326, crowd: 100 } as const;
/** The two scales under it: the levels they span and where they lie. */
const SCALE = { from: 40, to: 100, left: 30, right: 410, level: 214, loud: 262 } as const;
const TICKS_DB = [40, 50, 60, 70, 80, 90, 100] as const;

const crowdX = (distanceM: number) =>
  SCENE.near + (Math.log(distanceM) / Math.log(DISTANCE_M[1])) * (SCENE.far - SCENE.near);
const levelX = (db: number) => SCALE.left + ((db - SCALE.from) / (SCALE.to - SCALE.from)) * (SCALE.right - SCALE.left);

/** One violin, 12 units tall, its foot at the origin. */
function Violin({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <circle cx={0} cy={-2.8} r={2.8} />
      <circle cx={0} cy={-6.2} r={2.2} />
      <rect x={-0.5} y={-12} width={1} height={5} />
    </g>
  );
}

/** Up to ten large in rows of five, more of them small in rows of ten, piled up from the ground. */
function Crowd({ players, distanceM }: { players: number; distanceM: number }) {
  const hue = useChartHue();
  const [perRow, size] = players <= 10 ? [5, 2] : [10, 1];
  const [wide, tall] = [SCENE.crowd / perRow, 12 * size];
  return (
    <g fill={hue(LEVEL_HUE)}>
      {Array.from({ length: players }, (_, i) => (
        <Violin
          key={i}
          x={crowdX(distanceM) + ((i % perRow) + 0.5) * wide}
          y={SCENE.ground - Math.floor(i / perRow) * tall}
          size={size}
        />
      ))}
    </g>
  );
}

/** Who listens, and how far off the violins are. */
function Listener({ distanceM }: { distanceM: number }) {
  const locale = useLocale();
  const { listener, ground } = SCENE;
  const y = ground + 14;
  const to = crowdX(distanceM);
  return (
    <>
      <g className="fill-current">
        <circle cx={listener} cy={ground - 52} r={9} />
        <path d={`M${listener - 11} ${ground} V${ground - 28} a11 11 0 0 1 22 0 V${ground} Z`} />
      </g>
      <line x1={12} y1={ground} x2={428} y2={ground} stroke="currentColor" strokeWidth={1.4} />
      <path
        d={`M${listener} ${y - 4} v8 M${listener} ${y} H${to} M${to} ${y - 4} v8`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <text x={to + 8} y={y + 5} fontSize={14} className="fill-current">
        {`${formatNumber(distanceM, 0, locale)} m`}
      </text>
    </>
  );
}

/** `1/4×`, `1×`, `2×`: a power of two as the loudness scale names it. */
const timesLabel = (power: number) => (power < 0 ? `1/${2 ** -power}×` : `${2 ** power}×`);

/** The decibels, and under them how many times as loud that is, by the chosen rule. */
function Scales({ shown }: { shown: DecibelFigures }) {
  const locale = useLocale();
  const hue = useChartHue();
  const [now, one] = [levelX(shown.level_db), levelX(levelDb(1, COMPARED_M))];
  const { level, loud, left, right } = SCALE;
  const first = Math.ceil((SCALE.from - levelDb(1, COMPARED_M)) / shown.doubling_db);
  const last = Math.floor((SCALE.to - levelDb(1, COMPARED_M)) / shown.doubling_db);
  const powers = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  const pointer = (y: number) => `M${now} ${y} l-6 -11 h12 Z`;
  return (
    <>
      <rect
        x={Math.min(now, one)}
        y={level}
        width={Math.abs(now - one)}
        height={7}
        fill={hue(LEVEL_HUE)}
        fillOpacity={0.45}
      />
      <line x1={left} y1={level} x2={right} y2={level} stroke="currentColor" strokeWidth={1.4} />
      {TICKS_DB.map((db) => (
        <Fragment key={db}>
          <line x1={levelX(db)} y1={level} x2={levelX(db)} y2={level + 8} stroke="currentColor" />
          <text x={levelX(db)} y={level + 22} fontSize={12} textAnchor="middle" className="fill-current">
            {db === SCALE.to ? `${formatNumber(db, 0, locale)} dB` : formatNumber(db, 0, locale)}
          </text>
        </Fragment>
      ))}
      <path d={pointer(level)} fill={hue(LEVEL_HUE)} />
      <text x={now} y={level - 16} fontSize={15} fontWeight={700} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.level_db, 1, locale)} dB`}
      </text>
      <line x1={left} y1={loud} x2={right} y2={loud} stroke={hue(LOUD_HUE)} strokeWidth={1.8} />
      {powers.map((power) => {
        const x = one + ((right - left) / (SCALE.to - SCALE.from)) * power * shown.doubling_db;
        return (
          <Fragment key={power}>
            <line x1={x} y1={loud} x2={x} y2={loud + 7} stroke={hue(LOUD_HUE)} strokeWidth={1.8} />
            <text
              x={x}
              y={loud + 21}
              fontSize={12}
              fontWeight={power === 0 ? 700 : 400}
              textAnchor="middle"
              className="fill-current"
            >
              {timesLabel(power)}
            </text>
          </Fragment>
        );
      })}
      <path d={pointer(loud)} fill={hue(LOUD_HUE)} />
    </>
  );
}

/**
 * The listener on the left, the violins as far off as they stand (on a scale of equal ratios),
 * and under them two scales with one pointer each: the decibels, and how many times as loud as
 * one violin at ten metres that is by the chosen rule.
 */
export function ViolinsView({ setting, shown }: { setting: Players; shown: DecibelFigures }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.decibel.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Crowd players={setting.players} distanceM={setting.distance_m} />
      <Listener distanceM={setting.distance_m} />
      <Scales shown={shown} />
    </svg>
  );
}

/** The curve's frame: violins across, decibels over one violin up. */
const GAIN = { width: 440, height: 236, left: 36, right: 424, top: 24, base: 194, most: 22 } as const;
const TICKS_PLAYERS = [1, 20, 40, 60, 80, 100] as const;
const TICKS_GAIN = [0, 5, 10, 15, 20] as const;
const gainX = (n: number) => GAIN.left + ((n - PLAYERS[0]) / (PLAYERS[1] - PLAYERS[0])) * (GAIN.right - GAIN.left);
const gainY = (db: number) => GAIN.base - (db / GAIN.most) * (GAIN.base - GAIN.top);

/** What so many violins have over one at the same place, and where that is twice and four times as loud. */
export function GainChart({ players, doublingDb }: { players: number; doublingDb: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.decibel.chart.${key}`);
  const curve = Array.from({ length: PLAYERS[1] }, (_, i) => i + 1)
    .map((n) => `${gainX(n).toFixed(1)},${gainY(gainDb(n)).toFixed(1)}`)
    .join(" ");
  const lines = [
    { key: "twice", db: doublingDb },
    { key: "four_times", db: 2 * doublingDb },
  ].filter(({ db }) => db < GAIN.most);
  return (
    <svg
      viewBox={`0 0 ${GAIN.width} ${GAIN.height}`}
      role="img"
      aria-label={t("experiments.decibel.view_gain")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g fontSize={12}>
        {TICKS_GAIN.map((db) => (
          <Fragment key={db}>
            <line x1={GAIN.left} y1={gainY(db)} x2={GAIN.right} y2={gainY(db)} stroke="currentColor" opacity={0.14} />
            <text x={GAIN.left - 6} y={gainY(db) + 4} textAnchor="end" className="fill-current">
              {formatNumber(db, 0, locale)}
            </text>
          </Fragment>
        ))}
        <text x={GAIN.left - 6} y={GAIN.top - 8} textAnchor="end" className="fill-current">
          dB
        </text>
        {TICKS_PLAYERS.map((n) => (
          <text key={n} x={gainX(n)} y={GAIN.base + 17} textAnchor="middle" className="fill-current">
            {formatNumber(n, 0, locale)}
          </text>
        ))}
        <text x={GAIN.right} y={GAIN.base + 35} textAnchor="end" className="fill-current">
          {c("axis")}
        </text>
        {lines.map(({ key, db }) => (
          <Fragment key={key}>
            <line
              x1={GAIN.left}
              y1={gainY(db)}
              x2={GAIN.right}
              y2={gainY(db)}
              stroke={hue(LOUD_HUE)}
              strokeWidth={1.8}
              strokeDasharray="6 4"
            />
            {/* Clear of the dot, which stands at the right end with a hundred violins. */}
            <text x={GAIN.right - 14} y={gainY(db) - 5} textAnchor="end" className="fill-current">
              {c(key)}
            </text>
          </Fragment>
        ))}
      </g>
      <line x1={GAIN.left} y1={GAIN.base} x2={GAIN.right} y2={GAIN.base} stroke="currentColor" />
      <polyline points={curve} fill="none" stroke={hue(LEVEL_HUE)} strokeWidth={2.6} strokeLinejoin="round" />
      <circle cx={gainX(players)} cy={gainY(gainDb(players))} r={6} fill={hue(LEVEL_HUE)} />
    </svg>
  );
}

/** The trick's bars: a bar for each number that plays already, as tall as what the next one adds. */
const STEP = { width: 440, height: 236, left: 36, right: 424, top: 28, base: 192, most: 3.3 } as const;
const BARS = Array.from({ length: 20 }, (_, i) => i + 1);
const VALUED: readonly number[] = [1, 2, 3, 10];
const stepY = (db: number) => STEP.base - (db / STEP.most) * (STEP.base - STEP.top);

/** Why the eleventh is nothing: every newcomer adds the same power, but to more and more. */
export function StepChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const tr = (key: string) => t(`experiments.decibel.trick.${key}`);
  const wide = (STEP.right - STEP.left) / BARS.length;
  return (
    <svg
      viewBox={`0 0 ${STEP.width} ${STEP.height}`}
      role="img"
      aria-label={t("experiments.decibel.view_steps")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        <text x={STEP.left - 6} y={STEP.top - 10} textAnchor="end">
          dB
        </text>
        {[0, 1, 2, 3].map((db) => (
          <text key={db} x={STEP.left - 6} y={stepY(db) + 4} textAnchor="end">
            {formatNumber(db, 0, locale)}
          </text>
        ))}
        {BARS.map((n) => {
          const [x, y] = [STEP.left + (n - 1) * wide, stepY(stepDb(n))];
          return (
            <Fragment key={n}>
              <rect
                x={x + 2}
                y={y}
                width={wide - 4}
                height={STEP.base - y}
                fill={hue(LEVEL_HUE)}
                fillOpacity={stepDb(n) >= NOTICED_DB ? 1 : 0.45}
              />
              {VALUED.includes(n) && (
                <text x={x + wide / 2} y={y - 5} fontWeight={600} textAnchor="middle">
                  {formatNumber(stepDb(n), 1, locale)}
                </text>
              )}
              <text x={x + wide / 2} y={STEP.base + 17} textAnchor="middle">
                {formatNumber(n, 0, locale)}
              </text>
            </Fragment>
          );
        })}
        <text x={STEP.right} y={stepY(NOTICED_DB) - 7} fontSize={13} textAnchor="end">
          {tr("noticed")}
        </text>
        <text x={STEP.right} y={STEP.base + 35} textAnchor="end">
          {tr("axis")}
        </text>
      </g>
      <line
        x1={STEP.left}
        y1={stepY(NOTICED_DB)}
        x2={STEP.right}
        y2={stepY(NOTICED_DB)}
        stroke={hue(LOUD_HUE)}
        strokeWidth={1.8}
        strokeDasharray="6 4"
      />
      <line x1={STEP.left} y1={STEP.base} x2={STEP.right} y2={STEP.base} stroke="currentColor" />
    </svg>
  );
}
