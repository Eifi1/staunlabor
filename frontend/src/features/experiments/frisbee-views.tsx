/**
 * The drawings of the page of the disc that does not tip over: `FlightView`, `AboveView`, `TipChart`, `TrickView`.
 *
 * Apart from `frisbee-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `frisbee-sections.tsx` the text below it, and this file the drawings. Every way and every angle is the
 * port's (`simulate/frisbee.ts`), the ways to scale; the discs are drawn larger than they are.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MOMENT, MOMENT_DEG, SPIN_HZ, type Flight, type Flights, type Moment } from "./simulate/frisbee";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the reader's disc, the one without a spin, the stone. */
const SPUN_HUE = 2;
const STILL_HUE = 4;
const STONE_HUE = 1;

const f1 = (v: number) => v.toFixed(1);

/** The moment `t` seconds after the throw; past its landing the disc lies where it landed. */
function momentAt({ moments }: Flight, t: number): Moment {
  const last = moments.length - 1;
  let i = Math.min(last, Math.max(0, Math.floor(t / moments[1].t_s)));
  while (i > 0 && moments[i].t_s > t) i -= 1;
  while (i < last && moments[i + 1].t_s <= t) i += 1;
  return moments[i];
}

/** A way as a line's points, every fourth kept moment and the landing. */
const wayOf = ({ moments }: Flight, place: (m: Moment) => readonly [number, number]) =>
  moments
    .filter((_, i) => i % 4 === 0 || i === moments.length - 1)
    .map((m) => place(m).map(f1).join(","))
    .join(" ");

/** A disc that turned back in its flight was further out than it lands. */
const furthest = (flown: Flights) => Math.max(...flown.flatMap(({ moments }) => moments.map((m) => m.x_m)));

/** How many metres lie between two marks of a way `far` metres long. */
const marksEvery = (far: number) => (far > 25 ? 10 : far > 10 ? 5 : 1);

/** The scene: three lines of words above, the ways in the middle, the ground with its metres below. */
const SCENE = { width: 560, height: 296, left: 34, right: 526, top: 86, ground: 256 } as const;
/** The drawn disc: half as wide as it looks edge-on, its rim's half height, and how far its flat top stands above. */
const DISC = { half: 16, rim: 2.6, crown: 4.5 } as const;
/** How many discs stand along the reader's way. */
const STATIONS = 7;

/** The disc seen from the thrower's right: its plane as it stands, open to the reader as far as its side hangs; with
 *  the right side down its top is in front, else its underside. */
function Disc({ x, y, at, hue, faint = false }: { x: number; y: number; at: Moment; hue: string; faint?: boolean }) {
  const open = DISC.half * Math.abs(at.lean);
  const stroke = { stroke: hue, strokeWidth: faint ? 1.3 : 2 };
  const crown = <ellipse cx={0} cy={-DISC.crown} rx={DISC.half * 0.62} ry={1.6 + 0.62 * open} fill={hue} {...stroke} />;
  return (
    <g transform={`translate(${f1(x)},${f1(y)}) rotate(${f1(-at.pitch_deg)})`} opacity={faint ? 0.45 : 1}>
      {at.lean <= 0 && crown}
      <ellipse cx={0} cy={0} rx={DISC.half} ry={DISC.rim + open} fill="var(--bg-surface)" {...stroke} />
      {at.lean > 0 && crown}
    </g>
  );
}

/** The ground with a mark every metre, five or ten. */
function Ground({ k, far }: { k: number; far: number }) {
  const locale = useLocale();
  const every = marksEvery(far);
  const marks = Array.from({ length: Math.floor(far / every) + 1 }, (_, i) => i * every);
  return (
    <g>
      <line x1={14} y1={SCENE.ground} x2={546} y2={SCENE.ground} stroke="currentColor" strokeWidth={1.5} />
      {marks.map((m, i) => (
        <g key={m}>
          <line
            x1={SCENE.left + k * m}
            y1={SCENE.ground}
            x2={SCENE.left + k * m}
            y2={SCENE.ground + 5}
            stroke="currentColor"
          />
          <text x={SCENE.left + k * m} y={SCENE.ground + 28} fontSize={13} textAnchor="middle" className="fill-current">
            {i === marks.length - 1 ? `${formatNumber(m, 0, locale)} m` : formatNumber(m, 0, locale)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** The ways' names with how far each goes, in its colour. */
function SceneLegend({ flown, spun }: { flown: Flights; spun: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [shown, still, stone] = flown;
  const rows = [
    { key: spun ? "yours" : "yours_still", flight: shown, stroke: hue(SPUN_HUE), dash: undefined },
    ...(spun ? [{ key: "still", flight: still, stroke: hue(STILL_HUE), dash: "7 4" }] : []),
    { key: "stone", flight: stone, stroke: hue(STONE_HUE), dash: "3 4" },
  ];
  return (
    <g fontSize={15} fontWeight={600}>
      {rows.map(({ key, flight, stroke, dash }, i) => (
        <g key={key} transform={`translate(0 ${17 + 20 * i})`}>
          <line x1={14} x2={38} y1={0} y2={0} stroke={stroke} strokeWidth={3} strokeDasharray={dash} />
          <text x={46} y={5} className="fill-current">
            {t(`experiments.frisbee.scene.${key}`, { m: formatNumber(flight.range_m, 1, locale) })}
          </text>
        </g>
      ))}
    </g>
  );
}

/**
 * The throw from the side: the reader's disc at seven places of its way and in flight, the same throw without a spin
 * beside it, and a stone's way; how far each goes stands above in its colour.
 */
export function FlightView({ flown, spun, now }: { flown: Flights; spun: boolean; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [shown, still, stone] = flown;
  const far = furthest(flown);
  const top = Math.max(shown.top_m, still.top_m, stone.top_m);
  const k = Math.min((SCENE.right - SCENE.left) / far, (SCENE.ground - SCENE.top - 16) / top);
  // The disc lies on the ground, not in it.
  const place = (m: Moment) => [SCENE.left + k * m.x_m, SCENE.ground - 6 - k * m.y_m] as const;
  // Named by its part and not its moment: two discs in the air at one time are two.
  const disc = (key: string, m: Moment, hueOf: number, faint = false) => {
    const [x, y] = place(m);
    return <Disc key={key} x={x} y={y} at={m} hue={hue(hueOf)} faint={faint} />;
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.frisbee.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ground k={k} far={far} />
      <g fill="none" strokeWidth={1.8}>
        <polyline points={wayOf(stone, place)} stroke={hue(STONE_HUE)} strokeDasharray="2 5" />
        {spun && <polyline points={wayOf(still, place)} stroke={hue(STILL_HUE)} strokeDasharray="7 4" />}
        <polyline points={wayOf(shown, place)} stroke={hue(SPUN_HUE)} />
      </g>
      {Array.from({ length: STATIONS }, (_, i) =>
        disc(`station ${i}`, momentAt(shown, (i / (STATIONS - 1)) * shown.time_s), SPUN_HUE, true),
      )}
      {spun && disc("still", momentAt(still, now), STILL_HUE)}
      {disc("shown", momentAt(shown, now), SPUN_HUE)}
      <SceneLegend flown={flown} spun={spun} />
      <text x={546} y={22} fontSize={14} textAnchor="end" className="fill-current">
        {t("experiments.frisbee.scene.time", { t: formatNumber(Math.min(now, shown.time_s), 1, locale) })}
      </text>
    </svg>
  );
}

/** The view from above, the thrower at the left. */
const ABOVE = { width: 320, height: 240, left: 24, right: 300, top: 34, foot: 168, axis: 194 } as const;

/** The same ways from above: what the disc's slow roll does to them. */
export function AboveView({ flown, spun, now }: { flown: Flights; spun: boolean; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [shown, still] = flown;
  const far = furthest(flown);
  const sides = [shown, still].flatMap(({ moments }) => moments.map((m) => m.z_m));
  const leftmost = Math.min(0, ...sides);
  const rightmost = Math.max(0, ...sides);
  const k = Math.min((ABOVE.right - ABOVE.left) / far, (ABOVE.foot - ABOVE.top) / Math.max(0.01, rightmost - leftmost));
  const middle = (ABOVE.top + ABOVE.foot) / 2 - (k * (leftmost + rightmost)) / 2;
  const place = (m: Moment) => [ABOVE.left + k * m.x_m, middle + k * m.z_m] as const;
  const [x, y] = place(momentAt(shown, now));
  const [stillX, stillY] = place(momentAt(still, now));
  const every = marksEvery(far);
  const marks = Array.from({ length: Math.floor(far / every) + 1 }, (_, i) => i * every);
  const s = (key: string) => t(`experiments.frisbee.above.${key}`);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${ABOVE.width} ${ABOVE.height}`}
      role="img"
      aria-label={t("experiments.frisbee.view_above")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={ABOVE.left} y1={middle} x2={ABOVE.right} y2={middle} stroke="currentColor" strokeOpacity={0.4} />
      <g fill="none" strokeWidth={2}>
        {spun && <polyline points={wayOf(still, place)} stroke={hue(STILL_HUE)} strokeDasharray="7 4" />}
        <polyline points={wayOf(shown, place)} stroke={hue(SPUN_HUE)} />
      </g>
      {spun && <circle cx={stillX} cy={stillY} r={5} fill={hue(STILL_HUE)} />}
      <circle cx={x} cy={y} r={6} fill={hue(SPUN_HUE)} />
      <line x1={ABOVE.left} y1={ABOVE.axis} x2={ABOVE.right} y2={ABOVE.axis} stroke="currentColor" />
      <g fontSize={12} className="fill-current">
        <text x={10} y={20}>
          {s("left")}
        </text>
        <text x={10} y={186}>
          {s("right")}
        </text>
        {marks.map((m, i) => (
          <text key={m} x={ABOVE.left + k * m} y={ABOVE.axis + 17} textAnchor="middle">
            {i === marks.length - 1 ? `${formatNumber(m, 0, locale)} m` : formatNumber(m, 0, locale)}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 320, height: 240, left: 40, right: 304, top: 34, base: 196 } as const;
const STEPS = [2, 5, 10, 20, 45] as const;

/** How far the disc tips over its spin, and the reader's own spin. */
export function TipChart({
  curve,
  spin,
  tip,
}: {
  curve: readonly (readonly [number, number])[];
  spin: number;
  tip: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, base } = CHART;
  const most = Math.max(tip, ...curve.map(([, deg]) => deg));
  const every = STEPS.find((step) => most / step <= 4) ?? 45;
  const high = Math.ceil(most / every) * every;
  const x = (hz: number) => left + (hz / SPIN_HZ[1]) * (right - left);
  const y = (deg: number) => base - (deg / high) * (base - top);
  const c = (key: string) => t(`experiments.frisbee.chart.${key}`);
  return (
    <svg
      data-no-dock
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.frisbee.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {Array.from({ length: Math.round(high / every) + 1 }, (_, i) => i * every).map((deg) => (
        <g key={deg}>
          <line
            x1={left}
            y1={y(deg)}
            x2={right}
            y2={y(deg)}
            stroke="currentColor"
            strokeOpacity={deg === 0 ? 1 : 0.2}
          />
          <text x={left - 6} y={y(deg) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        </g>
      ))}
      {[0, 5, 10, 15].map((hz) => (
        <text key={hz} x={x(hz)} y={base + 17} fontSize={12} textAnchor="middle" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      <polyline
        points={curve.map(([hz, deg]) => `${f1(x(hz))},${f1(y(deg))}`).join(" ")}
        fill="none"
        stroke={hue(SPUN_HUE)}
        strokeWidth={2.2}
      />
      <circle cx={x(spin)} cy={y(tip)} r={5} fill={hue(SPUN_HUE)} />
      <text x={10} y={18} fontSize={12} className="fill-current">
        {c("axis")}
      </text>
      <text x={(left + right) / 2} y={CHART.height - 8} fontSize={12} textAnchor="middle" className="fill-current">
        {c("foot")}
      </text>
    </svg>
  );
}

/** The trick's drawing: the measured moment over the angle, naught where the push acts at the disc's middle. */
const TRICK = { width: 320, height: 264, left: 22, right: 302, naught: 142, perUnit: 1000, axis: 194 } as const;

/** Where the air presses the nose down and where it lifts it, and what a spinning disc makes of either. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, naught, perUnit, axis } = TRICK;
  const first = MOMENT_DEG[0];
  const last = MOMENT_DEG[MOMENT_DEG.length - 1];
  const turnsAt = MOMENT.indexOf(0);
  const x = (deg: number) => left + ((deg - first) / (last - first)) * (right - left);
  const points = MOMENT_DEG.map((deg, i) => `${f1(x(deg))},${f1(naught - perUnit * MOMENT[i])}`);
  const area = (from: number, to: number) =>
    `${f1(x(MOMENT_DEG[from]))},${naught} ${points.slice(from, to + 1).join(" ")} ${f1(x(MOMENT_DEG[to]))},${naught}`;
  const down = hue(STILL_HUE);
  const up = hue(SPUN_HUE);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.frisbee.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={area(0, turnsAt)} fill={down} fillOpacity={0.35} />
      <polygon points={area(turnsAt, points.length - 1)} fill={up} fillOpacity={0.35} />
      <line x1={left} y1={naught} x2={right} y2={naught} stroke="currentColor" />
      <polyline points={points.join(" ")} fill="none" stroke="currentColor" strokeWidth={2} />
      <circle cx={x(MOMENT_DEG[turnsAt])} cy={naught} r={5} fill="currentColor" />
      <g fontSize={12} className="fill-current">
        <text x={10} y={20}>
          {t("experiments.frisbee.trick.axis")}
        </text>
        <text x={x(MOMENT_DEG[turnsAt])} y={naught - 12} textAnchor="middle" fontWeight={600}>
          {`${formatNumber(MOMENT_DEG[turnsAt], 0, locale)}°`}
        </text>
        {[-10, 0, 10, 20, 30].map((deg) => (
          <text key={deg} x={x(deg)} y={axis + 4} textAnchor="middle">
            {`${formatNumber(deg, 0, locale)}°`}
          </text>
        ))}
        <text x={160} y={axis + 21} textAnchor="middle">
          {t("experiments.frisbee.trick.foot")}
        </text>
        {(["down", "up"] as const).map((key, i) => (
          <text key={key} x={160} y={axis + 43 + 18 * i} textAnchor="middle" fontWeight={600}>
            <tspan fill={key === "down" ? down : up}>{"\u25a0 "}</tspan>
            {t(`experiments.frisbee.trick.${key}`)}
          </text>
        ))}
      </g>
    </svg>
  );
}
