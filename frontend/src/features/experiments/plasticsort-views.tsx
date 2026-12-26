/**
 * The drawings of the plastics sorted in a tub: `TubView` (six flakes on their way up or down in the bath) and `LineView` (every
 * plastic's density on one line, the baths as cuts through it).
 *
 * Apart from `plasticsort-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `plasticsort-sections.tsx` the text below it. Every number drawn is the port's (`simulate/plasticsort.ts`).
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { Piece, Plastic, PlasticsortFigures } from "./simulate/plasticsort";
import { STAGE, VIEW_FRAME } from "./stage";

/** Water and the plastics' colours, the same by day and night; every flake has a dark edge and its name above it. */
const WATER = "#5b9fcf";
const INK = "#222022";
const COLOURS: Record<Plastic, string> = {
  PP: "#e05a47",
  PE: "#f4efe3",
  PS: "#c9b6e4",
  ABS: "#f2c230",
  PET: "#8fd3c8",
  PVC: "#9aa3ab",
};

/** The tub in its own units. */
const TUB = { width: 360, height: 300, left: 12, right: 348, rim: 46, surface: 62, floor: 266 };

const columnOf = (i: number) => TUB.left + ((i + 0.5) * (TUB.right - TUB.left)) / 6;

/** What each plastic is met as, round its own middle: a cap, a canister, a CD case, a building brick, a bottle, a pipe. */
const THINGS: Record<Plastic, ReactNode> = {
  PP: (
    <>
      <rect x={-13} y={-8} width={26} height={16} rx={3} />
      <path d="M-7,-4 V5 M-2.3,-4 V5 M2.3,-4 V5 M7,-4 V5" />
    </>
  ),
  PE: <path d="M-11,15 V-5 L-3,-10 V-15 H7 V-10 L11,-6 V15 Z M2,-5 H7 V4 H2 Z" fillRule="evenodd" />,
  PS: (
    <>
      <rect x={-14} y={-13} width={28} height={26} rx={1.5} />
      <circle cx={2} cy={0} r={9.5} />
      <circle cx={2} cy={0} r={2.5} />
    </>
  ),
  ABS: <path d="M-14,10 V-5 H-11 V-10 H-3 V-5 H3 V-10 H11 V-5 H14 V10 Z" />,
  PET: (
    <>
      <path d="M-3.5,-15 H3.5 V-10 C3.5,-6 8,-6 8,-1 V13 Q8,15 6,15 H-6 Q-8,15 -8,13 V-1 C-8,-6 -3.5,-6 -3.5,-10 Z" />
      <path d="M-8,2 H8 M-8,8 H8" />
    </>
  ),
  PVC: (
    <>
      <path d="M-8,-8 H8 V8 H-8 Z" stroke="none" />
      <path d="M-8,-8 H8 M-8,8 H8" />
      <ellipse cx={8} cy={0} rx={4} ry={8} />
      <path d="M-8,-8 A4,8 0 0 0 -8,8" />
    </>
  ),
};

/** Half of each thing's height, so that it lies on the floor and floats with its lighter share above the water. */
const HALF: Record<Plastic, number> = { PP: 8, PE: 15, PS: 13, ABS: 10, PET: 15, PVC: 8 };

/** Where a flake's middle is drawn after `seconds`: from halfway down to the floor, or to the surface. */
function heightOf(piece: Piece, bath: number, seconds: number): number {
  const start = (TUB.surface + TUB.floor) / 2;
  if (piece.arrive_s === null) return start;
  const half = HALF[piece.name];
  const end =
    piece.fate === "sinks" ? TUB.floor - half - 2 : TUB.surface + half * ((2 * piece.density_g_cm3) / bath - 1);
  return start + (end - start) * Math.min(1, seconds / piece.arrive_s);
}

export function TubView({ shown, seconds }: { shown: PlasticsortFigures; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, rim, surface, floor } = TUB;
  return (
    <svg
      viewBox={`0 0 ${TUB.width} ${TUB.height}`}
      role="img"
      aria-label={t("experiments.plasticsort.view_tub")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={left} y={surface} width={right - left} height={floor - surface} fill={WATER} fillOpacity={0.35} />
      {shown.pieces.map((piece, i) => (
        <g
          key={piece.name}
          transform={`translate(${columnOf(i)},${heightOf(piece, shown.bath_g_cm3, seconds)})`}
          fill={COLOURS[piece.name]}
          stroke={INK}
          strokeWidth={1.4}
          strokeLinejoin="round"
        >
          {THINGS[piece.name]}
        </g>
      ))}
      <line x1={left} x2={right} y1={surface} y2={surface} stroke="currentColor" strokeWidth={1} />
      <path d={`M${left},${rim} V${floor} H${right} V${rim}`} fill="none" stroke="currentColor" strokeWidth={3} />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        {shown.pieces.map((piece, i) => (
          <g key={piece.name}>
            <text x={columnOf(i)} y={16} fontWeight={600}>
              {piece.name}
            </text>
            <text x={columnOf(i)} y={32}>
              {formatNumber(piece.density_g_cm3, 3, locale)}
            </text>
          </g>
        ))}
        <text x={TUB.width / 2} y={floor + 23} fontSize={13}>
          {`${t("experiments.plasticsort.drawn.bath")}: ${formatNumber(shown.bath_g_cm3, 3, locale)}\u00a0g/cm³`}
        </text>
      </g>
    </svg>
  );
}

/** The line in its own units: 0.88 to 1.4 g/cm³, a row for each plastic. */
const LINE = { width: 360, height: 214, left: 48, right: 350, least: 0.88, most: 1.4, top: 40, row: 22, axis: 170 };
const TICKS = [0.9, 1, 1.1, 1.2, 1.3, 1.4] as const;
const CUT = "#c2410c";

/** Every plastic's density, the bar the range of its kind, the dot the flake; `cuts` are baths, `current` the one in the tub. */
export function LineView({
  pieces,
  cuts,
  current,
  numbered = false,
}: {
  pieces: readonly Piece[];
  cuts: readonly number[];
  current?: number;
  /** Numbers the fields between the cuts, which must stand apart for it. */
  numbered?: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, least, most, top, row, axis } = LINE;
  const x = (density: number) => left + ((density - least) / (most - least)) * (right - left);
  const edges = [least, ...cuts, most];
  return (
    <svg
      viewBox={`0 0 ${LINE.width} ${LINE.height}`}
      role="img"
      aria-label={t(`experiments.plasticsort.${numbered ? "view_cuts" : "view_line"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {cuts.map((cut) => (
        <line
          key={cut}
          x1={x(cut)}
          x2={x(cut)}
          y1={top - 16}
          y2={axis}
          stroke={CUT}
          strokeWidth={1.5}
          strokeDasharray="5 3"
        />
      ))}
      {current !== undefined && (
        <line x1={x(current)} x2={x(current)} y1={top - 16} y2={axis} stroke={WATER} strokeWidth={3} />
      )}
      {pieces.map((piece, i) => (
        <g key={piece.name} stroke={INK} fill={COLOURS[piece.name]}>
          <rect
            x={x(piece.least_g_cm3)}
            y={top + i * row - 4}
            width={x(piece.most_g_cm3) - x(piece.least_g_cm3)}
            height={8}
            rx={2}
          />
          <circle cx={x(piece.density_g_cm3)} cy={top + i * row} r={5.5} strokeWidth={1.5} />
        </g>
      ))}
      <line x1={left} x2={right} y1={axis} y2={axis} stroke="currentColor" strokeWidth={1.5} />
      <g fontSize={12} className="fill-current">
        {pieces.map((piece, i) => (
          <text key={piece.name} x={8} y={top + i * row + 4} fontWeight={600}>
            {piece.name}
          </text>
        ))}
        {numbered &&
          edges.slice(1).map((edge, i) => (
            <text key={edge} x={(x(edges[i]) + x(edge)) / 2} y={18} textAnchor="middle" fontWeight={600}>
              {i + 1}
            </text>
          ))}
        {TICKS.map((tick, i) => (
          <g key={tick}>
            <line x1={x(tick)} x2={x(tick)} y1={axis} y2={axis + 5} stroke="currentColor" />
            <text x={x(tick)} y={axis + 19} textAnchor={i === TICKS.length - 1 ? "end" : "middle"}>
              {formatNumber(tick, 1, locale)}
            </text>
          </g>
        ))}
        <text x={(left + right) / 2} y={axis + 37} textAnchor="middle">
          {t("experiments.plasticsort.drawn.axis")}
        </text>
      </g>
    </svg>
  );
}
