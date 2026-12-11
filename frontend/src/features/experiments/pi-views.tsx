/**
 * The drawings of the pi exhibit's page: `DigitsView`.
 *
 * Apart from `pi-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `pi-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { VIEW_FRAME } from "./stage";

/** The strip of digits: slots across, a slot's width, the margin, a row's height. */
const VIEW = { width: 320, margin: 8, slots: 34, row: 58, top: 4 } as const;
const SLOT = (VIEW.width - 2 * VIEW.margin) / VIEW.slots;

/** One search in the strip: its digits, where they stand (`undefined` while
 *  the server is asked, `null` where they are not there), the decimals round
 *  them, and whether they are found (lit) or only being looked at. */
export interface DigitRow {
  label: string;
  string: string;
  first: number | null | undefined;
  before: string;
  after: string;
  lit: boolean;
  hue: number;
}

/**
 * The decimals round each search as a strip: the digits searched for in the
 * middle, boxed and lit in their colour where they stand, the decimals before
 * and after them fading out, "3." ahead of the first; a dashed, empty box where
 * they are not among the million.
 */
export function DigitsView({ rows }: { rows: DigitRow[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const height = VIEW.top + rows.length * VIEW.row;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${height}`}
      role="img"
      aria-label={t("experiments.pi.view")}
      className={`select-none ${VIEW_FRAME}`}
    >
      {rows.map((row, r) => {
        const y = VIEW.top + r * VIEW.row;
        const k = row.string.length;
        const start = Math.floor((VIEW.slots - k) / 2);
        const side = Math.min(start, VIEW.slots - start - k);
        const before = row.first ? row.before.slice(-side) : "";
        const after = row.first ? row.after.slice(0, side) : "";
        const x = (slot: number) => VIEW.margin + (slot + 0.5) * SLOT;
        const fade = (distance: number) => 1 - (0.75 * distance) / side;
        const colour = hue(row.hue);
        const where =
          row.first === undefined
            ? t("experiments.pi.view_searching")
            : row.first === null
              ? t("experiments.pi.view_absent")
              : t("experiments.pi.view_place", { place: formatNumber(row.first, 0, locale) });
        // "3." ahead of the first decimal, where the strip reaches back to it.
        const lead = row.first !== null && row.first !== undefined && row.first - 1 < side ? "3." : "";
        return (
          <g key={r}>
            <text x={VIEW.margin} y={y + 15} fontSize={11} className="fill-current">
              {row.label}
            </text>
            <text x={VIEW.width - VIEW.margin} y={y + 15} fontSize={11} textAnchor="end" fill={colour}>
              {where}
            </text>
            <rect
              x={VIEW.margin + start * SLOT - 1.5}
              y={y + 23}
              width={k * SLOT + 3}
              height={24}
              rx={4}
              fill={row.lit ? colour : "none"}
              fillOpacity={row.lit ? 0.22 : 0}
              stroke={row.first === null ? "currentColor" : colour}
              strokeWidth={row.lit ? 2 : 1.25}
              strokeDasharray={row.first === null ? "3 3" : undefined}
              vectorEffect="non-scaling-stroke"
            />
            {row.first !== null &&
              [...row.string].map((digit, i) => (
                <text
                  key={`m${i}`}
                  x={x(start + i)}
                  y={y + 40}
                  fontSize={14}
                  textAnchor="middle"
                  fontFamily="ui-monospace, monospace"
                  fontWeight={row.lit ? 700 : 400}
                  className="fill-current"
                >
                  {row.first === undefined ? "·" : digit}
                </text>
              ))}
            {row.first === null && (
              <text
                x={x(start + (k - 1) / 2)}
                y={y + 40}
                fontSize={13}
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
                className="fill-current"
                opacity={0.6}
              >
                {row.string}
              </text>
            )}
            {[...before].map((digit, i) => (
              <text
                key={`b${i}`}
                x={x(start - before.length + i)}
                y={y + 40}
                fontSize={13}
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
                className="fill-current"
                opacity={fade(before.length - i)}
              >
                {digit}
              </text>
            ))}
            {lead && (
              <text
                x={VIEW.margin + (start - before.length) * SLOT - 1}
                y={y + 40}
                fontSize={13}
                textAnchor="end"
                fontFamily="ui-monospace, monospace"
                className="fill-current"
              >
                {lead}
              </text>
            )}
            {[...after].map((digit, i) => (
              <text
                key={`a${i}`}
                x={x(start + k + i)}
                y={y + 40}
                fontSize={13}
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
                className="fill-current"
                opacity={fade(i + 1)}
              >
                {digit}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
}
