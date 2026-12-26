/**
 * The drawings of the page of the boat driven by soap: `DishView`, `PullView`, `SpeedChart`.
 *
 * Apart from `soapboat-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `soapboat-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/soapboat.ts`); the ring the boat runs on and its trail are drawn, not reckoned, and the caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { END_S, type Moment, type Setup, type SoapboatFigures, type Track } from "./simulate/soapboat";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const WATER_HUE = 0;
const BOAT_HUE = 1;
const SOAP_HUE = 3;

/** How many digits tell front and stern apart: a weak pull needs one more. */
export const pullDigits = (push_mn: number) => (push_mn < 0.05 ? 3 : 2);

const point = (x: number, y: number) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** The dish from above, always as large on the page; the boat to its scale. */
const DISH = { width: 360, height: 300, x: 180, y: 154, r: 136 } as const;
/** Where on its ring the boat starts, how far its trail is drawn behind it, in radians, and in how many pieces. */
const RING = { start: 2.6, trail: 1.5, pieces: 12 } as const;

/** The boat seen from above, its middle at the origin and its bow to the right, the fuel at its stern. */
function Hull({ long, wide }: { long: number; wide: number }) {
  const hue = useChartHue();
  const nose = long / 2 - Math.min(0.6 * wide, 0.35 * long);
  const outline = [
    point(-long / 2, -wide / 2),
    point(nose, -wide / 2),
    point(long / 2, 0),
    point(nose, wide / 2),
    point(-long / 2, wide / 2),
  ];
  return (
    <>
      <polygon
        points={outline.join(" ")}
        fill="var(--bg-surface-2)"
        stroke={hue(BOAT_HUE)}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <polygon points={outline.join(" ")} fill={hue(BOAT_HUE)} fillOpacity={0.45} />
      <line
        x1={-long / 2}
        y1={-wide / 2}
        x2={-long / 2}
        y2={wide / 2}
        stroke={hue(SOAP_HUE)}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </>
  );
}

/**
 * The dish from above: the boat on its ring, behind it a trail of what it gives off, the whole surface the more tinted the more of
 * it is covered; in the corners the time and the speed.
 */
export function DishView({ setup, now, at }: { setup: Setup; now: Moment; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const scale = (2 * DISH.r) / setup.dish_cm;
  const ring = Math.sqrt((0.475 * setup.dish_cm) ** 2 - (setup.length_cm / 2) ** 2) - setup.width_cm / 2;
  const turned = (100 * now.way_m) / ring;
  const angle = RING.start + turned;
  const spot = (a: number) => [DISH.x + ring * scale * Math.cos(a), DISH.y + ring * scale * Math.sin(a)] as const;
  const [x, y] = spot(angle);
  const piece = Math.min(turned, RING.trail) / RING.pieces;
  const trail = Array.from({ length: RING.pieces }, (_, k) => ({
    from: spot(angle - (k + 1) * piece),
    to: spot(angle - k * piece),
    fresh: 1 - k / RING.pieces,
  }));
  return (
    <svg
      viewBox={`0 0 ${DISH.width} ${DISH.height}`}
      role="img"
      aria-label={t("experiments.soapboat.view_dish")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle cx={DISH.x} cy={DISH.y} r={DISH.r} fill={hue(WATER_HUE)} fillOpacity={0.18} />
      <circle
        cx={DISH.x}
        cy={DISH.y}
        r={DISH.r}
        fill={hue(SOAP_HUE)}
        fillOpacity={0.45 * now.covered}
        stroke="currentColor"
        strokeWidth={2.5}
        data-testid="film"
      />
      {setup.drop_mn_m > 0 &&
        turned > 0 &&
        trail.map(({ from, to, fresh }) => (
          <line
            key={fresh}
            x1={from[0]}
            y1={from[1]}
            x2={to[0]}
            y2={to[1]}
            stroke={hue(SOAP_HUE)}
            strokeOpacity={0.55 * fresh * (1 - now.covered)}
            strokeWidth={setup.width_cm * scale}
          />
        ))}
      <g
        transform={`translate(${point(x, y)}) rotate(${((angle * 180) / Math.PI + 90).toFixed(1)})`}
        data-testid="boat"
      >
        <Hull long={setup.length_cm * scale} wide={setup.width_cm * scale} />
      </g>
      <g fontSize={13} className="fill-current">
        <text x={8} y={18}>{`${formatNumber(at, 1, locale)}${NBSP}s`}</text>
        <text x={DISH.width - 8} y={18} textAnchor="end">
          {`${formatNumber(now.speed_cm_s, 1, locale)}${NBSP}cm/s`}
        </text>
      </g>
    </svg>
  );
}

/** The boat large, from above; an arrow for clean water's pull is `full` long. */
const PULL = { width: 360, height: 150, x: 180, y: 78, long: 90, wide: 40, full: 112, side: 26 } as const;

/** An arrow from the origin to the right, `long` with its head. */
function Arrow({ long, x, y, turn }: { long: number; x: number; y: number; turn: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`} stroke="currentColor" fill="currentColor">
      <line x1={0} y1={0} x2={long - 7} y2={0} strokeWidth={3} />
      <path d={`M${(long - 9).toFixed(1)},-5 v10 l9,-5 z`} stroke="none" />
    </g>
  );
}

/** How hard the water pulls at the boat in front and behind, as arrows to one scale, and at the sides, where it cancels. */
export function PullView({ now, width_cm, push_mn }: { now: Moment; width_cm: number; push_mn: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const digits = pullDigits(push_mn);
  const label = (key: string, mn: number) =>
    t(`experiments.soapboat.pull.${key}`, { force: formatNumber(mn, digits, locale) });
  // Clean water's 72.8 mN/m on this width fills the arrow's length.
  const long = (mn: number) => (mn / (0.728 * width_cm)) * PULL.full;
  const bow = PULL.x + PULL.long / 2;
  const stern = PULL.x - PULL.long / 2;
  return (
    <svg
      viewBox={`0 0 ${PULL.width} ${PULL.height}`}
      role="img"
      aria-label={t("experiments.soapboat.view_pull")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={PULL.width} height={PULL.height} rx={8} fill={hue(WATER_HUE)} fillOpacity={0.18} />
      <rect
        width={PULL.width}
        height={PULL.height}
        rx={8}
        fill={hue(SOAP_HUE)}
        fillOpacity={0.3 * now.covered}
        stroke="none"
      />
      {push_mn > 0 && (
        <rect
          x={0}
          y={PULL.y - PULL.wide / 2}
          width={stern}
          height={PULL.wide}
          fill={hue(SOAP_HUE)}
          fillOpacity={0.3 * (1 - now.covered)}
        />
      )}
      <g transform={`translate(${PULL.x} ${PULL.y})`}>
        <Hull long={PULL.long} wide={PULL.wide} />
      </g>
      <Arrow long={long(now.front_mn)} x={bow} y={PULL.y} turn={0} />
      <Arrow long={long(now.back_mn)} x={stern - 3} y={PULL.y} turn={180} />
      <Arrow long={PULL.side} x={PULL.x - 8} y={PULL.y - PULL.wide / 2 - 2} turn={-90} />
      <Arrow long={PULL.side} x={PULL.x - 8} y={PULL.y + PULL.wide / 2 + 2} turn={90} />
      <g fontSize={13} className="fill-current">
        <text x={10} y={24}>
          {label("back", now.back_mn)}
        </text>
        <text x={PULL.width - 10} y={24} textAnchor="end">
          {label("front", now.front_mn)}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 360, height: 206, left: 46, right: 344, top: 30, base: 164 } as const;

/** The speed over the 40 s: dashed across, where pull and drag would be even in clean water; dashed upright, the dish full. */
export function SpeedChart({
  run,
  shown,
  at,
  speed,
}: {
  run: Track;
  shown: SoapboatFigures;
  at: number;
  speed: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.soapboat.speed.${key}`);
  const most = 1.12 * Math.max(shown.steady_cm_s, shown.top_cm_s) || 1;
  const x = (s: number) => CHART.left + (s / END_S) * (CHART.right - CHART.left);
  const y = (cm_s: number) => CHART.base - (cm_s / most) * (CHART.base - CHART.top);
  const last = run.speeds_cm_s.length - 1;
  const curve = run.speeds_cm_s.map((v, k) => point(x((k / last) * END_S), y(v)));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.soapboat.view_speed")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M${CHART.left},${CHART.top - 6} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <g stroke="currentColor" strokeWidth={1.2} strokeDasharray="4 4" strokeOpacity={0.8}>
        {shown.steady_cm_s > 0 && (
          <line x1={CHART.left} y1={y(shown.steady_cm_s)} x2={CHART.right} y2={y(shown.steady_cm_s)} />
        )}
        {shown.full_s !== null && (
          <line x1={x(shown.full_s)} y1={CHART.top + 24} x2={x(shown.full_s)} y2={CHART.base} data-testid="full" />
        )}
      </g>
      <polyline points={curve.join(" ")} fill="none" stroke={hue(BOAT_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      <circle cx={x(at)} cy={y(speed)} r={5} fill={hue(BOAT_HUE)} stroke="currentColor" strokeWidth={1} />
      <g fontSize={12} className="fill-current">
        <text x={10} y={16}>
          {c("speed")}
        </text>
        {shown.steady_cm_s > 0 && (
          <text x={CHART.left - 6} y={y(shown.steady_cm_s) + 4} textAnchor="end">
            {formatNumber(shown.steady_cm_s, 1, locale)}
          </text>
        )}
        {shown.full_s !== null && (
          <text x={x(shown.full_s) + 6} y={CHART.top + 34}>
            {c("full")}
          </text>
        )}
        {[0, 20, END_S].map((s) => (
          <text key={s} x={x(s)} y={CHART.base + 17} textAnchor="middle">
            {s}
          </text>
        ))}
        <text x={CHART.right} y={CHART.height - 8} textAnchor="end">
          {c("time")}
        </text>
      </g>
    </svg>
  );
}
