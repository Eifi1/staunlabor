/**
 * The drawings of the laser-cooling page: `CloudView`, `PushChart`, `TrickView`, and `useKelvin`, a temperature in words.
 *
 * Apart from `lasercooling-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the
 * state and the play, `lasercooling-sections.tsx` the text below it, and this file the drawings. Every number drawn is
 * the port's (`simulate/lasercooling.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ATOMS,
  BOX_M,
  DETUNING,
  figures,
  kelvinOf,
  pushMS2,
  rateS,
  settledK,
  type Cloud,
  type Setup,
} from "./simulate/lasercooling";
import { STAGE, VIEW_FRAME } from "./stage";

const LIGHT_HUE = 4;
const ATOM_HUE = 2;
const HEAT_HUE = 1;

/** A temperature with the unit that keeps it readable: µK, mK or K. */
export function kelvinParts(kelvin: number): { value: number; digits: number; unit: string } {
  if (kelvin < 0.001) return { value: kelvin * 1e6, digits: 0, unit: "µK" };
  if (kelvin < 1) return { value: kelvin * 1000, digits: 1, unit: "mK" };
  return { value: kelvin, digits: 1, unit: "K" };
}

/** The same as one string in the reader's language. */
export function useKelvin(): (kelvin: number) => string {
  const locale = useLocale();
  return (kelvin) => {
    const { value, digits, unit } = kelvinParts(kelvin);
    return `${formatNumber(value, digits, locale)} ${unit}`;
  };
}

/** The scene in its own units: the box where the beams cross, 48 units a millimetre, and a margin for the light. */
const SCENE = { width: 560, height: 300, left: 40, right: 520, top: 40, bottom: 260 };
const PER_M = (SCENE.right - SCENE.left) / BOX_M;
/** An atom's tail: units for a metre a second, and its longest. */
const TAIL = { perMS: 20, most: 46 };

/** `v` brought into [0, span): an atom that leaves the picture comes in on the other side. */
const wrap = (v: number, span: number) => ((v % span) + span) % span;

/** The four beams in the drawing's plane, three arrows each, pointing in. */
function Beams() {
  const hue = useChartHue();
  const { width, height, left, right, top, bottom } = SCENE;
  const [cx, cy] = [width / 2, height / 2];
  const rows = [-56, 0, 56];
  const arrows = rows.flatMap((d) => [
    [6, cy + d, left - 4, cy + d],
    [width - 6, cy + d, right + 4, cy + d],
    [cx + d, 6, cx + d, top - 4],
    [cx + d, height - 6, cx + d, bottom + 4],
  ]);
  return (
    <g aria-hidden>
      <rect x={0} y={cy - 74} width={width} height={148} fill={hue(LIGHT_HUE)} fillOpacity={0.1} />
      <rect x={cx - 74} y={0} width={148} height={height} fill={hue(LIGHT_HUE)} fillOpacity={0.1} />
      {arrows.map(([x1, y1, x2, y2]) => (
        <line
          key={`${x1} ${y1}`}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={hue(LIGHT_HUE)}
          strokeWidth={2.4}
          markerEnd="url(#lasercooling-head)"
        />
      ))}
    </g>
  );
}

/**
 * The cloud where the beams cross, from the side: every atom a dot with a tail as long as it is fast, the light's
 * arrows round it, its temperature and the time gone.
 */
export function CloudView({ setup, cloud }: { setup: Setup; cloud: Cloud }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const kelvin = useKelvin();
  const { left, right, top, bottom } = SCENE;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.lasercooling.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <marker
          id="lasercooling-head"
          viewBox="0 0 8 8"
          refX={7}
          refY={4}
          markerWidth={4.5}
          markerHeight={4.5}
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(LIGHT_HUE)} />
        </marker>
        <clipPath id="lasercooling-box">
          <rect x={left} y={top} width={right - left} height={bottom - top} />
        </clipPath>
      </defs>
      <Beams />
      <rect
        x={left}
        y={top}
        width={right - left}
        height={bottom - top}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <g clipPath="url(#lasercooling-box)">
        {cloud.places.map(([px, py], k) => {
          const [vx, vy] = cloud.speeds[k];
          const x = left + wrap((px + BOX_M / 2) * PER_M, right - left);
          const y = top + wrap((bottom - top) / 2 - py * PER_M, bottom - top);
          const speed = Math.hypot(vx, vy);
          const tail = speed > 0 ? Math.min(TAIL.perMS * speed, TAIL.most) / speed : 0;
          return (
            <g key={k}>
              <line
                x1={x - vx * tail}
                y1={y + vy * tail}
                x2={x}
                y2={y}
                stroke={hue(ATOM_HUE)}
                strokeOpacity={0.55}
                strokeWidth={2}
              />
              <circle cx={x} cy={y} r={3.4} fill={hue(ATOM_HUE)} />
            </g>
          );
        })}
      </g>
      <text x={8} y={22} fontSize={16} fontWeight={600} className="fill-current">
        {kelvin(kelvinOf(setup, cloud))}
      </text>
      <text x={SCENE.width - 8} y={22} fontSize={14} textAnchor="end" className="fill-current">
        {`${formatNumber(cloud.steps / 1000, 1, locale)} ms`}
      </text>
      <line x1={left} y1={280} x2={left + PER_M / 1000} y2={280} stroke="currentColor" strokeWidth={2} />
      <text x={left + PER_M / 1000 + 8} y={285} fontSize={13} className="fill-current">
        1 mm
      </text>
    </svg>
  );
}

/** The push's chart in its own units. */
const CHART = { width: 360, height: 210, left: 12, right: 348, top: 24, base: 168 };
/** How far to each side the speeds go: the Doppler shift in line widths. */
const REACH = 2.5;

/**
 * The light's push on an atom over its speed along two facing beams: each beam alone (dashed), both together (the
 * line), and every atom of the cloud as a stroke at its own speed.
 */
export function PushChart({ setup, cloud }: { setup: Setup; cloud: Cloud }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [, wavelength, gamma] = ATOMS[setup.atom];
  const most = (REACH * gamma * wavelength) / (2 * Math.PI);
  const recoil = figures(setup).recoil_m_s;
  const peak = (recoil * (gamma / 2) * setup.power) / (1 + 6 * setup.power);
  const middle = (CHART.top + CHART.base) / 2;
  const x = (v: number) => (CHART.left + CHART.right) / 2 + (v / most) * ((CHART.right - CHART.left) / 2);
  const y = (a: number) => middle - (a / (1.08 * peak)) * ((CHART.base - CHART.top) / 2);
  const speeds = Array.from({ length: 141 }, (_, i) => ((i - 70) / 70) * most);
  const line = (push: (v: number) => number) =>
    speeds.map((v) => `${x(v).toFixed(1)},${y(push(v)).toFixed(1)}`).join(" ");
  const end = `${formatNumber(most, 0, locale)} m/s`;
  const c = (key: string) => t(`experiments.lasercooling.chart.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lasercooling.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={middle} x2={CHART.right} y2={middle} stroke="currentColor" />
      <line x1={x(0)} y1={CHART.top} x2={x(0)} y2={CHART.base} stroke="currentColor" strokeOpacity={0.5} />
      {[line((v) => recoil * rateS(setup, -v)), line((v) => -recoil * rateS(setup, v))].map((points, k) => (
        <polyline key={k} points={points} fill="none" stroke={hue(LIGHT_HUE)} strokeWidth={1.4} strokeDasharray="4 3" />
      ))}
      <polyline points={line((v) => pushMS2(setup, v))} fill="none" stroke="currentColor" strokeWidth={2.4} />
      {cloud.speeds.map(([v], k) =>
        Math.abs(v) > most ? null : (
          <line
            key={k}
            x1={x(v)}
            y1={middle - 6}
            x2={x(v)}
            y2={middle + 6}
            stroke={hue(ATOM_HUE)}
            strokeOpacity={0.7}
          />
        ),
      )}
      <text x={CHART.left} y={14} fontSize={10} className="fill-current">
        {`↑ ${c("push_right")}`}
      </text>
      <text x={CHART.left} y={CHART.base + 14} fontSize={10} className="fill-current">
        {`↓ ${c("push_left")}`}
      </text>
      <text x={CHART.left} y={CHART.height - 8} fontSize={10} className="fill-current">
        {`← ${c("runs_left")}, ${end}`}
      </text>
      <text x={CHART.right} y={CHART.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {`${c("runs_right")}, ${end} →`}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units; its top in Doppler limits, which every coldest tuning stays below. */
const TRICK = { width: 360, height: 210, left: 46, right: 348, top: 30, base: 172, limits: 5 };

/**
 * How cold the cloud gets over the laser's tuning: the curve below the line with its coldest point, the Doppler limit
 * (dashed), and the side above the line, tinted, where the light heats.
 */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const kelvin = useKelvin();
  const f = figures(setup);
  const top = TRICK.limits * f.limit_k;
  const x = (d: number) => TRICK.left + ((d - DETUNING[0]) / (DETUNING[1] - DETUNING[0])) * (TRICK.right - TRICK.left);
  const y = (k: number) => TRICK.base - (k / top) * (TRICK.base - TRICK.top);
  const points = Array.from({ length: 200 }, (_, i) => -2 + i / 100).flatMap((detuning) => {
    const k = settledK({ ...setup, detuning });
    return k !== null && k <= top ? [`${x(detuning).toFixed(1)},${y(k).toFixed(1)}`] : [];
  });
  const s = (key: string) => t(`experiments.lasercooling.trick.${key}`);
  const word = (text: string, at: number, down: number, anchor: "start" | "middle" | "end" = "middle") => (
    <text x={at} y={down} fontSize={10} textAnchor={anchor} className="fill-current">
      {text}
    </text>
  );
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.lasercooling.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={x(0)}
        y={TRICK.top}
        width={TRICK.right - x(0)}
        height={TRICK.base - TRICK.top}
        fill={hue(HEAT_HUE)}
        fillOpacity={0.16}
      />
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={x(0)} y1={TRICK.top} x2={x(0)} y2={TRICK.base} stroke="currentColor" />
      <line
        x1={TRICK.left}
        y1={y(f.limit_k)}
        x2={x(0)}
        y2={y(f.limit_k)}
        stroke={hue(LIGHT_HUE)}
        strokeDasharray="4 3"
      />
      <polyline points={points.join(" ")} fill="none" stroke={hue(ATOM_HUE)} strokeWidth={2.4} />
      <circle cx={x(f.best_detuning)} cy={y(f.best_k)} r={4.5} fill={hue(ATOM_HUE)} />
      {word(`${s("coldest")} ${kelvin(f.best_k)}`, TRICK.left, 16, "start")}
      {word(s("heats"), (x(0) + TRICK.right) / 2, (TRICK.top + TRICK.base) / 2)}
      {word(`${s("limit")} ${kelvin(f.limit_k)}`, TRICK.left + 2, y(f.limit_k) + 13, "start")}
      {word(kelvin(top), TRICK.left - 4, TRICK.top + 4, "end")}
      {word("0", TRICK.left - 4, TRICK.base, "end")}
      {[-2, -1, 0, 1, 2].map((d) => (
        <text key={d} x={x(d)} y={TRICK.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(d, 0, locale)}
        </text>
      ))}
      {word(s("axis"), (TRICK.left + TRICK.right) / 2, TRICK.height - 6)}
    </svg>
  );
}
