/**
 * The drawings of the page "Folded, and open in one pull": `SheetView` (the folded sheet in space, the open one round it),
 * `PacketView` (the closed packet from the front, on the open sheet) and `WaysChart` (how the two ways open against each other).
 *
 * Apart from `origami-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `origami-sections.tsx` the text below it. Every length drawn is the port's (`simulate/origami.ts`); here are only the viewer's
 * place and the scale.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { LENGTH_MM, WIDTH_MM, figures, type Fold, type OrigamiFigures } from "./simulate/origami";
import { STAGE, VIEW_FRAME } from "./stage";

type Point = readonly [number, number];
type Point3 = readonly [number, number, number];
const at = ([x, y]: Point) => `${x.toFixed(2)},${y.toFixed(2)}`;
const outline = (points: readonly Point[]) => `M${points.map(at).join(" L")} Z`;

/** The picture of the sheet: its size, the room for the sheet inside it, and the viewer's place, degrees round and above. */
const SHEET = { width: 400, height: 300, left: 36, top: 56, foot: 268, yaw: 20, pitch: 42 } as const;
const YAW = (SHEET.yaw * Math.PI) / 180;
const PITCH = (SHEET.pitch * Math.PI) / 180;
const MIDDLE: Point = [SHEET.width / 2, (SHEET.top + SHEET.foot) / 2];
/** Where the light comes from, a direction of length 1. */
const LIGHT: Point3 = [0.48, -0.36, 0.8];

/** The panels' corner `i` along and `j` across, in space, the middle of the folded sheet at naught. */
function corner(f: OrigamiFigures, i: number, j: number): Point3 {
  return [
    i * f.reach_mm + (j % 2) * f.shift_mm - f.length_mm / 2,
    j * f.step_mm - f.width_mm / 2,
    ((i % 2) - 0.5) * f.rise_mm,
  ];
}

/** The place on the screen, and how far behind the middle it lies. */
function look([x, y, z]: Point3, k: number): { place: Point; back: number } {
  const deep = y * Math.cos(YAW) - x * Math.sin(YAW);
  return {
    place: [
      MIDDLE[0] + k * (x * Math.cos(YAW) + y * Math.sin(YAW)),
      MIDDLE[1] - k * (z * Math.cos(PITCH) + deep * Math.sin(PITCH)),
    ],
    back: deep * Math.cos(PITCH) - z * Math.sin(PITCH),
  };
}

/** The scale at which this sheet has room at every pull, so that it does not change while the sheet opens. */
function scaleOf(fold: Fold): number {
  const scales = [0, 20, 40, 60, 80, 100].map((pull_pct) => {
    const f = figures({ ...fold, pull_pct });
    const across = f.length_mm * Math.cos(YAW) + f.width_mm * Math.sin(YAW);
    const deep = f.width_mm * Math.cos(YAW) + f.length_mm * Math.sin(YAW);
    const up = f.rise_mm * Math.cos(PITCH) + deep * Math.sin(PITCH);
    return Math.min((SHEET.width - 2 * SHEET.left) / across, (SHEET.foot - SHEET.top) / up);
  });
  return Math.min(...scales);
}

/** How brightly a panel lies in the light, 0 to 1, from two of its sides. */
function shine(from: Point3, one: Point3, other: Point3): number {
  const [a, b] = [one, other].map((to) => [to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
  const square = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const long = Math.hypot(...square) || 1;
  return Math.abs(square[0] * LIGHT[0] + square[1] * LIGHT[1] + square[2] * LIGHT[2]) / long;
}

/** An arrow outwards from a corner of the sheet: where a hand pulls. */
function Pull({ from, colour }: { from: Point; colour: string }) {
  const long = Math.hypot(from[0] - MIDDLE[0], from[1] - MIDDLE[1]) || 1;
  const way: Point = [(from[0] - MIDDLE[0]) / long, (from[1] - MIDDLE[1]) / long];
  const along = (distance: number, aside = 0): Point => [
    from[0] + way[0] * distance - way[1] * aside,
    from[1] + way[1] * distance + way[0] * aside,
  ];
  return (
    <g data-testid="pull" stroke={colour} fill={colour}>
      <circle cx={from[0]} cy={from[1]} r={4} />
      <path d={`M${at(from)} L${at(along(20))}`} strokeWidth={3} />
      <path d={outline([along(29), along(18, 5), along(18, -5)])} />
    </g>
  );
}

/** The folded sheet in space, its panels in the light; dashed, the open sheet at the same scale. */
export function SheetView({ fold, shown }: { fold: Fold; shown: OrigamiFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { slant_deg, columns, strips, sheet_mm } = fold;
  const { k, open } = useMemo(() => {
    const still: Fold = { pull_pct: 100, slant_deg, columns, strips, sheet_mm };
    const scale = scaleOf(still);
    const flat = figures(still);
    const rows = Array.from({ length: strips + 1 }, (_, j) => j);
    const edge = [...rows.map((j) => corner(flat, 0, j)), ...rows.reverse().map((j) => corner(flat, columns, j))];
    return { k: scale, open: outline(edge.map((point) => look(point, scale).place)) };
  }, [slant_deg, columns, strips, sheet_mm]);
  const panels = Array.from({ length: columns * strips }, (_, n) => {
    const [i, j] = [n % columns, Math.floor(n / columns)];
    const corners = [
      corner(shown, i, j),
      corner(shown, i + 1, j),
      corner(shown, i + 1, j + 1),
      corner(shown, i, j + 1),
    ];
    const seen = corners.map((point) => look(point, k));
    return {
      n,
      d: outline(seen.map(({ place }) => place)),
      back: seen.reduce((sum, { back }) => sum + back, 0),
      light: shine(corners[0], corners[1], corners[3]),
    };
  }).sort((one, other) => other.back - one.back);
  const mm = (value: number) => formatNumber(value, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}
      role="img"
      aria-label={t("experiments.origami.view_sheet")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={SHEET.width / 2} y={22} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.origami.scene.size", {
          long: mm(shown.length_mm),
          wide: mm(shown.width_mm),
          high: mm(shown.rise_mm),
        })}
      </text>
      <path d={open} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeDasharray="4 4" />
      {panels.map(({ n, d, light }) => (
        <g key={n} data-testid="panel" strokeLinejoin="round">
          <path d={d} fill="var(--bg-surface)" />
          <path d={d} fill={hue(0)} fillOpacity={0.15 + 0.6 * light} stroke="currentColor" strokeWidth={0.8} />
        </g>
      ))}
      {fold.pull_pct < 100 && (
        <>
          <Pull from={look(corner(shown, 0, 0), k).place} colour={hue(1)} />
          <Pull from={look(corner(shown, columns, strips), k).place} colour={hue(1)} />
        </>
      )}
    </svg>
  );
}

/** The packet's picture: its size, pixels a millimetre and the middle of both sheets. */
const PACKET = { width: 400, height: 264, k: 0.72, x: 200, y: 118 } as const;

/** The closed packet from the front, lying on the open sheet: each column a little further along than the one before. */
export function PacketView({ fold, shown }: { fold: Fold; shown: OrigamiFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { k } = PACKET;
  const [wide, high] = [LENGTH_MM * k, WIDTH_MM * k];
  const slip = shown.slip_mm / fold.columns;
  const place = (x: number, up: number): Point => [
    PACKET.x + k * (x - shown.packet_mm / 2),
    PACKET.y + k * (shown.packet_high_mm / 2 - up),
  ];
  const columns = Array.from({ length: fold.columns }, (_, i) => {
    const [from, to] = i % 2 ? [shown.packet_high_mm, 0] : [0, shown.packet_high_mm];
    return outline([
      place(i * slip, from),
      place((i + 1) * slip, to),
      place((i + 1) * slip + shown.across_mm, to),
      place(i * slip + shown.across_mm, from),
    ]);
  });
  return (
    <svg
      viewBox={`0 0 ${PACKET.width} ${PACKET.height}`}
      role="img"
      aria-label={t("experiments.origami.view_packet")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={PACKET.x - wide / 2}
        y={PACKET.y - high / 2}
        width={wide}
        height={high}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeOpacity={0.45}
        strokeDasharray="4 4"
      />
      <text x={PACKET.x - wide / 2 + 8} y={PACKET.y - high / 2 + 19} fontSize={13} className="fill-current">
        {t("experiments.origami.scene.open")}
      </text>
      {columns.map((d, i) => (
        <path key={i} data-testid="column" d={d} fill={hue(0)} fillOpacity={0.2} stroke={hue(0)} strokeWidth={1.2} />
      ))}
      <text x={PACKET.x} y={PACKET.height - 12} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.origami.scene.packet", {
          long: formatNumber(shown.packet_mm, 0, locale),
          high: formatNumber(shown.packet_high_mm, 0, locale),
        })}
      </text>
    </svg>
  );
}

/** The chart's frame in its own units, and how finely its curves are drawn. */
const CHART = { width: 340, height: 288, left: 44, right: 324, top: 44, base: 244, samples: 80 } as const;
const chartX = (share: number) => CHART.left + share * (CHART.right - CHART.left);
const chartY = (share: number) => CHART.base - share * (CHART.base - CHART.top);
const SLANTS: readonly { slant: number; hue: number; dash?: string }[] = [
  { slant: 60, hue: 2 },
  { slant: 84, hue: 0 },
  { slant: 90, hue: 1, dash: "6 4" },
];

/** Over the width that is open, the length that is: the way each slant takes from closed to open. */
function wayOf(fold: Fold): string {
  const points = Array.from({ length: CHART.samples + 1 }, (_, n): Point => {
    const f = figures({ ...fold, pull_pct: (100 * n) / CHART.samples });
    return [chartX(f.width_share), chartY(f.length_share)];
  });
  return `M${points.map(at).join(" L")}`;
}

/** How the two ways open against each other, at three slants and at the reader's; the dot is the reader's sheet. */
export function WaysChart({ fold }: { fold: Fold }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(fold);
  const n = (value: number) => formatNumber(value, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.origami.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        {SLANTS.map(({ slant, hue: colour, dash }, i) => (
          <g key={slant}>
            <path
              d={`M${CHART.left + 130 + 52 * i},14 h16`}
              stroke={hue(colour)}
              strokeWidth={3}
              strokeDasharray={dash}
            />
            <text x={CHART.left + 150 + 52 * i} y={18}>
              {`${n(slant)}°`}
            </text>
          </g>
        ))}
        <text x={8} y={34}>
          {t("experiments.origami.chart.length")}
        </text>
        <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
        {[0, 50, 100].map((share) => (
          <g key={share}>
            <text x={CHART.left - 6} y={chartY(share / 100) + 4} textAnchor="end">
              {n(share)}
            </text>
            <text x={chartX(share / 100)} y={CHART.base + 17} textAnchor={share === 100 ? "end" : "middle"}>
              {n(share)}
            </text>
          </g>
        ))}
        <text x={CHART.right} y={CHART.base + 36} textAnchor="end">
          {t("experiments.origami.chart.width")}
        </text>
      </g>
      {SLANTS.map(({ slant, hue: colour, dash }) => (
        <path
          key={slant}
          data-testid="way"
          d={wayOf({ ...fold, slant_deg: slant })}
          fill="none"
          stroke={hue(colour)}
          strokeWidth={2.5}
          strokeDasharray={dash}
        />
      ))}
      <path d={wayOf(fold)} fill="none" stroke="currentColor" strokeOpacity={0.5} strokeDasharray="1 3" />
      <circle
        cx={chartX(shown.width_share)}
        cy={chartY(shown.length_share)}
        r={6}
        fill={hue(3)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
    </svg>
  );
}
