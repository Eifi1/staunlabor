/**
 * The drawings of the dice nobody can know: `SceneView` (where the bits come from, the seeds that still fit, the last
 * bits and the machine's bets on them), `BetsView` (the share of bets won), `PairsView` (von Neumann's pairs behind the
 * uneven mirror) and `TimesView` (how long trying every seed takes).
 *
 * Apart from `quantumdice-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `quantumdice-sections.tsx` the text below it, and this file the drawings. Every bit, bet and number
 * drawn is the port's (`simulate/quantumdice.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { MOST_BITS, searchS, type Source, type Turn } from "./simulate/quantumdice";
import { STAGE, VIEW_FRAME } from "./stage";

const LIGHT_HUE = 1;
const WON_HUE = 2;
const SEEDS_HUE = 0;

/** The scene in its own units: the source on the left, the seeds on the right, the last bits below. */
const SCENE = { width: 560, height: 282, columns: 20, left: 20, pitch: 26, cell: 22 };
const MIRROR = { x: 130, y: 100 };
const LAMP_X = 34;
/** The two places a bit shows up, 0 and 1: the photon's detectors, or a computer's two lamps. */
const DETECTORS = [
  { x: 130, y: 30 },
  { x: 236, y: 100 },
];
const LAMPS = [
  { x: 92, y: 122 },
  { x: 178, y: 122 },
];
const SEEDS = { left: 300, right: 540 };

/** One of the two outlets, lit while the last bit is its own. */
function Outlet({ x, y, bit, lit }: { x: number; y: number; bit: number; lit: boolean }) {
  const hue = useChartHue();
  return (
    <>
      <rect
        x={x - 17}
        y={y - 17}
        width={34}
        height={34}
        rx={5}
        fill={hue(LIGHT_HUE)}
        fillOpacity={lit ? 0.35 : 0}
        stroke="currentColor"
        strokeWidth={lit ? 2.5 : 1.2}
      />
      <text x={x} y={y + 6} fontSize={18} fontWeight={lit ? 700 : 400} textAnchor="middle" className="fill-current">
        {bit}
      </text>
    </>
  );
}

/** Where the photon is, `flight` from 0 at the lamp over ½ at the mirror to 1 at its detector. */
function photonAt(flight: number, bit: number): { cx: number; cy: number } {
  if (flight < 0.5) return { cx: LAMP_X + 2 * flight * (MIRROR.x - LAMP_X), cy: MIRROR.y };
  const way = 2 * flight - 1;
  const to = DETECTORS[bit];
  return { cx: MIRROR.x + way * (to.x - MIRROR.x), cy: MIRROR.y + way * (to.y - MIRROR.y) };
}

/** The lamp, the half-silvered mirror and its two detectors, with the photon under way. */
function PhotonSource({ last, next, flight }: { last: number | null; next: number | null; flight: number }) {
  const hue = useChartHue();
  const beam = { stroke: hue(LIGHT_HUE), strokeOpacity: 0.5, strokeWidth: 2 };
  return (
    <>
      <line x1={LAMP_X} y1={MIRROR.y} x2={DETECTORS[1].x - 17} y2={MIRROR.y} {...beam} />
      <line x1={MIRROR.x} y1={MIRROR.y} x2={MIRROR.x} y2={DETECTORS[0].y + 17} {...beam} />
      <rect x={16} y={MIRROR.y - 12} width={LAMP_X - 16} height={24} rx={3} fill="currentColor" />
      <line
        x1={MIRROR.x - 20}
        y1={MIRROR.y + 20}
        x2={MIRROR.x + 20}
        y2={MIRROR.y - 20}
        stroke="currentColor"
        strokeWidth={4}
        strokeDasharray="6 3"
      />
      {DETECTORS.map((at, bit) => (
        <Outlet key={bit} {...at} bit={bit} lit={last === bit} />
      ))}
      {next !== null && flight > 0 && (
        <circle data-testid="photon" {...photonAt(flight, next)} r={6} fill={hue(LIGHT_HUE)} stroke="currentColor" />
      )}
    </>
  );
}

/** The computer's rule, or the first digits of π, with a lamp for each bit. */
function ReckonedSource({ source, last }: { source: "computer" | "pi"; last: number | null }) {
  return (
    <>
      <rect x={20} y={24} width={230} height={50} rx={6} fill="none" stroke="currentColor" strokeWidth={2} />
      <text x={135} y={55} fontSize={18} textAnchor="middle" className="fill-current">
        {source === "pi" ? "π = 11.0010010000…" : "X → 16807 · X"}
      </text>
      {LAMPS.map((at, bit) => (
        <g key={bit}>
          <line x1={at.x} y1={74} x2={at.x} y2={at.y - 17} stroke="currentColor" strokeWidth={1.2} />
          <Outlet {...at} bit={bit} lit={last === bit} />
        </g>
      ))}
    </>
  );
}

/** How many seeds still fit, as a number and as a bar one bit shorter at every halving. */
function Seeds({ left, only, seedBits }: { left: number; only: number | null; seedBits: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.quantumdice.scene.${key}`, o);
  const width = SEEDS.right - SEEDS.left;
  const filled = left === 0 ? 0 : Math.max(4, (width * Math.log2(left)) / seedBits);
  return (
    <>
      <text x={SEEDS.left} y={32} fontSize={16} className="fill-current">
        {s("fitting")}
      </text>
      <text data-testid="left" x={SEEDS.left} y={72} fontSize={34} fontWeight={600} className="fill-current">
        {formatNumber(left, 0, locale)}
      </text>
      <rect x={SEEDS.left} y={88} width={width} height={12} rx={3} fill="none" stroke="currentColor" />
      <rect x={SEEDS.left} y={88} width={filled} height={12} rx={3} fill={hue(SEEDS_HUE)} />
      <text x={SEEDS.left} y={124} fontSize={16} className="fill-current">
        {only !== null ? s("only", { seed: formatNumber(only, 0, locale) }) : left === 0 ? s("none") : ""}
      </text>
    </>
  );
}

/** One field of the two rows: a bit that fell, a bet won (filled), a bet lost (dashed), or the one still open. */
function Cell({
  at,
  y,
  digit,
  kind,
}: {
  at: number;
  y: number;
  digit: string;
  kind: "fell" | "won" | "lost" | "open";
}) {
  const hue = useChartHue();
  const x = SCENE.left + at * SCENE.pitch;
  const won = kind === "won";
  return (
    <>
      <rect
        x={x}
        y={y}
        width={SCENE.cell}
        height={SCENE.cell}
        rx={4}
        fill={won ? hue(WON_HUE) : "none"}
        stroke={won ? "none" : "currentColor"}
        strokeWidth={kind === "open" ? 2.5 : 1.2}
        strokeDasharray={kind === "lost" ? "3 2" : undefined}
      />
      <text
        x={x + SCENE.cell / 2}
        y={y + 16}
        fontSize={15}
        fontWeight={won ? 600 : 400}
        textAnchor="middle"
        fill={won ? "white" : "currentColor"}
      >
        {digit}
      </text>
    </>
  );
}

/** The source, the seeds that still fit, and the last bits with the machine's bets, the next one laid already. */
export function SceneView({
  source,
  seedBits,
  turns,
  bits,
  left,
  only,
  flight,
}: {
  source: Source;
  seedBits: number;
  turns: readonly Turn[];
  bits: number;
  left: number;
  only: number | null;
  /** How far the next photon has come, 0 to 1. */
  flight: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.quantumdice.scene.${key}`, o);
  const last = bits > 0 ? turns[bits - 1].bit : null;
  const next = bits < MOST_BITS ? turns[bits].bit : null;
  const first = Math.max(0, Math.min(bits + 1, MOST_BITS) - SCENE.columns);
  const shown = turns.slice(first, first + SCENE.columns).filter((_, i) => first + i <= bits);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.quantumdice.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {source === "photon" ? (
        <PhotonSource last={last} next={next} flight={flight} />
      ) : (
        <ReckonedSource source={source} last={last} />
      )}
      <Seeds left={left} only={only} seedBits={seedBits} />
      <text x={SCENE.left} y={176} fontSize={16} className="fill-current">
        {s("fell")}
      </text>
      <text x={SEEDS.right} y={176} fontSize={16} textAnchor="end" className="fill-current">
        {s("bit", { n: formatNumber(bits, 0, locale) })}
      </text>
      <text x={SCENE.left} y={234} fontSize={16} className="fill-current">
        {s("bet")}
      </text>
      {shown.map((turn, i) => {
        const open = first + i === bits;
        return (
          <g key={first + i} data-testid={open ? "open" : undefined}>
            <Cell at={i} y={184} digit={open ? "?" : String(turn.bit)} kind="fell" />
            <Cell
              at={i}
              y={242}
              digit={String(turn.bet)}
              kind={open ? "open" : turn.bet === turn.bit ? "won" : "lost"}
            />
          </g>
        );
      })}
    </svg>
  );
}

const CHART = { width: 560, height: 236, left: 62, right: 540, top: 18, foot: 186 };

/** The share of bets won up to each bit, against one half. */
export function BetsView({ turns, bits }: { turns: readonly Turn[]; bits: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (n: number) => CHART.left + ((CHART.right - CHART.left) * n) / MOST_BITS;
  const y = (share: number) => CHART.foot - (CHART.foot - CHART.top) * share;
  const points: string[] = [];
  let won = 0;
  for (let i = 0; i < bits; i += 1) {
    if (turns[i].bet === turns[i].bit) won += 1;
    points.push(`${x(i + 1).toFixed(1)},${y(won / (i + 1)).toFixed(1)}`);
  }
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.quantumdice.view_bets")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {[0, 0.5, 1].map((share) => (
        <g key={share}>
          <line
            x1={CHART.left}
            y1={y(share)}
            x2={CHART.right}
            y2={y(share)}
            stroke="currentColor"
            strokeOpacity={share === 0.5 ? 0.9 : 0.4}
            strokeDasharray={share === 0.5 ? "6 4" : undefined}
          />
          <text x={CHART.left - 8} y={y(share) + 5} fontSize={15} textAnchor="end" className="fill-current">
            {`${formatNumber(100 * share, 0, locale)} %`}
          </text>
        </g>
      ))}
      {[0, 50, 100, 150, 200].map((n) => (
        <text key={n} x={x(n)} y={CHART.foot + 20} fontSize={15} textAnchor="middle" className="fill-current">
          {formatNumber(n, 0, locale)}
        </text>
      ))}
      <text x={(CHART.left + CHART.right) / 2} y={228} fontSize={15} textAnchor="middle" className="fill-current">
        {t("experiments.quantumdice.bets.axis")}
      </text>
      {points.length > 0 && (
        <polyline points={points.join(" ")} fill="none" stroke={hue(WON_HUE)} strokeWidth={3} strokeLinejoin="round" />
      )}
      {points.length > 0 && (
        <circle
          cx={points[points.length - 1].split(",")[0]}
          cy={points[points.length - 1].split(",")[1]}
          r={5}
          fill={hue(WON_HUE)}
        />
      )}
    </svg>
  );
}

const PAIRS = { width: 560, height: 190, across: 8, left: 24, pitch: 66, cell: 24, top: 14, row: 90 };

/** The first pairs behind the uneven mirror, and under each the bit it leaves, or a dash. */
export function PairsView({ raw }: { raw: readonly number[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const pairs = Array.from({ length: raw.length / 2 }, (_, i) => [raw[2 * i], raw[2 * i + 1]]);
  return (
    <svg
      viewBox={`0 0 ${PAIRS.width} ${PAIRS.height}`}
      role="img"
      aria-label={t("experiments.quantumdice.view_pairs")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {pairs.map(([a, b], i) => {
        const x = PAIRS.left + (i % PAIRS.across) * PAIRS.pitch;
        const y = PAIRS.top + Math.floor(i / PAIRS.across) * PAIRS.row;
        const kept = a !== b;
        const middle = x + PAIRS.cell;
        return (
          <g key={i} data-testid={kept ? "kept" : "dropped"} fontSize={16} textAnchor="middle">
            {[a, b].map((bit, k) => (
              <g key={k} opacity={kept ? 1 : 0.6}>
                <rect
                  x={x + k * PAIRS.cell}
                  y={y}
                  width={PAIRS.cell}
                  height={PAIRS.cell}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.2}
                />
                <text x={x + (k + 0.5) * PAIRS.cell} y={y + 18} className="fill-current">
                  {bit}
                </text>
              </g>
            ))}
            {kept ? (
              <>
                <rect x={middle - 12} y={y + 36} width={PAIRS.cell} height={PAIRS.cell} rx={4} fill={hue(WON_HUE)} />
                <text x={middle} y={y + 54} fill="white" fontWeight={600}>
                  {a}
                </text>
              </>
            ) : (
              <text x={middle} y={y + 54} className="fill-current">
                –
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

const TIMES = { width: 560, height: 176, bar: 104, longest: 250, row: 40 };
/** The seeds' lengths the times are drawn for, in bits: the page's longest, and three a computer might use. */
const LENGTHS = [16, 32, 64, 128];
const YEAR_S = 365.25 * 86_400;

const raised = (power: number) => [...String(power)].map((digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(digit)]).join("");

/** How long trying every seed takes: the bars are the seeds' lengths, the words the times. */
export function TimesView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const time = (seconds: number) => {
    if (seconds < 1e-3) return `${formatNumber(seconds * 1e6, 1, locale)} µs`;
    if (seconds < 1e5) return `${formatNumber(seconds, 1, locale)} s`;
    const years = seconds / YEAR_S;
    const power = Math.floor(Math.log10(years));
    const shown =
      years < 1e6
        ? formatNumber(years, 0, locale)
        : `${formatNumber(years / 10 ** power, 1, locale)} · 10${raised(power)}`;
    return t("experiments.quantumdice.times.years", { years: shown });
  };
  return (
    <svg
      viewBox={`0 0 ${TIMES.width} ${TIMES.height}`}
      role="img"
      aria-label={t("experiments.quantumdice.view_times")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {LENGTHS.map((bits, i) => {
        const y = 14 + i * TIMES.row;
        const length = (TIMES.longest * bits) / LENGTHS[LENGTHS.length - 1];
        return (
          <g key={bits} fontSize={17}>
            <text x={TIMES.bar - 10} y={y + 19} textAnchor="end" className="fill-current">
              {t("experiments.quantumdice.times.bits", { n: formatNumber(bits, 0, locale) })}
            </text>
            <rect x={TIMES.bar} y={y} width={length} height={26} rx={3} fill={hue(SEEDS_HUE)} />
            <text x={TIMES.bar + length + 12} y={y + 19} className="fill-current">
              {time(searchS(bits))}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
