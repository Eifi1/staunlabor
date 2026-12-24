/**
 * The drawings of the rubber band that warms up: `SceneView` (the band between
 * two hands over its temperature against the room's on the clock), `HangView`
 * (a band with a weight under a lamp) and `TrickView` (a quick stretch's warmth
 * over the stretch, with Joule's measurements of 1859), with the course the
 * clock runs through (`courseAt`).
 *
 * Apart from `rubber-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `rubber-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/rubber.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { JOULE_C, JOULE_TABLE, KELVIN, chainsK, cooledK, hangM, quickK, restM } from "./simulate/rubber";
import { STAGE, VIEW_FRAME } from "./stage";

/**
 * A moment the band changed without time passing: stretched or let go
 * quickly. `tempK` is its temperature just after, `stretch` how far it is
 * then held (1 where it hangs slack), `heldM` its length while held.
 */
export interface Jump {
  at: number;
  tempK: number;
  stretch: number;
  heldM: number | null;
}

/** The band at `clock` after `jumps` (the latest last), cooling towards the room by Newton's law. */
export function courseAt(jumps: readonly Jump[], roomK: number, clock: number): { tempK: number; jump: Jump | null } {
  const jump = jumps.length ? jumps[jumps.length - 1] : null;
  if (!jump) return { tempK: roomK, jump: null };
  return { tempK: cooledK(jump.tempK, roomK, jump.stretch, Math.max(0, clock - jump.at)), jump };
}

/** How far the band is stretched now: its held length over its rest length at its temperature. */
export function stretchNow(jump: Jump | null, tempK: number): number {
  return jump?.heldM ? Math.min(7, Math.max(1, jump.heldM / restM(tempK))) : 1;
}

/** A difference in kelvin, signed, with as many digits as a small one needs. */
export function signedK(k: number, locale: string): string {
  const digits = Math.abs(k) >= 0.1 ? 2 : 3;
  return `${k > 0 ? "+" : k < 0 ? "−" : "±"}${formatNumber(Math.abs(k), digits, locale)}`;
}

const SCENE = { width: 400, height: 280, bandY: 62, rest: 70, left: 46, right: 384, top: 140, foot: 250 };
/** The chart's window of the clock, s, and its points across it. */
export const WINDOW_S = 600;
const SAMPLES = 120;
const WARM = "#f97316";
/** Within this of the room the band is as warm as it, K (the page's status says so too). */
export const SAME_K = 0.0005;
const COLD = "#3b82f6";

/** A tint for a difference from the room: orange warmer, blue colder, full at `full` kelvin. */
function tint(dk: number, full: number): { color: string; opacity: number } {
  return { color: dk >= 0 ? WARM : COLD, opacity: Math.min(0.85, (0.85 * Math.abs(dk)) / full) };
}

/** The band between two fists, as long and as thin as its stretch, tinted by its warmth. */
function BandView({ stretch, dk, full, tempC }: { stretch: number; dk: number; full: number; tempC: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const length = SCENE.rest * stretch;
  const thick = 12 / Math.sqrt(stretch);
  const x0 = SCENE.width / 2 - length / 2;
  const y = SCENE.bandY;
  const { color, opacity } = tint(dk, full);
  const same = Math.abs(dk) <= SAME_K;
  return (
    <g>
      <rect x={x0} y={y - thick / 2} width={length} height={thick} rx={2} className="fill-current" fillOpacity={0.55} />
      <rect x={x0} y={y - thick / 2} width={length} height={thick} rx={2} fill={color} fillOpacity={opacity} />
      {[x0 - 24, x0 + length].map((x) => (
        <rect
          key={x}
          x={x}
          y={y - 15}
          width={24}
          height={30}
          rx={9}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
        />
      ))}
      <text x={SCENE.width / 2} y={y - 28} fontSize={14} textAnchor="middle" className="fill-current">
        {`${formatNumber(tempC, 2, locale)} °C`}
      </text>
      <text
        x={SCENE.width / 2}
        y={y + 34}
        fontSize={11}
        textAnchor="middle"
        // As warm as the room: the ink's colour, neither warm nor cold.
        className={same ? "fill-current" : undefined}
        fill={same ? undefined : dk > 0 ? WARM : COLD}
      >
        {t("experiments.rubber.scene.against_room", { dk: signedK(dk, locale) })}
      </text>
    </g>
  );
}

/** The band's warmth against the room over the window, its jumps upright. */
function Chart({ jumps, roomK, clock, full }: { jumps: readonly Jump[]; roomK: number; clock: number; full: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const start = Math.max(0, clock - WINDOW_S);
  const xOf = (s: number) => SCENE.left + ((s - start) / WINDOW_S) * (SCENE.right - SCENE.left);
  const mid = (SCENE.top + SCENE.foot) / 2;
  const yOf = (dk: number) => mid - (dk / full) * ((SCENE.foot - SCENE.top) / 2);
  const points: string[] = [`${xOf(start).toFixed(1)},${yOf(0).toFixed(1)}`];
  const segments = [{ at: 0, tempK: roomK, stretch: 1 }, ...jumps];
  segments.forEach((seg, i) => {
    const end = i + 1 < segments.length ? segments[i + 1].at : clock;
    const from = Math.max(seg.at, start);
    if (end < start || from > end) return;
    const n = Math.max(1, Math.ceil(((end - from) / WINDOW_S) * SAMPLES));
    for (let k = 0; k <= n; k++) {
      const s = from + ((end - from) * k) / n;
      const dk = cooledK(seg.tempK, roomK, seg.stretch, s - seg.at) - roomK;
      points.push(`${xOf(s).toFixed(1)},${yOf(dk).toFixed(1)}`);
    }
  });
  const ticks = [0, 100, 200, 300, 400, 500, 600].map((s) => start + s);
  return (
    <g>
      <line x1={SCENE.left} y1={SCENE.top} x2={SCENE.left} y2={SCENE.foot} stroke="currentColor" />
      <line
        x1={SCENE.left}
        y1={yOf(0)}
        x2={SCENE.right}
        y2={yOf(0)}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="3 3"
      />
      {[full, -full].map((dk) => (
        <text key={dk} x={SCENE.left - 4} y={yOf(dk) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {signedK(dk, locale)}
        </text>
      ))}
      <text x={SCENE.left - 4} y={yOf(0) + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      {ticks.map((s) => (
        <text key={s} x={xOf(s)} y={SCENE.foot + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(s, 0, locale)}
        </text>
      ))}
      <text x={SCENE.right} y={SCENE.height - 2} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.rubber.chart.axis_t")}
      </text>
      <text x={SCENE.left} y={SCENE.top - 8} fontSize={9} className="fill-current">
        {t("experiments.rubber.chart.axis_dk")}
      </text>
      <polyline points={points.join(" ")} fill="none" stroke={hue(0)} strokeWidth={2} />
      <line
        x1={xOf(clock)}
        y1={SCENE.top}
        x2={xOf(clock)}
        y2={SCENE.foot}
        stroke="currentColor"
        strokeDasharray="2 3"
      />
    </g>
  );
}

/**
 * The band between two fists, as long and as thin as it is stretched, tinted
 * orange the warmer and blue the colder it is than the room, its temperature
 * over it; under it the difference from the room over the last ten minutes of
 * the clock, each quick stretch and release a jump, the cooling back between.
 */
export function SceneView({ jumps, roomK, clock }: { jumps: readonly Jump[]; roomK: number; clock: number }) {
  const { t } = useTranslation();
  const now = courseAt(jumps, roomK, clock);
  const dk = now.tempK - roomK;
  // The chart's scale: the largest jump so far, a fifth of a kelvin at least.
  const full = Math.max(0.2, ...jumps.map((j) => 1.2 * Math.abs(j.tempK - roomK)));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.rubber.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <BandView stretch={stretchNow(now.jump, now.tempK)} dk={dk} full={full} tempC={now.tempK - KELVIN} />
      <Chart jumps={jumps} roomK={roomK} clock={clock} full={full} />
    </svg>
  );
}

const HANG = { width: 300, height: 320, hookX: 130, hookY: 30, perM: 640, weightW: 46, weightH: 30 };

/**
 * The hanging band: a stand with its arm and hook, the band down to its
 * weight, the weight's mass on it; under the lit lamp the band tinted warm,
 * where the weight hung in the room dashed, and how far it rose or sank.
 */
export function HangView({
  weightKg,
  roomC,
  lampC,
  lit,
}: {
  weightKg: number;
  roomC: number;
  lampC: number;
  lit: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const roomM = hangM(weightKg, roomC + KELVIN);
  const nowM = lit ? hangM(weightKg, lampC + KELVIN) : roomM;
  const yOf = (m: number) => HANG.hookY + 6 + m * HANG.perM;
  const end = yOf(nowM);
  const x = HANG.hookX;
  const warm = lit ? tint(lampC - roomC, 40) : { color: WARM, opacity: 0 };
  const riseMm = (roomM - nowM) * 1000;
  return (
    <svg
      viewBox={`0 0 ${HANG.width} ${HANG.height}`}
      role="img"
      aria-label={t("experiments.rubber.view_hang")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={30} y1={HANG.height - 12} x2={200} y2={HANG.height - 12} stroke="currentColor" strokeWidth={2} />
      <line x1={40} y1={HANG.height - 12} x2={40} y2={HANG.hookY - 8} stroke="currentColor" strokeWidth={2} />
      <line x1={40} y1={HANG.hookY - 8} x2={x} y2={HANG.hookY - 8} stroke="currentColor" strokeWidth={2} />
      <path d={`M${x},${HANG.hookY - 8} v8 a4,4 0 1,1 -4,4`} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <rect
        x={x - 4}
        y={HANG.hookY + 4}
        width={8}
        height={end - HANG.hookY - 4}
        rx={2}
        className="fill-current"
        fillOpacity={0.55}
      />
      <rect
        x={x - 4}
        y={HANG.hookY + 4}
        width={8}
        height={end - HANG.hookY - 4}
        rx={2}
        fill={warm.color}
        fillOpacity={warm.opacity}
      />
      <rect
        x={x - HANG.weightW / 2}
        y={end}
        width={HANG.weightW}
        height={HANG.weightH}
        rx={3}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <text x={x} y={end + 19} fontSize={10} textAnchor="middle" className="fill-current">
        {`${formatNumber(weightKg, 2, locale)} kg`}
      </text>
      {lit && Math.abs(riseMm) > 0.05 && (
        <g>
          <line
            x1={x - HANG.weightW / 2 - 6}
            y1={yOf(roomM)}
            x2={x + HANG.weightW / 2 + 6}
            y2={yOf(roomM)}
            stroke="currentColor"
            strokeDasharray="3 3"
          />
          <text x={x - HANG.weightW / 2 - 10} y={yOf(roomM) + 3} fontSize={9} textAnchor="end" className="fill-current">
            {t("experiments.rubber.hang.room")}
          </text>
          <text x={x + HANG.weightW / 2 + 10} y={end + 19} fontSize={11} fill={riseMm > 0 ? WARM : COLD}>
            {t(riseMm > 0 ? "experiments.rubber.hang.rose" : "experiments.rubber.hang.sank", {
              mm: formatNumber(Math.abs(riseMm), Math.abs(riseMm) >= 1 ? 1 : 2, locale),
            })}
          </text>
        </g>
      )}
      <g transform={`translate(${x + 80}, 90)`}>
        <path
          d="M-14,-10 a16,16 0 1,1 0,20 z"
          fill={lit ? WARM : "none"}
          fillOpacity={lit ? 0.7 : 0}
          stroke="currentColor"
        />
        {lit &&
          [-30, -15, 0, 15, 30].map((a) => (
            <line
              key={a}
              x1={-22 * Math.cos((a * Math.PI) / 180)}
              y1={22 * Math.sin((a * Math.PI) / 180)}
              x2={-40 * Math.cos((a * Math.PI) / 180)}
              y2={40 * Math.sin((a * Math.PI) / 180)}
              stroke={WARM}
              strokeWidth={1.5}
            />
          ))}
        <text x={6} y={34} fontSize={9} textAnchor="middle" className="fill-current">
          {lit ? `${formatNumber(lampC, 0, locale)} °C` : t("experiments.rubber.hang.off")}
        </text>
      </g>
    </svg>
  );
}

const CHART = { width: 320, height: 220, left: 46, right: 306, top: 16, base: 186 };
/** The trick's stretches and warmth, K. */
const X_HIGH = 2.1;
const DK_LOW = -0.02;
const DK_HIGH = 0.24;

/**
 * The trick: a quick stretch's warmth over the stretch, from rest at Joule's
 * 7.8 °C, for the page's rubber (Joule's), the chains alone dashed, and the
 * nine temperatures Joule measured on his thong in 1859 as dots.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ref = JOULE_C + KELVIN;
  const xOf = (x: number) => CHART.left + ((x - 1) / (X_HIGH - 1)) * (CHART.right - CHART.left);
  const yOf = (dk: number) => CHART.base - ((dk - DK_LOW) / (DK_HIGH - DK_LOW)) * (CHART.base - CHART.top);
  const line = (f: (x: number) => number) =>
    Array.from({ length: 56 }, (_, i) => 1 + ((X_HIGH - 1) * i) / 55)
      .map((x) => `${xOf(x).toFixed(1)},${yOf(f(x)).toFixed(1)}`)
      .join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.rubber.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line
        x1={CHART.left}
        y1={yOf(0)}
        x2={CHART.right}
        y2={yOf(0)}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="3 3"
      />
      {[1, 1.2, 1.4, 1.6, 1.8, 2].map((x) => (
        <text key={x} x={xOf(x)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(x, 1, locale)}
        </text>
      ))}
      {[0, 0.1, 0.2].map((dk) => (
        <text key={dk} x={CHART.left - 4} y={yOf(dk) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(dk, 1, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 3} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.rubber.trick.axis_x")}
      </text>
      <text x={4} y={11} fontSize={9} className="fill-current">
        {t("experiments.rubber.trick.axis_dk")}
      </text>
      <polyline
        points={line((x) => chainsK(ref, x))}
        fill="none"
        stroke={hue(1)}
        strokeWidth={1.5}
        strokeDasharray="5 4"
      />
      <polyline points={line((x) => quickK(ref, 1, x) - ref)} fill="none" stroke={hue(0)} strokeWidth={2} />
      {JOULE_TABLE.map(([pounds, inches, dk]) => (
        <circle key={pounds} cx={xOf(inches / 4)} cy={yOf(dk)} r={3.5} fill={hue(2)} />
      ))}
      <text x={xOf(1.62)} y={yOf(chainsK(ref, 1.62)) - 8} fontSize={9} fill={hue(1)} textAnchor="end">
        {t("experiments.rubber.trick.chains")}
      </text>
      <text x={xOf(1.95)} y={yOf(quickK(ref, 1, 1.95) - ref) + 16} fontSize={9} fill={hue(0)}>
        {t("experiments.rubber.trick.model")}
      </text>
      <text x={xOf(1.05)} y={yOf(0.05)} fontSize={9} fill={hue(2)}>
        {t("experiments.rubber.trick.joule")}
      </text>
    </svg>
  );
}
