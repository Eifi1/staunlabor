/**
 * The drawings of the page "The cube that flips by itself": `CubeView` (the twelve lines the visitor looks at),
 * `ModelView` (what the model reads into them, and how it came to it), `WaitsView` (waits as bars under a gamma curve)
 * and `CausesView` (the trick: fatigue alone, jolts alone, both).
 *
 * Apart from `neckercube-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number drawn is the
 * port's (`simulate/neckercube.ts`) or the visitor's own press.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SAMPLE_S, density, type Reading, type Run, type Sample } from "./simulate/neckercube";
import { STAGE, VIEW_FRAME } from "./stage";

/** The two readings' colours: the cube seen from above, its near square at the lower left, and from below. */
const HUES = [2, 4] as const;
type Which = 0 | 1;

type Point = readonly [number, number];
const path = (points: readonly Point[]) => points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");

/** The two squares of a cube drawn `size` across: the lower left one, then the upper right one, each from its lower
 *  left corner round against the clock. */
function squares(x: number, y: number, size: number): [Point[], Point[]] {
  const side = size * 0.7;
  const shift = size - side;
  const at = (left: number, foot: number): Point[] => [
    [left, foot],
    [left + side, foot],
    [left + side, foot - side],
    [left, foot - side],
  ];
  return [at(x, y + size), at(x + shift, y + size - shift)];
}

/** The twelve lines, every one alike, and, where a reading is given, its near square tinted. */
function Wires({ x, y, size, near }: { x: number; y: number; size: number; near?: Which }) {
  const hue = useChartHue();
  const [low, high] = squares(x, y, size);
  return (
    <g stroke="currentColor" strokeWidth={Math.max(2, size / 55)} strokeLinejoin="round" strokeLinecap="round">
      {near !== undefined && (
        <polygon
          data-testid={`near-${near}`}
          points={path(near === 0 ? low : high)}
          fill={hue(HUES[near])}
          fillOpacity={0.4}
          stroke="none"
        />
      )}
      {[low, high].map((corners, k) => (
        <polygon key={k} points={path(corners)} fill="none" />
      ))}
      {low.map(([x1, y1], k) => (
        <line key={k} x1={x1} y1={y1} x2={high[k][0]} y2={high[k][1]} />
      ))}
    </g>
  );
}

/** One of the two cubes as a solid body: its near square and the two faces it leaves in sight. */
function Solid({ x, y, size, which, lit }: { x: number; y: number; size: number; which: Which; lit: boolean }) {
  const hue = useChartHue();
  const [low, high] = squares(x, y, size);
  const near = which === 0 ? low : high;
  const far = which === 0 ? high : low;
  // From above and the right the top and the right face show, from below and the left the other two.
  const faces =
    which === 0
      ? [near, side(near, far, 2, 3), side(near, far, 1, 2)]
      : [near, side(near, far, 0, 1), side(near, far, 3, 0)];
  return (
    <g fill={hue(HUES[which])} stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" opacity={lit ? 1 : 0.3}>
      {faces.map((face, k) => (
        <polygon key={k} points={path(face)} fillOpacity={0.6 - 0.2 * k} />
      ))}
    </g>
  );
}

/** The face between corners `a` and `b` of the near square and the same corners of the far one. */
const side = (near: Point[], far: Point[], a: number, b: number): Point[] => [near[a], near[b], far[b], far[a]];

const CUBE = { width: 400, height: 250, x: 100, y: 34, size: 200 } as const;

/** The bare drawing, as ambiguous as it is, and how long there is still to look. */
export function CubeView({ progress }: { progress: string }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${CUBE.width} ${CUBE.height}`}
      role="img"
      aria-label={t("experiments.neckercube.view_cube")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <text x={12} y={22} fontSize={14} className="fill-current">
        {progress}
      </text>
      <Wires x={CUBE.x} y={CUBE.y} size={CUBE.size} />
    </svg>
  );
}

const MODEL = { width: 400, height: 300, left: 14, right: 386 } as const;
/** How much of the run the curves show, s, and their panels' tops and feet. */
const WINDOW_S = 30;
const ACTIVE = { top: 146, foot: 192 } as const;
const TIRED = { top: 214, foot: 254 } as const;
const RULING = { top: 262, foot: 274 } as const;

/** Which reading rules at `time`: the second one at the start, the other after every flip. */
function ruling(flips: readonly number[], time: number): Which {
  return flips.filter((t) => t <= time).length % 2 === 0 ? 1 : 0;
}

/** From when to when each reading ruled between `from` and `to`. */
function spells(flips: readonly number[], from: number, to: number) {
  const edges = [from, ...flips.filter((t) => t > from && t < to), to];
  const first = ruling(flips, from);
  return edges.slice(1).map((end, k) => ({ from: edges[k], end, which: ((first + k) % 2) as Which }));
}

/** One panel of the model's curves: a value between naught and 1 of either reading over the window. */
function Panel({
  edges,
  title,
  samples,
  of,
}: {
  edges: { top: number; foot: number };
  title: string;
  samples: readonly Sample[];
  of: readonly [0 | 2, 1 | 3];
}) {
  const hue = useChartHue();
  const xOf = (k: number) =>
    MODEL.right - ((samples.length - 1 - k) * SAMPLE_S * (MODEL.right - MODEL.left)) / WINDOW_S;
  const yOf = (v: number) => edges.foot - v * (edges.foot - edges.top);
  return (
    <g>
      <text x={MODEL.left} y={edges.top - 5} fontSize={11} className="fill-current">
        {title}
      </text>
      <line x1={MODEL.left} y1={edges.foot} x2={MODEL.right} y2={edges.foot} stroke="currentColor" opacity={0.4} />
      {of.map((which, k) => (
        <polyline
          key={which}
          data-testid="course"
          points={path(samples.map((sample, i): Point => [xOf(i), yOf(sample[which])]))}
          fill="none"
          stroke={hue(HUES[k])}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
}

/** What the model reads into the drawing at `time`, s, and the half minute that led to it. */
export function ModelView({ run, time }: { run: Run; time: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const v = (key: string, values?: Record<string, string>) => t(`experiments.neckercube.model_view.${key}`, values);
  const now = ruling(run.flips, time);
  const last = Math.min(run.samples.length - 1, Math.floor(time / SAMPLE_S));
  const samples = run.samples.slice(Math.max(0, last - Math.round(WINDOW_S / SAMPLE_S)), last + 1);
  const from = Math.max(0, time - WINDOW_S);
  const xOf = (s: number) => MODEL.right - ((time - s) / WINDOW_S) * (MODEL.right - MODEL.left);
  return (
    <svg
      viewBox={`0 0 ${MODEL.width} ${MODEL.height}`}
      role="img"
      aria-label={t("experiments.neckercube.view_model")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Wires x={148} y={10} size={104} near={now} />
      <Solid x={30} y={22} size={66} which={0} lit={now === 0} />
      <Solid x={304} y={22} size={66} which={1} lit={now === 1} />
      <g fontSize={11} textAnchor="middle" className="fill-current">
        <text x={63} y={108}>
          {v("above")}
        </text>
        <text x={337} y={108}>
          {v("below")}
        </text>
      </g>
      <Panel edges={ACTIVE} title={v("active")} samples={samples} of={[0, 1]} />
      <Panel edges={TIRED} title={v("tired")} samples={samples} of={[2, 3]} />
      {spells(run.flips, from, time).map((spell) => (
        <rect
          key={spell.from}
          x={xOf(spell.from)}
          y={RULING.top}
          width={Math.max(0, xOf(spell.end) - xOf(spell.from))}
          height={RULING.foot - RULING.top}
          fill={hue(HUES[spell.which])}
        />
      ))}
      <g fontSize={11} className="fill-current">
        <text x={MODEL.left} y={290}>
          {v("ago", { s: String(WINDOW_S) })}
        </text>
        <text x={MODEL.right} y={290} textAnchor="end">
          {v("now")}
        </text>
      </g>
    </svg>
  );
}

const WAITS = { width: 400, height: 220, left: 20, right: 380, top: 30, foot: 172 } as const;
const BARS = 20;
/** How far the axis goes: the first of these every wait fits into, s. */
const REACHES = [2, 4, 8, 12, 20, 40, 60, 120, 300, 600] as const;

/** How often waits of each length came, and the gamma distribution of the same mean and scatter. */
export function WaitsView({ waits, reading, label }: { waits: readonly number[]; reading: Reading; label: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const longest = Math.max(0, ...waits);
  const reach = REACHES.find((r) => longest < r) ?? REACHES[REACHES.length - 1];
  const wide = reach / BARS;
  const counts = Array.from({ length: BARS }, () => 0);
  for (const wait of waits) counts[Math.min(BARS - 1, Math.floor(wait / wide))] += 1;
  const { mean_s, shape } = reading;
  const curve =
    mean_s === null || shape === null
      ? []
      : Array.from({ length: 201 }, (_, i): Point => {
          const wait = (Math.max(i, 0.5) / 200) * reach;
          return [wait, waits.length * wide * density(mean_s, shape, wait)];
        });
  // A curve that climbs without end at naught is cut off at the drawing's top.
  const tallest = Math.max(1, ...counts);
  const most = Math.min(1.5 * tallest, Math.max(tallest, ...curve.map(([, n]) => n)));
  const xOf = (s: number) => WAITS.left + (s / reach) * (WAITS.right - WAITS.left);
  const yOf = (n: number) => WAITS.foot - (Math.min(n, most) / most) * (WAITS.foot - WAITS.top);
  return (
    <svg
      viewBox={`0 0 ${WAITS.width} ${WAITS.height}`}
      role="img"
      aria-label={label}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={WAITS.left} y={18} fontSize={11} className="fill-current">
        {t("experiments.neckercube.waits.count", { n: String(waits.length) })}
      </text>
      {counts.map((n, k) => (
        <rect
          key={k}
          x={xOf(k * wide) + 1}
          y={yOf(n)}
          width={xOf(wide) - xOf(0) - 2}
          height={WAITS.foot - yOf(n)}
          fill="currentColor"
          fillOpacity={0.35}
        />
      ))}
      {curve.length > 0 && (
        <polyline
          data-testid="gamma"
          points={path(curve.map(([wait, n]): Point => [xOf(wait), yOf(n)]))}
          fill="none"
          stroke={hue(HUES[0])}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
      )}
      <line x1={WAITS.left} y1={WAITS.foot} x2={WAITS.right} y2={WAITS.foot} stroke="currentColor" opacity={0.6} />
      <g fontSize={11} textAnchor="middle" className="fill-current">
        {[0, 0.25, 0.5, 0.75, 1].map((share) => (
          <text key={share} x={xOf(share * reach)} y={WAITS.foot + 16}>
            {formatNumber(share * reach, reach < 4 ? 1 : 0, locale)}
          </text>
        ))}
        <text x={(WAITS.left + WAITS.right) / 2} y={WAITS.foot + 34}>
          {t("experiments.neckercube.waits.axis")}
        </text>
      </g>
    </svg>
  );
}

const CAUSES = { width: 400, height: 186, left: 14, right: 386, first: 22, apart: 54, tall: 18 } as const;

/** One strip per model over its whole run, in the colour of the reading that rules, and how often it flipped. */
export function CausesView({ rows }: { rows: readonly { key: string; flips: readonly number[]; seconds: number }[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const c = (key: string, values?: Record<string, string>) => t(`experiments.neckercube.causes.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${CAUSES.width} ${CAUSES.height}`}
      role="img"
      aria-label={t("experiments.neckercube.view_causes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map(({ key, flips, seconds }, row) => {
        const y = CAUSES.first + row * CAUSES.apart;
        const xOf = (s: number) => CAUSES.left + (s / seconds) * (CAUSES.right - CAUSES.left);
        return (
          <g key={key} data-testid="cause">
            <g fontSize={12} className="fill-current">
              <text x={CAUSES.left} y={y}>
                {c(key)}
              </text>
              <text x={CAUSES.right} y={y} textAnchor="end">
                {c("flips", { n: String(flips.length) })}
              </text>
            </g>
            {spells(flips, 0, seconds).map((spell) => (
              <rect
                key={spell.from}
                x={xOf(spell.from)}
                y={y + 7}
                width={xOf(spell.end) - xOf(spell.from)}
                height={CAUSES.tall}
                fill={hue(HUES[spell.which])}
              />
            ))}
          </g>
        );
      })}
      <text x={CAUSES.width / 2} y={CAUSES.height - 8} fontSize={11} textAnchor="middle" className="fill-current">
        {c("axis")}
      </text>
    </svg>
  );
}
