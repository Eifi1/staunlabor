/**
 * The drawings of the safe three of five open: `SafeView`, `LocksView`, `FanView`.
 *
 * Apart from `secretshare-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state
 * and the play, `secretshare-sections.tsx` the text. Every number in the drawings is the port's
 * (`simulate/secretshare.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { fan, PEOPLE, type Safe, type SafeFigures } from "./simulate/secretshare";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the shares, the number that fits, the one that does not. */
const SHARE_HUE = 0;
const FIT_HUE = 2;
const MISS_HUE = 4;

/** The play's drawing in its own units: the places 0 (the safe) to 5 across, the numbers up, the strip at the foot. */
const PLOT = { left: 56, right: 336, top: 22, base: 186 };
const STRIP = { left: 40, right: 326, top: 260, height: 12 };
/** Points a curve is drawn with: some twenty from one edge of the roll to the other where it is steepest. */
const SAMPLES = 600;

const across = (x: number) => PLOT.left + (x / PEOPLE.length) * (PLOT.right - PLOT.left);
const up = (value: number, most: number) => PLOT.base - (value / most) * (PLOT.base - PLOT.top);

/** The curve as it runs on a roll of `prime` numbers: out at the top, in again at the bottom. */
function rolled(start: number, a1: number, a2: number, prime: number): string {
  const point = (x: number, value: number) => `${across(x).toFixed(1)} ${up(value, prime).toFixed(1)}`;
  let path = "";
  let [before, turn] = [start, 0];
  for (let i = 0; i <= SAMPLES; i++) {
    const x = (i / SAMPLES) * PEOPLE.length;
    const value = start + a1 * x + a2 * x * x;
    const now = Math.floor(value / prime);
    if (i === 0) path = `M ${point(0, value - now * prime)}`;
    else if (now !== turn) {
      // Drawn to the roll's very edge, and on from the other one.
      const rises = now > turn;
      const share = (Math.max(now, turn) * prime - before) / (value - before);
      const edge = ((i - 1 + share) / SAMPLES) * PEOPLE.length;
      path += ` L ${point(edge, rises ? prime : 0)} M ${point(edge, rises ? 0 : prime)}`;
    }
    if (i > 0) path += ` L ${point(x, value - now * prime)}`;
    [before, turn] = [value, now];
  }
  return path;
}

/** The curve in plain numbers, as far as it stays in the drawing. */
function flat(start: number, a1: number, a2: number, most: number): string {
  let path = "";
  let inside = false;
  for (let i = 0; i <= SAMPLES / 4; i++) {
    const x = (i / (SAMPLES / 4)) * PEOPLE.length;
    const value = start + a1 * x + a2 * x * x;
    const here = value >= 0 && value <= most;
    if (here) path += `${inside ? " L" : " M"} ${across(x).toFixed(1)} ${up(value, most).toFixed(1)}`;
    inside = here;
  }
  return path;
}

/** The numbers still possible, a mark for each on a strip of all of them; while they are tried, only those so far. */
function Strip({ possible, prime, tried }: { possible: readonly number[]; prime: number; tried: number | null }) {
  const hue = useChartHue();
  const locale = useLocale();
  const wide = (STRIP.right - STRIP.left) / prime;
  const marks = possible
    .filter((n) => tried === null || n <= tried)
    .map((n) => `M ${(STRIP.left + (n + 0.5) * wide).toFixed(2)} ${STRIP.top} v ${STRIP.height}`)
    .join(" ");
  return (
    <g>
      <rect
        x={STRIP.left}
        y={STRIP.top}
        width={STRIP.right - STRIP.left}
        height={STRIP.height}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      <path d={marks} stroke={hue(FIT_HUE)} strokeWidth={Math.max(0.8 * wide, 0.18)} fill="none" />
      <text x={STRIP.left - 5} y={STRIP.top + 10} fontSize={10} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={STRIP.right + 4} y={STRIP.top + 10} fontSize={10} className="fill-current">
        {formatNumber(prime - 1, 0, locale)}
      </text>
    </g>
  );
}

/** The safe under the curve's start, its door ajar once it is open. */
function SafeBox({ number, open, label }: { number: number; open: boolean; label: string }) {
  const hue = useChartHue();
  const color = open ? hue(FIT_HUE) : "currentColor";
  return (
    <g>
      <rect x={34} y={195} width={44} height={28} rx={3} fill="var(--bg-surface-2)" stroke={color} strokeWidth={2.5} />
      {open ? (
        <path d="M 34 195 L 20 190 V 228 L 34 223" fill="var(--bg-surface-2)" stroke={color} strokeWidth={2} />
      ) : (
        <circle cx={73} cy={209} r={1.8} fill={color} />
      )}
      <text x={53} y={214} fontSize={13} fontWeight={700} textAnchor="middle" className="fill-current" data-number>
        {number}
      </text>
      <text x={56} y={238} fontSize={11} textAnchor="middle" className="fill-current">
        {label}
      </text>
    </g>
  );
}

/** A person under their place: there with their share, or away with a question mark. */
function Person({ x, share, here }: { x: number; share: string; here: boolean }) {
  const hue = useChartHue();
  const color = here ? hue(SHARE_HUE) : "currentColor";
  const at = across(x);
  return (
    <g>
      <g opacity={here ? 1 : 0.45}>
        <circle cx={at} cy={199} r={5} fill={here ? color : "none"} stroke={color} strokeWidth={1.5} />
        <path
          d={`M ${at - 9} 220 a 9 13 0 0 1 18 0 Z`}
          fill={here ? color : "none"}
          stroke={color}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      </g>
      <text x={at} y={234} fontSize={11} textAnchor="middle" className="fill-current">
        {x}
      </text>
      <text x={at} y={250} fontSize={12} fontWeight={600} textAnchor="middle" fill={here ? color : "currentColor"}>
        {here ? share : "?"}
      </text>
    </g>
  );
}

/**
 * The curve tried: from the number at the safe through the first two shares there are, the shares as points, the people
 * below, and at the foot which numbers are still possible. With remainders the drawing is a roll laid flat.
 */
export function SafeView({ safe, shown, tried }: { safe: Safe; shown: SafeFigures; tried: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { a1, a2, fits, missed } = shown.trial;
  const plain = safe.reckoning === "plain";
  const top = plain ? Math.max(safe.prime - 1, ...shown.shares) : safe.prime - 1;
  // A little room over the largest plain share; the roll's edge is the prime itself.
  const most = plain ? top * 1.06 : safe.prime;
  const curve = useMemo(
    () => (plain ? flat(safe.guess, a1, a2, most) : rolled(safe.guess, a1, a2, safe.prime)),
    [plain, safe.guess, safe.prime, a1, a2, most],
  );
  const color = hue(fits ? FIT_HUE : MISS_HUE);
  const w = (value: number) => formatNumber(value, 0, locale);
  return (
    <svg
      viewBox="0 0 360 280"
      role="img"
      aria-label={t("experiments.secretshare.view_safe")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={8} y={13} fontSize={11} className="fill-current">
        {t("experiments.secretshare.scene.share")}
      </text>
      <path
        d={`M ${PLOT.left} ${PLOT.top} H ${PLOT.right} M ${PLOT.left} ${PLOT.base} H ${PLOT.right}`}
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray={plain ? undefined : "5 4"}
      />
      {[0, ...PEOPLE].map((x) => (
        <line
          key={x}
          x1={across(x)}
          y1={PLOT.top}
          x2={across(x)}
          y2={PLOT.base}
          stroke="currentColor"
          strokeOpacity={x === 0 ? 0.7 : 0.2}
        />
      ))}
      {[0, top].map((value) => (
        <text key={value} x={48} y={up(value, most) + 4} fontSize={10} textAnchor="end" className="fill-current">
          {w(value)}
        </text>
      ))}
      <path d={curve} fill="none" stroke={color} strokeWidth={1.8} strokeDasharray={fits ? undefined : "6 3"} />
      <circle
        cx={PLOT.left}
        cy={up(safe.guess, most)}
        r={5}
        fill="var(--bg-surface-2)"
        stroke={color}
        strokeWidth={2.5}
      />
      {safe.present.map((x) => (
        <g key={x}>
          <circle cx={across(x)} cy={up(shown.shares[x - 1], most)} r={4.5} fill={hue(SHARE_HUE)} />
          {missed.includes(x) && (
            <circle
              cx={across(x)}
              cy={up(shown.shares[x - 1], most)}
              r={8}
              fill="none"
              stroke={hue(MISS_HUE)}
              strokeWidth={1.5}
            />
          )}
        </g>
      ))}
      <SafeBox
        number={safe.guess}
        open={shown.opened !== null && shown.opened === safe.guess}
        label={t("experiments.secretshare.scene.safe")}
      />
      {PEOPLE.map((x) => (
        <Person key={x} x={x} share={w(shown.shares[x - 1])} here={safe.present.includes(x)} />
      ))}
      <Strip possible={shown.possible} prime={safe.prime} tried={tried} />
    </svg>
  );
}

/** The cabinet's table in its own units: a row for each person, a column for each padlock. */
const TABLE = { left: 28, right: 350, top: 26, height: 154 };

/** Who holds a key to which padlock: a filled field is a key. */
export function LocksView({ people, without }: { people: number; without: readonly (readonly number[])[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const tall = TABLE.height / people;
  const wide = (TABLE.right - TABLE.left) / without.length;
  // With hundreds of padlocks a gap would eat the field.
  const gap = wide > 6 ? 1.5 : 0;
  const rows = useMemo(() => Array.from({ length: people }, (_, i) => i + 1), [people]);
  const keys = useMemo(
    () =>
      rows
        .flatMap((person) =>
          without.map((group, lock) => {
            if (group.includes(person)) return "";
            const [x, y] = [TABLE.left + lock * wide, TABLE.top + (person - 1) * tall];
            return `M ${x.toFixed(2)} ${y.toFixed(2)} h ${(wide - gap).toFixed(2)} v ${(tall - 1.5).toFixed(2)} h ${(gap - wide).toFixed(2)} Z`;
          }),
        )
        .join(" "),
    [rows, without, wide, tall, gap],
  );
  return (
    <svg
      viewBox="0 0 360 190"
      role="img"
      aria-label={t("experiments.secretshare.view_locks")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={TABLE.left} y={16} fontSize={11} className="fill-current">
        {t("experiments.secretshare.scene.locks")}
      </text>
      <rect
        x={TABLE.left - 2}
        y={TABLE.top - 2}
        width={TABLE.right - TABLE.left + 3}
        height={TABLE.height + 3}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <path d={keys} fill={hue(SHARE_HUE)} />
      {rows.map((person) => (
        <text
          key={person}
          x={TABLE.left - 7}
          y={TABLE.top + (person - 0.5) * tall + 3.5}
          fontSize={10}
          textAnchor="end"
          className="fill-current"
        >
          {person}
        </text>
      ))}
    </svg>
  );
}

/** The trick's safe: 37 again, on a curve so flat that the whole fan is seen. Two of its shares are known. */
const FAN_SAFE: Safe = {
  secret: 37,
  a1: 2,
  a2: 2,
  prime: 101,
  reckoning: "plain",
  present: [2, 4],
  guess: 37,
};
const FAN_GUESSES: readonly number[] = [0, 12, 25, 37, 50, 62, 75, 87, 100];
const FAN_MOST = 125;

/** Curves from every height at the safe through the same two points; the third person's point lies on one of them. */
export function FanView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const curves = useMemo(() => fan(FAN_SAFE, FAN_GUESSES), []);
  const third = FAN_SAFE.secret + FAN_SAFE.a1 * 5 + FAN_SAFE.a2 * 25;
  const known = FAN_SAFE.present.map((x) => [x, FAN_SAFE.secret + FAN_SAFE.a1 * x + FAN_SAFE.a2 * x * x] as const);
  return (
    <svg
      viewBox="0 0 360 226"
      role="img"
      aria-label={t("experiments.secretshare.view_fan")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path
        d={`M ${PLOT.left} ${PLOT.top} V ${PLOT.base} H ${PLOT.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      {curves.map(({ a1, a2 }, i) => {
        const right = FAN_GUESSES[i] === FAN_SAFE.secret;
        return (
          <path
            key={FAN_GUESSES[i]}
            d={flat(FAN_GUESSES[i], a1, a2, FAN_MOST)}
            fill="none"
            stroke={right ? hue(FIT_HUE) : "currentColor"}
            strokeOpacity={right ? 1 : 0.45}
            strokeWidth={right ? 2.5 : 1.2}
          />
        );
      })}
      {known.map(([x, value]) => (
        <circle key={x} cx={across(x)} cy={up(value, FAN_MOST)} r={5} fill={hue(SHARE_HUE)} />
      ))}
      <circle
        cx={across(5)}
        cy={up(third, FAN_MOST)}
        r={5}
        fill="var(--bg-surface-2)"
        stroke={hue(SHARE_HUE)}
        strokeWidth={2.5}
      />
      {[0, FAN_SAFE.secret, 100].map((value) => (
        <text key={value} x={48} y={up(value, FAN_MOST) + 4} fontSize={10} textAnchor="end" className="fill-current">
          {value}
        </text>
      ))}
      <text x={PLOT.left} y={204} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.secretshare.scene.safe")}
      </text>
      {PEOPLE.map((x) => (
        <text key={x} x={across(x)} y={204} fontSize={11} textAnchor="middle" className="fill-current">
          {x}
        </text>
      ))}
      <text x={across(3)} y={220} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.secretshare.scene.person")}
      </text>
    </svg>
  );
}
