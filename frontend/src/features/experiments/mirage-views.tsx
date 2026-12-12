/**
 * The drawings of the mirage exhibit's page: `SectionView`.
 *
 * Apart from `mirage-page.tsx` since the size limits (Marcel, 2026-12-11): the page
 * holds the state and the play, `mirage-sections.tsx` the text below it, and
 * this file the drawings. Each view's own comment says what it shows.
 */

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import {
  FIRST,
  REACH,
  SECOND,
  bottomY,
  holeRimY,
  rimM,
  topY,
  type Coin,
  type Image,
  type Mirage,
  type MirageFigures,
  type Point,
  type Ray,
} from "./simulate/mirage";

/** The dark of the room the light exhibits are drawn in, both themes alike. */
const ROOM = "#0b0d12";
const INK = "#c9ced8";
const MIRROR = "#e4e8ef";
/** The coin's two halves, so the image shows it turned round. */
const COIN_LEFT = "#f0c24b";
const COIN_RIGHT = "#b5652b";
/** The rays by their way: to the image, straight out, to the second image, lost. */
const RAY = { image: "#ffe08a", straight: "#8b93a3", second: "#7fd1ff", other: "#e07a5f" } as const;
/** The drawing: its width, and the heights it shows, in the focal length. */
const VIEW = { width: 400, above: 1.95, below: 0.24, margin: 1.06 } as const;
/** A ray out through the hole drawn on this far, in the focal length. */
const OUT_DRAWN = 0.6;
/** The coin moves by this much a key press, m. */
const KEY_STEP_M = 0.001;

export interface Shown {
  points: [Point, Point, Point];
  /** The images of the coin's left edge, middle and right edge. */
  images: [Image | null, Image | null, Image | null];
  second: Image | null;
  figures: MirageFigures;
}

/** The coin moved to `x`, kept on the mirror as wide as it is. */
export function placed(m: Mirage, coin: Coin, x: number): Coin {
  const most = REACH * rimM(m) - coin.width_m / 2;
  return { ...coin, x_m: Math.min(most, Math.max(-most, x)) };
}

/** The two mirrors in section, the coin, its fan of rays and its image. */
export function SectionView({
  mirage: m,
  coin,
  rays,
  shown,
  onCoin,
  readout,
}: {
  mirage: Mirage;
  coin: Coin;
  rays: Ray[];
  shown: Shown;
  onCoin?: (coin: Coin) => void;
  readout: string;
}) {
  const { t } = useTranslation();
  const [held, setHeld] = useState(false);
  const holding = useRef(false);
  const f = m.focal_m;
  const w = rimM(m);
  // The scale is the build's, not the lift's: the drawing stays put while the mirror rises.
  const scale = VIEW.width / (2 * w * VIEW.margin);
  const height = scale * f * (VIEW.above + VIEW.below);
  const at = (x: number, y: number): [number, number] => [VIEW.width / 2 + scale * x, scale * (f * VIEW.above - y)];
  const line = (points: [number, number][]) => points.map((p) => p.join(",")).join(" ");
  const steps = 60;
  const bottom = Array.from({ length: steps + 1 }, (_, i) =>
    at(-w + (2 * w * i) / steps, bottomY(m, -w + (2 * w * i) / steps)),
  );
  const hole = m.hole_m / 2;
  const topSide = (side: number) =>
    Array.from({ length: steps / 2 + 1 }, (_, i) => {
      const x = side * (hole + ((w - hole) * i) / (steps / 2));
      return at(x, topY(m, x));
    });
  const [left, middle, right] = shown.points;
  const [imgLeft, imgMiddle, imgRight] = shown.images;
  const place = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onCoin) return;
    onCoin(placed(m, coin, (p[0] - VIEW.width / 2) / scale));
  };
  const release = () => {
    holding.current = false;
    setHeld(false);
  };
  const keys = (e: KeyboardEvent<SVGGElement>) => {
    const step = e.shiftKey ? 5 * KEY_STEP_M : KEY_STEP_M;
    const move = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
    if (!move || !onCoin) return;
    e.preventDefault();
    onCoin(placed(m, coin, Math.round((coin.x_m + move) * 1e4) / 1e4));
  };
  const colour = (ray: Ray) =>
    ray.end !== "hole"
      ? RAY.other
      : ray.reflections === 0
        ? RAY.straight
        : ray.reflections === FIRST
          ? RAY.image
          : ray.reflections === SECOND
            ? RAY.second
            : RAY.other;
  const [lx, ly] = at(...left);
  const [mx, my] = at(...middle);
  const [rx, ry] = at(...right);
  const [hx, hy] = at(hole, holeRimY(m));
  const [gx] = at(-hole, holeRimY(m));
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${height}`}
      // A group while the coin in it is a slider: an image's parts are hidden from a screen reader.
      role={onCoin ? "group" : "img"}
      aria-label={t("experiments.mirage.section_view")}
      className={`w-full select-none rounded-lg border border-subtle ${held ? "cursor-grabbing" : ""}`}
      style={{ background: ROOM }}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) place(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <defs>
        <clipPath id="mirage-room">
          <rect width={VIEW.width} height={height} />
        </clipPath>
      </defs>
      <g clipPath="url(#mirage-room)" fill="none" strokeLinejoin="round" strokeLinecap="round">
        {rays.map((ray) => {
          const points = ray.xs.map((x, i) => at(x, ray.ys[i]));
          const n = ray.xs.length - 1;
          const reach = ray.end === "trapped" ? 0 : OUT_DRAWN * f;
          points.push(at(ray.xs[n] + reach * ray.out[0], ray.ys[n] + reach * ray.out[1]));
          const c = colour(ray);
          return (
            <polyline
              key={ray.angle_rad}
              points={line(points)}
              stroke={c}
              strokeOpacity={c === RAY.image ? 0.8 : 0.4}
              strokeWidth={1}
            />
          );
        })}
        {/* The mirrors: the lower whole, the upper with its hole. */}
        <polyline points={line(bottom)} stroke={MIRROR} strokeWidth={3} />
        <polyline points={line(topSide(-1))} stroke={MIRROR} strokeWidth={3} />
        <polyline points={line(topSide(1))} stroke={MIRROR} strokeWidth={3} />
        <line x1={gx} y1={hy - 10} x2={gx} y2={hy + 4} stroke={INK} strokeOpacity={0.5} strokeDasharray="2 2" />
        <line x1={hx} y1={hy - 10} x2={hx} y2={hy + 4} stroke={INK} strokeOpacity={0.5} strokeDasharray="2 2" />
        {/* The image: the coin's halves where they are seen, turned round. */}
        {imgLeft && imgMiddle && imgRight ? (
          <g strokeWidth={4} strokeOpacity={0.85}>
            <line
              x1={at(imgLeft.x, imgLeft.y)[0]}
              y1={at(imgLeft.x, imgLeft.y)[1]}
              x2={at(imgMiddle.x, imgMiddle.y)[0]}
              y2={at(imgMiddle.x, imgMiddle.y)[1]}
              stroke={COIN_LEFT}
            />
            <line
              x1={at(imgMiddle.x, imgMiddle.y)[0]}
              y1={at(imgMiddle.x, imgMiddle.y)[1]}
              x2={at(imgRight.x, imgRight.y)[0]}
              y2={at(imgRight.x, imgRight.y)[1]}
              stroke={COIN_RIGHT}
            />
          </g>
        ) : (
          imgMiddle && (
            <circle
              cx={at(imgMiddle.x, imgMiddle.y)[0]}
              cy={at(imgMiddle.x, imgMiddle.y)[1]}
              r={3}
              fill={COIN_LEFT}
              fillOpacity={0.85}
            />
          )
        )}
        {shown.second && (
          <circle
            cx={at(shown.second.x, shown.second.y)[0]}
            cy={at(shown.second.x, shown.second.y)[1]}
            r={4}
            fill="none"
            stroke={RAY.second}
            strokeWidth={1.5}
          />
        )}
        {imgMiddle && (
          <text
            x={at(imgMiddle.x, imgMiddle.y)[0]}
            y={at(imgMiddle.x, imgMiddle.y)[1] - 10}
            fill={INK}
            fontSize={10}
            textAnchor="middle"
          >
            {t("experiments.mirage.play.image_label")}
          </text>
        )}
      </g>
      {/* The coin, the handle the hand drags. */}
      <g
        role={onCoin ? "slider" : undefined}
        tabIndex={onCoin ? 0 : undefined}
        aria-label={onCoin ? t("experiments.mirage.coin") : undefined}
        aria-valuetext={onCoin ? readout : undefined}
        aria-valuenow={onCoin ? Math.round(coin.x_m * 1000) : undefined}
        aria-valuemin={onCoin ? Math.round(-(REACH * rimM(m) - coin.width_m / 2) * 1000) : undefined}
        aria-valuemax={onCoin ? Math.round((REACH * rimM(m) - coin.width_m / 2) * 1000) : undefined}
        className={onCoin && !held ? "cursor-grab outline-none" : "outline-none"}
        ref={onCoin ? holdTouch : undefined}
        onKeyDown={keys}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = e.currentTarget.ownerSVGElement;
          if (!onCoin || !svg) return;
          e.stopPropagation();
          svg.setPointerCapture?.(e.pointerId);
          holding.current = true;
          setHeld(true);
        }}
      >
        <rect x={lx - 10} y={Math.min(ly, ry) - 18} width={rx - lx + 20} height={30} fill="transparent" />
        {coin.raised_m > 0 && (
          <line
            x1={mx}
            y1={my}
            x2={mx}
            y2={at(middle[0], bottomY(m, middle[0]))[1]}
            stroke={INK}
            strokeOpacity={0.5}
            strokeWidth={2}
          />
        )}
        <line x1={lx} y1={ly} x2={mx} y2={my} stroke={COIN_LEFT} strokeWidth={4} />
        <line x1={mx} y1={my} x2={rx} y2={ry} stroke={COIN_RIGHT} strokeWidth={4} />
        <text x={mx} y={Math.max(ly, ry) + 14} fill={INK} fontSize={10} textAnchor="middle">
          {t("experiments.mirage.play.coin_label")}
        </text>
      </g>
    </svg>
  );
}
