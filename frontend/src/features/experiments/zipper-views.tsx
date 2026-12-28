/**
 * The drawings of the zip's page: `SceneView`, `OpeningBars` and `BendChart`.
 *
 * Apart from `zipper-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `zipper-sections.tsx` the text below it, and this file the drawings. Every number and place drawn is the port's (`simulate/zipper.ts`); how
 * wide a tooth's head and knob are and the slider's own thickness are drawn freely.
 */

import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  BEND_MM,
  openingMm,
  PITCH_MM,
  place,
  teeth,
  TOOTH_MM,
  type Setup,
  type Tooth,
  type ZipFigures,
} from "./simulate/zipper";
import { STAGE, VIEW_FRAME } from "./stage";

const CLOSED_HUE = 0;
const PASSING_HUE = 1;

/** The scene, pixels: its scale a millimetre, where the closed end stands, the line the knobs lie on, the strip on top kept for words. */
const SCENE = { width: 360, height: 300, scale: 7.2, left: 20, mid: 168, strip: 36 } as const;
/** Drawn freely, mm: the head beyond the knob, half the knob's width, the clamp behind the tape's edge. */
const HEAD_MM = 0.9;
const KNOB_HALF_MM = 0.55;
const CLAMP_MM = 1;
/** The slider's wall outside the tape's edge, its tongue's play to the heads, and how far it goes on behind its bend, mm. */
const WALL_MM = 1.4;
const PLAY_MM = 0.25;
const TAIL_MM = 1.5;

function Frame({ label, height, children }: { label: string; height: number; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 360 ${height}`} role="img" aria-label={label} className={`${VIEW_FRAME} ${STAGE.wide}`}>
      {children}
    </svg>
  );
}

const n1 = (value: number) => value.toFixed(1);
const xOf = (alongMm: number) => SCENE.left + SCENE.scale * alongMm;
/** `up` is 1 for the upper row, -1 for the lower: its mirror image. */
const yOf = (setup: Setup, outMm: number, up: number) => SCENE.mid - up * SCENE.scale * (setup.reach_mm + outMm);

/** A tooth seen from above, its place on the tape's edge at 0/0, its head downwards: the knob on the left, the hollow on the right. */
function toothPath(setup: Setup): string {
  const s = SCENE.scale;
  const half = (s * TOOTH_MM) / 2;
  const [reach, knob, wide] = [s * setup.reach_mm, s * setup.knob_mm, s * KNOB_HALF_MM];
  const [foot, head] = [-s * CLAMP_MM, reach + s * HEAD_MM];
  return [
    `M${n1(-half)},${n1(foot)} H${n1(half)} V${n1(reach - wide)}`,
    `A${n1(knob)},${n1(wide)} 0 0 0 ${n1(half)},${n1(reach + wide)} V${n1(head)} H${n1(-half)} V${n1(reach + wide)}`,
    `A${n1(knob)},${n1(wide)} 0 0 1 ${n1(-half)},${n1(reach - wide)} Z`,
  ].join(" ");
}

/** The points along a tape from one place to another, shifted by `inwards` mm from its edge towards the other row. */
function along(setup: Setup, fromMm: number, toMm: number, inwards: number): { x: number; out: number }[] {
  return Array.from({ length: 41 }, (_, i) => {
    const at = place(setup, fromMm + ((toMm - fromMm) * i) / 40);
    const turn = (at.turn_deg * Math.PI) / 180;
    return { x: at.along_mm + inwards * Math.sin(turn), out: at.out_mm - inwards * Math.cos(turn) };
  });
}

function pointsOf(setup: Setup, line: { x: number; out: number }[], up: number): string[] {
  return line.map(({ x, out }) => `${n1(xOf(x))},${n1(yOf(setup, out, up))}`);
}

/** The slider, seen through: its walls along both tapes, and the tongue between the rows. */
function Slider({ setup }: { setup: Setup }) {
  const end = setup.closed_mm + (setup.bend_mm * setup.angle_deg * Math.PI) / 180 + TAIL_MM;
  const wall = along(setup, setup.closed_mm - 2, end, -WALL_MM);
  const tongue = along(setup, setup.closed_mm, end, setup.reach_mm + HEAD_MM + PLAY_MM).filter(
    ({ out }) => out + setup.reach_mm > 0,
  );
  const closed = (line: { x: number; out: number }[]) =>
    [...pointsOf(setup, line, 1), ...pointsOf(setup, line, -1).reverse()].join(" ");
  return (
    <g>
      <polygon
        points={closed(wall)}
        fill="currentColor"
        fillOpacity={0.12}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {tongue.length > 1 && <polygon points={closed(tongue)} fill="currentColor" fillOpacity={0.55} />}
    </g>
  );
}

/** The pull across on each tape, at the slider's open end: the longer, the harder. */
function Pulls({ setup }: { setup: Setup }) {
  const hue = useChartHue();
  const id = useId();
  if (setup.side_n === 0) return null;
  const end = setup.closed_mm + (setup.bend_mm * setup.angle_deg * Math.PI) / 180 + TAIL_MM;
  const [wall] = along(setup, end, end, -WALL_MM);
  const long = 6 + 0.35 * setup.side_n;
  return (
    <g stroke={hue(PASSING_HUE)} strokeWidth={2.5}>
      <defs>
        <marker id={id} viewBox="0 0 8 8" refX={2} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(PASSING_HUE)} stroke="none" />
        </marker>
      </defs>
      {[1, -1].map((up) => {
        const y = yOf(setup, wall.out, up) - up * 3;
        return <line key={up} x1={xOf(wall.x)} x2={xOf(wall.x)} y1={y} y2={y - up * long} markerEnd={`url(#${id})`} />;
      })}
    </g>
  );
}

/** The zip to scale: closed on the left of the slider, the rows bent apart in it; the tooth that comes next is coloured on its own. */
export function SceneView({ setup, shown }: { setup: Setup; shown: ZipFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const clip = useId();
  const path = toothPath(setup);
  const all = teeth(setup);
  const next = all.find((tooth) => (tooth.number * PITCH_MM) / 2 > setup.closed_mm)?.number;
  const colour = (tooth: Tooth) => {
    if (tooth.number === next) return hue(PASSING_HUE);
    return (tooth.number * PITCH_MM) / 2 <= setup.closed_mm ? hue(CLOSED_HUE) : "currentColor";
  };
  return (
    <Frame label={t("experiments.zipper.view_scene")} height={SCENE.height}>
      <clipPath id={clip}>
        <rect x={0} y={SCENE.strip} width={SCENE.width} height={SCENE.height - SCENE.strip} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        {[1, -1].map((up) => (
          <polyline
            key={up}
            points={pointsOf(setup, along(setup, -3, 60, -1.2), up).join(" ")}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.3}
            strokeWidth={SCENE.scale * 1.8}
          />
        ))}
        {all.map((tooth) => {
          const up = tooth.row === 0 ? 1 : -1;
          const { along_mm, out_mm, turn_deg } = tooth.place;
          return (
            <path
              key={tooth.number}
              d={path}
              transform={`translate(${n1(xOf(along_mm))},${n1(yOf(setup, out_mm, up))}) scale(1,${up}) rotate(${n1(-turn_deg)})`}
              fill={colour(tooth)}
              fillOpacity={0.8}
            />
          );
        })}
        <Slider setup={setup} />
        <Pulls setup={setup} />
      </g>
      <text x={12} y={23} fontSize={14} fontWeight={600} className="fill-current">
        {t("experiments.zipper.scene.hooks", {
          hooks: formatNumber(shown.hooks, 0, locale),
          all: formatNumber(shown.all_hooks, 0, locale),
        })}
      </text>
    </Frame>
  );
}

/** The bars: their left end and their scale, pixels a millimetre (the widest opening is 3.88 mm). */
const BARS = { left: 12, scale: 84, height: 172 } as const;

/** What opens on the bend against what a tooth needs, and what a straight row leaves, as bars to one scale. */
export function OpeningBars({ shown }: { shown: ZipFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, mm: number) =>
    t(`experiments.zipper.bars.${key}`, { mm: `${formatNumber(mm, 2, locale)}\u00a0mm` });
  const need = BARS.left + BARS.scale * shown.needed_mm;
  const straight = PITCH_MM - TOOTH_MM;
  const bars = [
    { key: "straight", y: 18, mm: straight, fill: "currentColor" },
    { key: "needed", y: 72, mm: shown.needed_mm, fill: hue(PASSING_HUE) },
    { key: "opening", y: 126, mm: shown.opening_mm, fill: hue(CLOSED_HUE) },
  ];
  return (
    <Frame label={t("experiments.zipper.view_bars")} height={BARS.height}>
      {bars.map(({ key, y, mm, fill }) => (
        <g key={key}>
          <text x={BARS.left} y={y} fontSize={13} className="fill-current">
            {w(key, mm)}
          </text>
          <rect x={BARS.left} y={y + 7} width={n1(BARS.scale * mm)} height={14} fill={fill} fillOpacity={0.8} />
        </g>
      ))}
      {[
        [21, 43],
        [75, 97],
        [129, 151],
      ].map(([from, to]) => (
        <line key={from} x1={need} x2={need} y1={from + 2} y2={to} stroke="currentColor" strokeDasharray="4 3" />
      ))}
    </Frame>
  );
}

const CHART = { left: 48, right: 344, top: 52, foot: 200, height: 248 } as const;
const across = (bend: number) =>
  CHART.left + ((CHART.right - CHART.left) * (bend - BEND_MM[0])) / (BEND_MM[1] - BEND_MM[0]);
/** The opening from 1 to 3 mm. */
const upTo = (mm: number) => CHART.foot - ((CHART.foot - CHART.top) * (mm - 1)) / 2;

/** The opening over the bend's radius; dashed what a tooth needs; the dot the slider at the page's start. */
export function BendChart({ setup, shown }: { setup: Setup; shown: ZipFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.zipper.chart.${key}`);
  const curve = Array.from({ length: 111 }, (_, i) => BEND_MM[0] + i / 2)
    .map((bend) => `${n1(across(bend))},${n1(upTo(openingMm(bend, setup.reach_mm)))}`)
    .join(" ");
  const need = upTo(shown.needed_mm);
  const widest = across(shown.widest_mm);
  return (
    <Frame label={t("experiments.zipper.view_chart")} height={CHART.height}>
      <rect
        x={CHART.left}
        y={CHART.top}
        width={widest - CHART.left}
        height={CHART.foot - CHART.top}
        fill={hue(CLOSED_HUE)}
        fillOpacity={0.12}
      />
      <g fontSize={13} className="fill-current">
        <text x={12} y={18}>
          {c("up")}
        </text>
        <text x={12} y={37}>
          {c("needed")}
        </text>
        {[1, 2, 3].map((mm) => (
          <g key={mm}>
            <line
              x1={CHART.left}
              x2={CHART.right}
              y1={upTo(mm)}
              y2={upTo(mm)}
              stroke="currentColor"
              strokeOpacity={mm === 1 ? 1 : 0.2}
            />
            <text x={CHART.left - 7} y={upTo(mm) + 4} textAnchor="end">
              {formatNumber(mm, 0, locale)}
            </text>
          </g>
        ))}
        {[5, 20, 40, 60].map((bend) => (
          <g key={bend}>
            <line x1={across(bend)} x2={across(bend)} y1={CHART.foot} y2={CHART.foot + 5} stroke="currentColor" />
            <text x={across(bend)} y={CHART.foot + 19} textAnchor={bend === 60 ? "end" : "middle"}>
              {formatNumber(bend, 0, locale)}
            </text>
          </g>
        ))}
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 9} textAnchor="middle">
          {c("axis")}
        </text>
      </g>
      <line
        x1={CHART.left}
        x2={CHART.right}
        y1={need}
        y2={need}
        stroke={hue(PASSING_HUE)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <polyline points={curve} fill="none" stroke={hue(CLOSED_HUE)} strokeWidth={2.5} />
      <circle
        cx={across(setup.bend_mm)}
        cy={upTo(shown.opening_mm)}
        r={6}
        fill={hue(CLOSED_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </Frame>
  );
}
