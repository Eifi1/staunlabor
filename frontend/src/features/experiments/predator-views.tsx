/**
 * The drawings of the lynx and the hare: `SceneView` (the forest with its
 * animals over the two numbers through the years), `PhaseView` (the lynxes
 * over the hares, the path round the balance) and `TrickView` (the four
 * quarters the two lines cut, the hares' peak and the lynxes' after it).
 *
 * Apart from `predator-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `predator-sections.tsx`
 * the text below it, and this file the drawings. Every number drawn is the
 * port's (`simulate/predator.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  PELTS,
  START_YEAR,
  balance,
  figures,
  moment,
  run,
  type PredatorFigures,
  type Run,
  type Woods,
} from "./simulate/predator";
import { STAGE, VIEW_FRAME } from "./stage";

const HARE_HUE = 0;
const LYNX_HUE = 1;
/** The most animals the forest shows of each kind, at its kind's highest number in the run. */
const MOST_HARES = 60;
const MOST_LYNXES = 24;
/** The most points a curve is drawn with: a long run's thousands of samples thinned. */
const MOST_POINTS = 600;

/** Where the animals stand, as fractions of the forest's band: fixed, evenly along the band by the golden
 *  ratio, up and down by a square's remainder, so they form no rows. */
const spots = (count: number, a: number, b: number) =>
  Array.from({ length: count }, (_, i) => ({ x: (i * 0.618034 + a) % 1, y: (i * i * 0.287083 + b) % 1, i }));
const HARE_SPOTS = spots(MOST_HARES, 0.11, 0.37);
const LYNX_SPOTS = spots(MOST_LYNXES, 0.53, 0.81);
const TREES = Array.from({ length: 11 }, (_, i) => ({ x: 20 + i * 36 + ((i * 17) % 11), h: 26 + ((i * 7) % 5) * 4 }));

/** A round step for about `count` ticks over `span`. */
function niceStep(span: number, count: number): number {
  const raw = Math.max(span, 1e-9) / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  return ([1, 2, 5, 10].find((m) => m * power >= raw) ?? 10) * power;
}

/** The highest number the run reaches, either kind, and the pelts'. */
function topOf(r: Run): number {
  const most = Math.max(...r.hares, ...r.lynxes, ...PELTS.map(([, h, l]) => Math.max(h, l)));
  const step = niceStep(most, 4);
  return Math.ceil(most / step) * step;
}

/** A curve's samples up to `to` years as SVG points, thinned to at most MOST_POINTS. */
function points(r: Run, values: number[], to: number, xOf: (t: number) => number, yOf: (v: number) => number) {
  const every = Math.max(1, Math.ceil(r.t_yr.length / MOST_POINTS));
  const out: string[] = [];
  for (let i = 0; i < r.t_yr.length && r.t_yr[i] <= to; i += every) {
    out.push(`${xOf(r.t_yr[i]).toFixed(1)},${yOf(values[i]).toFixed(1)}`);
  }
  if (to > 0 && to < r.t_yr[r.t_yr.length - 1]) {
    const m = moment(r, to);
    out.push(`${xOf(to).toFixed(1)},${yOf(values === r.hares ? m.hares : m.lynxes).toFixed(1)}`);
  }
  return out.join(" ");
}

function Hare({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <g fill={fill}>
      <ellipse cx={x} cy={y} rx={4.6} ry={3.1} />
      <circle cx={x - 4.8} cy={y - 1} r={1.3} />
      <ellipse cx={x + 5.4} cy={y - 2.6} rx={2.9} ry={2.2} />
      <ellipse cx={x + 2.6} cy={y - 6.4} rx={0.9} ry={3.1} transform={`rotate(-28 ${x + 2.6} ${y - 6.4})`} />
      <ellipse cx={x + 4.6} cy={y - 7} rx={0.9} ry={3.1} transform={`rotate(-12 ${x + 4.6} ${y - 7})`} />
    </g>
  );
}

function Lynx({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <g fill={fill}>
      <ellipse cx={x} cy={y} rx={6.5} ry={3.6} />
      <circle cx={x + 6.5} cy={y - 2.6} r={2.9} />
      <path d={`M${x + 4.6},${y - 4.6} l0.4,-3.4 l1.6,2.4 Z M${x + 7.4},${y - 5} l1,-3.2 l1,3 Z`} />
      <line x1={x - 6.2} y1={y - 1} x2={x - 8.4} y2={y - 2.6} stroke={fill} strokeWidth={1.4} />
    </g>
  );
}

/** The scene in its own units: the forest's band on top, the chart's frame under it. */
const SCENE = { width: 400, height: 300, bandTop: 30, bandFoot: 96, left: 34, right: 388, top: 122, foot: 272 };

/** The forest from above: the year, the two numbers, as many animals of each kind as its share of its highest. */
function Forest({ r, clock }: { r: Run; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = moment(r, clock);
  const hares = Math.round((MOST_HARES * now.hares) / Math.max(...r.hares));
  const lynxes = Math.round((MOST_LYNXES * now.lynxes) / Math.max(...r.lynxes));
  const { bandTop: top, bandFoot: foot, width } = SCENE;
  const at = (s: { x: number; y: number }) => ({ x: 14 + s.x * (width - 36), y: top + 6 + s.y * (foot - top - 10) });
  return (
    <g>
      {TREES.map((tree) => (
        <path
          key={tree.x}
          d={`M${tree.x},${foot} l7,-${tree.h} l7,${tree.h} Z`}
          className="fill-current"
          fillOpacity={0.12}
        />
      ))}
      {HARE_SPOTS.filter((s) => s.i < hares).map((s) => (
        <Hare key={s.i} {...at(s)} fill={hue(HARE_HUE)} />
      ))}
      {LYNX_SPOTS.filter((s) => s.i < lynxes).map((s) => (
        <Lynx key={s.i} {...at(s)} fill={hue(LYNX_HUE)} />
      ))}
      <text x={12} y={20} fontSize={15} fontWeight={600} className="fill-current">
        {String(Math.floor(START_YEAR + clock))}
      </text>
      <text x={width - 12} y={14} fontSize={10} textAnchor="end" fill={hue(HARE_HUE)}>
        {t("experiments.predator.scene.hares", { n: formatNumber(now.hares, 1, locale) })}
      </text>
      <text x={width - 12} y={27} fontSize={10} textAnchor="end" fill={hue(LYNX_HUE)}>
        {t("experiments.predator.scene.lynxes", { n: formatNumber(now.lynxes, 1, locale) })}
      </text>
    </g>
  );
}

/** The two numbers over the years: the whole run faint, up to now bold, the peaks passed, the pelts as rings. */
function Chart({ r, clock }: { r: Run; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const span = r.t_yr[r.t_yr.length - 1];
  const top = topOf(r);
  const { left, right, top: y0, foot } = SCENE;
  const xOf = (yr: number) => left + (yr / span) * (right - left);
  const yOf = (v: number) => foot - (v / top) * (foot - y0);
  const step = niceStep(span, 4);
  const ticks = Array.from({ length: Math.floor(span / step) + 1 }, (_, i) => i * step);
  const peaks = r.events.filter((e) => e.t_yr <= clock);
  const kinds = [
    { values: r.hares, hue: hue(HARE_HUE), key: "hares" },
    { values: r.lynxes, hue: hue(LYNX_HUE), key: "lynxes" },
  ];
  return (
    <g>
      <line x1={left} y1={foot} x2={right} y2={foot} stroke="currentColor" />
      <line x1={left} y1={y0} x2={left} y2={foot} stroke="currentColor" />
      {[0, top / 2, top].map((v) => (
        <text key={v} x={left - 4} y={yOf(v) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(v, 0, locale)}
        </text>
      ))}
      {ticks.map((yr) => (
        <text key={yr} x={xOf(yr)} y={foot + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {String(START_YEAR + yr)}
        </text>
      ))}
      <text x={left} y={y0 - 6} fontSize={9} className="fill-current">
        {t("experiments.predator.chart.axis_n")}
      </text>
      {kinds.map((k) => (
        <g key={k.key} fill="none" stroke={k.hue}>
          <polyline points={points(r, k.values, span, xOf, yOf)} strokeWidth={1} strokeOpacity={0.3} />
          <polyline points={points(r, k.values, clock, xOf, yOf)} strokeWidth={2} />
        </g>
      ))}
      {PELTS.filter(([year]) => year - START_YEAR <= span).map(([year, h, l]) => (
        <g key={year} fill="none" strokeWidth={1}>
          <circle cx={xOf(year - START_YEAR)} cy={yOf(h)} r={2.2} stroke={hue(HARE_HUE)} />
          <circle cx={xOf(year - START_YEAR)} cy={yOf(l)} r={2.2} stroke={hue(LYNX_HUE)} />
        </g>
      ))}
      {peaks.map((e) => {
        const x = xOf(e.t_yr);
        const y = yOf(e.kind === "hare_peak" ? e.hares : e.lynxes) - 4;
        const fill = hue(e.kind === "hare_peak" ? HARE_HUE : LYNX_HUE);
        return <path key={`${e.kind}${e.t_yr}`} d={`M${x - 3},${y - 5} h6 l-3,5 Z`} fill={fill} />;
      })}
      <line x1={xOf(clock)} y1={y0} x2={xOf(clock)} y2={foot} stroke="currentColor" strokeDasharray="2 3" />
    </g>
  );
}

/**
 * The forest from above, the year and the two numbers over it, as many hares
 * and lynxes as each kind's share of its highest; under it the two numbers
 * over the years, the whole run faint and up to now bold, each peak passed
 * marked, the Hudson's Bay pelts of 1900–1920 as rings.
 */
export function SceneView({ r, clock }: { r: Run; clock: number }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.predator.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Forest r={r} clock={clock} />
      <Chart r={r} clock={clock} />
    </svg>
  );
}

/** A phase plane's frame in its own units. */
const PLANE = { width: 300, height: 250, left: 40, right: 286, top: 16, foot: 212 };

/** The lines where a kind's growth changes sign: the lynxes' at x = γ/δ, the hares' at y = α/β (sloping when fed). */
function Lines({ woods, xOf, yOf, xTop }: PlaneProps & { xTop: number }) {
  const { left, right, top, foot } = PLANE;
  const hareY = (x: number) => (woods.alpha / woods.beta) * (woods.limited ? 1 - x / woods.capacity : 1);
  const lynxX = woods.gamma / woods.delta;
  return (
    <g stroke="currentColor" strokeOpacity={0.45} strokeDasharray="4 3">
      {xOf(lynxX) < right && <line x1={xOf(lynxX)} y1={top} x2={xOf(lynxX)} y2={foot} />}
      <line
        x1={left}
        y1={Math.max(top, yOf(hareY(0)))}
        x2={xOf(woods.limited ? Math.min(xTop, woods.capacity) : xTop)}
        y2={Math.max(top, yOf(hareY(woods.limited ? Math.min(xTop, woods.capacity) : xTop)))}
      />
    </g>
  );
}

interface PlaneProps {
  woods: Woods;
  xOf: (x: number) => number;
  yOf: (y: number) => number;
}

/** The plane's axes, its ticks and their names. */
function Axes({ xTop, yTop }: { xTop: number; yTop: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { left, right, top, foot } = PLANE;
  return (
    <g>
      <line x1={left} y1={foot} x2={right} y2={foot} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={foot} stroke="currentColor" />
      <text x={left - 4} y={top + 3} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(yTop, 0, locale)}
      </text>
      <text x={left - 4} y={foot + 3} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={right} y={foot + 12} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(xTop, 0, locale)}
      </text>
      <text x={(left + right) / 2} y={foot + 26} fontSize={9} textAnchor="middle" className="fill-current">
        {t("experiments.predator.phase.axis_x")}
      </text>
      <text x={left + 4} y={top + 10} fontSize={9} className="fill-current">
        {t("experiments.predator.phase.axis_y")}
      </text>
    </g>
  );
}

/** Both kinds' highest in the run, rounded up, so the path stays in the frame. */
function planeTops(r: Run, headroom = 1) {
  const round = (v: number) => Math.ceil(v / niceStep(v, 4)) * niceStep(v, 4);
  return { xTop: round(Math.max(...r.hares)), yTop: round(headroom * Math.max(...r.lynxes)) };
}

/**
 * The lynxes over the hares: the run's whole path faint, up to now bold, the
 * moment now as a dot, the balance where the dashed lines cross.
 */
export function PhaseView({ woods, r, clock }: { woods: Woods; r: Run; clock: number }) {
  const { t } = useTranslation();
  const { xTop, yTop } = planeTops(r);
  const { left, right, top, foot } = PLANE;
  const xOf = (x: number) => left + (x / xTop) * (right - left);
  const yOf = (y: number) => foot - (y / yTop) * (foot - top);
  const path = (to: number) => {
    const every = Math.max(1, Math.ceil(r.t_yr.length / MOST_POINTS));
    const out: string[] = [];
    for (let i = 0; i < r.t_yr.length && r.t_yr[i] <= to; i += every) {
      out.push(`${xOf(r.hares[i]).toFixed(1)},${yOf(r.lynxes[i]).toFixed(1)}`);
    }
    return out.join(" ");
  };
  const now = moment(r, clock);
  const [xEq, yEq] = balance(woods);
  return (
    <svg
      viewBox={`0 0 ${PLANE.width} ${PLANE.height}`}
      role="img"
      aria-label={t("experiments.predator.view_phase")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes xTop={xTop} yTop={yTop} />
      <Lines woods={woods} xOf={xOf} yOf={yOf} xTop={xTop} />
      <polyline points={path(r.t_yr[r.t_yr.length - 1])} fill="none" stroke="currentColor" strokeOpacity={0.3} />
      <polyline points={path(clock)} fill="none" stroke="currentColor" strokeWidth={1.8} />
      <circle cx={xOf(xEq)} cy={yOf(yEq)} r={3} fill="none" stroke="currentColor" />
      <text x={xOf(xEq) + 5} y={yOf(yEq) - 5} fontSize={9} className="fill-current">
        {t("experiments.predator.phase.balance")}
      </text>
      <circle cx={xOf(now.hares)} cy={yOf(now.lynxes)} r={4.5} fill="currentColor" />
    </svg>
  );
}

/** Where each quarter's words stand: beside the balance, inside the page's path, in two lines. */
const QUARTERS = [
  { key: "q_both_up", dx: 22, dy: 14 },
  { key: "q_lynx_up", dx: 30, dy: -26 },
  { key: "q_both_down", dx: -26, dy: -26 },
  { key: "q_hare_up", dx: -26, dy: 14 },
] as const;

/** A quarter's words split after its first arrow: one kind a line. */
const twoLines = (text: string) => {
  const m = /^(.*?[↑↓])\s+(.*)$/.exec(text);
  return m ? [m[1], m[2]] : [text];
};

/**
 * The trick: the page's path round the balance, the two dashed lines that cut
 * the plane in four quarters, each with the signs of the two growths in it;
 * the hares' peak where the path crosses the lynxes' level α/β, the lynxes'
 * where it crosses the hares' γ/δ, the arc between them bold with its years.
 */
export function TrickView({ woods }: { woods: Woods }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const f: PredatorFigures = figures(woods);
  const r = run(woods, f.span_yr);
  // Room above the lynxes' top for its words.
  const { xTop, yTop } = planeTops(r, 1.3);
  const { left, right, top, foot } = PLANE;
  const xOf = (x: number) => left + (x / xTop) * (right - left);
  const yOf = (y: number) => foot - (y / yTop) * (foot - top);
  const [xEq, yEq] = balance(woods);
  const [harePeak, lynxPeak] = r.events;
  const arc = r.t_yr
    .map((tYr, i) => ({ tYr, i }))
    .filter(({ tYr }) => harePeak && lynxPeak && tYr >= harePeak.t_yr && tYr <= lynxPeak.t_yr)
    .map(({ i }) => `${xOf(r.hares[i]).toFixed(1)},${yOf(r.lynxes[i]).toFixed(1)}`)
    .join(" ");
  const cycleEnd = (f.cycle?.first_peak_yr ?? 0) + (f.cycle?.period_yr ?? 0);
  const path = r.t_yr
    .map((tYr, i) => ({ tYr, i }))
    .filter(({ tYr }) => tYr <= cycleEnd)
    .map(({ i }) => `${xOf(r.hares[i]).toFixed(1)},${yOf(r.lynxes[i]).toFixed(1)}`)
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${PLANE.width} ${PLANE.height}`}
      role="img"
      aria-label={t("experiments.predator.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes xTop={xTop} yTop={yTop} />
      <Lines woods={woods} xOf={xOf} yOf={yOf} xTop={xTop} />
      <polyline points={path} fill="none" stroke="currentColor" strokeOpacity={0.5} />
      <polyline points={arc} fill="none" stroke={hue(LYNX_HUE)} strokeWidth={3} />
      {QUARTERS.map((q) => (
        <text key={q.key} fontSize={8} textAnchor="middle" className="fill-current">
          {twoLines(t(`experiments.predator.trick.${q.key}`)).map((line, k) => (
            <tspan key={line} x={xOf(xEq) + q.dx} y={yOf(yEq) + q.dy + 9 * k}>
              {line}
            </tspan>
          ))}
        </text>
      ))}
      {harePeak && (
        <g>
          <circle cx={xOf(harePeak.hares)} cy={yOf(harePeak.lynxes)} r={4} fill={hue(HARE_HUE)} />
          <text
            x={xOf(harePeak.hares) - 6}
            y={yOf(harePeak.lynxes) + 14}
            fontSize={9}
            textAnchor="end"
            fill={hue(HARE_HUE)}
          >
            {t("experiments.predator.trick.hare_peak")}
          </text>
        </g>
      )}
      {lynxPeak && (
        <g>
          <circle cx={xOf(lynxPeak.hares)} cy={yOf(lynxPeak.lynxes)} r={4} fill={hue(LYNX_HUE)} />
          {/* Two lines at the words' comma, one with a space after it: the decimal comma of
              "1,49" (es, fr, it, hu) has none, and split there the years read "1" and "49". */}
          <text fontSize={9} textAnchor="middle" fill={hue(LYNX_HUE)}>
            {t("experiments.predator.trick.lynx_peak", { n: formatNumber(lynxPeak.t_yr - harePeak.t_yr, 2, locale) })
              .split(/,\s+|，/)
              .map((line, k, lines) => (
                <tspan key={line} x={xOf(lynxPeak.hares)} y={yOf(lynxPeak.lynxes) - 8 - 10 * (lines.length - 1 - k)}>
                  {line}
                </tspan>
              ))}
          </text>
        </g>
      )}
    </svg>
  );
}
