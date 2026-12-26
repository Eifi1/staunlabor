/**
 * The drawings of the page of Mercury's turning orbit: `OrbitView`, `BalanceChart`, `PullChart`.
 *
 * Apart from `perihelion-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `perihelion-sections.tsx` the text below it. Every number drawn is the port's (`simulate/perihelion.ts`); the orbit is
 * drawn to scale, only its turning is enlarged, by the factor the reader chooses.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { extraPulls, MEASURED, place, type PerihelionFigures } from "./simulate/perihelion";
import { STAGE, VIEW_FRAME } from "./stage";

/** The causes in the bar's order, each with its colour's place in the palette. */
const CAUSES = ["venus", "jupiter", "earth", "others", "vulcan", "einstein"] as const;
const ORBIT_HUE = 0;

/** The orbit: the frame, the sun's place, half a long axis, the line to the nearest point and the wedge between two of them. */
const SCENE = { width: 460, height: 360, x: 230, y: 180, half: 134, line: 164, wedge: 46 };
/** How many laps stay drawn behind Mercury, and through how many points each. */
const TRAIL_LAPS = 12;
const LAP_POINTS = 96;

const at = (x: number, y: number) =>
  `${(SCENE.x + SCENE.half * x).toFixed(1)},${(SCENE.y - SCENE.half * y).toFixed(1)}`;

/** From the sun `reach` out in the direction `deg`, counted against the clock from the right. */
function ray(deg: number, reach: number): readonly [number, number] {
  const angle = (deg * Math.PI) / 180;
  return [SCENE.x + reach * Math.cos(angle), SCENE.y - reach * Math.sin(angle)];
}

/** The wedge from the first nearest point to the present one, less its whole rounds. */
function wedgePath(turn: number): string {
  const part = turn % 360;
  const [x, y] = ray(part, SCENE.wedge);
  const from = `M${SCENE.x},${SCENE.y} L${SCENE.x + SCENE.wedge},${SCENE.y}`;
  return `${from} A${SCENE.wedge},${SCENE.wedge} 0 ${part > 180 ? 1 : 0} 0 ${x.toFixed(2)},${y.toFixed(2)} Z`;
}

/** The sun, Mercury and its last twelve laps, the nearest point at the start and now; in the corners the laps, the years, and
 *  how far the ellipse has turned in truth and in the drawing. */
export function OrbitView({ lapArcsec, zoom, laps }: { lapArcsec: number; zoom: number; laps: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lapDeg = (lapArcsec / 3600) * zoom;
  const now = place(lapDeg, laps);
  const first = Math.max(0, laps - TRAIL_LAPS);
  const count = Math.ceil((laps - first) * LAP_POINTS);
  const trail = Array.from({ length: count + 1 }, (_, i) => {
    const p = place(lapDeg, laps - i / LAP_POINTS > first ? laps - i / LAP_POINTS : first);
    return at(p.x, p.y);
  });
  const [px, py] = ray(now.turn_deg, SCENE.line);
  const word = (key: string, value: number, digits: number) =>
    t(`experiments.perihelion.scene.${key}`, { value: formatNumber(value, digits, locale) });
  const corners = [
    { key: "lap", x: 10, y: 24, anchor: "start", text: word("lap", Math.floor(laps + 1e-9), 0) },
    { key: "years", x: 450, y: 24, anchor: "end", text: word("years", now.years, 1) },
    { key: "real", x: 10, y: 348, anchor: "start", text: word("real", lapArcsec * laps, 0) },
    { key: "drawn", x: 450, y: 348, anchor: "end", text: word("drawn", now.turn_deg, 0) },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.perihelion.view_orbit")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polyline
        points={trail.join(" ")}
        fill="none"
        stroke={hue(ORBIT_HUE)}
        strokeOpacity={0.6}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <path d={wedgePath(now.turn_deg)} className="fill-current" fillOpacity={0.18} />
      <line
        x1={SCENE.x}
        y1={SCENE.y}
        x2={SCENE.x + SCENE.line}
        y2={SCENE.y}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeDasharray="6 5"
      />
      <line x1={SCENE.x} y1={SCENE.y} x2={px} y2={py} stroke="currentColor" strokeWidth={2.5} />
      <circle cx={SCENE.x} cy={SCENE.y} r={11} fill="#f5b301" stroke="currentColor" />
      <circle
        cx={SCENE.x + SCENE.half * now.x}
        cy={SCENE.y - SCENE.half * now.y}
        r={7}
        fill={hue(ORBIT_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {corners.map(({ key, x, y, anchor, text }) => (
        <text key={key} x={x} y={y} fontSize={15} textAnchor={anchor} className="fill-current">
          {text}
        </text>
      ))}
    </svg>
  );
}

/** The bar: the frame, its left end, its length for the greatest sum, its height; the legend's rows below it. */
const BAR = { width: 360, height: 154, left: 10, long: 340, most: 660, top: 34, thick: 34, legend: 98, row: 20 };

/** What each cause turns the ellipse by in a century, end to end, against the line of what was measured. */
export function BalanceChart({ shown }: { shown: PerihelionFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (arcsec: number) => BAR.left + (arcsec / BAR.most) * BAR.long;
  const line = x(MEASURED);
  const ends = CAUSES.map((_, i) => CAUSES.slice(0, i).reduce((sum, cause) => sum + shown[cause], 0));
  const amount = (value: number) => `${formatNumber(value, 1, locale)}\u00a0″`;
  return (
    <svg
      viewBox={`0 0 ${BAR.width} ${BAR.height}`}
      role="img"
      aria-label={t("experiments.perihelion.view_balance")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={BAR.width - 10} y={18} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.perihelion.balance.measured", { value: formatNumber(MEASURED, 1, locale) })}
      </text>
      {shown.left > 0 && (
        <rect
          x={x(shown.total)}
          y={BAR.top}
          width={line - x(shown.total)}
          height={BAR.thick}
          fill="none"
          stroke="currentColor"
          strokeDasharray="3 3"
        />
      )}
      {CAUSES.map((cause, i) => (
        <rect
          key={cause}
          x={x(ends[i])}
          y={BAR.top}
          width={(shown[cause] / BAR.most) * BAR.long}
          height={BAR.thick}
          fill={hue(i)}
        />
      ))}
      <line
        x1={line}
        y1={BAR.top - 10}
        x2={line}
        y2={BAR.top + BAR.thick + 8}
        stroke="currentColor"
        strokeWidth={2.5}
      />
      {CAUSES.map((cause, i) => {
        const left = i < 3 ? 10 : 184;
        const y = BAR.legend + BAR.row * (i % 3);
        return (
          <g key={cause} opacity={shown[cause] === 0 ? 0.55 : 1}>
            <rect x={left} y={y - 10} width={11} height={11} fill={hue(i)} />
            <text x={left + 16} y={y} fontSize={11.5} className="fill-current">
              {`${t(`experiments.perihelion.causes.${cause}`)} ${amount(shown[cause])}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** The two panels of the extra pull: the frame, a panel's height, and the curve's own box inside it. */
const PULL = { width: 360, height: 268, panel: 120, left: 46, right: 300, top: 36, low: 100, points: 25 };

/** The extra pull towards the sun along the orbit, the planets' and Einstein's, each on a scale of its own. */
export function PullChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => extraPulls(PULL.points), []);
  const [near, far] = [rows[0], rows[rows.length - 1]];
  const x = (r: number) => PULL.left + ((r - near[0]) / (far[0] - near[0])) * (PULL.right - PULL.left);
  const say = (value: number) => formatNumber(value, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${PULL.width} ${PULL.height}`}
      role="img"
      aria-label={t("experiments.perihelion.view_pull")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["planets", "einstein"] as const).map((key, i) => {
        const col = i + 1;
        const y = (value: number) => PULL.top + ((near[col] - value) / (near[col] - far[col])) * (PULL.low - PULL.top);
        const colour = hue(i === 0 ? 1 : 5);
        return (
          <g key={key} transform={`translate(0,${i * PULL.panel})`}>
            <text x={PULL.width / 2} y={18} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
              {t(`experiments.perihelion.pull.${key}`)}
            </text>
            <polyline
              points={rows.map((row) => `${x(row[0]).toFixed(1)},${y(row[col]).toFixed(1)}`).join(" ")}
              fill="none"
              stroke={colour}
              strokeWidth={3}
            />
            {[near, far].map((row, k) => (
              <g key={k}>
                <circle cx={x(row[0])} cy={y(row[col])} r={4.5} fill={colour} stroke="currentColor" />
                <text
                  x={x(row[0]) + (k === 0 ? -8 : 8)}
                  y={y(row[col]) + 4}
                  fontSize={11.5}
                  textAnchor={k === 0 ? "end" : "start"}
                  className="fill-current"
                >
                  {say(row[col])}
                </text>
              </g>
            ))}
          </g>
        );
      })}
      <line x1={PULL.left} y1={232} x2={PULL.right} y2={232} stroke="currentColor" />
      {[near, far].map((row, k) => (
        <text key={k} x={x(row[0])} y={248} fontSize={11.5} textAnchor="middle" className="fill-current">
          {say(row[0])}
        </text>
      ))}
      <text x={PULL.width / 2} y={262} fontSize={11.5} textAnchor="middle" className="fill-current">
        {t("experiments.perihelion.pull.axis")}
      </text>
    </svg>
  );
}
