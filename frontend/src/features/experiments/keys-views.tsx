/**
 * The drawings of the key exchange: `RoomView`, `ClockView`, `PaintView`, `JumpView`.
 *
 * Apart from `keys-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `keys-duel.tsx` the
 * larger primes, `keys-sections.tsx` the text below, and this file the
 * drawings. Each view's own comment says what it shows. Every number drawn is
 * the port's (`simulate/keys.ts`); the paint's colours are a picture only.
 */

import { useTranslation } from "react-i18next";
import { useChartHue } from "@/shared/state/palette-store";
import { cycle, type Exchange, type KeyFigures } from "./simulate/keys";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: Anna's, Ben's, the third person's, the key's. */
export const ANNA_HUE = 0;
export const BEN_HUE = 2;
export const MIDDLE_HUE = 4;
const KEY_HUE = 3;

/** Who stands in the middle: somebody who listens, the reader, or somebody who swaps the numbers. */
export type Middle = "listens" | "you" | "forges";

/** The exchange's moments, s: the public numbers up, the secrets, A on its way and there, B, the keys. */
const AT = { open: 0.6, secrets: 1.6, a: 2.6, a_there: 4.4, b: 4.8, b_there: 6.6, keys: 7.2 } as const;
/** When everybody has what they will have. */
export const EXCHANGE_S = 8;

/** The room in its own units. */
const ROOM = { width: 420, height: 252, anna: 56, ben: 364, middle: 210, wire_a: 74, wire_b: 102, chip: 62 } as const;

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
/** A whole number as an exponent, "15" as "¹⁵", for the drawings and the lines of text. */
export function raised(n: number): string {
  return String(n).replace(/\d/g, (d) => SUPERSCRIPTS[Number(d)]);
}

/** A head and shoulders, the name under them. */
function Person({ x, y, name, color }: { x: number; y: number; name: string; color: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={13} fill={color} />
      <path d={`M ${x - 24} ${y + 44} v -10 a 24 18 0 0 1 48 0 v 10 z`} fill={color} />
      <text x={x} y={y + 57} fontSize={12} fontWeight={600} textAnchor="middle" className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** A slip of paper with one line on it: dashed if only its owner sees it. */
function Slip({
  x,
  y,
  text,
  color,
  secret = false,
  width = ROOM.chip,
}: {
  x: number;
  y: number;
  text: string;
  color: string;
  secret?: boolean;
  width?: number;
}) {
  return (
    <g>
      <rect
        x={x - width / 2}
        y={y - 11}
        width={width}
        height={22}
        rx={4}
        className="fill-surface"
        stroke={color}
        strokeWidth={1.6}
        strokeDasharray={secret ? "4 3" : undefined}
      />
      <text x={x} y={y + 4.5} fontSize={13} fontWeight={600} textAnchor="middle" fill="var(--text-primary)">
        {text}
      </text>
    </g>
  );
}

/** How far between `from` and `to` a slip is at `clock`, eased at both ends. */
function way(clock: number, from: number, to: number): number {
  const u = Math.min(1, Math.max(0, (clock - from) / (to - from)));
  return u * u * (3 - 2 * u);
}

/**
 * The room: Anna on the left, Ben on the right, their secrets on dashed slips
 * over their heads, the public prime and base on the board; `A` crosses to Ben
 * and `B` to Anna past the third person, whose notes stand under her. Then both
 * hold the key. Where she swaps the numbers, both are handed her `M` instead,
 * and each shares a key with her. `known` says whether the listener has the
 * key; `hidden` keeps the secrets off the slips until then.
 */
export function RoomView({
  exchange,
  shown,
  clock,
  middle,
  known,
  hidden,
}: {
  exchange: Exchange;
  shown: KeyFigures;
  clock: number;
  middle: Middle;
  known: boolean;
  hidden: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const r = (key: string, o?: Record<string, string>) => t(`experiments.keys.room.${key}`, o);
  const { p, g, a, b } = exchange;
  const forged = middle === "forges";
  const [left, right] = [ROOM.anna + 72, ROOM.ben - 72];
  const u = way(clock, AT.a, AT.a_there);
  const v = way(clock, AT.b, AT.b_there);
  const keysOut = clock >= AT.keys;
  const secret = (n: number) => (hidden ? "?" : String(n));
  return (
    <svg
      viewBox={`0 0 ${ROOM.width} ${ROOM.height}`}
      role="img"
      aria-label={t(`experiments.keys.view_room.${middle}`)}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
    >
      {clock >= AT.open && (
        <g>
          <rect x={134} y={6} width={152} height={38} rx={4} className="fill-surface" stroke="currentColor" />
          <text x={210} y={19} fontSize={11} textAnchor="middle" className="fill-current">
            {r("public")}
          </text>
          <text x={210} y={36} fontSize={14} fontWeight={600} textAnchor="middle" fill="var(--text-primary)">
            {`p = ${p}, g = ${g}`}
          </text>
        </g>
      )}
      {[ROOM.wire_a, ROOM.wire_b].map((y) => (
        <line
          key={y}
          x1={left}
          x2={right}
          y1={y}
          y2={y}
          stroke="currentColor"
          strokeOpacity={0.45}
          strokeDasharray="2 4"
        />
      ))}
      <Person x={ROOM.anna} y={82} name={r("anna")} color={hue(ANNA_HUE)} />
      <Person x={ROOM.ben} y={82} name={r("ben")} color={hue(BEN_HUE)} />
      <Person x={ROOM.middle} y={140} name="" color={hue(MIDDLE_HUE)} />
      {clock >= AT.secrets && (
        <>
          <Slip x={ROOM.anna} y={50} text={`a = ${secret(a)}`} color={hue(ANNA_HUE)} secret />
          <Slip x={ROOM.ben} y={50} text={`b = ${secret(b)}`} color={hue(BEN_HUE)} secret />
        </>
      )}
      {clock >= AT.a && (
        <Slip
          x={left + u * (right - left)}
          y={ROOM.wire_a}
          text={forged && u > 0.5 ? `M = ${shown.call_m}` : `A = ${shown.call_a}`}
          color={hue(forged && u > 0.5 ? MIDDLE_HUE : ANNA_HUE)}
        />
      )}
      {clock >= AT.b && (
        <Slip
          x={right + v * (left - right)}
          y={ROOM.wire_b}
          text={forged && v > 0.5 ? `M = ${shown.call_m}` : `B = ${shown.call_b}`}
          color={hue(forged && v > 0.5 ? MIDDLE_HUE : BEN_HUE)}
        />
      )}
      {keysOut && (
        <>
          <KeyOf x={ROOM.anna} base={forged ? shown.call_m : shown.call_b} exponent={hidden ? "ᵃ" : raised(a)} p={p}>
            {`K = ${secret(forged ? shown.key_a : shown.key)}`}
          </KeyOf>
          <KeyOf x={ROOM.ben} base={forged ? shown.call_m : shown.call_a} exponent={hidden ? "ᵇ" : raised(b)} p={p}>
            {`K = ${secret(forged ? shown.key_b : shown.key)}`}
          </KeyOf>
        </>
      )}
      <Notes shown={shown} exchange={exchange} middle={middle} known={known} heard={[u > 0.5, v > 0.5, keysOut]} />
    </svg>
  );
}

/** The key one of the two holds, and the sum it comes from. */
function KeyOf({
  x,
  base,
  exponent,
  p,
  children,
}: {
  x: number;
  base: number;
  exponent: string;
  p: number;
  children: string;
}) {
  const hue = useChartHue();
  return (
    <g>
      <Slip x={x} y={163} text={children} color={hue(KEY_HUE)} secret width={72} />
      <text x={x} y={188} fontSize={12} textAnchor="middle" className="fill-current">
        {`${base}${exponent} mod ${p}`}
      </text>
    </g>
  );
}

/** What the third person has written down. */
function Notes({
  shown,
  exchange,
  middle,
  known,
  heard,
}: {
  shown: KeyFigures;
  exchange: Exchange;
  middle: Middle;
  known: boolean;
  heard: readonly [boolean, boolean, boolean];
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const r = (key: string, o?: Record<string, string>) => t(`experiments.keys.room.${key}`, o);
  const [a, b, keys] = heard;
  const heardLine = [a && `A = ${shown.call_a}`, b && `B = ${shown.call_b}`].filter(Boolean).join(", ");
  const keyLine =
    middle === "forges"
      ? r("both_keys", { a: String(shown.key_a), b: String(shown.key_b) })
      : `K = ${known ? shown.key : "?"}`;
  return (
    <g>
      <rect
        x={128}
        y={186}
        width={164}
        height={60}
        rx={4}
        className="fill-surface"
        stroke={hue(MIDDLE_HUE)}
        strokeWidth={1.6}
      />
      <text x={210} y={199} fontSize={11.5} fontWeight={600} textAnchor="middle" className="fill-current">
        {middle === "forges" ? r("forger", { m: String(exchange.m) }) : r(middle === "you" ? "you" : "listener")}
      </text>
      <text x={210} y={217} fontSize={13} fontWeight={600} textAnchor="middle" fill="var(--text-primary)">
        {heardLine}
      </text>
      {keys && (
        <text x={210} y={236} fontSize={13} fontWeight={600} textAnchor="middle" fill={hue(KEY_HUE)}>
          {keyLine}
        </text>
      )}
    </g>
  );
}

/** The clock in its own units. */
const CLOCK = { size: 280, c: 140, dots: 106, labels: 123, crowded: 47 } as const;

/**
 * The clock of `p` numbers, 0 at the top: a full dot is a number the base's
 * powers reach, a ring one they never do. The listener's way starts at 1 and
 * goes one jump, a multiplication by `g`, for each try; the last is drawn bold
 * and its end filled. `A` and `B` are the numbers called, `K` the key once it
 * may be shown. Where she swaps the numbers, the way is hers to her own `M`.
 */
export function ClockView({
  exchange,
  shown,
  tried,
  middle,
  known,
}: {
  exchange: Exchange;
  shown: KeyFigures;
  tried: number;
  middle: Middle;
  known: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { p, g } = exchange;
  const powers = cycle(p, g);
  const reached = new Set(powers);
  const at = (residue: number, r: number): [number, number] => {
    const turn = (2 * Math.PI * residue) / p;
    return [CLOCK.c + r * Math.sin(turn), CLOCK.c - r * Math.cos(turn)];
  };
  const forged = middle === "forges";
  const steps = forged ? exchange.m : tried;
  const stops = [1, ...Array.from({ length: steps }, (_, k) => powers[k % powers.length])];
  const end = stops[stops.length - 1];
  const marks: { residue: number; name: string; color: string }[] = [
    { residue: shown.call_a, name: "A", color: hue(ANNA_HUE) },
    { residue: shown.call_b, name: "B", color: hue(BEN_HUE) },
    ...(forged ? [{ residue: shown.call_m, name: "M", color: hue(MIDDLE_HUE) }] : []),
    ...(known && !forged ? [{ residue: shown.key, name: "K", color: hue(KEY_HUE) }] : []),
  ];
  const named = (residue: number) => marks.filter((m) => m.residue === residue);
  const labelled = (residue: number) => p <= CLOCK.crowded || residue % 5 === 0;
  const line = (from: number, to: number) => {
    const [x1, y1] = at(from, CLOCK.dots);
    const [x2, y2] = at(to, CLOCK.dots);
    return { x1, y1, x2, y2 };
  };
  return (
    <svg
      viewBox={`0 0 ${CLOCK.size} ${CLOCK.size}`}
      role="img"
      aria-label={t("experiments.keys.view_clock", { p: String(p) })}
      className={`${VIEW_FRAME} mx-auto aspect-square ${STAGE.wide} max-w-md`}
    >
      <circle cx={CLOCK.c} cy={CLOCK.c} r={CLOCK.dots} fill="none" stroke="currentColor" strokeOpacity={0.3} />
      {stops.slice(1).map((to, k) => {
        const last = k === stops.length - 2;
        return (
          <line
            key={k}
            {...line(stops[k], to)}
            stroke={hue(MIDDLE_HUE)}
            strokeWidth={last ? 2.4 : 1}
            strokeOpacity={last ? 1 : 0.4}
          />
        );
      })}
      {Array.from({ length: p }, (_, residue) => {
        const [x, y] = at(residue, CLOCK.dots);
        const [lx, ly] = at(residue, CLOCK.labels);
        const names = named(residue);
        const color = residue === end ? hue(MIDDLE_HUE) : "currentColor";
        return (
          <g key={residue}>
            <circle
              cx={x}
              cy={y}
              r={residue === end ? 5 : 3}
              fill={reached.has(residue) ? color : "var(--bg-surface-2)"}
              stroke={color}
            />
            {names.map((m, i) => (
              <circle key={m.name} cx={x} cy={y} r={7.5 + 3 * i} fill="none" stroke={m.color} strokeWidth={2.2} />
            ))}
            {(names.length > 0 || labelled(residue)) && (
              <text
                x={lx}
                y={ly}
                fontSize={names.length > 0 ? 12 : 9}
                fontWeight={names.length > 0 ? 700 : 400}
                textAnchor="middle"
                dominantBaseline="central"
                fill={names.length > 0 ? "var(--text-primary)" : "currentColor"}
              >
                {residue}
              </text>
            )}
            {names.length > 0 && <MarkNames names={names} at={at(residue, CLOCK.dots - 20)} />}
          </g>
        );
      })}
      <text x={CLOCK.c} y={CLOCK.c - 4} fontSize={22} fontWeight={700} textAnchor="middle" fill="var(--text-primary)">
        {`${g}${raised(steps)} → ${end}`}
      </text>
      <text x={CLOCK.c} y={CLOCK.c + 16} fontSize={12} textAnchor="middle" className="fill-current">
        {`mod ${p}`}
      </text>
    </svg>
  );
}

/** The letters of the numbers called, inside the clock beside their dot. */
function MarkNames({ names, at }: { names: { name: string; color: string }[]; at: [number, number] }) {
  return (
    <text
      x={at[0]}
      y={at[1]}
      fontSize={14}
      fontWeight={700}
      textAnchor="middle"
      dominantBaseline="central"
      stroke="var(--bg-surface-2)"
      strokeWidth={4}
      paintOrder="stroke"
    >
      {names.map((m, i) => (
        <tspan key={m.name} fill={m.color}>
          {(i > 0 ? "=" : "") + m.name}
        </tspan>
      ))}
    </text>
  );
}

/** The paints as shares of red, green and blue they throw back: mixed by multiplying, so the order does not count. */
const PAINT = { common: [0.99, 0.86, 0.36], anna: [0.92, 0.42, 0.42], ben: [0.42, 0.74, 0.88] } as const;
type Paint = readonly number[];
const mixed = (...paints: Paint[]): Paint => [0, 1, 2].map((i) => paints.reduce((share, paint) => share * paint[i], 1));
const ink = (paint: Paint) => `rgb(${paint.map((share) => Math.round(255 * share)).join(" ")})`;

/** A pot of paint, its name under it. */
function Pot({ x, y, paint, name }: { x: number; y: number; paint: Paint; name: string }) {
  return (
    <g>
      <path
        d={`M ${x - 19} ${y - 12} v 22 a 19 5 0 0 0 38 0 v -22 z`}
        fill={ink(paint)}
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <ellipse cx={x} cy={y - 12} rx={19} ry={5} fill={ink(paint)} stroke="currentColor" strokeWidth={1.2} />
      <text x={x} y={y + 29} fontSize={10.5} textAnchor="middle" className="fill-current">
        {name}
      </text>
    </g>
  );
}

/**
 * The exchange as paint: both start from the same public yellow, each stirs in
 * a secret colour, the two mixtures cross in the open, each stirs the own
 * secret in once more, and both pots are the same brown. Mixing is quick,
 * unmixing is not.
 */
export function PaintView() {
  const { t } = useTranslation();
  const n = (key: string) => t(`experiments.keys.paint.${key}`);
  const { common, anna, ben } = PAINT;
  const [first, second] = [mixed(common, anna), mixed(common, ben)];
  const both = mixed(common, anna, ben);
  const sign = (x: number, y: number, text: string) => (
    <text x={x} y={y + 5} fontSize={18} textAnchor="middle" className="fill-current">
      {text}
    </text>
  );
  const rows = [36, 116, 196];
  return (
    <svg
      viewBox="0 0 420 236"
      role="img"
      aria-label={t("experiments.keys.view_paint")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Pot x={210} y={rows[0]} paint={common} name={n("common")} />
      <Pot x={60} y={rows[0]} paint={anna} name={n("anna")} />
      <Pot x={360} y={rows[0]} paint={ben} name={n("ben")} />
      {sign(135, rows[0], "+")}
      {sign(285, rows[0], "+")}
      <Pot x={125} y={rows[1]} paint={first} name={n("first")} />
      <Pot x={295} y={rows[1]} paint={second} name={n("second")} />
      <path d="M 125 152 C 125 170 330 160 345 172" fill="none" stroke="currentColor" strokeDasharray="3 3" />
      <path d="M 295 152 C 295 170 90 160 75 172" fill="none" stroke="currentColor" strokeDasharray="3 3" />
      <text x={210} y={rows[1] + 4} fontSize={10.5} textAnchor="middle" className="fill-current">
        {n("open")}
      </text>
      <Pot x={60} y={rows[2]} paint={both} name={n("key")} />
      <Pot x={360} y={rows[2]} paint={both} name={n("key")} />
      {sign(210, rows[2], "=")}
      <text x={210} y={rows[2] + 24} fontSize={10.5} textAnchor="middle" className="fill-current">
        {n("again")}
      </text>
    </svg>
  );
}

/** The jumps in their own units. */
const JUMPS = { width: 420, height: 210, left: 34, right: 412, top: 10, base: 178 } as const;

/**
 * The base's powers one after another: the exponent to the right, the
 * remainder upwards, each dot joined to the next. They leap about with no sign
 * of getting nearer, which is what leaves the listener nothing but trying.
 */
export function JumpView({ p, g }: { p: number; g: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const powers = cycle(p, g);
  const values = Array.from({ length: p - 1 }, (_, k) => powers[k % powers.length]);
  const x = (k: number) => JUMPS.left + ((k - 0.5) / (p - 1)) * (JUMPS.right - JUMPS.left);
  const y = (value: number) => JUMPS.base - (value / p) * (JUMPS.base - JUMPS.top);
  const step = p < 32 ? 2 : p < 60 ? 5 : 10;
  const points = values.map((value, i) => `${x(i + 1)},${y(value)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${JUMPS.width} ${JUMPS.height}`}
      role="img"
      aria-label={t("experiments.keys.view_jumps")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={JUMPS.left} x2={JUMPS.right} y1={JUMPS.base} y2={JUMPS.base} stroke="currentColor" />
      <line x1={JUMPS.left} x2={JUMPS.left} y1={JUMPS.top} y2={JUMPS.base} stroke="currentColor" />
      {[1, p - 1].map((value) => (
        <text key={value} x={JUMPS.left - 5} y={y(value) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {value}
        </text>
      ))}
      <polyline points={points} fill="none" stroke={hue(MIDDLE_HUE)} strokeOpacity={0.45} />
      {values.map((value, i) => (
        <g key={i}>
          <circle cx={x(i + 1)} cy={y(value)} r={p < 60 ? 3.4 : 2.4} fill={hue(MIDDLE_HUE)} />
          {((i + 1) % step === 0 || i === 0) && (
            <text x={x(i + 1)} y={JUMPS.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
              {i + 1}
            </text>
          )}
        </g>
      ))}
      <text
        x={(JUMPS.left + JUMPS.right) / 2}
        y={JUMPS.base + 28}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.keys.jumps.axis", { g: String(g), p: String(p) })}
      </text>
    </svg>
  );
}
