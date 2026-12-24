/**
 * The drawings of what the little rotor at the back is for: `HelicopterView` (the helicopter
 * from above, its cabin turning), `BalanceView` (the two torques on the cabin and the two
 * rotors' power), `PushChart` (the push that holds the cabin over the mass, with what was
 * read in flight) and `LayoutsView` (three ways to be rid of the torque).
 *
 * Apart from `helicopter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `helicopter-sections.tsx` the text below it, and this
 * file the drawings. Every number drawn is the port's (`simulate/helicopter.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ARM_M,
  G_M_S2,
  holdN,
  MAIN,
  MEASURED,
  TAIL,
  type HelicopterFigures,
  type Setup,
  type Turn,
} from "./simulate/helicopter";
import { STAGE, VIEW_FRAME } from "./stage";

const ROTOR_HUE = 1;
const TAIL_HUE = 2;
const TURN_HUE = 3;
/** Letters over a line: a rim in the frame's own colour. */
const RIM = { stroke: "var(--bg-surface-2)", strokeWidth: 3, paintOrder: "stroke" } as const;
const DEG = 180 / Math.PI;
/** A pound in kilograms, for the readings. */
const POUND_KG = 0.45359237;

// ── from above ───────────────────────────────────────────────────────────────

/** The scene in its own units: the longest boom and its rotor's half still fit round the mast. */
const SCENE = { width: 480, height: 340, x: 240, y: 170, perM: 21.5 };
const ROTOR_R = MAIN.radius_m * SCENE.perM;
/** The tail's push as an arrow, units a newton. */
const PUSH_LONG = 0.05;
/** The cabin's turn as an arrow round it, degrees for each degree a second. */
const TURN_LONG = 0.4;
/** Slower than this, degrees a second, the cabin is drawn without a turn. */
const STILL = 0.5;

/** A point `r` from the middle, `deg` clockwise from straight up. */
const at = (r: number, deg: number): readonly [number, number] => [r * Math.sin(deg / DEG), -r * Math.cos(deg / DEG)];
const xy = (r: number, deg: number) =>
  at(r, deg)
    .map((v) => v.toFixed(1))
    .join(",");

/** An arrow along a circle, from `from` over `sweep` degrees, clockwise if positive. */
function RoundArrow({ r, from, sweep, colour }: { r: number; from: number; sweep: number; colour: string }) {
  const way = Math.sign(sweep);
  const end = from + sweep;
  const head = (9 / r) * DEG * way;
  return (
    <g>
      <path
        d={`M${xy(r, from)} A${r},${r} 0 ${Math.abs(sweep) > 180 ? 1 : 0} ${way > 0 ? 1 : 0} ${xy(r, end)}`}
        fill="none"
        stroke={colour}
        strokeWidth={3}
      />
      <path d={`M${xy(r - 6, end)} L${xy(r, end + head)} L${xy(r + 6, end)} Z`} fill={colour} />
    </g>
  );
}

/** Blades round the mast, `count` of them, turned by `deg`. */
function Blades({ count, deg, colour, r = ROTOR_R }: { count: number; deg: number; colour: string; r?: number }) {
  return (
    <g transform={`rotate(${deg.toFixed(1)})`} stroke={colour} strokeWidth={4} strokeLinecap="round">
      {Array.from({ length: count }, (_, k) => {
        const [x, y] = at(r, (360 / count) * k);
        return <line key={k} x1={0} y1={0} x2={x.toFixed(1)} y2={y.toFixed(1)} />;
      })}
    </g>
  );
}

/** The cabin with its boom, the nose up, and the tail rotor with its push where there is one. */
function Cabin({ setup }: { setup: Setup }) {
  const hue = useChartHue();
  const arm = setup.arm_m * SCENE.perM;
  const half = TAIL.radius_m * SCENE.perM;
  const runs = setup.layout === "tail";
  const push = setup.push_n * PUSH_LONG;
  return (
    <g>
      <path d={`M-5,20 L-2.5,${arm} H2.5 L5,20 Z`} className="fill-current" fillOpacity={0.75} />
      <rect x={-14} y={arm - 14} width={28} height={5} className="fill-current" fillOpacity={0.75} />
      <ellipse rx={16} ry={31} cy={-6} className="fill-surface" stroke="currentColor" strokeWidth={2} />
      <path d="M-13,-17 Q0,-46 13,-17 Q0,-24 -13,-17 Z" fill={hue(TURN_HUE)} fillOpacity={0.7} />
      {setup.layout !== "pair" && (
        <line
          x1={-6}
          x2={-6}
          y1={arm - half}
          y2={arm + half}
          stroke={runs ? hue(TAIL_HUE) : "currentColor"}
          strokeWidth={4}
          strokeLinecap="round"
        />
      )}
      {runs && push > 1 && (
        <g fill={hue(TAIL_HUE)} stroke={hue(TAIL_HUE)}>
          <line x1={5} x2={5 + push} y1={arm} y2={arm} strokeWidth={3} />
          <path d={`M${5 + push},${arm - 6} l9,6 l-9,6 Z`} stroke="none" />
        </g>
      )}
    </g>
  );
}

/**
 * The helicopter from above, its rotor turning to the left. The cabin stands at `turn.angle_rad`;
 * an arrow round it is as long as it turns fast. `rotor` is how far the blades have come, in the
 * picture's own slow time.
 */
export function HelicopterView({ setup, turn, rotor }: { setup: Setup; turn: Turn; rotor: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.helicopter.scene.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const rate = turn.rate_rad_s * DEG;
  const heading = (turn.angle_rad * DEG) % 360;
  const pair = setup.layout === "pair";
  const turning = Math.abs(rate) >= STILL;
  const cabin = () => {
    if (!turning) return w("still");
    return w(rate > 0 ? "right" : "left", { rate: n(Math.abs(rate), 0) });
  };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.helicopter.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g transform={`translate(${SCENE.x} ${SCENE.y})`}>
        <circle r={ROTOR_R} fill={hue(ROTOR_HUE)} fillOpacity={0.1} stroke={hue(ROTOR_HUE)} strokeOpacity={0.4} />
        <g transform={`rotate(${heading.toFixed(2)})`} data-heading={heading.toFixed(1)}>
          <Cabin setup={setup} />
        </g>
        <Blades count={pair ? 2 : 4} deg={-rotor * DEG} colour={hue(ROTOR_HUE)} />
        {pair && <Blades count={2} deg={rotor * DEG + 45} colour={hue(TAIL_HUE)} />}
        <circle r={5} className="fill-current" />
        <RoundArrow r={ROTOR_R + 10} from={-35} sweep={-45} colour={hue(ROTOR_HUE)} />
        {pair && <RoundArrow r={ROTOR_R + 10} from={35} sweep={45} colour={hue(TAIL_HUE)} />}
        {turning && (
          <RoundArrow
            r={ROTOR_R + 38}
            from={heading}
            sweep={Math.max(-170, Math.min(170, rate * TURN_LONG))}
            colour={hue(TURN_HUE)}
          />
        )}
      </g>
      <g fontSize={13} className="fill-current" {...RIM}>
        <text x={10} y={20}>
          {w(setup.drive === "engine" ? "engine" : "no_engine")}
        </text>
        <text x={SCENE.width - 10} y={20} textAnchor="end">
          {cabin()}
        </text>
        {setup.layout === "tail" && (
          <text x={10} y={SCENE.height - 10}>
            {w("push", { push: n(setup.push_n, 0) })}
          </text>
        )}
        <text x={SCENE.width - 10} y={SCENE.height - 10} textAnchor="end">
          {w("turns", { turns: n(Math.abs(turn.angle_rad) / (2 * Math.PI), 1) })}
        </text>
      </g>
    </svg>
  );
}

// ── the balance ──────────────────────────────────────────────────────────────

/** The bars in their own units; the torques' half is at least 4000 N·m wide, the power's whole 220 kW. */
const BARS = { width: 480, height: 136, left: 12, right: 468, middle: 240, bar: 16, torque: 28, power: 92 };
const LEAST_NM = 4000;
const WHOLE_W = 220_000;

/** A patch of colour and what the bar of that colour says, at the left or the right end of a row. */
function Entry({ side, y, fill, text }: { side: "left" | "right"; y: number; fill: string; text: string }) {
  const right = side === "right";
  return (
    <g fontSize={12} className="fill-current">
      <rect x={right ? BARS.right - 10 : BARS.left} y={y - 9} width={10} height={10} fill={fill} />
      <text x={right ? BARS.right - 16 : BARS.left + 16} y={y} textAnchor={right ? "end" : "start"}>
        {text}
      </text>
    </g>
  );
}

/** What turns the cabin to the right and what turns it back, and what the two rotors take of the engine. */
export function BalanceView({ shown }: { shown: HelicopterFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.helicopter.balance.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const { left, right, middle, bar, torque, power } = BARS;
  const perNm = (right - middle) / Math.max(LEAST_NM, shown.torque_nm, shown.back_nm);
  const perW = (right - left) / WHOLE_W;
  const [rotor, tail] = [hue(ROTOR_HUE), hue(TAIL_HUE)];
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.helicopter.view_balance")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={12} fontWeight={600} className="fill-current">
        <text x={middle} y={torque - 8} textAnchor="middle">
          {w("torque")}
        </text>
        <text x={middle} y={power - 8} textAnchor="middle">
          {w("power")}
        </text>
      </g>
      <rect x={middle} y={torque} width={shown.torque_nm * perNm} height={bar} fill={rotor} />
      <rect x={middle - shown.back_nm * perNm} y={torque} width={shown.back_nm * perNm} height={bar} fill={tail} />
      <line x1={middle} x2={middle} y1={torque - 3} y2={torque + bar + 3} stroke="currentColor" strokeWidth={2} />
      <Entry side="left" y={torque + bar + 15} fill={tail} text={w("back", { nm: n(shown.back_nm, 0) })} />
      <Entry side="right" y={torque + bar + 15} fill={rotor} text={w("turns", { nm: n(shown.torque_nm, 0) })} />
      <rect x={left} y={power} width={right - left} height={bar} className="fill-current" fillOpacity={0.12} />
      <rect x={left} y={power} width={shown.main_w * perW} height={bar} fill={rotor} />
      <rect x={left + shown.main_w * perW} y={power} width={shown.tail_w * perW} height={bar} fill={tail} />
      <Entry side="left" y={power + bar + 17} fill={rotor} text={w("lift", { kw: n(shown.main_w / 1000, 0) })} />
      <Entry side="right" y={power + bar + 17} fill={tail} text={w("tail", { kw: n(shown.tail_w / 1000, 0) })} />
    </svg>
  );
}

// ── the push over the mass ───────────────────────────────────────────────────

const CHART = { width: 440, height: 250, left: 44, right: 424, top: 26, base: 204, most: 800 };
const MASSES = { from: 600, to: 1300 };

/** The push at the tail that holds the cabin, over the mass, and as rings the four readings in free hover. */
export function PushChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.helicopter.chart.${key}`);
  const { left, right, top, base, most } = CHART;
  const x = (kg: number) => left + ((kg - MASSES.from) / (MASSES.to - MASSES.from)) * (right - left);
  const y = (push: number) => base - (push / most) * (base - top);
  const line = Array.from({ length: 36 }, (_, k) => 600 + 20 * k)
    .map((kg) => `${x(kg).toFixed(1)},${y(holdN(kg, ARM_M)).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.helicopter.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[200, 400, 600, 800].map((push) => (
        <line key={push} x1={left} x2={right} y1={y(push)} y2={y(push)} stroke="currentColor" strokeOpacity={0.2} />
      ))}
      <polyline points={line} fill="none" stroke={hue(TAIL_HUE)} strokeWidth={2.6} />
      {MEASURED.map(([thrust, , push]) => (
        <circle
          key={thrust}
          cx={x(thrust * POUND_KG)}
          cy={y(push * POUND_KG * G_M_S2)}
          r={4.5}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
        />
      ))}
      <path d={`M${left},${top} V${base} H${right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={6} y={14}>
          {c("up")}
        </text>
        <text x={right} y={base + 34} textAnchor="end">
          {c("along")}
        </text>
        {[0, 200, 400, 600, 800].map((push) => (
          <text key={push} x={left - 5} y={y(push) + 4} textAnchor="end">
            {formatNumber(push, 0, locale)}
          </text>
        ))}
        {[600, 800, 1000, 1200].map((kg) => (
          <text key={kg} x={x(kg)} y={base + 15} textAnchor="middle">
            {formatNumber(kg, 0, locale)}
          </text>
        ))}
        <circle cx={left + 16} cy={top + 12} r={4.5} fill="none" stroke="currentColor" strokeWidth={1.8} />
        <text x={left + 27} y={top + 16} {...RIM}>
          {c("read")}
        </text>
      </g>
    </svg>
  );
}

// ── three ways ───────────────────────────────────────────────────────────────

const WAYS = { width: 480, height: 206, y: 92, apart: 156, first: 84, r: 46 };

/** Three helicopters from above: one rotor and a tail rotor, two on one mast, one before the other. */
export function LayoutsView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { r } = WAYS;
  const [one, other] = [hue(ROTOR_HUE), hue(TAIL_HUE)];
  const disc = (cy: number, colour: string, radius: number) => (
    <circle cy={cy} r={radius} fill={colour} fillOpacity={0.12} stroke={colour} strokeOpacity={0.5} />
  );
  const body = <ellipse rx={9} ry={20} className="fill-surface" stroke="currentColor" strokeWidth={2} />;
  const ways = [
    {
      key: "tail",
      drawing: (
        <g>
          {disc(0, one, r)}
          <path d="M-3,14 L-1.5,58 H1.5 L3,14 Z" className="fill-current" />
          {body}
          <line x1={-5} x2={-5} y1={51} y2={65} stroke={other} strokeWidth={3} />
          <path d="M3,58 h14" stroke={other} strokeWidth={3} />
          <path d="M16,52 l9,6 l-9,6 Z" fill={other} />
          <RoundArrow r={r - 9} from={40} sweep={-90} colour={one} />
        </g>
      ),
    },
    {
      key: "mast",
      drawing: (
        <g>
          {disc(0, one, r)}
          {body}
          <RoundArrow r={r - 9} from={40} sweep={-90} colour={one} />
          <RoundArrow r={r + 8} from={-40} sweep={80} colour={other} />
        </g>
      ),
    },
    {
      key: "tandem",
      drawing: (
        <g>
          {disc(-33, one, r - 8)}
          {disc(33, other, r - 8)}
          <ellipse rx={10} ry={44} className="fill-surface" stroke="currentColor" strokeWidth={2} />
          <g transform="translate(0 -33)">
            <RoundArrow r={r - 17} from={40} sweep={-90} colour={one} />
          </g>
          <g transform="translate(0 33)">
            <RoundArrow r={r - 17} from={140} sweep={90} colour={other} />
          </g>
        </g>
      ),
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${WAYS.width} ${WAYS.height}`}
      role="img"
      aria-label={t("experiments.helicopter.view_ways")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ways.map(({ key, drawing }, k) => (
        <g key={key} transform={`translate(${WAYS.first + k * WAYS.apart} 0)`}>
          <g transform={`translate(0 ${WAYS.y})`}>{drawing}</g>
          <text y={WAYS.height - 14} textAnchor="middle" fontSize={12} className="fill-current">
            {t(`experiments.helicopter.ways.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
