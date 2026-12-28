/**
 * The drawings of the page of the bent paper clip: `SceneView`, `LifeChart` and `TrickView`.
 *
 * Apart from `paperclip-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `paperclip-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's (`simulate/paperclip.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, MEASURED, strainAt, type Clip, type ClipFigures, type Setup } from "./simulate/paperclip";
import { STAGE, VIEW_FRAME } from "./stage";

const USED_HUE = 1;
const STRETCHED_HUE = 2;
const PRESSED_HUE = 0;
const STEEL = "rgb(150,154,162)";
const HOLDER = "rgb(128,116,104)";

/** The scene in its own units: where the wire leaves the holder, units per millimetre, and the bar of what is used up. */
const VIEW = { width: 360, height: 312, x: 130, y: 142, perMm: 7 } as const;
const BAR = { left: 20, right: 340, y: 270, height: 15 } as const;
/** The straight end beyond the bend, mm: shorter behind a long bend, so that the wire upright stays inside the drawing. */
const tailMm = (length: number) => 16 - 0.65 * length;
/** Into how many straight pieces the bend is drawn, and how far apart the broken ends lie. */
const PIECES = 24;
const GAP = 13;

const radians = (deg: number) => (deg * Math.PI) / 180;

/** The place on the wire `along` units from the holder, `off` units above its middle, bent by `turn` over `length` units. */
function place(turn: number, length: number, along: number, off: number): string {
  const bent = Math.min(along, length);
  const heading = (turn * bent) / length;
  const straight = Math.abs(turn) < 1e-6;
  const x = straight ? bent : (Math.sin(heading) * length) / turn;
  const y = straight ? 0 : ((1 - Math.cos(heading)) * length) / turn;
  const rest = along - bent;
  const over = x + rest * Math.cos(heading) - off * Math.sin(heading);
  const up = y + rest * Math.sin(heading) + off * Math.cos(heading);
  return `${(VIEW.x + over).toFixed(1)},${(VIEW.y - up).toFixed(1)}`;
}

/** A line along the wire from one place to another, both in units from the holder. */
function wireLine(turn: number, length: number, from: number, to: number, off = 0): string {
  const inBend = Array.from({ length: PIECES + 1 }, (_, i) => (length * i) / PIECES).filter((s) => s > from && s < to);
  return [from, ...inBend, to].map((s) => place(turn, length, s, off)).join(" ");
}

/** One piece of the wire, its outer layers coloured where it is bent: one side stretched, the other pressed together. */
function Piece({ setup, turn, from, to }: { setup: Setup; turn: number; from: number; to: number }) {
  const hue = useChartHue();
  const length = VIEW.perMm * setup.length_mm;
  const wide = VIEW.perMm * setup.wire_mm;
  const layer = Math.max(1.5, wide / 4);
  const strength = Math.min(1, Math.abs(turn) / 0.5);
  const bentTo = Math.min(to, length);
  return (
    <g fill="none">
      <polyline points={wireLine(turn, length, from, to)} stroke={STEEL} strokeWidth={wide} />
      {[1, -1].map((side) => (
        <polyline
          key={side}
          points={wireLine(turn, length, from, bentTo, (side * (wide - layer)) / 2)}
          stroke={hue(side * turn > 0 ? PRESSED_HUE : STRETCHED_HUE)}
          strokeOpacity={strength}
          strokeWidth={layer}
        />
      ))}
    </g>
  );
}

/** The wire, whole or in two pieces, the second moved off along its own direction. */
function Wire({ setup, deg, broken }: { setup: Setup; deg: number; broken: boolean }) {
  const turn = radians(deg);
  const length = VIEW.perMm * setup.length_mm;
  const end = length + VIEW.perMm * tailMm(setup.length_mm);
  if (!broken) return <Piece setup={setup} turn={turn} from={0} to={end} />;
  const away = [GAP * Math.cos(turn / 2), -GAP * Math.sin(turn / 2)].map((v) => v.toFixed(1)).join(" ");
  return (
    <>
      <Piece setup={setup} turn={turn} from={0} to={length / 2} />
      <g transform={`translate(${away})`}>
        <Piece setup={setup} turn={turn} from={length / 2} to={end} />
      </g>
    </>
  );
}

/** How much of the wire's life is used up: a slice for every bend, or for as many as one swing of the drawing stands for. */
function UsedBar({ marks }: { marks: readonly number[] }) {
  const hue = useChartHue();
  const across = (share: number) => BAR.left + (BAR.right - BAR.left) * share;
  return (
    <g>
      {marks.map((used, i) => (
        <rect
          key={used}
          x={across(marks[i - 1] ?? 0)}
          y={BAR.y}
          width={across(used) - across(marks[i - 1] ?? 0)}
          height={BAR.height}
          fill={hue(USED_HUE)}
          fillOpacity={i % 2 ? 0.55 : 0.9}
        />
      ))}
      <rect
        x={BAR.left}
        y={BAR.y}
        width={BAR.right - BAR.left}
        height={BAR.height}
        fill="none"
        stroke="currentColor"
        rx={2}
      />
    </g>
  );
}

/** The wire in its holder, bent as it is now, where the bending ends on either side, and the bar of the life used up. */
export function SceneView({
  setup,
  clip,
  deg,
  marks,
  shown,
  used,
}: {
  setup: Setup;
  clip: Clip;
  deg: number;
  marks: readonly number[];
  shown: ClipFigures;
  /** The life used up, per cent, as the status line writes it. */
  used: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, value: string) => t(`experiments.paperclip.scene.${key}`, { value });
  const length = VIEW.perMm * setup.length_mm;
  const end = length + VIEW.perMm * tailMm(setup.length_mm);
  const ends = [setup.angle_deg, setup.sides === "both" ? -setup.angle_deg : 0];
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.paperclip.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ends.map((limit) => (
        <polyline
          key={limit}
          points={wireLine(radians(limit), length, 0, end)}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.45}
          strokeDasharray="3 4"
        />
      ))}
      <Wire setup={setup} deg={deg} broken={clip.used >= 1} />
      <rect x={34} y={VIEW.y - 24} width={VIEW.x - 34} height={48} rx={4} fill={HOLDER} stroke="currentColor" />
      <g fontSize={14} className="fill-current">
        <text x={10} y={16}>
          {w("bends", formatNumber(clip.bends, 0, locale))}
        </text>
        <text x={350} y={16} textAnchor="end">
          {w("strain", formatNumber(100 * shown.strain, 1, locale))}
        </text>
        <text x={VIEW.width / 2} y={VIEW.height - 8} textAnchor="middle">
          {w("used", used)}
        </text>
      </g>
      <UsedBar marks={marks} />
    </svg>
  );
}

const CHART = { width: 360, height: 290, left: 52, right: 346, top: 66, foot: 236 } as const;
/** The axes' ends, as powers of ten: 1 to 100 million bends, a strain of 0.05 % to 60 %. */
const BENDS_END = 8;
const STRAIN_ENDS = [Math.log10(0.0005), Math.log10(0.6)] as const;
const BEND_MARKS = [1, 100, 10_000, 1_000_000] as const;
const STRAIN_MARKS = [0.001, 0.01, 0.1] as const;

const acrossBends = (bends: number) => CHART.left + ((CHART.right - CHART.left) * Math.log10(bends)) / BENDS_END;
const downStrain = (strain: number) =>
  CHART.foot - ((CHART.foot - CHART.top) * (Math.log10(strain) - STRAIN_ENDS[0])) / (STRAIN_ENDS[1] - STRAIN_ENDS[0]);
/** The formula's line: from two bends to forty million. */
const CURVE = Array.from({ length: 61 }, (_, i) => 2 * 10 ** ((7.3 * i) / 60))
  .map((bends) => `${acrossBends(bends).toFixed(1)},${downStrain(strainAt(bends)).toFixed(1)}`)
  .join(" ");

/** The steel's life by its strain: the measured bars, the formula through them, and the reader's wire. */
export function LifeChart({ shown }: { shown: ClipFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.paperclip.chart.${key}`);
  const here = { x: acrossBends(1 / shown.share), y: downStrain(shown.strain) };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.paperclip.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={13} className="fill-current">
        {STRAIN_MARKS.map((strain) => (
          <g key={strain}>
            <line
              x1={CHART.left}
              y1={downStrain(strain)}
              x2={CHART.right}
              y2={downStrain(strain)}
              stroke="currentColor"
              strokeOpacity={0.2}
            />
            <text x={CHART.left - 5} y={downStrain(strain) + 4} textAnchor="end">
              {`${formatNumber(100 * strain, strain < 0.01 ? 1 : 0, locale)}\u00a0%`}
            </text>
          </g>
        ))}
        {BEND_MARKS.map((bends) => (
          <g key={bends}>
            <line
              x1={acrossBends(bends)}
              y1={CHART.top}
              x2={acrossBends(bends)}
              y2={CHART.foot + 5}
              stroke="currentColor"
              strokeOpacity={0.2}
            />
            <text x={acrossBends(bends)} y={CHART.foot + 20} textAnchor="middle">
              {formatNumber(bends, 0, locale)}
            </text>
          </g>
        ))}
        <path d={`M${CHART.left} ${CHART.top}V${CHART.foot}H${CHART.right}`} fill="none" stroke="currentColor" />
        <text x={(CHART.left + CHART.right) / 2} y={CHART.height - 11} textAnchor="middle">
          {w("bends")}
        </text>
        <text x={12} y={CHART.top - 9}>
          {w("strain")}
        </text>
        <circle cx={18} cy={14} r={3.5} fill={hue(PRESSED_HUE)} />
        <text x={30} y={18}>
          {w("bars")}
        </text>
        <line x1={12} y1={33} x2={25} y2={33} stroke="currentColor" strokeWidth={2} />
        <text x={30} y={37}>
          {w("formula")}
        </text>
        <circle cx={196} cy={33} r={5.5} fill="none" stroke={hue(USED_HUE)} strokeWidth={3} />
        <text x={208} y={37}>
          {w("wire")}
        </text>
      </g>
      <polyline points={CURVE} fill="none" stroke="currentColor" strokeWidth={2} />
      {MEASURED.map(([strain, bends]) => (
        <circle
          key={`${strain}-${bends}`}
          cx={acrossBends(bends)}
          cy={downStrain(strain)}
          r={3.5}
          fill={hue(PRESSED_HUE)}
        />
      ))}
      <line x1={here.x} y1={here.y} x2={here.x} y2={CHART.foot} stroke={hue(USED_HUE)} strokeDasharray="4 3" />
      <circle cx={here.x} cy={here.y} r={6.5} fill="none" stroke={hue(USED_HUE)} strokeWidth={3} />
    </svg>
  );
}

const TRICK_DEG = [90, 60, 45, 30, 20] as const;
const TRICK = { width: 360, left: 52, most: 262, row: 30, bar: 18 } as const;

/** The bends to the break at five angles, as bars one below the other. */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = TRICK_DEG.map((angle) => ({ angle, bends: figures({ ...setup, angle_deg: angle }).bends }));
  const most = Math.max(...rows.map((row) => row.bends));
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.row * rows.length + 12}`}
      role="img"
      aria-label={t("experiments.paperclip.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ angle, bends }, i) => {
        const y = 12 + TRICK.row * i;
        const wide = (TRICK.most * bends) / most;
        return (
          <g key={angle} fontSize={14} className="fill-current">
            <text x={TRICK.left - 9} y={y + 14} textAnchor="end">
              {`${formatNumber(angle, 0, locale)}°`}
            </text>
            <rect x={TRICK.left} y={y} width={wide} height={TRICK.bar} fill={hue(USED_HUE)} />
            <text x={TRICK.left + wide + 7} y={y + 14}>
              {formatNumber(bends, 0, locale)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
