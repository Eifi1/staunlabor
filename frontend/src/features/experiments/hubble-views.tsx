/**
 * The drawings of the page on the galaxies that fly away from us: `SkyView`
 * (the field from above, home and every galaxy's way), `LawChart` (speed over
 * distance as home sees them), `NebulaeChart` (Hubble's 24 nebulae of 1929 and
 * the reader's line) and `TrickView` (two pictures of one field laid on top of
 * each other, three times).
 *
 * Apart from `hubble-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `hubble-sections.tsx`
 * the text below it. Every number drawn is the port's (`simulate/hubble.ts`).
 */

import { useId, useMemo, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  FIELD,
  HALF_MPC,
  HOMES,
  HUBBLES,
  hubbleGyr,
  PLANCK,
  rate,
  REACH_MPC,
  scale,
  type Galaxy,
  type Look,
  type Seen,
} from "./simulate/hubble";
import { STAGE, VIEW_FRAME } from "./stage";

const AWAY_HUE = 1;
const NEAR_HUE = 0;
const HOME_HUE = 3;
/** Words over a line stay readable: the frame's colour round the letters. */
const HALO = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } as const;

/** The scene in its own units: the field, a square, and the column of words at its right. */
const SCENE = { width: 420, height: 300, field: 300, words: 312 } as const;
const PER_MPC = SCENE.field / (2 * HALF_MPC);
/** An arrow is the way of so many thousand million years at the speed of the moment. */
const ARROW_GYR = 2;
/** The least arrow that gets a head, units. */
const HEADED = 5;

const toX = (mpc: number) => SCENE.field / 2 + mpc * PER_MPC;
const toY = (mpc: number) => SCENE.field / 2 - mpc * PER_MPC;

interface Drawn {
  index: number;
  x: number;
  y: number;
  /** The arrow's tip against the galaxy, units. */
  dx: number;
  dy: number;
  near: boolean;
}

/** Where every galaxy stands in the picture and where it is going, as home sees it. */
function drawnOf(look: Look): Drawn[] {
  const home = FIELD[look.home];
  const a = scale(look.h0, look.ago_gyr);
  const h = rate(look.h0, a);
  const perKmS = (ARROW_GYR / hubbleGyr(1)) * PER_MPC;
  const inside = (v: number) => v > -4 && v < SCENE.field + 4;
  return FIELD.map((g, index) => {
    const [rx, ry] = [a * (g.x - home.x), a * (g.y - home.y)];
    const vx = h * rx + look.own_km_s * (g.ux - home.ux);
    const vy = h * ry + look.own_km_s * (g.uy - home.uy);
    return {
      index,
      x: toX(home.x + rx),
      y: toY(home.y + ry),
      dx: vx * perKmS,
      dy: -vy * perKmS,
      near: vx * rx + vy * ry < 0,
    };
  }).filter((d) => inside(d.x) && inside(d.y));
}

/** An arrow from a point by so much, with a head if it is long enough. */
function arrowPath({ x, y, dx, dy }: Drawn): string {
  const [ex, ey] = [x + dx, y + dy];
  const size = Math.hypot(dx, dy);
  const line = `M${x.toFixed(1)},${y.toFixed(1)} L${ex.toFixed(1)},${ey.toFixed(1)}`;
  if (size < HEADED) return line;
  const [ux, uy] = [(dx / size) * 3.6, (dy / size) * 3.6];
  const wing = (side: number) => `${(ex - ux + side * uy).toFixed(1)},${(ey - uy - side * ux).toFixed(1)}`;
  return `${line} M${wing(0.7)} L${ex.toFixed(1)},${ey.toFixed(1)} L${wing(-0.7)}`;
}

/** A galaxy: a small leaning disc, its lean drawn from its own numbers. */
function Disc({ galaxy, x, y, fill }: { galaxy: Galaxy; x: number; y: number; fill: string }) {
  const lean = (galaxy.ux * 90).toFixed(0);
  return (
    <ellipse
      cx={x}
      cy={y}
      rx={4}
      ry={1.7 + 0.5 * Math.min(2, Math.abs(galaxy.uy))}
      transform={`rotate(${lean} ${x.toFixed(1)} ${y.toFixed(1)})`}
      fill={fill}
    />
  );
}

/** The column beside the field: the clock, what the signs mean and a length to measure by. */
function Words({ look }: { look: Look }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.hubble.scene.${key}`, o);
  const x = SCENE.words;
  const past = look.ago_gyr > 0;
  const sign = (y: number, colour: string, word: string) => (
    <g>
      <path
        d={`M${x},${y - 4} h16 m-4,-3 l4,3 l-4,3`}
        fill="none"
        stroke={colour}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <text x={x + 22} y={y} fontSize={11}>
        {word}
      </text>
    </g>
  );
  return (
    <g className="fill-current">
      <text x={x} y={24} fontSize={15} fontWeight={600}>
        {past ? s("ago", { t: formatNumber(look.ago_gyr, 1, locale) }) : s("today")}
      </text>
      <text x={x} y={40} fontSize={11}>
        {past ? s("ago_unit") : ""}
      </text>
      <circle cx={x + 8} cy={76} r={7} fill="none" stroke={hue(HOME_HUE)} strokeWidth={2} />
      <text x={x + 22} y={80} fontSize={11}>
        {s("home")}
      </text>
      {sign(108, hue(AWAY_HUE), s("away"))}
      {look.own_km_s > 0 && sign(136, hue(NEAR_HUE), s("near"))}
      <text x={x} y={176} fontSize={11}>
        {s("arrow")}
      </text>
      <text x={x} y={189} fontSize={11}>
        {s("arrow_2")}
      </text>
      <line x1={x} y1={274} x2={x + 10 * PER_MPC} y2={274} stroke="currentColor" strokeWidth={2} />
      <text x={x} y={267} fontSize={11}>
        10 Mpc
      </text>
      <text x={x} y={289} fontSize={11}>
        {s("light_years")}
      </text>
    </g>
  );
}

/**
 * The field from above, home where it stands today, all distances from it as
 * they were at the look's time; every galaxy with the way it goes as home sees
 * it. A tap makes the galaxy nearest to it home.
 */
export function SkyView({ look, onHome }: { look: Look; onHome?: (home: number) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const id = useId();
  const drawn = useMemo(() => drawnOf(look), [look]);
  const home = FIELD[look.home];
  const pick = (event: MouseEvent<SVGSVGElement>) => {
    const at = svgPoint(event.currentTarget, event.clientX, event.clientY);
    if (!at || !onHome || at[0] > SCENE.field) return;
    const far = (d: Drawn) => Math.hypot(d.x - at[0], d.y - at[1]);
    const able = drawn.filter((d) => HOMES.includes(d.index));
    if (able.length > 0) onHome(able.reduce((best, d) => (far(d) < far(best) ? d : best)).index);
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.hubble.view_sky")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onHome ? "cursor-pointer" : ""}`}
      onClick={onHome ? pick : undefined}
    >
      <clipPath id={id}>
        <rect width={SCENE.field} height={SCENE.height} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width={SCENE.field} height={SCENE.height} className="fill-current" fillOpacity={0.05} />
        {drawn
          .filter((d) => d.index !== look.home)
          .map((d) => (
            <path
              key={d.index}
              d={arrowPath(d)}
              fill="none"
              stroke={hue(d.near ? NEAR_HUE : AWAY_HUE)}
              strokeWidth={1.4}
              strokeLinecap="round"
            />
          ))}
        <g className="fill-current">
          {drawn.map((d) => (
            <Disc key={d.index} galaxy={FIELD[d.index]} x={d.x} y={d.y} fill="currentColor" />
          ))}
        </g>
        <circle cx={toX(home.x)} cy={toY(home.y)} r={9} fill="none" stroke={hue(HOME_HUE)} strokeWidth={2.5} />
      </g>
      <Words look={look} />
    </svg>
  );
}

/** A chart's frame: its numbers and lines, distance to the right and speed up. */
interface Frame {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  base: number;
  mpc: number;
  low: number;
  high: number;
}

function scalesOf(f: Frame) {
  return {
    x: (mpc: number) => f.left + (mpc / f.mpc) * (f.right - f.left),
    y: (v: number) => f.base - ((v - f.low) / (f.high - f.low)) * (f.base - f.top),
  };
}

/** The straight line `v = slope·d` as far as the frame shows it. */
function LawLine({
  frame,
  slope,
  stroke,
  dashed = false,
}: {
  frame: Frame;
  slope: number;
  stroke: string;
  dashed?: boolean;
}) {
  const { x, y } = scalesOf(frame);
  const end = Math.min(frame.mpc, frame.high / slope);
  return (
    <line
      x1={x(0)}
      y1={y(0)}
      x2={x(end)}
      y2={y(end * slope)}
      stroke={stroke}
      strokeWidth={dashed ? 1.5 : 2.5}
      strokeDasharray={dashed ? "5 4" : undefined}
    />
  );
}

/** A chart's ticks and the names of its axes, the line of no speed drawn through. */
function Axes({ frame, mpc, speeds, digits }: { frame: Frame; mpc: number[]; speeds: number[]; digits: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { x, y } = scalesOf(frame);
  return (
    <g>
      {speeds.map((v) => (
        <g key={v}>
          <line
            x1={frame.left}
            y1={y(v)}
            x2={frame.right}
            y2={y(v)}
            stroke="currentColor"
            opacity={v === 0 ? 0.9 : 0.15}
          />
          <text x={frame.left - 5} y={y(v) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {formatNumber(v, 0, locale)}
          </text>
        </g>
      ))}
      <line x1={frame.left} y1={frame.top} x2={frame.left} y2={frame.base} stroke="currentColor" />
      {mpc.map((d) => (
        <text key={d} x={x(d)} y={frame.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(d, d === 0 ? 0 : digits, locale)}
        </text>
      ))}
      <text x={6} y={13} fontSize={11} className="fill-current">
        {t("experiments.hubble.chart.axis_speed")}
      </text>
      <text x={frame.right} y={frame.height - 7} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.hubble.chart.axis_distance")}
      </text>
    </g>
  );
}

const LAW: Frame = {
  width: 420,
  height: 236,
  left: 44,
  right: 410,
  top: 22,
  base: 198,
  mpc: REACH_MPC,
  low: -900,
  high: 3500,
};

/** Speed over distance for every galaxy within reach of home, and the line `v = H·d` of the moment. */
export function LawChart({ look, sky }: { look: Look; sky: readonly Seen[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y } = scalesOf(LAW);
  return (
    <svg
      viewBox={`0 0 ${LAW.width} ${LAW.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.hubble.view_law")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes frame={LAW} mpc={[0, 10, 20, 30]} speeds={[0, 1000, 2000, 3000]} digits={0} />
      <LawLine frame={LAW} slope={rate(look.h0, scale(look.h0, look.ago_gyr))} stroke={hue(HOME_HUE)} />
      {sky.map((s) => (
        <circle
          key={s.index}
          cx={x(s.d_mpc)}
          cy={y(s.v_km_s)}
          r={3}
          fill={hue(s.v_km_s < 0 ? NEAR_HUE : AWAY_HUE)}
          stroke="var(--bg-surface-2)"
          strokeWidth={0.6}
        />
      ))}
    </svg>
  );
}

const OLD: Frame = {
  width: 420,
  height: 260,
  left: 44,
  right: 410,
  top: 22,
  base: 222,
  mpc: 2.2,
  low: -300,
  high: 1200,
};

/** Hubble's 24 nebulae, the reader's line through them, and today's constant. */
export function NebulaeChart({ line }: { line: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, y } = scalesOf(OLD);
  return (
    <svg
      viewBox={`0 0 ${OLD.width} ${OLD.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.hubble.view_nebulae")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes frame={OLD} mpc={[0, 0.5, 1, 1.5, 2]} speeds={[0, 500, 1000]} digits={1} />
      <LawLine frame={OLD} slope={PLANCK} stroke="currentColor" dashed />
      <LawLine frame={OLD} slope={line} stroke={hue(HOME_HUE)} />
      {HUBBLES.map(([d, v], i) => (
        <circle key={i} cx={x(d)} cy={y(v)} r={3.6} fill={hue(v < 0 ? NEAR_HUE : AWAY_HUE)} />
      ))}
      <text x={x(2.2)} y={y(0) + 13} fontSize={11} textAnchor="end" className="fill-current" {...HALO}>
        {t("experiments.hubble.old.today")}
      </text>
    </svg>
  );
}

/** The trick's three prints: which galaxy the two pictures are laid on, and how old the earlier one is. */
const PRINTS = [264, 239, 312] as const;
const EARLIER_GYR = 3;
const PRINT = { width: 420, height: 158, side: 134, gap: 9, top: 20 } as const;
/** Mpc the print's half side shows. */
const PRINT_MPC = 18.5;

/**
 * The trick: the same two pictures of the field, one three thousand million
 * years older, laid so that one galaxy covers itself. Whichever it is, all the
 * others have moved straight away from it.
 */
export function TrickView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const shrunk = scale(PLANCK, EARLIER_GYR);
  const per = PRINT.side / (2 * PRINT_MPC);
  return (
    <svg
      viewBox={`0 0 ${PRINT.width} ${PRINT.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.hubble.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {PRINTS.map((print, k) => {
        const home = FIELD[print];
        const cx = (mpc: number) => k * (PRINT.side + PRINT.gap) + PRINT.side / 2 + mpc * per;
        const cy = (mpc: number) => PRINT.top + PRINT.side / 2 - mpc * per;
        return (
          <g key={print}>
            <text
              x={k * (PRINT.side + PRINT.gap) + PRINT.side / 2}
              y={14}
              fontSize={11}
              textAnchor="middle"
              className="fill-current"
            >
              {t("experiments.hubble.trick.on", { n: String(k + 1) })}
            </text>
            {HOMES.map((i) => {
              const g = FIELD[i];
              const [ox, oy] = [home.x + shrunk * (g.x - home.x), home.y + shrunk * (g.y - home.y)];
              return (
                <g key={i}>
                  <line x1={cx(ox)} y1={cy(oy)} x2={cx(g.x)} y2={cy(g.y)} stroke={hue(AWAY_HUE)} strokeWidth={1.4} />
                  <circle cx={cx(ox)} cy={cy(oy)} r={2} fill="var(--bg-surface-2)" stroke="currentColor" />
                  <circle cx={cx(g.x)} cy={cy(g.y)} r={2.4} className="fill-current" />
                </g>
              );
            })}
            <circle cx={cx(home.x)} cy={cy(home.y)} r={6} fill="none" stroke={hue(HOME_HUE)} strokeWidth={2} />
          </g>
        );
      })}
    </svg>
  );
}
