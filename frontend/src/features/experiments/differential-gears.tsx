/**
 * The rear axle's gears in space, from behind the car and a little from its
 * right: the ring the engine drives with its cage, the pin across it, two small
 * gears loose on the pin, a bevel gear on each half shaft, a disc for each wheel.
 *
 * The pitch cones share one tip, as in a real one: a side gear of radius 32
 * stands 20 off the middle, a small gear of radius 20 stands 32 off the axis,
 * so their teeth meet wherever the cage has turned. Drawn part by part, the
 * furthest first; no library, since three rotations are all it takes.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HUES, type Angles } from "./differential-motion";
import { SIDE_TEETH, SMALL_TEETH, type Turning } from "./simulate/differential";

type Point = readonly [number, number, number];

const YAW = 0.5;
const PITCH = 0.3;
/** The gears' radii, how deep their teeth reach towards the common tip, the ring and the wheels' discs. */
const SIDE = 34;
const SMALL = (SIDE * SMALL_TEETH) / SIDE_TEETH;
const DEEP = 0.62;
const RING = { x: -46, r: 60, inner: 53, teeth: 40 };
const DISC = { x: 104, r: 26 };
const PIN = 46;

/** From the axle's own axes (right, up, towards the viewer) to the paper, and how near the point is. */
function onPaper([x, y, z]: Point): { x: number; y: number; near: number } {
  const across = x * Math.cos(YAW) - z * Math.sin(YAW);
  const depth = x * Math.sin(YAW) + z * Math.cos(YAW);
  return {
    x: across,
    y: -(y * Math.cos(PITCH) - depth * Math.sin(PITCH)),
    near: y * Math.sin(PITCH) + depth * Math.cos(PITCH),
  };
}

const pathOf = (points: readonly Point[], closed = true) =>
  points
    .map((p, i) => {
      const at = onPaper(p);
      return `${i === 0 ? "M" : "L"}${at.x.toFixed(1)},${at.y.toFixed(1)}`;
    })
    .join(" ") + (closed ? " Z" : "");

/** A point of a wheel on the axle `x` along it, `r` out, turned by `a`: forwards over the top, away from the viewer. */
const onAxle = (x: number, r: number, a: number): Point => [x, r * Math.cos(a), -r * Math.sin(a)];

/** A point of the small gear on the pin at the cage's angle `cage`: `r` out, `out` along the pin, turned by `a`. */
const onPin = (cage: number, out: number, r: number, a: number): Point => [
  r * Math.cos(a),
  out * Math.cos(cage) - r * Math.sin(a) * Math.sin(cage),
  -out * Math.sin(cage) - r * Math.sin(a) * Math.cos(cage),
];

const circle = (at: (a: number) => Point, n = 40) => Array.from({ length: n }, (_, k) => at((k * 2 * Math.PI) / n));

/** A bevel gear: its toothed cone between two circles, one tooth painted. */
function Bevel({ outer, inner, teeth, turned, colour }: BevelProps) {
  const angles = Array.from({ length: teeth }, (_, k) => turned + (k * 2 * Math.PI) / teeth);
  return (
    <g>
      <path d={pathOf(circle(outer))} fill="var(--bg-surface)" fillOpacity={0.9} stroke={colour} strokeWidth={2} />
      <path d={pathOf(circle(inner))} fill={colour} fillOpacity={0.25} stroke={colour} />
      {angles.map((a, k) => (
        <path
          key={k}
          d={pathOf([outer(a), inner(a)], false)}
          fill="none"
          stroke={k === 0 ? "currentColor" : colour}
          strokeWidth={k === 0 ? 4 : 1.8}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}

interface BevelProps {
  outer: (a: number) => Point;
  inner: (a: number) => Point;
  teeth: number;
  turned: number;
  colour: string;
}

/** The ring the engine drives, and the two arms that carry the pin round with it. */
function Ring({ cage, colour }: { cage: number; colour: string }) {
  const teeth = Array.from({ length: RING.teeth }, (_, k) => cage + (k * 2 * Math.PI) / RING.teeth);
  return (
    <g fill="none" stroke={colour}>
      <path d={pathOf(circle((a) => onAxle(RING.x, RING.inner, a)))} strokeWidth={2.5} />
      {teeth.map((a, k) => (
        <path
          key={k}
          d={pathOf([onAxle(RING.x, RING.inner, a), onAxle(RING.x, RING.r, a)], false)}
          strokeWidth={k === 0 ? 5 : 1.5}
          stroke={k === 0 ? "currentColor" : colour}
        />
      ))}
    </g>
  );
}

/** A wheel's disc with four spokes, one of them painted. */
function Disc({ side, turned, colour }: { side: -1 | 1; turned: number; colour: string }) {
  const at = (r: number) => (a: number) => onAxle(side * DISC.x, r, a);
  return (
    <g>
      <path
        d={pathOf(circle(at(DISC.r)))}
        fill="var(--bg-surface)"
        fillOpacity={0.9}
        stroke={colour}
        strokeWidth={3.5}
      />
      {[0, 1, 2, 3].map((k) => (
        <path
          key={k}
          d={pathOf([at(0)(0), at(DISC.r)(turned + (k * Math.PI) / 2)], false)}
          stroke={k === 0 ? "currentColor" : colour}
          strokeWidth={k === 0 ? 4 : 1.5}
        />
      ))}
    </g>
  );
}

/** A straight piece: a shaft, an arm, the pin. */
const Rod = ({ from, to, colour, wide }: { from: Point; to: Point; colour: string; wide: number }) => (
  <path d={pathOf([from, to], false)} stroke={colour} strokeWidth={wide} strokeLinecap="round" />
);

/** How often each wheel turns for one turn of the cage, over its disc, and what the parts are. */
function Words({ turning }: { turning: Turning }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.differential.play.${key}`);
  const share = (speed: number) => formatNumber(speed / turning.cage_rad_s, 2, locale);
  const at = (side: number) => onPaper([side * DISC.x, 0, 0]);
  return (
    <g className="fill-current" fontSize={17} textAnchor="middle">
      <text y={-128}>{p("behind")}</text>
      {([-1, 1] as const).map((side) => (
        <text key={side} x={at(side).x} y={at(side).y + (side < 0 ? 50 : 48)}>
          {share(side < 0 ? turning.left_rad_s : turning.right_rad_s)}
        </text>
      ))}
      <text y={140}>{p("per_turn")}</text>
    </g>
  );
}

/** The gears with the wheels turned by `angles`; the cage is at their average. */
export function GearTrain({ angles, turning }: { angles: Angles; turning: Turning }) {
  const hue = useChartHue();
  const [left, right, cageHue] = [hue(HUES.left), hue(HUES.right), hue(HUES.cage)];
  const cage = (angles.left + angles.right) / 2;
  // Turned back on the pin: the faster left gear drags the small one's left side along with it.
  const small = ((-(angles.left - angles.right) / 2) * SIDE_TEETH) / SMALL_TEETH;
  // Half a tooth on, so that the side gears' gaps meet the small gears' teeth.
  const gap = Math.PI / SIDE_TEETH;
  const side = (s: -1 | 1, turned: number, colour: string) => (
    <Bevel
      outer={(a) => onAxle(s * SMALL, SIDE, a)}
      inner={(a) => onAxle(s * SMALL * DEEP, SIDE * DEEP, a)}
      teeth={SIDE_TEETH}
      turned={turned + gap}
      colour={colour}
    />
  );
  const carried = [cage, cage + Math.PI];
  const parts: { key: string; near: number; draw: ReactNode }[] = [
    { key: "disc-left", near: -200, draw: <Disc side={-1} turned={angles.left} colour={left} /> },
    {
      key: "shaft-left",
      near: -190,
      draw: <Rod from={[-DISC.x, 0, 0]} to={[-SMALL, 0, 0]} colour={left} wide={6} />,
    },
    { key: "ring", near: -180, draw: <Ring cage={cage} colour={cageHue} /> },
    { key: "side-left", near: onPaper([-SMALL, 0, 0]).near, draw: side(-1, angles.left, left) },
    { key: "side-right", near: onPaper([SMALL, 0, 0]).near, draw: side(1, angles.right, right) },
    {
      key: "shaft-right",
      near: 180,
      draw: <Rod from={[SMALL, 0, 0]} to={[DISC.x, 0, 0]} colour={right} wide={6} />,
    },
    { key: "disc-right", near: 200, draw: <Disc side={1} turned={angles.right} colour={right} /> },
    ...carried.map((a, k) => ({
      key: `small-${k}`,
      near: onPaper(onPin(a, SIDE, 0, 0)).near,
      draw: (
        <g>
          <Rod from={onAxle(RING.x, PIN, a)} to={onAxle(0, PIN, a)} colour={cageHue} wide={4} />
          <Bevel
            outer={(b) => onPin(a, SIDE, SMALL, b)}
            inner={(b) => onPin(a, SIDE * DEEP, SMALL * DEEP, b)}
            teeth={SMALL_TEETH}
            turned={small}
            colour={cageHue}
          />
          <Rod from={onAxle(0, SIDE, a)} to={onAxle(0, PIN, a)} colour={cageHue} wide={4} />
        </g>
      ),
    })),
  ];
  return (
    <g>
      {[...parts]
        .sort((a, b) => a.near - b.near)
        .map((part) => (
          <g key={part.key}>{part.draw}</g>
        ))}
      <Words turning={turning} />
    </g>
  );
}
