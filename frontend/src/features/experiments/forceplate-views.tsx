/**
 * The drawings of the jump's page: `ScaleView`, `ReadingChart`, `MomentumChart`. The page (`forceplate-page.tsx`) holds
 * the state and the play, `forceplate-sections.tsx` the text below it. Every reading, height and time is the port's
 * (`simulate/forceplate.ts`); how the limbs bend to it is drawn, and the caption says so.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DEPTH_CM, figures, moment, times, TIPTOE_M, type Moment, type Setup } from "./simulate/forceplate";
import { STAGE, VIEW_FRAME } from "./stage";

const READING_HUE = 4;
const WEIGHT_HUE = 1;
const LESS_HUE = 2;

/** The scene in its own units: where the feet stand, the scale's top, the units a metre. */
const SCENE = { width: 560, height: 366, foot: 176, floor: 338, metre: 122 } as const;
/** The figure's drawn measures, m; the thighs and shanks as those of the page about getting up. */
const BODY = {
  ankle: 0.07,
  shank: 0.433,
  thigh: 0.431,
  hip: 0.86,
  back: 0.2,
  shoulder: 0.49,
  head: 0.71,
  r: 0.105,
  centre: 0.97,
  lean: 0.9,
} as const;
const DIAL = { x: 420, y: 142, r: 104, from: -135, sweep: 270, ticks: 5 } as const;
/** What a dial may end at, kg. */
const DIAL_ENDS = [100, 150, 200, 300, 400, 500, 600, 800, 1000];

type Point = readonly [number, number];
const at = ([x, z]: Point) =>
  `${(SCENE.foot + x * SCENE.metre).toFixed(1)},${(SCENE.floor - z * SCENE.metre).toFixed(1)}`;

/** Where the knee is between ankle and hip, bent forwards. */
function kneeOf(ankle: Point, hip: Point): Point {
  const [dx, dz] = [hip[0] - ankle[0], hip[1] - ankle[1]];
  const d = Math.min(Math.hypot(dx, dz), BODY.shank + BODY.thigh);
  const along = (BODY.shank ** 2 - BODY.thigh ** 2 + d * d) / (2 * d);
  const out = Math.sqrt(Math.max(0, BODY.shank ** 2 - along ** 2));
  return [ankle[0] + (along * dx + out * dz) / d, ankle[1] + (along * dz - out * dx) / d];
}

/** The jumper from the side, hands on the hips; the hips follow the centre of mass, the heels rise on tiptoe. */
function Jumper({ now }: { now: Moment }) {
  // How far the body is longer (on tiptoe) or shorter (knees bent) than in standing.
  const longer = now.height_m - now.feet_m;
  const heel = Math.min(TIPTOE_M, Math.max(0, longer));
  const bent = Math.max(0, -longer);
  const share = bent / (DEPTH_CM[1] / 100);
  const ankle: Point = [-0.04, now.feet_m + BODY.ankle + heel];
  const hip: Point = [ankle[0] - BODY.back * share, ankle[1] + BODY.hip - bent];
  const lean = BODY.lean * share;
  const up = (m: number): Point => [hip[0] + m * Math.sin(lean), hip[1] + m * Math.cos(lean)];
  const [shoulder, head] = [up(BODY.shoulder), up(BODY.head)];
  const elbow: Point = [(shoulder[0] + hip[0]) / 2 - 0.17, (shoulder[1] + hip[1]) / 2 + 0.02];
  const arm = `${at(shoulder)} ${at(elbow)} ${at([hip[0], hip[1] + 0.06])}`;
  return (
    <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <polyline
        points={`${at([-0.09, now.feet_m + 0.03 + heel])} ${at(ankle)} ${at([0.14, now.feet_m + 0.03])}`}
        strokeWidth={8}
      />
      <polyline points={`${at(ankle)} ${at(kneeOf(ankle, hip))} ${at(hip)}`} strokeWidth={13} />
      <polyline points={`${at(hip)} ${at(shoulder)}`} strokeWidth={19} />
      <circle
        cx={SCENE.foot + head[0] * SCENE.metre}
        cy={SCENE.floor - head[1] * SCENE.metre}
        r={BODY.r * SCENE.metre}
        fill="currentColor"
        stroke="none"
      />
      <polyline points={arm} stroke="var(--bg-surface-2)" strokeWidth={9} />
      <polyline points={arm} strokeWidth={5} />
    </g>
  );
}

/** The scale's dial: its needle at the reading, a mark at the weight, the number and the weight under it. */
function Dial({ setup, now }: { setup: Setup; now: Moment }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(setup);
  const most = Math.max(shown.most_kg, shown.landing_kg);
  const end = DIAL_ENDS.find((kg) => kg >= most) ?? DIAL_ENDS[DIAL_ENDS.length - 1];
  const place = (kg: number, r: number): Point => {
    const turn = ((DIAL.from + (DIAL.sweep * kg) / end) * Math.PI) / 180;
    return [DIAL.x + r * Math.sin(turn), DIAL.y - r * Math.cos(turn)];
  };
  const line = (kg: number, from: number, to: number) => {
    const [[x1, y1], [x2, y2]] = [place(kg, from), place(kg, to)];
    return { x1, y1, x2, y2 };
  };
  const kg = now.share * setup.mass_kg;
  const n = (value: number) => formatNumber(value, 0, locale);
  return (
    <g>
      <circle cx={DIAL.x} cy={DIAL.y} r={DIAL.r} fill="none" stroke="currentColor" strokeWidth={3} />
      {Array.from({ length: DIAL.ticks + 1 }, (_, k) => (k * end) / DIAL.ticks).map((tick) => {
        const [x, y] = place(tick, DIAL.r - 28);
        return (
          <g key={tick}>
            <line {...line(tick, DIAL.r - 12, DIAL.r - 2)} stroke="currentColor" strokeWidth={2} />
            <text x={x} y={y + 5} fontSize={14} textAnchor="middle" className="fill-current">
              {n(tick)}
            </text>
          </g>
        );
      })}
      <line {...line(setup.mass_kg, DIAL.r - 14, DIAL.r + 8)} stroke={hue(WEIGHT_HUE)} strokeWidth={6} />
      <line {...line(kg, -14, DIAL.r - 44)} stroke={hue(READING_HUE)} strokeWidth={5} strokeLinecap="round" />
      <circle cx={DIAL.x} cy={DIAL.y} r={8} fill={hue(READING_HUE)} />
      <text x={DIAL.x} y={284} fontSize={30} fontWeight={700} textAnchor="middle" className="fill-current">
        {`${n(kg)} kg`}
      </text>
      <rect x={DIAL.x - 72} y={300} width={12} height={12} fill={hue(WEIGHT_HUE)} />
      <text x={DIAL.x - 54} y={311} fontSize={14} className="fill-current">
        {t("experiments.forceplate.scene.weight", { kg: n(setup.mass_kg) })}
      </text>
    </g>
  );
}

/** The jumper on the scale from the side, to scale, and the scale's dial, at one moment of the jump. */
export function ScaleView({ setup, clock }: { setup: Setup; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const now = moment(setup, clock);
  const standing = SCENE.floor - BODY.centre * SCENE.metre;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.forceplate.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={10} y1={standing} x2={284} y2={standing} stroke="currentColor" strokeDasharray="5 4" />
      <text x={10} y={standing - 6} fontSize={13} className="fill-current">
        {t("experiments.forceplate.scene.standing")}
      </text>
      <rect x={106} y={SCENE.floor} width={140} height={14} rx={3} className="fill-current" />
      <line x1={0} y1={354} x2={SCENE.width} y2={354} stroke="currentColor" strokeWidth={2} />
      <Jumper now={now} />
      <circle
        cx={SCENE.foot}
        cy={standing - now.height_m * SCENE.metre}
        r={7}
        fill={hue(READING_HUE)}
        stroke="var(--bg-surface-2)"
        strokeWidth={2.5}
      />
      <Dial setup={setup} now={now} />
    </svg>
  );
}

const CHART = { width: 360, height: 214, left: 30, right: 350, top: 34, base: 180 } as const;
/** How many places of each part the curve is drawn through. */
const PLACES = 40;
/** The narrowest part that still gets its number. */
const NUMBERED = 9;

/** Where the six parts end, s. */
function endsOf(setup: Setup): number[] {
  const t = times(setup);
  const lasts = [t.dip_s, t.brake_s, t.push_s, t.flight_s, t.landing_s, t.rise_s];
  return lasts.map((_, part) => lasts.slice(0, part + 1).reduce((sum, s) => sum + s, 0));
}

/**
 * The scale's reading over the whole jump, as a multiple of the weight: less than the weight in one colour, more in the
 * other, the six parts numbered along the top, and where the jump is now.
 */
export function ReadingChart({ setup, clock }: { setup: Setup; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(setup);
  const ends = endsOf(setup);
  const starts = [0, ...ends.slice(0, -1)];
  const most = Math.max(shown.most_kg, shown.landing_kg) / setup.mass_kg;
  const top = most * 1.06;
  const x = (s: number) => CHART.left + (s / shown.total_s) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.base - (share / top) * (CHART.base - CHART.top);
  // Each part's own places, its two ends just inside it: naught in the air right up to its edges.
  const places = starts.flatMap((from, part) =>
    Array.from({ length: PLACES + 1 }, (_, k) => {
      const s = from + ((ends[part] - from) * Math.min(k + 1e-6, PLACES - 1e-6)) / PLACES;
      return { s, share: moment(setup, s).share };
    }),
  );
  const line = (of: (share: number) => number) =>
    places.map((p) => `${x(p.s).toFixed(1)},${y(of(p.share)).toFixed(1)}`);
  const closed = (points: string[]) => `${CHART.left},${y(1)} ${points.join(" ")} ${CHART.right},${y(1)}`;
  const step = top > 5 ? 2 : 1;
  const c = (key: string) => t(`experiments.forceplate.chart.${key}`);
  const here = moment(setup, clock);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.forceplate.view_chart")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={12} fontSize={10} className="fill-current">
        {c("reading")}
      </text>
      {starts.map((from, part) => (
        <g key={part}>
          {part > 0 && (
            <line
              x1={x(from)}
              y1={CHART.top - 8}
              x2={x(from)}
              y2={CHART.base}
              stroke="currentColor"
              strokeOpacity={0.3}
              strokeWidth={1}
            />
          )}
          {x(ends[part]) - x(from) >= NUMBERED && (
            <text
              x={(x(from) + x(ends[part])) / 2}
              y={CHART.top - 6}
              fontSize={10}
              textAnchor="middle"
              className="fill-current"
            >
              {part + 1}
            </text>
          )}
        </g>
      ))}
      <polygon points={closed(line((share) => Math.min(1, share)))} fill={hue(LESS_HUE)} fillOpacity={0.4} />
      <polygon points={closed(line((share) => Math.max(1, share)))} fill={hue(READING_HUE)} fillOpacity={0.35} />
      <polyline points={line((share) => share).join(" ")} fill="none" stroke="currentColor" strokeWidth={2} />
      <line x1={CHART.left} y1={y(1)} x2={CHART.right} y2={y(1)} stroke={hue(WEIGHT_HUE)} strokeWidth={1.5} />
      <text x={CHART.right} y={y(1) - 5} fontSize={10} textAnchor="end" className="fill-current">
        {c("weight")}
      </text>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => k * step).map((share) => (
        <text key={share} x={CHART.left - 8} y={y(share) + 3} fontSize={9.5} textAnchor="end" className="fill-current">
          {formatNumber(share, 0, locale)}×
        </text>
      ))}
      {Array.from({ length: Math.floor(shown.total_s / 0.5) + 1 }, (_, k) => k / 2).map((s) => (
        <text key={s} x={x(s)} y={CHART.base + 13} fontSize={9.5} textAnchor="middle" className="fill-current">
          {formatNumber(s, 1, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 28} fontSize={10} textAnchor="end" className="fill-current">
        {c("time")}
      </text>
      <circle
        cx={x(Math.min(clock, shown.total_s))}
        cy={y(here.share)}
        r={4.5}
        fill={hue(READING_HUE)}
        stroke="currentColor"
      />
    </svg>
  );
}

const BARS = { width: 320, height: 196, zero: 92, reach: 62, bar: 52, middles: [62, 160, 258] } as const;

/** The trick: what the push gives, the flight takes twice over and the landing gives back; a staircase back to naught. */
export function MomentumChart({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(start);
  const most = Math.max(shown.push_ns, shown.landing_ns);
  const y = (ns: number) => BARS.zero - (ns / most) * BARS.reach;
  const steps = [
    { key: "push", by: shown.push_ns, from: 0 },
    { key: "flight", by: shown.flight_ns, from: shown.push_ns },
    { key: "landing", by: shown.landing_ns, from: shown.push_ns + shown.flight_ns },
  ];
  const half = BARS.bar / 2;
  return (
    <svg
      viewBox={`0 0 ${BARS.width} ${BARS.height}`}
      role="img"
      aria-label={t("experiments.forceplate.view_trick")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={10} y1={BARS.zero} x2={BARS.width - 10} y2={BARS.zero} stroke="currentColor" strokeWidth={1.5} />
      {steps.map(({ key, by, from }, k) => {
        const [high, low] = [y(Math.max(from, from + by)), y(Math.min(from, from + by))];
        const x = BARS.middles[k];
        const next = BARS.middles[k + 1];
        return (
          <g key={key}>
            <rect
              x={x - half}
              y={high}
              width={BARS.bar}
              height={low - high}
              fill={hue(by < 0 ? LESS_HUE : READING_HUE)}
              fillOpacity={0.6}
              stroke="currentColor"
            />
            {next !== undefined && (
              <line
                x1={x + half}
                y1={y(from + by)}
                x2={next - half}
                y2={y(from + by)}
                stroke="currentColor"
                strokeDasharray="3 3"
              />
            )}
            <text x={x} y={high - 7} fontSize={11} fontWeight={600} textAnchor="middle" className="fill-current">
              {`${by < 0 ? "−" : "+"}${formatNumber(Math.abs(by), 1, locale)} N·s`}
            </text>
            <text x={x} y={BARS.height - 12} fontSize={11} textAnchor="middle" className="fill-current">
              {t(`experiments.forceplate.bars.${key}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
