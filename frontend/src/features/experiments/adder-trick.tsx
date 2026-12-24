/**
 * The trick's drawings on reckoning with switches: `CountView` (a place counts
 * its lit wires) and `CircuitsView` (three gates as two switches and a lamp).
 *
 * Apart from `adder-views.tsx` for the size limits (Marcel, 2026-12-11). Every
 * lamp lit is the port's `gate`.
 */

import { useTranslation } from "react-i18next";
import { Lamp, ON, Wire } from "./adder-views";
import { gate, type GateKind } from "./simulate/adder";
import { STAGE, VIEW_FRAME } from "./stage";

const COUNT = { width: 440, height: 186, left: 116, pitch: 82, wires: 34, carry: 84, lamp: 128, binary: 168 };

/**
 * None, one, two or three of a place's wires on, a column each: under it the
 * carry it hands on, its lamp, and the two together, which are the count in
 * binary: 00, 01, 10, 11. The chosen place's own column is framed.
 */
export function CountView({ count }: { count: number }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.adder.count.${key}`);
  return (
    <svg
      viewBox={`0 0 ${COUNT.width} ${COUNT.height}`}
      role="img"
      aria-label={t("experiments.adder.view_count")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["wires", "carry", "lamp", "binary"] as const).map((row) => (
        <text key={row} x={8} y={COUNT[row] + 5} fontSize={13} className="fill-current">
          {c(row)}
        </text>
      ))}
      {[0, 1, 2, 3].map((n) => {
        const x = COUNT.left + (n + 0.5) * COUNT.pitch - 6;
        const carry = n >> 1;
        const lamp = n & 1;
        return (
          <g key={n}>
            {n === count && (
              <rect
                x={x - COUNT.pitch / 2 + 4}
                y={8}
                width={COUNT.pitch - 8}
                height={COUNT.height - 16}
                rx={8}
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
              />
            )}
            {[0, 1, 2].map((i) => (
              <circle
                key={i}
                cx={x + (i - 1) * 19}
                cy={COUNT.wires}
                r={7}
                fill={i < n ? ON : "none"}
                stroke="currentColor"
              />
            ))}
            <Lamp x={x} y={COUNT.carry} r={13} on={carry === 1} />
            <Lamp x={x} y={COUNT.lamp} r={13} on={lamp === 1} />
            <text
              x={x}
              y={COUNT.binary + 5}
              fontSize={15}
              fontWeight={700}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
              textAnchor="middle"
              className="fill-current"
            >
              {`${carry}${lamp} = ${n}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** One circuit's frame in its own units: battery at the left, the switches, the lamp at the right. */
const CIRCUIT = { width: 480, height: 190, pitch: 160, top: 74, foot: 150, lamp: 128 };

/** A contact between two points: its blade down when closed, lifted when open. */
function Contact({ x, y, closed, name, live }: { x: number; y: number; closed: boolean; name: string; live: boolean }) {
  const colour = live ? ON : "currentColor";
  return (
    <g>
      <line x1={x} y1={y} x2={x + 26} y2={closed ? y : y - 13} stroke={colour} strokeWidth={3} strokeLinecap="round" />
      <circle cx={x} cy={y} r={3} fill={colour} />
      <circle cx={x + 26} cy={y} r={3} fill={colour} />
      <text x={x + 13} y={y - 15} fontSize={13} fontWeight={700} textAnchor="middle" className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** Two switches one after the other: both must be closed. */
function Series({ a, b }: { a: number; b: number }) {
  const y = CIRCUIT.top;
  return (
    <>
      <Wire
        points={[
          [20, y],
          [30, y],
        ]}
        on={a === 1 && b === 1}
      />
      <Contact x={30} y={y} closed={a === 1} name="a" live={a === 1 && b === 1} />
      <Wire
        points={[
          [56, y],
          [76, y],
        ]}
        on={a === 1 && b === 1}
      />
      <Contact x={76} y={y} closed={b === 1} name="b" live={a === 1 && b === 1} />
      <Wire
        points={[
          [102, y],
          [CIRCUIT.lamp, y],
        ]}
        on={a === 1 && b === 1}
      />
    </>
  );
}

/** Two switches side by side: one closed is enough. */
function Parallel({ a, b }: { a: number; b: number }) {
  const y = CIRCUIT.top;
  const branch = (dy: number, on: boolean) => (
    <>
      <Wire
        points={[
          [34, y],
          [34, y + dy],
          [54, y + dy],
        ]}
        on={on}
      />
      <Wire
        points={[
          [80, y + dy],
          [104, y + dy],
          [104, y],
        ]}
        on={on}
      />
    </>
  );
  return (
    <>
      <Wire
        points={[
          [20, y],
          [34, y],
        ]}
        on={a + b > 0}
      />
      {branch(-14, a === 1)}
      {branch(24, b === 1)}
      <Contact x={54} y={y - 14} closed={a === 1} name="a" live={a === 1} />
      <Contact x={54} y={y + 24} closed={b === 1} name="b" live={b === 1} />
      <Wire
        points={[
          [104, y],
          [CIRCUIT.lamp, y],
        ]}
        on={a + b > 0}
      />
    </>
  );
}

/** A staircase's two change-over switches, joined crosswise: the light burns when they stand differently. */
function Staircase({ a, b }: { a: number; b: number }) {
  const y = CIRCUIT.top;
  const [upper, lower] = [y - 14, y + 14];
  // The first blade takes a wire, up when on; the second waits at the wire of its own state, down when on.
  const from = a === 1 ? upper : lower;
  const to = b === 1 ? lower : upper;
  const on = from === to;
  const blade = (x1: number, y1: number, x2: number, y2: number) => (
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? ON : "currentColor"} strokeWidth={3} strokeLinecap="round" />
  );
  return (
    <>
      <Wire
        points={[
          [20, y],
          [32, y],
        ]}
        on={on}
      />
      {[upper, lower].map((level) => (
        <g key={level}>
          <Wire
            points={[
              [56, level],
              [88, level],
            ]}
            on={on && from === level}
          />
          <circle cx={56} cy={level} r={3} className="fill-current" />
          <circle cx={88} cy={level} r={3} className="fill-current" />
        </g>
      ))}
      {blade(32, y, 56, from)}
      {blade(112, y, 88, to)}
      <Wire
        points={[
          [112, y],
          [CIRCUIT.lamp, y],
        ]}
        on={on}
      />
      <text x={36} y={y - 22} fontSize={13} fontWeight={700} textAnchor="middle" className="fill-current">
        a
      </text>
      <text x={108} y={y - 22} fontSize={13} fontWeight={700} textAnchor="middle" className="fill-current">
        b
      </text>
    </>
  );
}

const CIRCUITS: readonly { kind: GateKind; Switches: typeof Series }[] = [
  { kind: "and", Switches: Series },
  { kind: "or", Switches: Parallel },
  { kind: "xor", Switches: Staircase },
];

/**
 * Three gates as plain wiring: two switches in a row, two side by side, and
 * the two switches of a staircase light, each with a battery and a lamp. The
 * switches stand as `a` and `b` of the chosen place.
 */
export function CircuitsView({ a, b }: { a: number; b: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${CIRCUIT.width} ${CIRCUIT.height}`}
      role="img"
      aria-label={t("experiments.adder.view_circuits")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {CIRCUITS.map(({ kind, Switches }, i) => {
        const on = gate(kind, a, b) === 1;
        const { top, foot, lamp } = CIRCUIT;
        return (
          <g key={kind} transform={`translate(${i * CIRCUIT.pitch} 0)`}>
            <text x={78} y={22} fontSize={13} fontWeight={700} textAnchor="middle" className="fill-current">
              {t(`experiments.adder.gate.${kind}`)}
            </text>
            <Switches a={a} b={b} />
            {/* Back from the lamp to the battery. */}
            <Wire
              points={[
                [lamp, top],
                [lamp, foot],
                [84, foot],
              ]}
              on={on}
            />
            <Wire
              points={[
                [72, foot],
                [20, foot],
                [20, top],
              ]}
              on={on}
            />
            <line x1={72} y1={foot - 12} x2={72} y2={foot + 12} stroke="currentColor" strokeWidth={2} />
            <line x1={84} y1={foot - 6} x2={84} y2={foot + 6} stroke="currentColor" strokeWidth={4} />
            <Lamp x={lamp} y={112} r={13} on={on} />
            <text x={78} y={CIRCUIT.height - 8} fontSize={12} textAnchor="middle" className="fill-current">
              {t(`experiments.adder.circuits.${kind}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
