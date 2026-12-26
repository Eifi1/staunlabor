/**
 * The drawings of the page about falling from the tenth floor: `FallView`, `SpeedChart`, `TrickView`.
 *
 * Apart from `mousefall-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `mousefall-sections.tsx` the text below it, and this file the drawings. Every place and speed is the port's
 * (`simulate/mousefall.ts`), the depths to scale; the bodies are drawn all of one size.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  asFrom,
  bareMotion,
  endSpeed,
  HORSE_KG,
  MASS_KG,
  motion,
  MOUSE_KG,
  speedAfter,
  type Faller,
  type MousefallFigures,
} from "./simulate/mousefall";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the mouse, the reader's own body, the horse. */
const HUES = { mouse: 2, own: 3, horse: 4 } as const;
type Who = keyof typeof HUES;
const BODIES: readonly Who[] = ["mouse", "own", "horse"];

const KMH = 3.6;
const f1 = (v: number) => v.toFixed(1);

/** A mass as it is read: grams below a kilogram. */
function useMass() {
  const locale = useLocale();
  return (kg: number) => {
    const [value, unit] = kg < 0.9995 ? [1000 * kg, "g"] : [kg, "kg"];
    const digits = value >= 9.95 || Math.abs(value - Math.round(value)) < 0.05 ? 0 : 1;
    return `${formatNumber(value, digits, locale)}\u00a0${unit}`;
  };
}

/** The scene: the names above, the fall in the middle, the ground, the speeds and the clock below. */
const SCENE = { width: 440, height: 304, left: 54, right: 436, top: 98, ground: 236 } as const;
const LANE = (SCENE.right - SCENE.left) / 4;
/** An arrow as long as this is as strong as the body's weight, and it stands this far beside the body. */
const WEIGHT_PX = 24;
const BESIDE = 35;

/** An upright arrow from a point, `long` downwards or, below nought, upwards. */
function Arrow({ x, y, long, stroke }: { x: number; y: number; long: number; stroke: string }) {
  const way = Math.sign(long);
  const head = Math.min(7, Math.abs(long));
  if (head < 1) return null;
  const tip = y + long;
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={tip - way * head} stroke={stroke} strokeWidth={3} />
      <polygon
        points={`${x},${f1(tip)} ${x - 4},${f1(tip - way * head)} ${x + 4},${f1(tip - way * head)}`}
        fill={stroke}
      />
    </g>
  );
}

/** The mouse from the side, its feet at nought. */
function Mouse() {
  return (
    <>
      <path d="M-12,-6 C-20,-1 -22,-13 -29,-9" fill="none" strokeWidth={2} />
      <path d="M-6,-3 V0 M7,-3 V0" strokeWidth={3} />
      <ellipse cx={-1} cy={-9} rx={13} ry={8} stroke="none" />
      <path d="M8,-15 L24,-6 L9,-3 Z" stroke="none" />
      <circle cx={9} cy={-16} r={5} stroke="none" />
    </>
  );
}

/** The reader's own body, drawn as a cat whatever it weighs. */
function OwnBody() {
  return (
    <>
      <path d="M-12,-16 C-22,-16 -18,-28 -26,-29" fill="none" strokeWidth={3} />
      <path d="M-11,-12 V0 M-6,-12 V0 M7,-12 V0 M12,-12 V0" strokeWidth={3} />
      <rect x={-14} y={-20} width={28} height={11} rx={5} stroke="none" />
      <circle cx={16} cy={-22} r={6.5} stroke="none" />
      <path d="M10,-25 L11,-33 L16,-28 L21,-33 L22,-25 Z" stroke="none" />
    </>
  );
}

function Horse() {
  return (
    <>
      <path d="M-14,-22 C-21,-20 -19,-12 -21,-7" fill="none" strokeWidth={4} />
      <path d="M-12,-15 V0 M-7,-15 V0 M7,-15 V0 M12,-15 V0" strokeWidth={3} />
      <rect x={-15} y={-26} width={30} height={12} rx={6} stroke="none" />
      <path d="M5,-24 L13,-42 L20,-39 L14,-18 Z" stroke="none" />
      <path d="M12,-42 L15,-46 L18,-42 L28,-33 L25,-29 L14,-35 Z" stroke="none" />
    </>
  );
}

const SHAPES: Record<Who, () => ReactNode> = { mouse: Mouse, own: OwnBody, horse: Horse };

const laneAt = (i: number) => SCENE.left + LANE * (i + 0.5);

/** What stands over and under a lane: who falls there, its speed and, once down, how long it took. */
function LaneWords({
  i,
  name,
  mass,
  speed,
  took,
}: {
  i: number;
  name: string;
  mass: string;
  speed: number;
  took: number | null;
}) {
  const locale = useLocale();
  const x = laneAt(i);
  return (
    <g textAnchor="middle" className="fill-current">
      <text x={x} y={18} fontSize={13} fontWeight={600}>
        {name}
      </text>
      <text x={x} y={35} fontSize={12}>
        {mass}
      </text>
      <text x={x} y={254} fontSize={14} fontWeight={600}>
        {`${formatNumber(KMH * speed, 0, locale)}\u00a0km/h`}
      </text>
      {took !== null && (
        <text x={x} y={271} fontSize={12}>
          {`${formatNumber(took, 1, locale)}\u00a0s`}
        </text>
      )}
    </g>
  );
}

/** One body on its way down, the weight's arrow and the air's beside it until it lands. */
function Lane({
  i,
  who,
  faller,
  k,
  height,
  now,
}: {
  i: number;
  who: Who;
  faller: Faller;
  k: number;
  height: number;
  now: number;
}) {
  const { t } = useTranslation();
  const mass = useMass();
  const stroke = useChartHue()(HUES[who]);
  const down = now >= faller.time_s;
  const [depth, speed] = down ? [height, faller.landing_m_s] : motion(faller.end_m_s, now);
  const y = SCENE.top + k * depth;
  const x = laneAt(i);
  const Shape = SHAPES[who];
  return (
    <g>
      <g transform={`translate(${f1(x)} ${f1(y)})`} fill={stroke} stroke={stroke} strokeLinecap="round">
        <Shape />
      </g>
      {!down && (
        <>
          <Arrow x={x + BESIDE} y={y - 26} long={WEIGHT_PX} stroke="currentColor" />
          <Arrow x={x + BESIDE} y={y - 28} long={-WEIGHT_PX * (speed / faller.end_m_s) ** 2} stroke={stroke} />
        </>
      )}
      <LaneWords
        i={i}
        name={t(`experiments.mousefall.scene.${who}`)}
        mass={mass(faller.mass_kg)}
        speed={speed}
        took={down ? faller.time_s : null}
      />
    </g>
  );
}

/** Mouse, own body and horse let go together, and beside them a ball without any air. */
export function FallView({
  shown,
  height,
  now,
  hurry,
}: {
  shown: MousefallFigures;
  height: number;
  now: number;
  /** How many times faster than life the clock runs. */
  hurry: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const k = (SCENE.ground - SCENE.top) / height;
  const bareDown = now >= shown.bare_s;
  const [bareDepth, bareSpeed] = bareDown ? [height, shown.bare_m_s] : bareMotion(now);
  const marks = [0, height / 2, height];
  const s = (key: string, values?: Record<string, string>) => t(`experiments.mousefall.scene.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.mousefall.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {marks.map((m, i) => (
        <g key={i}>
          <line
            x1={52}
            x2={SCENE.right}
            y1={SCENE.top + k * m}
            y2={SCENE.top + k * m}
            stroke="currentColor"
            strokeOpacity={i === 2 ? 1 : 0.2}
          />
          <text x={49} y={SCENE.top + k * m + 4} fontSize={12} textAnchor="end" className="fill-current">
            {`${formatNumber(m, i === 1 && height < 20 ? 1 : 0, locale)}\u00a0m`}
          </text>
        </g>
      ))}
      {BODIES.map((who, i) => (
        <Lane key={who} i={i} who={who} faller={shown[who]} k={k} height={height} now={now} />
      ))}
      <circle
        cx={laneAt(3)}
        cy={SCENE.top + k * bareDepth - 12}
        r={11}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeDasharray="4 3"
      />
      <LaneWords i={3} name={s("bare")} mass={s("any_mass")} speed={bareSpeed} took={bareDown ? shown.bare_s : null} />
      <text x={SCENE.width / 2} y={295} fontSize={12} textAnchor="middle" className="fill-current">
        {s(hurry > 1 ? "clock_fast" : "clock", { s: formatNumber(now, 1, locale), x: formatNumber(hurry, 0, locale) })}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 258, left: 40, right: 304, top: 34, base: 178 } as const;
const POINTS = 60;

/** The smallest of 1, 2 and 5 times a power of ten that parts `most` into at most five. */
function stepFor(most: number): number {
  const ten = 10 ** Math.floor(Math.log10(most / 5));
  return [1, 2, 5, 10].map((n) => n * ten).find((step) => most / step <= 5) ?? 10 * ten;
}

/** Two rows of names with their colours under a chart. */
function Key({ entries, y }: { entries: { key: string; name: string; stroke: string; dash?: string }[]; y: number }) {
  return (
    <g fontSize={12} className="fill-current">
      {entries.map(({ key, name, stroke, dash }, i) => (
        <g key={key} transform={`translate(${i % 2 === 0 ? 40 : 184} ${y + 18 * Math.floor(i / 2)})`}>
          <line x1={0} x2={22} y1={-4} y2={-4} stroke={stroke} strokeWidth={3} strokeDasharray={dash} />
          <text x={28}>{name}</text>
        </g>
      ))}
    </g>
  );
}

/** How fast each is after so many metres: the mouse's line soon runs level, the horse's keeps by the one without air. */
export function SpeedChart({ shown, height }: { shown: MousefallFigures; height: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const most = KMH * shown.bare_m_s;
  const x = (m: number) => left + (m / height) * (right - left);
  const y = (kmh: number) => base - (kmh / most) * (base - top);
  // More points at the start, where the lines are steepest.
  const depths = Array.from({ length: POINTS + 1 }, (_, i) => height * (i / POINTS) ** 2);
  const line = (speed: (m: number) => number) => depths.map((m) => `${f1(x(m))},${f1(y(KMH * speed(m)))}`).join(" ");
  const step = stepFor(most);
  const deep = stepFor(height);
  const s = (key: string) => t(`experiments.mousefall.scene.${key}`);
  const c = (key: string) => t(`experiments.mousefall.chart.${key}`);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.mousefall.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: Math.floor(most / step) + 1 }, (_, i) => i * step).map((v) => (
        <g key={v}>
          <line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="currentColor" strokeOpacity={v === 0 ? 1 : 0.2} />
          <text x={left - 6} y={y(v) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      {Array.from({ length: Math.floor(height / deep + 1e-9) + 1 }, (_, i) => i * deep).map((m) => (
        <text key={m} x={x(m)} y={base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(m, deep < 1 ? 1 : 0, locale)}
        </text>
      ))}
      <g fill="none" strokeWidth={2.4}>
        <polyline
          points={line((m) => shown.bare_m_s * Math.sqrt(m / height))}
          stroke="currentColor"
          strokeDasharray="4 3"
        />
        {BODIES.map((who) => (
          <polyline key={who} points={line((m) => speedAfter(shown[who].end_m_s, m))} stroke={hue(HUES[who])} />
        ))}
      </g>
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {c("axis")}
        </text>
        <text x={(left + right) / 2} y={base + 34} textAnchor="middle">
          {c("foot")}
        </text>
      </g>
      <Key
        y={231}
        entries={[
          ...BODIES.map((who) => ({ key: who, name: s(who), stroke: hue(HUES[who]) })),
          { key: "bare", name: s("bare"), stroke: "currentColor", dash: "4 3" },
        ]}
      />
    </svg>
  );
}

/** The trick's drawing: how hard a landing is over the mass, both on scales of powers of ten. */
const TRICK = { width: 320, height: 246, left: 44, right: 304, top: 52, base: 196 } as const;
/** The heights fallen from, and how far from its line each one's name stands. */
const FROM_M = [
  [3, 15],
  [30, 16],
  [300, -14],
] as const;
const MARKS_KG = [0.01, 1, 100] as const;

/** From how high the fall without air would be that ends as fast: falls from three heights, over the mass. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const mass = useMass();
  const hue = useChartHue();
  const { left, right, top, base } = TRICK;
  const [low, high] = MASS_KG.map(Math.log10);
  const x = (kg: number) => left + ((Math.log10(kg) - low) / (high - low)) * (right - left);
  const y = (m: number) => base - (Math.log10(m) / 3) * (base - top);
  const masses = Array.from({ length: POINTS + 1 }, (_, i) => 10 ** (low + (i / POINTS) * (high - low)));
  const s = (key: string, values?: Record<string, string>) => t(`experiments.mousefall.trick.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.mousefall.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[1, 10, 100, 1000].map((m) => (
        <g key={m}>
          <line x1={left} y1={y(m)} x2={right} y2={y(m)} stroke="currentColor" strokeOpacity={m === 1 ? 1 : 0.2} />
          <text x={left - 6} y={y(m) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
      {(
        [
          ["mouse", MOUSE_KG],
          ["horse", HORSE_KG],
        ] as const
      ).map(([who, kg]) => (
        <g key={who}>
          <line x1={x(kg)} x2={x(kg)} y1={top - 4} y2={base} stroke={hue(HUES[who])} strokeDasharray="3 3" />
          <text x={x(kg)} y={top - 9} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
            {t(`experiments.mousefall.scene.${who}`)}
          </text>
        </g>
      ))}
      {FROM_M.map(([from, off]) => (
        <g key={from}>
          <polyline
            points={masses.map((kg) => `${f1(x(kg))},${f1(y(asFrom(endSpeed(kg, 1), from)))}`).join(" ")}
            fill="none"
            stroke={hue(1)}
            strokeWidth={2.4}
          />
          <text
            x={x(15)}
            y={y(asFrom(endSpeed(15, 1), from)) + off}
            fontSize={12}
            textAnchor="middle"
            className="fill-current"
          >
            {s("from", { m: formatNumber(from, 0, locale) })}
          </text>
        </g>
      ))}
      <g fontSize={12} className="fill-current">
        <text x={10} y={18}>
          {s("axis")}
        </text>
        {MARKS_KG.map((kg) => (
          <text key={kg} x={x(kg)} y={base + 17} textAnchor="middle">
            {mass(kg)}
          </text>
        ))}
        <text x={(left + right) / 2} y={base + 36} textAnchor="middle">
          {s("foot")}
        </text>
      </g>
    </svg>
  );
}
