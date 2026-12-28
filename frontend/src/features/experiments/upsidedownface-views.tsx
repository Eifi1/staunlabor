/**
 * The drawings of the page on the turned-over eyes and mouth: `FaceView` (the face as it stands), `MarksChart` (where the
 * visitor saw it tip), `ModelChart` (where it tips and where a late hand marks it) and `PairsChart` (the pairs of 2014).
 *
 * Every angle and every bar is the port's (`simulate/upsidedownface.ts`), or the visitor's own mark.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  RIGHT_2014_PCT,
  TIPPING_2000_DEG,
  TIPPING_2003_DEG,
  figures,
  toldApart,
  type Turning,
} from "./simulate/upsidedownface";
import { STAGE, VIEW_FRAME } from "./stage";
import { Face, type Parts } from "./upsidedownface-face";

const SCENE = { width: 400, height: 240, x: 200, y: 120, scale: 1.12 } as const;

/** The face `angle` degrees from upright, clockwise, and that angle in the corner. */
export function FaceView({ angle, parts }: { angle: number; parts: Parts }) {
  const { t } = useTranslation();
  const locale = useLocale();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.upsidedownface.view_face")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g
        data-testid="face"
        transform={`translate(${SCENE.x} ${SCENE.y}) rotate(${angle.toFixed(2)}) scale(${SCENE.scale})`}
      >
        <Face parts={parts} />
      </g>
      <text x={14} y={30} fontSize={20} className="fill-current tabular-nums">
        {`${formatNumber(angle, 0, locale)}°`}
      </text>
    </svg>
  );
}

const CHART = { width: 400, height: 154, left: 24, right: 380, top: 20, foot: 114 } as const;
/** The two ways' lines: towards upright and back. */
const ROWS = { toward: 52, away: 96 } as const;
const xOf = (angle: number) => CHART.left + ((CHART.right - CHART.left) * angle) / 180;

const TOWARD_HUE = 2;
const AWAY_HUE = 4;

/** The half turn as an axis, one line for each way over it, and behind them where the expression tipped in 2000 and 2003. */
function AngleChart({ label, children }: { label: string; children: ReactNode }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.upsidedownface.chart.${key}`);
  const [low, high] = TIPPING_2000_DEG;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={xOf(low)}
        y={CHART.top}
        width={xOf(high) - xOf(low)}
        height={CHART.foot - CHART.top}
        fill="currentColor"
        opacity={0.25}
      />
      <line
        x1={xOf(TIPPING_2003_DEG)}
        y1={CHART.top}
        x2={xOf(TIPPING_2003_DEG)}
        y2={CHART.foot}
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <g fontSize={12} className="fill-current">
        <text x={xOf((low + high) / 2)} y={14} textAnchor="middle">
          2000
        </text>
        <text x={xOf(TIPPING_2003_DEG)} y={14} textAnchor="middle">
          2003
        </text>
        <text x={xOf(high) + 8} y={ROWS.toward - 14}>
          {`← ${c("toward")}`}
        </text>
        <text x={xOf(high) + 8} y={ROWS.away - 14}>
          {`→ ${c("away")}`}
        </text>
        {[0, 45, 90, 135, 180].map((angle) => (
          <text key={angle} x={xOf(angle)} y={CHART.foot + 17} textAnchor="middle">
            {`${angle}°`}
          </text>
        ))}
        <text x={CHART.right} y={CHART.foot + 34} textAnchor="end">
          {c("angle")}
        </text>
      </g>
      <g stroke="currentColor">
        {[0, 45, 90, 135, 180].map((angle) => (
          <line key={angle} x1={xOf(angle)} y1={CHART.foot} x2={xOf(angle)} y2={CHART.foot + 4} />
        ))}
        <line x1={CHART.left} y1={CHART.foot} x2={CHART.right} y2={CHART.foot} />
        {Object.values(ROWS).map((y) => (
          <line key={y} x1={CHART.left} y1={y} x2={CHART.right} y2={y} opacity={0.4} />
        ))}
      </g>
      {children}
    </svg>
  );
}

/** The visitor's marks on both ways, and each way's mean as an upright stroke. */
export function MarksChart({ toward, away }: { toward: readonly number[]; away: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rows = [
    { key: "toward", marks: toward, y: ROWS.toward, colour: hue(TOWARD_HUE) },
    { key: "away", marks: away, y: ROWS.away, colour: hue(AWAY_HUE) },
  ];
  return (
    <AngleChart label={t("experiments.upsidedownface.view_marks")}>
      {rows.map(({ key, marks, y, colour }) => {
        const mean = marks.reduce((all, mark) => all + mark, 0) / marks.length;
        return (
          <g key={key} stroke={colour} strokeWidth={2}>
            {marks.map((mark, k) => (
              <circle key={k} data-testid={key} cx={xOf(mark)} cy={y} r={4} fill={colour} fillOpacity={0.5} />
            ))}
            {marks.length > 0 && <line x1={xOf(mean)} y1={y - 9} x2={xOf(mean)} y2={y + 9} />}
          </g>
        );
      })}
    </AngleChart>
  );
}

/** Hollow where the expression tips, full where the hand marks it, both ways. */
export function ModelChart({ turning }: { turning: Turning }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const shown = figures(turning);
  const rows = [
    { tips: shown.tips_toward_deg, marked: shown.marked_toward_deg, y: ROWS.toward, colour: hue(TOWARD_HUE) },
    { tips: shown.tips_away_deg, marked: shown.marked_away_deg, y: ROWS.away, colour: hue(AWAY_HUE) },
  ];
  return (
    <AngleChart label={t("experiments.upsidedownface.view_model")}>
      {rows.map(({ tips, marked, y, colour }) => (
        <g key={y} stroke={colour} strokeWidth={2}>
          <line x1={xOf(tips)} y1={y} x2={xOf(marked)} y2={y} strokeWidth={4} />
          <circle cx={xOf(marked)} cy={y} r={5} fill={colour} />
          <circle cx={xOf(tips)} cy={y} r={5} fill="var(--bg-surface-2)" />
        </g>
      ))}
    </AngleChart>
  );
}

const BARS = { width: 400, height: 214, left: 34, right: 390, top: 66, foot: 186, bar: 40 } as const;
const GROUPS = ["face", "eyes", "mouth"] as const;
const barY = (pct: number) => BARS.foot - ((BARS.foot - BARS.top) * pct) / 100;

/** Of a hundred changed pairs of 2014 those told apart, the false alarms taken out: upright beside upside down. */
export function PairsChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.upsidedownface.pairs.${key}`);
  const ways = [
    { key: "upright", colour: hue(TOWARD_HUE) },
    { key: "inverted", colour: hue(AWAY_HUE) },
  ];
  const step = (BARS.right - BARS.left) / GROUPS.length;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.upsidedownface.view_pairs")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} className="fill-current">
        <text x={8} y={17}>
          {c("axis")}
        </text>
        {ways.map(({ key, colour }, k) => (
          <g key={key}>
            <rect x={BARS.left + 170 * k} y={28} width={11} height={11} fill={colour} />
            <text x={BARS.left + 170 * k + 17} y={38}>
              {c(key)}
            </text>
          </g>
        ))}
        {[0, 50, 100].map((pct) => (
          <g key={pct}>
            <line x1={BARS.left} y1={barY(pct)} x2={BARS.right} y2={barY(pct)} stroke="currentColor" opacity={0.3} />
            <text x={BARS.left - 5} y={barY(pct) + 4} textAnchor="end">
              {pct}
            </text>
          </g>
        ))}
        {GROUPS.map((group, g) => {
          const middle = BARS.left + step * (g + 0.5);
          const [changed, same, changedDown, sameDown] = RIGHT_2014_PCT[g];
          const told = [toldApart(changed, same), toldApart(changedDown, sameDown)];
          return (
            <g key={group} textAnchor="middle">
              {told.map((pct, k) => {
                const x = middle + (k ? 3 : -3 - BARS.bar);
                return (
                  <g key={ways[k].key}>
                    <rect x={x} y={barY(pct)} width={BARS.bar} height={BARS.foot - barY(pct)} fill={ways[k].colour} />
                    <rect x={x + 8} y={barY(pct) - 17} width={BARS.bar - 16} height={15} fill="var(--bg-surface-2)" />
                    <text x={x + BARS.bar / 2} y={barY(pct) - 5}>
                      {formatNumber(pct, 0, locale)}
                    </text>
                  </g>
                );
              })}
              <text x={middle} y={BARS.foot + 18}>
                {c(group)}
              </text>
            </g>
          );
        })}
      </g>
    </svg>
  );
}
