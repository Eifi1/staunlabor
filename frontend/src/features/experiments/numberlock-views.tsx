/**
 * The drawings of the combination lock (`experiments.numberlock`): `LockView`, the notched discs side by side under the bolt with
 * its teeth, the numbers that stand on them, and what the lock says of each; and `ChanceChart`, the chance to be done after so many
 * tries, for both locks.
 *
 * Apart from `numberlock-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state. Every number
 * drawn is the port's (`simulate/numberlock.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { chances, figures, type Setup, type Shown } from "./simulate/numberlock";
import { STAGE, VIEW_FRAME } from "./stage";

const DISC_HUE = 0;
const WHOLE_HUE = 3;
const WHEELS_HUE = 2;

/** The lock in its own units: the discs' middle line, their greatest radius and column, the notches' depth, the teeth and the bolt. */
const LOCK = { width: 360, height: 228, cy: 130, radius: 36, column: 85, span: 344, notch: 10, tooth: 14, bolt: 10 };
/** Half a notch's width in degrees: this share of a position's step, within these bounds, so that it can be seen. */
const NOTCH = { share: 0.3, least: 4.5, most: 14 };
/** From more positions than this on a wheel the notch is drawn wider than it is; the page says so. */
export const TRUE_NOTCHES = 20;
/** A wheel that changes its number more often than this a second is drawn as a blur, s⁻¹. */
const BLUR_FROM = 3;

const turned = (degrees: number, r: number) => {
  const a = (degrees * Math.PI) / 180;
  return `${(r * Math.sin(a)).toFixed(2)},${(-r * Math.cos(a)).toFixed(2)}`;
};

/** Half a notch's width, degrees. */
const halfNotch = (positions: number) => Math.min(NOTCH.most, Math.max(NOTCH.least, (NOTCH.share * 360) / positions));

/** A disc's outline with its notch at the top, `half` degrees to each side. */
function notched(r: number, half: number): string {
  const inner = r - LOCK.notch;
  return `M${turned(half, r)} A${r},${r} 0 1 1 ${turned(-half, r)} L${turned(-half, inner)} L${turned(half, inner)} Z`;
}

/** One wheel as the page draws it: its middle, its radius and what the lock is set to. */
interface WheelState {
  x: number;
  /** Where its notch stands, and what it shows. */
  notch: number;
  shown: Shown;
  /** It turns too fast for the eye. */
  blurred: boolean;
}

/** One wheel's disc, turned so that the shown number's place is at the top; or a blurred ring. */
function Disc({ wheel, r, positions }: { wheel: WheelState; r: number; positions: number }) {
  const hue = useChartHue();
  const step = 360 / positions;
  // Between two numbers until its turn: half a step before the first.
  const angle = (wheel.notch - (wheel.shown ?? -0.5)) * step;
  const color = hue(DISC_HUE);
  return (
    <g transform={`translate(${wheel.x.toFixed(1)},${LOCK.cy})`}>
      {wheel.blurred ? (
        <circle r={r - LOCK.notch / 2} fill="none" stroke={color} strokeOpacity={0.35} strokeWidth={LOCK.notch} />
      ) : (
        <path
          d={notched(r, halfNotch(positions))}
          transform={`rotate(${angle.toFixed(2)})`}
          fill={color}
          fillOpacity={0.35}
          stroke={color}
          strokeWidth={2}
        />
      )}
      <circle r={3} fill="currentColor" />
    </g>
  );
}

/** What stands on a wheel, and under it whether the lock says that it stands right. */
function Reading({ wheel, tells }: { wheel: WheelState; tells: boolean }) {
  const locale = useLocale();
  const { x, notch, shown, blurred } = wheel;
  return (
    <g textAnchor="middle" fill="var(--text-primary)">
      <text x={x} y={LOCK.cy + 62} fontSize={20} fontWeight={600}>
        {blurred ? "•" : shown === null ? "–" : formatNumber(shown, 0, locale)}
      </text>
      {tells && shown === notch && (
        <text x={x} y={LOCK.cy + 84} fontSize={16} fontWeight={700} data-testid="told">
          ✓
        </text>
      )}
    </g>
  );
}

/** The lock from the front, its discs laid side by side: the bolt's teeth rest on them, or have sunk into the notches. `rate` is how
 *  many tries a second the machine makes just now, 0 at rest. */
export function LockView({
  setup,
  shown,
  open,
  covered = false,
  rate = 0,
}: {
  setup: Setup;
  shown: readonly Shown[];
  open: boolean;
  covered?: boolean;
  rate?: number;
}) {
  const { t } = useTranslation();
  const { code } = figures(setup);
  const { wheels, positions, way } = setup;
  const column = Math.min(LOCK.column, LOCK.span / wheels);
  const r = Math.min(LOCK.radius, column / 2 - 4);
  const left = (LOCK.width - wheels * column) / 2;
  const drawn: WheelState[] = code.map((notch, wheel) => ({
    x: left + (wheel + 0.5) * column,
    notch,
    shown: shown[wheel],
    // The last wheel changes at every try, the one before it at every M-th, and so on.
    blurred: way === "whole" && rate / positions ** (wheels - 1 - wheel) > BLUR_FROM,
  }));
  const wide = 2 * r * Math.sin((halfNotch(positions) * Math.PI) / 180) * 0.6;
  // The teeth stand on the rims, or a notch deeper.
  const teeth = LOCK.cy - r + (open ? LOCK.notch : 0);
  const bar = teeth - LOCK.tooth;
  // The housing's upper edge: the bolt shows above it, and has sunk behind it once it is open.
  const edge = LOCK.cy - r - LOCK.tooth + 2;
  return (
    <svg
      viewBox={`0 0 ${LOCK.width} ${LOCK.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={t("experiments.numberlock.view_lock")}
    >
      <text x={LOCK.width / 2} y={30} textAnchor="middle" fontSize={16} fontWeight={700} fill="var(--text-primary)">
        {t(`experiments.numberlock.scene.${open ? "open" : "closed"}`)}
      </text>
      {!covered && drawn.map((wheel) => <Disc key={wheel.x} wheel={wheel} r={r} positions={positions} />)}
      <g fill="currentColor" data-testid={open ? "bolt-down" : "bolt-up"}>
        <rect x={left} y={bar - LOCK.bolt} width={wheels * column} height={LOCK.bolt} rx={2} />
        {drawn.map(({ x }) => (
          <rect key={x} x={x - wide / 2} y={bar - 1} width={wide} height={LOCK.tooth + 1} />
        ))}
      </g>
      {covered && (
        <rect
          x={left}
          y={edge}
          width={wheels * column}
          height={LOCK.height - edge - 6}
          rx={8}
          fill="var(--bg-surface)"
          stroke="currentColor"
          data-testid="cover"
        />
      )}
      {drawn.map((wheel) => (
        <Reading key={wheel.x} wheel={wheel} tells={way === "wheels"} />
      ))}
    </svg>
  );
}

/** The chart in its own units, and how many points a curve has. */
const CHART = { width: 360, height: 212, left: 50, right: 336, top: 16, bottom: 166, points: 90 };
const RAISED = ["⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹"];
const raised = (n: number) => [...String(n)].map((digit) => RAISED[Number(digit)]).join("");
const level = (chance: number) => CHART.bottom - chance * (CHART.bottom - CHART.top);

/** The chance to have found the number after so many tries, their axis logarithmic; `tries` marks where the machine is. */
export function ChanceChart({ setup, tries }: { setup: Setup; tries: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { wheels, positions, way } = setup;
  const { settings } = figures(setup);
  const across = (k: number) => CHART.left + (Math.log(k) / Math.log(settings)) * (CHART.right - CHART.left);
  const curves = useMemo(() => {
    const lock: Setup = { wheels, positions, way: "whole", try_s: 1, seed: 0 };
    const { settings: all } = figures(lock);
    const at = Array.from({ length: CHART.points + 1 }, (_, i) => Math.round(all ** (i / CHART.points)));
    const ks = [...new Set(at)];
    return chances(lock, ks).map(([whole, each], i) => ({ k: ks[i], whole, wheels: each }));
  }, [wheels, positions]);
  const line = (of: "whole" | "wheels") =>
    curves
      .map((point, i) => `${i === 0 ? "M" : "L"}${across(point.k).toFixed(1)},${level(point[of]).toFixed(1)}`)
      .join(" ");
  const now = tries > 0 ? chances(setup, [tries])[0][way === "whole" ? 0 : 1] : null;
  const decades = Math.floor(Math.log10(settings) + 1e-9);
  const every = Math.ceil((decades + 1) / 7);
  const ticks = Array.from({ length: Math.floor(decades / every) + 1 }, (_, i) => i * every);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      role="img"
      aria-label={t("experiments.numberlock.view_chart")}
      data-no-dock
    >
      <g stroke="currentColor" fontSize={12}>
        {[0, 0.5, 1].map((share) => (
          <g key={share}>
            <line
              x1={CHART.left}
              x2={CHART.right}
              y1={level(share)}
              y2={level(share)}
              strokeOpacity={share === 0 ? 1 : 0.25}
            />
            <text x={CHART.left - 6} y={level(share) + 4} textAnchor="end" fill="currentColor" stroke="none">
              {formatNumber(100 * share, 0, locale)} %
            </text>
          </g>
        ))}
        {ticks.map((power) => (
          <g key={power}>
            <line x1={across(10 ** power)} x2={across(10 ** power)} y1={CHART.bottom} y2={CHART.bottom + 5} />
            <text x={across(10 ** power)} y={CHART.bottom + 19} textAnchor="middle" fill="currentColor" stroke="none">
              {power === 0 ? "1" : `10${raised(power)}`}
            </text>
          </g>
        ))}
      </g>
      <text
        x={(CHART.left + CHART.right) / 2}
        y={CHART.bottom + 38}
        fontSize={12}
        textAnchor="middle"
        fill="currentColor"
      >
        {t("experiments.numberlock.chart.tries")}
      </text>
      <path d={line("wheels")} fill="none" stroke={hue(WHEELS_HUE)} strokeWidth={2.5} strokeDasharray="7 4" />
      <path d={line("whole")} fill="none" stroke={hue(WHOLE_HUE)} strokeWidth={2.5} />
      {now !== null && (
        <circle
          cx={across(tries)}
          cy={level(now)}
          r={5}
          fill={hue(way === "whole" ? WHOLE_HUE : WHEELS_HUE)}
          stroke="var(--text-primary)"
          strokeWidth={1.5}
          data-testid="now"
        />
      )}
    </svg>
  );
}

/** Which curve is which, under the chart, where every language has room. */
export function ChanceLegend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curves = [
    { key: "whole", color: hue(WHOLE_HUE), dash: undefined },
    { key: "wheels", color: hue(WHEELS_HUE), dash: "7 4" },
  ];
  return (
    <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {curves.map(({ key, color, dash }) => (
        <span key={key} className="inline-flex items-center gap-2">
          <svg viewBox="0 0 28 6" className="h-1.5 w-7" aria-hidden>
            <line x1={0} y1={3} x2={28} y2={3} stroke={color} strokeWidth={3} strokeDasharray={dash} />
          </svg>
          {t(`experiments.numberlock.chart.${key}`)}
        </span>
      ))}
    </div>
  );
}
