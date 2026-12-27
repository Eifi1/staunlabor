/**
 * The drawings of the page "Ball, cone and cylinder": `SolidsView` (the three solids, filled up to the cut), `DiscsView` (their slices
 * from above), `LeverView` (the slices hung on the lever), `SideView` (where they were cut) and `ProfileView` (the ball's share at
 * every height).
 *
 * Apart from `archimedes-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every size drawn is the port's
 * (`simulate/archimedes.ts`); here are only the scale, the slant one looks from and the outlines.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { figures, RADIUS_CM, shares, STRETCH_PCT, type Setup } from "./simulate/archimedes";
import { STAGE, VIEW_FRAME } from "./stage";

/** The colours: the ball's and the cone's; the cylinder is drawn in the text's. */
const BALL = 0;
const CONE = 1;
/** The solid part's strength, over the drawing's ground. */
const FILL = 0.55;

/** A place or a length as the paths take it. */
const at = (value: number) => value.toFixed(2);

const useWords = () => {
  const { t } = useTranslation();
  return (key: string) => t(`experiments.archimedes.${key}`);
};

/** The two pictures of three things in a row: the width, the three middles, where "+" and "=" stand, and the solids' radius on the drawing. */
const ROW = { width: 400, middles: [66, 200, 334], signs: [133, 267], radius: 52 } as const;
/** The solids' picture: its height, the solids' middle, the names' line, and how flat a circle looks from the side. */
const SOLIDS = { height: 268, middle: 122, names: 260, slant: 0.2 } as const;

/** "+" and "=" between the three. */
function Signs({ y }: { y: number }) {
  return (
    <g className="fill-current" fontSize={24} textAnchor="middle">
      <text x={ROW.signs[0]} y={y + 8}>
        +
      </text>
      <text x={ROW.signs[1]} y={y + 8}>
        =
      </text>
    </g>
  );
}

/** A solid's outline, the part of it under the cut, and the cut's disc: how wide it is, and how far above the solid's middle. */
interface Shape {
  outline: string;
  under: string;
  disc: number;
}

/** A half turn of an ellipse to a place, the long way round or the short one, clockwise on the drawing. */
const arc = (rx: number, ry: number, large: boolean, x: number, y: number) =>
  `A${at(rx)} ${at(ry)} 0 ${large ? 1 : 0} 1 ${at(x)} ${at(y)}`;
const ellipse = (rx: number, ry: number, y: number) =>
  `M${at(-rx)} ${at(y)}${arc(rx, ry, false, rx, y)}${arc(rx, ry, false, -rx, y)}Z`;

/** The ball (or egg), half as long as `half`, cut at `up` above its middle; downwards is positive on the drawing. */
function ballShape(half: number, up: number): Shape {
  const r = ROW.radius;
  const tall = Math.hypot(half, SOLIDS.slant * r);
  const outline = ellipse(r, tall, 0);
  const disc = r * Math.sqrt(Math.max(0, 1 - (up / half) ** 2));
  const cut = ellipse(disc, SOLIDS.slant * disc, -up);
  // Where the disc's edge meets the outline; near the poles it never does.
  const meet = (up * tall ** 2) / half ** 2;
  if (meet <= -tall) return { outline, under: cut, disc };
  if (meet >= tall) return { outline, under: outline, disc };
  const x = r * Math.sqrt(1 - (meet / tall) ** 2);
  const under = [
    `M${at(x)} ${at(-meet)}`,
    arc(r, tall, up > 0, -x, -meet),
    arc(disc, SOLIDS.slant * disc, up <= 0, x, -meet),
    "Z",
  ].join("");
  return { outline, under, disc };
}

/** Two cones tip to tip, cut at `up` above the tips. */
function coneShape(half: number, up: number): Shape {
  const r = ROW.radius;
  const flat = SOLIDS.slant * r;
  // Where the straight sides touch the circles at the ends, seen from this slant.
  const side = r * Math.sqrt(1 - (flat / half) ** 2);
  const lift = flat ** 2 / half;
  /** One cone from the tips to the share `s` of its length: the sides, and round the far circle. */
  const cone = (s: number, sign: 1 | -1) =>
    sign === 1
      ? `M0 0L${at(-s * side)} ${at(-s * (half - lift))}${arc(s * r, s * flat, true, s * side, -s * (half - lift))}Z`
      : `M0 0L${at(s * side)} ${at(s * (half - lift))}${arc(s * r, s * flat, true, -s * side, s * (half - lift))}Z`;
  const outline = cone(1, 1) + cone(1, -1);
  const share = Math.abs(up) / half;
  if (up >= 0) return { outline, under: cone(1, -1) + cone(share, 1), disc: share * r };
  // The lower cone without its tip.
  const under = [
    `M${at(side)} ${at(half - lift)}`,
    arc(r, flat, true, -side, half - lift),
    `L${at(-share * side)} ${at(share * (half - lift))}`,
    arc(share * r, share * flat, false, share * side, share * (half - lift)),
    "Z",
  ].join("");
  return { outline, under, disc: share * r };
}

function cylinderShape(half: number, up: number): Shape {
  const r = ROW.radius;
  const flat = SOLIDS.slant * r;
  const to = (top: number) =>
    `M${-r} ${at(-top)}${arc(r, flat, false, r, -top)}L${r} ${at(half)}${arc(r, flat, false, -r, half)}Z`;
  return { outline: to(half), under: to(up), disc: r };
}

/** The ball, the double cone and the cylinder side by side, filled up to the cut. */
export function SolidsView({ setup }: { setup: Setup }) {
  const w = useWords();
  const hue = useChartHue();
  const shown = figures(setup);
  const k = ROW.radius / RADIUS_CM;
  const half = (k * shown.length_cm) / 2;
  const up = k * shown.along_cm - half;
  const solids = [
    { key: "ball", shape: ballShape(half, up), colour: hue(BALL) },
    { key: "double_cone", shape: coneShape(half, up), colour: hue(CONE) },
    { key: "cylinder", shape: cylinderShape(half, up), colour: "currentColor" },
  ];
  return (
    <svg
      viewBox={`0 0 ${ROW.width} ${SOLIDS.height}`}
      role="img"
      aria-label={w("view_solids")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {solids.map(({ key, shape, colour }, n) => (
        <g
          key={key}
          data-testid={`solid-${key}`}
          transform={`translate(${ROW.middles[n]} ${SOLIDS.middle})`}
          strokeLinejoin="round"
        >
          <path data-testid={`under-${key}`} d={shape.under} fill={colour} fillOpacity={FILL} />
          <path d={shape.outline} fill="none" stroke="currentColor" strokeOpacity={0.8} strokeWidth={1.5} />
          {key !== "ball" && (
            <ellipse
              cy={at(-half)}
              rx={ROW.radius}
              ry={SOLIDS.slant * ROW.radius}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.8}
              strokeWidth={1.5}
            />
          )}
          <ellipse
            cy={at(-up)}
            rx={at(shape.disc)}
            ry={at(SOLIDS.slant * shape.disc)}
            fill={colour}
            stroke="currentColor"
            strokeWidth={1.5}
          />
          <text y={SOLIDS.names - SOLIDS.middle} fontSize={14} textAnchor="middle" className="fill-current">
            {w(`names.${key}`)}
          </text>
        </g>
      ))}
      <Signs y={SOLIDS.middle} />
    </svg>
  );
}

/** The slices' picture: its height, their middle and the line of their shares. */
const DISCS = { height: 148, middle: 62, shares: 138 } as const;

/** The three slices from above, each with its share of the cylinder's. */
export function DiscsView({ setup }: { setup: Setup }) {
  const w = useWords();
  const locale = useLocale();
  const hue = useChartHue();
  const { ball_pct, cone_pct } = figures(setup);
  const discs = [
    { key: "ball", pct: ball_pct, colour: hue(BALL) },
    { key: "double_cone", pct: cone_pct, colour: hue(CONE) },
    { key: "cylinder", pct: 100, colour: "currentColor" },
  ];
  return (
    <svg
      viewBox={`0 0 ${ROW.width} ${DISCS.height}`}
      role="img"
      aria-label={w("view_discs")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {discs.map(({ key, pct, colour }, n) => (
        <g key={key} transform={`translate(${ROW.middles[n]} ${DISCS.middle})`} stroke="currentColor">
          <circle r={ROW.radius} fill="none" strokeOpacity={0.5} strokeDasharray="4 3" />
          <circle
            data-testid={`disc-${key}`}
            r={at(ROW.radius * Math.sqrt(pct / 100))}
            fill={colour}
            fillOpacity={FILL}
            strokeWidth={1.5}
          />
          <text
            y={DISCS.shares - DISCS.middle}
            fontSize={16}
            fontWeight={700}
            textAnchor="middle"
            stroke="none"
            className="fill-current"
          >
            {`${formatSig(pct, locale)} %`}
          </text>
        </g>
      ))}
      <Signs y={DISCS.middle} />
    </svg>
  );
}

/** The lever: the picture, the pivot, an arm's length on the drawing, the cylinder's slice, a thread, and where the words stand. */
const LEVER = {
  width: 400,
  height: 214,
  pivot: 200,
  beam: 36,
  arm: 150,
  radius: 44,
  thread: 10,
  distance: 24,
  words: [188, 206],
} as const;

/** The slices of ball and cone at the lever's far end, the cylinder's slice where it was cut. Both arms are drawn equally long. */
export function LeverView({ setup }: { setup: Setup }) {
  const w = useWords();
  const locale = useLocale();
  const hue = useChartHue();
  const { ball_pct, cone_pct, along_cm, length_cm } = figures(setup);
  const wide = (pct: number) => LEVER.radius * Math.sqrt(pct / 100);
  const [left, right] = [LEVER.pivot - LEVER.arm, LEVER.pivot + (LEVER.arm * along_cm) / length_cm];
  const top = LEVER.beam + LEVER.thread;
  const [ball, cone] = [wide(ball_pct), wide(cone_pct)];
  const pct = (key: string, value: number) => `${w(`names.${key}`)} ${formatSig(value, locale)} %`;
  const cm = (value: number) => `${formatSig(value, locale)} cm`;
  const coneAt = top + 2 * ball + (ball > 0 ? 4 : 0) + cone;
  return (
    <svg
      viewBox={`0 0 ${LEVER.width} ${LEVER.height}`}
      role="img"
      aria-label={w("view_lever")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor">
        <path d={`M${LEVER.pivot - 14} 6h28M${LEVER.pivot} 6V${LEVER.beam}`} strokeWidth={2} />
        <path d={`M${left} ${LEVER.beam}H${LEVER.pivot + LEVER.arm}`} strokeWidth={4} strokeLinecap="round" />
        <path d={`M${left} ${LEVER.beam}V${at(coneAt)}M${at(right)} ${LEVER.beam}v${LEVER.thread}`} />
        <circle cx={LEVER.pivot} cy={LEVER.beam} r={5} fill="var(--bg-surface-2)" strokeWidth={2} />
        <g strokeWidth={1.5} fillOpacity={0.8}>
          <circle data-testid="hung-ball" cx={left} cy={at(top + ball)} r={at(ball)} fill={hue(BALL)} />
          <circle data-testid="hung-cone" cx={left} cy={at(coneAt)} r={at(cone)} fill={hue(CONE)} />
          <circle
            data-testid="hung-cylinder"
            cx={at(right)}
            cy={top + LEVER.radius}
            r={LEVER.radius}
            fill="currentColor"
            fillOpacity={0.35}
          />
        </g>
      </g>
      <g className="fill-current" fontSize={14}>
        <text x={LEVER.pivot - LEVER.arm / 2} y={LEVER.distance} textAnchor="middle">
          {cm(length_cm)}
        </text>
        <text x={LEVER.pivot + LEVER.arm / 2} y={LEVER.distance} textAnchor="middle">
          {cm(along_cm)}
        </text>
        <text x={6} y={LEVER.words[0]}>
          {pct("ball", ball_pct)}
        </text>
        <text x={6} y={LEVER.words[1]}>
          {pct("cone", cone_pct)}
        </text>
        <text x={LEVER.width - 6} y={LEVER.words[1]} textAnchor="end">
          {pct("cylinder", 100)}
        </text>
      </g>
    </svg>
  );
}

/** The solids on the lever from the side: the picture, the pivot, the beam, and how many units a centimetre is. */
const SIDE_ON = { width: 400, height: 196, pivot: 200, beam: 98, scale: 4.5 } as const;

/** Ball, cone and cylinder lying along the lever, the cut through all three, and the two slices at the far end. */
export function SideView({ setup }: { setup: Setup }) {
  const w = useWords();
  const hue = useChartHue();
  const { ball_pct, cone_pct, along_cm, length_cm } = figures(setup);
  const k = SIDE_ON.scale;
  const { pivot, beam } = SIDE_ON;
  const [long, r, cut] = [k * length_cm, k * RADIUS_CM, pivot + k * along_cm];
  /** Half the line a slice makes seen edge on: its radius; the cylinder's is twice the ball's. */
  const edge = (pct: number) => 2 * r * Math.sqrt(pct / 100);
  const slices = [
    { key: "cone", half: edge(cone_pct), colour: hue(CONE), aside: 4 },
    { key: "ball", half: edge(ball_pct), colour: hue(BALL), aside: -4 },
  ];
  // The lever's far end lies as far out as the longest solid needs; the slices hang where this one's length ends.
  const far = pivot - (k * 2 * RADIUS_CM * STRETCH_PCT[1]) / 100;
  return (
    <svg
      viewBox={`0 0 ${SIDE_ON.width} ${SIDE_ON.height}`}
      role="img"
      aria-label={w("view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round">
        <rect x={pivot} y={beam - 2 * r} width={at(long)} height={4 * r} fill="currentColor" fillOpacity={0.1} />
        <path
          d={`M${pivot} ${beam}L${at(pivot + long)} ${beam - 2 * r}V${beam + 2 * r}Z`}
          fill={hue(CONE)}
          fillOpacity={0.3}
        />
        <ellipse cx={at(pivot + long / 2)} cy={beam} rx={at(long / 2)} ry={r} fill={hue(BALL)} fillOpacity={0.4} />
        <path d={`M${far} ${beam}H${SIDE_ON.width - far}`} strokeOpacity={0.6} />
        <path d={`M${at(cut)} ${beam - 2 * r}V${beam + 2 * r}`} strokeWidth={3} />
      </g>
      <g strokeWidth={5}>
        {slices.map(({ key, half, colour, aside }) => (
          <path
            key={key}
            data-testid={`edge-${key}`}
            d={`M${at(pivot - long + aside)} ${at(beam - half)}V${at(beam + half)}`}
            stroke={colour}
          />
        ))}
      </g>
      <circle cx={pivot} cy={beam} r={5} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
    </svg>
  );
}

/** The ball's share against the height: the picture, the frame inside it and the lines of words. */
const PROFILE = { width: 400, height: 236, left: 52, right: 384, top: 14, foot: 170, ticks: 190, names: 224 } as const;
const PLACES = Array.from({ length: 51 }, (_, n) => 2 * n);

/** What the ball's slice and the double cone's take of the cylinder's, from the foot to the top. */
export function ProfileView() {
  const w = useWords();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, right, top, foot } = PROFILE;
  const x = (pct: number) => left + ((right - left) * pct) / 100;
  const y = (pct: number) => foot - ((foot - top) * pct) / 100;
  const line = PLACES.map((pct) => `${at(x(pct))} ${at(y(shares("slices", pct)[0]))}`).join("L");
  const names = [
    { key: "ball", from: left, colour: hue(BALL) },
    { key: "double_cone", from: (left + right) / 2 - 10, colour: hue(CONE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${PROFILE.width} ${PROFILE.height}`}
      role="img"
      aria-label={w("view_profile")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left} ${top}H${right}V${foot}H${left}Z`} fill={hue(CONE)} fillOpacity={FILL} />
      <path data-testid="profile" d={`M${line}Z`} fill="var(--bg-surface-2)" />
      <path d={`M${line}Z`} fill={hue(BALL)} fillOpacity={FILL} stroke="currentColor" strokeWidth={1.5} />
      <path d={`M${left} ${top}H${right}V${foot}H${left}Z`} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <g className="fill-current" fontSize={13}>
        {[0, 50, 100].map((pct) => (
          <g key={pct}>
            <text x={left - 8} y={y(pct) + 5} textAnchor="end">
              {`${formatSig(pct, locale)} %`}
            </text>
            <text x={x(pct)} y={PROFILE.ticks} textAnchor={pct === 100 ? "end" : pct === 0 ? "start" : "middle"}>
              {`${formatSig(pct, locale)} %`}
            </text>
          </g>
        ))}
        {names.map(({ key, from, colour }) => (
          <g key={key}>
            <rect x={from} y={PROFILE.names - 11} width={14} height={13} fill={colour} fillOpacity={FILL} />
            <text x={from + 20} y={PROFILE.names}>
              {w(`names.${key}`)}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}
