/**
 * The drawings of the chair's page: `StandupView`, `CentreChart`, `JointChart`. The page (`standup-page.tsx`) holds the
 * state and the play, `standup-sections.tsx` the text below it. Every place and number drawn is the port's
 * (`simulate/standup.ts`); only the tipping over the toes is drawn by hand, and the caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ANKLE_HEIGHT_M,
  ANKLE_M,
  figures,
  FOOT_M,
  LEAN_DEG,
  posture,
  type Posture,
  type Setup,
} from "./simulate/standup";
import { STAGE, VIEW_FRAME } from "./stage";

const CENTRE_HUE = 4;
const FEET_HUE = 1;
const HIP_HUE = 2;

/** The scene in its own units: where the heels stand, the floor, and the units a metre. */
const SCENE = { width: 560, height: 366, heel: 250, floor: 322, metre: 168 } as const;
/** The figure's drawn measures, m: the trunk to the shoulders, to the head's middle, the head's radius, the arm. */
const BODY = { shoulder: 0.49, head: 0.717, r: 0.105, upper: 0.27, lower: 0.22 } as const;
/** The chair: its seat before and behind the seated hip, and its back above the seat, m. */
const CHAIR = { front: 0.14, back: 0.13, high: 0.5 } as const;

const px = (m: number) => SCENE.heel + m * SCENE.metre;
const py = (m: number) => SCENE.floor - m * SCENE.metre;
const at = ([x, z]: readonly [number, number]) => `${px(x).toFixed(1)},${py(z).toFixed(1)}`;

/** The chair where the figure sat down, its back upright behind the straight back. */
function Chair({ seat, hip }: { seat: number; hip: number }) {
  const [front, back] = [hip + CHAIR.front, hip - CHAIR.back];
  return (
    <g stroke="currentColor" strokeOpacity={0.55} strokeWidth={5} strokeLinecap="round">
      <line x1={px(back)} y1={py(seat) + 3} x2={px(front)} y2={py(seat) + 3} />
      <line x1={px(back)} y1={py(seat + CHAIR.high)} x2={px(back)} y2={SCENE.floor - 3} />
      <line x1={px(front)} y1={py(seat) + 3} x2={px(front)} y2={SCENE.floor - 3} />
    </g>
  );
}

/** The person from the side: foot, shank, thigh, trunk, head and an arm, stretched out where it holds the load. */
function Person({ setup, pose }: { setup: Setup; pose: Posture }) {
  const lean = (pose.lean_deg * Math.PI) / 180;
  const along = (m: number): [number, number] => [pose.hip[0] + m * Math.sin(lean), pose.hip[1] + m * Math.cos(lean)];
  const shoulder = along(BODY.shoulder);
  const head = along(BODY.head);
  const elbow: [number, number] = [shoulder[0] + 0.05, shoulder[1] - BODY.upper];
  const hand: [number, number] = [elbow[0] + BODY.lower * 0.8, elbow[1] - BODY.lower * 0.6];
  const holds = setup.load_kg > 0 && setup.load_at === "hands";
  return (
    <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <polyline
        points={`${at([0.03, 0.03])} ${at([ANKLE_M, ANKLE_HEIGHT_M])} ${at([FOOT_M - 0.03, 0.03])}`}
        strokeWidth={9}
      />
      <polyline points={`${at([ANKLE_M, ANKLE_HEIGHT_M])} ${at(pose.knee)} ${at(pose.hip)}`} strokeWidth={15} />
      <polyline points={`${at(pose.hip)} ${at(shoulder)}`} strokeWidth={21} />
      <circle cx={px(head[0])} cy={py(head[1])} r={BODY.r * SCENE.metre} fill="currentColor" stroke="none" />
      <polyline
        points={holds ? `${at(shoulder)} ${at(pose.load)}` : `${at(shoulder)} ${at(elbow)} ${at(hand)}`}
        stroke="var(--bg-surface-2)"
        strokeWidth={11}
      />
      <polyline
        points={holds ? `${at(shoulder)} ${at(pose.load)}` : `${at(shoulder)} ${at(elbow)} ${at(hand)}`}
        strokeWidth={7}
      />
    </g>
  );
}

/** The pack on the back, leaning with it, or the thing in the hands. */
function Load({ setup, pose }: { setup: Setup; pose: Posture }) {
  const hue = useChartHue();
  if (setup.load_kg === 0) return null;
  const [w, h] = setup.load_at === "back" ? [40, 58] : [28, 28];
  const [x, y] = [px(pose.load[0]), py(pose.load[1])];
  return (
    <rect
      x={x - w / 2}
      y={y - h / 2}
      width={w}
      height={h}
      rx={5}
      fill={hue(HIP_HUE)}
      stroke="var(--bg-surface-2)"
      transform={setup.load_at === "back" ? `rotate(${pose.lean_deg.toFixed(1)},${x},${y})` : undefined}
    />
  );
}

/** The centre of mass with its plumb line, and, with a swing, how far it is carried on. */
function Centre({ centre, carried }: { centre: Posture["centre"]; carried: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const color = hue(CENTRE_HUE);
  const [x, y] = [px(centre[0]), py(centre[1])];
  const to = px(centre[0] + carried);
  const low = SCENE.floor + 24;
  return (
    <g fontSize={13}>
      <line x1={x} y1={y} x2={x} y2={low} stroke={color} strokeWidth={2} strokeDasharray="5 3" />
      <circle cx={x} cy={y} r={8} fill={color} stroke="var(--bg-surface-2)" strokeWidth={2.5} />
      <text x={x - 7} y={low + 13} textAnchor="end" fontWeight={600} className="fill-current">
        {t("experiments.standup.scene.centre")}
      </text>
      {carried > 0 && (
        <>
          <line x1={x} y1={low} x2={to} y2={low} stroke={color} strokeWidth={3} />
          <path d={`M${to},${low} l-7,-5 v10 z`} fill={color} />
          <text x={x + 3} y={low + 13} className="fill-current">
            {t("experiments.standup.scene.swing")}
          </text>
        </>
      )}
    </g>
  );
}

/**
 * The person at the chair from the side, to scale: sitting, `risen` a share of the way up, or tipping by `tilt` degrees
 * over the toes; under the floor the feet's length, over which the plumb line has to fall.
 */
export function StandupView({ setup, risen, tilt }: { setup: Setup; risen: number; tilt: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const pose = posture(setup, risen);
  const sat = posture(setup, 0);
  const { ahead_m, reach_m } = figures(setup);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.standup.scene.${key}`, o);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.standup.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Chair seat={setup.seat_cm / 100} hip={sat.hip[0]} />
      <g transform={tilt > 0 ? `rotate(${tilt.toFixed(2)},${px(FOOT_M)},${SCENE.floor})` : undefined}>
        <Load setup={setup} pose={pose} />
        <Person setup={setup} pose={pose} />
      </g>
      <line x1={0} y1={SCENE.floor} x2={SCENE.width} y2={SCENE.floor} stroke="currentColor" strokeWidth={2} />
      <rect x={px(0)} y={SCENE.floor + 2} width={FOOT_M * SCENE.metre} height={8} fill={hue(FEET_HUE)} />
      <text x={px(FOOT_M) + 8} y={SCENE.floor + 14} fontSize={13} className="fill-current">
        {s("feet")}
      </text>
      {tilt === 0 && <Centre centre={pose.centre} carried={risen === 0 ? reach_m - ahead_m : 0} />}
      <text x={10} y={22} fontSize={13} className="fill-current">
        {s("lean", { deg: formatNumber(pose.lean_deg, 0, locale) })}
      </text>
      <text x={10} y={40} fontSize={13} className="fill-current">
        {s("shins", { deg: formatNumber(setup.shin_deg, 0, locale) })}
      </text>
    </svg>
  );
}

const CHART = { width: 320, height: 214, left: 34, right: 308, top: 44, base: 176 } as const;
const LEANS = Array.from({ length: 25 }, (_, k) => (k * LEAN_DEG[1]) / 24);
const LEAN_TICKS = [0, 15, 30, 45, 60];
const across = (deg: number) => CHART.left + (deg / LEAN_DEG[1]) * (CHART.right - CHART.left);

/** The two charts' foot: the lean in degrees. */
function LeanAxis({ words }: { words: string }) {
  const locale = useLocale();
  return (
    <g fontSize={9.5} className="fill-current">
      {LEAN_TICKS.map((deg) => (
        <text key={deg} x={across(deg)} y={CHART.base + 13} textAnchor={deg === LEAN_DEG[1] ? "end" : "middle"}>
          {formatNumber(deg, 0, locale)}°
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 28} textAnchor="end">
        {words}
      </text>
    </g>
  );
}

/** The first chart's reach, cm behind and ahead of the heels, and its marks. */
const AHEAD_CM = { least: -40, most: 40, ticks: [-40, -20, 0, 20, 40] } as const;

/** Where the centre of mass lies over the lean: with these feet, and with the shins upright; the band is the feet. */
export function CentreChart({ setup }: { setup: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = (cm: number) =>
    CHART.base - ((cm - AHEAD_CM.least) / (AHEAD_CM.most - AHEAD_CM.least)) * (CHART.base - CHART.top);
  const ahead = (s: Setup, lean_deg: number) => 100 * figures({ ...s, lean_deg }).ahead_m;
  const curve = (s: Setup) => LEANS.map((deg) => `${across(deg).toFixed(1)},${y(ahead(s, deg)).toFixed(1)}`).join(" ");
  const c = (key: string) => t(`experiments.standup.chart.${key}`);
  const rows = [
    { key: "this", dash: undefined },
    { key: "upright", dash: "3 3" },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.standup.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ key, dash }, k) => (
        <g key={key}>
          <line
            x1={8}
            x2={26}
            y1={11 + 13 * k}
            y2={11 + 13 * k}
            stroke={hue(CENTRE_HUE)}
            strokeWidth={2.5}
            strokeDasharray={dash}
          />
          <text x={31} y={14 + 13 * k} fontSize={9.5} className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
      <rect
        x={CHART.left}
        y={y(100 * FOOT_M)}
        width={CHART.right - CHART.left}
        height={y(0) - y(100 * FOOT_M)}
        fill={hue(FEET_HUE)}
        fillOpacity={0.25}
      />
      <text x={CHART.left + 5} y={y(100 * FOOT_M) + 12} fontSize={9.5} className="fill-current">
        {c("feet")}
      </text>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {AHEAD_CM.ticks.map((cm) => (
        <text key={cm} x={CHART.left - 4} y={y(cm) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(cm, 0, locale)}
        </text>
      ))}
      <polyline
        points={curve({ ...setup, shin_deg: 0 })}
        fill="none"
        stroke={hue(CENTRE_HUE)}
        strokeWidth={2}
        strokeDasharray="3 3"
      />
      <polyline points={curve(setup)} fill="none" stroke={hue(CENTRE_HUE)} strokeWidth={2.5} />
      <circle cx={across(setup.lean_deg)} cy={y(ahead(setup, setup.lean_deg))} r={4.5} fill={hue(CENTRE_HUE)} />
      <LeanAxis words={c("lean")} />
    </svg>
  );
}

/** The second chart's reach, N·m a leg. */
const MOMENT = { most: 130, ticks: [0, 40, 80, 120] } as const;

/** The trick: hip and knee over the lean, one over the other, and the flat top they make together. */
export function JointChart({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const y = (nm: number) => CHART.base - (nm / MOMENT.most) * (CHART.base - CHART.top);
  const rows = LEANS.map((lean_deg) => ({ x: across(lean_deg), at: figures({ ...start, lean_deg }) }));
  const line = (of: (row: (typeof rows)[number]) => number) =>
    rows.map((row) => `${row.x.toFixed(1)},${y(of(row)).toFixed(1)}`);
  const under = line((row) => row.at.hip_nm);
  const top = line((row) => row.at.sum_nm);
  const needed = figures(start).needed_deg;
  const c = (key: string) => t(`experiments.standup.chart.${key}`);
  const words = { fontSize: 11, fontWeight: 600, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.standup.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={14} fontSize={9.5} className="fill-current">
        {c("moment")}
      </text>
      <polygon
        points={`${CHART.left},${CHART.base} ${under.join(" ")} ${CHART.right},${CHART.base}`}
        fill={hue(HIP_HUE)}
        fillOpacity={0.35}
      />
      <polygon points={`${under.join(" ")} ${[...top].reverse().join(" ")}`} fill={hue(CENTRE_HUE)} fillOpacity={0.3} />
      <polyline points={top.join(" ")} fill="none" stroke="currentColor" strokeWidth={2.5} />
      <text x={across(4)} y={y(75)} {...words}>
        {c("knee")}
      </text>
      <text x={across(58)} y={y(12)} textAnchor="end" {...words}>
        {c("hip")}
      </text>
      <text x={across(1)} y={y(116)} fontSize={10} className="fill-current">
        {c("sum")}
      </text>
      {needed !== null && (
        <line
          x1={across(needed)}
          x2={across(needed)}
          y1={y(110)}
          y2={CHART.base}
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
      )}
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {MOMENT.ticks.map((nm) => (
        <text key={nm} x={CHART.left - 4} y={y(nm) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(nm, 0, locale)}
        </text>
      ))}
      <LeanAxis words={c("lean")} />
    </svg>
  );
}
