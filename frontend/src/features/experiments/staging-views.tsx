/**
 * The drawings of the rocket in stages: `SceneView`, `PayloadChart`, `TrickView`.
 *
 * The page (`staging-page.tsx`) holds the state and the play,
 * `staging-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/staging.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  LAUNCH_T,
  moment,
  MOON_KM_S,
  mostPayload,
  ORBIT_KM_S,
  payloadT,
  stagesOf,
  STAGES_MOST,
  type Rocket,
  type StagingFigures,
} from "./simulate/staging";
import { STAGE, VIEW_FRAME } from "./stage";

const FUEL_HUE = 1;
const SPEED_HUE = 2;

/** The scene in its own units: the rocket's middle, top, foot and greatest width; the ladder of speed
 *  with its foot, its top and the least speed it reaches up to, in km/s. */
const SCENE = { width: 440, height: 300 } as const;
const BODY = { x: 90, top: 14, foot: 246, wide: 108 } as const;
const LADDER = { x: 236, wide: 26, base: 270, top: 20, least: 14 } as const;
/** How many times as tall as wide a stage and the payload's nose are drawn. */
const SLENDER = { stage: 1.8, nose: 2.5 } as const;

interface Piece {
  y: number;
  w: number;
  h: number;
}

/** Every stage's box from the bottom up, and the nose: areas as the masses, scaled to fill the drawing. */
function layout(r: Rocket): { boxes: Piece[]; nose: Piece } {
  const payload = payloadT(r);
  const masses = stagesOf(r).map((s) => s.fuel_t + s.empty_t);
  const boxes = masses.map((m) => ({ w: Math.sqrt(m / SLENDER.stage), h: Math.sqrt(m * SLENDER.stage) }));
  const across = Math.sqrt((2 * payload) / SLENDER.nose);
  const nose = { w: across, h: across * SLENDER.nose };
  const tall = boxes.reduce((all, b) => all + b.h, nose.h);
  const scale = Math.min((BODY.foot - BODY.top) / tall, BODY.wide / Math.max(boxes[0].w, nose.w));
  let foot: number = BODY.foot;
  const place = ({ w, h }: { w: number; h: number }) => {
    foot -= h * scale;
    return { y: foot, w: w * scale, h: h * scale };
  };
  return { boxes: boxes.map(place), nose: place(nose) };
}

/** One stage: its fuel as far as it is left, tank and engines as a grey foot, an outline round both. */
function StageBox({ box, empty, left }: { box: Piece; empty: number; left: number }) {
  const hue = useChartHue();
  const x = BODY.x - box.w / 2;
  const foot = box.h * empty;
  const fuel = (box.h - foot) * left;
  return (
    <>
      <rect x={x} y={box.y} width={box.w} height={box.h} fill="var(--bg-surface-2)" />
      <rect x={x} y={box.y + box.h - foot - fuel} width={box.w} height={fuel} fill={hue(FUEL_HUE)} fillOpacity={0.8} />
      <rect x={x} y={box.y + box.h - foot} width={box.w} height={foot} className="fill-current" fillOpacity={0.5} />
      <rect x={x} y={box.y} width={box.w} height={box.h} fill="none" stroke="currentColor" strokeWidth={1.5} />
    </>
  );
}

/** The rocket after `burnt` stages' worth of fuel; a dropped stage falls away and fades. */
function RocketBody({ rocket, burnt }: { rocket: Rocket; burnt: number }) {
  const hue = useChartHue();
  const now = moment(rocket, burnt);
  const stages = stagesOf(rocket);
  const { boxes, nose } = layout(rocket);
  const drops = rocket.tanks === "drop";
  const engine = boxes[drops ? now.stage : 0];
  const flame = burnt > 0 && now.left > 0 ? 26 + 5 * Math.sin(burnt * 40) : 0;
  const half = Math.max(3, engine.w / 4);
  const foot = engine.y + engine.h;
  return (
    <g>
      {stages.map((s, k) => {
        const since = drops && k < stages.length - 1 ? Math.max(0, burnt - k - 1) : 0;
        const seen = 1 - 1.7 * since;
        if (seen <= 0) return null;
        const left = k < now.stage ? 0 : k === now.stage ? now.left : 1;
        return (
          <g key={k} transform={`translate(0 ${(400 * since * since).toFixed(1)})`} opacity={seen}>
            <StageBox box={boxes[k]} empty={s.empty_t / (s.empty_t + s.fuel_t)} left={left} />
          </g>
        );
      })}
      <path
        d={`M${BODY.x - nose.w / 2},${nose.y + nose.h} L${BODY.x},${nose.y} L${BODY.x + nose.w / 2},${nose.y + nose.h} Z`}
        fill={hue(SPEED_HUE)}
        stroke="currentColor"
        strokeLinejoin="round"
      />
      {flame > 0 && (
        <path
          d={`M${BODY.x - half},${foot} L${BODY.x},${foot + flame} L${BODY.x + half},${foot} Z`}
          fill={hue(FUEL_HUE)}
          fillOpacity={0.9}
        />
      )}
    </g>
  );
}

/** The ladder of speed: outlined what the rocket will reach, stage by stage, filled what it has. */
function Ladder({ shown, speed }: { shown: StagingFigures; speed: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const top = Math.max(LADDER.least, 1.04 * shown.total_km_s);
  const y = (v: number) => LADDER.base - (v / top) * (LADDER.base - LADDER.top);
  const right = LADDER.x + LADDER.wide;
  const kmS = (v: number, digits: number) => `${formatNumber(v, digits, locale)} km/s`;
  const mark = (key: "orbit" | "moon", v: number, name: number, number: number) => (
    <g>
      <line
        x1={LADDER.x - 6}
        y1={y(v)}
        x2={SCENE.width - 8}
        y2={y(v)}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="5 3"
      />
      <text x={right + 10} y={y(v) + name} fontSize={12} className="fill-current">
        {t(`experiments.staging.scene.${key}`)}
      </text>
      <text x={right + 10} y={y(v) + number} fontSize={12} fontWeight={700} className="fill-current">
        {kmS(v, 1)}
      </text>
    </g>
  );
  return (
    <g>
      <rect
        x={LADDER.x}
        y={y(speed)}
        width={LADDER.wide}
        height={LADDER.base - y(speed)}
        fill={hue(SPEED_HUE)}
        fillOpacity={0.8}
      />
      {shown.speeds_km_s.map((v, k) => (
        <line key={k} x1={LADDER.x} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" />
      ))}
      <rect
        x={LADDER.x}
        y={y(shown.total_km_s)}
        width={LADDER.wide}
        height={LADDER.base - y(shown.total_km_s)}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {/* The Moon's words above its line, the orbit's below, so the two never meet. */}
      {mark("moon", MOON_KM_S, -20, -6)}
      {mark("orbit", ORBIT_KM_S, 15, 29)}
      <text x={LADDER.x - 10} y={y(speed) + 4} fontSize={12} fontWeight={700} textAnchor="end" className="fill-current">
        {kmS(speed, 1)}
      </text>
    </g>
  );
}

/** The rocket and beside it the ladder of speed, after `burnt` stages' worth of fuel. */
export function SceneView({ rocket, shown, burnt }: { rocket: Rocket; shown: StagingFigures; burnt: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.staging.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <RocketBody rocket={rocket} burnt={burnt} />
      <Ladder shown={shown} speed={moment(rocket, burnt).speed_km_s} />
    </svg>
  );
}

/** The chart in its own units: five columns between `left` and `right`. */
const CHART = { width: 360, height: 200, left: 20, right: 340, base: 150, top: 46, bar: 36 } as const;

/** The largest payload to orbit with one to four stages, and with any number, as columns. */
export function PayloadChart({ rocket }: { rocket: Rocket }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const counts = [...Array.from({ length: STAGES_MOST }, (_, k) => k + 1), Infinity];
  const tonnes = counts.map((n) => LAUNCH_T * mostPayload(n, rocket.structure, rocket.exhaust_km_s));
  const most = tonnes[tonnes.length - 1];
  const slot = (CHART.right - CHART.left) / counts.length;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.staging.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={8} y={16} fontSize={11} className="fill-current">
        {t("experiments.staging.chart.axis")}
      </text>
      {counts.map((n, k) => {
        const x = CHART.left + (k + 0.5) * slot;
        const high = (tonnes[k] / most) * (CHART.base - CHART.top);
        return (
          <g key={n}>
            <rect
              x={x - CHART.bar / 2}
              y={CHART.base - high}
              width={CHART.bar}
              height={high}
              fill={hue(SPEED_HUE)}
              fillOpacity={n === rocket.stages ? 0.9 : 0.35}
            />
            <text x={x} y={CHART.base - high - 6} fontSize={11} textAnchor="middle" className="fill-current">
              {`${formatNumber(tonnes[k], 1, locale)} t`}
            </text>
            <text
              x={x}
              y={CHART.base + 16}
              fontSize={12}
              fontWeight={n === rocket.stages ? 700 : 400}
              textAnchor="middle"
              className="fill-current"
            >
              {n === Infinity ? "∞" : formatNumber(n, 0, locale)}
            </text>
          </g>
        );
      })}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <text x={CHART.width / 2} y={CHART.height - 14} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.staging.chart.stages")}
      </text>
    </svg>
  );
}

/** The trick's bars in their own units, and how many km/s their length holds. */
const TRICK = { width: 400, height: 142, left: 16, long: 368, most: 13, bar: 20, row: 46, top: 28 } as const;

/** The Saturn V's speed as flown and with every empty tank kept, against the orbit and the Moon. */
export function TrickView({ start }: { start: Rocket }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (v: number) => TRICK.left + (v / TRICK.most) * TRICK.long;
  const rows = [
    { key: "flown", shown: figures({ ...start, rocket: "saturn", tanks: "drop" }) },
    { key: "kept", shown: figures({ ...start, rocket: "saturn", tanks: "keep" }) },
  ];
  const marks = [
    { key: "orbit", v: ORBIT_KM_S, end: x(ORBIT_KM_S) + 4 },
    { key: "moon", v: MOON_KM_S, end: TRICK.width - 8 },
  ];
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.staging.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map(({ key, shown }, row) => {
        const y = TRICK.top + row * TRICK.row;
        return (
          <g key={key}>
            <text x={TRICK.left} y={y - 7} fontSize={12} className="fill-current">
              {t(`experiments.staging.trick.${key}`, { n: formatNumber(shown.total_km_s, 1, locale) })}
            </text>
            {shown.speeds_km_s.map((v, k) => {
              const from = k === 0 ? 0 : shown.speeds_km_s[k - 1];
              return (
                <rect
                  key={k}
                  x={x(from)}
                  y={y}
                  width={x(v) - x(from)}
                  height={TRICK.bar}
                  fill={hue(row === 0 ? SPEED_HUE : FUEL_HUE)}
                  fillOpacity={0.85 - 0.2 * k}
                  stroke="var(--bg-surface-2)"
                />
              );
            })}
          </g>
        );
      })}
      {marks.map(({ key, v, end }) => (
        <g key={key}>
          <line x1={x(v)} y1={12} x2={x(v)} y2={116} stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 3" />
          <text x={end} y={132} fontSize={12} textAnchor="end" className="fill-current">
            {t(`experiments.staging.scene.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
