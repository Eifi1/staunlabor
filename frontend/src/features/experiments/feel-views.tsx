/**
 * The drawings of feeling a current's page: `SceneView`, `CurrentChart`, `TrickView`.
 *
 * Apart from `feel-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `feel-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what
 * it shows. Every number drawn is the port's (`simulate/feel.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  currentMa,
  figures,
  IEC_LINES_MA,
  KNOB_V,
  SKINS,
  type FeelFigures,
  type Kind,
  type Skin,
} from "./simulate/feel";
import { STAGE, VIEW_FRAME } from "./stage";

/** The hues: the current and its band, the thresholds, the standard's lines. */
const CURRENT_HUE = 2;
const THRESHOLD_HUE = 4;
const LINE_HUE = 1;

/** The scene in its own units: the two contacts' middles, the device's box, the knob. */
const SCENE = { width: 560, height: 250, left: 190, right: 370, top: 150, box: [110, 150, 340, 84], knob: [400, 192] };

/** How strongly the fingers tingle: not at all, the first may, everyone does. */
const TINGLE = { none: 0, some: 0.45, all: 1 } as const;

/** Which of `shown`'s groups decides the drawing: anyone may feel it, or all do. */
function stateOf(shown: FeelFigures): keyof typeof TINGLE {
  if (shown.groups.every((g) => g.state === "all")) return "all";
  return shown.groups.some((g) => g.state !== "none") ? "some" : "none";
}

/** A fingertip from above, pressing on its contact at (x, y); drops of water on a wet one. */
function Finger({ x, y, wet }: { x: number; y: number; wet: boolean }) {
  const w = 34;
  const d = `M${x - w / 2},12 L${x - w / 2},${y - 18} Q${x - w / 2},${y + 4} ${x},${y + 4} Q${x + w / 2},${y + 4} ${x + w / 2},${y - 18} L${x + w / 2},12`;
  return (
    <g>
      <path d={d} className="fill-current" fillOpacity={0.18} stroke="currentColor" strokeWidth={2} />
      <path d={`M${x - 9},${y - 30} Q${x},${y - 38} ${x + 9},${y - 30}`} fill="none" stroke="currentColor" />
      {wet &&
        [-9, 4, 11].map((dx, k) => (
          <ellipse key={dx} cx={x + dx} cy={y - 14 - 13 * k} rx={2.6} ry={3.6} className="fill-current" />
        ))}
    </g>
  );
}

/** Short zigzags round a fingertip, as strong as `strength` (0 draws none). */
function Tingle({ x, y, strength, colour }: { x: number; y: number; strength: number; colour: string }) {
  if (strength === 0) return null;
  // Beside the fingertip, left and right, clear of the finger itself.
  const marks = [-160, 160, -20, 20].map((deg) => {
    const a = (deg * Math.PI) / 180;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const at = (r: number, side: number) => `${(x + r * c - side * s).toFixed(1)},${(y + r * s + side * c).toFixed(1)}`;
    return `M${at(28, 0)} L${at(33, 3)} L${at(38, -3)} L${at(43, 0)}`;
  });
  return (
    <g stroke={colour} strokeWidth={2} fill="none" opacity={strength}>
      {marks.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
  );
}

/**
 * The exhibit from the front: two fingertips on two metal contacts on the
 * device, its display showing the band of currents the knob's voltage drives
 * (the port's), its knob turned as far as the voltage; zigzags at the fingers
 * once anyone measured may feel it, stronger once every one does; drops of
 * water on wet fingers.
 */
export function SceneView({ shown, skin }: { shown: FeelFigures; skin: Skin }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [bx, by, bw, bh] = SCENE.box;
  const [kx, ky] = SCENE.knob;
  const turn = -135 + (270 * shown.volts) / KNOB_V;
  const strength = TINGLE[stateOf(shown)];
  const ma = (v: number) => formatNumber(v, v < 0.1 ? 3 : 2, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.feel.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={bx} y={by} width={bw} height={bh} rx={10} fill="none" stroke="currentColor" strokeWidth={2} />
      {[SCENE.left, SCENE.right].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={SCENE.top} rx={26} ry={7} className="fill-current" fillOpacity={0.45} />
          <Finger x={x} y={SCENE.top - 4} wet={skin === "wet"} />
          <Tingle x={x} y={SCENE.top - 4} strength={strength} colour={hue(CURRENT_HUE)} />
        </g>
      ))}
      <rect x={bx + 40} y={by + 22} width={180} height={40} rx={4} className="fill-current" fillOpacity={0.12} />
      <text x={bx + 130} y={by + 48} fontSize={15} textAnchor="middle" className="fill-current font-mono">
        {`${ma(shown.low_ma)}–${ma(shown.high_ma)} mA`}
      </text>
      <circle cx={kx} cy={ky} r={20} fill="none" stroke="currentColor" strokeWidth={2} />
      <line
        x1={kx}
        y1={ky}
        x2={kx}
        y2={ky - 16}
        stroke={hue(CURRENT_HUE)}
        strokeWidth={3}
        strokeLinecap="round"
        transform={`rotate(${turn.toFixed(1)} ${kx} ${ky})`}
      />
      <text x={kx} y={ky + 34} fontSize={11} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.volts, 1, locale)} V`}
      </text>
    </svg>
  );
}

/** The chart in its own units: the plot's edges, the current's decades (mA). */
const CHART = { width: 560, height: 300, left: 54, right: 470, top: 28, base: 262, low: 0.01, high: 10 };

const xOf = (u: number) => CHART.left + (u / KNOB_V) * (CHART.right - CHART.left);
const yOf = (ma: number) => {
  const share = Math.log10(Math.max(ma, CHART.low) / CHART.low) / Math.log10(CHART.high / CHART.low);
  return CHART.base - Math.min(1, share) * (CHART.base - CHART.top);
};

/** The band of currents for `skin` over the knob's voltages, as a closed outline. */
function bandPath(skin: Skin): string {
  const volts = Array.from({ length: 61 }, (_, i) => (KNOB_V * i) / 60);
  const top = volts.map((u) => `${xOf(u).toFixed(1)},${yOf(currentMa(u, skin)[1]).toFixed(1)}`);
  const bottom = volts.map((u) => `${xOf(u).toFixed(1)},${yOf(currentMa(u, skin)[0]).toFixed(1)}`).reverse();
  return `M${top.join(" L")} L${bottom.join(" L")} Z`;
}

/** Each group's thresholds as a bar beside the plot, its mean a tick. */
function GroupBars({ shown, colour }: { shown: FeelFigures; colour: string }) {
  const { t } = useTranslation();
  return (
    <g>
      {shown.groups.map((g, k) => {
        const x = CHART.right + 14 + 34 * k;
        return (
          <g key={g.key}>
            <rect
              x={x}
              y={yOf(g.high_ma)}
              width={10}
              height={yOf(g.low_ma) - yOf(g.high_ma)}
              fill={colour}
              fillOpacity={0.4}
            />
            <line x1={x - 3} y1={yOf(g.mean_ma)} x2={x + 13} y2={yOf(g.mean_ma)} stroke={colour} strokeWidth={2} />
            <text x={x - 3} y={yOf(g.low_ma) + 12} fontSize={8} className="fill-current">
              {t(`experiments.feel.play.groups.${g.key}`)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * The current over the knob's voltage, the current on a log scale: the band
 * for dry and for wet fingertips (the chosen one filled), the measured
 * thresholds as a shaded stripe across from the most to the least sensitive
 * and each group's bar beside the plot (its mean a tick), the standard's two
 * lines for alternating current, and the knob as a vertical line with the
 * current it drives drawn thick.
 */
export function CurrentChart({ shown, skin, kind }: { shown: FeelFigures; skin: Skin; kind: Kind }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lowest = Math.min(...shown.groups.map((g) => g.low_ma));
  const highest = Math.max(...shown.groups.map((g) => g.high_ma));
  const c = (key: string) => t(`experiments.feel.chart.${key}`);
  const knob = xOf(shown.volts);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.feel.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect
        x={CHART.left}
        y={yOf(highest)}
        width={CHART.right - CHART.left}
        height={yOf(lowest) - yOf(highest)}
        fill={hue(THRESHOLD_HUE)}
        fillOpacity={0.14}
      />
      {SKINS.map((s) => (
        <path
          key={s}
          d={bandPath(s)}
          fill={hue(CURRENT_HUE)}
          fillOpacity={s === skin ? 0.3 : 0.07}
          stroke={hue(CURRENT_HUE)}
          strokeDasharray={s === skin ? undefined : "4 3"}
        />
      ))}
      {kind === "ac" &&
        IEC_LINES_MA.map((ma, k) => (
          <g key={ma}>
            <line
              x1={CHART.left}
              y1={yOf(ma)}
              x2={CHART.right}
              y2={yOf(ma)}
              stroke={hue(LINE_HUE)}
              strokeDasharray="5 3"
            />
            <text x={CHART.left + 4} y={yOf(ma) - 4} fontSize={9} className="fill-current">
              {`${c(k === 0 ? "perceived" : "let_go")} ${formatNumber(ma, 1, locale)} mA`}
            </text>
          </g>
        ))}
      <text
        x={xOf(KNOB_V) - 4}
        y={yOf(currentMa(KNOB_V, "wet")[1]) + 14}
        fontSize={9}
        textAnchor="end"
        className="fill-current"
      >
        {c("wet")}
      </text>
      <text
        x={xOf(KNOB_V) - 4}
        y={yOf(currentMa(KNOB_V, "dry")[1]) + 14}
        fontSize={9}
        textAnchor="end"
        className="fill-current"
      >
        {c("dry")}
      </text>
      <GroupBars shown={shown} colour={hue(THRESHOLD_HUE)} />
      <line x1={knob} y1={CHART.top} x2={knob} y2={CHART.base} stroke="currentColor" strokeOpacity={0.6} />
      <line
        x1={knob}
        y1={yOf(shown.low_ma)}
        x2={knob}
        y2={yOf(shown.high_ma)}
        stroke={hue(CURRENT_HUE)}
        strokeWidth={5}
      />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[0, 5, 10, 15, 20, 25].map((u) => (
        <text key={u} x={xOf(u)} y={CHART.base + 13} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(u, 0, locale)}
        </text>
      ))}
      {[0.01, 0.1, 1, 10].map((ma) => (
        <text key={ma} x={CHART.left - 4} y={yOf(ma) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(ma, ma < 1 ? (ma < 0.1 ? 2 : 1) : 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={9} textAnchor="end" className="fill-current">
        {c("axis_volts")}
      </text>
      <text x={4} y={12} fontSize={9} className="fill-current">
        {c("axis_ma")}
      </text>
    </svg>
  );
}

/** The trick's chart in its own units: the plot's edges and its decades of volts. */
const TRICK = { width: 560, height: 190, left: 118, right: 540, top: 14, row: 34, low: 1, high: 2000 };

/**
 * Where the measured feel alternating current through two fingertips: for
 * each skin and each group a bar from the voltage where its first may feel it
 * to where every one does, on a log scale of volts; the knob's end as a line.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (u: number) =>
    TRICK.left + (Math.log10(u / TRICK.low) / Math.log10(TRICK.high / TRICK.low)) * (TRICK.right - TRICK.left);
  const rows = SKINS.flatMap((skin) => figures({ volts: 0, skin, kind: "ac" }).groups.map((g) => ({ skin, group: g })));
  const v = (u: number) => formatNumber(u, u < 10 ? 2 : u < 100 ? 1 : 0, locale);
  const base = TRICK.top + rows.length * TRICK.row;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.feel.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {rows.map(({ skin, group }, k) => {
        const y = TRICK.top + k * TRICK.row + 8;
        return (
          <g key={`${skin}-${group.key}`}>
            <text x={TRICK.left - 6} y={y + 11} fontSize={10} textAnchor="end" className="fill-current">
              {`${t(`experiments.feel.chart.${skin}`)}, ${t(`experiments.feel.play.groups.${group.key}`)}`}
            </text>
            <rect
              x={x(group.first_v)}
              y={y}
              width={x(group.all_v) - x(group.first_v)}
              height={14}
              rx={3}
              fill={hue(skin === "wet" ? CURRENT_HUE : THRESHOLD_HUE)}
              fillOpacity={0.55}
            />
            <text x={x(group.first_v) - 3} y={y + 11} fontSize={9} textAnchor="end" className="fill-current">
              {v(group.first_v)}
            </text>
            <text x={x(group.all_v) + 3} y={y + 11} fontSize={9} className="fill-current">
              {v(group.all_v)}
            </text>
          </g>
        );
      })}
      <line x1={x(KNOB_V)} y1={TRICK.top} x2={x(KNOB_V)} y2={base} stroke={hue(LINE_HUE)} strokeDasharray="5 3" />
      <text x={x(KNOB_V)} y={base + 12} fontSize={9} textAnchor="middle" className="fill-current">
        {`${t("experiments.feel.trick.knob")} ${formatNumber(KNOB_V, 0, locale)} V`}
      </text>
      {[1, 10, 100, 1000].map((u) => (
        <text key={u} x={x(u)} y={TRICK.height - 4} fontSize={9} textAnchor="middle" className="fill-current">
          {`${formatNumber(u, 0, locale)} V`}
        </text>
      ))}
    </svg>
  );
}
