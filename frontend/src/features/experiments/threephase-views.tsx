/**
 * The drawings of the page "Three wires instead of six": `WiresView`, `CurvesView`, `ChainView`.
 *
 * Apart from `threephase-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page
 * holds the state and the play, `threephase-sections.tsx` the text below it, and this file the drawings.
 * Every number drawn is the port's (`simulate/threephase.ts`).
 */

import { memo, useMemo, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  figures,
  moment,
  phasors,
  PHASE_V,
  type Arrow,
  type Moment,
  type Setup,
  type ThreephaseFigures,
} from "./simulate/threephase";
import { STAGE, VIEW_FRAME } from "./stage";

/** A lit window, warm in both appearances. */
const LIT = "#facc15";
const PHASES = [0, 1, 2] as const;

const useNumber = () => {
  const locale = useLocale();
  return (v: number, digits = 0) => formatNumber(v, digits, locale);
};

/** Words in a drawing, in its ink; 12 units are 10 px on a phone. */
function Words({
  x,
  y,
  children,
  anchor = "start",
  size = 12,
}: {
  x: number;
  y: number;
  children: ReactNode;
  anchor?: "start" | "middle" | "end";
  size?: number;
}) {
  return (
    <text x={x} y={y} fontSize={size} textAnchor={anchor} className="fill-current">
      {children}
    </text>
  );
}

/** The scene: the transformer's windings at the left, the houses at the right, the wires between them. */
const SCENE = { width: 400, height: 292 };
const ROWS = [52, 122, 192] as const;
const X = { back: 24, coil: 40, wire: 70, amperes: 78, arrow: 190, house: 290, wall: 326, bus: 334, volts: 342 };
/** How far under its wire a way back of its own runs, and where the shared one does. */
const OWN_BACK = 24;
const SHARED_Y = 262;
/** The longest arrow. */
const REACH = 70;

/** A current's arrow on its wire: its way and how strong it is now. Nothing that would not show is drawn. */
function CurrentArrow({ y, long, colour, name }: { y: number; long: number; colour: string; name?: string }) {
  if (Math.abs(long) < 1.5) return null;
  const tip = X.arrow + long;
  const head = Math.min(11, Math.abs(long)) * Math.sign(long);
  return (
    <g data-testid={name}>
      <line x1={X.arrow} y1={y} x2={tip - head} y2={y} stroke={colour} strokeWidth={6} />
      <path d={`M${tip.toFixed(1)},${y} l${(-head).toFixed(1)},-7 v14 Z`} fill={colour} />
    </g>
  );
}

/** One house, its windows as bright as the power that reaches it. */
function House({ y, light, colour }: { y: number; light: number; colour: string }) {
  const { house, wall } = X;
  return (
    <>
      <path
        d={`M${house - 4},${y - 10} L${(house + wall) / 2},${y - 27} L${wall + 4},${y - 10} Z`}
        fill={colour}
        fillOpacity={0.85}
      />
      <rect x={house} y={y - 10} width={wall - house} height={27} fill="none" stroke={colour} strokeWidth={2} />
      {[house + 6, house + 21].map((x) => (
        <rect key={x} x={x} y={y - 4} width={9} height={11} fill={LIT} fillOpacity={light} stroke="currentColor" />
      ))}
    </>
  );
}

/** What joins the three ways back: a bus at either end, and the shared wire between them where there is one. */
function SharedBack({ setup, long, amperes }: { setup: Setup; long: number; amperes: string }) {
  const { t } = useTranslation();
  const there = setup.wires === "four";
  const foot = there ? SHARED_Y : ROWS[2];
  return (
    <>
      {[X.back, X.bus].map((x) => (
        <g key={x} stroke="currentColor" strokeWidth={2.5}>
          <line x1={x} y1={ROWS[0]} x2={x} y2={foot} />
          {ROWS.map((y) => (
            <line key={y} x1={x} y1={y} x2={x === X.back ? X.coil : X.wall} y2={y} />
          ))}
        </g>
      ))}
      {there ? (
        <g data-testid="shared">
          <line x1={X.back} y1={SHARED_Y} x2={X.bus} y2={SHARED_Y} stroke="currentColor" strokeWidth={2.5} />
          <CurrentArrow y={SHARED_Y} long={long} colour="currentColor" name="shared-arrow" />
          <Words x={X.back + 6} y={SHARED_Y + 20}>
            {amperes}
          </Words>
          <Words x={X.bus} y={SHARED_Y + 20} anchor="end">
            {t("experiments.threephase.scene.shared")}
          </Words>
        </g>
      ) : (
        <Words x={(X.back + X.bus) / 2} y={SHARED_Y} anchor="middle">
          {t("experiments.threephase.scene.no_back")}
        </Words>
      )}
    </>
  );
}

/** The wires from the transformer to the three houses, every current as an arrow on its wire. */
export function WiresView({ setup, cycles }: { setup: Setup; cycles: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const n = useNumber();
  const shown = useMemo(() => figures(setup), [setup]);
  const now = moment(setup, cycles);
  const scale = REACH / Math.max(1e-6, Math.SQRT2 * Math.max(...shown.currents));
  const drawn = [setup.a_kw, setup.b_kw, setup.c_kw];
  const six = setup.wires === "six";
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.threephase.view_wires")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Words x={10} y={17}>
        {t("experiments.threephase.scene.transformer")}
      </Words>
      <Words x={390} y={17} anchor="end">
        {t("experiments.threephase.scene.houses")}
      </Words>
      {!six && <SharedBack setup={setup} long={-scale * now.total} amperes={`${n(shown.sum_a, 1)} A`} />}
      {PHASES.map((k) => {
        const y = ROWS[k];
        const low = y + OWN_BACK;
        return (
          <g key={k}>
            {six && (
              <>
                <path
                  data-testid={`back-${k + 1}`}
                  d={`M${X.wall},${y} H${X.bus} V${low} H${X.back} V${y} H${X.coil}`}
                  fill="none"
                  stroke={hue(k)}
                  strokeWidth={2}
                  strokeDasharray="6 3"
                />
                <CurrentArrow y={low} long={-scale * now.currents[k]} colour={hue(k)} />
              </>
            )}
            <path
              d={`M${X.coil},${y} q5,-14 10,0 q5,-14 10,0 q5,-14 10,0`}
              fill="none"
              stroke={hue(k)}
              strokeWidth={3}
            />
            <line x1={X.wire} y1={y} x2={X.house} y2={y} stroke={hue(k)} strokeWidth={2.5} />
            <CurrentArrow y={y} long={scale * now.currents[k]} colour={hue(k)} name={`arrow-${k + 1}`} />
            <House
              y={y}
              light={drawn[k] > 0 ? Math.min(1, 0.7 * (shown.volts[k] / PHASE_V) ** 2) : 0}
              colour={hue(k)}
            />
            <Words x={X.amperes} y={y - 9}>{`${n(shown.currents[k], 1)} A`}</Words>
            <Words x={X.volts} y={y + 5} size={14}>{`${n(shown.volts[k])} V`}</Words>
          </g>
        );
      })}
    </svg>
  );
}

/** One cycle: the currents above, the power of the three houses under them. */
const CHART = { width: 400, height: 250, left: 40, right: 386 };
const UPPER = { title: 15, top: 24, base: 128 };
const LOWER = { title: 152, top: 162, base: 222 };
const POINTS = 72;
const STEPS = [100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1] as const;
/** The largest round step that still fits under `most`. */
const stepUnder = (most: number) => STEPS.find((s) => s <= most) ?? 1;

/** A level across the chart with its number. */
function Level({ y, value, faint = false }: { y: number; value: string; faint?: boolean }) {
  return (
    <>
      <line x1={CHART.left} y1={y} x2={CHART.right} y2={y} stroke="currentColor" strokeOpacity={faint ? 0.2 : 0.6} />
      <Words x={CHART.left - 5} y={y + 4} anchor="end">
        {value}
      </Words>
    </>
  );
}

/** The three currents and their sum over a cycle, the power under them, and where in the cycle it is now. */
export function CurvesView({ setup, cycles }: { setup: Setup; cycles: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const n = useNumber();
  const shown = useMemo(() => figures(setup), [setup]);
  const run = useMemo(() => Array.from({ length: POINTS + 1 }, (_, i) => moment(setup, i / POINTS)), [setup]);
  const { left, right } = CHART;
  const amperes = Math.SQRT2 * Math.max(...shown.currents) || 1;
  const watts = shown.mean_w + shown.swing_w || 1000;
  const middle = (UPPER.top + UPPER.base) / 2;
  const x = (cycle: number) => left + cycle * (right - left);
  const yA = (a: number) => middle - (a / (1.05 * amperes)) * (UPPER.base - middle);
  const yW = (w: number) => LOWER.base - (w / (1.1 * watts)) * (LOWER.base - LOWER.top);
  const curve = (value: (m: Moment) => number) =>
    run.map((m, i) => `${x(i / POINTS).toFixed(1)},${value(m).toFixed(1)}`).join(" ");
  const [stepA, stepKw] = [stepUnder(amperes), stepUnder(watts / 1000)];
  const digits = (step: number) => (step < 1 ? 1 : 0);
  const at = x(cycles % 1);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.threephase.view_curves")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Words x={8} y={UPPER.title}>
        {t("experiments.threephase.chart.currents")}
      </Words>
      <Level y={yA(stepA)} value={n(stepA, digits(stepA))} faint />
      <Level y={middle} value={n(0)} />
      <Level y={yA(-stepA)} value={n(-stepA, digits(stepA))} faint />
      {PHASES.map((k) => (
        <polyline key={k} points={curve((m) => yA(m.currents[k]))} fill="none" stroke={hue(k)} strokeWidth={2.2} />
      ))}
      <polyline
        data-testid="sum"
        points={curve((m) => yA(m.total))}
        fill="none"
        stroke="currentColor"
        strokeWidth={4}
        strokeOpacity={0.8}
      />
      <Words x={8} y={LOWER.title}>
        {t("experiments.threephase.chart.power")}
      </Words>
      <Level y={yW(1000 * stepKw)} value={n(stepKw, digits(stepKw))} faint />
      <Level y={LOWER.base} value={n(0)} />
      <polyline points={curve((m) => yW(m.power_w))} fill="none" stroke="currentColor" strokeWidth={3} />
      <line x1={at} y1={UPPER.top} x2={at} y2={UPPER.base} stroke="currentColor" strokeDasharray="3 3" />
      <line x1={at} y1={LOWER.top} x2={at} y2={LOWER.base} stroke="currentColor" strokeDasharray="3 3" />
      <Words x={left} y={LOWER.base + 17}>
        {n(0)}
      </Words>
      <Words x={x(0.5)} y={LOWER.base + 17} anchor="middle">
        {n(10)}
      </Words>
      <Words x={right} y={LOWER.base + 17} anchor="end">{`${n(20)} ms`}</Words>
    </svg>
  );
}

const CHAIN = { width: 340, height: 262, left: 64, right: 276, top: 30, base: 232 };
/** A shorter arrow keeps its number to itself: it would lie on its neighbours'. */
const LABELLED = 24;

interface ChainLink {
  from: Arrow;
  to: Arrow;
  label: string;
  gap?: boolean;
}

const lengthOf = ({ from, to }: ChainLink) => Math.hypot(to[0] - from[0], to[1] - from[1]);

/** An arrow's number, at its left, which is outside as the chain goes round; `left` is where its room begins. */
function numberOf(link: ChainLink) {
  const { from, to, label } = link;
  const long = lengthOf(link);
  const side = [(to[1] - from[1]) / long, (from[0] - to[0]) / long];
  const x = (from[0] + to[0]) / 2 + 11 * side[0];
  const y = (from[1] + to[1]) / 2 + 13 * side[1] + 4;
  const wide = 7 * label.length;
  if (side[0] > 0.3) return { label, x, y, wide, left: x, anchor: "start" as const };
  if (side[0] < -0.3) return { label, x, y, wide, left: x - wide, anchor: "end" as const };
  return { label, x, y, wide, left: x - wide / 2, anchor: "middle" as const };
}

/** The numbers there is room for, the longest arrows' first: one that would lie on another is left out. */
function numbersOf(links: ChainLink[]) {
  const longest = links.filter((link) => lengthOf(link) >= LABELLED).sort((a, b) => lengthOf(b) - lengthOf(a));
  return longest.map(numberOf).reduce<ReturnType<typeof numberOf>[]>((placed, next) => {
    const free = placed.every(
      ({ left, wide, y }) => next.left >= left + wide || left >= next.left + next.wide || Math.abs(next.y - y) >= 13,
    );
    return free ? [...placed, next] : placed;
  }, []);
}

/** An arrow of the chain, or the dashed one that closes it. */
function ChainArrow({ link, colour }: { link: ChainLink; colour: string }) {
  const { from, to, gap = false } = link;
  const long = lengthOf(link);
  if (long < 2) return null;
  const [ux, uy] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long];
  const head = Math.min(12, long);
  const base = [to[0] - head * ux, to[1] - head * uy];
  const [wx, wy] = [5 * uy, -5 * ux];
  return (
    <g data-testid={gap ? "gap" : undefined}>
      <line
        x1={from[0]}
        y1={from[1]}
        x2={base[0]}
        y2={base[1]}
        stroke={colour}
        strokeWidth={gap ? 2.5 : 4}
        strokeDasharray={gap ? "5 4" : undefined}
      />
      <path
        d={`M${to[0]},${to[1]} L${base[0] + wx},${base[1] + wy} L${base[0] - wx},${base[1] - wy} Z`}
        fill={colour}
      />
    </g>
  );
}

/** The currents as arrows, each begun where the last one ended, on the drawing; and what closes the round. */
function chainOf(setup: Setup, shown: ThreephaseFigures, label: (a: number) => string): ChainLink[] {
  // A lag turns an arrow to the right: along is up, across is left.
  const steps = phasors(setup).currents.map(([along, across]): Arrow => [-across, -along]);
  const points = steps.reduce<Arrow[]>(
    (all, [dx, dy]) => {
      const [x, y] = all[all.length - 1];
      return [...all, [x + dx, y + dy]];
    },
    [[0, 0]],
  );
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const { left, right, top, base } = CHAIN;
  const scale = Math.min((right - left) / Math.max(1e-6, x1 - x0), (base - top) / Math.max(1e-6, y1 - y0));
  const placed = points.map(([x, y]): Arrow => [
    (left + right) / 2 + scale * (x - (x0 + x1) / 2),
    (top + base) / 2 + scale * (y - (y0 + y1) / 2),
  ]);
  const links = PHASES.map((k): ChainLink => ({ from: placed[k], to: placed[k + 1], label: label(shown.currents[k]) }));
  if (shown.sum_a < 1e-6) return links;
  return [...links, { from: placed[3], to: placed[0], label: label(shown.sum_a), gap: true }];
}

/** The three currents as arrows end to end: alike they close a triangle; the dashed one is what is missing. */
export const ChainView = memo(function ChainView({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const n = useNumber();
  const shown = useMemo(() => figures(setup), [setup]);
  const flows = Math.max(...shown.currents) > 1e-6;
  const links = flows ? chainOf(setup, shown, (a) => `${n(a, 1)} A`) : [];
  return (
    <svg
      viewBox={`0 0 ${CHAIN.width} ${CHAIN.height}`}
      role="img"
      aria-label={t("experiments.threephase.view_chain")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {flows ? (
        <>
          {links.map((link, k) => (
            <ChainArrow key={k} link={link} colour={link.gap ? "currentColor" : hue(k)} />
          ))}
          {numbersOf(links).map(({ label, x, y, anchor }) => (
            <Words key={`${x},${y}`} x={x} y={y} anchor={anchor} size={13}>
              {label}
            </Words>
          ))}
        </>
      ) : (
        <Words x={CHAIN.width / 2} y={CHAIN.height / 2} anchor="middle">
          {t("experiments.threephase.chart.nothing")}
        </Words>
      )}
    </svg>
  );
});
