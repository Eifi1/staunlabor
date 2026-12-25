/**
 * The drawings of the curls' page: `HairView` (a hair set with water beside a permed one, their bonds magnified above and the
 * opened rings below) and `CurlChart` (what both keep over the time).
 *
 * Apart from `haircurl-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `haircurl-sections.tsx` the text below it. The rings are the port's (`simulate/haircurl.ts`), true to scale; the bonds are a
 * scheme, whose sulphur bridges lean as far as the hair is bent away from the shape they hold.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, PERM_SHARE, RH_PCT, TIME_S, type Curl, type CurlFigures } from "./simulate/haircurl";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's places. */
const HUES = { wave: 0, perm: 2, sulphur: 3, water: 0 } as const;

const MINUTE = 60;
const HOUR = 3600;
const DAY = 86_400;
const YEAR = 365.25 * DAY;

/** A stretch of time in the unit a reader would take, its name in the page's language: 6.9 days, 50 minutes. */
export function timeSpan(
  seconds: number,
  locale: string,
): { value: number; digits: number; unit: string; text: string } {
  const [per, unit] =
    seconds < MINUTE
      ? [1, "second"]
      : seconds < HOUR
        ? [MINUTE, "minute"]
        : seconds < DAY
          ? [HOUR, "hour"]
          : seconds < YEAR
            ? [DAY, "day"]
            : [YEAR, "year"];
  const value = seconds / Number(per);
  const digits = value < 9.95 ? 1 : 0;
  const parts = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: String(unit),
    unitDisplay: "long",
    maximumFractionDigits: digits,
  }).formatToParts(value);
  return {
    value,
    digits,
    unit: parts.find((part) => part.type === "unit")?.value ?? "",
    text: parts.map((part) => part.value).join(""),
  };
}

// ── the two hairs ────────────────────────────────────────────────────────────

const SCENE = { width: 480, height: 306 } as const;
/** The rings: pixels to a millimetre, the rod's radius, the hair's length (one turn), and where the rings lie. */
const RING = { rod: 35, floor: 268 } as const;
const TURN = 2 * Math.PI * RING.rod;
const PANELS = [
  { key: "wave", middle: 120, share: 0 },
  { key: "perm", middle: 360, share: PERM_SHARE },
] as const;
/** The magnifier: its two protein chains, how far they slip at most, the sulphur bridges and the hydrogen bonds on them. */
const BONDS = { top: 34, height: 92, upper: 58, lower: 102, half: 84, slip: 36 } as const;
const BRIDGES = [-54, 0, 54] as const;
const HYDROGEN = [-68, -40, -27, -14, 14, 27, 40, 68] as const;

/** The hair cut from the rod: an arc as long as one turn that keeps `share` of the rod's curvature; straight at naught. */
function arc(middle: number, share: number): string {
  const points = Array.from({ length: 61 }, (_, i) => {
    const along = (i / 60 - 0.5) * TURN;
    const bend = share / RING.rod;
    const turned = along * bend;
    if (Math.abs(bend) < 1e-6) return [middle + along, RING.floor] as const;
    return [middle + Math.sin(turned) / bend, RING.floor - (1 - Math.cos(turned)) / bend] as const;
  });
  return `M${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")}`;
}

/** Two protein chains with what ties them; `lean` is how far the sulphur bridges are pulled aslant, 0 to 1. */
function Bonds({ middle, lean, soaked }: { middle: number; lean: number; soaked: number }) {
  const hue = useChartHue();
  const slip = (BONDS.slip * lean) / 2;
  const { upper, lower, half } = BONDS;
  return (
    <g>
      <rect
        x={middle - 108}
        y={BONDS.top}
        width={216}
        height={BONDS.height}
        rx={8}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      {HYDROGEN.map((x) => (
        <g key={x} stroke={hue(HUES.water)}>
          <line
            x1={middle + x}
            x2={middle + x}
            y1={upper + 6}
            y2={lower - 6}
            strokeWidth={2}
            strokeDasharray="3 4"
            strokeOpacity={1 - soaked}
          />
          {[upper + 11, lower - 11].map((y) => (
            <circle key={y} cx={middle + x} cy={y} r={3.5} fill={hue(HUES.water)} stroke="none" fillOpacity={soaked} />
          ))}
        </g>
      ))}
      {BRIDGES.map((x) => (
        <line
          key={x}
          x1={middle + x - slip}
          x2={middle + x + slip}
          y1={upper}
          y2={lower}
          stroke={hue(HUES.sulphur)}
          strokeWidth={6}
          strokeLinecap="round"
        />
      ))}
      {[
        [upper, -slip],
        [lower, slip],
      ].map(([y, aside]) => (
        <line
          key={y}
          x1={middle - half + aside}
          x2={middle + half + aside}
          y1={y}
          y2={y}
          stroke="currentColor"
          strokeWidth={9}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

/** What the two kinds of bond look like: in one row between the magnifiers and the rings. */
function Key() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <g fontSize={12} className="fill-current">
      <line x1={14} x2={34} y1={144} y2={144} stroke={hue(HUES.sulphur)} strokeWidth={6} strokeLinecap="round" />
      <text x={44} y={148}>
        {t("experiments.haircurl.scene.sulphur")}
      </text>
      <line x1={254} x2={276} y1={144} y2={144} stroke={hue(HUES.water)} strokeWidth={2} strokeDasharray="3 4" />
      <text x={284} y={148}>
        {t("experiments.haircurl.scene.hydrogen")}
      </text>
    </g>
  );
}

/**
 * Both hairs with their bonds. `air` are the figures before the water, `soaked` how far the water has done its work, 0 to 1:
 * how the rings open in it is drawn, not computed.
 */
export function HairView({ air, soaked }: { air: CurlFigures; soaked: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.haircurl.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t(`experiments.haircurl.view_scene.${soaked > 0 ? "wet" : "dry"}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {soaked > 0 && (
        <rect x={6} y={160} width={468} height={120} rx={8} fill={hue(HUES.water)} fillOpacity={0.18 * soaked} />
      )}
      {PANELS.map(({ key, middle, share }) => {
        const kept = air[key] + soaked * (share - air[key]);
        return (
          <g key={key}>
            <text x={middle} y={22} fontSize={13} textAnchor="middle" className="fill-current">
              {w(key)}
            </text>
            <Bonds middle={middle} lean={kept - share} soaked={soaked} />
            <circle
              cx={middle}
              cy={RING.floor - RING.rod}
              r={RING.rod}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.5}
              strokeDasharray="3 4"
            />
            <path
              d={arc(middle, kept)}
              fill="none"
              stroke={hue(HUES[key])}
              strokeWidth={4}
              strokeLinecap="round"
              data-testid={`hair-${key}`}
            />
            <text x={middle} y={298} fontSize={12} textAnchor="middle" className="fill-current">
              {w("keeps", { share: formatNumber(100 * kept, 0, locale) })}
            </text>
          </g>
        );
      })}
      <Key />
    </svg>
  );
}

// ── what is left over the time ───────────────────────────────────────────────

const CHART = { width: 440, height: 290, left: 48, right: 424, top: 26, foot: 226 } as const;
const TICKS_S = [MINUTE, HOUR, DAY, YEAR] as const;
const chartX = (s: number) =>
  CHART.left + (Math.log(s / TIME_S[0]) / Math.log(TIME_S[1] / TIME_S[0])) * (CHART.right - CHART.left);
const chartY = (share: number) => CHART.foot - share * (CHART.foot - CHART.top);
const MOMENTS = Array.from({ length: 71 }, (_, i) => TIME_S[0] * (TIME_S[1] / TIME_S[0]) ** (i / 70));

const line = (curl: Curl, key: "wave" | "perm") =>
  `M${MOMENTS.map((time_s) => `${chartX(time_s).toFixed(1)},${chartY(figures({ ...curl, wet: false, time_s })[key]).toFixed(1)}`).join(" L")}`;

/** What both hairs keep of the rod's curvature over the time, in powers of ten; thin the first hair in the driest and the
 *  dampest air. The dots are now: in water they leave their lines. */
export function CurlChart({ curl, shown }: { curl: Curl; shown: CurlFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.haircurl.chart.${key}`);
  const { left, right, top, foot } = CHART;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.haircurl.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        {[0, 0.5, 1].map((share) => (
          <g key={share}>
            <line
              x1={left}
              x2={right}
              y1={chartY(share)}
              y2={chartY(share)}
              stroke="currentColor"
              strokeOpacity={share === 0.5 ? 0.6 : 0.2}
              strokeDasharray={share === 0.5 ? "6 4" : undefined}
            />
            <text x={left - 6} y={chartY(share) + 4} textAnchor="end">
              {`${formatNumber(100 * share, 0, locale)} %`}
            </text>
          </g>
        ))}
        {TICKS_S.map((seconds) => (
          <g key={seconds}>
            <line x1={chartX(seconds)} x2={chartX(seconds)} y1={foot} y2={foot + 4} stroke="currentColor" />
            <text x={chartX(seconds)} y={foot + 16} textAnchor="middle">
              {timeSpan(seconds, locale).text}
            </text>
          </g>
        ))}
        <text x={4} y={13}>
          {c("up")}
        </text>
        <text x={right} y={foot + 33} textAnchor="end">
          {c("along")}
        </text>
      </g>
      <path d={`M${left},${top} V${foot} H${right}`} fill="none" stroke="currentColor" />
      {RH_PCT.map((rh_pct) => (
        <path
          key={rh_pct}
          d={line({ ...curl, rh_pct }, "wave")}
          fill="none"
          stroke={hue(HUES.wave)}
          strokeWidth={1.2}
          strokeOpacity={0.7}
        />
      ))}
      {PANELS.map(({ key }, i) => (
        <g key={key}>
          <path d={line(curl, key)} fill="none" stroke={hue(HUES[key])} strokeWidth={3.5} />
          <circle
            cx={chartX(curl.time_s)}
            cy={chartY(shown[key])}
            r={5.5}
            className="fill-surface"
            stroke={hue(HUES[key])}
            strokeWidth={2.5}
          />
          <rect x={left + 190 * i} y={foot + 46} width={14} height={4} fill={hue(HUES[key])} />
          <text x={left + 20 + 190 * i} y={foot + 52} fontSize={11} className="fill-current">
            {t(`experiments.haircurl.scene.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
