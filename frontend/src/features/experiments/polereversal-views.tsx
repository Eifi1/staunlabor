/**
 * The drawings of the page about the compass that turns round: `SeaView`, the sea floor at a ridge from above with the compass over it, and
 * `DiscsView`, Rikitake's two discs with the current's course and its reversals as stripes.
 *
 * Apart from `polereversal-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the play,
 * `polereversal-sections.tsx` the text below it. Every number drawn is the port's (`simulate/polereversal.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DURATION, north, stripes, type Course, type Setup } from "./simulate/polereversal";
import { STAGE, VIEW_FRAME } from "./stage";

const NORTH_HUE = 0;
const MARK_HUE = 3;
/** How pale the floor of the other polarity is drawn, in the hue of today's. */
const PALE = 0.2;

/** A compass from above: its red end up for north, down for south. */
function Compass({ cx, cy, r, up }: { cx: number; cy: number; r: number; up: boolean }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const tip = up ? -1 : 1;
  const long = r - 18;
  const half = (way: number) => `M${cx - 5},${cy} L${cx},${cy + way * long} L${cx + 5},${cy} Z`;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={1.5} />
      <text x={cx} y={cy - r + 14} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.polereversal.scene.n")}
      </text>
      <text x={cx} y={cy + r - 5} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.polereversal.scene.s")}
      </text>
      <path d={half(tip)} fill={hue(MARK_HUE)} />
      <path d={half(-tip)} fill="currentColor" fillOpacity={0.5} />
    </g>
  );
}

const SEA = { width: 364, height: 256, ridge: 182, half: 160, top: 112, foot: 208 } as const;

/** How many kilometres each side of the drawing shows: enough for all the floor of the page's time, in three steps. */
export function reachKm(rateMm: number): number {
  if (rateMm <= 30) return 90;
  return rateMm <= 60 ? 180 : 450;
}

/** The floor so many million years ago, both sides alike, the compass of that time over it; the ship only today. */
export function SeaView({ setup, ago }: { setup: Setup; ago: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const reach = reachKm(setup.rate_mm);
  const px = (km: number) => (SEA.half * km) / reach;
  const up = north(ago);
  const ship = SEA.ridge + px(Math.min(reach, setup.ship_km));
  const s = (key: string, values?: Record<string, string>) => t(`experiments.polereversal.scene.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${SEA.width} ${SEA.height}`}
      role="img"
      aria-label={t("experiments.polereversal.view_sea")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Compass cx={52} cy={52} r={40} up={up} />
      <text x={104} y={44} fontSize={15} className="fill-current">
        {ago === 0 ? s("today") : s("ago", { age: formatNumber(ago, 2, locale) })}
      </text>
      <text x={104} y={68} fontSize={13} className="fill-current">
        {s(up ? "north_now" : "south_now")}
      </text>
      {stripes(setup, ago).map((stripe) => (
        <g key={stripe.near_km} fill={hue(NORTH_HUE)} fillOpacity={stripe.north ? 0.85 : PALE} data-testid="stripe">
          {[SEA.ridge + px(stripe.near_km), SEA.ridge - px(stripe.far_km)].map((x) => (
            <rect key={x} x={x} y={SEA.top} width={px(stripe.far_km - stripe.near_km)} height={SEA.foot - SEA.top} />
          ))}
        </g>
      ))}
      <line x1={SEA.ridge} y1={SEA.top - 6} x2={SEA.ridge} y2={SEA.foot} stroke={hue(MARK_HUE)} strokeWidth={3} />
      <path d={`M${SEA.ridge - SEA.half},${SEA.foot} h${2 * SEA.half}`} stroke="currentColor" />
      {[-1, -0.5, 0, 0.5, 1].map((part) => (
        <g key={part}>
          <line
            x1={SEA.ridge + part * SEA.half}
            y1={SEA.foot}
            x2={SEA.ridge + part * SEA.half}
            y2={SEA.foot + 5}
            stroke="currentColor"
          />
          <text
            x={SEA.ridge + part * SEA.half}
            y={SEA.foot + 19}
            fontSize={13}
            textAnchor="middle"
            className="fill-current"
          >
            {formatNumber(Math.abs(part) * reach, 0, locale)}
          </text>
        </g>
      ))}
      <text x={SEA.ridge} y={SEA.foot + 38} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.polereversal.chart.km")}
      </text>
      {ago === 0 && (
        <g data-testid="ship">
          <line
            x1={ship}
            y1={SEA.top - 4}
            x2={ship}
            y2={SEA.foot}
            stroke="var(--bg-surface)"
            strokeWidth={4}
            strokeOpacity={0.9}
          />
          <line x1={ship} y1={SEA.top - 4} x2={ship} y2={SEA.foot} stroke="currentColor" strokeDasharray="4 3" />
          <path d={`M${ship - 13},${SEA.top - 13} h26 l-5,9 h-16 z`} fill="currentColor" />
          <path d={`M${ship - 4},${SEA.top - 14} v-7 h8 v7 z`} fill="currentColor" />
        </g>
      )}
    </svg>
  );
}

const DISCS = { width: 364, height: 354, left: 34, right: 350, top: 146, foot: 252, most: 9 } as const;
const MACHINE = { discs: [84, 280], y: 42, rx: 46, ry: 14, coil: 90 } as const;
/** The discs are drawn turning four times as slowly as they are reckoned, or they would blur. */
const SLOWED = 1 / 4;
const FIRST_STRIP = { top: 260, height: 14 };
const SECOND_STRIP = { top: 298, height: 14 };

/** A disc on its axle with a mark on its rim, and under it the coil that the other disc's current goes through. */
function Disc({ cx, angle, coil }: { cx: number; angle: number; coil: number }) {
  const hue = useChartHue();
  const { y, rx, ry } = MACHINE;
  const [mx, my] = [cx + rx * Math.cos(angle), y + ry * Math.sin(angle)];
  return (
    <g>
      <line x1={cx} y1={12} x2={cx} y2={MACHINE.coil + 14} stroke="currentColor" strokeWidth={3} />
      <ellipse cx={cx} cy={y} rx={rx} ry={ry} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={1.5} />
      <line x1={cx} y1={y} x2={mx} y2={my} stroke="currentColor" strokeWidth={2} />
      <circle cx={mx} cy={my} r={4} fill="currentColor" />
      <ellipse
        cx={cx}
        cy={MACHINE.coil}
        rx={40}
        ry={11}
        fill="none"
        stroke={hue(NORTH_HUE)}
        strokeOpacity={coil > 0 ? 0.9 : 0.35}
        strokeWidth={2 + Math.min(DISCS.most, Math.abs(coil))}
      />
    </g>
  );
}

/** The wire from a disc's rim to the other one's coil, with an arrow for the way the current goes. */
function Wire({ from, to, current }: { from: number; to: number; current: number }) {
  const way = Math.sign(to - from);
  const [x1, y1] = [from + way * 33, MACHINE.y + 10];
  const [x2, y2] = [to - way * 40, MACHINE.coil];
  const turn = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + (current > 0 ? 0 : 180);
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="currentColor" strokeWidth={1.5} />
      <path
        d="M7,0 L-5,-6 L-5,6 Z"
        transform={`translate(${x1 + 0.25 * (x2 - x1)},${y1 + 0.25 * (y2 - y1)}) rotate(${turn})`}
        fill="currentColor"
      />
    </g>
  );
}

/** A run's reversals as stripes, up to the moment shown. */
function Strip({
  flips,
  until,
  top,
  height,
}: {
  flips: readonly number[];
  until: number;
  top: number;
  height: number;
}) {
  const hue = useChartHue();
  const edges = [0, ...flips.filter((flip) => flip < until), until];
  const x = (time: number) => DISCS.left + ((DISCS.right - DISCS.left) * time) / DURATION;
  return (
    <g fill={hue(NORTH_HUE)}>
      {edges.slice(1).map((end, k) => (
        <rect
          key={edges[k]}
          x={x(edges[k])}
          y={top}
          width={x(end) - x(edges[k])}
          height={height}
          fillOpacity={k % 2 ? PALE : 0.85}
        />
      ))}
    </g>
  );
}

/** The machine at one moment, the first disc's current up to then, and its reversals above those of the nudged run. */
export function DiscsView({ setup, run, twin, at }: { setup: Setup; run: Course; twin: Course; at: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const last = run.first.length - 1;
  const now = Math.round(at * last);
  const x = (time: number) => DISCS.left + ((DISCS.right - DISCS.left) * time) / DURATION;
  const middle = (DISCS.top + DISCS.foot) / 2;
  const y = (current: number) => middle - ((DISCS.foot - DISCS.top) / 2 / DISCS.most) * current;
  const points = useMemo(
    () =>
      run.first.map((current, k) => {
        const across = DISCS.left + ((DISCS.right - DISCS.left) * k) / last;
        const high = middle - ((DISCS.foot - DISCS.top) / 2 / DISCS.most) * current;
        return `${across.toFixed(1)},${high.toFixed(1)}`;
      }),
    [run, last, middle],
  );
  const angles = useMemo(() => {
    const out = [0];
    for (const speed of run.speed.slice(1)) out.push(out[out.length - 1] + (SLOWED * speed * DURATION) / last);
    return out;
  }, [run, last]);
  const behind = (SLOWED * setup.apart * DURATION * now) / last;
  const [left, right] = MACHINE.discs;
  return (
    <svg
      viewBox={`0 0 ${DISCS.width} ${DISCS.height}`}
      role="img"
      aria-label={t("experiments.polereversal.view_discs")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Wire from={left} to={right} current={run.first[now]} />
      <Wire from={right} to={left} current={run.second[now]} />
      <Disc cx={left} angle={angles[now]} coil={run.second[now]} />
      <Disc cx={right} angle={angles[now] - behind} coil={run.first[now]} />
      <Compass cx={182} cy={32} r={29} up={run.first[now] > 0} />
      <text x={8} y={134} fontSize={13} className="fill-current">
        {t("experiments.polereversal.chart.current")}
      </text>
      {[-5, 0, 5].map((current) => (
        <g key={current}>
          <line
            x1={DISCS.left}
            y1={y(current)}
            x2={DISCS.right}
            y2={y(current)}
            stroke="currentColor"
            strokeOpacity={current ? 0.2 : 0.7}
          />
          <text x={DISCS.left - 6} y={y(current) + 4} fontSize={13} textAnchor="end" className="fill-current">
            {formatNumber(current, 0, locale)}
          </text>
        </g>
      ))}
      <polyline points={points.slice(0, now + 1).join(" ")} fill="none" stroke={hue(NORTH_HUE)} strokeWidth={1.3} />
      <Strip flips={run.flips} until={at * DURATION} {...FIRST_STRIP} />
      <text x={DISCS.left} y={292} fontSize={13} className="fill-current">
        {t("experiments.polereversal.chart.nudged")}
      </text>
      <Strip flips={twin.flips} until={at * DURATION} {...SECOND_STRIP} />
      {[0, 25, 50, 75, 100].map((time) => (
        <text key={time} x={x(time)} y={328} fontSize={13} textAnchor="middle" className="fill-current">
          {formatNumber(time, 0, locale)}
        </text>
      ))}
      <text x={x(50)} y={346} fontSize={13} textAnchor="middle" className="fill-current">
        {t("experiments.polereversal.chart.time")}
      </text>
    </svg>
  );
}
