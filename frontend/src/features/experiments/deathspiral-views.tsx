/**
 * The drawings of the page of the pair on one circle: `CircleView`, `LeanView`, `IceChart`.
 *
 * Apart from `deathspiral-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `deathspiral-sections.tsx` the text below it. Every place, force and angle drawn is the port's
 * (`simulate/deathspiral.ts`); the two bodies are sketches.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, OFFSET_M, type Setup, type SpiralFigures } from "./simulate/deathspiral";
import { STAGE, VIEW_FRAME } from "./stage";

/** She and the arms' pull, he, and the ice. */
const HUE = { she: 0, he: 2, ice: 4 } as const;

function Arrowhead({ id, fill }: { id: string; fill: string }) {
  return (
    <marker id={id} viewBox="0 0 8 8" refX={7} refY={4} markerWidth={4.5} markerHeight={4.5} orient="auto">
      <path d="M0,0 L8,4 L0,8 Z" fill={fill} />
    </marker>
  );
}

/** From above: the axis in the drawing, the pixels round it, the arms' arrow as a share of the way between the two. */
const TOP = { width: 340, height: 340, cx: 170, cy: 192, reach: 138, arrow: 0.42 };
/** The bodies from above, m: she lies the longer the more she leans; he crouches across the line. */
const SHE = { short: 0.15, lying: 0.65, half: 0.17, head: 0.11, clear: 0.35 };
const HE = { across: 0.27, along: 0.16, head: 0.1 };

/** The pair from above, turned by `angle` (radians, counterclockwise): their circles, the arms' pull on each, the ice's. */
export function CircleView({ setup, shown, angle }: { setup: Setup; shown: SpiralFigures; angle: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.deathspiral.circle.${key}`, o);
  // The scale is the pair's before it pulls in, so that pulling in is seen.
  const wide = Math.max(shown.she_m, Math.abs(shown.he_m)) / setup.closer + SHE.short + SHE.lying;
  const scale = TOP.reach / wide;
  const [ux, uy] = [Math.cos(angle), -Math.sin(angle)];
  /** A place `along` metres on her side of the axis, moved `aside` pixels off the line. */
  const at = (along: number, aside = 0) => ({
    x: TOP.cx + along * scale * ux - aside * uy,
    y: TOP.cy + along * scale * uy + aside * ux,
  });
  const line = (from: number, to: number) => {
    const [a, b] = [at(from), at(to)];
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  };
  const [she, he, centre] = [shown.she_m, -shown.he_m, shown.centre_m];
  const between = she - he;
  const perNewton = (TOP.arrow * between) / shown.arm_n;
  const lies = Math.min(SHE.short + SHE.lying * Math.sin((shown.lean_deg * Math.PI) / 180), between - SHE.clear);
  const turned = `translate(${TOP.cx} ${TOP.cy}) rotate(${(-angle * 180) / Math.PI}) scale(${scale})`;
  const force = (newtons: number) => formatNumber(newtons, 0, locale);
  const rows = [
    { color: hue(HUE.she), says: w("arms", { force: force(shown.arm_n) }) },
    { color: hue(HUE.ice), says: w("ice", { force: force(shown.ice_n) }) },
  ];
  const names = [
    { ...at(she, 30), says: w("she") },
    { ...at(he, 37), says: w("he") },
    { ...at(centre, 19), says: "S" },
    { ...at(0, -27), says: "A" },
  ];
  return (
    <svg
      viewBox={`0 0 ${TOP.width} ${TOP.height}`}
      role="img"
      aria-label={t("experiments.deathspiral.view_circle")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <Arrowhead id="deathspiral-arms" fill={hue(HUE.she)} />
        <Arrowhead id="deathspiral-ice" fill={hue(HUE.ice)} />
      </defs>
      {[she, Math.abs(he), centre].map((r, i) => (
        <circle
          key={i}
          cx={TOP.cx}
          cy={TOP.cy}
          r={r * scale}
          fill="none"
          stroke={i === 0 ? hue(HUE.she) : i === 1 ? hue(HUE.he) : "currentColor"}
          strokeOpacity={0.7}
          strokeDasharray="3 4"
        />
      ))}
      <g transform={turned}>
        <ellipse cx={she} cy={0} rx={lies} ry={SHE.half} fill={hue(HUE.she)} fillOpacity={0.35} />
        <circle cx={she - lies} cy={0} r={SHE.head} fill={hue(HUE.she)} fillOpacity={0.6} />
        <ellipse cx={he} cy={0} rx={HE.along} ry={HE.across} fill={hue(HUE.he)} fillOpacity={0.35} />
        <circle cx={he} cy={0} r={HE.head} fill={hue(HUE.he)} fillOpacity={0.6} />
      </g>
      <line {...line(he, she)} stroke="currentColor" strokeWidth={1.5} />
      <line
        {...line(she, she - TOP.arrow * between)}
        stroke={hue(HUE.she)}
        strokeWidth={4}
        markerEnd="url(#deathspiral-arms)"
      />
      <line
        {...line(he, he + TOP.arrow * between)}
        stroke={hue(HUE.she)}
        strokeWidth={4}
        markerEnd="url(#deathspiral-arms)"
      />
      {shown.ice_n > 0 && (
        <line
          {...line(0, -shown.ice_n * perNewton)}
          stroke={hue(HUE.ice)}
          strokeWidth={4}
          markerEnd="url(#deathspiral-ice)"
        />
      )}
      <circle cx={at(centre).x} cy={at(centre).y} r={4.5} className="fill-current" />
      <path
        d={`M${TOP.cx - 6},${TOP.cy - 6} l12,12 M${TOP.cx + 6},${TOP.cy - 6} l-12,12`}
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <g fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {names.map((name) => (
          <text key={name.says} x={name.x} y={name.y + 4.5}>
            {name.says}
          </text>
        ))}
      </g>
      {rows.map((row, i) => (
        <g key={row.says}>
          <line x1={12} y1={15 + 18 * i} x2={30} y2={15 + 18 * i} stroke={row.color} strokeWidth={4} />
          <text x={37} y={19 + 18 * i} fontSize={12} className="fill-current">
            {row.says}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** From the side: pixels a metre, the axis and the ice in the drawing, the load's arrow in pixels. */
const FLAT = { width: 340, height: 220, scale: 85, axis: 62, ice: 190, load: 60 };
/** Her body along the load, m from her centre of mass: down to the skate, up to the shoulders and the head. */
const BODY = { leg: 0.9, shoulder: 0.5, head: 0.66, clear: 0.08 };

/** The pair from the side: her weight and the pull outwards, and the load the two make. */
export function LeanView({ shown }: { shown: SpiralFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.deathspiral.lean.${key}`, o);
  const x = (m: number) => FLAT.axis + m * FLAT.scale;
  const y = (m: number) => FLAT.ice - m * FLAT.scale;
  const tilt = (shown.lean_deg * Math.PI) / 180;
  const [out, down] = [Math.sin(tilt), Math.cos(tilt)];
  // Close to the axis she is drawn smaller, so that her head stays on her side of it.
  const size = Math.min(1, (shown.she_m - BODY.clear) / ((BODY.head + 0.1) * out));
  /** A place on her body, `up` metres from her centre of mass towards the head. */
  const on = (up: number) => ({ x: x(shown.she_m - up * size * out), y: y((BODY.leg + up) * size * down) });
  const [skate, middle, shoulder, head] = [on(-BODY.leg), on(0), on(BODY.shoulder), on(BODY.head)];
  const arrow = {
    x1: middle.x,
    y1: middle.y,
    stroke: "currentColor",
    strokeWidth: 2.5,
    markerEnd: "url(#deathspiral-ink)",
  };
  return (
    <svg
      viewBox={`0 0 ${FLAT.width} ${FLAT.height}`}
      role="img"
      aria-label={t("experiments.deathspiral.view_lean")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <Arrowhead id="deathspiral-ink" fill="currentColor" />
        <Arrowhead id="deathspiral-load" fill={hue(HUE.ice)} />
      </defs>
      <line x1={8} y1={FLAT.ice} x2={FLAT.width - 8} y2={FLAT.ice} stroke="currentColor" strokeWidth={1.5} />
      <line x1={x(0)} y1={46} x2={x(0)} y2={FLAT.ice} stroke="currentColor" strokeDasharray="3 4" />
      <text x={x(0)} y={FLAT.ice + 15} fontSize={12} textAnchor="middle" className="fill-current">
        {w("axis")}
      </text>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={8} strokeOpacity={0.45}>
        <path
          stroke={hue(HUE.he)}
          d={`M${x(0)},${y(0.05)} L${x(0.04)},${y(0.42)} L${x(-0.35)},${y(0.4)} L${x(-0.2)},${y(0.9)} M${x(-0.35)},${y(0.4)} L${x(-0.55)},${y(0.05)}`}
        />
        <path stroke={hue(HUE.she)} d={`M${skate.x},${skate.y - 3} L${shoulder.x},${shoulder.y}`} />
      </g>
      <line x1={x(-0.2)} y1={y(0.9)} x2={shoulder.x} y2={shoulder.y} stroke="currentColor" strokeWidth={3} />
      <circle cx={x(-0.15)} cy={y(1.09)} r={9} fill={hue(HUE.he)} fillOpacity={0.7} />
      <circle cx={head.x} cy={head.y} r={9 * Math.max(0.6, size)} fill={hue(HUE.she)} fillOpacity={0.7} />
      <line {...arrow} x2={middle.x} y2={middle.y + FLAT.load * down} />
      <line {...arrow} x2={middle.x + FLAT.load * out} y2={middle.y} />
      <line
        {...arrow}
        x2={middle.x + FLAT.load * out}
        y2={middle.y + FLAT.load * down}
        stroke={hue(HUE.ice)}
        strokeWidth={4}
        markerEnd="url(#deathspiral-load)"
      />
      <circle cx={middle.x} cy={middle.y} r={4} className="fill-current" />
      <line x1={12} y1={15} x2={30} y2={15} stroke="currentColor" strokeWidth={2.5} />
      <text x={37} y={19} fontSize={12} className="fill-current">
        {w("parts")}
      </text>
      <line x1={12} y1={33} x2={30} y2={33} stroke={hue(HUE.ice)} strokeWidth={4} />
      <text x={37} y={37} fontSize={12} className="fill-current">
        {w("load", { load: formatNumber(shown.load, 1, locale), lean: formatNumber(shown.lean_deg, 0, locale) })}
      </text>
    </svg>
  );
}

/** The chart of the trick: its frame, its rules every so many newtons and metres. */
const CHART = { width: 340, height: 232, left: 46, right: 324, top: 62, base: 196, newtons: 500, metres: 0.2 };

/** The arms' pull, what he needs himself, and the ice's share, over how far the common centre is from the axis. */
export function IceChart({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base, newtons, metres } = CHART;
  // Every one of the three grows evenly with the distance: two ends make its line.
  const [near, now, far] = [OFFSET_M[0], start.offset_m, OFFSET_M[1]].map((offset_m) =>
    figures({ ...start, offset_m }),
  );
  const lines = [
    { key: "arms", color: hue(HUE.she), of: (f: SpiralFigures) => f.arm_n },
    { key: "he", color: hue(HUE.he), of: (f: SpiralFigures) => f.he_n },
    { key: "ice", color: hue(HUE.ice), of: (f: SpiralFigures) => f.ice_n },
  ];
  const ends = lines.flatMap((line) => [line.of(near), line.of(far)]);
  const [low, high] = [Math.min(0, ...ends), Math.max(...ends)];
  const x = (m: number) => left + (m / OFFSET_M[1]) * (right - left);
  const y = (n: number) => base - ((n - low) / (high - low)) * (base - top);
  const rules = Array.from({ length: Math.floor(high / newtons) + 1 }, (_, i) => i * newtons);
  const steps = Array.from({ length: Math.round(OFFSET_M[1] / metres) + 1 }, (_, i) => i * metres);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.deathspiral.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rules.map((n) => (
        <g key={n}>
          <line x1={left} y1={y(n)} x2={right} y2={y(n)} stroke="currentColor" strokeOpacity={n === 0 ? 1 : 0.25} />
          <text x={left - 6} y={y(n) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(n, 0, locale)}
          </text>
        </g>
      ))}
      {steps.map((m) => (
        <text key={m} x={x(m)} y={base + 15} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(m, 1, locale)}
        </text>
      ))}
      <text x={(left + right) / 2} y={base + 30} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.deathspiral.chart.across")}
      </text>
      <line
        x1={x(start.offset_m)}
        y1={top}
        x2={x(start.offset_m)}
        y2={base}
        stroke="currentColor"
        strokeDasharray="3 4"
      />
      {lines.map((line, i) => (
        <g key={line.key}>
          <line
            x1={x(OFFSET_M[0])}
            y1={y(line.of(near))}
            x2={x(OFFSET_M[1])}
            y2={y(line.of(far))}
            stroke={line.color}
            strokeWidth={3}
          />
          <circle cx={x(start.offset_m)} cy={y(line.of(now))} r={4.5} fill={line.color} />
          <line x1={12} y1={13 + 16 * i} x2={30} y2={13 + 16 * i} stroke={line.color} strokeWidth={3} />
          <text x={37} y={17 + 16 * i} fontSize={11.5} className="fill-current">
            {t(`experiments.deathspiral.chart.${line.key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
