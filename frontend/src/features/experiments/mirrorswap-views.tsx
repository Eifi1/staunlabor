/**
 * The drawings of what a mirror swaps: `SceneView` (you, the mirror, the image where it seems to stand, and beside them you
 * once you have turned) and `SheetView` (what a mirror shows of a sheet that was turned towards it in two ways, and of a foil).
 *
 * Apart from `mirrorswap-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `mirrorswap-sections.tsx` the text. Every direction drawn is the port's (`simulate/mirrorswap.ts`).
 */

import { useTranslation } from "react-i18next";
import { figures, type Matrix, type Mirror, type Pose, type PoseFigures, type Vector } from "./simulate/mirrorswap";
import { STAGE, VIEW_FRAME } from "./stage";

/** The parts' colours, on the figures and in the row above them. */
const HEAD = "#0284c7";
const NOSE = "#ea580c";
const HAND = "#16a34a";
const GLASS = "#38bdf8";

const SCENE = { width: 360, height: 234, scale: 62, x: 110, y: 128, rule: 238 };
type Point = readonly [number, number];
/** The eye that draws the scene: behind you, 35° to your right, 20° above, too far away for a vanishing point. */
const ASIDE = [Math.cos((35 * Math.PI) / 180), Math.sin((35 * Math.PI) / 180)] as const;
const ABOVE = [Math.cos((20 * Math.PI) / 180), Math.sin((20 * Math.PI) / 180)] as const;

/** How far behind the drawing's plane a direction leads. */
const away = ([x, y, z]: Vector) => (z * ASIDE[0] - x * ASIDE[1]) * ABOVE[0] - y * ABOVE[1];
const project = ([x, y, z]: Vector, [cx, cy]: Point): Point => [
  cx + (x * ASIDE[0] + z * ASIDE[1]) * SCENE.scale,
  cy - (y * ABOVE[0] + (z * ASIDE[0] - x * ASIDE[1]) * ABOVE[1]) * SCENE.scale,
];
const path = (points: Point[]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const apply = (m: Matrix, [x, y, z]: Vector): Vector => [
  m[0][0] * x + m[0][1] * y + m[0][2] * z,
  m[1][0] * x + m[1][1] * y + m[1][2] * z,
  m[2][0] * x + m[2][1] * y + m[2][2] * z,
];

/** You, in metres from your middle: `x` to your right, `y` up, `z` forwards. */
const LINES: Vector[][] = [
  [
    [-0.12, -0.9, 0.12],
    [-0.12, -0.9, 0],
    [-0.08, -0.1, 0],
  ],
  [
    [0.12, -0.9, 0.12],
    [0.12, -0.9, 0],
    [0.08, -0.1, 0],
  ],
  [
    [-0.16, 0.44, 0],
    [-0.27, 0.15, 0],
    [-0.25, -0.12, 0],
  ],
  [
    [0.16, 0.44, 0],
    [0.6, 0.5, 0],
  ],
];
const TRUNK: Vector[] = [
  [-0.16, 0.46, 0],
  [0.16, 0.46, 0],
  [0.1, -0.12, 0],
  [-0.1, -0.12, 0],
];
const HAND_AT: Vector = [0.6, 0.5, 0];
const HEAD_AT: Vector = [0, 0.66, 0];
const NOSE_AT: Vector = [0, 0.66, 0.36];
/** Half the dashed line of the swapped direction: metres, and at most so far to the side, in the drawing's units. */
const AXIS_M = 1.1;
const AXIS_ASIDE = 56;

/** The dashed line through `at` along `axis`: longer than the figure where it stands upright, short of the frame where it lies. */
function axisEnds([x, y, z]: Vector, at: Point): [Point, Point] {
  const aside = Math.abs(project([x, y, z], [0, 0])[0]);
  const long = Math.min(AXIS_M, AXIS_ASIDE / Math.max(aside, 1e-9));
  return [project([x * long, y * long, z * long], at), project([-x * long, -y * long, -z * long], at)];
}

/** One figure, its head, nose and right hand in their colours; `axis` is the direction that stays reversed. */
function Person({ matrix, at, axis }: { matrix: Matrix; at: Point; axis: Vector | null }) {
  const p = (v: Vector) => project(apply(matrix, v), at);
  const [headX, headY] = p(HEAD_AT);
  const [noseX, noseY] = p(NOSE_AT);
  const [handX, handY] = p(HAND_AT);
  const nose = <line x1={headX} y1={headY} x2={noseX} y2={noseY} stroke={NOSE} strokeWidth={5} strokeLinecap="round" />;
  const behind = away(apply(matrix, [0, 0, 1])) > 0;
  const ends = axis && axisEnds(axis, at);
  return (
    <g>
      {ends && (
        <line
          x1={ends[0][0]}
          y1={ends[0][1]}
          x2={ends[1][0]}
          y2={ends[1][1]}
          stroke="currentColor"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
      )}
      <polygon
        points={path(TRUNK.map(p))}
        fill="currentColor"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {LINES.map((line) => (
        <polyline
          key={line[0].join()}
          points={path(line.map(p))}
          fill="none"
          stroke="currentColor"
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      <circle cx={handX} cy={handY} r={5.5} fill={HAND} />
      {behind && nose}
      <circle cx={headX} cy={headY} r={9} fill={HEAD} />
      {!behind && nose}
    </g>
  );
}

/** Where you stand from the mirror's middle, metres (your middle; the image is as far behind), and the two words' places. */
const PLACES: Record<Mirror, { you: Vector; words: [Point, Point]; anchor: "start" | "middle" }> = {
  wall: {
    you: [0, 0, -1.4],
    words: [
      [60, 224],
      [166, 37],
    ],
    anchor: "middle",
  },
  corner: {
    you: [0, 0, -1.4],
    words: [
      [60, 224],
      [166, 37],
    ],
    anchor: "middle",
  },
  side: {
    you: [0.95, 0, 0],
    words: [
      [158, 216],
      [62, 50],
    ],
    anchor: "middle",
  },
  floor: {
    you: [0, 0.95, 0],
    words: [
      [10, 60],
      [10, 212],
    ],
    anchor: "start",
  },
};

/** The panes' corners, metres from the mirror's middle. */
function panes({ mirror, joint_deg }: Pose): Vector[][] {
  const [a, b] = [0.9, 0.95];
  if (mirror === "wall")
    return [
      [
        [-a, -b, 0],
        [a, -b, 0],
        [a, b, 0],
        [-a, b, 0],
      ],
    ];
  if (mirror === "side")
    return [
      [
        [0, -b, -a],
        [0, -b, a],
        [0, b, a],
        [0, b, -a],
      ],
    ];
  if (mirror === "floor")
    return [
      [
        [-a, 0, -a],
        [a, 0, -a],
        [a, 0, a],
        [-a, 0, a],
      ],
    ];
  const joint = (joint_deg * Math.PI) / 180;
  const [s, c] = [Math.sin(joint), Math.cos(joint)];
  return [-a, a].map((w) => [
    [-b * s, -b * c, 0],
    [b * s, b * c, 0],
    [b * s + w * c, b * c - w * s, -a],
    [-b * s + w * c, -b * c - w * s, -a],
  ]);
}

/** You before the mirror, the image where it seems to stand, and at the right you as you have turned. */
export function SceneView({ pose, f }: { pose: Pose; f: PoseFigures }) {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.mirrorswap.scene.${key}`);
  const { you, words, anchor } = PLACES[pose.mirror];
  const middle: Point = [SCENE.x, SCENE.y];
  const still: Matrix = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  const parts = [
    [10, HEAD, "head"],
    [115, NOSE, "nose"],
    [220, HAND, "hand"],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.mirrorswap.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {parts.map(([x, colour, key]) => (
        <g key={key}>
          <circle cx={x + 5} cy={12} r={5} fill={colour} />
          <text x={x + 15} y={16.5} fontSize={12} className="fill-current">
            {s(key)}
          </text>
        </g>
      ))}
      <g opacity={0.75}>
        <Person matrix={f.image} at={project(apply(f.image, you), middle)} axis={null} />
      </g>
      {panes(pose).map((pane) => (
        <polygon
          key={pane[2].join()}
          points={path(pane.map((corner) => project(corner, middle)))}
          fill={GLASS}
          fillOpacity={0.22}
          stroke={GLASS}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      ))}
      <Person matrix={still} at={project(you, middle)} axis={null} />
      <line x1={SCENE.rule} y1={30} x2={SCENE.rule} y2={SCENE.height - 8} stroke="currentColor" strokeOpacity={0.3} />
      <Person matrix={f.turned} at={[300, 130]} axis={f.swapped} />
      <g fontSize={12} className="fill-current" textAnchor={anchor}>
        <text x={words[0][0]} y={words[0][1]}>
          {s("you")}
        </text>
        <text x={words[1][0]} y={words[1][1]}>
          {s("image")}
        </text>
        <text x={300} y={224} textAnchor="middle">
          {s("turned")}
        </text>
      </g>
    </svg>
  );
}

/** Three ways to hold writing to the wall mirror: a foil as it is, a sheet turned round, a sheet turned over. */
const SHEETS: [string, Pose][] = [
  ["foil", { mirror: "wall", joint_deg: 0, turn: "round", angle_deg: 0 }],
  ["round", { mirror: "wall", joint_deg: 0, turn: "round", angle_deg: 180 }],
  ["over", { mirror: "wall", joint_deg: 0, turn: "over", angle_deg: 180 }],
];

/** What the mirror shows of each sheet: the mirror leaves across and up as they are, so the turn alone moves the writing. */
export function SheetView() {
  const { t } = useTranslation();
  return (
    <svg
      viewBox="0 0 360 124"
      role="img"
      aria-label={t("experiments.mirrorswap.view_sheets")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {SHEETS.map(([key, pose], i) => {
        const { turned } = figures(pose);
        const x = 60 + i * 120;
        return (
          <g key={key} className="fill-current">
            <rect x={x - 46} y={10} width={92} height={76} rx={4} fill={GLASS} fillOpacity={0.22} stroke={GLASS} />
            <text
              transform={`matrix(${turned[0][0].toFixed(3)} 0 0 ${turned[1][1].toFixed(3)} ${x} 48)`}
              y={14}
              fontSize={40}
              fontWeight={700}
              textAnchor="middle"
              className="fill-current text-primary"
            >
              R7
            </text>
            <text x={x} y={108} fontSize={12} textAnchor="middle">
              {t(`experiments.mirrorswap.sheets.${key}`)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
