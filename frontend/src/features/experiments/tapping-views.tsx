/**
 * The drawings of the page "The beat in the head": `RunView` (the metronome's lamp over the visitor's taps),
 * `ModelView` (the model's taps) and `LostView` (the trick: how the scatter and a wrong tempo add up).
 *
 * Apart from `tapping-page.tsx` from the first line (the size limits, Marcel, 2026-12-11). Every number drawn
 * is the port's (`simulate/tapping.ts`) or the visitor's own tap.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  ALONE,
  MEASURED_MS,
  UNTRAINED_MS,
  WITH_CLICK,
  lostMs,
  wanderMs,
  type Place,
  type Tapper,
} from "./simulate/tapping";
import { STAGE, VIEW_FRAME } from "./stage";

const TAP_HUE = 2;
const TEMPO_HUE = 4;
/** The metronome's lamp is the site's lit yellow on its own dark ground, in both appearances. */
const LAMP = { ground: "#16181d", off: "#3a3f4b", on: "#ffd633" } as const;

const LEFT = 58;
const RIGHT = 388;
const BEATS = WITH_CLICK + ALONE;
const xOf = (beat: number) => LEFT + ((beat + 0.5) / BEATS) * (RIGHT - LEFT);

/** How far the offsets' axis goes either way: the first of these the drawing fits into, ms. */
const REACHES = [200, 400, 1000, 2000, 4000, 10_000, 20_000] as const;
const reachOf = (most: number) => REACHES.find((reach) => most <= reach) ?? REACHES[REACHES.length - 1];

/** The chart's two edges, in the drawing's own units. */
interface Edges {
  top: number;
  bottom: number;
}

/** Where the taps of a tapper lie for two runs in three: about the click, then wider with every beat alone. */
function Band({ tapper, yOf }: { tapper: Tapper; yOf: (ms: number) => number }) {
  const hue = useChartHue();
  const edge = (side: 1 | -1) =>
    Array.from({ length: BEATS }, (_, beat) => {
      const alone = Math.max(0, beat - WITH_CLICK + 1);
      return `${xOf(beat).toFixed(2)},${yOf(lostMs(tapper, alone) + side * wanderMs(tapper, alone)).toFixed(2)}`;
    });
  return (
    <polygon
      data-testid="band"
      points={[...edge(1), ...edge(-1).reverse()].join(" ")}
      fill={hue(TAP_HUE)}
      fillOpacity={0.18}
    />
  );
}

/** Every tap by its beat to the right and by how late it fell upwards, over the model's band. */
function OffsetChart({ edges, tapper, places }: { edges: Edges; tapper: Tapper; places: readonly Place[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.tapping.chart.${key}`);
  const wide = Math.abs(lostMs(tapper, ALONE)) + wanderMs(tapper, ALONE);
  const reach = reachOf(Math.max(wide, ...places.map((p) => Math.abs(p.off_ms))));
  const middle = (edges.top + edges.bottom) / 2;
  const yOf = (ms: number) => middle - (ms / reach) * ((edges.bottom - edges.top) / 2);
  const silent = xOf(WITH_CLICK - 0.5);
  return (
    <g fontSize={10}>
      <rect
        x={LEFT}
        y={edges.top}
        width={silent - LEFT}
        height={edges.bottom - edges.top}
        fill="currentColor"
        fillOpacity={0.1}
      />
      <Band tapper={tapper} yOf={yOf} />
      {[reach, 0, -reach].map((ms) => (
        <g key={ms}>
          <line x1={LEFT} y1={yOf(ms)} x2={RIGHT} y2={yOf(ms)} stroke="currentColor" opacity={ms === 0 ? 0.8 : 0.25} />
          <text x={LEFT - 6} y={yOf(ms) + 4} textAnchor="end" className="fill-current">
            {formatNumber(ms, 0, locale) + (ms === reach ? " ms" : "")}
          </text>
        </g>
      ))}
      <text x={LEFT + 5} y={edges.top + 12} className="fill-current">
        {c("late")}
      </text>
      <text x={LEFT + 5} y={edges.bottom - 5} className="fill-current">
        {c("early")}
      </text>
      {places
        .filter((p) => p.beat < BEATS)
        .map((p) => (
          <circle
            key={p.beat}
            data-testid="tap"
            cx={xOf(p.beat)}
            cy={yOf(p.off_ms)}
            r={2.8}
            fill={hue(TAP_HUE)}
            stroke="var(--bg-surface-2)"
            strokeWidth={0.6}
          />
        ))}
      <text x={(LEFT + silent) / 2} y={edges.bottom + 16} textAnchor="middle" className="fill-current">
        {c("with_click")}
      </text>
      {[1, 10, 20, 30].map((alone) => (
        <text
          key={alone}
          x={xOf(WITH_CLICK - 1 + alone)}
          y={edges.bottom + 16}
          textAnchor="middle"
          className="fill-current"
        >
          {alone}
        </text>
      ))}
      <text x={(silent + RIGHT) / 2} y={edges.bottom + 31} textAnchor="middle" className="fill-current">
        {c("alone")}
      </text>
    </g>
  );
}

const RUN = { width: 400, height: 258 } as const;
const RUN_EDGES: Edges = { top: 66, bottom: 218 };

/**
 * The visitor's run: the metronome's lamp, how far the run is, and the taps under it. While he taps alone the
 * taps are not drawn, or he would steer by them.
 */
export function RunView({
  lit,
  progress,
  tapper,
  places,
}: {
  lit: boolean;
  progress: string;
  tapper: Tapper;
  places: readonly Place[];
}) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${RUN.width} ${RUN.height}`}
      role="img"
      aria-label={t("experiments.tapping.view_run")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect x={8} y={8} width={44} height={44} rx={8} fill={LAMP.ground} />
      <circle cx={30} cy={30} r={15} fill={lit ? LAMP.on : LAMP.off} data-testid={lit ? "lit" : undefined} />
      <text x={64} y={35} fontSize={14} className="fill-current">
        {progress}
      </text>
      <OffsetChart edges={RUN_EDGES} tapper={tapper} places={places} />
    </svg>
  );
}

const MODEL = { width: 400, height: 216 } as const;
const MODEL_EDGES: Edges = { top: 14, bottom: 176 };

/** One drawn run of the model, and where two in three of its runs lie. */
export function ModelView({ tapper, places }: { tapper: Tapper; places: readonly Place[] }) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${MODEL.width} ${MODEL.height}`}
      role="img"
      aria-label={t("experiments.tapping.view_model")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <OffsetChart edges={MODEL_EDGES} tapper={tapper} places={places} />
    </svg>
  );
}

const LOST = { width: 400, height: 262, top: 74, bottom: 222, most: 800 } as const;

/** How far off after so many beats alone: by a tempo as measured, by the model's scatter, and with the click on. */
export function LostView({ tapper }: { tapper: Tapper }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const xAt = (beats: number) => LEFT + (beats / ALONE) * (RIGHT - 14 - LEFT);
  const yAt = (ms: number) => LOST.bottom - (ms / LOST.most) * (LOST.bottom - LOST.top);
  const lines: { key: string; colour: string; dash?: string; at: (beats: number) => number }[] = [
    { key: "tempo", colour: hue(TEMPO_HUE), at: (n: number) => n * (MEASURED_MS - UNTRAINED_MS) },
    { key: "scatter", colour: hue(TAP_HUE), at: (n: number) => wanderMs(tapper, n) },
    { key: "click", colour: "currentColor", dash: "5 4", at: () => wanderMs(tapper, 0) },
  ];
  return (
    <svg
      viewBox={`0 0 ${LOST.width} ${LOST.height}`}
      role="img"
      aria-label={t("experiments.tapping.view_lost")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {lines.map(({ key, colour, dash }, k) => (
        <g key={key}>
          <line
            x1={8}
            y1={14 + k * 18}
            x2={28}
            y2={14 + k * 18}
            stroke={colour}
            strokeWidth={3}
            strokeDasharray={dash}
          />
          <text x={35} y={18 + k * 18} fontSize={12} className="fill-current">
            {t(`experiments.tapping.trick.${key}`)}
          </text>
        </g>
      ))}
      <g fontSize={10} className="fill-current">
        {[0, 400, 800].map((ms) => (
          <g key={ms}>
            <line x1={LEFT} y1={yAt(ms)} x2={RIGHT} y2={yAt(ms)} stroke="currentColor" opacity={0.25} />
            <text x={LEFT - 6} y={yAt(ms) + 4} textAnchor="end">
              {formatNumber(ms, 0, locale) + (ms === LOST.most ? " ms" : "")}
            </text>
          </g>
        ))}
        {[0, 10, 20, 30].map((beats) => (
          <text key={beats} x={xAt(beats)} y={LOST.bottom + 16} textAnchor="middle">
            {beats}
          </text>
        ))}
        <text x={(LEFT + RIGHT) / 2} y={LOST.bottom + 31} textAnchor="middle">
          {t("experiments.tapping.chart.alone")}
        </text>
      </g>
      {lines.map(({ key, colour, dash, at }) => (
        <polyline
          key={key}
          data-testid="course"
          points={Array.from({ length: ALONE + 1 }, (_, n) => `${xAt(n).toFixed(2)},${yAt(at(n)).toFixed(2)}`).join(
            " ",
          )}
          fill="none"
          stroke={colour}
          strokeWidth={2.5}
          strokeDasharray={dash}
        />
      ))}
    </svg>
  );
}
