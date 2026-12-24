/**
 * The drawings of the page of the gaps that Jupiter sweeps: `BeltView`, `PathView`, `TrickView`.
 *
 * Apart from `kirkwood-page.tsx` from the first line (the size limits): the page holds the state and the
 * play, `kirkwood-sections.tsx` the text below it. Every number drawn is the port's
 * (`simulate/kirkwood.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  begin,
  COUNTS,
  COUNTS_FROM,
  figures,
  FIRST_HUNDREDTH,
  GAPS,
  JUPITER_AU,
  JUPITER_E,
  MARS_FAR_AU,
  resonanceAu,
  type Path,
  type Setup,
  type Swarm,
} from "./simulate/kirkwood";
import { STAGE, VIEW_FRAME } from "./stage";

const REAL_HUE = 0;
const BODY_HUE = 2;
const MARS_HUE = 4;
const JUPITER_HUE = 1;
const SUN_HUE = 3;

/** The two panels in the drawing's units: one axis of distance, the count above, the paths' shape below. */
const BELT = { width: 420, height: 372, left: 42, right: 412, from: 2, to: 3.5 };
const REAL = { top: 36, base: 148, most: 13_000 };
const TEST = { top: 184, base: 330, most: 0.4 };

const across = (au: number) => BELT.left + ((au - BELT.from) / (BELT.to - BELT.from)) * (BELT.right - BELT.left);
const countY = (n: number) => REAL.base - (n / REAL.most) * (REAL.base - REAL.top);
const shapeY = (e: number) => TEST.base - (Math.min(e, TEST.most) / TEST.most) * (TEST.base - TEST.top);

/** The real asteroids as one outline of bars, standing on the axis. */
const REAL_BARS = [
  `M${BELT.left},${REAL.base}`,
  ...COUNTS.map((n, i) => {
    const [x0, x1] = [across((COUNTS_FROM + i) / 100), across((COUNTS_FROM + i + 1) / 100)];
    return `L${x0.toFixed(1)},${countY(n).toFixed(1)} L${x1.toFixed(1)},${countY(n).toFixed(1)}`;
  }),
  `L${BELT.right},${REAL.base} Z`,
].join(" ");

/** Where a path of a given shape just reaches Mars's farthest point, up to the panel's top. */
const MARS_LINE = Array.from({ length: 41 }, (_, i) => 2 + (i / 40) * (MARS_FAR_AU / (1 - TEST.most) - 2))
  .map((a) => `${across(a).toFixed(1)},${shapeY(1 - MARS_FAR_AU / a).toFixed(1)}`)
  .join(" ");

/** The axes with their numbers, and the four gaps as dashed lines through both panels. */
function BeltAxes() {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.kirkwood.view.${key}`);
  const small = { fontSize: 11, className: "fill-current" };
  return (
    <g>
      <text x={4} y={13} fontSize={12} className="fill-current">
        {w("real")}
      </text>
      <text x={4} y={170} fontSize={12} className="fill-current">
        {w("test")}
      </text>
      {[5000, 10_000].map((n) => (
        <text key={n} x={BELT.left - 4} y={countY(n) + 4} textAnchor="end" {...small}>
          {formatNumber(n, 0, locale)}
        </text>
      ))}
      {[0, 0.2, 0.4].map((e) => (
        <text key={e} x={BELT.left - 4} y={shapeY(e) + 4} textAnchor="end" {...small}>
          {formatNumber(e, 1, locale)}
        </text>
      ))}
      {[2, 2.5, 3, 3.5].map((au) => (
        <text key={au} x={across(au)} y={345} textAnchor={au === 3.5 ? "end" : "middle"} {...small}>
          {formatNumber(au, 1, locale)}
        </text>
      ))}
      <text x={BELT.right} y={364} textAnchor="end" {...small}>
        {w("axis")}
      </text>
      {GAPS.map(([p, q]) => {
        const x = across(resonanceAu(p, q));
        return (
          <g key={p / q} stroke="currentColor" strokeDasharray="3 3">
            <line x1={x} y1={REAL.top - 4} x2={x} y2={REAL.base} />
            <line x1={x} y1={TEST.top} x2={x} y2={TEST.base} />
            <text x={x} y={REAL.top - 8} textAnchor="middle" stroke="none" {...small}>
              {`${p}:${q}`}
            </text>
          </g>
        );
      })}
      {[REAL, TEST].map(({ top, base }) => (
        <path key={top} d={`M${BELT.left},${top} V${base} H${BELT.right}`} fill="none" stroke="currentColor" />
      ))}
    </g>
  );
}

/**
 * The belt by distance: above, the real asteroids counted; below, the test bodies, each at its starting
 * distance and as high as its path is out of round just now. Dashed, the four places where the rounds go into
 * Jupiter's; the slanting line is where a path reaches Mars's. A body that got there stays as an open ring.
 */
export function BeltView({ swarm, follow }: { swarm: Swarm; follow: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const followed = (body: number) => FIRST_HUNDREDTH + body === Math.round(follow * 100);
  return (
    <svg
      viewBox={`0 0 ${BELT.width} ${BELT.height}`}
      role="img"
      aria-label={t("experiments.kirkwood.view_belt")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={REAL_BARS} fill={hue(REAL_HUE)} fillOpacity={0.7} />
      <BeltAxes />
      <polyline points={MARS_LINE} fill="none" stroke={hue(MARS_HUE)} strokeWidth={1.5} />
      <text x={BELT.left + 5} y={TEST.top + 11} fontSize={11} className="fill-current">
        {t("experiments.kirkwood.view.mars_line")}
      </text>
      {swarm.bodies.map((body, i) => {
        const [x, y] = [across((FIRST_HUNDREDTH + i) / 100), shapeY(body.e)];
        const out = body.lost !== null;
        return (
          <g key={i}>
            {followed(i) && <circle cx={x} cy={y} r={6.5} fill="none" stroke="currentColor" strokeWidth={1.5} />}
            <circle
              cx={x}
              cy={y}
              r={out ? 2.6 : 2}
              fill={out ? "none" : hue(BODY_HUE)}
              stroke={out ? hue(MARS_HUE) : "none"}
              strokeWidth={1.4}
            />
          </g>
        );
      })}
      <text x={BELT.right} y={170} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.kirkwood.view.years", { years: formatNumber(swarm.years, 0, locale) })}
      </text>
    </svg>
  );
}

/** The paths from above: the Sun in the middle, Jupiter's farthest point just inside the frame. */
const SKY = { size: 320, middle: 160, scale: 27 };

/** An ellipse with the Sun in one focus, its nearest point towards (`ex`, `ey`). */
function Ellipse({ path, ...ink }: { path: Path; stroke: string; strokeWidth: number; strokeDasharray?: string }) {
  const { a_au, e, ex, ey } = path;
  const { middle, scale } = SKY;
  const [x, y] = [middle - a_au * ex * scale, middle + a_au * ey * scale];
  const turn = (-Math.atan2(ey, ex) * 180) / Math.PI;
  return (
    <ellipse
      cx={x}
      cy={y}
      rx={a_au * scale}
      ry={a_au * Math.sqrt(1 - e * e) * scale}
      transform={`rotate(${turn.toFixed(2)} ${x} ${y})`}
      fill="none"
      {...ink}
    />
  );
}

/**
 * The followed body's path from above, as it was at the start (dashed) and as it is now, between the circle
 * of Mars's farthest point and Jupiter's path. The bodies themselves are not drawn: at ten rounds and more
 * between two pictures they would only flicker.
 */
export function PathView({ setup, swarm }: { setup: Setup; swarm: Swarm }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const now = figures(setup, swarm);
  const { middle, size, scale } = SKY;
  const w = (key: string) => t(`experiments.kirkwood.view.${key}`);
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={t("experiments.kirkwood.view_path")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Ellipse
        path={{ a_au: JUPITER_AU, e: JUPITER_E, ex: JUPITER_E, ey: 0 }}
        stroke={hue(JUPITER_HUE)}
        strokeWidth={2}
      />
      <circle cx={middle} cy={middle} r={MARS_FAR_AU * scale} fill="none" stroke={hue(MARS_HUE)} strokeWidth={1.5} />
      <Ellipse path={figures(setup, begin(setup)).path} stroke="currentColor" strokeWidth={1.2} strokeDasharray="4 4" />
      <Ellipse path={now.path} stroke={hue(BODY_HUE)} strokeWidth={2.5} />
      <circle cx={middle} cy={middle} r={5} fill={hue(SUN_HUE)} />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        <text x={middle} y={middle + 20}>
          {w("sun")}
        </text>
        <text x={middle} y={middle + 38}>
          {w("mars")}
        </text>
        <text x={middle} y={40}>
          {w("jupiter")}
        </text>
      </g>
    </svg>
  );
}

/** The trick's two clocks: their middles, the ring of Jupiter's path, the meetings drawn. */
const CLOCKS = { width: 360, height: 196, cy: 88, ring: 66, inner: 34, meetings: 24, at: [92, 268] as const };

/**
 * Where body and Jupiter stand in line with the Sun, two dozen meetings one after the other: at 3:1 always in
 * the same two directions, at 2.60 au all the way round. Both on circles.
 */
export function TrickView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const places = [
    { au: 2.5, name: "3:1" },
    { au: 2.6, name: "" },
  ];
  return (
    <svg
      viewBox={`0 0 ${CLOCKS.width} ${CLOCKS.height}`}
      role="img"
      aria-label={t("experiments.kirkwood.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {places.map(({ au, name }, i) => {
        const asked = { ...setup, follow_au: au };
        const step = (figures(asked, begin(asked)).meeting_deg * Math.PI) / 180;
        const [cx, cy] = [CLOCKS.at[i], CLOCKS.cy];
        return (
          <g key={au}>
            <circle cx={cx} cy={cy} r={CLOCKS.ring} fill="none" stroke={hue(JUPITER_HUE)} strokeWidth={2} />
            <circle cx={cx} cy={cy} r={CLOCKS.inner} fill="none" stroke={hue(BODY_HUE)} strokeWidth={2} />
            {Array.from({ length: CLOCKS.meetings }, (_, n) => {
              const [c, s] = [Math.cos(n * step), Math.sin(n * step)];
              return (
                <g key={n}>
                  <line
                    x1={cx + CLOCKS.inner * c}
                    y1={cy - CLOCKS.inner * s}
                    x2={cx + CLOCKS.ring * c}
                    y2={cy - CLOCKS.ring * s}
                    stroke="currentColor"
                    strokeWidth={1.2}
                  />
                  <circle cx={cx + CLOCKS.ring * c} cy={cy - CLOCKS.ring * s} r={4} fill={hue(JUPITER_HUE)} />
                </g>
              );
            })}
            <circle cx={cx} cy={cy} r={5} fill={hue(SUN_HUE)} />
            <text x={cx} y={CLOCKS.height - 14} fontSize={13} textAnchor="middle" className="fill-current">
              {`${name && `${name}, `}${formatNumber(au, 2, locale)} au`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
