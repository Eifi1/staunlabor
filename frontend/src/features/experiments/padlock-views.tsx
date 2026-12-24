/**
 * The drawings of the padlock anyone can close: `LockView`, `StepsView`, `BurglarView`, `RoundView`.
 *
 * Apart from `padlock-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `padlock-break.tsx` the two cards of the burglar, `padlock-sections.tsx` the text. Every number in the
 * drawings is the port's (`simulate/padlock.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { raised } from "./keys-views";
import { E, ROUND_BASE, ROUND_N, roundTrip, type PadlockFigures, type Step } from "./simulate/padlock";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: what everybody may see, what only the owner knows, the burglar. */
export const PUBLIC_HUE = 0;
export const SECRET_HUE = 2;
export const BURGLAR_HUE = 4;

export type KeyKind = "secret" | "public";

/** The play's clock, s: shut by `LOCKED_S`, the key turned by `END_S`. */
export const LOCKED_S = 1.2;
export const END_S = 2.8;

/** From 0 to 1 while the clock goes from `from` to `to`. */
const ramp = (clock: number, from: number, to: number) => Math.min(1, Math.max(0, (clock - from) / (to - from)));

/** The padlock in its own units: the body, its keyhole, the shackle's two legs. */
const LOCK = { x: 130, y: 86, w: 100, h: 74, mid: 180, hole: 148, left: 152, right: 208, top: 70, lift: 18 };
const PANEL = { y: 10, w: 114, h: 112, left: 3, right: 243 };
/** The keys at rest, the ring's middle, and how far the ring stops from the keyhole. */
const KEY = { secret: 326, public: 34, shaft: 32 };

/** A frame with a heading and up to three lines: what everybody sees, or what only the owner knows. */
function Panel({ x, title, lines, color }: { x: number; title: string; lines: readonly string[]; color: string }) {
  return (
    <g>
      <rect x={x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={8} fill="none" stroke={color} strokeWidth={1.5} />
      <text x={x + PANEL.w / 2} y={PANEL.y + 20} fontSize={11} fontWeight={600} textAnchor="middle" fill={color}>
        {title}
      </text>
      {lines.map((line, i) => (
        <text
          key={i}
          x={x + PANEL.w / 2}
          y={PANEL.y + 46 + i * 24}
          fontSize={12}
          textAnchor="middle"
          className="fill-current"
        >
          {line}
        </text>
      ))}
    </g>
  );
}

/** A key whose tip points at the padlock; `ring` is its ring's middle, `side` 1 from the right, −1 from the left. */
function Key({
  ring,
  side,
  name,
  color,
  dim,
}: {
  ring: number;
  side: 1 | -1;
  name: string;
  color: string;
  dim: boolean;
}) {
  const tip = ring - side * KEY.shaft;
  const y = LOCK.hole;
  return (
    <g opacity={dim ? 0.55 : 1}>
      <circle cx={ring} cy={y} r={7} fill="none" stroke={color} strokeWidth={3} />
      <path
        d={`M ${ring - side * 8} ${y} H ${tip} M ${tip + side * 3} ${y} v 6 M ${tip + side * 9} ${y} v 5`}
        fill="none"
        stroke={color}
        strokeWidth={3}
      />
      <text x={ring} y={y + 25} fontSize={11} fontWeight={600} textAnchor="middle" fill={color}>
        {name}
      </text>
    </g>
  );
}

/**
 * The padlock with its number: open with `m`, shut with `c`, and after a key was turned with what the key makes of it;
 * it opens only if that is `m` again. On the left what everybody sees, on the right what only the owner knows.
 */
export function LockView({
  p,
  q,
  m,
  shown,
  clock,
  turned,
}: {
  p: number;
  q: number;
  m: number;
  shown: PadlockFigures;
  clock: number;
  turned: KeyKind;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.padlock.scene.${key}`);
  const result = turned === "secret" ? shown.opened : shown.twice;
  const exponent = turned === "secret" ? shown.d : E;
  const shut = clock < LOCKED_S ? ramp(clock, 0.3, 0.9) : result === m ? 1 - ramp(clock, 2.2, 2.6) : 1;
  const locked = clock >= 0.9;
  const done = clock >= 2.2;
  const travel = ramp(clock, 1.3, 1.9);
  const ring = (kind: KeyKind, side: 1 | -1) => {
    const rest = KEY[kind];
    return kind === turned ? rest + (LOCK.mid + side * (KEY.shaft - 4) - rest) * travel : rest;
  };
  const top = LOCK.top - LOCK.lift * (1 - shut);
  const sum = done ? `${shown.c}${raised(exponent)} mod ${shown.n}` : locked ? `${m}${raised(E)} mod ${shown.n}` : "";
  return (
    <svg
      viewBox="0 0 360 196"
      role="img"
      aria-label={t("experiments.padlock.view_lock")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Panel
        x={PANEL.left}
        title={s("everyone")}
        color={hue(PUBLIC_HUE)}
        lines={[`n = ${shown.n}`, `e = ${E}`, locked ? `c = ${shown.c}` : "c = ?"]}
      />
      <Panel
        x={PANEL.right}
        title={s("owner")}
        color={hue(SECRET_HUE)}
        lines={[`p = ${p}, q = ${q}`, `λ = ${shown.period}`, `d = ${shown.d}`]}
      />
      {/* The shackle: its left leg reaches into the body even when it is up, the right one comes free. */}
      <path
        d={`M ${LOCK.left} ${top + 62} V ${top - 18} a 28 28 0 0 1 56 0 V ${top + 22}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={9}
        strokeLinecap="round"
      />
      <rect
        x={LOCK.x}
        y={LOCK.y}
        width={LOCK.w}
        height={LOCK.h}
        rx={10}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2.5}
      />
      <text
        x={LOCK.mid}
        y={LOCK.y + 34}
        fontSize={26}
        fontWeight={700}
        textAnchor="middle"
        className="fill-current"
        data-number
      >
        {done ? result : locked ? shown.c : m}
      </text>
      <circle cx={LOCK.mid} cy={LOCK.hole} r={5} className="fill-current" />
      <Key ring={ring("public", -1)} side={-1} name={String(E)} color={hue(PUBLIC_HUE)} dim={turned !== "public"} />
      <Key ring={ring("secret", 1)} side={1} name={String(shown.d)} color={hue(SECRET_HUE)} dim={turned !== "secret"} />
      <text x={LOCK.mid} y={186} fontSize={12} textAnchor="middle" className="fill-current">
        {sum}
      </text>
    </svg>
  );
}

/** A power's steps in a line: from the number on, squared or taken times it, always the remainder. */
export function StepsView({ label, base, steps }: { label: string; base: number; steps: readonly Step[] }) {
  return (
    <div className="space-y-1">
      <p className="text-caption text-muted">{label}</p>
      <p className="rounded-lg border border-subtle bg-surface-2 p-2 font-mono text-sm text-primary">
        {base}
        {steps.map((step, i) => (
          <span key={i}>
            {" "}
            <span className="whitespace-nowrap">
              <span className="text-muted">{step.kind === "square" ? "( )² →" : `· ${base} →`}</span> {step.value}
            </span>
          </span>
        ))}
      </p>
    </div>
  );
}

/** The burglar's track in its own units, from 2 to the root of `n`. */
const TRACK = { left: 20, right: 340, y: 52 };

/** The burglar at work: the lock's number, how far up to its root he has come, and the division he is at. */
export function BurglarView({
  n,
  p,
  q,
  divisor,
  found,
}: {
  n: number;
  p: number;
  q: number;
  divisor: number;
  found: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (value: number) => formatNumber(value, 0, locale);
  const root = Math.sqrt(n);
  const x = TRACK.left + (TRACK.right - TRACK.left) * Math.min(1, divisor / root);
  return (
    <svg
      viewBox="0 0 360 112"
      role="img"
      aria-label={t("experiments.padlock.view_burglar")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={180} y={28} fontSize={17} fontWeight={700} textAnchor="middle" className="fill-current">
        {`n = ${w(n)}`}
      </text>
      <line
        x1={TRACK.left}
        y1={TRACK.y}
        x2={TRACK.right}
        y2={TRACK.y}
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeWidth={6}
      />
      <line x1={TRACK.left} y1={TRACK.y} x2={x} y2={TRACK.y} stroke={hue(BURGLAR_HUE)} strokeWidth={6} />
      <circle cx={x} cy={TRACK.y} r={6} fill={hue(BURGLAR_HUE)} />
      <text x={TRACK.left} y={72} fontSize={11} textAnchor="middle" className="fill-current">
        2
      </text>
      <text x={TRACK.right} y={72} fontSize={11} textAnchor="end" className="fill-current">
        {`√n ≈ ${w(root)}`}
      </text>
      <text x={180} y={100} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {found
          ? `n = ${w(p)} · ${w(q)}`
          : t("experiments.padlock.scene.rest", { divisor: w(divisor), rest: w(n % divisor) })}
      </text>
    </svg>
  );
}

/** The trick's drawing in its own units: 121 powers across, the remainders 0 to 142 up. */
const ROUND = { left: 34, right: 346, top: 14, base: 150, last: 121, period: 60 };

/**
 * The powers of 2 modulo 143, one dot each: no order to be seen, and yet after 60 steps it all begins again. Ringed
 * the three places where the 2 stands, and the 17th power, the locked number.
 */
export function RoundView() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const powers = useMemo(() => roundTrip(ROUND.last), []);
  const x = (k: number) => ROUND.left + ((k - 1) / (ROUND.last - 1)) * (ROUND.right - ROUND.left);
  const y = (value: number) => ROUND.base - (value / ROUND_N) * (ROUND.base - ROUND.top);
  const home = [1, 1 + ROUND.period, 1 + 2 * ROUND.period];
  return (
    <svg
      viewBox="0 0 360 192"
      role="img"
      aria-label={t("experiments.padlock.view_round")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {home.map((k) => (
        <line
          key={k}
          x1={x(k)}
          y1={ROUND.top}
          x2={x(k)}
          y2={ROUND.base}
          stroke={hue(SECRET_HUE)}
          strokeDasharray="3 3"
        />
      ))}
      <line x1={ROUND.left} y1={ROUND.base} x2={ROUND.right} y2={ROUND.base} stroke="currentColor" />
      <polyline
        points={powers.map((value, i) => `${x(i + 1)},${y(value)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.25}
      />
      {powers.map((value, i) => (
        <circle key={i} cx={x(i + 1)} cy={y(value)} r={1.8} className="fill-current" />
      ))}
      {home.map((k) => (
        <circle key={k} cx={x(k)} cy={y(ROUND_BASE)} r={5} fill="none" stroke={hue(SECRET_HUE)} strokeWidth={2} />
      ))}
      <circle cx={x(E)} cy={y(powers[E - 1])} r={5} fill="none" stroke={hue(PUBLIC_HUE)} strokeWidth={2} />
      {home.map((k) => (
        <text key={k} x={x(k)} y={166} fontSize={11} textAnchor="middle" fill={hue(SECRET_HUE)} fontWeight={600}>
          {k}
        </text>
      ))}
      <text x={x(E)} y={166} fontSize={11} textAnchor="middle" fill={hue(PUBLIC_HUE)} fontWeight={600}>
        {E}
      </text>
      {[0, 50, 100].map((value) => (
        <text key={value} x={ROUND.left - 8} y={y(value) + 4} fontSize={10} textAnchor="end" className="fill-current">
          {value}
        </text>
      ))}
      <text x={(ROUND.left + ROUND.right) / 2} y={184} fontSize={11} textAnchor="middle" className="fill-current">
        {t("experiments.padlock.scene.exponent")}
      </text>
    </svg>
  );
}
