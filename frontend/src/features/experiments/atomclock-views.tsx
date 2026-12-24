/**
 * The drawings of the caesium fountain's page: `SceneView`, `FringeChart`, `ErrorChart`.
 *
 * Apart from `atomclock-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `atomclock-sections.tsx` the text below it, and this
 * file the drawings. Every share, height and time drawn is the port's
 * (`simulate/atomclock.ts`); the heights are to scale, the cloud and the box are not.
 */

import { memo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BOX_M,
  cloudM,
  COUNT_M,
  MOST_OFFSET_HZ,
  MOST_PAIRS,
  passesS,
  SETTLING,
  share,
  type Setup,
} from "./simulate/atomclock";
import { STAGE, VIEW_FRAME } from "./stage";

const START_HUE = 0;
const CHANGED_HUE = 4;

/** The scene in its own units: the shaft's middle, the floor, a metre, half the shaft's width. */
const SCENE = { width: 560, height: 300, x: 88, floor: 284, perM: 158, half: 46 };
const DIAL = { x: 420, y: 92, r: 62 };
const BAR = { x: 296, y: 236, width: 248, height: 16 };
/** The atoms drawn for the whole cloud, by the golden angle, and how far they lie from its middle. */
const DRAWN = 24;
const PLACES = Array.from({ length: DRAWN }, (_, i) => {
  const r = 19 * Math.sqrt((i + 0.5) / DRAWN);
  const a = i * 2.399963229728653;
  return [r * Math.cos(a), r * Math.sin(a)] as const;
});
const heightY = (m: number) => SCENE.floor - m * SCENE.perM;

/** One atom: in its first state, in the other, or between two flashes in both at once. */
function AtomDot({ x, y, state }: { x: number; y: number; state: "start" | "both" | "changed" }) {
  const hue = useChartHue();
  if (state !== "both") {
    return <circle cx={x} cy={y} r={3.6} fill={hue(state === "start" ? START_HUE : CHANGED_HUE)} />;
  }
  return (
    <>
      <path d={`M${x},${y - 3.6} a3.6,3.6 0 0 0 0,7.2 z`} fill={hue(START_HUE)} />
      <path d={`M${x},${y - 3.6} a3.6,3.6 0 0 1 0,7.2 z`} fill={hue(CHANGED_HUE)} />
    </>
  );
}

/** How far the microwave has run ahead of the atoms since the first flash, as a hand on a dial. */
function LeadDial({ turns }: { turns: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { x, y, r } = DIAL;
  const a = 2 * Math.PI * turns;
  return (
    <>
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeOpacity={0.6} strokeWidth={2} />
      {[0, 1, 2, 3].map((k) => (
        <line
          key={k}
          x1={x}
          y1={y - r}
          x2={x}
          y2={y - r + 9}
          stroke="currentColor"
          strokeWidth={2}
          transform={`rotate(${90 * k} ${x} ${y})`}
        />
      ))}
      <line x1={x} y1={y} x2={x} y2={y - r + 12} stroke={hue(START_HUE)} strokeWidth={6} strokeLinecap="round" />
      <line
        x1={x}
        y1={y}
        x2={x + (r - 12) * Math.sin(a)}
        y2={y - (r - 12) * Math.cos(a)}
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <text x={x} y={y + r + 24} fontSize={17} textAnchor="middle" className="fill-current">
        {t("experiments.atomclock.scene.lead", { turns: formatNumber(turns, 2, locale) })}
      </text>
    </>
  );
}

/** The shaft, the box with the microwave in it (lit while an atom passes) and the counting beam. */
function Shaft({ apexCm, lit }: { apexCm: number; lit: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, half } = SCENE;
  const [box, beam, apex] = [heightY(BOX_M), heightY(COUNT_M), heightY(BOX_M + apexCm / 100)];
  const right = x + half + 10;
  return (
    <>
      <path d={`M${x - half},6 V${SCENE.floor + 8} H${x + half} V6`} fill="none" stroke="currentColor" />
      {[x - half, x + 24].map((left) => (
        <rect
          key={left}
          x={left}
          y={box - 11}
          width={half - 24}
          height={22}
          fill={lit ? hue(1) : "currentColor"}
          fillOpacity={lit ? 1 : 0.45}
        />
      ))}
      {lit && <rect x={x - 24} y={box - 11} width={48} height={22} fill={hue(1)} fillOpacity={0.35} />}
      <line x1={x - half} y1={beam} x2={x + half} y2={beam} stroke={hue(CHANGED_HUE)} strokeWidth={2} />
      <line
        x1={x - half}
        y1={apex}
        x2={x + half}
        y2={apex}
        stroke="currentColor"
        strokeDasharray="4 4"
        strokeOpacity={0.7}
      />
      <text x={right} y={box + 6} fontSize={17} className="fill-current">
        {t("experiments.atomclock.scene.box")}
      </text>
      <text x={right} y={beam + 6} fontSize={17} className="fill-current">
        {t("experiments.atomclock.scene.count")}
      </text>
    </>
  );
}

/**
 * The fountain at one moment of a toss: the cloud, its atoms' states, the two hands since the
 * first flash, and the share counted at the end of the last toss.
 */
export function SceneView({
  setup,
  asked,
  t: at,
  counted,
}: {
  setup: Setup;
  /** How far off the microwave is during this toss, Hz. */
  asked: number;
  /** Seconds since the toss. */
  t: number;
  /** The share the last finished toss found; none before the first. */
  counted: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [up, down] = passesS(setup.height_cm);
  const two = setup.flashes === 2;
  const y = heightY(cloudM(setup.height_cm, at));
  const done = at >= (two ? down : up);
  const changed = Math.round(DRAWN * share(setup, asked));
  const turns = asked * Math.min(Math.max(at - up, 0), down - up);
  const stateOf = (i: number) =>
    done ? ((i * 7) % DRAWN < changed ? "changed" : "start") : at < up ? "start" : "both";
  const lit = Math.abs(at - up) < 0.02 || (two && Math.abs(at - down) < 0.02);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.atomclock.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Shaft apexCm={setup.height_cm} lit={lit} />
      {PLACES.map(([dx, dy], i) => (
        <AtomDot key={i} x={SCENE.x + dx} y={y - 8 + dy * 0.8} state={stateOf(i)} />
      ))}
      {two && <LeadDial turns={turns} />}
      <text x={BAR.x} y={BAR.y - 12} fontSize={17} className="fill-current">
        {counted === null
          ? t("experiments.atomclock.scene.nothing")
          : t("experiments.atomclock.scene.changed", { share: formatNumber(100 * counted, 1, locale) })}
      </text>
      <rect x={BAR.x} y={BAR.y} width={BAR.width} height={BAR.height} fill={hue(START_HUE)} fillOpacity={0.35} />
      {counted !== null && (
        <rect x={BAR.x} y={BAR.y} width={BAR.width * counted} height={BAR.height} fill={hue(CHANGED_HUE)} />
      )}
    </svg>
  );
}

/** The fringes: how far off the microwave is, Hz, to the right, the share that changes upwards. */
const FRINGE = { width: 360, height: 212, left: 42, right: 350, base: 166, top: 14 };
const offsetX = (hz: number) =>
  FRINGE.left + ((hz + MOST_OFFSET_HZ) / (2 * MOST_OFFSET_HZ)) * (FRINGE.right - FRINGE.left);
const shareY = (part: number) => FRINGE.base - part * (FRINGE.base - FRINGE.top);
const TICKS = [-4, -2, 0, 2, 4];

/** The arrow in the margin for a pitch `hz` past the window, between the labels of 50 and 100 %. */
const beyond = (hz: number) => {
  const [x, y, way] = [hz > 0 ? FRINGE.right : FRINGE.left, shareY(0.75), Math.sign(hz)];
  return `M${x + 2 * way},${y - 6} L${x + 9 * way},${y} L${x + 2 * way},${y + 6} Z`;
};

/** The share over the whole window, as a polyline's points. */
const curveOf = (setup: Setup) =>
  Array.from({ length: 501 }, (_, i) => -MOST_OFFSET_HZ + i * 0.02)
    .map((hz) => `${offsetX(hz).toFixed(1)},${shareY(share(setup, hz)).toFixed(1)}`)
    .join(" ");

/** One toss: how far off the microwave was, and the share the atoms answered with. */
export interface Answer {
  offset_hz: number;
  share: number;
}

/**
 * How many atoms change for a microwave this far off: the engine's curve, a dot for each toss,
 * and a line where the clock asks. With `both`, one flash's curve over two flashes'.
 */
export const FringeChart = memo(function FringeChart({
  setup,
  answers = [],
  asking = [],
  both = false,
}: {
  setup: Setup;
  answers?: readonly Answer[];
  asking?: readonly number[];
  both?: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  return (
    <svg
      viewBox={`0 0 ${FRINGE.width} ${FRINGE.height}`}
      role="img"
      aria-label={t(`experiments.atomclock.${both ? "view_both" : "view_fringes"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${FRINGE.left},${FRINGE.top} V${FRINGE.base} H${FRINGE.right}`} fill="none" stroke="currentColor" />
      {[0, 0.5, 1].map((part) => (
        <text
          key={part}
          x={FRINGE.left - 5}
          y={shareY(part) + 4}
          fontSize={11}
          textAnchor="end"
          className="fill-current"
        >
          {`${100 * part} %`}
        </text>
      ))}
      {TICKS.map((hz) => (
        <text key={hz} x={offsetX(hz)} y={FRINGE.base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      {asking.map((hz, i) =>
        Math.abs(hz) <= MOST_OFFSET_HZ ? (
          <line
            key={i}
            x1={offsetX(hz)}
            y1={FRINGE.top}
            x2={offsetX(hz)}
            y2={FRINGE.base}
            stroke="currentColor"
            strokeDasharray="4 3"
          />
        ) : (
          // A clock on an outer fringe asks past the window: an arrow in the margin that way.
          <path key={i} d={beyond(hz)} fill="currentColor" data-beyond />
        ),
      )}
      <polyline points={curveOf(setup)} fill="none" stroke={hue(START_HUE)} strokeWidth={2} />
      {both && (
        <polyline points={curveOf({ ...setup, flashes: 1 })} fill="none" stroke={hue(CHANGED_HUE)} strokeWidth={3} />
      )}
      {answers.map((answer, i) => (
        <circle key={i} cx={offsetX(answer.offset_hz)} cy={shareY(answer.share)} r={2.6} fill={hue(CHANGED_HUE)} />
      ))}
      <text x={FRINGE.right} y={FRINGE.height - 8} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.atomclock.fringes.axis")}
      </text>
    </svg>
  );
});

/** The clock's error: tosses to the right, the mean's share of the caesium's pitch upwards, both by tens. */
const ERROR = { width: 360, height: 212, left: 46, right: 338, base: 166, top: 14, low: -17, high: -8 };
const tossX = (n: number) => ERROR.left + (Math.log10(n) / Math.log10(2 * MOST_PAIRS)) * (ERROR.right - ERROR.left);
const errorY = (e: number) => {
  const power = Math.min(ERROR.high, Math.max(ERROR.low, Math.log10(Math.max(e, 1e-30))));
  return ERROR.base - ((power - ERROR.low) / (ERROR.high - ERROR.low)) * (ERROR.base - ERROR.top);
};
const POWERS = [
  [-16, "10⁻¹⁶"],
  [-14, "10⁻¹⁴"],
  [-12, "10⁻¹²"],
  [-10, "10⁻¹⁰"],
] as const;

/** The mean of what the clock has read so far, against what chance alone would leave open. */
export function ErrorChart({ errors, toss }: { errors: readonly (readonly [number, number])[]; toss: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const line = [2, 2 * MOST_PAIRS].map((n) => `${tossX(n)},${errorY(toss / Math.sqrt(n))}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${ERROR.width} ${ERROR.height}`}
      role="img"
      aria-label={t("experiments.atomclock.view_error", { settling: 2 * SETTLING })}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <path d={`M${ERROR.left},${ERROR.top} V${ERROR.base} H${ERROR.right}`} fill="none" stroke="currentColor" />
      {POWERS.map(([power, text]) => (
        <text
          key={power}
          x={ERROR.left - 5}
          y={errorY(10 ** power) + 4}
          fontSize={11}
          textAnchor="end"
          className="fill-current"
        >
          {text}
        </text>
      ))}
      {[10, 100, 1000, 10_000].map((n) => (
        <text key={n} x={tossX(n)} y={ERROR.base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(n, 0, locale)}
        </text>
      ))}
      <polyline points={line} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 4" />
      <polyline
        points={errors.map(([n, e]) => `${tossX(n).toFixed(1)},${errorY(e).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(CHANGED_HUE)}
        strokeWidth={2.5}
      />
      <text x={ERROR.right} y={ERROR.height - 8} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.atomclock.error.axis")}
      </text>
    </svg>
  );
}
