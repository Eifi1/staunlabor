/**
 * The drawings of the page of the hose that takes three people: `SceneView`, `PushChart`, `TrickView`.
 *
 * Apart from `firehose-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `firehose-sections.tsx` the text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/firehose.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ALONE_N, JETS_MM, figures, sameWater, type Nozzle, type NozzleFigures } from "./simulate/firehose";
import { STAGE, VIEW_FRAME } from "./stage";

const PUSH_HUE = 4;
const WATER_HUE = 2;
const LIMIT_HUE = 1;

/** The scene in its own units, 100 to a metre: the ground, the nozzle's height and mouth, the first pair of hands, how
 *  far apart people stand, and how long a newton is drawn. */
const SCENE = { width: 560, height: 292, ground: 262, grip: 162, mouth: 334, hands: 300, apart: 64, newton: 0.115 };
/** A person: the leg, the trunk, neck and head, how far the hips stay behind the hands, the furthest lean drawn. */
const BODY = { leg: 92, trunk: 50, head: 22, behind: 30, most: 60 } as const;
/** The furthest lean the scene draws, metres. */
export const MOST_LEAN_M = BODY.most / 100;

/** One person at the hose: the rear foot `lean` metres behind the weight, the body tilted forwards over it. */
function Person({ hands, lean }: { hands: number; lean: number }) {
  const { ground, grip } = SCENE;
  const back = Math.min(BODY.most, lean * 100);
  const x = hands - BODY.behind;
  const hip = ground - Math.sqrt(BODY.leg ** 2 - back ** 2);
  const tilt = 0.9 * Math.atan2(back, BODY.leg);
  const at = (length: number) => [x + length * Math.sin(tilt), hip - length * Math.cos(tilt)] as const;
  const [shoulderX, shoulderY] = at(BODY.trunk);
  const [headX, headY] = at(BODY.trunk + BODY.head);
  return (
    <g stroke="currentColor" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={`M${x - back},${ground - 3} L${x},${hip} L${shoulderX},${shoulderY}`} />
      <path d={`M${x},${hip} L${x + 20},${(hip + ground) / 2} L${x + 16},${ground - 3}`} />
      <path
        d={`M${shoulderX},${shoulderY} Q${(shoulderX + hands) / 2 - 6},${Math.max(shoulderY, grip) + 12} ${hands},${grip}`}
        strokeWidth={5}
      />
      <circle cx={headX} cy={headY} r={10} className="fill-current" stroke="none" />
      <path d={`M${headX - 13},${headY - 3} h27`} strokeWidth={4} />
    </g>
  );
}

/** An arrow of `length` from the mouth, backwards or forwards. */
function Arrow({ length, back, tone }: { length: number; back: boolean; tone: string }) {
  const sign = back ? -1 : 1;
  const from = SCENE.mouth + sign * 3;
  const tip = from + sign * Math.max(10, length);
  return (
    <g>
      <line x1={from} y1={58} x2={tip - sign * 8} y2={58} stroke={tone} strokeWidth={5} />
      <path d={`M${tip},58 l${-sign * 10},-7 v14 Z`} fill={tone} />
    </g>
  );
}

/** The water in flight, to scale but for its width: it falls as it flies, and its dashes move on by `drift`. */
function Jet({ jet, speed, drift }: { jet: number; speed: number; drift: number }) {
  const hue = useChartHue();
  const { mouth, grip, width } = SCENE;
  const points = Array.from({ length: 24 }, (_, i) => mouth + (i / 23) * (width - mouth))
    .map((x) => `${x.toFixed(1)},${(grip + 50 * 9.80665 * ((x - mouth) / 100 / speed) ** 2).toFixed(1)}`)
    .join(" ");
  return (
    <g fill="none" stroke={hue(WATER_HUE)}>
      <polyline points={points} strokeWidth={jet * 0.45} strokeOpacity={0.45} />
      <polyline points={points} strokeWidth={jet * 0.2} strokeDasharray="16 12" strokeDashoffset={-drift} />
    </g>
  );
}

/**
 * The hose from the side, lying in a bend, its nozzle held level by one to three people who lean against the push as far
 * as it asks; the jet leaving to the right; over it the push on the nozzle and, as long, the push on the water.
 */
export function SceneView({ nozzle, shown, drift }: { nozzle: Nozzle; shown: NozzleFigures; drift: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const p = (key: string, values?: Record<string, string>) => t(`experiments.firehose.play.${key}`, values);
  const { width, height, ground, grip, mouth, hands, apart, newton } = SCENE;
  const people = Array.from({ length: nozzle.people }, (_, k) => hands - k * apart);
  // The bend begins behind the last person's rear foot.
  const bend = people[people.length - 1] - 100;
  const push = n(shown.push_n, 0);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.firehose.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} y1={ground} x2={width} y2={ground} stroke="currentColor" strokeWidth={2} />
      <path
        d={`M${hands},${grip} H${bend} C${bend - 45},${grip} ${bend - 20},${ground - 6} ${bend - 70},${ground - 6} H-10`}
        fill="none"
        stroke={hue(LIMIT_HUE)}
        strokeWidth={nozzle.hose_mm * 0.16}
        strokeLinejoin="round"
      />
      {nozzle.open && <Jet jet={nozzle.jet_mm} speed={shown.speed_m_s} drift={drift} />}
      {people.map((x) => (
        <Person key={x} hands={x} lean={shown.lean_m} />
      ))}
      <path
        d={`M${hands - 4},${grip - 7} H${hands + 10} L${mouth},${grip - 4} V${grip + 4} L${hands + 10},${grip + 7} H${hands - 4} Z`}
        className="fill-current"
      />
      {nozzle.open ? (
        <>
          <Arrow length={shown.push_n * newton} back tone={hue(PUSH_HUE)} />
          <Arrow length={shown.push_n * newton} back={false} tone={hue(WATER_HUE)} />
          <text x={mouth - 6} y={38} fontSize={14} fontWeight={600} textAnchor="end" className="fill-current">
            {p("on_nozzle", { n: push })}
          </text>
          <text x={mouth + 6} y={38} fontSize={14} className="fill-current">
            {p("on_water", { n: push })}
          </text>
          <text x={mouth + 16} y={204} fontSize={14} className="fill-current">
            {p("per_second", { kg: n(shown.flow_kg_s, 1) })}
          </text>
          <text x={mouth + 16} y={224} fontSize={14} className="fill-current">
            {p("at_speed", { v: n(shown.speed_m_s, 1) })}
          </text>
        </>
      ) : (
        <text x={mouth - 6} y={38} fontSize={14} fontWeight={600} textAnchor="end" className="fill-current">
          {p("no_push")}
        </text>
      )}
      <text x={8} y={height - 10} fontSize={14} className="fill-current">
        {p("pressure_label", { bar: n(nozzle.pressure_bar, 1) })}
      </text>
      <text x={width - 8} y={height - 10} fontSize={14} textAnchor="end" className="fill-current">
        {p("each_label", { n: n(shown.each_n, 0) })}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units, under three lines of legend. */
const CHART = { width: 320, height: 214, left: 34, right: 310, top: 63, base: 184 };
/** The axis's steps to choose from, newtons: the first that needs at most six. */
const STEPS_N = [50, 100, 200, 250, 500] as const;

/**
 * The open nozzle's push over the width of its opening: at the reader's pressure it climbs, with the reader's water it
 * falls; and what the people at the hose can handle by the rule of thumb. The dot is the reader's opening.
 */
export function PushChart({ nozzle }: { nozzle: Nozzle }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.firehose.chart.${key}`, values);
  const open = { ...nozzle, open: true };
  const limit = nozzle.people * ALONE_N;
  const top = 1.1 * Math.max(limit, figures({ ...open, jet_mm: JETS_MM[1] }).push_n);
  const step = STEPS_N.find((s) => top / s <= 6) ?? STEPS_N[STEPS_N.length - 1];
  const x = (mm: number) => CHART.left + ((mm - JETS_MM[0]) / (JETS_MM[1] - JETS_MM[0])) * (CHART.right - CHART.left);
  const y = (push: number) => CHART.base - (push / top) * (CHART.base - CHART.top);
  const line = (pushAt: (mm: number) => number) =>
    Array.from({ length: 89 }, (_, i) => JETS_MM[0] + (i / 88) * (JETS_MM[1] - JETS_MM[0]))
      .map((mm) => [mm, pushAt(mm)] as const)
      .filter(([, push]) => push <= top)
      .map(([mm, push]) => `${x(mm).toFixed(1)},${y(push).toFixed(1)}`)
      .join(" ");
  const curves = [
    {
      key: "pressure",
      words: c("pressure", { bar: formatNumber(nozzle.pressure_bar, 1, locale) }),
      dash: undefined,
      tone: hue(PUSH_HUE),
      points: line((mm) => figures({ ...open, jet_mm: mm }).push_n),
    },
    {
      key: "water",
      words: c("water", { q: formatNumber(figures(open).flow_l_min, 0, locale) }),
      dash: "7 4",
      tone: hue(WATER_HUE),
      points: line((mm) => sameWater(open, mm).push_n),
    },
    {
      key: "limit",
      words: c("limit", { n: formatNumber(nozzle.people, 0, locale) }),
      dash: "2 3",
      tone: hue(LIMIT_HUE),
      points: line(() => limit),
    },
  ];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.firehose.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {curves.map(({ key, words, dash, tone, points }, i) => (
        <g key={key}>
          <line
            x1={34}
            y1={11 + 13 * i}
            x2={58}
            y2={11 + 13 * i}
            stroke={tone}
            strokeWidth={2}
            strokeDasharray={dash}
          />
          <text x={64} y={14 + 13 * i} fontSize={9.5} className="fill-current">
            {words}
          </text>
          <polyline points={points} fill="none" stroke={tone} strokeWidth={2} strokeDasharray={dash} />
        </g>
      ))}
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      {Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step).map((push) => (
        <text key={push} x={CHART.left - 5} y={y(push) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(push, 0, locale)}
        </text>
      ))}
      {[10, 15, 20, 25, 30].map((mm) => (
        <text key={mm} x={x(mm)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(mm, 0, locale)}
        </text>
      ))}
      <text x={4} y={CHART.top - 12} fontSize={9} className="fill-current">
        {c("axis_push")}
      </text>
      <text x={CHART.right} y={CHART.height - 5} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_jet")}
      </text>
      <circle cx={x(nozzle.jet_mm)} cy={y(figures(open).push_n)} r={5} className="fill-current" />
    </svg>
  );
}

/** The trick's drawing in its own units: a row's height, the bars' start, how long a newton is, the three openings. */
const TRICK = { width: 320, height: 150, row: 46, top: 18, left: 10, newton: 0.32, jets: [16, 22, 30] } as const;

/** The start's water sent through three openings: how fast it leaves, what pressure that takes, and a bar for the push. */
export function TrickView({ start }: { start: Nozzle }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { left, top, row, newton, jets } = TRICK;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.firehose.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {jets.map((mm, i) => {
        const { push_n, speed_m_s, pressure_bar } = sameWater(start, mm);
        const y = top + i * row;
        return (
          <g key={mm}>
            <text x={left} y={y} fontSize={11} className="fill-current">
              {t("experiments.firehose.trick.row", {
                mm: n(mm, 0),
                v: n(speed_m_s, 0),
                bar: n(pressure_bar, 1),
              })}
            </text>
            <rect x={left} y={y + 7} width={push_n * newton} height={13} fill={hue(PUSH_HUE)} />
            <text x={left + push_n * newton + 6} y={y + 18} fontSize={11} fontWeight={600} className="fill-current">
              {`${n(push_n, 0)} N`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
