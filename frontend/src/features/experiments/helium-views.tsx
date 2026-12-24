/**
 * The drawings of the creeping helium's page: `CupView`, `LevelChart`, `ShareChart`.
 *
 * Apart from `helium-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `helium-sections.tsx` the text below it, and this file the drawings.
 * Every level, share and speed is the port's (`simulate/helium.ts`).
 */

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FULL_UNDER_MM,
  HOUR_S,
  LAMBDA_K,
  SHARES,
  TEMPS_K,
  levelAfter,
  type Cup,
  type HeliumFigures,
} from "./simulate/helium";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the helium, the way it flows, a film with friction. */
const HELIUM_HUE = 2;
const FLOW_HUE = 4;
const STICKY_HUE = 1;

/** Shares and hours in the digits they need: 84 and 5.0 %; 5.3 and 627 h. */
export const shareDigits = (share: number) => (share > 0 && share < 0.1 ? 1 : 0);
export const hourDigits = (hours: number) => (hours < 100 ? 1 : 0);

/** The scene: the cup's middle, its rim, units a millimetre of depth, the wall, the bath's face and foot. */
const SCENE = { width: 570, height: 300, cx: 132, rim: 48, perMm: 1.6, wall: 6, bath: 262, foot: 292 } as const;
/** The rim under the glass: its middle, its radius, half the wall's width and the film's. */
const LENS = { x: 412, y: 112, r: 72, half: 22, film: 11, top: 84 } as const;
/** Drops a drawn hour: only a sign that helium comes down, not a count. */
const DROPS_PER_HOUR = 2.4;

/** How wide the cup is drawn: every width on the slider to be seen, so not to the depth's scale. */
const drawnWidth = (insideMm: number) => 20 + 2.4 * insideMm;

/** The film round one wall, from the level up the inside, over the rim and down to the cup's lowest point. */
function filmPath(side: 1 | -1, half: number, level: number, bottom: number): string {
  const { cx, rim, wall } = SCENE;
  const inner = cx + side * (half - 1.5);
  const outer = cx + side * (half + wall + 1.5);
  return `M${inner},${level} L${inner},${rim - 2} L${outer},${rim - 2} L${outer},${bottom + 1.5} L${cx},${bottom + 1.5}`;
}

/** The rim magnified: the wall's top, the film round it and, where it flows, an arrow over the rim. */
function RimLens({ flows }: { flows: boolean }) {
  const hue = useChartHue();
  const id = useId();
  const { x, y, r, half, film, top } = LENS;
  const foot = y + r;
  const round = (reach: number) =>
    `M${x - half - reach},${foot} L${x - half - reach},${top + half} A${half + reach},${half + reach} 0 0 1 ${x + half + reach},${top + half} L${x + half + reach},${foot}`;
  return (
    <g>
      <defs>
        <clipPath id={`${id}-lens`}>
          <circle cx={x} cy={y} r={r} />
        </clipPath>
        <marker id={`${id}-head`} viewBox="0 0 8 8" refX={6} refY={4} markerWidth={4} markerHeight={4} orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill={hue(FLOW_HUE)} />
        </marker>
      </defs>
      <g clipPath={`url(#${id}-lens)`}>
        <path d={`${round(film)} Z`} fill={hue(HELIUM_HUE)} fillOpacity={flows ? 0.55 : 0.3} />
        <path d={`${round(0)} Z`} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={1.5} />
      </g>
      {flows && (
        <path
          d={`M${x - half - film / 2},${foot - 24} L${x - half - film / 2},${top + half} A${half + film / 2},${half + film / 2} 0 0 1 ${x + half + film / 2},${top + half} L${x + half + film / 2},${foot - 26}`}
          fill="none"
          stroke={hue(FLOW_HUE)}
          strokeWidth={3}
          markerEnd={`url(#${id}-head)`}
        />
      )}
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeWidth={1.5} />
    </g>
  );
}

/** The cup in section on its two threads, the helium in it, the film round its walls and a drop on its way. */
function HangingCup({ cup, flows, hours }: { cup: Cup; flows: boolean; hours: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { cx, rim, perMm, wall, bath } = SCENE;
  const half = drawnWidth(cup.inside_mm) / 2;
  const floor = rim + cup.depth_mm * perMm;
  const bottom = floor + wall;
  const level = floor - cup.level_mm * perMm;
  const out = half + wall;
  const fallen = (hours * DROPS_PER_HOUR) % 1;
  return (
    <g>
      <g stroke="currentColor" strokeOpacity={0.5}>
        <line x1={cx} y1={4} x2={cx - half - wall / 2} y2={rim} />
        <line x1={cx} y1={4} x2={cx + half + wall / 2} y2={rim} />
      </g>
      <rect x={cx - half} y={level} width={2 * half} height={floor - level} fill={hue(HELIUM_HUE)} fillOpacity={0.45} />
      <path
        d={`M${cx - out},${rim} L${cx - out},${bottom} L${cx + out},${bottom} L${cx + out},${rim} L${cx + half},${rim} L${cx + half},${floor} L${cx - half},${floor} L${cx - half},${rim} Z`}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
      />
      {([1, -1] as const).map((side) => (
        <path
          key={side}
          d={filmPath(side, half, level, bottom)}
          fill="none"
          stroke={hue(HELIUM_HUE)}
          strokeWidth={flows ? 3 : 1.5}
          strokeOpacity={flows ? 1 : 0.5}
        />
      ))}
      {flows && <circle cx={cx} cy={bottom + 5 + fallen * (bath - bottom - 7)} r={4} fill={hue(HELIUM_HUE)} />}
      <text x={cx - out - 8} y={level + 4} fontSize={13} textAnchor="end" className="fill-current">
        {t("experiments.helium.scene.level", { mm: formatNumber(cup.level_mm, 0, locale) })}
      </text>
    </g>
  );
}

/**
 * A cup of liquid helium hanging over a helium bath, cut through, and its rim magnified: below the
 * lambda point the film round the wall flows over the rim and drips off below; above it the film
 * all but stands still. The depth is to its own scale, the width and the film are not.
 */
export function CupView({ cup, shown, hours }: { cup: Cup; shown: HeliumFigures; hours: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const w = (key: string, o?: Record<string, string>) => t(`experiments.helium.scene.${key}`, o);
  const flows = shown.share > 0 && cup.level_mm > 0;
  const speed = cup.level_mm <= 0 ? w("empty") : flows ? w("speed", { v: n(shown.speed_cm_s, 0) }) : w("still");
  const edge = SCENE.cx + drawnWidth(cup.inside_mm) / 2 + SCENE.wall;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.helium.view_cup")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={16}
        y={SCENE.bath}
        width={232}
        height={SCENE.foot - SCENE.bath}
        fill={hue(HELIUM_HUE)}
        fillOpacity={0.45}
      />
      <path d={`M16,${SCENE.bath - 14} V${SCENE.foot} H248 V${SCENE.bath - 14}`} fill="none" stroke="currentColor" />
      <HangingCup cup={cup} flows={flows} hours={hours} />
      <g stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 3">
        <circle cx={edge - SCENE.wall / 2} cy={SCENE.rim} r={9} fill="none" />
        <line x1={edge + 6} y1={SCENE.rim} x2={LENS.x - LENS.r + 9} y2={SCENE.rim + 30} />
      </g>
      <RimLens flows={flows} />
      <g fontSize={13} textAnchor="middle" className="fill-current">
        <text x={LENS.x} y={22} fontWeight={600}>
          {w("rim")}
        </text>
        <text x={LENS.x} y={209}>
          {w("film", { nm: n(shown.film_nm, 0) })}
        </text>
        <text x={LENS.x} y={229} fontWeight={600}>
          {speed}
        </text>
        <text x={LENS.x} y={256}>
          {w("state", { k: n(cup.temp_k, 2), p: n(100 * shown.share, shareDigits(shown.share)) })}
        </text>
      </g>
      <text x={256} y={SCENE.foot - 4} fontSize={12} className="fill-current">
        {w("bath")}
      </text>
    </svg>
  );
}

/** Both charts' frame, in their own units. */
const CHART = { width: 320, height: 184, left: 34, right: 308, top: 24, base: 142 } as const;
const STEPS = 80;
/** How long the chart looks ahead where nothing flows without friction, hours. */
const DAY_H = 24;

/** The two axes and the words at the vertical one's head. */
function Axes({ head }: { head: string }) {
  const { left, right, top, base } = CHART;
  return (
    <>
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <text x={4} y={12} fontSize={10} className="fill-current">
        {head}
      </text>
    </>
  );
}

/** The level from full to empty over the hours; dashed the same film with friction, which stays at the top. */
export function LevelChart({ cup, shown, hours }: { cup: Cup; shown: HeliumFigures; hours: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const full = cup.depth_mm - FULL_UNDER_MM;
  const span = shown.whole_h ?? DAY_H;
  const x = (h: number) => left + (Math.min(h, span) / span) * (right - left);
  const y = (mm: number) => base - (mm / full) * (base - top);
  const start = { ...cup, level_mm: full };
  const curve = Array.from({ length: STEPS + 1 }, (_, i) => (i / STEPS) * span)
    .map((h) => `${x(h).toFixed(1)},${y(levelAfter(start, h * HOUR_S)).toFixed(1)}`)
    .join(" ");
  const flows = shown.whole_h !== null;
  // Along the curve the dot stands where the level is, however the helium came down to it.
  const now = shown.left_h === null ? hours : span - shown.left_h;
  const lines = [
    { key: "free", hue: hue(HELIUM_HUE), dash: undefined, at: 34 },
    { key: "sticky", hue: hue(STICKY_HUE), dash: "5 3", at: 172 },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.helium.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes head={t("experiments.helium.chart.axis_level")} />
      <line
        x1={left}
        y1={y(full)}
        x2={right}
        y2={y(full)}
        stroke={lines[1].hue}
        strokeWidth={2}
        strokeDasharray="5 3"
      />
      {flows && <polyline points={curve} fill="none" stroke={lines[0].hue} strokeWidth={2} />}
      <circle cx={x(now)} cy={y(cup.level_mm)} r={4} fill={flows ? lines[0].hue : lines[1].hue} />
      {lines.map((line) => (
        <g key={line.key}>
          <line
            x1={line.at}
            y1={173}
            x2={line.at + 18}
            y2={173}
            stroke={line.hue}
            strokeWidth={2}
            strokeDasharray={line.dash}
          />
          <text x={line.at + 23} y={176} fontSize={10} className="fill-current">
            {t(`experiments.helium.chart.${line.key}`)}
          </text>
        </g>
      ))}
      {[0, full].map((mm) => (
        <text key={mm} x={left - 5} y={y(mm) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      <text x={right} y={base + 14} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.helium.chart.axis_hours", { h: formatNumber(span, hourDigits(span), locale) })}
      </text>
    </svg>
  );
}

/** How much of the helium flows without friction, from 1 to 2.5 K: Donnelly and Barenghi's table. */
export function ShareChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const [cold, warm] = TEMPS_K;
  const x = (k: number) => left + ((k - cold) / (warm - cold)) * (right - left);
  const y = (share: number) => base - share * (base - top);
  const points = [...SHARES, [warm, 0] as const].map(([k, s]) => `${x(k).toFixed(1)},${y(s).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.helium.view_share")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes head={t("experiments.helium.share.axis_share")} />
      <line
        x1={x(LAMBDA_K)}
        y1={top}
        x2={x(LAMBDA_K)}
        y2={base}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      <polyline points={points} fill="none" stroke={hue(HELIUM_HUE)} strokeWidth={2} />
      {[0, 0.5, 1].map((share) => (
        <text key={share} x={left - 5} y={y(share) + 3} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(100 * share, 0, locale)}
        </text>
      ))}
      {[1, 1.5, 2].map((k) => (
        <text key={k} x={x(k)} y={base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(k, 1, locale)}
        </text>
      ))}
      <text x={x(LAMBDA_K) + 5} y={top + 12} fontSize={10} className="fill-current">
        {`${formatNumber(LAMBDA_K, 2, locale)} K`}
      </text>
      <text x={right} y={base + 30} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.helium.share.axis_temp")}
      </text>
    </svg>
  );
}
