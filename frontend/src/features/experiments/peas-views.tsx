/**
 * The drawings of Mendel's peas' page: `TreeView` (the grandparents, the pod of their
 * eight children with the sown one ringed, the last two pods of its peas), `ShareView`
 * (the share of wrinkled ones as the harvest grows, with Mendel's plants and his total)
 * and `SquareView` (Punnett's square of a child with a hidden copy, left to itself).
 *
 * Apart from `peas-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `peas-sections.tsx` the text below it. Every
 * pea and number drawn is the port's (`simulate/peas.ts`).
 */

import { useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  MENDEL_EXTREMES,
  MENDEL_PLANTS,
  MENDEL_WRINKLED,
  MOST_SEEDS,
  POD,
  children,
  ifHidden,
  scatter,
  type Bed,
  type PeasFigures,
} from "./simulate/peas";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's hues: a round pea, a wrinkled one. */
const ROUND_HUE = 2;
const WRINKLED_HUE = 1;
/** What a pea carries, by its copies of `r`. */
const GENES = ["RR", "Rr", "rr"] as const;

/** A wrinkled pea's outline, radius 1: dents and corners, always the same ones. */
const DENTS = [1, 0.8, 0.98, 0.78, 1.02, 0.84, 0.96, 0.76, 1, 0.82, 0.97, 0.8];
const WRINKLED = DENTS.map((r, i) => {
  const a = (2 * Math.PI * i) / DENTS.length;
  return `${(r * Math.cos(a)).toFixed(3)},${(r * Math.sin(a)).toFixed(3)}`;
}).join(" ");

/** Whether an element took the focus from the keyboard rather than a click:
 *  only then is its ring drawn. A browser that cannot tell draws it. */
function keyboardFocus(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

/** One pea, round or wrinkled; with `look` what it carries stands in it. */
function Pea({ x, y, r, copies, look }: { x: number; y: number; r: number; copies: number; look: boolean }) {
  const hue = useChartHue();
  const wrinkled = copies === 2;
  const paint = {
    fill: hue(wrinkled ? WRINKLED_HUE : ROUND_HUE),
    fillOpacity: wrinkled ? 0.4 : 0.3,
    stroke: hue(wrinkled ? WRINKLED_HUE : ROUND_HUE),
    strokeWidth: 1.3 / r,
  };
  return (
    <g>
      <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${r})`}>
        {wrinkled ? <polygon points={WRINKLED} strokeLinejoin="round" {...paint} /> : <circle r={0.94} {...paint} />}
        {!look &&
          (wrinkled ? (
            <path
              d="M-0.5,-0.3 Q-0.15,0 -0.4,0.4 M0,-0.55 Q0.2,-0.1 0.05,0.25 M0.45,-0.25 Q0.25,0.2 0.45,0.4"
              fill="none"
              stroke={paint.stroke}
              strokeWidth={paint.strokeWidth}
            />
          ) : (
            <path d="M-0.55,-0.2 A0.6,0.6 0 0 1 -0.1,-0.58" fill="none" stroke="white" strokeWidth={0.14} />
          ))}
      </g>
      {look && (
        <text x={x} y={y + r * 0.35} fontSize={r} fontWeight={600} textAnchor="middle" className="fill-current">
          {GENES[copies]}
        </text>
      )}
    </g>
  );
}

const TREE = { width: 360, height: 282, middle: 180 };
const PARENTS = { y: 32, r: 17, apart: 46 };
const PODS = { y: 100, r: 13, step: 34 };
/** Two pods as wide as the children's: with four, two a row, a phone's letters were 6 px high. */
const CROP = { ys: [187, 222], r: 12 };

/** A pod round `POD` peas: pointed at both ends, a stalk at the left. */
function Pod({ x, y, half, tall }: { x: number; y: number; half: number; tall: number }) {
  return (
    <path
      d={`M${x - half - 6},${y} C${x - half},${y - tall * 1.25} ${x + half},${y - tall * 1.25} ${x + half + 6},${y} C${x + half},${y + tall * 1.25} ${x - half},${y + tall * 1.25} ${x - half - 6},${y} z`}
      fill="currentColor"
      fillOpacity={0.08}
      stroke="currentColor"
      strokeOpacity={0.6}
      strokeWidth={1.2}
    />
  );
}

const childX = (at: number) => TREE.middle + (at - (POD - 1) / 2) * PODS.step;

/** One child in its pod: pressed, it is the one sown. */
function Child({
  at,
  copies,
  look,
  sown,
  onSow,
}: {
  at: number;
  copies: number;
  look: boolean;
  sown: boolean;
  onSow?: () => void;
}) {
  const { t } = useTranslation();
  const [focused, setFocused] = useState(false);
  const x = childX(at);
  const pea = <Pea x={x} y={PODS.y} r={PODS.r} copies={copies} look={look} />;
  const ring = (sown || focused) && (
    <circle
      cx={x}
      cy={PODS.y}
      r={PODS.r + 3}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeDasharray={focused ? "4 3" : undefined}
    />
  );
  if (!onSow)
    return (
      <g>
        {pea}
        {ring}
      </g>
    );
  const keys = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onSow();
  };
  return (
    <g
      role="button"
      tabIndex={0}
      aria-pressed={sown}
      aria-label={t("experiments.peas.tree.sow", { child: at + 1 })}
      className="cursor-pointer outline-none"
      onClick={onSow}
      onKeyDown={keys}
      onFocus={(e) => setFocused(keyboardFocus(e.currentTarget))}
      onBlur={() => setFocused(false)}
    >
      <rect x={x - PODS.step / 2} y={PODS.y - 22} width={PODS.step} height={44} fill="transparent" />
      {pea}
      {ring}
    </g>
  );
}

/** The last pods of the harvest, the newest below. */
function Crop({ peas, look }: { peas: readonly number[]; look: boolean }) {
  const first = Math.max(0, Math.ceil(peas.length / POD) - CROP.ys.length);
  return CROP.ys.map((y, row) => {
    const pod = POD * (first + row);
    const inside = peas.slice(pod, pod + POD);
    if (inside.length === 0) return null;
    return (
      <g key={row}>
        <Pod x={TREE.middle} y={y} half={PODS.step * 4} tall={16} />
        {inside.map((copies, i) => (
          <Pea key={i} x={childX(i)} y={y} r={CROP.r} copies={copies} look={look} />
        ))}
      </g>
    );
  });
}

/** Three generations: who is crossed, what they bear, and what one of the children bears in turn. */
export function TreeView({
  bed,
  peas,
  f,
  look,
  onSow,
}: {
  bed: Bed;
  peas: readonly number[];
  f: PeasFigures;
  look: boolean;
  onSow?: (child: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const v = (key: string, o?: Record<string, string>) => t(`experiments.peas.tree.${key}`, o);
  const n = (value: number) => formatNumber(value, 0, locale);
  const [left, right] = [TREE.middle - PARENTS.apart, TREE.middle + PARENTS.apart];
  const label = { x: 8, fontSize: 12, fontWeight: 600, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${TREE.width} ${TREE.height}`}
      role="group"
      aria-label={t("experiments.peas.view_tree")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g stroke="currentColor" strokeOpacity={0.5} fill="none">
        <path d={`M${TREE.middle},${PARENTS.y + 10} V${PODS.y - 21}`} />
        <path d={`M${childX(bed.child - 1)},${PODS.y + PODS.r + 3} V130 H${TREE.middle} V168`} />
      </g>
      <text y={18} {...label}>
        {v("grandparents")}
      </text>
      <Pea x={left} y={PARENTS.y} r={PARENTS.r} copies={bed.mother} look />
      <text x={TREE.middle} y={PARENTS.y + 6} fontSize={18} textAnchor="middle" className="fill-current">
        ×
      </text>
      <Pea x={right} y={PARENTS.y} r={PARENTS.r} copies={bed.father} look />
      <text y={72} {...label}>
        {v("children")}
      </text>
      <Pod x={TREE.middle} y={PODS.y} half={PODS.step * 4} tall={18} />
      {children(bed).map((copies, at) => (
        <Child
          key={at}
          at={at}
          copies={copies}
          look={look}
          sown={at === bed.child - 1}
          onSow={onSow && (() => onSow(at + 1))}
        />
      ))}
      <text y={158} {...label}>
        {v("grandchildren")}
      </text>
      {bed.partner === "wrinkled" && (
        <g>
          <text x={TREE.middle + 16} y={156} fontSize={16} textAnchor="middle" className="fill-current">
            ×
          </text>
          <Pea x={TREE.middle + 36} y={151} r={11} copies={2} look={look} />
        </g>
      )}
      <Crop peas={peas} look={look} />
      <text x={8} y={258} fontSize={13} fontWeight={600} className="fill-current">
        {v("round", { n: n(f.round) })}
      </text>
      <text x={352} y={258} fontSize={13} fontWeight={600} textAnchor="end" className="fill-current">
        {v("wrinkled", { n: n(f.wrinkled) })}
      </text>
      {look && (
        <text x={TREE.middle} y={274} fontSize={12} textAnchor="middle" className="fill-current">
          {`RR ${n(f.round - f.hidden)} · Rr ${n(f.hidden)} · rr ${n(f.wrinkled)}`}
        </text>
      )}
    </svg>
  );
}

const SHARE = { width: 360, height: 216, left: 34, right: 346, top: 24, foot: 176, points: 160 };
const shareX = (peas: number) => SHARE.left + (Math.log(peas) / Math.log(MOST_SEEDS)) * (SHARE.right - SHARE.left);
const shareY = (share: number) => SHARE.foot - share * (SHARE.foot - SHARE.top);

/** The harvest's sizes the curves are drawn at: evenly spaced on the logarithmic axis, whole and each once. */
const SIZES = [
  ...new Set(Array.from({ length: SHARE.points + 1 }, (_, i) => Math.round(MOST_SEEDS ** (i / SHARE.points)))),
];

/** Two standard deviations either way of what a child with a hidden copy bears. */
function bandOf(chance: number): string {
  const edge = (side: number) => (n: number) =>
    `${shareX(n).toFixed(1)},${shareY(Math.min(1, Math.max(0, chance + side * 2 * scatter(chance, n)))).toFixed(1)}`;
  return [...SIZES.map(edge(1)), ...[...SIZES].reverse().map(edge(-1))].join(" ");
}

/** The share of wrinkled ones after each of `SIZES` harvested. */
function wayOf(peas: readonly number[]): string {
  const points: string[] = [];
  let wrinkled = 0;
  let next = 0;
  peas.forEach((copies, i) => {
    if (copies === 2) wrinkled += 1;
    if (i + 1 !== SIZES[next] && i + 1 !== peas.length) return;
    points.push(`${shareX(i + 1).toFixed(1)},${shareY(wrinkled / (i + 1)).toFixed(1)}`);
    next += 1;
  });
  return points.join(" ");
}

/** Mendel's plants and his whole harvest, which bore of themselves. */
function MendelMarks() {
  const at = ([round, wrinkled]: readonly [number, number]) => ({
    cx: shareX(round + wrinkled),
    cy: shareY(wrinkled / (round + wrinkled)),
  });
  const [x, y] = [shareX(MOST_SEEDS), shareY(MENDEL_WRINKLED / MOST_SEEDS)];
  return (
    <g data-mendel>
      {MENDEL_PLANTS.map((plant, i) => (
        <circle key={i} {...at(plant)} r={2.6} fill="currentColor" />
      ))}
      {MENDEL_EXTREMES.map((plant, i) => (
        <circle key={i} {...at(plant)} r={3.2} fill="none" stroke="currentColor" strokeWidth={1.4} />
      ))}
      <path d={`M${x - 5},${y} L${x},${y - 5} L${x + 5},${y} L${x},${y + 5} z`} fill="currentColor" />
    </g>
  );
}

/** The share of wrinkled ones over the peas harvested, against what a hidden copy would bring. */
export function ShareView({ bed, peas }: { bed: Bed; peas: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const chance = ifHidden(bed.partner);
  const words = { fontSize: 10, className: "fill-current" };
  return (
    <svg
      viewBox={`0 0 ${SHARE.width} ${SHARE.height}`}
      role="img"
      aria-label={t("experiments.peas.view_share")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <polygon points={bandOf(chance)} fill={hue(WRINKLED_HUE)} fillOpacity={0.16} />
      <line
        x1={SHARE.left}
        x2={SHARE.right}
        y1={shareY(chance)}
        y2={shareY(chance)}
        stroke={hue(WRINKLED_HUE)}
        strokeDasharray="5 4"
      />
      <polyline points={wayOf(peas)} fill="none" stroke={hue(WRINKLED_HUE)} strokeWidth={2} strokeLinejoin="round" />
      {bed.partner === "self" && <MendelMarks />}
      <path d={`M${SHARE.left},${SHARE.top} V${SHARE.foot} H${SHARE.right}`} fill="none" stroke="currentColor" />
      {[0, 25, 50, 75, 100].map((percent) => (
        <text key={percent} x={SHARE.left - 4} y={shareY(percent / 100) + 3} textAnchor="end" {...words}>
          {formatNumber(percent, 0, locale)}
        </text>
      ))}
      {[1, 10, 100, 1000, MOST_SEEDS].map((n) => (
        <g key={n}>
          <line x1={shareX(n)} x2={shareX(n)} y1={SHARE.foot} y2={SHARE.foot + 4} stroke="currentColor" />
          <text x={shareX(n)} y={SHARE.foot + 15} textAnchor="middle" {...words}>
            {formatNumber(n, 0, locale)}
          </text>
        </g>
      ))}
      <text x={4} y={14} {...words}>
        {t("experiments.peas.share.axis_share")}
      </text>
      <text x={SHARE.right} y={SHARE.height - 8} textAnchor="end" {...words}>
        {t("experiments.peas.share.axis_peas")}
      </text>
    </svg>
  );
}

const SQUARE = { width: 340, height: 232, left: 120, top: 52, cell: 84 };

/** Punnett's square: what the egg cell brings by row, the pollen by column, a pea in every box. */
export function SquareView() {
  const { t } = useTranslation();
  const { left, top, cell } = SQUARE;
  const middle = (i: number) => (i + 0.5) * cell;
  const letters = { fontSize: 20, fontWeight: 600, textAnchor: "middle", className: "fill-current" } as const;
  return (
    <svg
      viewBox={`0 0 ${SQUARE.width} ${SQUARE.height}`}
      role="img"
      aria-label={t("experiments.peas.view_square")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={left + cell} y={18} fontSize={12} textAnchor="middle" className="fill-current">
        {t("experiments.peas.square.pollen")}
      </text>
      <text x={left - 44} y={top + cell + 4} fontSize={12} textAnchor="end" className="fill-current">
        {t("experiments.peas.square.egg")}
      </text>
      {["R", "r"].map((copy, i) => (
        <g key={copy}>
          <text x={left + middle(i)} y={top - 10} {...letters}>
            {copy}
          </text>
          <text x={left - 22} y={top + middle(i) + 7} {...letters}>
            {copy}
          </text>
        </g>
      ))}
      {[0, 1].flatMap((row) =>
        [0, 1].map((column) => (
          <g key={`${row}${column}`}>
            <rect
              x={left + column * cell}
              y={top + row * cell}
              width={cell}
              height={cell}
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.6}
            />
            <Pea x={left + middle(column)} y={top + middle(row)} r={27} copies={row + column} look />
          </g>
        )),
      )}
    </svg>
  );
}
