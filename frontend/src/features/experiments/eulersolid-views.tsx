/**
 * The drawings of the page "Corners minus edges plus faces": `SolidView` (the solid, cut and built upon), `TallyView` (corners and
 * faces laid against the edges) and `SharesView` (what a face adds where three meet at every corner).
 *
 * Apart from `eulersolid-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every corner, face and count drawn is
 * the port's (`simulate/eulersolid.ts`); here are only the viewer's place, the scale and what covers what.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { body, outOf, shares, type EulersolidFigures, type Face, type Setup } from "./simulate/eulersolid";
import type { Point } from "./simulate/spacefill";
import { STAGE, VIEW_FRAME } from "./stage";

const radians = (deg: number) => (deg * Math.PI) / 180;

/** The square picture and the room round the solid. */
const SOLID = { size: 400, margin: 14 } as const;
/** Where the light on the faces comes from, seen by the viewer: across, up, towards him. */
const LIGHT = [-0.45, 0.65, 0.61] as const;
/** The colour of a face by how it came about. */
const HUE: Record<Face["made"], number> = { own: 0, cut: 1, roof: 2 };

/** From where the solid is seen, degrees: round the upright axis, and above (or below) its middle. */
export interface View {
  yaw: number;
  tilt: number;
}

/** A place as the viewer has it: across, up and towards him. */
function look([x, y, z]: Point, { yaw, tilt }: View): Point {
  const [round, tip] = [radians(yaw), radians(tilt)];
  const across = x * Math.cos(round) + y * Math.sin(round);
  const near = x * Math.sin(round) - y * Math.cos(round);
  return [across, z * Math.cos(tip) - near * Math.sin(tip), near * Math.cos(tip) + z * Math.sin(tip)];
}

/** A face as the viewer has it, or none if its outer side looks away: its outline, how much it faces the light, how near it is. */
function seenFace(face: Face, places: readonly Point[]) {
  const corners = face.ring.map((n) => places[n]);
  const out = outOf(corners);
  if (out[2] <= 1e-9) return null;
  const bright = out.reduce((sum, part, i) => sum + part * LIGHT[i], 0) / Math.hypot(...out);
  return {
    face,
    corners,
    bright: Math.max(0, bright),
    // The walls of the hole lie behind all that can cover them; the rest goes by how near it is.
    near: corners.reduce((sum, corner) => sum + corner[2], 0) / corners.length - (face.inside ? 100 : 0),
  };
}

/** The solid as it is now, seen from there. */
export function SolidView({ setup, view }: { setup: Setup; view: View }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { solid } = setup;
  // The solid before any cut sets the scale, so nothing jumps.
  const k = useMemo(() => {
    const whole = body({ solid, cuts: 0, roofs: 0 }).corners;
    return (SOLID.size / 2 - SOLID.margin) / Math.max(...whole.map((corner) => Math.hypot(...corner)));
  }, [solid]);
  const { corners, faces } = body(setup);
  const places = corners.map((corner) => look(corner, view));
  const seen = faces.flatMap((face) => seenFace(face, places) ?? []).sort((one, other) => one.near - other.near);
  const place = ([across, up]: Point) =>
    `${(SOLID.size / 2 + k * across).toFixed(2)} ${(SOLID.size / 2 - k * up).toFixed(2)}`;
  return (
    <svg
      viewBox={`0 0 ${SOLID.size} ${SOLID.size}`}
      role="img"
      aria-label={t(`experiments.eulersolid.${solid === "ring" ? "view_ring" : "view_solid"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g strokeLinejoin="round">
        {seen.map(({ face, corners: outline, bright }) => {
          const d = `M${outline.map(place).join("L")}Z`;
          return (
            <g key={face.ring.join()} data-testid={`face-${face.made}`}>
              <path d={d} fill="var(--bg-surface)" />
              <path
                d={d}
                fill={hue(HUE[face.made])}
                fillOpacity={0.8 - 0.5 * bright}
                stroke="currentColor"
                strokeOpacity={0.9}
                strokeWidth={1.5}
              />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** The two bars: the picture, their ends, their tops and height, and from which width on every single one gets its line. */
const TALLY = { width: 400, height: 122, left: 12, right: 388, upper: 30, lower: 66, bar: 24, single: 5 } as const;

/** Corners and faces laid end to end, the edges under them: what sticks out is the balance. */
export function TallyView({ shown }: { shown: EulersolidFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, count: number) =>
    `${t(`experiments.eulersolid.tally.${key}`)} ${formatNumber(count, 0, locale)}`;
  const { corners, edges, faces, balance } = shown;
  const k = (TALLY.right - TALLY.left) / (corners + faces);
  const bars = [
    { key: "corners", from: 0, many: corners, y: TALLY.upper, opacity: 0.45 },
    { key: "faces", from: corners, many: faces, y: TALLY.upper, opacity: 0.2 },
    { key: "edges", from: 0, many: edges, y: TALLY.lower, opacity: 0.32 },
  ];
  return (
    <svg
      viewBox={`0 0 ${TALLY.width} ${TALLY.height}`}
      role="img"
      aria-label={t("experiments.eulersolid.view_tally")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {bars.map(({ key, from, many, y, opacity }) => {
        const x = TALLY.left + k * from;
        const lines = k < TALLY.single ? [] : Array.from({ length: many - 1 }, (_, n) => x + k * (n + 1));
        return (
          <g key={key} data-testid={`bar-${key}`} stroke="currentColor">
            <rect x={x} y={y} width={k * many} height={TALLY.bar} fill="currentColor" fillOpacity={opacity} />
            <path d={lines.map((at) => `M${at.toFixed(2)} ${y}v${TALLY.bar}`).join("")} strokeOpacity={0.5} />
          </g>
        );
      })}
      {balance > 0 && (
        <rect
          data-testid="balance"
          x={TALLY.left + k * edges}
          y={TALLY.lower}
          width={k * balance}
          height={TALLY.bar}
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 3"
        />
      )}
      <g fontSize={15} className="fill-current">
        <text x={TALLY.left} y={TALLY.upper - 9}>
          {s("corners", corners)}
        </text>
        <text x={TALLY.right} y={TALLY.upper - 9} textAnchor="end">
          {s("faces", faces)}
        </text>
        <text x={TALLY.left} y={TALLY.lower + TALLY.bar + 19}>
          {s("edges", edges)}
        </text>
        <text x={TALLY.right} y={TALLY.lower + TALLY.bar + 19} textAnchor="end" fontWeight={700}>
          {s("balance", balance)}
        </text>
      </g>
    </svg>
  );
}

/** The five faces side by side: the picture, a column's width, a face's size and height, where the two lines of words stand. */
const SHARES = { width: 400, height: 134, step: 78, left: 5, r: 28, y: 40, share: 94, needed: 120 } as const;

/** Sixths as a fraction in its lowest terms, with a proper minus sign. */
function fraction(sixths: number): string {
  if (sixths === 0) return "0";
  const many = Math.abs(sixths);
  const common = 6 % many === 0 ? many : 1;
  return `${sixths < 0 ? "−" : ""}${many / common}/${6 / common}`;
}

/** What a triangle, a square, a pentagon, a hexagon and a heptagon add, and how many of them make 2. */
export function SharesView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const parts = useMemo(() => shares(), []);
  return (
    <svg
      viewBox={`0 0 ${SHARES.width} ${SHARES.height}`}
      role="img"
      aria-label={t("experiments.eulersolid.view_shares")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {parts.map(({ corners, sixths, needed }, n) => {
        const x = SHARES.left + SHARES.step * (n + 0.5);
        const outline = Array.from({ length: corners }, (_, i) => {
          // Standing on an edge.
          const angle = Math.PI / 2 + (Math.PI * (2 * i + 1)) / corners;
          return `${(x + SHARES.r * Math.cos(angle)).toFixed(2)} ${(SHARES.y + SHARES.r * Math.sin(angle)).toFixed(2)}`;
        });
        return (
          <g key={corners} data-testid="share">
            <path
              d={`M${outline.join("L")}Z`}
              fill={hue(corners === 5 ? 1 : 0)}
              fillOpacity={0.5}
              stroke="currentColor"
              strokeWidth={1.5}
              strokeLinejoin="round"
            />
            <g className="fill-current" textAnchor="middle">
              <text x={x} y={SHARES.share} fontSize={18} fontWeight={700}>
                {fraction(sixths)}
              </text>
              <text x={x} y={SHARES.needed} fontSize={15}>
                {needed === null ? "–" : `${needed} ×`}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
