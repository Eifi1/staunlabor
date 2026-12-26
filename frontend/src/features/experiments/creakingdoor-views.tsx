/**
 * The drawings of the page of the creaking door: `BoxView`, `PullChart`, `RegimeMap`, `FaultView`.
 *
 * Apart from `creakingdoor-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `creakingdoor-sections.tsx` the text below it. Every number drawn is the port's (`simulate/creakingdoor.ts`). All are 360 wide, so
 * that on a phone their words keep their size.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SHOWN_S, type Run } from "./creakingdoor-run";
import {
  BLOCKS,
  BORDER_N_M,
  SPEEDS_M_S,
  SPRINGS_N_M,
  fault,
  holdN,
  type Box,
  type BoxFigures,
} from "./simulate/creakingdoor";
import { STAGE, VIEW_FRAME } from "./stage";

const BOX_HUE = 1;
const JERK_HUE = 2;
const GLIDE_HUE = 4;

/** The scene in its own units, `m` of them to a metre: the wall, the box's left edge with the spring at rest, the belt. */
const SCENE = { width: 360, height: 150, m: 660, wall: 16, box: 100, wide: 50, tall: 40, belt: 104 } as const;
/** The marks on the belt, m apart. */
const MARKS_M = 0.2;
const COILS = 12;

/** A spring from `from` to `to`, as a zigzag with a straight end at each side. */
function coils(from: number, to: number, y: number): string {
  const length = to - from - 12;
  const zigzag = Array.from({ length: COILS }, (_, i) => {
    const x = from + 6 + ((i + 0.5) * length) / COILS;
    return `${x.toFixed(1)},${y + (i % 2 === 0 ? -7 : 7)}`;
  });
  return [`${from},${y}`, `${from + 6},${y}`, ...zigzag, `${to - 6},${y}`, `${to},${y}`].join(" ");
}

/** The box on the running belt, tied to the wall by its spring. */
export function BoxView({ box, run }: { box: Box; run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { now, belt_m } = run;
  const x = SCENE.box + now.stretch_m * SCENE.m;
  const top = SCENE.belt - SCENE.tall;
  const apart = MARKS_M * SCENE.m;
  const first = ((belt_m % MARKS_M) / MARKS_M) * apart;
  const middle = top + SCENE.tall / 2;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.creakingdoor.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={0} y={30} width={SCENE.wall} height={SCENE.belt - 30} fill="currentColor" opacity={0.3} />
      <polyline
        points={coils(SCENE.wall, x, middle)}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <rect x={x} y={top} width={SCENE.wide} height={SCENE.tall} rx={3} fill={hue(now.sticks ? JERK_HUE : BOX_HUE)} />
      <rect x={0} y={SCENE.belt} width={SCENE.width} height={10} fill="currentColor" opacity={0.35} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={first + i * apart} y={SCENE.belt} width={5} height={10} fill="currentColor" />
      ))}
      <text x={12} y={20} fontSize={12} className="fill-current">
        {t(`experiments.creakingdoor.scene.${now.sticks ? "sticks" : "slides"}`)}
      </text>
      <text x={12} y={136} fontSize={12} className="fill-current">
        {`→ ${formatNumber(box.speed_m_s * 100, 0, locale)} cm/s`}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 360, height: 200, left: 40, right: 348, top: 30, base: 166 } as const;

/** The spring's pull over the last seconds, and the most that friction holds at rest. */
export function PullChart({ box, run }: { box: Box; run: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { readings } = run;
  const pulls = readings.map((reading) => reading.stretch_m * box.spring_n_m);
  const hold = holdN(box);
  const most = Math.max(1.4 * hold, ...pulls);
  const least = Math.min(0, ...pulls);
  const x = (i: number) => CHART.right - ((readings.length - 1 - i) / readings.length) * (CHART.right - CHART.left);
  const y = (pull: number) => CHART.base - ((pull - least) / (most - least)) * (CHART.base - CHART.top);
  const line = pulls.map((pull, i) => (i % 2 === 0 ? "" : `${x(i).toFixed(1)},${y(pull).toFixed(1)} `)).join("");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.creakingdoor.view_pull")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={y(0)} x2={CHART.right} y2={y(0)} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={y(hold)}
        x2={CHART.right}
        y2={y(hold)}
        stroke={hue(JERK_HUE)}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <polyline points={line} fill="none" stroke={hue(BOX_HUE)} strokeWidth={2.2} strokeLinejoin="round" />
      <line x1={CHART.left} y1={14} x2={CHART.left + 18} y2={14} stroke={hue(JERK_HUE)} strokeDasharray="5 4" />
      <text x={CHART.left + 24} y={18} fontSize={11} className="fill-current">
        {t("experiments.creakingdoor.chart.hold")}
      </text>
      <text x={CHART.left - 5} y={y(0) + 4} fontSize={11} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.left - 5} y={y(hold) + 4} fontSize={11} textAnchor="end" className="fill-current">
        {formatNumber(hold, 1, locale)}
      </text>
      <text x={CHART.left - 5} y={18} fontSize={11} textAnchor="end" className="fill-current">
        N
      </text>
      <text x={CHART.left} y={188} fontSize={11} className="fill-current">
        {`−${SHOWN_S} s`}
      </text>
      <text x={CHART.right} y={188} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.creakingdoor.chart.now")}
      </text>
    </svg>
  );
}

/** Where the box jerks, where it glides and where either can be, over the belt's speed and the spring. */
export function RegimeMap({ box, shown }: { box: Box; shown: BoxFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [, fastest] = SPEEDS_M_S;
  const [softest, stiffest] = SPRINGS_N_M;
  const x = (speed: number) => CHART.left + (Math.min(speed, fastest) / fastest) * (CHART.right - CHART.left);
  const y = (spring: number) =>
    CHART.base - (Math.log(spring / softest) / Math.log(stiffest / softest)) * (CHART.base - CHART.top);
  const from = x(shown.glide_from_m_s);
  const border = shown.curve.map((speed, i) => `${Math.max(from, x(speed)).toFixed(1)},${y(BORDER_N_M[i])}`);
  const legend = [
    { key: "jerks", at: CHART.left, colour: hue(JERK_HUE), opacity: 0.6 },
    { key: "either", at: CHART.left + 88, colour: hue(JERK_HUE), opacity: 0.25 },
    { key: "glides", at: CHART.left + 206, colour: hue(GLIDE_HUE), opacity: 0.25 },
  ];
  const [jerks, either, glides] = legend;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.creakingdoor.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon
        points={`${border.join(" ")} ${CHART.right},${CHART.top} ${CHART.right},${CHART.base}`}
        fill={glides.colour}
        opacity={glides.opacity}
      />
      <polygon
        points={`${from},${CHART.base} ${border.join(" ")} ${from},${CHART.top}`}
        fill={either.colour}
        opacity={either.opacity}
      />
      <rect
        x={CHART.left}
        y={CHART.top}
        width={from - CHART.left}
        height={CHART.base - CHART.top}
        fill={jerks.colour}
        opacity={jerks.opacity}
      />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <circle
        cx={x(box.speed_m_s)}
        cy={y(box.spring_n_m)}
        r={5}
        fill="currentColor"
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
      {legend.map(({ key, at, colour, opacity }) => (
        <g key={key}>
          <rect x={at} y={8} width={12} height={12} fill={colour} opacity={opacity} />
          <text x={at + 16} y={18} fontSize={11} className="fill-current">
            {t(`experiments.creakingdoor.map.${key}`)}
          </text>
        </g>
      ))}
      {[50, 100, 200, 500].map((spring) => (
        <text key={spring} x={CHART.left - 5} y={y(spring) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {spring}
        </text>
      ))}
      <text x={CHART.left - 5} y={18} fontSize={11} textAnchor="end" className="fill-current">
        N/m
      </text>
      {[0, 0.1, 0.2, 0.3, 0.4].map((speed) => (
        <text key={speed} x={x(speed)} y={182} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(speed * 100, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={182} fontSize={11} textAnchor="end" className="fill-current">
        cm/s
      </text>
    </svg>
  );
}

const FAULT = { width: 360, height: 240, left: 34, right: 350, top: 28, base: 206 } as const;
/** From so many blocks on a quake is drawn as a large one: half the fault. */
const LARGE = BLOCKS / 2;

/** The fault's quakes: each a line over the blocks that slid, where the plate had got to by then. */
export function FaultView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const quakes = useMemo(() => fault(), []);
  const begin = quakes[0].plate;
  const way = quakes[quakes.length - 1].plate - begin;
  const x = (plate: number) => FAULT.left + 4 + ((plate - begin) / way) * (FAULT.right - FAULT.left - 8);
  const y = (block: number) => FAULT.base - (block / BLOCKS) * (FAULT.base - FAULT.top);
  return (
    <svg
      viewBox={`0 0 ${FAULT.width} ${FAULT.height}`}
      role="img"
      aria-label={t("experiments.creakingdoor.view_fault")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {quakes.map(({ plate, first, last }, i) => {
        const large = last - first + 1 >= LARGE;
        return (
          <line
            key={i}
            x1={x(plate)}
            y1={y(first - 1)}
            x2={x(plate)}
            y2={y(last)}
            stroke={hue(large ? JERK_HUE : BOX_HUE)}
            strokeWidth={large ? 3 : 2}
          />
        );
      })}
      <line x1={FAULT.left} y1={FAULT.top} x2={FAULT.left} y2={FAULT.base} stroke="currentColor" />
      <line x1={FAULT.left} y1={FAULT.base} x2={FAULT.right} y2={FAULT.base} stroke="currentColor" />
      <text x={8} y={18} fontSize={11} className="fill-current">
        {t("experiments.creakingdoor.fault.blocks")}
      </text>
      {[1, BLOCKS].map((block) => (
        <text key={block} x={FAULT.left - 5} y={y(block) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {block}
        </text>
      ))}
      <text x={FAULT.right} y={225} fontSize={11} textAnchor="end" className="fill-current">
        {`${t("experiments.creakingdoor.fault.way")} →`}
      </text>
    </svg>
  );
}
