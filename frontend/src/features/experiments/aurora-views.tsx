/**
 * The drawings of the page of green below, red above: `SceneView`, `ShareChart`.
 *
 * Apart from `aurora-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `aurora-sections.tsx` the text below it. Every number drawn is the port's (`simulate/aurora.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { HEIGHT_KM, landmarksKm, left, profile, waiting, type Sky } from "./simulate/aurora";
import { STAGE, VIEW_FRAME } from "./stage";

/** The night is dark in light mode too: its own colours, and the two lights' as an eye would name them. */
const NIGHT = { sky: "#070b1a", words: "#dfe6f5", faint: "#5b6684", green: "#4ade80", red: "#ff4d5e" } as const;
/** The scene in its own units: the curtain's box, the panel beside it, a hundred atoms' spacing. */
const SCENE = { width: 560, height: 300, left: 52, right: 326, top: 18, base: 284, panel: 346, dot: 9.6, folds: 47 };
const PANELS = [
  { key: "green", title: 52, dots: 66 },
  { key: "red", title: 184, dots: 198 },
] as const;
const TICKS = [100, 200, 300, 400];
/** The drawing follows the light by this power, so that a sky's faint red shows beside its bright green. */
const SOFTEN = 0.4;
/** A gradient's stop every so many kilometres. */
const STOP_KM = 5;

const heightY = (z: number) =>
  SCENE.base - ((z - HEIGHT_KM[0]) / (HEIGHT_KM[1] - HEIGHT_KM[0])) * (SCENE.base - SCENE.top);

/** The two lights by height, each a gradient from the curtain's foot to its top, as bright as what is left of it. */
function Curtain({ sky }: { sky: Sky }) {
  const rows = profile(sky);
  const most = Math.max(...rows.flatMap(([, green, red]) => [green, red]));
  const stops = rows
    .filter((_, i) => i % STOP_KM === 0)
    .map(([z, green, red]) => {
      const [greenLeft, redLeft] = left(z, sky.off_s);
      return { z, green: ((green * greenLeft) / most) ** SOFTEN, red: ((red * redLeft) / most) ** SOFTEN };
    });
  const { left: from, right, top, base, folds } = SCENE;
  const fold = (right - from) / folds;
  return (
    <g>
      <defs>
        {(["green", "red"] as const).map((light) => (
          <linearGradient
            key={light}
            id={`aurora-${light}`}
            gradientUnits="userSpaceOnUse"
            x1={0}
            x2={0}
            y1={base}
            y2={top}
          >
            {stops.map((stop) => (
              <stop
                key={stop.z}
                offset={(stop.z - HEIGHT_KM[0]) / (HEIGHT_KM[1] - HEIGHT_KM[0])}
                stopColor={NIGHT[light]}
                stopOpacity={stop[light].toFixed(3)}
              />
            ))}
          </linearGradient>
        ))}
      </defs>
      <g style={{ mixBlendMode: "screen" }}>
        <rect x={from} y={top} width={right - from} height={base - top} fill="url(#aurora-red)" />
      </g>
      <g style={{ mixBlendMode: "screen" }}>
        <rect x={from} y={top} width={right - from} height={base - top} fill="url(#aurora-green)" />
      </g>
      {/* The curtain's folds: the night let through in strips, the same at every height. */}
      {Array.from({ length: folds }, (_, i) => (
        <rect
          key={i}
          x={from + i * fold}
          y={top}
          width={fold + 0.3}
          height={base - top}
          fill={NIGHT.sky}
          fillOpacity={(0.3 + 0.3 * Math.sin(i * 0.9 + 1.7 * Math.sin(i * 0.31))).toFixed(3)}
        />
      ))}
    </g>
  );
}

/** A hundred excited atoms at the height looked at: filled those that shine before a hit takes their energy. */
function Atoms({ shining, colour, y }: { shining: number; colour: string; y: number }) {
  return (
    <g>
      {Array.from({ length: 100 }, (_, i) => {
        const shines = i < shining;
        return (
          <circle
            key={i}
            cx={SCENE.panel + 4 + (i % 20) * SCENE.dot}
            cy={y + 4 + Math.floor(i / 20) * SCENE.dot * 1.5}
            r={3.4}
            fill={shines ? colour : "none"}
            stroke={shines ? colour : NIGHT.faint}
          />
        );
      })}
    </g>
  );
}

/**
 * The sky by height, 90 to 400 km: the curtain's green and red as bright as the model makes them there (softened by a
 * power), a line at the height looked at, and beside it a hundred atoms of oxygen ready for green and a hundred ready for
 * red, those filled that shine before another particle strikes them.
 */
export function SceneView({ sky }: { sky: Sky }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const wait = waiting(sky.height_km);
  const y = heightY(sky.height_km);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.aurora.scene.${key}`, values);
  const shining = { green: Math.round(100 * wait.green_share), red: Math.round(100 * wait.red_share) };
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.aurora.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} fill={NIGHT.sky} />
      <Curtain sky={sky} />
      {TICKS.map((z) => (
        <g key={z}>
          <line x1={SCENE.left - 6} x2={SCENE.left} y1={heightY(z)} y2={heightY(z)} stroke={NIGHT.words} />
          <text x={SCENE.left - 9} y={heightY(z) + 5} fontSize={15} textAnchor="end" fill={NIGHT.words}>
            {z}
          </text>
        </g>
      ))}
      <text x={SCENE.left - 9} y={heightY(350) + 5} fontSize={15} textAnchor="end" fill={NIGHT.words}>
        km
      </text>
      <line
        x1={SCENE.left}
        x2={SCENE.panel - 12}
        y1={y}
        y2={y}
        stroke={NIGHT.words}
        strokeWidth={1.6}
        strokeDasharray="6 4"
        data-testid="height"
      />
      <path d={`M${SCENE.panel - 12},${y} l-9,-5 v10 z`} fill={NIGHT.words} />
      <text x={SCENE.panel} y={24} fontSize={16} fontWeight={600} fill={NIGHT.words}>
        {s("height", { km: formatNumber(sky.height_km, 0, locale) })}
      </text>
      {PANELS.map(({ key, title, dots }) => (
        <g key={key}>
          <text x={SCENE.panel} y={title} fontSize={14} fill={NIGHT[key]}>
            {s(key, { n: String(shining[key]) })}
          </text>
          <Atoms shining={shining[key]} colour={NIGHT[key]} y={dots} />
        </g>
      ))}
    </svg>
  );
}

/** The chart's frame, in its own units, and the hues of the two lines. */
const CHART = { width: 340, height: 196, left: 38, right: 328, top: 30, base: 158 };
const HUES = { green: 0, red: 4 } as const;

/**
 * The trick: of a hundred excited atoms, how many shine before a hit takes their energy, by height. Green's line (drawn through) is
 * near the top everywhere, red's (dashed) climbs only where the air is thin; the mark stands where half the red ones shine.
 */
export function ShareChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [half] = landmarksKm();
  const { left: from, right, top, base } = CHART;
  const x = (z: number) => from + ((z - HEIGHT_KM[0]) / (HEIGHT_KM[1] - HEIGHT_KM[0])) * (right - from);
  const y = (share: number) => base - share * (base - top);
  const heights = Array.from({ length: 63 }, (_, i) => HEIGHT_KM[0] + 5 * i);
  const line = (at: "green_share" | "red_share") =>
    heights.map((z) => `${x(z).toFixed(1)},${y(waiting(z)[at]).toFixed(1)}`).join(" ");
  const c = (key: string, values?: Record<string, string>) => t(`experiments.aurora.chart.${key}`, values);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.aurora.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={from} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={from} y1={top} x2={from} y2={base} stroke="currentColor" />
      {[0, 50, 100].map((share) => (
        <text key={share} x={from - 5} y={y(share / 100) + 3.5} fontSize={10} textAnchor="end" className="fill-current">
          {share}
        </text>
      ))}
      {TICKS.map((z) => (
        <g key={z}>
          <line x1={x(z)} y1={base} x2={x(z)} y2={base + 4} stroke="currentColor" />
          <text x={x(z)} y={base + 15} fontSize={10} textAnchor="middle" className="fill-current">
            {z}
          </text>
        </g>
      ))}
      <line x1={x(half)} y1={y(0.5)} x2={x(half)} y2={base} stroke="currentColor" strokeDasharray="2 3" />
      <polyline points={line("green_share")} fill="none" stroke={hue(HUES.green)} strokeWidth={2.2} />
      <polyline points={line("red_share")} fill="none" stroke={hue(HUES.red)} strokeWidth={2.2} strokeDasharray="6 3" />
      <circle cx={x(half)} cy={y(0.5)} r={3.5} fill={hue(HUES.red)} />
      <text x={x(130)} y={y(1) + 16} fontSize={11} className="fill-current">
        {c("green")}
      </text>
      <text x={x(half) - 8} y={y(0.5) - 4} fontSize={11} textAnchor="end" className="fill-current">
        {c("red", { km: formatNumber(half, 0, locale) })}
      </text>
      <text x={4} y={13} fontSize={10} className="fill-current">
        {c("axis_share")}
      </text>
      <text x={right} y={CHART.height - 6} fontSize={10} textAnchor="end" className="fill-current">
        {c("axis_height")}
      </text>
    </svg>
  );
}
