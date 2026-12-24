/**
 * The drawings of the page of the boost from Jupiter: `FlightView`, `SpeedChart`, `TrickView`.
 *
 * Apart from `slingshot-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `slingshot-sections.tsx` the text below it, and this file the
 * drawings. Every place and speed is the port's (`simulate/slingshot.ts`). The ways are to scale,
 * the same in both halves; only Jupiter and the probe are drawn larger, and the caption says so.
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { at, halfSpanS, PLANET_KM_S, type Flyby, type FlybyFigures, type Moment } from "./simulate/slingshot";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours of Jupiter, of what is seen from it, and of what is seen from the Sun. */
const PLANET_HUE = 0;
const FROM_PLANET_HUE = 2;
const FROM_SUN_HUE = 4;

/** Both halves in units, 10 a million km: their middles, the clear height between title and speed. */
const SCENE = { width: 564, height: 264, k: 10, cy: 132, top: 34, bottom: 230, title: 22, foot: 252 };
const PLANET_HALF = { x: 8, width: 190, cx: 103 };
const SUN_HALF = { x: 208, width: 348, cx: 382 };
/** The times a way is drawn from, as shares of half the flight, close together where it bends. */
const SHARES = Array.from({ length: 121 }, (_, i) => ((i - 60) / 60) ** 3);

const DAY_S = 86_400;

type Place = readonly [number, number];

const wayOf = (places: readonly Place[]) => places.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const fromPlanet = (m: Moment): Place => [PLANET_HALF.cx + SCENE.k * m.x_mkm, SCENE.cy - SCENE.k * m.y_mkm];
const fromSun = (m: Moment): Place => [SUN_HALF.cx + SCENE.k * (m.x_mkm + m.planet_mkm), SCENE.cy - SCENE.k * m.y_mkm];

/** One half's frame, its title and, at its foot, the probe's speed at this moment. */
function Half({ half, title, speed, hue }: { half: typeof SUN_HALF; title: string; speed: number; hue: string }) {
  const locale = useLocale();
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
      <text x={half.cx} y={SCENE.title} fontSize={15} textAnchor="middle" className="fill-current">
        {title}
      </text>
      <text x={half.cx} y={SCENE.foot} fontSize={16} fontWeight={600} textAnchor="middle" fill={hue}>
        {`${formatNumber(speed, 1, locale)} km/s`}
      </text>
    </>
  );
}

/** A probe's way: the whole of it faint, what it has flown strong, the probe at its end. */
function Way({ all, flown, hue }: { all: readonly Place[]; flown: readonly Place[]; hue: string }) {
  const [x, y] = flown[flown.length - 1];
  return (
    <>
      <polyline points={wayOf(all)} fill="none" stroke={hue} strokeOpacity={0.45} strokeWidth={1.5} />
      <polyline points={wayOf(flown)} fill="none" stroke={hue} strokeWidth={2.75} />
      <circle cx={x} cy={y} r={4.5} fill="currentColor" stroke="var(--bg-surface)" strokeWidth={1.5} />
    </>
  );
}

/**
 * The same flight twice: with Jupiter at rest, where the way in and the way out are mirror images,
 * and with the Sun at rest, where Jupiter moves to the right. `share` runs from −1 to 1, naught the
 * closest moment. The dashed line on the left is the way the probe would fly if nothing pulled.
 */
export function FlightView({ flyby, share }: { flyby: Flyby; share: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const clip = useId().replace(/:/g, "");
  const span = halfSpanS(flyby);
  const all = useMemo(() => SHARES.map((s) => at(flyby, s * span)), [flyby, span]);
  const now = at(flyby, share * span);
  const flown = [...all.filter((_, i) => SHARES[i] < share), now];
  const angle = (flyby.angle_deg * Math.PI) / 180;
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  const aim: readonly Place[] = [-16, 16].map((s) => [
    PLANET_HALF.cx + SCENE.k * (s * dx - flyby.aim_mkm * dy),
    SCENE.cy - SCENE.k * (s * dy + flyby.aim_mkm * dx),
  ]);
  const planetX = SUN_HALF.cx + SCENE.k * now.planet_mkm;
  const f = (key: string) => t(`experiments.slingshot.scene.${key}`);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.slingshot.view_flight")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[PLANET_HALF, SUN_HALF].map((half, i) => (
        <clipPath key={half.x} id={`${clip}-${i}`}>
          <rect x={half.x} y={SCENE.top} width={half.width} height={SCENE.bottom - SCENE.top} />
        </clipPath>
      ))}
      <Half half={PLANET_HALF} title={f("planet")} speed={now.from_planet_km_s} hue={hue(FROM_PLANET_HUE)} />
      <Half half={SUN_HALF} title={f("sun")} speed={now.from_sun_km_s} hue={hue(FROM_SUN_HUE)} />
      <g clipPath={`url(#${clip}-0)`}>
        <polyline points={wayOf(aim)} fill="none" stroke="currentColor" strokeDasharray="4 4" strokeOpacity={0.7} />
        <circle cx={PLANET_HALF.cx} cy={SCENE.cy} r={4} fill={hue(PLANET_HUE)} />
        <Way all={all.map(fromPlanet)} flown={flown.map(fromPlanet)} hue={hue(FROM_PLANET_HUE)} />
      </g>
      <g clipPath={`url(#${clip}-1)`}>
        <line
          x1={SUN_HALF.x}
          y1={SCENE.cy}
          x2={SUN_HALF.x + SUN_HALF.width}
          y2={SCENE.cy}
          stroke={hue(PLANET_HUE)}
          strokeOpacity={0.6}
        />
        <path
          d={`M${planetX + 10},${SCENE.cy} h18 m-6,-5 l6,5 l-6,5`}
          fill="none"
          stroke={hue(PLANET_HUE)}
          strokeWidth={2.5}
        />
        <circle cx={planetX} cy={SCENE.cy} r={7} fill={hue(PLANET_HUE)} />
        <Way all={all.map(fromSun)} flown={flown.map(fromSun)} hue={hue(FROM_SUN_HUE)} />
      </g>
    </svg>
  );
}

/** The speeds over the days: the plot's edges in the drawing's units. */
const CHART = { width: 560, height: 250, left: 52, right: 546, top: 16, bottom: 206 };

/**
 * The probe's speed over the days round the closest moment, from both places; the dashed lines are
 * the speeds from the Sun far before and far after, where Jupiter's pull no longer counts.
 */
export function SpeedChart({ flyby, shown, share }: { flyby: Flyby; shown: FlybyFigures; share: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = halfSpanS(flyby);
  const all = useMemo(() => SHARES.map((s) => at(flyby, s * span)), [flyby, span]);
  const most = Math.max(30, 10 * Math.ceil((shown.nearest_km_s + PLANET_KM_S) / 10));
  const middle = (CHART.left + CHART.right) / 2;
  const x = (s: number) => middle + (s * (CHART.right - CHART.left)) / 2;
  const y = (v: number) => CHART.bottom - (v / most) * (CHART.bottom - CHART.top);
  const now = at(flyby, share * span);
  const days = Math.floor(span / DAY_S / 2) * 2;
  const lines = [
    { key: "planet", hue: hue(FROM_PLANET_HUE), of: (m: Moment) => m.from_planet_km_s },
    { key: "sun", hue: hue(FROM_SUN_HUE), of: (m: Moment) => m.from_sun_km_s },
  ];
  const n = (v: number) => formatNumber(v, 0, locale);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.slingshot.view_speed")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {Array.from({ length: most / 10 + 1 }, (_, i) => i * 10).map((v) => (
        <g key={v}>
          <line x1={CHART.left} y1={y(v)} x2={CHART.right} y2={y(v)} stroke="currentColor" strokeOpacity={0.25} />
          <text x={CHART.left - 8} y={y(v) + 5} fontSize={14} textAnchor="end" className="fill-current">
            {n(v)}
          </text>
        </g>
      ))}
      {[-days, -days / 2, 0, days / 2, days].map((day) => (
        <text
          key={day}
          x={x((day * DAY_S) / span)}
          y={CHART.bottom + 18}
          fontSize={14}
          textAnchor="middle"
          className="fill-current"
        >
          {n(day)}
        </text>
      ))}
      <text x={middle} y={CHART.height - 6} fontSize={14} textAnchor="middle" className="fill-current">
        {t("experiments.slingshot.chart.axis")}
      </text>
      <line
        x1={CHART.left}
        y1={y(shown.before_km_s)}
        x2={middle}
        y2={y(shown.before_km_s)}
        stroke={hue(FROM_SUN_HUE)}
        strokeDasharray="5 4"
      />
      {shown.after_km_s !== null && (
        <line
          x1={middle}
          y1={y(shown.after_km_s)}
          x2={CHART.right}
          y2={y(shown.after_km_s)}
          stroke={hue(FROM_SUN_HUE)}
          strokeDasharray="5 4"
        />
      )}
      {lines.map((line) => (
        <g key={line.key}>
          <polyline
            // A probe that hit has no speed any more: its line ends at the clouds.
            points={wayOf(
              all.flatMap((m, i) => (shown.hits && SHARES[i] >= 0 ? [] : [[x(SHARES[i]), y(line.of(m))] as const])),
            )}
            fill="none"
            stroke={line.hue}
            strokeWidth={2.25}
          />
          <circle
            cx={x(shown.hits ? Math.min(0, share) : share)}
            cy={y(line.of(now))}
            r={5}
            fill={line.hue}
            stroke="var(--bg-surface-2)"
            strokeWidth={1.5}
          />
        </g>
      ))}
    </svg>
  );
}

/** The trick's arrows, in units a km/s: where the Sun's arrows start, and the drawing's size. */
const TRICK = { width: 404, height: 228, x: 14, y: 114, k: 13 };

function Arrow({ from, to, hue, dashed = false }: { from: Place; to: Place; hue: string; dashed?: boolean }) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const [ux, uy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const [bx, by] = [to[0] - 10 * ux, to[1] - 10 * uy];
  const head = [to, [bx + 4.5 * uy, by - 4.5 * ux], [bx - 4.5 * uy, by + 4.5 * ux]] as const;
  return (
    <g stroke={hue} fill={hue}>
      <line x1={from[0]} y1={from[1]} x2={bx} y2={by} strokeWidth={2.5} strokeDasharray={dashed ? "5 4" : undefined} />
      <polygon points={wayOf(head)} stroke="none" />
    </g>
  );
}

/**
 * The speeds as arrows: Jupiter's own, at its tip the probe's as Jupiter sees it, before and after,
 * both reaching to one circle; and from the start of Jupiter's arrow to there what the Sun sees.
 */
export function TrickView({ flyby, shown }: { flyby: Flyby; shown: FlybyFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, km_s: number) =>
    t(`experiments.slingshot.trick.${key}`, { speed: formatNumber(km_s, 1, locale) });
  const start: Place = [TRICK.x, TRICK.y];
  const tip: Place = [TRICK.x + TRICK.k * PLANET_KM_S, TRICK.y];
  const end = (deg: number): Place => {
    const a = (deg * Math.PI) / 180;
    const r = TRICK.k * flyby.speed_km_s;
    return [tip[0] + r * Math.cos(a), tip[1] - r * Math.sin(a)];
  };
  const before = end(flyby.angle_deg);
  const after = end(flyby.angle_deg - shown.turn_deg);
  const label = { fontSize: 13, stroke: "var(--bg-surface-2)", strokeWidth: 4, paintOrder: "stroke" } as const;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.slingshot.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <circle cx={tip[0]} cy={tip[1]} r={TRICK.k * flyby.speed_km_s} fill="none" stroke="currentColor" opacity={0.6} />
      <Arrow from={start} to={tip} hue={hue(PLANET_HUE)} />
      <Arrow from={tip} to={before} hue={hue(FROM_PLANET_HUE)} dashed />
      <Arrow from={tip} to={after} hue={hue(FROM_PLANET_HUE)} />
      <Arrow from={start} to={before} hue={hue(FROM_SUN_HUE)} dashed />
      <Arrow from={start} to={after} hue={hue(FROM_SUN_HUE)} />
      {/* Inside the circle, or its line runs through the words. */}
      <text x={tip[0] - TRICK.k * flyby.speed_km_s + 8} y={TRICK.y + 22} className="fill-current" {...label}>
        {s("planet", PLANET_KM_S)}
      </text>
      <text x={before[0] - 6} y={before[1] - 10} textAnchor="end" className="fill-current" {...label}>
        {s("before", shown.before_km_s)}
      </text>
      <text x={after[0] + 8} y={after[1] + 1} className="fill-current" {...label}>
        {s("after", shown.after_km_s ?? 0)}
      </text>
    </svg>
  );
}
