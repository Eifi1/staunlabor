/**
 * The drawings of the page on the fastest slide: `SlideView`, `PriceChart`, `StrobeView`. The page holds the state and the play,
 * `fastestslide-sections.tsx` the text below it. Every number is the port's (`simulate/fastestslide.ts`).
 */

import { useMemo, useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  bestPlace,
  deepestM,
  DROP_M,
  place,
  SHARES,
  type Place,
  type Slide,
  type SlideFigures,
} from "./simulate/fastestslide";
import { STAGE, VIEW_FRAME } from "./stage";

const OWN_HUE = 0;
const BEST_HUE = 1;
/** Words over a line: the drawing's ground around each letter. */
const HALO = { paintOrder: "stroke", stroke: "var(--bg-surface-2)", strokeWidth: 4, strokeLinejoin: "round" } as const;

/** The room for the tracks in the drawing's own units; right of it the finish's word, below it the lines' names. */
const SCENE = { width: 360, height: 262, left: 16, right: 300, top: 28, base: 232 } as const;
/** Straight bits that draw the bent track. */
const BITS = 60;

/** Metres to the drawing's units for a finish `run` metres along. */
function sceneOf(run: number) {
  const { left, right, top, base } = SCENE;
  const scale = Math.min((right - left) / run, (base - top) / deepestM(run));
  const start = left + (right - left - run * scale) / 2;
  return {
    x: (m: number) => start + m * scale,
    y: (m: number) => top + m * scale,
    depth: (at: number) => (at - top) / scale,
  };
}
type Scene = ReturnType<typeof sceneOf>;

const outline = (points: readonly (readonly [number, number])[], { x, y }: Scene) =>
  points.map(([across, down]) => `${x(across).toFixed(1)},${y(down).toFixed(1)}`).join(" ");

/** The slide's corners with its start and its finish, m. */
const cornersOf = (slide: Slide) =>
  [0, ...slide.depths_m, DROP_M].map((depth, i) => [SHARES[i] * slide.run_m, depth] as const);

/** The fastest track as points, m. */
const bentTrack = (run: number, best: number) =>
  Array.from({ length: BITS + 1 }, (_, i) => bestPlace(run, (best * i) / BITS)).map((p) => [p.x_m, p.y_m] as const);

/** The start's and the finish's words and their posts. */
function Ends({ run, scene }: { run: number; scene: Scene }) {
  const { t } = useTranslation();
  const [x, y] = [scene.x(run), scene.y(DROP_M)];
  return (
    <g fontSize={12} className="fill-current">
      <circle cx={scene.x(0)} cy={scene.y(0)} r={3.5} />
      <circle cx={x} cy={y} r={3.5} />
      <text x={scene.x(0) - 4} y={scene.y(0) - 13}>
        {t("experiments.fastestslide.scene.start")}
      </text>
      <text x={x + 9} y={y + 4} style={HALO}>
        {t("experiments.fastestslide.scene.finish")}
      </text>
    </g>
  );
}

/** A line's colour and its name. */
function Key({
  x,
  y,
  hue,
  name,
  dashed = false,
}: {
  x: number;
  y: number;
  hue: string;
  name: string;
  dashed?: boolean;
}) {
  return (
    <>
      <line
        x1={x}
        y1={y}
        x2={x + 22}
        y2={y}
        stroke={hue}
        strokeWidth={3}
        strokeDasharray={dashed ? "6 4" : undefined}
      />
      <text x={x + 27} y={y + 4} fontSize={12} className="fill-current">
        {name}
      </text>
    </>
  );
}

const Bead = ({ at, scene, hue }: { at: Place; scene: Scene; hue: string }) => (
  <circle cx={scene.x(at.x_m)} cy={scene.y(at.y_m)} r={6.5} fill={hue} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
);

/** The reader's track with its five corners to pull, the fastest one if it is shown, and a block on each. */
export function SlideView({
  slide,
  shown,
  clock,
  onDepth,
}: {
  slide: Slide;
  /** The fastest track's time where it is drawn, s; null where it is not. */
  shown: number | null;
  clock: number;
  onDepth?: (corner: number, depth: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const held = useRef<number | null>(null);
  const { width, height } = SCENE;
  const scene = sceneOf(slide.run_m);
  const bent = useMemo(() => (shown === null ? [] : bentTrack(slide.run_m, shown)), [slide.run_m, shown]);
  const grab = (event: PointerEvent<SVGGElement>, corner: number) => {
    event.currentTarget.ownerSVGElement?.setPointerCapture?.(event.pointerId);
    held.current = corner;
  };
  const pull = (event: PointerEvent<SVGSVGElement>) => {
    if (held.current === null || !onDepth) return;
    const at = svgPoint(event.currentTarget, event.clientX, event.clientY);
    if (at) onDepth(held.current, scene.depth(at[1]));
  };
  const release = () => {
    held.current = null;
  };
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.fastestslide.view_slide")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none`}
      onPointerMove={pull}
      onPointerUp={release}
      onPointerCancel={release}
    >
      {shown !== null && (
        <polyline
          points={outline(bent, scene)}
          fill="none"
          stroke={hue(BEST_HUE)}
          strokeWidth={3}
          strokeDasharray="6 4"
        />
      )}
      <polyline
        points={outline(cornersOf(slide), scene)}
        fill="none"
        stroke={hue(OWN_HUE)}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Ends run={slide.run_m} scene={scene} />
      {onDepth &&
        slide.depths_m.map((depth, i) => (
          <g
            key={SHARES[i + 1]}
            ref={holdTouch}
            className="cursor-ns-resize"
            transform={`translate(${scene.x(SHARES[i + 1] * slide.run_m)} ${scene.y(depth)})`}
            onPointerDown={(event) => grab(event, i)}
          >
            <circle r={16} fill="transparent" />
            <circle r={8} fill="var(--bg-surface-2)" stroke={hue(OWN_HUE)} strokeWidth={2} />
            <text y={3.5} fontSize={10} fontWeight={700} textAnchor="middle" className="fill-current">
              {i + 1}
            </text>
          </g>
        ))}
      {shown !== null && <Bead at={bestPlace(slide.run_m, clock)} scene={scene} hue={hue(BEST_HUE)} />}
      <Bead at={place(slide, clock)} scene={scene} hue={hue(OWN_HUE)} />
      <Key x={16} y={height - 12} hue={hue(OWN_HUE)} name={t("experiments.fastestslide.scene.own")} />
      {shown !== null && (
        <Key x={176} y={height - 12} hue={hue(BEST_HUE)} name={t("experiments.fastestslide.scene.best")} dashed />
      )}
    </svg>
  );
}

const CHART = { width: 360, height: 226, left: 34, right: 348, top: 40, base: 178 } as const;

/** A round step that gives an axis up to `most` two to five marks. */
function stepOf(most: number): number {
  return [0.5, 1, 2, 5, 10, 20].find((step) => most / step < 6) ?? 50;
}

/** What a centimetre more across costs on each of the slide's six pieces, and, dashed, on the fastest track. */
export function PriceChart({ shown }: { shown: SlideFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.fastestslide.chart.${key}`);
  const { width, height, left, right, top, base } = CHART;
  const highest = Math.max(...shown.prices, shown.best_price);
  const y = (price: number) => base - ((base - top - 16) * price) / highest;
  const step = stepOf(highest);
  const marks = Array.from({ length: Math.floor(highest / step) + 1 }, (_, i) => i * step);
  const each = (right - left) / shown.prices.length;
  const middle = (i: number) => left + (i + 0.5) * each;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.fastestslide.view_price")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={6} y={16} fontSize={12} className="fill-current">
        ms/cm
      </text>
      <Key x={110} y={12} hue={hue(BEST_HUE)} name={c("best")} dashed />
      {marks.map((price) => (
        <g key={price}>
          <line x1={left} y1={y(price)} x2={right} y2={y(price)} stroke="currentColor" strokeOpacity={0.2} />
          <text x={left - 5} y={y(price) + 4} fontSize={12} textAnchor="end" className="fill-current">
            {formatNumber(price, step < 1 ? 1 : 0, locale)}
          </text>
        </g>
      ))}
      {shown.prices.map((price, i) => (
        <rect
          key={SHARES[i]}
          x={middle(i) - 0.32 * each}
          y={y(price)}
          width={0.64 * each}
          height={base - y(price)}
          fill={hue(OWN_HUE)}
          fillOpacity={0.65}
        />
      ))}
      <line
        x1={left}
        y1={y(shown.best_price)}
        x2={right}
        y2={y(shown.best_price)}
        stroke={hue(BEST_HUE)}
        strokeWidth={2.5}
        strokeDasharray="6 4"
      />
      <g fontSize={12} textAnchor="middle" className="fill-current">
        {shown.prices.map((price, i) => (
          <g key={SHARES[i]}>
            <text x={middle(i)} y={y(price) - 6} fontWeight={700} style={HALO}>
              {formatNumber(price, 1, locale)}
            </text>
            <text x={middle(i)} y={base + 17}>
              {i + 1}
            </text>
          </g>
        ))}
        <text x={(left + right) / 2} y={height - 10}>
          {c("axis")}
        </text>
      </g>
    </svg>
  );
}

/** The strobe's flashes, s, and the one that is named. */
const FLASH_S = 0.1;
const NAMED = 5;

/** The straight slide and the fastest one, their blocks caught every tenth of a second; the fifth flash named on both. */
export function StrobeView({ slide, shown }: { slide: Slide; shown: SlideFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const scene = sceneOf(slide.run_m);
  const line = { ...slide, depths_m: SHARES.slice(1, -1).map((share) => share * DROP_M) };
  const flashes = (end: number) => Array.from({ length: Math.floor(end / FLASH_S) + 1 }, (_, i) => i * FLASH_S);
  const straight = flashes(shown.line_s).map((s) => place(line, s));
  const bent = flashes(shown.best_s).map((s) => bestPlace(slide.run_m, s));
  const named = `${formatNumber(NAMED * FLASH_S, 1, locale)}\u00a0s`;
  const dots = (places: readonly Place[], colour: string) =>
    places.map((at, i) => (
      <circle key={i} cx={scene.x(at.x_m)} cy={scene.y(at.y_m)} r={i === NAMED ? 6.5 : 4} fill={colour} />
    ));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.fastestslide.view_strobe")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polyline points={outline(cornersOf(line), scene)} fill="none" stroke={hue(OWN_HUE)} strokeWidth={1.5} />
      <polyline
        points={outline(bentTrack(slide.run_m, shown.best_s), scene)}
        fill="none"
        stroke={hue(BEST_HUE)}
        strokeWidth={1.5}
      />
      <Ends run={slide.run_m} scene={scene} />
      {dots(straight, hue(OWN_HUE))}
      {dots(bent, hue(BEST_HUE))}
      <g fontSize={12} fontWeight={700} className="fill-current">
        <text x={scene.x(straight[NAMED].x_m) + 4} y={scene.y(straight[NAMED].y_m) - 11}>
          {named}
        </text>
        <text x={scene.x(bent[NAMED].x_m) - 10} y={scene.y(bent[NAMED].y_m) + 14} textAnchor="end">
          {named}
        </text>
      </g>
      <Key x={16} y={SCENE.height - 12} hue={hue(OWN_HUE)} name={t("experiments.fastestslide.scene.straight")} />
      <Key x={176} y={SCENE.height - 12} hue={hue(BEST_HUE)} name={t("experiments.fastestslide.scene.best")} />
    </svg>
  );
}
