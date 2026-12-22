/**
 * One place opened on reckoning with switches: `PlaceView`, the five gates or
 * the nine NAND between its three wires and its two exits, and where each gate
 * and each wire is drawn.
 *
 * Apart from `adder-views.tsx` for the size limits (Marcel, 2026-12-11): the
 * wiring's corners are most of it. Which wire is on is the port's
 * (`simulate/adder.ts`).
 */

import { useTranslation } from "react-i18next";
import { GLOW, Lamp, ON, ON_INK, Wire } from "./adder-views";
import { BUILDS, wiresOf, type BuildName } from "./simulate/adder";
import { STAGE, VIEW_FRAME } from "./stage";

type Point = readonly [number, number];
interface Drawn {
  height: number;
  /** Where the three inputs enter, the lamp and the carry leave. */
  inputs: Record<"a" | "b" | "c", number>;
  outputs: { sum: number; carry: number };
  /** Each gate's middle. */
  gates: Record<string, Point>;
  /** Each wire by the input or gate that drives it, and the points where it branches. */
  wires: readonly (readonly [string, readonly Point[]])[];
  dots: readonly (readonly [string, Point])[];
}

const PLACE = { width: 480, enter: 34, leave: 440, half: 17 };

const DRAWN: Record<BuildName, Drawn> = {
  five: {
    height: 236,
    inputs: { a: 52, b: 76, c: 142 },
    outputs: { sum: 74, carry: 178 },
    gates: { x: [142, 64], g: [214, 204], s: [294, 74], t: [294, 134], o: [372, 178] },
    wires: [
      [
        "a",
        [
          [PLACE.enter, 52],
          [125, 52],
        ],
      ],
      [
        "a",
        [
          [76, 52],
          [76, 196],
          [197, 196],
        ],
      ],
      [
        "b",
        [
          [PLACE.enter, 76],
          [125, 76],
        ],
      ],
      [
        "b",
        [
          [98, 76],
          [98, 212],
          [197, 212],
        ],
      ],
      [
        "c",
        [
          [PLACE.enter, 142],
          [277, 142],
        ],
      ],
      [
        "c",
        [
          [250, 142],
          [250, 82],
          [277, 82],
        ],
      ],
      [
        "x",
        [
          [159, 64],
          [277, 64],
        ],
      ],
      [
        "x",
        [
          [228, 64],
          [228, 126],
          [277, 126],
        ],
      ],
      [
        "s",
        [
          [311, 74],
          [PLACE.leave, 74],
        ],
      ],
      [
        "t",
        [
          [311, 134],
          [334, 134],
          [334, 170],
          [355, 170],
        ],
      ],
      [
        "g",
        [
          [231, 204],
          [334, 204],
          [334, 186],
          [355, 186],
        ],
      ],
      [
        "o",
        [
          [389, 178],
          [PLACE.leave, 178],
        ],
      ],
    ],
    dots: [
      ["a", [76, 52]],
      ["b", [98, 76]],
      ["c", [250, 142]],
      ["x", [228, 64]],
    ],
  },
  nand: {
    height: 258,
    inputs: { a: 46, b: 134, c: 196 },
    outputs: { sum: 144, carry: 228 },
    gates: {
      n1: [100, 90],
      n2: [168, 54],
      n3: [168, 126],
      n4: [236, 90],
      n5: [296, 144],
      n6: [358, 108],
      n7: [358, 180],
      n8: [412, 144],
      n9: [412, 228],
    },
    wires: [
      [
        "a",
        [
          [PLACE.enter, 46],
          [151, 46],
        ],
      ],
      [
        "a",
        [
          [60, 46],
          [60, 82],
          [83, 82],
        ],
      ],
      [
        "b",
        [
          [PLACE.enter, 134],
          [151, 134],
        ],
      ],
      [
        "b",
        [
          [60, 134],
          [60, 98],
          [83, 98],
        ],
      ],
      [
        "n1",
        [
          [121, 90],
          [134, 90],
          [134, 62],
          [151, 62],
        ],
      ],
      [
        "n1",
        [
          [134, 90],
          [134, 118],
          [151, 118],
        ],
      ],
      [
        "n1",
        [
          [134, 118],
          [134, 236],
          [395, 236],
        ],
      ],
      [
        "n2",
        [
          [189, 54],
          [202, 54],
          [202, 82],
          [219, 82],
        ],
      ],
      [
        "n3",
        [
          [189, 126],
          [202, 126],
          [202, 98],
          [219, 98],
        ],
      ],
      [
        "n4",
        [
          [257, 90],
          [268, 90],
          [268, 100],
          [341, 100],
        ],
      ],
      [
        "n4",
        [
          [268, 100],
          [268, 136],
          [279, 136],
        ],
      ],
      [
        "c",
        [
          [PLACE.enter, 196],
          [334, 196],
          [334, 188],
          [341, 188],
        ],
      ],
      [
        "c",
        [
          [262, 196],
          [262, 152],
          [279, 152],
        ],
      ],
      [
        "n5",
        [
          [317, 144],
          [326, 144],
          [326, 116],
          [341, 116],
        ],
      ],
      [
        "n5",
        [
          [326, 144],
          [326, 172],
          [341, 172],
        ],
      ],
      [
        "n5",
        [
          [326, 172],
          [326, 220],
          [395, 220],
        ],
      ],
      [
        "n6",
        [
          [379, 108],
          [386, 108],
          [386, 136],
          [395, 136],
        ],
      ],
      [
        "n7",
        [
          [379, 180],
          [386, 180],
          [386, 152],
          [395, 152],
        ],
      ],
      [
        "n8",
        [
          [433, 144],
          [PLACE.leave, 144],
        ],
      ],
      [
        "n9",
        [
          [433, 228],
          [PLACE.leave, 228],
        ],
      ],
    ],
    dots: [
      ["a", [60, 46]],
      ["b", [60, 134]],
      ["n1", [134, 90]],
      ["n1", [134, 118]],
      ["n4", [268, 100]],
      ["c", [262, 196]],
      ["n5", [326, 144]],
      ["n5", [326, 172]],
    ],
  },
};

/** What stands on a gate: the signs of the standard's boxes. */
const SIGN = { xor: "=1", and: "&", or: "≥1", nand: "&" } as const;

/**
 * One place opened: its two switches' wires and the carry that comes in at the
 * left, its gates in the middle, its lamp and the carry it hands on at the
 * right. Five gates of three kinds, or nine of one, whose ring at the exit
 * means "not". Each gate's output is as it stands now, so while the row runs a
 * gate may still show what its inputs were a step ago.
 */
export function PlaceView({
  build,
  gates,
  a,
  b,
  c,
}: {
  build: BuildName;
  gates: readonly number[];
  a: number;
  b: number;
  c: number;
}) {
  const { t } = useTranslation();
  const drawn = DRAWN[build];
  const made = BUILDS[build];
  const wires = wiresOf(build, gates, a, b, c);
  const on = (name: string) => wires[name] === 1;
  const h = PLACE.half;
  // What is on lies over what is off, where wires cross.
  const ordered = [...drawn.wires].sort((one, other) => wires[one[0]] - wires[other[0]]);
  return (
    <svg
      viewBox={`0 0 ${PLACE.width} ${drawn.height}`}
      role="img"
      aria-label={t(`experiments.adder.view_place.${build}`)}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ordered.map(([name, points], i) => (
        <Wire key={i} points={points} on={on(name)} />
      ))}
      {drawn.dots.map(([name, [x, y]], i) => (
        <circle key={i} cx={x} cy={y} r={3.5} fill={on(name) ? ON : "currentColor"} />
      ))}
      {(["a", "b", "c"] as const).map((input) => (
        <text
          key={input}
          x={PLACE.enter - 8}
          y={drawn.inputs[input] + 5}
          fontSize={15}
          fontWeight={700}
          textAnchor="end"
          className="fill-current"
        >
          {input}
        </text>
      ))}
      {Object.entries(drawn.gates).map(([name, [x, y]]) => {
        const { kind } = made.gates[name];
        return (
          <g key={name}>
            <rect
              x={x - h}
              y={y - h}
              width={2 * h}
              height={2 * h}
              rx={3}
              fill={on(name) ? GLOW : "var(--bg-surface)"}
              stroke="currentColor"
              strokeWidth={1.4}
            />
            {kind === "nand" && (
              <circle cx={x + h + 3} cy={y} r={3.5} fill="var(--bg-surface)" stroke="currentColor" strokeWidth={1.2} />
            )}
            <text
              x={x}
              y={y + 5}
              fontSize={15}
              fontWeight={700}
              textAnchor="middle"
              fill={on(name) ? ON_INK : "currentColor"}
            >
              {SIGN[kind]}
            </text>
            {kind !== "nand" && (
              <text x={x} y={y - h - 6} fontSize={12} textAnchor="middle" className="fill-current">
                {t(`experiments.adder.gate.${kind}`)}
              </text>
            )}
          </g>
        );
      })}
      <Lamp x={PLACE.leave + 14} y={drawn.outputs.sum} r={13} on={on(made.sum)} />
      <text x={PLACE.leave + 6} y={drawn.outputs.carry + 5} fontSize={15} fontWeight={700} className="fill-current">
        c′
      </text>
    </svg>
  );
}
