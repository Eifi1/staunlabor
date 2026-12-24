/**
 * The drawings of the grease spot between two lamps: `SceneView`, `ContrastChart`, `TrickView`.
 *
 * Apart from `photometer-page.tsx` from the first line (the size limits,
 * Marcel, 2026-12-11): the page holds the state and the play,
 * `photometer-sections.tsx` the text below it, and this file the drawings. Each
 * view's own comment says what it shows. Every number drawn is the port's
 * (`simulate/photometer.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  contrast,
  figures,
  paper,
  type Bench,
  type Lamp,
  type PhotometerFigures,
  type Sheet,
} from "./simulate/photometer";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the two views of the paper on top, the bench below. */
const SCENE = { width: 560, height: 262, rail: 212, x0: 60, x1: 500 };
const WINDOW = { y: 14, size: 96, gap: 80 };
const LEFT_HUE = 0;
const RIGHT_HUE = 2;
/** The paper's brightness in the two views, a share of white in linear light: the spot is
 *  drawn at `(1 + C)` times it, so a reader's eye judges the same contrast the model's does. */
const PAPER_Y = 0.4;

/** A grey of linear brightness `y` (0 to 1) in sRGB, the screen's own curve. */
function grey(y: number): string {
  const c = Math.min(1, Math.max(0, y));
  const s = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
  const v = Math.round(255 * s);
  return `rgb(${v},${v},${v})`;
}

/** Tick spacing on the bench: 10 cm up to 1.5 m, then 50 cm. */
const tickStep = (lengthM: number) => (lengthM <= 1.5 ? 0.1 : 0.5);

/** One side's view of the paper with the spot as it looks there, and what it says under it. */
function PaperView({ x, side, c, seen }: { x: number; side: "left" | "right"; c: number; seen: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = WINDOW.size;
  const words = !seen
    ? t("experiments.photometer.scene.gone")
    : t(`experiments.photometer.scene.${c < 0 ? "darker" : "brighter"}`, {
        n: formatNumber(100 * Math.abs(c), 1, locale),
      });
  return (
    <g>
      <text x={x + s / 2} y={WINDOW.y + 4} fontSize={12} textAnchor="middle" className="fill-current">
        {t(`experiments.photometer.scene.${side}_view`)}
      </text>
      <rect x={x} y={WINDOW.y + 12} width={s} height={s} rx={4} fill={grey(PAPER_Y)} stroke="currentColor" />
      <circle cx={x + s / 2} cy={WINDOW.y + 12 + s / 2} r={s / 4} fill={grey(PAPER_Y * (1 + c))} />
      <text x={x + s / 2} y={WINDOW.y + s + 30} fontSize={13} textAnchor="middle" className="fill-current">
        {words}
      </text>
    </g>
  );
}

/** A lamp at the bench's end, drawn as what it is, with a halo as strong as its light. */
function LampGlyph({ lamp, x, y, cd }: { lamp: Lamp; x: number; y: number; cd: number }) {
  const halo = 10 + 6 * Math.log10(1 + cd);
  const flame = (
    <path d={`M${x},${y - 30} q6,10 0,16 q-6,-6 0,-16 Z`} fill="#f59e0b" stroke="#b45309" strokeWidth={0.8} />
  );
  return (
    <g>
      <circle cx={x} cy={y - 20} r={halo} fill="#fde68a" fillOpacity={0.35} />
      {lamp.startsWith("bulb") ? (
        <>
          <circle cx={x} cy={y - 22} r={10} fill="#fef3c7" stroke="currentColor" />
          <rect x={x - 5} y={y - 13} width={10} height={10} className="fill-current" fillOpacity={0.5} />
        </>
      ) : (
        <>
          {flame}
          <rect
            x={x - (lamp === "hefner" ? 7 : 4)}
            y={y - 14}
            width={lamp === "hefner" ? 14 : 8}
            height={14}
            className="fill-current"
            fillOpacity={lamp === "hefner" ? 0.5 : 0.25}
            stroke="currentColor"
          />
        </>
      )}
    </g>
  );
}

/** The disc spinning before the left lamp: its open sectors as gaps, four of them. */
function Disc({ x, y, open }: { x: number; y: number; open: number }) {
  const r = 16;
  const sectors = Array.from({ length: 4 }, (_, k) => {
    const a0 = (k * Math.PI) / 2 + open * (Math.PI / 2);
    const a1 = ((k + 1) * Math.PI) / 2;
    const p = (a: number) => `${(x + r * Math.cos(a)).toFixed(1)},${(y + r * Math.sin(a)).toFixed(1)}`;
    return `M${x},${y} L${p(a0)} A${r},${r} 0 0 1 ${p(a1)} Z`;
  });
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="none" stroke="currentColor" strokeDasharray="2 2" />
      {sectors.map((d) => (
        <path key={d} d={d} className="fill-current" fillOpacity={0.6} />
      ))}
    </g>
  );
}

/**
 * The exhibit: on top the paper as seen from the left and from the right (the
 * two mirrors of Bunsen's box), the spot drawn as much darker or brighter than
 * the paper as the model says; below, the bench from the side, the two lamps at
 * its ends (the disc before the left one, if set), the paper standing on it,
 * the distances to each lamp, and the stretch where the spot is seen from
 * neither side marked on the rail.
 */
export function SceneView({ bench, shown }: { bench: Bench; shown: PhotometerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const at = (m: number) => SCENE.x0 + (m / bench.length_m) * (SCENE.x1 - SCENE.x0);
  const px = at(bench.position_m);
  const step = tickStep(bench.length_m);
  const ticks = Array.from({ length: Math.floor(bench.length_m / step + 1e-9) + 1 }, (_, k) => k * step);
  const cm = (m: number) => `${formatNumber(100 * m, 1, locale)} cm`;
  const left = SCENE.width / 2 - WINDOW.gap / 2 - WINDOW.size;
  const bandWidth = Math.max(2, at(shown.band_to_m) - at(shown.band_from_m));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.photometer.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <PaperView x={left} side="left" c={shown.contrast_left} seen={shown.seen_left} />
      <PaperView x={SCENE.width / 2 + WINDOW.gap / 2} side="right" c={shown.contrast_right} seen={shown.seen_right} />
      <line
        x1={SCENE.x0 + 14}
        y1={SCENE.rail - 24}
        x2={px}
        y2={SCENE.rail - 24}
        stroke={hue(LEFT_HUE)}
        strokeOpacity={0.6}
      />
      <line
        x1={px}
        y1={SCENE.rail - 24}
        x2={SCENE.x1 - 14}
        y2={SCENE.rail - 24}
        stroke={hue(RIGHT_HUE)}
        strokeOpacity={0.6}
      />
      <line x1={SCENE.x0} y1={SCENE.rail} x2={SCENE.x1} y2={SCENE.rail} stroke="currentColor" strokeWidth={3} />
      {ticks.map((m) => (
        <line key={m} x1={at(m)} y1={SCENE.rail} x2={at(m)} y2={SCENE.rail + 5} stroke="currentColor" />
      ))}
      <rect x={at(shown.band_from_m)} y={SCENE.rail - 4} width={bandWidth} height={8} fill={hue(4)} fillOpacity={0.8} />
      <LampGlyph lamp={bench.left} x={SCENE.x0} y={SCENE.rail - 4} cd={shown.left_cd} />
      <LampGlyph lamp={bench.right} x={SCENE.x1} y={SCENE.rail - 4} cd={shown.right_cd} />
      {bench.open_share < 1 && <Disc x={SCENE.x0 + 30} y={SCENE.rail - 24} open={bench.open_share} />}
      <rect x={px - 2} y={SCENE.rail - 56} width={4} height={52} className="fill-current" fillOpacity={0.85} />
      <rect x={px - 3} y={SCENE.rail - 36} width={6} height={12} fill={grey(0.15)} />
      <text x={(SCENE.x0 + px) / 2} y={SCENE.rail + 24} fontSize={13} textAnchor="middle" className="fill-current">
        {cm(bench.position_m)}
      </text>
      <text x={(px + SCENE.x1) / 2} y={SCENE.rail + 24} fontSize={13} textAnchor="middle" className="fill-current">
        {cm(bench.length_m - bench.position_m)}
      </text>
      <text x={SCENE.x0 - 8} y={SCENE.rail + 44} fontSize={12} className="fill-current">
        {t(`experiments.photometer.play.lamps.${bench.left}`)}
      </text>
      <text x={SCENE.x1 + 8} y={SCENE.rail + 44} fontSize={12} textAnchor="end" className="fill-current">
        {t(`experiments.photometer.play.lamps.${bench.right}`)}
      </text>
    </svg>
  );
}

/** The chart's frame, in its own units: |C| from 0.1 % to 300 % on a logarithmic scale. */
const CHART = { width: 360, height: 206, left: 40, right: 340, top: 16, base: 168, low: 0.001, high: 3 };

/**
 * How strongly the spot stands out, seen from the left and from the right,
 * wherever the paper stands on the bench as set: both fall to naught where the
 * light is equal, a notch on this logarithmic scale; the eye's threshold dashed,
 * the stretch under it where the spot is gone shaded, the paper now a line.
 */
export function ContrastChart({ bench }: { bench: Bench }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const now = figures(bench);
  const lo = 0.01;
  const hi = bench.length_m - 0.01;
  const marks = [now.balance_m, now.null_left_m, now.null_right_m, now.band_from_m, now.band_to_m];
  const xs = [
    ...Array.from({ length: 161 }, (_, i) => lo + ((hi - lo) * i) / 160),
    ...marks.filter((m): m is number => m !== null && m > lo && m < hi),
  ].sort((a, b) => a - b);
  const rows = xs.map((x) => ({ x, f: figures({ ...bench, position_m: x }) }));
  const span = Math.log(CHART.high / CHART.low);
  const xAt = (m: number) => CHART.left + (m / bench.length_m) * (CHART.right - CHART.left);
  const yAt = (c: number) => {
    const v = Math.min(CHART.high, Math.max(CHART.low, Math.abs(c)));
    return CHART.base - (Math.log(v / CHART.low) / span) * (CHART.base - CHART.top);
  };
  const line = (pick: (f: PhotometerFigures) => number) =>
    rows.map(({ x, f }) => `${xAt(x).toFixed(1)},${yAt(pick(f)).toFixed(1)}`).join(" ");
  const yTicks = [0.001, 0.01, 0.1, 1];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.photometer.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={xAt(now.band_from_m)}
        y={CHART.top}
        width={Math.max(1, xAt(now.band_to_m) - xAt(now.band_from_m))}
        height={CHART.base - CHART.top}
        fill={hue(4)}
        fillOpacity={0.25}
      />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {yTicks.map((c) => (
        <text key={c} x={CHART.left - 4} y={yAt(c) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {`${formatNumber(100 * c, c < 0.01 ? 1 : 0, locale)} %`}
        </text>
      ))}
      <line
        x1={CHART.left}
        y1={yAt(bench.threshold)}
        x2={CHART.right}
        y2={yAt(bench.threshold)}
        stroke="currentColor"
        strokeDasharray="4 3"
      />
      <text x={CHART.right} y={yAt(bench.threshold) - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.photometer.chart.threshold")}
      </text>
      <polyline points={line((f) => f.contrast_left)} fill="none" stroke={hue(LEFT_HUE)} strokeWidth={2} />
      <polyline
        points={line((f) => f.contrast_right)}
        fill="none"
        stroke={hue(RIGHT_HUE)}
        strokeWidth={1.6}
        strokeDasharray="5 3"
      />
      <line
        x1={xAt(bench.position_m)}
        y1={CHART.top}
        x2={xAt(bench.position_m)}
        y2={CHART.base}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <circle cx={xAt(bench.position_m)} cy={yAt(now.contrast_left)} r={3.5} fill={hue(LEFT_HUE)} />
      <circle cx={xAt(bench.position_m)} cy={yAt(now.contrast_right)} r={3.5} fill={hue(RIGHT_HUE)} />
      <text x={CHART.right} y={CHART.base + 14} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.photometer.chart.axis_x")}
      </text>
      <line x1={4} y1={CHART.height - 7} x2={20} y2={CHART.height - 7} stroke={hue(LEFT_HUE)} strokeWidth={2} />
      <text x={24} y={CHART.height - 4} fontSize={9} className="fill-current">
        {t("experiments.photometer.chart.left")}
      </text>
      <line
        x1={CHART.width / 2}
        y1={CHART.height - 7}
        x2={CHART.width / 2 + 16}
        y2={CHART.height - 7}
        stroke={hue(RIGHT_HUE)}
        strokeWidth={1.6}
        strokeDasharray="5 3"
      />
      <text x={CHART.width / 2 + 20} y={CHART.height - 4} fontSize={9} className="fill-current">
        {t("experiments.photometer.chart.right")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.photometer.chart.axis_c")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: the light from the front 1/8 to 8 times that from behind. */
const TRICK = { width: 360, height: 200, left: 40, right: 340, top: 16, base: 168, low: 0.25, high: 8, octaves: 3 };

/**
 * How bright the paper and the spot look from one side, over how many times
 * more light falls on that side than on the other: each the light it throws
 * back of the front lamp plus what it lets through of the back lamp. The paper
 * wins the first, the spot the second; the two cross where the light is equal.
 */
export function TrickView({ greased }: { greased: Sheet }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const plain = paper();
  const xAt = (rho: number) =>
    TRICK.left + ((Math.log2(rho) + TRICK.octaves) / (2 * TRICK.octaves)) * (TRICK.right - TRICK.left);
  const span = Math.log(TRICK.high / TRICK.low);
  const yAt = (b: number) => TRICK.base - (Math.log(b / TRICK.low) / span) * (TRICK.base - TRICK.top);
  const rhos = Array.from({ length: 121 }, (_, i) => 2 ** (-TRICK.octaves + (i * 2 * TRICK.octaves) / 120));
  const seen = (s: Sheet, rho: number) => s.reflectance * rho + s.transmittance;
  const curve = (s: Sheet) => rhos.map((r) => `${xAt(r).toFixed(1)},${yAt(seen(s, r)).toFixed(1)}`).join(" ");
  const cross = contrast(1, 1, plain, greased);
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.photometer.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TRICK.left} y1={TRICK.base} x2={TRICK.right} y2={TRICK.base} stroke="currentColor" />
      <line x1={TRICK.left} y1={TRICK.top} x2={TRICK.left} y2={TRICK.base} stroke="currentColor" />
      <line x1={xAt(1)} y1={TRICK.top} x2={xAt(1)} y2={TRICK.base} stroke="currentColor" strokeDasharray="4 3" />
      <text x={xAt(1) + 4} y={TRICK.top + 8} fontSize={9} className="fill-current">
        {t("experiments.photometer.trick.equal")}
      </text>
      {["⅛", "1", "8"].map((label, k) => (
        <text
          key={label}
          x={xAt(2 ** (3 * (k - 1)))}
          y={TRICK.base + 12}
          fontSize={9}
          textAnchor="middle"
          className="fill-current"
        >
          {label}
        </text>
      ))}
      <polyline points={curve(plain)} fill="none" stroke={hue(1)} strokeWidth={2} />
      <polyline points={curve(greased)} fill="none" stroke={hue(3)} strokeWidth={2} />
      <circle cx={xAt(1)} cy={yAt(seen(plain, 1) * (1 + cross))} r={3.5} className="fill-current" />
      <text x={TRICK.right - 4} y={yAt(seen(plain, 8)) - 6} fontSize={9} textAnchor="end" fill={hue(1)}>
        {t("experiments.photometer.trick.paper")}
      </text>
      <text x={TRICK.right - 4} y={yAt(seen(greased, 8)) + 26} fontSize={9} textAnchor="end" fill={hue(3)}>
        {t("experiments.photometer.trick.spot")}
      </text>
      <text x={TRICK.left + 4} y={TRICK.top + 10} fontSize={9} className="fill-current">
        <tspan x={TRICK.left + 4}>{t("experiments.photometer.trick.behind")}</tspan>
        <tspan x={TRICK.left + 4} dy={11}>
          {t("experiments.photometer.trick.behind_seen")}
        </tspan>
      </text>
      <text x={TRICK.right - 4} y={TRICK.base - 18} fontSize={9} textAnchor="end" className="fill-current">
        <tspan x={TRICK.right - 4}>{t("experiments.photometer.trick.front")}</tspan>
        <tspan x={TRICK.right - 4} dy={11}>
          {t("experiments.photometer.trick.front_seen")}
        </tspan>
      </text>
      <text x={TRICK.right} y={TRICK.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.photometer.trick.axis_ratio")}
      </text>
      <text x={4} y={10} fontSize={9} className="fill-current">
        {t("experiments.photometer.trick.axis_b")}
      </text>
    </svg>
  );
}
