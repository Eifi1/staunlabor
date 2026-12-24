/**
 * The drawings of the page of the parachute jump: `JumpView`, `SpeedChart`, `LoadChart`, `TrickView`.
 *
 * Apart from `parachute-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `parachute-sections.tsx` the text below it, and this file the drawings. Every speed, height and push is
 * the port's (`simulate/parachute.ts`); the jumper and his canopy are drawn for the eye, not to scale.
 */

import { useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { air, load, steadyMS, type Fall, type Jump, type Moment } from "./simulate/parachute";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: what the air does, the weight, the canopy, the speed of sound. */
const AIR_HUE = 2;
const WEIGHT_HUE = 4;
const CANOPY_HUE = 1;
const SOUND_HUE = 3;

const KMH = 3.6;
const f1 = (v: number) => v.toFixed(1);

/** The scene: on the left the way down as a line, in the middle the jumper, on the right the two forces. */
const SCENE = { width: 560, height: 296, line: 96, top: 34, ground: 258, body: 318, bodyY: 196, forces: 474 } as const;
/** The weight's arrow, and how long the air's gets at most: a hard opening would leave the drawing. */
const ARROW = { weight: 44, most: 116 } as const;
/** Half the open canopy's width and its height over the jumper. */
const CANOPY = { half: 66, y: 92, rise: 40 } as const;

/** An upright or upside-down arrow from (x, y), `long` units, its head at the far end. */
function Arrow({ x, y, long, up, hue }: { x: number; y: number; long: number; up: boolean; hue: string }) {
  if (long < 1) return null;
  const s = up ? -1 : 1;
  const head = Math.min(12, long);
  const tip = y + s * long;
  return (
    <g aria-hidden>
      <line x1={x} y1={y} x2={x} y2={tip - s * head} stroke={hue} strokeWidth={6} />
      <path d={`M${x - 9},${f1(tip - s * head)} L${x},${f1(tip)} L${x + 9},${f1(tip - s * head)} Z`} fill={hue} />
    </g>
  );
}

/** The jumper: flat on his belly while he falls free, upright on his lines from the opening on. */
function Jumper({ open, canopy }: { open: number; canopy: string }) {
  const { body: x, bodyY: y } = SCENE;
  if (open <= 0) {
    return (
      <g stroke="currentColor" strokeWidth={6} strokeLinecap="round" fill="none" aria-hidden>
        <path d={`M${x - 46},${y - 16} L${x - 24},${y - 2} L${x + 24},${y - 2} L${x + 46},${y - 16}`} />
        <path d={`M${x - 16},${y + 2} L${x + 16},${y + 2}`} strokeWidth={13} />
        <circle cx={x} cy={y + 2} r={6} className="fill-current" strokeWidth={5} />
      </g>
    );
  }
  // The width grows evenly while the canopy opens, so its area grows as the square of the time.
  const half = Math.max(7, CANOPY.half * Math.sqrt(open));
  const rim = CANOPY.y;
  return (
    <g aria-hidden>
      {[-1, -0.5, 0.5, 1].map((k) => (
        <line key={k} x1={x + k * half} y1={rim} x2={x + 5 * k} y2={y - 14} stroke="currentColor" strokeOpacity={0.6} />
      ))}
      <path
        d={`M${f1(x - half)},${rim} C${f1(x - half)},${rim - CANOPY.rise * 1.33} ${f1(x + half)},${rim - CANOPY.rise * 1.33} ${f1(x + half)},${rim} Q${x},${rim - 12} ${f1(x - half)},${rim} Z`}
        fill={canopy}
        fillOpacity={0.75}
        stroke={canopy}
      />
      <g stroke="currentColor" strokeWidth={6} strokeLinecap="round" fill="none">
        <circle cx={x} cy={y - 14} r={5} className="fill-current" strokeWidth={4} />
        <path d={`M${x},${y - 4} L${x},${y + 16}`} strokeWidth={11} />
        <path d={`M${x - 3},${y + 18} L${x - 5},${y + 38} M${x + 3},${y + 18} L${x + 5},${y + 38}`} />
      </g>
    </g>
  );
}

/** The way down: the start, the opening and the ground, and where the jumper is now. */
function WayDown({ jump, at }: { jump: Jump; at: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { line, top, ground } = SCENE;
  const metres = (m: number) => `${formatNumber(m, 0, locale)} m`;
  const y = (m: number) => ground - (m / jump.height_m) * (ground - top);
  const opens = y(jump.opening_m);
  return (
    <g fontSize={13}>
      <line x1={line} y1={top} x2={line} y2={ground} stroke="currentColor" strokeWidth={2} />
      <line x1={14} y1={ground} x2={200} y2={ground} stroke="currentColor" strokeWidth={2} />
      <line x1={line - 6} y1={top} x2={line + 6} y2={top} stroke="currentColor" strokeWidth={2} />
      <line x1={line - 6} y1={opens} x2={line + 6} y2={opens} stroke={hue(CANOPY_HUE)} strokeWidth={3} />
      <text x={line} y={top - 12} textAnchor="middle" className="fill-current">
        {metres(jump.height_m)}
      </text>
      <text x={line + 12} y={Math.min(ground - 8, Math.max(top + 10, opens + 4))} fill={hue(CANOPY_HUE)}>
        {t("experiments.parachute.scene.opens", { m: formatNumber(jump.opening_m, 0, locale) })}
      </text>
      <text x={line} y={ground + 20} textAnchor="middle" className="fill-current">
        {t("experiments.parachute.scene.ground")}
      </text>
      <circle cx={line} cy={y(at.height_m)} r={7} fill={hue(AIR_HUE)} stroke="var(--bg-surface-2)" strokeWidth={2} />
      <text
        x={line - 14}
        y={Math.min(ground - 8, Math.max(top + 10, y(at.height_m) + 4))}
        textAnchor="end"
        fontWeight={600}
        fill={hue(AIR_HUE)}
      >
        {metres(at.height_m)}
      </text>
    </g>
  );
}

/** The jump at one moment: how high he is, how fast, and what the air and his weight do. */
export function JumpView({ jump, at, pace }: { jump: Jump; at: Moment; pace: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.parachute.scene.${key}`, o);
  const { forces, bodyY } = SCENE;
  const push = Math.min(ARROW.most, ARROW.weight * at.load);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.parachute.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <WayDown jump={jump} at={at} />
      <text x={546} y={26} fontSize={20} fontWeight={700} textAnchor="end" className="fill-current">
        {`${formatNumber(at.speed_m_s * KMH, 0, locale)} km/h`}
      </text>
      <text x={214} y={24} fontSize={13} className="fill-current">
        {s("time", { t: formatNumber(at.t_s, 0, locale), pace: formatNumber(pace, pace < 10 ? 1 : 0, locale) })}
      </text>
      <Jumper open={at.open} canopy={hue(CANOPY_HUE)} />
      <Arrow x={forces} y={bodyY} long={push} up hue={hue(AIR_HUE)} />
      <Arrow x={forces} y={bodyY} long={ARROW.weight} up={false} hue={hue(WEIGHT_HUE)} />
      <text x={forces} y={bodyY - push - 10} fontSize={14} fontWeight={600} textAnchor="middle" fill={hue(AIR_HUE)}>
        {s("air", { load: formatNumber(at.load, at.load < 10 ? 1 : 0, locale) })}
      </text>
      <text x={forces} y={bodyY + 62} fontSize={14} fontWeight={600} textAnchor="middle" fill={hue(WEIGHT_HUE)}>
        {s("weight")}
      </text>
    </svg>
  );
}

const CHART = { width: 340, height: 216, left: 46, right: 328, top: 54, base: 172 } as const;

/** A round step so that at most `most` of them make `span`. */
function stepFor(span: number, most: number): number {
  const ten = 10 ** Math.floor(Math.log10(span / most));
  return [1, 2, 5, 10].map((k) => k * ten).find((step) => span / step <= most) ?? 10 * ten;
}

/** The frame both time charts share: time across, a value up, two lines of words above in their colours. */
function TimeChart({
  label,
  words,
  total,
  high,
  now,
  children,
}: {
  label: string;
  words: { text: string; fill?: string }[];
  total: number;
  high: number;
  now: number;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, base } = CHART;
  const up = stepFor(high, 4);
  const across = stepFor(total, 5);
  const ticks = (span: number, step: number) => Array.from({ length: Math.floor(span / step) + 1 }, (_, i) => i * step);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ticks(high, up).map((v) => (
        <g key={v}>
          <line
            x1={left}
            y1={base - (v / high) * (base - top)}
            x2={right}
            y2={base - (v / high) * (base - top)}
            stroke="currentColor"
            strokeOpacity={v === 0 ? 1 : 0.2}
          />
          <text
            x={left - 6}
            y={base - (v / high) * (base - top) + 4}
            fontSize={12}
            textAnchor="end"
            className="fill-current"
          >
            {formatNumber(v, up < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {ticks(total, across).map((v) => (
        <text
          key={v}
          x={Math.min(right - 8, left + (v / total) * (right - left))}
          y={base + 17}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      {words.map(({ text, fill }, i) => (
        <text key={text} x={10} y={17 + 14 * i} fontSize={12} fill={fill} className={fill ? undefined : "fill-current"}>
          {text}
        </text>
      ))}
      {children}
      <line
        x1={left + (now / total) * (right - left)}
        y1={top}
        x2={left + (now / total) * (right - left)}
        y2={base}
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <text x={(left + right) / 2} y={CHART.height - 8} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.parachute.chart.foot")}
      </text>
    </svg>
  );
}

/** A curve through the jump, thinned: a long one has thousands of moments, the opening is kept whole. */
function curve(fall: Fall, high: number, value: (m: Moment) => number): string {
  const { left, right, top, base } = CHART;
  const { moments, figures } = fall;
  const every = Math.max(1, Math.floor(moments.length / 400));
  const near = (m: Moment) => m.t_s >= figures.free_s - 0.2 && m.t_s <= figures.free_s + 12;
  return moments
    .filter((m, i) => i % every === 0 || i === moments.length - 1 || near(m))
    .map((m) => {
      const v = Math.min(high, value(m));
      return `${f1(left + (m.t_s / figures.total_s) * (right - left))},${f1(base - (v / high) * (base - top))}`;
    })
    .join(" ");
}

/** The speed over the time, the steady speed for the air around him dashed, and high up the speed of sound. */
export function SpeedChart({ jump, fall, at }: { jump: Jump; fall: Fall; at: Moment }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { figures } = fall;
  const sound = figures.top_mach > 0.8;
  const high = figures.top_m_s * KMH * 1.12;
  const lines = useMemo(() => {
    const steady = curve(thin(fall), high, (m) => steadyMS(jump, m.height_m, m.open) * KMH);
    return {
      speed: curve(fall, high, (m) => m.speed_m_s * KMH),
      steady,
      sound: sound ? curve(fall, high, (m) => air(m.height_m)[1] * KMH) : "",
    };
  }, [jump, fall, high, sound]);
  const c = (key: string) => t(`experiments.parachute.chart.${key}`);
  const words = [{ text: c("speed"), fill: hue(AIR_HUE) }, { text: c("steady") }];
  if (sound) words.push({ text: c("sound"), fill: hue(SOUND_HUE) });
  return (
    <TimeChart
      label={t("experiments.parachute.view_speed")}
      words={words}
      total={figures.total_s}
      high={high}
      now={at.t_s}
    >
      <polyline points={lines.steady} fill="none" stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 4" />
      {sound && (
        <polyline points={lines.sound} fill="none" stroke={hue(SOUND_HUE)} strokeWidth={1.5} strokeDasharray="2 4" />
      )}
      <polyline points={lines.speed} fill="none" stroke={hue(AIR_HUE)} strokeWidth={2.2} />
    </TimeChart>
  );
}

/** The jump with about 200 of its moments: the steady speed is found anew for each. */
function thin(fall: Fall): Fall {
  const every = Math.max(1, Math.floor(fall.moments.length / 200));
  const { free_s, total_s } = fall.figures;
  const kept = fall.moments.filter(
    (m, i) => i % every === 0 || m.t_s === total_s || (m.t_s >= free_s && m.t_s <= free_s + 6 && i % 2 === 0),
  );
  return { ...fall, moments: kept };
}

/** The air's push in multiples of the weight over the time. */
export function LoadChart({ fall, at }: { fall: Fall; at: Moment }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { figures } = fall;
  const high = Math.max(2, figures.peak_load * 1.1);
  const points = useMemo(() => curve(fall, high, (m) => m.load), [fall, high]);
  const { left, right, top, base } = CHART;
  const one = base - (1 / high) * (base - top);
  return (
    <TimeChart
      label={t("experiments.parachute.view_load")}
      words={[
        { text: t("experiments.parachute.chart.load"), fill: hue(AIR_HUE) },
        { text: t("experiments.parachute.chart.weight"), fill: hue(WEIGHT_HUE) },
      ]}
      total={figures.total_s}
      high={high}
      now={at.t_s}
    >
      <line x1={left} y1={one} x2={right} y2={one} stroke={hue(WEIGHT_HUE)} strokeWidth={1.8} strokeDasharray="6 4" />
      <polyline points={points} fill="none" stroke={hue(AIR_HUE)} strokeWidth={2.2} />
    </TimeChart>
  );
}

/** The trick's drawing: speed across to 250 km/h, the air's push up to twice the weight. */
const TRICK = { width: 420, height: 244, left: 30, right: 404, top: 30, base: 194, fast: 250, most: 2 } as const;

/** One jumper without and with his canopy: the push grows as the square of the speed, and each time it meets the same
 *  weight. */
export function TrickView({ jump }: { jump: Jump }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, fast, most } = TRICK;
  const x = (kmh: number) => left + (kmh / fast) * (right - left);
  const y = (push: number) => base - (push / most) * (base - top);
  const c = (key: string, o?: Record<string, string>) => t(`experiments.parachute.trick.${key}`, o);
  const curves = [1, 0].map((open) => {
    const steady = steadyMS(jump, jump.opening_m, open) * KMH;
    // To where the push is twice the weight: √2 times the steady speed.
    const end = Math.min(fast, steady * Math.SQRT2);
    const points = Array.from({ length: 41 }, (_, i) => (i / 40) * end)
      .map((kmh) => `${f1(x(kmh))},${f1(y(Math.min(most, load(jump, jump.opening_m, kmh / KMH, open))))}`)
      .join(" ");
    return { open, steady, points };
  });
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.parachute.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={y(1)} x2={right} y2={y(1)} stroke={hue(WEIGHT_HUE)} strokeWidth={2} strokeDasharray="6 4" />
      {curves.map(({ open, steady, points }) => {
        const tint = hue(open ? CANOPY_HUE : AIR_HUE);
        return (
          <g key={open}>
            <polyline points={points} fill="none" stroke={tint} strokeWidth={2.4} />
            <circle cx={x(steady)} cy={y(1)} r={5.5} fill={tint} />
            <text
              x={open ? x(steady) + 24 : x(steady) - 12}
              y={open ? top + 12 : y(1) - 28}
              fontSize={13}
              textAnchor={open ? "start" : "end"}
              fill={tint}
            >
              {c(open ? "with" : "without", { v: formatNumber(steady, 0, locale) })}
            </text>
          </g>
        );
      })}
      <text x={(x(22) + x(185)) / 2} y={y(1) - 8} fontSize={13} textAnchor="middle" fill={hue(WEIGHT_HUE)}>
        {c("weight")}
      </text>
      <text x={10} y={18} fontSize={13} className="fill-current">
        {c("push")}
      </text>
      {[0, 50, 100, 150, 200, 250].map((kmh) => (
        <text key={kmh} x={x(kmh)} y={base + 18} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(kmh, 0, locale)}
        </text>
      ))}
      <text x={(left + right) / 2} y={TRICK.height - 8} fontSize={12} textAnchor="middle" className="fill-current">
        {c("foot")}
      </text>
    </svg>
  );
}
