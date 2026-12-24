/**
 * The drawings of the page of the light that pushes: `SailView`, `DistanceChart`, `PartsChart`.
 *
 * Apart from `lightsail-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `lightsail-sections.tsx` the text below it, and this file the
 * drawings. Every place and share is the port's (`simulate/lightsail.ts`). The ways round the Sun
 * are to scale; the Sun and the sail are drawn far too large, and the caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  alongShare,
  BEST_TILT_DEG,
  MARS_AU,
  outShare,
  SHOWN_Y,
  VENUS_AU,
  type Flight,
  type Place,
  type SailFigures,
} from "./simulate/lightsail";
import { STAGE, VIEW_FRAME } from "./stage";

const LIGHT_HUE = 0;
const WAY_HUE = 2;
const PUSH_HUE = 4;

/** Both halves in units: the way from above on the left, the sail close up on the right. */
const SCENE = { width: 560, height: 326, top: 32, bottom: 296, title: 21, foot: 317 };
const MAP = { x: 8, width: 278, cx: 147, cy: 164, reach: 122 };
const CLOSE = { x: 298, width: 254, cx: 425, cy: 172, half: 58 };
/** The least the map shows, in the Earth's distances: Mars's way and a little more. */
const LEAST_AU = 1.7;
/** Under so many units an astronomical unit, Venus's name would lie on the Sun. */
const VENUS_NAMED = 45;

const LABEL = { stroke: "var(--bg-surface)", strokeWidth: 4, paintOrder: "stroke" } as const;

const round = (v: number) => v.toFixed(1);

/** The flight at `t` years: between the two places kept on either side of it. */
function placeAt(places: readonly Place[], t: number): { place: Place; index: number } {
  const last = places.length - 1;
  if (t >= places[last].t_y) return { place: places[last], index: last };
  const next = Math.max(
    1,
    places.findIndex((p) => p.t_y > t),
  );
  const [a, b] = [places[next - 1], places[next]];
  const share = (t - a.t_y) / (b.t_y - a.t_y);
  const between = (p: number, q: number) => p + share * (q - p);
  return { place: { t_y: t, x_au: between(a.x_au, b.x_au), y_au: between(a.y_au, b.y_au) }, index: next - 1 };
}

/** An arrow from a place by a vector, its head no longer than itself. */
function Arrow({
  from,
  by,
  hue,
  width = 2.5,
}: {
  from: [number, number];
  by: [number, number];
  hue: string;
  width?: number;
}) {
  const long = Math.hypot(by[0], by[1]);
  if (long < 1.5) return null;
  const head = Math.min(9, long * 0.6);
  const [ux, uy] = [by[0] / long, by[1] / long];
  const [tx, ty] = [from[0] + by[0], from[1] + by[1]];
  const [bx, by2] = [tx - head * ux, ty - head * uy];
  const w = head * 0.45;
  return (
    <g stroke={hue} fill={hue}>
      <line x1={from[0]} y1={from[1]} x2={bx} y2={by2} strokeWidth={width} />
      <polygon
        points={`${round(tx)},${round(ty)} ${round(bx + w * uy)},${round(by2 - w * ux)} ${round(bx - w * uy)},${round(by2 + w * ux)}`}
        stroke="none"
      />
    </g>
  );
}

/** The ways of the Earth, Mars and Venus round the Sun, as circles with their names, `k` units an astronomical unit. */
function Ways({ k }: { k: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const rings = [
    { key: "mars", au: MARS_AU, y: MAP.cy - k * MARS_AU + 4, named: true },
    { key: "earth", au: 1, y: MAP.cy + k + 4, named: true },
    { key: "venus", au: VENUS_AU, y: MAP.cy - k * VENUS_AU + 4, named: k >= VENUS_NAMED },
  ];
  return (
    <>
      {rings.map((ring) => (
        <circle
          key={ring.key}
          cx={MAP.cx}
          cy={MAP.cy}
          r={k * ring.au}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.6}
          strokeDasharray={ring.key === "earth" ? undefined : "4 4"}
        />
      ))}
      <circle cx={MAP.cx} cy={MAP.cy} r={6} fill={hue(LIGHT_HUE)} />
      {rings
        .filter((ring) => ring.named)
        .map((ring) => (
          <text
            key={ring.key}
            x={MAP.cx}
            y={ring.y}
            fontSize={12}
            textAnchor="middle"
            className="fill-current"
            {...LABEL}
          >
            {t(`experiments.lightsail.scene.${ring.key}`)}
          </text>
        ))}
    </>
  );
}

/** The sail close up: the light from the left, what the mirror throws back, the push and its two parts. */
function CloseUp({ tilt }: { tilt: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.lightsail.scene.${key}`);
  const a = (tilt * Math.PI) / 180;
  const [nx, ny] = [Math.cos(a), -Math.sin(a)];
  const { cx, cy, half } = CLOSE;
  // Along the sail, and the way thrown back: the light's own, less twice its part across the sail.
  const [ax, ay] = [-ny, nx];
  const back = [1 - 2 * nx * nx, -2 * nx * ny];
  const push = 84 * nx * nx;
  const meets = nx > 0.05;
  return (
    <>
      {[-0.7, 0, 0.7].map((at) => {
        const [x, y] = [cx + at * half * ax, cy + at * half * (meets ? ay : 0.8)];
        return (
          <g key={at} stroke={hue(LIGHT_HUE)} strokeWidth={2} fill="none">
            <line x1={CLOSE.x + 6} y1={y} x2={meets ? x : CLOSE.x + CLOSE.width - 6} y2={y} />
            {meets && (
              <line
                x1={x}
                y1={y}
                x2={x + 52 * back[0]}
                y2={y + 52 * back[1]}
                strokeDasharray="4 4"
                strokeOpacity={0.8}
              />
            )}
          </g>
        );
      })}
      <line
        x1={cx - half * ax}
        y1={cy - half * ay}
        x2={cx + half * ax}
        y2={cy + half * ay}
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Arrow from={[cx, cy]} by={[push * nx, 0]} hue="currentColor" width={1.5} />
      <Arrow from={[cx, cy]} by={[0, push * ny]} hue="currentColor" width={1.5} />
      <Arrow from={[cx, cy]} by={[push * nx, push * ny]} hue={hue(PUSH_HUE)} width={4} />
      <Arrow from={[CLOSE.x + CLOSE.width - 16, 104]} by={[0, -48]} hue={hue(WAY_HUE)} />
      <text x={CLOSE.x + CLOSE.width - 28} y={60} fontSize={13} textAnchor="end" className="fill-current" {...LABEL}>
        {s("ahead")}
      </text>
      <text x={CLOSE.x + 8} y={SCENE.bottom - 10} fontSize={13} className="fill-current" {...LABEL}>
        {s("light")}
      </text>
    </>
  );
}

function Half({
  half,
  title,
  foot,
  hue,
}: {
  half: { x: number; width: number };
  title: string;
  foot: string;
  hue: string;
}) {
  const middle = half.x + half.width / 2;
  return (
    <>
      <rect
        x={half.x}
        y={SCENE.top}
        width={half.width}
        height={SCENE.bottom - SCENE.top}
        fill="var(--bg-surface)"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <text x={middle} y={SCENE.title} fontSize={15} textAnchor="middle" className="fill-current">
        {title}
      </text>
      <text x={middle} y={SCENE.foot} fontSize={15} fontWeight={600} textAnchor="middle" fill={hue}>
        {foot}
      </text>
    </>
  );
}

/**
 * On the left the sail's way round the Sun from above, against the clock, with the ways of the
 * Earth, Venus and Mars, `t` years after the start; the map shrinks for a sail that gets far. On
 * the right the sail as it stands to the light, the Sun to its left and its flight upwards.
 */
export function SailView({
  flight,
  shown,
  tilt,
  t: years,
}: {
  flight: Flight;
  shown: SailFigures;
  tilt: number;
  t: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.lightsail.scene.${key}`, o);
  const k = MAP.reach / Math.max(LEAST_AU, flight.furthest_au);
  const at = (p: Place) => [MAP.cx + k * p.x_au, MAP.cy - k * p.y_au] as const;
  const { place, index } = placeAt(flight.places, years);
  const way = (places: readonly Place[]) => places.map((p) => at(p).map(round).join(",")).join(" ");
  const [x, y] = at(place);
  // The sail on the map: its back points off the Sun, turned by the tilt towards its flight.
  const back = Math.atan2(place.y_au, place.x_au) + (tilt * Math.PI) / 180;
  const [sx, sy] = [9 * Math.sin(back), 9 * Math.cos(back)];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.lightsail.view_sail")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Half
        half={MAP}
        title={s("map")}
        foot={s("month", {
          month: formatNumber(12 * place.t_y, 0, locale),
          au: formatNumber(Math.hypot(place.x_au, place.y_au), 2, locale),
        })}
        hue={hue(WAY_HUE)}
      />
      <Half
        half={CLOSE}
        title={s("close")}
        foot={s("push", { push: formatNumber(1000 * shown.push_n, 2, locale) })}
        hue={hue(PUSH_HUE)}
      />
      <Ways k={k} />
      <polyline points={way(flight.places)} fill="none" stroke={hue(WAY_HUE)} strokeOpacity={0.4} strokeWidth={1.5} />
      <polyline
        points={way([...flight.places.slice(0, index + 1), place])}
        fill="none"
        stroke={hue(WAY_HUE)}
        strokeWidth={2.75}
      />
      <line x1={x - sx} y1={y - sy} x2={x + sx} y2={y + sy} stroke="var(--bg-surface)" strokeWidth={8} />
      <line x1={x - sx} y1={y - sy} x2={x + sx} y2={y + sy} stroke="currentColor" strokeWidth={4} />
      <CloseUp tilt={tilt} />
    </svg>
  );
}

/** The distance over the months: the plot's edges in the drawing's units. */
const CHART = { width: 560, height: 250, left: 46, right: 546, top: 16, bottom: 204 };

/** How far from the Sun the sail is over the three years; dashed, how far Mars and Venus are. */
export function DistanceChart({ flight, t: years }: { flight: Flight; t: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = Math.max(2, Math.ceil(flight.furthest_au));
  const x = (y: number) => CHART.left + (y / SHOWN_Y) * (CHART.right - CHART.left);
  const y = (au: number) => CHART.bottom - (Math.min(au, most) / most) * (CHART.bottom - CHART.top);
  const { place } = placeAt(flight.places, years);
  const far = (p: Place) => Math.hypot(p.x_au, p.y_au);
  const label = { fontSize: 14, stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;
  const lines = [
    { key: "mars", au: MARS_AU },
    { key: "venus", au: VENUS_AU },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.lightsail.view_distance")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {Array.from({ length: most + 1 }, (_, au) => (
        <g key={au}>
          <line x1={CHART.left} y1={y(au)} x2={CHART.right} y2={y(au)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={CHART.left - 8} y={y(au) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {formatNumber(au, 0, locale)}
          </text>
        </g>
      ))}
      {[0, 6, 12, 18, 24, 30, 36].map((month) => (
        <text
          key={month}
          x={x(month / 12)}
          y={CHART.bottom + 18}
          fontSize={14}
          textAnchor="middle"
          className="fill-current"
        >
          {formatNumber(month, 0, locale)}
        </text>
      ))}
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.height - 7}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.lightsail.chart.axis")}
      </text>
      {lines.map((line) => (
        <line
          key={line.key}
          x1={CHART.left}
          y1={y(line.au)}
          x2={CHART.right}
          y2={y(line.au)}
          stroke="currentColor"
          strokeDasharray="5 4"
        />
      ))}
      <polyline
        points={flight.places.map((p) => `${round(x(p.t_y))},${round(y(far(p)))}`).join(" ")}
        fill="none"
        stroke={hue(WAY_HUE)}
        strokeWidth={2.25}
      />
      {lines.map((line) => (
        <text key={line.key} x={CHART.left + 8} y={y(line.au) + 5} className="fill-current" {...label}>
          {t(`experiments.lightsail.scene.${line.key}`)}
        </text>
      ))}
      <circle
        cx={x(place.t_y)}
        cy={y(far(place))}
        r={5}
        fill={hue(WAY_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** The trick's chart: shares of the full push from −50 to 100 % over the tilt from −90 to 90°. */
const PARTS = { width: 560, height: 270, left: 62, right: 546, top: 16, bottom: 224, low: -0.5, high: 1 };
const TILTS = Array.from({ length: 91 }, (_, i) => 2 * i - 90);

/**
 * The push's two parts over the tilt: straight out, never below naught, and along the way, which
 * drives or brakes; the dots mark the two tilts that do so most.
 */
export function PartsChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (deg: number) => PARTS.left + ((deg + 90) / 180) * (PARTS.right - PARTS.left);
  const y = (share: number) =>
    PARTS.bottom - ((share - PARTS.low) / (PARTS.high - PARTS.low)) * (PARTS.bottom - PARTS.top);
  const curve = (of: (deg: number) => number) => TILTS.map((deg) => `${round(x(deg))},${round(y(of(deg)))}`).join(" ");
  const label = { fontSize: 14, stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;
  return (
    <svg
      viewBox={`0 0 ${PARTS.width} ${PARTS.height}`}
      role="img"
      aria-label={t("experiments.lightsail.view_parts")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[-0.5, 0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={PARTS.left}
            y1={y(share)}
            x2={PARTS.right}
            y2={y(share)}
            stroke="currentColor"
            strokeOpacity={share === 0 ? 1 : 0.25}
          />
          <text x={PARTS.left - 8} y={y(share) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)} %`}
          </text>
        </g>
      ))}
      {[-90, -45, 0, 45, 90].map((deg) => (
        <text
          key={deg}
          x={Math.min(x(deg), PARTS.right - 8)}
          y={PARTS.bottom + 18}
          fontSize={14}
          textAnchor="middle"
          className="fill-current"
        >
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
      <text
        x={(PARTS.left + PARTS.right) / 2}
        y={PARTS.height - 8}
        fontSize={14}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.lightsail.trick.axis")}
      </text>
      <polyline points={curve(outShare)} fill="none" stroke={hue(LIGHT_HUE)} strokeWidth={2.25} strokeDasharray="6 4" />
      <polyline points={curve(alongShare)} fill="none" stroke={hue(PUSH_HUE)} strokeWidth={2.75} />
      {[-BEST_TILT_DEG, BEST_TILT_DEG].map((deg) => (
        <circle key={deg} cx={x(deg)} cy={y(alongShare(deg))} r={5} fill={hue(PUSH_HUE)} />
      ))}
      <text x={x(-34)} y={y(0.86)} textAnchor="end" className="fill-current" {...label}>
        {t("experiments.lightsail.trick.out")}
      </text>
      <text x={x(48)} y={y(0.43)} className="fill-current" {...label}>
        {t("experiments.lightsail.trick.drives")}
      </text>
      <text x={x(-22)} y={y(-0.42)} className="fill-current" {...label}>
        {t("experiments.lightsail.trick.brakes")}
      </text>
    </svg>
  );
}
