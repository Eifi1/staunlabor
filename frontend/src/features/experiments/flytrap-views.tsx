/**
 * The drawings of the page on the trap that counts to two: `TrapView` (the trap cut across, its hairs, the fly and the two lobes),
 * `ChargeView` (the charge in the leaf over the last minute) and `ShapeView` (the shapes three leaves can rest in). Every number
 * drawn is the port's (`simulate/flytrap.ts`). The page (`flytrap-page.tsx`) holds the state and the play, `flytrap-sections.tsx`
 * the text below it.
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ALONE_UC,
  SAMPLE_S,
  THRESHOLD_UC,
  charge,
  crossBend,
  naturalBend,
  signals,
  stretch,
  type Closing,
} from "./simulate/flytrap";
import { STAGE, VIEW_FRAME } from "./stage";

const NBSP = "\u00a0";
const HUES = { own: 0, threshold: 1, alone: 2 } as const;

/** The trap in the drawing's own units: the hinge, a lobe's length, how wide it stands open and nearly shut, and how strongly the
 *  drawing curls it for a bend of 1, radians: far more than the real leaf, or it would hardly show. */
const TRAP = { width: 360, height: 230, hx: 180, hy: 196, lobe: 120, open: 0.84, shut: 0.04, curl: 0.9 } as const;
/** Where the three hairs of a lobe stand, as shares of its length. */
const HAIRS = [0.36, 0.5, 0.64] as const;
const LOBE_POINTS = 24;
/** How long a touched hair stays marked, s. */
const MARK_S = 0.5;

/** A place on the right-hand lobe and the way the lobe runs there, radians from upright. */
function lobePoint(bend: number, along: number): { x: number; y: number; turn: number } {
  // The drawing's lobes meet at a bend of −1; beyond that only their curl goes on.
  const wide = TRAP.shut + ((TRAP.open - TRAP.shut) * (Math.max(-1, bend) + 1)) / 2;
  let x: number = TRAP.hx;
  let y: number = TRAP.hy;
  const pieces = Math.max(1, Math.round(along * LOBE_POINTS));
  for (let k = 0; k < pieces; k++) {
    const turn = wide + TRAP.curl * bend * (((k + 0.5) / pieces) * along - 0.5);
    x += ((along * TRAP.lobe) / pieces) * Math.sin(turn);
    y -= ((along * TRAP.lobe) / pieces) * Math.cos(turn);
  }
  return { x, y, turn: wide + TRAP.curl * bend * (along - 0.5) };
}

/** From a place on the lobe `out` towards the inside of the trap and `up` along the lobe. */
function off(bend: number, along: number, out: number, up = 0): [number, number] {
  const { x, y, turn } = lobePoint(bend, along);
  return [x - out * Math.cos(turn) + up * Math.sin(turn), y - out * Math.sin(turn) - up * Math.cos(turn)];
}

const spot = ([x, y]: readonly [number, number]) => `${x.toFixed(2)},${y.toFixed(2)}`;

/** One lobe with its hairs and the long tooth at its edge, the right-hand one; `touched` is the hair that is bent. */
function Lobe({ bend, touched, colour }: { bend: number; touched: number | null; colour: string }) {
  const line = Array.from({ length: LOBE_POINTS + 1 }, (_, k) => spot(off(bend, k / LOBE_POINTS, 0))).join(" ");
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${spot(off(bend, 1, 0))} L${spot(off(bend, 1, 4, 22))}`} stroke={colour} strokeWidth={2.5} />
      <polyline points={line} stroke={colour} strokeWidth={8} />
      {HAIRS.map((along, k) => (
        <path
          key={along}
          d={`M${spot(off(bend, along, 4))} L${spot(off(bend, along, 14, k === touched ? 9 : 0))}`}
          stroke="currentColor"
          strokeWidth={1.8}
        />
      ))}
      {touched !== null && (
        <circle
          cx={off(bend, HAIRS[touched], 14, 9)[0]}
          cy={off(bend, HAIRS[touched], 14, 9)[1]}
          r={5}
          stroke="currentColor"
          strokeWidth={2}
        />
      )}
    </g>
  );
}

/** The fly, standing on the right-hand lobe just below a hair. */
function Fly({ bend, along }: { bend: number; along: number }) {
  const [x, y] = off(bend, along, 9);
  const turn = (lobePoint(bend, along).turn * 180) / Math.PI;
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(2)})`} className="fill-current">
      <ellipse cx={-3} cy={3} rx={2.6} ry={6} fillOpacity={0.4} transform="rotate(-14)" />
      <ellipse cx={0} cy={0} rx={3.4} ry={5.6} />
      <circle cx={0} cy={-7.4} r={2.8} />
    </g>
  );
}

/** The trap at `t_s`: `touches` are those up to now, `shut` when it was set off, if it was. */
export function TrapView({
  touches,
  t_s,
  shut,
  leaf,
}: {
  touches: readonly number[];
  t_s: number;
  shut: number | null;
  leaf: Closing;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const moved = shut === null || t_s < shut ? 0 : Math.round((t_s - shut) / SAMPLE_S);
  const bend = leaf.bends[Math.min(moved, leaf.bends.length - 1)];
  const last = touches.length - 1;
  const hair = Math.max(0, last) % HAIRS.length;
  const marked = last >= 0 && t_s - touches[last] < MARK_S ? hair : null;
  return (
    <svg
      viewBox={`0 0 ${TRAP.width} ${TRAP.height}`}
      role="img"
      aria-label={t("experiments.flytrap.view_trap")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${TRAP.hx},${TRAP.hy} V${TRAP.height}`} stroke={hue(HUES.own)} strokeWidth={10} />
      <g transform={`matrix(-1 0 0 1 ${2 * TRAP.hx} 0)`}>
        <Lobe bend={bend} touched={null} colour={hue(HUES.own)} />
      </g>
      <Lobe bend={bend} touched={marked} colour={hue(HUES.own)} />
      <Fly bend={bend} along={HAIRS[hair] - 0.1} />
      <circle cx={TRAP.hx} cy={TRAP.hy} r={7} fill={hue(HUES.own)} />
      <g fontSize={15} textAnchor="end" className="fill-current">
        <text x={346} y={26}>
          {`${formatNumber(charge(touches, t_s), 1, locale)}${NBSP}µC`}
        </text>
        <text x={346} y={47}>
          {`${formatNumber(t_s, 1, locale)}${NBSP}s`}
        </text>
      </g>
    </svg>
  );
}

/** The charge's chart in its own units; it shows a minute, µC up to `most`. */
const CHART = { width: 360, height: 252, left: 34, right: 346, top: 28, base: 176, span_s: 60, most: 16 } as const;
/** How far from the right edge the present stands once the minute is over, s, and the curve's points. */
const AHEAD_S = 5;
const POINTS = 240;

/** The charge from `from` on up to now, with the leaps of the signals. */
function chargeLine(touches: readonly number[], from: number, now: number): [number, number][] {
  const grid = Array.from({ length: POINTS + 1 }, (_, k): [number, number] => {
    const at = from + (k / POINTS) * (now - from);
    return [at, charge(touches, at)];
  });
  const leaps = signals(touches)
    .filter((at) => at >= from && at <= now)
    .flatMap((at): [number, number][] => {
      const after = charge(touches, at);
      return [
        [at, after - (THRESHOLD_UC - ALONE_UC)],
        [at, after],
      ];
    });
  // At the same moment the lower end of a leap comes first.
  return [...grid, ...leaps].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

/** The charge of the last minute, and the two lines it is held against. */
export function ChargeView({ touches, t_s }: { touches: readonly number[]; t_s: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const from = Math.max(0, t_s + AHEAD_S - CHART.span_s);
  const x = (s: number) => CHART.left + ((s - from) / CHART.span_s) * (CHART.right - CHART.left);
  const y = (uc: number) => CHART.base - (uc / CHART.most) * (CHART.base - CHART.top);
  const first = Math.ceil(from / 10);
  const times = Array.from({ length: 7 }, (_, k) => 10 * (first + k)).filter((s) => s <= from + CHART.span_s);
  const lines = [
    ["threshold", THRESHOLD_UC, "7 4", 222],
    ["alone", ALONE_UC, "2 4", 241],
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.flytrap.view_charge")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`} fill="none" stroke="currentColor" />
      <g fontSize={11} className="fill-current">
        <text x={8} y={16}>
          {t("experiments.flytrap.chart.charge")}
        </text>
        <text x={CHART.right} y={CHART.base + 29} textAnchor="end">
          {t("experiments.flytrap.chart.time")}
        </text>
        {[0, 4, 10, 16].map((uc) => (
          <text key={uc} x={CHART.left - 6} y={y(uc) + 4} textAnchor="end">
            {formatNumber(uc, 0, locale)}
          </text>
        ))}
        {times.map((s) => (
          <text key={s} x={x(s)} y={CHART.base + 15} textAnchor="middle">
            {formatNumber(s, 0, locale)}
          </text>
        ))}
        {lines.map(([key, , , at]) => (
          <text key={key} x={CHART.left + 32} y={at}>
            {t(`experiments.flytrap.chart.${key}`)}
          </text>
        ))}
      </g>
      {lines.map(([key, uc, dash, at]) => (
        <path
          key={key}
          d={`M${CHART.left},${y(uc)} H${CHART.right} M${CHART.left},${at - 4} h26`}
          stroke={hue(HUES[key])}
          strokeWidth={2}
          strokeDasharray={dash}
        />
      ))}
      <polyline
        points={chargeLine(touches, from, t_s)
          .map(([s, uc]) => spot([x(s), y(uc)]))
          .join(" ")}
        fill="none"
        stroke={hue(HUES.own)}
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <circle cx={x(t_s)} cy={y(charge(touches, t_s))} r={5} fill={hue(HUES.own)} stroke="var(--bg-surface-2)" />
    </svg>
  );
}

/** The shapes' chart in its own units: the natural bend from 1 to −2 along it, the leaf's own bend up it. */
const SHAPES = { width: 360, height: 268, left: 34, right: 346, top: 30, base: 190, high: 1.1, low: -1.4 } as const;
/** The three leaves drawn, by their bulge, 1/m. */
const LEAVES = [
  ["flat", 7, "2 4", 230],
  ["typical", 10, undefined, 245],
  ["bulged", 15, "8 4", 260],
] as const;
const shapeX = (natural: number) => SHAPES.left + ((1 - natural) / 3) * (SHAPES.right - SHAPES.left);
const shapeY = (bend: number) =>
  SHAPES.top + ((SHAPES.high - bend) / (SHAPES.high - SHAPES.low)) * (SHAPES.base - SHAPES.top);

/** Where a leaf can rest, in pieces: only stable shapes, and only within the chart. */
function rests(bulge: number): string[] {
  const alpha = stretch(bulge);
  const pieces: string[][] = [[]];
  for (let k = 0; k <= 1300; k++) {
    const bend = 1 - k / 400;
    const natural = naturalBend(bend, alpha);
    if (natural >= -2 && natural > naturalBend(bend - 1 / 400, alpha)) {
      pieces[pieces.length - 1].push(spot([shapeX(natural), shapeY((bend + crossBend(bend, alpha)) / 2)]));
    } else if (pieces[pieces.length - 1].length > 0) pieces.push([]);
  }
  return pieces.filter((piece) => piece.length > 1).map((piece) => piece.join(" "));
}

/** The bend a flat, a typical and a strongly bulged leaf rest in while the plant turns the natural bend. */
export function ShapeView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curves = useMemo(() => LEAVES.map(([, bulge]) => rests(bulge)), []);
  return (
    <svg
      viewBox={`0 0 ${SHAPES.width} ${SHAPES.height}`}
      role="img"
      aria-label={t("experiments.flytrap.view_shapes")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${SHAPES.left},${SHAPES.top} V${SHAPES.base} H${SHAPES.right}`} fill="none" stroke="currentColor" />
      <path d={`M${SHAPES.left},${shapeY(0)} H${SHAPES.right}`} stroke="currentColor" strokeOpacity={0.4} />
      <g fontSize={11} className="fill-current">
        <text x={8} y={17}>
          {t("experiments.flytrap.chart.bend")}
        </text>
        <text x={SHAPES.right} y={SHAPES.base + 28} textAnchor="end">
          {t("experiments.flytrap.chart.natural")}
        </text>
        {[1, 0, -1].map((bend) => (
          <text key={bend} x={SHAPES.left - 6} y={shapeY(bend) + 4} textAnchor="end">
            {formatNumber(bend, 0, locale)}
          </text>
        ))}
        {[1, 0, -1, -2].map((natural) => (
          <text key={natural} x={shapeX(natural)} y={SHAPES.base + 14} textAnchor="middle">
            {formatNumber(natural, 0, locale)}
          </text>
        ))}
        {LEAVES.map(([key, , , at]) => (
          <text key={key} x={SHAPES.left + 38} y={at}>
            {t(`experiments.flytrap.chart.${key}`)}
          </text>
        ))}
      </g>
      <g fill="none" strokeWidth={2.5} strokeLinejoin="round">
        {LEAVES.map(([key, , dash, at], k) => (
          <g key={key} stroke={hue(k)} strokeDasharray={dash}>
            <path d={`M${SHAPES.left},${at - 4} h30`} />
            {curves[k].map((piece) => (
              <polyline key={piece.slice(0, 24)} points={piece} />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}
