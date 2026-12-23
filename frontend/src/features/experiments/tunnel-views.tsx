/**
 * The drawings of the page through the wall: `SceneView`, `ShareChart`, `TrickView`.
 *
 * Apart from `tunnel-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `tunnel-sections.tsx` the
 * text below it, and this file the drawings. Each view's own comment says what it
 * shows. Every number drawn is the port's (`simulate/tunnel.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ballNm,
  CELL_NM,
  cellNm,
  isBehind,
  layerShare,
  MOST_NM,
  packetShare,
  SIGMA_NM,
  TENTH_NM,
  through,
  type Wall,
} from "./simulate/tunnel";
import { STAGE, VIEW_FRAME } from "./stage";

const WAVE_HUE = 2;
const FOUND_HUE = 4;
const BALL_HUE = 1;

/** The scene in its own units: from −13 to 13 nm across, the ground the wave and the
 *  wall stand on, an electronvolt's height, and the two rows under it. */
const SCENE = {
  ...{ width: 560, height: 306, from: -13, to: 13, ground: 178, top: 14 },
  ...{ perEv: 13.5, ball: 206, words: 230, row: 238, rowHeight: 46 },
  // The two names stand clear of the wave: it is 41 high at its start and after the wall,
  // and at most twice that where it is drawn higher (`zoomOf`).
  ...{ overWave: 130, overDrawn: 90 },
};
const xOf = (nm: number) => ((nm - SCENE.from) / (SCENE.to - SCENE.from)) * SCENE.width;
/** The chance of a cell that fills the scene: four times the packet's at its start, which
 *  is as high as the wave gets where the part thrown back runs through the part still coming. */
const FULL = (4 * CELL_NM) / (Math.sqrt(2 * Math.PI) * SIGMA_NM);
/** As many of the electrons found are drawn, the latest. */
const DRAWN = 600;

/** By which power of ten the wave behind the wall is drawn higher, for the share expected there. */
function zoomOf(share: number): number {
  return 10 ** Math.min(7, Math.max(0, Math.floor(0.3 - Math.log10(share))));
}

/** The wave's area over some cells as a path, `zoom` times as high. */
function areaOf(chances: Float64Array, keep: (j: number) => boolean, zoom: number): string {
  const { ground, top } = SCENE;
  const points: string[] = [];
  let [first, last] = [NaN, NaN];
  chances.forEach((chance, j) => {
    const nm = cellNm(j);
    if (nm < SCENE.from || nm > SCENE.to || !keep(j)) return;
    const x = xOf(nm);
    if (Number.isNaN(first)) first = x;
    last = x;
    const y = Math.max(top, ground - ((chance * zoom) / FULL) * (ground - top));
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  });
  return points.length === 0 ? "" : `M${first},${ground} L${points.join(" ")} L${last},${ground} Z`;
}

/** The electrons found, each at its place, scattered over the row's height. */
function Found({ cells, first }: { cells: readonly number[]; first: number }) {
  const hue = useChartHue();
  const shown = cells.slice(-DRAWN);
  const skipped = first + cells.length - shown.length;
  return shown.map((cell, k) => {
    const at = (0.5 + (skipped + k) * 0.6180339887) % 1;
    const latest = k === shown.length - 1;
    return (
      <circle
        key={skipped + k}
        cx={xOf(Math.min(SCENE.to - 0.1, Math.max(SCENE.from + 0.1, cellNm(cell))))}
        cy={SCENE.row + 4 + at * (SCENE.rowHeight - 8)}
        r={latest ? 4.5 : 2.4}
        fill={hue(FOUND_HUE)}
        fillOpacity={latest ? 1 : 0.6}
      />
    );
  });
}

/**
 * The wave running at the wall from the left, as high as the chance of finding the
 * electron there; behind the wall drawn so many times higher as written; the
 * wall as high as its energy and the electron's own as a dashed line; under it a
 * ball with the same energy, and the places where electrons were found.
 */
export function SceneView({
  wall,
  chances,
  share,
  tFs,
  cells,
  first,
}: {
  wall: Wall;
  chances: Float64Array;
  share: number;
  tFs: number;
  cells: readonly number[];
  /** How many electrons had been found before `cells`: it keeps each dot in its place. */
  first: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.tunnel.play.${key}`, o);
  const zoom = zoomOf(share);
  const { ground, perEv, row, rowHeight, words, width, height } = SCENE;
  const [near, far] = [xOf(0), xOf(wall.width_nm)];
  const top = ground - wall.height_ev * perEv;
  const level = ground - wall.energy_ev * perEv;
  const ev = (value: number) => `${formatNumber(value, 1, locale)} eV`;
  const ballX = xOf(ballNm(wall, tFs));
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={t("experiments.tunnel.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={areaOf(chances, (j) => !isBehind(wall, j), 1)} fill={hue(WAVE_HUE)} fillOpacity={0.75} />
      <path d={areaOf(chances, (j) => isBehind(wall, j), zoom)} fill={hue(WAVE_HUE)} fillOpacity={0.75} />
      <line x1={0} y1={level} x2={width} y2={level} stroke="currentColor" strokeDasharray="5 4" strokeOpacity={0.7} />
      <rect x={near} y={top} width={far - near} height={ground - top} className="fill-current" fillOpacity={0.75} />
      <rect
        x={near}
        y={ground}
        width={far - near}
        height={row + rowHeight - ground}
        className="fill-current"
        fillOpacity={0.25}
      />
      <line x1={0} y1={ground} x2={width} y2={ground} stroke="currentColor" strokeWidth={1.5} />
      <text x={8} y={Math.min(level - 6, SCENE.overWave)} fontSize={13} className="fill-current">
        {`${p("electron")} ${ev(wall.energy_ev)}`}
      </text>
      <text x={far + 7} y={Math.min(top - 6, SCENE.overDrawn)} fontSize={13} className="fill-current">
        {`${p("wall")} ${ev(wall.height_ev)}`}
      </text>
      {zoom > 1 && (
        <text x={width - 8} y={18} fontSize={13} textAnchor="end" fill={hue(WAVE_HUE)}>
          {p("zoom", { n: formatNumber(zoom, 0, locale) })}
        </text>
      )}
      <text x={8} y={SCENE.ball + 4} fontSize={13} className="fill-current">
        {p("ball")}
      </text>
      <line x1={52} y1={SCENE.ball + 8} x2={width - 8} y2={SCENE.ball + 8} stroke="currentColor" strokeOpacity={0.35} />
      <circle cx={ballX} cy={SCENE.ball} r={7.5} fill={hue(BALL_HUE)} />
      <text x={8} y={words + 4} fontSize={13} className="fill-current">
        {p("found")}
      </text>
      <line x1={0} y1={row + rowHeight} x2={width} y2={row + rowHeight} stroke="currentColor" strokeOpacity={0.35} />
      <Found cells={cells} first={first} />
      <g aria-hidden>
        <line x1={xOf(7)} y1={height - 9} x2={xOf(12)} y2={height - 9} stroke="currentColor" strokeWidth={2} />
        <text x={xOf(7) - 6} y={height - 5} fontSize={12} textAnchor="end" className="fill-current">
          {`${formatNumber(5, 0, locale)} nm`}
        </text>
      </g>
    </svg>
  );
}

/** The chart in its own units. */
const CHART = { width: 340, height: 196, left: 44, right: 328, top: 24, base: 162, points: 40 };

const SUPERSCRIPT = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const powerOfTen = (n: number) => (n === 0 ? "1" : `10⁻${[...String(n)].map((d) => SUPERSCRIPT[Number(d)]).join("")}`);

/** The shares at every thickness, for this energy and this height: one energy's and the packet's. */
function useShares({ energy_ev, height_ev }: Wall) {
  return useMemo(
    () =>
      Array.from({ length: CHART.points + 1 }, (_, i) => {
        const width_nm = (i / CHART.points) * MOST_NM;
        const packet = packetShare({ energy_ev, height_ev, width_nm })[0];
        return { width_nm, single: through(energy_ev, height_ev, width_nm), packet };
      }),
    [energy_ev, height_ev],
  );
}

/**
 * The share that gets through over the wall's thickness, every line up a tenth as many:
 * for exactly one energy, a straight line where the wall is higher than the
 * electron's energy, and for the page's packet; the dot is the wall now.
 */
export function ShareChart({ wall }: { wall: Wall }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.tunnel.chart.${key}`);
  const shares = useShares(wall);
  const decades = Math.max(1, Math.ceil(-Math.log10(Math.min(...shares.map((s) => Math.min(s.single, s.packet))))));
  const x = (nm: number) => CHART.left + (nm / MOST_NM) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.top + (-Math.log10(share) / decades) * (CHART.base - CHART.top);
  const line = (key: "single" | "packet") =>
    shares.map((s) => `${x(s.width_nm).toFixed(1)},${y(s[key]).toFixed(1)}`).join(" ");
  const every = Math.ceil(decades / 5);
  const ticks = Array.from({ length: Math.floor(decades / every) + 1 }, (_, i) => i * every);
  const now = packetShare(wall)[0];
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.tunnel.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ticks.map((n) => {
        const at = CHART.top + (n / decades) * (CHART.base - CHART.top);
        return (
          <g key={n}>
            <line x1={CHART.left} y1={at} x2={CHART.right} y2={at} stroke="currentColor" strokeOpacity={0.2} />
            <text x={CHART.left - 5} y={at + 3.5} fontSize={10} textAnchor="end" className="fill-current">
              {powerOfTen(n)}
            </text>
          </g>
        );
      })}
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <polyline points={line("single")} fill="none" stroke="currentColor" strokeWidth={1.6} strokeDasharray="5 3" />
      <polyline points={line("packet")} fill="none" stroke={hue(WAVE_HUE)} strokeWidth={2.4} />
      <circle cx={x(wall.width_nm)} cy={y(now)} r={5} fill={hue(FOUND_HUE)} />
      {[0, 0.5, 1].map((nm) => (
        <text key={nm} x={x(nm)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {formatNumber(nm, nm === 0.5 ? 1 : 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis_width")}
      </text>
      <text x={6} y={13} fontSize={10} className="fill-current">
        {c("axis_share")}
      </text>
    </svg>
  );
}

/** The trick's drawing: rows of layers, a tenth of a nanometre each, for the energies missing. */
const TRICK = { width: 380, height: 176, left: 10, layer: 60, tall: 34, rows: [24, 104], missing: [1, 5], layers: 5 };

/**
 * A hundred of the wave at the wall's near face and what is left after each tenth of
 * a nanometre, for an electron 1 eV and one 5 eV short: every layer lets the
 * same share of what reaches it through, so the numbers fall by a factor, not by a sum.
 */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { left, layer, tall } = TRICK;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.tunnel.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {TRICK.missing.map((ev, row) => {
        const y = TRICK.rows[row];
        const part = layerShare(ev);
        return (
          <g key={ev}>
            <text x={left} y={y - 8} fontSize={12} className="fill-current">
              {t("experiments.tunnel.trick.missing", { ev: formatNumber(ev, 0, locale) })}
            </text>
            {Array.from({ length: TRICK.layers + 1 }, (_, i) => (
              <g key={i}>
                <rect
                  x={left + i * layer}
                  y={y}
                  width={layer}
                  height={tall}
                  fill={hue(WAVE_HUE)}
                  fillOpacity={0.6 * part ** i}
                  stroke="currentColor"
                  strokeOpacity={i === 0 ? 0 : 0.5}
                />
                <text
                  x={left + (i + 0.5) * layer}
                  y={y + tall + 15}
                  fontSize={12}
                  textAnchor="middle"
                  className="fill-current"
                >
                  {formatSig(100 * part ** i, locale, 2)}
                </text>
              </g>
            ))}
          </g>
        );
      })}
      <text x={left + layer} y={TRICK.height - 4} fontSize={11} className="fill-current">
        {t("experiments.tunnel.trick.layer", { nm: formatNumber(TENTH_NM, 1, locale) })}
      </text>
    </svg>
  );
}
