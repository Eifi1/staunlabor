/**
 * The drawings of the third tone's page: `SceneView`, `GrowthChart`, `BendView`.
 *
 * Apart from `thirdtone-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `thirdtone-sections.tsx` the text below it. Every tone and level drawn is the port's (`simulate/thirdtone.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  extra,
  LEVEL_DB,
  MEASURED_SHARE,
  moment,
  thirdLevelDb,
  type Bend,
  type Setup,
  type ThirdFigures,
} from "./simulate/thirdtone";
import { STAGE, VIEW_FRAME } from "./stage";

const PLAYED_HUE = 2;
const THIRD_HUE = 0;
const OTHER_HUE = 4;

const SCENE = { width: 360, height: 250, left: 10, right: 350 } as const;
/** The three flutes: each one's left edge, its length and the middle of its tube. */
const FLUTE = { at: [8, 128, 248], long: 104, y: 36 } as const;
/** The sound's panel and the panel of what the bend adds: middle or base, and how far up a full swing reaches. */
const SOUND = { mid: 112, half: 27, label: 78 } as const;
const ADDED = { base: 224, tall: 56, label: 160 } as const;
/** How long a stretch of the sound is drawn, ms, and at how many places. */
const WINDOW_MS = 15;
const SAMPLES = 900;

/** A flute lying across: its tube, the mouth plate and the keys; an outline only where nobody plays one. */
function Flute({ slot, hz, name, ghost = false }: { slot: number; hz: number | null; name: string; ghost?: boolean }) {
  const hue = useChartHue();
  const locale = useLocale();
  const x = FLUTE.at[slot];
  const mid = x + FLUTE.long / 2;
  const colour = hue(ghost ? THIRD_HUE : PLAYED_HUE);
  return (
    <g data-testid={ghost ? "third" : "flute"}>
      <text x={mid} y={20} fontSize={13} fontWeight={600} textAnchor="middle" className="fill-current">
        {hz === null ? "–" : `${formatNumber(hz, 0, locale)}\u00a0Hz`}
      </text>
      <rect
        x={x}
        y={FLUTE.y - 5}
        width={FLUTE.long}
        height={10}
        rx={3}
        fill={ghost ? "none" : colour}
        fillOpacity={0.35}
        stroke={colour}
        strokeWidth={1.5}
        strokeDasharray={ghost ? "4 3" : undefined}
      />
      <ellipse cx={x + 18} cy={FLUTE.y} rx={7} ry={3} fill={ghost ? "none" : colour} stroke={colour} />
      {[44, 55, 66, 77, 88].map((key) => (
        <circle key={key} cx={x + key} cy={FLUTE.y} r={3} fill={ghost ? "none" : colour} stroke={colour} />
      ))}
      <text x={mid} y={57} fontSize={11} textAnchor="middle" className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** Where the added part is drawn: from its base up for a square, about the middle for a cube, which goes both ways. */
function addedY(bend: Bend, value: number): number {
  if (bend === "one_side") return ADDED.base - (ADDED.tall * value) / 4;
  return ADDED.base - ADDED.tall / 2 - (ADDED.tall * value) / 16;
}

/** The two waves of the scene as polylines, and the mean of the second. */
function useWaves(setup: Setup) {
  return useMemo(() => {
    const line = (y: (ms: number) => number) =>
      Array.from({ length: SAMPLES + 1 }, (_, i) => {
        const x = SCENE.left + ((SCENE.right - SCENE.left) * i) / SAMPLES;
        return `${x.toFixed(1)},${y((WINDOW_MS * i) / SAMPLES).toFixed(1)}`;
      }).join(" ");
    return {
      both: line((ms) => SOUND.mid - (SOUND.half * moment(setup, ms).both) / 2),
      added: line((ms) => addedY(setup.bend, moment(setup, ms).added)),
      mean: line((ms) => addedY(setup.bend, moment(setup, ms).mean)),
    };
  }, [setup]);
}

/** The two flutes that play and the third that does not; their sound over 15 ms; and what the bent line adds to it, with the
 *  mean of that drawn thick: where it rises and falls, there is the third tone. */
export function SceneView({ setup, shown }: { setup: Setup; shown: ThirdFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const waves = useWaves(setup);
  const v = (key: string) => t(`experiments.thirdtone.view.${key}`);
  const { left, right } = SCENE;
  const zero = addedY(setup.bend, 0);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={v("scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Flute slot={0} hz={setup.first_hz} name={v("first")} />
      <Flute slot={1} hz={setup.second_hz} name={v("second")} />
      <Flute slot={2} hz={shown.third_hz} name={v("nobody")} ghost />
      <g fontSize={11} className="fill-current">
        <text x={left} y={SOUND.label}>
          {v("sound")}
        </text>
        <text x={left} y={ADDED.label}>
          {v("added")}
        </text>
        <text x={right} y={SCENE.height - 7} textAnchor="end">
          {`${formatNumber(WINDOW_MS, 0, locale)}\u00a0ms`}
        </text>
      </g>
      <line x1={left} y1={SOUND.mid} x2={right} y2={SOUND.mid} stroke="currentColor" strokeOpacity={0.3} />
      <polyline points={waves.both} fill="none" stroke={hue(PLAYED_HUE)} strokeWidth={1.3} strokeLinejoin="round" />
      <line x1={left} y1={zero} x2={right} y2={zero} stroke="currentColor" strokeOpacity={0.5} />
      {setup.bend !== "straight" && (
        <>
          <polyline points={waves.added} fill="none" stroke="currentColor" strokeWidth={1} strokeOpacity={0.6} />
          <polyline points={waves.mean} fill="none" stroke={hue(THIRD_HUE)} strokeWidth={3} strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

const CHART = { width: 360, height: 262, left: 36, right: 346, top: 24, base: 222 } as const;
const TICKS_X = [40, 60, 80, 100] as const;
const TICKS_Y = [0, 20, 40, 60, 80, 100] as const;

const chartX = (db: number) =>
  CHART.left + ((db - LEVEL_DB[0]) / (LEVEL_DB[1] - LEVEL_DB[0])) * (CHART.right - CHART.left);
const chartY = (db: number) => CHART.base - (db / 100) * (CHART.base - CHART.top);

/** Straight in decibels, so two points make a line: from the threshold, or the chart's edge, to 100 dB. */
function levelLine(bend: Bend): string {
  const top = thirdLevelDb(bend, LEVEL_DB[1]) ?? 0;
  const low = thirdLevelDb(bend, LEVEL_DB[0]) ?? 0;
  const slope = (top - low) / (LEVEL_DB[1] - LEVEL_DB[0]);
  const from = Math.max(LEVEL_DB[0], LEVEL_DB[1] - top / slope);
  const at = (db: number) => `${chartX(db).toFixed(1)},${chartY(thirdLevelDb(bend, db) ?? 0).toFixed(1)}`;
  return `${at(from)} ${at(LEVEL_DB[1])}`;
}

/** How loud the third tone is over how loud the flutes are: the flutes themselves (dashed), both bends of the model, and, as a
 *  band, the ear's own 2f₁ − f₂ as Goldstein measured it; a dot at the page's setting. */
export function GrowthChart({ setup, shown }: { setup: Setup; shown: ThirdFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.thirdtone.chart.${key}`);
  const band = MEASURED_SHARE.map((part) => 20 * Math.log10(part));
  const corners = [
    [LEVEL_DB[0], band[0]],
    [LEVEL_DB[1], band[0]],
    [LEVEL_DB[1], band[1]],
    [LEVEL_DB[0], band[1]],
  ].map(([db, below]) => `${chartX(db)},${chartY(db + below)}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={c("view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={11} className="fill-current">
        {TICKS_Y.map((db) => (
          <g key={db}>
            <line
              x1={CHART.left}
              y1={chartY(db)}
              x2={CHART.right}
              y2={chartY(db)}
              stroke="currentColor"
              strokeOpacity={db === 0 ? 1 : 0.15}
            />
            <text x={CHART.left - 6} y={chartY(db) + 4} textAnchor="end">
              {formatNumber(db, 0, locale)}
            </text>
          </g>
        ))}
        {TICKS_X.map((db) => (
          <text key={db} x={chartX(db)} y={CHART.base + 15} textAnchor="middle">
            {formatNumber(db, 0, locale)}
          </text>
        ))}
        <text x={8} y={13}>
          {c("up")}
        </text>
        <text x={CHART.right} y={CHART.height - 8} textAnchor="end">
          {c("along")}
        </text>
      </g>
      <polygon points={corners.join(" ")} fill={hue(OTHER_HUE)} fillOpacity={0.45} />
      <line
        x1={chartX(LEVEL_DB[0])}
        y1={chartY(LEVEL_DB[0])}
        x2={chartX(LEVEL_DB[1])}
        y2={chartY(LEVEL_DB[1])}
        stroke={hue(PLAYED_HUE)}
        strokeWidth={2}
        strokeDasharray="5 4"
      />
      <polyline points={levelLine("one_side")} stroke={hue(THIRD_HUE)} strokeWidth={2.5} fill="none" />
      <polyline points={levelLine("both_sides")} stroke={hue(OTHER_HUE)} strokeWidth={2.5} fill="none" />
      <g fontSize={11} className="fill-current">
        <text x={chartX(71)} y={chartY(78)} textAnchor="end">
          {c("played")}
        </text>
        <text x={chartX(69)} y={chartY(27)} textAnchor="end">
          {c("one_side")}
        </text>
        <text x={CHART.right} y={chartY(4)} textAnchor="end">
          {c("both_sides")}
        </text>
        <text x={chartX(40.5)} y={chartY(14)}>
          {c("measured")}
        </text>
      </g>
      {shown.third_db !== null && shown.third_db >= 0 && (
        <circle
          cx={chartX(setup.level_db)}
          cy={chartY(shown.third_db)}
          r={5}
          fill={hue(setup.bend === "one_side" ? THIRD_HUE : OTHER_HUE)}
          stroke="var(--bg-surface-2)"
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}

const BENDS = ["straight", "one_side", "both_sides"] as const;
const PANEL = { width: 360, height: 176, first: 62, step: 118, mid: 82, scale: 44 } as const;
/** How far the drawn lines are bent, far more than any ear's. */
const DRAWN = 0.25;

const bent = (bend: Bend, x: number) => x + DRAWN * extra(bend, x);

/** The three lines side by side: the same swing to the right and to the left, and how far each comes out up and down. */
export function BendView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { mid, scale } = PANEL;
  return (
    <svg
      viewBox={`0 0 ${PANEL.width} ${PANEL.height}`}
      role="img"
      aria-label={t("experiments.thirdtone.view.bends")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {BENDS.map((bend, i) => {
        const cx = PANEL.first + i * PANEL.step;
        const points = Array.from({ length: 41 }, (_, k) => {
          const x = (k - 20) / 20;
          return `${(cx + scale * x).toFixed(1)},${(mid - scale * bent(bend, x)).toFixed(1)}`;
        });
        const [up, down] = [mid - scale * bent(bend, 1), mid - scale * bent(bend, -1)];
        return (
          <g key={bend}>
            <path
              d={`M${cx - scale - 6},${mid}H${cx + scale + 6}M${cx},${mid - 58}V${mid + 50}`}
              stroke="currentColor"
              strokeOpacity={0.35}
            />
            {bend !== "straight" && (
              <line
                x1={cx - scale}
                y1={mid + scale}
                x2={cx + scale}
                y2={mid - scale}
                stroke="currentColor"
                strokeOpacity={0.4}
                strokeDasharray="3 3"
              />
            )}
            <path d={`M${cx + scale},${mid}V${up}M${cx - scale},${mid}V${down}`} stroke={hue(THIRD_HUE)} />
            <polyline points={points.join(" ")} fill="none" stroke={hue(THIRD_HUE)} strokeWidth={2.5} />
            <g fontSize={11} textAnchor="middle" className="fill-current">
              <text x={cx + scale - 8} y={Math.min(up, mid - scale) - 7}>
                {`+${formatNumber(bent(bend, 1), 2, locale)}`}
              </text>
              <text x={cx - scale + 8} y={Math.max(down, mid + scale) + 15}>
                {formatNumber(bent(bend, -1), 2, locale)}
              </text>
              <text x={cx} y={PANEL.height - 8}>
                {t(`experiments.thirdtone.view.${bend}`)}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
