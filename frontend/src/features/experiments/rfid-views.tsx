/**
 * The drawings of the page of the card without a battery: `SceneView`, `FieldChart`,
 * `AnswerView`, `TrickView`.
 *
 * Apart from `rfid-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `rfid-sections.tsx` the
 * text below it. Every number drawn is the port's (`simulate/rfid.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ampTurnsFor, fieldAM, figures, type RfidFigures, type Setup } from "./simulate/rfid";
import { STAGE, VIEW_FRAME } from "./stage";

const FIELD_HUE = 0;
const LAMP_HUE = 2;
const NEED_HUE = 4;
const BEST_HUE = 1;

/** The scene in its own units: the axis' height, the loop's place, units to a centimetre, the end of what it shows. */
const SCENE = { width: 560, height: 300, axis: 150, loop: 76, perCm: 10.6, right: 552 };
/** A card is 8.56 cm long; seen from its edge it is drawn thicker than it is. */
const CARD_LONG = 8.56;
const CARD_THICK = 6;
/** The arrows on the axis: one every so many centimetres, their longest, and the field that makes it, A/m. */
const ARROWS = { everyCm: 2.5, count: 17, long: 20, full: 4 };

const placeX = (cm: number) => SCENE.loop + cm * SCENE.perCm;

/** Words on a drawing with a rim of the ground's colour, so that a line behind them does not cross them. */
function Label({
  x,
  y,
  size = 13,
  anchor = "start",
  children,
}: {
  x: number;
  y: number;
  size?: number;
  anchor?: "start" | "middle" | "end";
  children: ReactNode;
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      textAnchor={anchor}
      className="fill-current"
      stroke="var(--bg-surface-2)"
      strokeWidth={size / 3}
      strokeLinejoin="round"
      paintOrder="stroke"
    >
      {children}
    </text>
  );
}

/** The field on the axis: arrows both ways, since it turns round and round, as long as it is strong. */
function FieldArrows({ setup, colour }: { setup: Setup; colour: string }) {
  const y = SCENE.axis;
  return (
    <g stroke={colour} fill={colour} strokeWidth={2} aria-hidden>
      {Array.from({ length: ARROWS.count }, (_, k) => {
        const cm = k * ARROWS.everyCm;
        const share = fieldAM(setup.amp_turns, setup.loop_cm / 100, cm / 100) / ARROWS.full;
        const half = (ARROWS.long * Math.min(1, share)) / 2;
        const x = placeX(cm);
        if (half < 2) return <circle key={k} cx={x} cy={y} r={0.4 + half / 2} />;
        const head = Math.min(4, half);
        const barb = (side: number) =>
          `M${x + side * (half - head)},${y - head} L${x + side * half},${y} L${x + side * (half - head)},${y + head}`;
        return (
          <g key={k} fill="none">
            <line x1={x - half} y1={y} x2={x + half} y2={y} />
            <path d={`${barb(-1)} ${barb(1)}`} />
          </g>
        );
      })}
    </g>
  );
}

/** The card's face, in the corner: four turns of its coil, the chip that lights up, and the capacitor if it has one. */
function CardFace({ awake, tuned, lamp }: { awake: boolean; tuned: boolean; lamp: string }) {
  const [x, y, width, height] = [440, 8, 112, 68];
  return (
    <g aria-hidden>
      <rect x={x} y={y} width={width} height={height} rx={6} fill="var(--bg-surface-2)" stroke="currentColor" />
      {[0, 1, 2, 3].map((turn) => (
        <rect
          key={turn}
          x={x + 6 + 3 * turn}
          y={y + 6 + 3 * turn}
          width={width - 12 - 6 * turn}
          height={height - 12 - 6 * turn}
          rx={4}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.6}
        />
      ))}
      <path d={`M${x + 15},${y + 34} H${x + 34} M${x + 50},${y + 34} H${x + 97}`} stroke="currentColor" />
      {awake && <rect x={x + 29} y={y + 21} width={26} height={26} rx={6} fill={lamp} fillOpacity={0.35} />}
      <rect
        x={x + 34}
        y={y + 26}
        width={16}
        height={16}
        rx={2}
        fill={awake ? lamp : "var(--bg-surface-2)"}
        stroke="currentColor"
      />
      {tuned && (
        <path
          d={`M${x + 70},${y + 34} V${y + 41} M${x + 63},${y + 41} H${x + 77} M${x + 63},${y + 45} H${x + 77} M${x + 70},${y + 45} V${y + 53}`}
          stroke="currentColor"
          strokeWidth={1.6}
          fill="none"
        />
      )}
    </g>
  );
}

/** The card from its edge at its place on the axis, tilted, its chip lit or dark. */
function CardEdge({ setup, awake, lamp }: { setup: Setup; awake: boolean; lamp: string }) {
  const x = placeX(setup.distance_cm);
  const long = CARD_LONG * SCENE.perCm;
  return (
    <g aria-hidden>
      {awake && <circle cx={x} cy={SCENE.axis} r={20} fill={lamp} fillOpacity={0.35} />}
      <rect
        x={x - CARD_THICK / 2}
        y={SCENE.axis - long / 2}
        width={CARD_THICK}
        height={long}
        rx={2}
        fill="currentColor"
        transform={`rotate(${setup.tilt_deg} ${x} ${SCENE.axis})`}
      />
      <circle
        cx={x}
        cy={SCENE.axis}
        r={7}
        fill={awake ? lamp : "var(--bg-surface-2)"}
        stroke="currentColor"
        strokeWidth={2}
      />
    </g>
  );
}

/**
 * The reader's loop on the left, seen slantwise, the field on its axis as arrows, and the card
 * from its edge at its distance and tilt; shaded how far this card works. In the corner the card's
 * face with coil, chip and capacitor.
 */
export function SceneView({ setup, shown }: { setup: Setup; shown: RfidFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const cm = (v: number) => formatNumber(v, 1, locale);
  const lamp = hue(LAMP_HUE);
  const { loop, axis, right, height } = SCENE;
  const radius = setup.loop_cm * SCENE.perCm;
  const end = shown.reach_cm === null ? null : Math.min(right, placeX(shown.reach_cm));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${height}`}
      role="img"
      aria-label={t("experiments.rfid.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {end !== null && (
        <>
          <rect x={loop} y={axis - 60} width={end - loop} height={120} fill={lamp} fillOpacity={0.14} />
          <line x1={end} y1={axis - 60} x2={end} y2={height - 12} stroke="currentColor" strokeDasharray="4 3" />
        </>
      )}
      <FieldArrows setup={setup} colour={hue(FIELD_HUE)} />
      <ellipse cx={loop} cy={axis} rx={radius * 0.22} ry={radius} fill="none" stroke={hue(FIELD_HUE)} strokeWidth={4} />
      <path
        d={`M${loop - 3},${axis + radius} V${height - 16} M${loop + 3},${axis + radius} V${height - 16}`}
        stroke="currentColor"
        strokeWidth={1.6}
        aria-hidden
      />
      <CardEdge setup={setup} awake={shown.awake} lamp={lamp} />
      <CardFace awake={shown.awake} tuned={setup.circuit === "tuned"} lamp={lamp} />
      <Label x={loop - 8} y={height - 6} size={12} anchor="end">
        {t("experiments.rfid.scene.reader")}
      </Label>
      <Label x={placeX(setup.distance_cm)} y={90} anchor="middle">
        {`${cm(setup.distance_cm)} cm`}
      </Label>
      {end !== null && shown.reach_cm !== null && (
        <Label x={end + (end > 330 ? -5 : 5)} y={height - 14} size={12} anchor={end > 330 ? "end" : "start"}>
          {t("experiments.rfid.scene.reach", { cm: cm(shown.reach_cm) })}
        </Label>
      )}
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 180, left: 34, right: 308, base: 146, top: 24 };

/**
 * The field on the loop's axis over the distance, with what this card needs as a dashed line; shaded
 * where the field is enough. The dot is the card. Twice as wide once card or reach are past 20 cm.
 */
export function FieldChart({ setup, shown }: { setup: Setup; shown: RfidFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top } = CHART;
  const span = Math.max(setup.distance_cm, shown.reach_cm ?? 0) > 20 ? 40 : 20;
  const most = shown.centre_a_m * 1.08;
  const x = (cm: number) => left + (Math.min(cm, span) / span) * (right - left);
  const y = (h: number) => base - (Math.min(h, most) / most) * (base - top);
  const field = (cm: number) => fieldAM(setup.amp_turns, setup.loop_cm / 100, cm / 100);
  const points = Array.from({ length: 81 }, (_, i) => (i * span) / 80)
    .map((cm) => `${x(cm).toFixed(1)},${y(field(cm)).toFixed(1)}`)
    .join(" ");
  const need = shown.need_a_m;
  const line = need === null ? 0 : y(need);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.rfid.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shown.reach_cm !== null && (
        <rect
          x={left}
          y={top}
          width={x(shown.reach_cm) - left}
          height={base - top}
          fill={hue(LAMP_HUE)}
          fillOpacity={0.14}
        />
      )}
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <polyline points={points} fill="none" stroke={hue(FIELD_HUE)} strokeWidth={2} />
      {need !== null && (
        <>
          <line
            x1={left}
            y1={line}
            x2={right}
            y2={line}
            stroke={hue(NEED_HUE)}
            strokeDasharray="4 3"
            strokeWidth={1.6}
          />
          <Label x={right} y={line < top + 14 ? line + 12 : line - 5} size={9} anchor="end">
            {t("experiments.rfid.chart.need", { field: formatNumber(need, 2, locale) })}
          </Label>
        </>
      )}
      <circle cx={x(setup.distance_cm)} cy={y(shown.field_a_m)} r={4.5} fill={hue(FIELD_HUE)} stroke="currentColor" />
      <Label x={left - 4} y={y(shown.centre_a_m) + 3} size={9} anchor="end">
        {formatNumber(shown.centre_a_m, 1, locale)}
      </Label>
      {[0, span / 2, span].map((cm) => (
        <Label key={cm} x={x(cm)} y={base + 12} size={9} anchor="middle">
          {formatNumber(cm, 0, locale)}
        </Label>
      ))}
      <Label x={4} y={11} size={9}>
        {t("experiments.rfid.chart.up")}
      </Label>
      <Label x={(left + right) / 2} y={CHART.height - 6} size={9} anchor="middle">
        {t("experiments.rfid.chart.along")}
      </Label>
    </svg>
  );
}

/** The answer's drawing in its own units: the switch's two levels, the voltage's middle and height. */
const ANSWER = { width: 320, height: 150, left: 10, right: 310, on: 22, off: 44, middle: 106, tall: 32 };
/** Four bits: whether the pulses fill the first or the second half of each; eight pulses would fill a whole bit. */
const FIRST_HALF = [true, false, true, true];
const PULSES = 8;

/** Whether the chip has its second resistance connected in each half of every pulse, along the four bits. */
const SWITCHED = FIRST_HALF.flatMap((first) =>
  Array.from({ length: 2 * PULSES }, (_, k) => k % 2 === 0 && k < PULSES === first),
);

/** The largest power of ten that keeps the drawn change at two fifths of the voltage or less. */
const magnified = (share: number) => 10 ** Math.floor(Math.log10(0.4 / share));

/**
 * Four bits of the card's answer: above, when it connects its second resistance; below, how high
 * the voltage on the reader's loop swings meanwhile, the change drawn many times as large as it is.
 */
export function AnswerView({ shown }: { shown: RfidFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, on, off, middle, tall } = ANSWER;
  const times = shown.awake ? magnified(shown.answer_share) : 1;
  const drop = shown.awake ? shown.answer_share * times * tall : 0;
  const wide = (right - left) / SWITCHED.length;
  const along = (level: (busy: boolean) => number) =>
    SWITCHED.map((busy, k) => {
      const y = level(busy && shown.awake).toFixed(1);
      return `${(left + k * wide).toFixed(1)},${y} ${(left + (k + 1) * wide).toFixed(1)},${y}`;
    });
  const upper = along((busy) => middle - tall + (busy ? drop : 0));
  const lower = along((busy) => middle + tall - (busy ? drop : 0));
  const under = lower
    .map((pair) => pair.split(" ").reverse().join(" "))
    .reverse()
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${ANSWER.width} ${ANSWER.height}`}
      role="img"
      aria-label={t("experiments.rfid.view_answer")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[1, 2, 3].map((bit) => {
        const x = left + (bit * (right - left)) / 4;
        // Broken where the lower drawing's words stand.
        return <path key={bit} d={`M${x},16 V54 M${x},71 V144`} stroke="currentColor" strokeOpacity={0.35} />;
      })}
      <polyline
        points={along((busy) => (busy ? on : off)).join(" ")}
        fill="none"
        stroke={hue(LAMP_HUE)}
        strokeWidth={1.8}
      />
      <polygon
        points={`${upper.join(" ")} ${under}`}
        fill={hue(FIELD_HUE)}
        fillOpacity={0.4}
        stroke={hue(FIELD_HUE)}
        strokeWidth={1.4}
      />
      <Label x={left} y={12} size={9}>
        {t(shown.awake ? "experiments.rfid.answer.switch" : "experiments.rfid.answer.silent")}
      </Label>
      <Label x={left} y={66} size={9}>
        {shown.awake
          ? t("experiments.rfid.answer.voltage", { n: formatNumber(times, 0, locale) })
          : t("experiments.rfid.answer.steady")}
      </Label>
    </svg>
  );
}

/** The trick's chart: ampere-turns on a track of five powers of ten over a metre. */
const TRICK = { width: 320, height: 192, left: 34, right: 308, base: 160, top: 24, low: 0.01, decades: 5, far: 100 };

/**
 * What it takes to wake the page's card over a metre: with the page's loop, and with the loop that
 * suits each distance best, √2 times as large; dashed what the reader has.
 */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, base, top, low, decades, far } = TRICK;
  const need = figures(setup).need_a_m ?? 0;
  const x = (cm: number) => left + (cm / far) * (right - left);
  const y = (turns: number) => base - (Math.max(0, Math.log10(turns / low)) / decades) * (base - top);
  const curve = (loopM: (m: number) => number) =>
    Array.from({ length: 100 }, (_, i) => i + 1)
      .map((cm) => `${x(cm).toFixed(1)},${y(ampTurnsFor(need, loopM(cm / 100), cm / 100)).toFixed(1)}`)
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.rfid.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line
        x1={left}
        y1={y(setup.amp_turns)}
        x2={right}
        y2={y(setup.amp_turns)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <polyline points={curve(() => setup.loop_cm / 100)} fill="none" stroke={hue(FIELD_HUE)} strokeWidth={2} />
      <polyline points={curve((m) => Math.SQRT2 * m)} fill="none" stroke={hue(BEST_HUE)} strokeWidth={2} />
      <Label x={right} y={72} size={9} anchor="end">
        {t("experiments.rfid.trick.same")}
      </Label>
      <Label x={right} y={88} size={9} anchor="end">
        {t("experiments.rfid.trick.best")}
      </Label>
      <Label x={right} y={y(setup.amp_turns) + 11} size={9} anchor="end">
        {t("experiments.rfid.trick.now", { n: formatNumber(setup.amp_turns, 1, locale) })}
      </Label>
      {[0.01, 1, 100].map((turns) => (
        <Label key={turns} x={left - 4} y={y(turns) + 3} size={9} anchor="end">
          {formatNumber(turns, turns < 1 ? 2 : 0, locale)}
        </Label>
      ))}
      {[0, 50, 100].map((cm) => (
        <Label key={cm} x={x(cm)} y={base + 12} size={9} anchor="middle">
          {formatNumber(cm, 0, locale)}
        </Label>
      ))}
      <Label x={4} y={11} size={9}>
        {t("experiments.rfid.trick.up")}
      </Label>
      <Label x={(left + right) / 2} y={TRICK.height - 4} size={9} anchor="middle">
        {t("experiments.rfid.chart.along")}
      </Label>
    </svg>
  );
}
