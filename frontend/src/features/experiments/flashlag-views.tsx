/**
 * The drawings of the flash that lags: `SceneView` (the bar, the flash and the cross to look at), `StairChart` (the
 * leads the answers led to), `ExpectedView` (what three explanations expect, beside the measured and the reader's own)
 * and `TrickView` (the four bars against the three explanations).
 *
 * Apart from `flashlag-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `flashlag-sections.tsx` the text below it. Every number drawn is the port's (`simulate/flashlag.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  AFTERS,
  LAGS_MS,
  LEADS_MS,
  figures,
  measuredMs,
  type After,
  type Course,
  type Expected,
  type Pass,
} from "./simulate/flashlag";
import { STAGE, VIEW_FRAME } from "./stage";

const SEEN_HUE = 0;
const FOUND_HUE = 1;

/** The scene: a dark room, in its own colours in light and dark. The flash is one thin bar, far less than a hundredth of
 *  the picture. */
const SCENE = { width: 400, height: 180, bar: 18, flash: 80, high: 50, wide: 5, cross: 158 };
const ROOM = { ground: "#0e131b", bar: "#9fd3ff", flash: "#ffe39a", cross: "#8b97a8" };

/** The bar above and the flash below it, each at its place in percent of the picture's width, or not there. */
export function SceneView({ bar, flash }: { bar: number | null; flash: number | null }) {
  const { t } = useTranslation();
  const middle = SCENE.width / 2;
  const x = (percent: number) => (SCENE.width * percent) / 100 - SCENE.wide / 2;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.flashlag.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} rx={8} fill={ROOM.ground} />
      {bar !== null && (
        <rect x={x(bar)} y={SCENE.bar} width={SCENE.wide} height={SCENE.high} fill={ROOM.bar} data-testid="bar" />
      )}
      {flash !== null && (
        <rect
          x={x(flash)}
          y={SCENE.flash}
          width={SCENE.wide}
          height={SCENE.high}
          fill={ROOM.flash}
          data-testid="flash"
        />
      )}
      <path
        d={`M${middle - 5},${SCENE.cross} h10 M${middle},${SCENE.cross - 5} v10`}
        stroke={ROOM.cross}
        strokeWidth={1.5}
      />
    </svg>
  );
}

const STAIR = { width: 400, height: 238, left: 46, right: 388, top: 50, foot: 200, least: 20 };

/** The lead of every pass answered, a full dot for "the flash was behind", an open one for "ahead". */
export function StairChart({ behind, course }: { behind: readonly boolean[]; course: Course }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const most = Math.max(STAIR.least, behind.length);
  const x = (index: number) => STAIR.left + ((index + 0.5) / most) * (STAIR.right - STAIR.left);
  const [low, high] = LEADS_MS;
  const y = (ms: number) => STAIR.foot - ((ms - low) / (high - low)) * (STAIR.foot - STAIR.top);
  const c = (key: string) => t(`experiments.flashlag.chart.${key}`);
  const points = course.leads_ms.map((lead, i) => `${x(i).toFixed(1)},${y(lead).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${STAIR.width} ${STAIR.height}`}
      role="img"
      aria-label={t("experiments.flashlag.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <g className="fill-current" fontSize={11}>
        <circle cx={18} cy={12} r={4} fill={hue(SEEN_HUE)} stroke={hue(SEEN_HUE)} strokeWidth={1.6} />
        <text x={28} y={16}>
          {c("behind")}
        </text>
        <circle cx={210} cy={12} r={4} fill="none" stroke={hue(SEEN_HUE)} strokeWidth={1.6} />
        <text x={220} y={16}>
          {c("ahead")}
        </text>
        <line x1={12} y1={29} x2={24} y2={29} stroke={hue(FOUND_HUE)} strokeWidth={2.4} />
        <text x={28} y={33}>
          {c("found")}
        </text>
      </g>
      <g className="fill-current" fontSize={10}>
        {[-100, 0, 100, 200].map((ms) => (
          <g key={ms}>
            <line
              x1={STAIR.left}
              y1={y(ms)}
              x2={STAIR.right}
              y2={y(ms)}
              stroke="currentColor"
              strokeOpacity={ms === 0 ? 1 : 0.18}
            />
            <text x={STAIR.left - 6} y={y(ms) + 3.5} textAnchor="end">
              {formatNumber(ms, 0, locale)}
            </text>
          </g>
        ))}
        {[1, 5, 10, 15, 20, 30, 40, 50, 60]
          .filter((n) => n <= most)
          .map((n) => (
            <text key={n} x={x(n - 1)} y={STAIR.foot + 14} textAnchor="middle">
              {formatNumber(n, 0, locale)}
            </text>
          ))}
        <text x={STAIR.right} y={STAIR.foot + 30} textAnchor="end">
          {c("axis")}
        </text>
      </g>
      {course.found_ms !== null && (
        <line
          x1={STAIR.left}
          y1={y(course.found_ms)}
          x2={STAIR.right}
          y2={y(course.found_ms)}
          stroke={hue(FOUND_HUE)}
          strokeWidth={2.4}
          data-testid="found"
        />
      )}
      <polyline points={points} fill="none" stroke={hue(SEEN_HUE)} strokeOpacity={0.5} strokeWidth={1.4} />
      {course.leads_ms.map((lead, i) => (
        <circle
          key={i}
          cx={x(i)}
          cy={y(lead)}
          r={4}
          fill={behind[i] ? hue(SEEN_HUE) : "var(--bg-surface-2)"}
          stroke={hue(SEEN_HUE)}
          strokeWidth={1.6}
          data-testid="answer"
        />
      ))}
    </svg>
  );
}

const SHOWN = { width: 400, left: 24, right: 376, top: 14, row: 36, foot: 206, height: 240 };
const EXPLANATIONS = ["foreseen", "sooner", "averaged"] as const;

/** The three explanations' answers for this bar as lines from naught, then the figures measured in 2000 and the
 *  reader's own (or the model's in his place), where there are any. */
export function ExpectedView({
  pass,
  expected,
  own,
}: {
  pass: Pass;
  expected: Expected;
  own: { found_ms: number; by: "you" | "model" } | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const reach = LAGS_MS[1];
  const middle = (SHOWN.left + SHOWN.right) / 2;
  // A reader's own lag may go beyond the drawing: its line stops at the edge, its number does not.
  const x = (ms: number) => middle + (Math.max(-reach, Math.min(reach, ms)) / reach) * (SHOWN.right - middle);
  const c = (key: string) => t(`experiments.flashlag.expected.${key}`);
  const late = (pass.after === "stops" || pass.after === "turns") && pass.change_ms > 0;
  const rows = [
    ...EXPLANATIONS.map((key) => ({ key, ms: expected[key] as number | null, hue: SEEN_HUE })),
    { key: "measured", ms: late ? null : measuredMs(pass.after), hue: FOUND_HUE },
    { key: own?.by ?? "you", ms: own?.found_ms ?? null, hue: FOUND_HUE },
  ];
  return (
    <svg
      viewBox={`0 0 ${SHOWN.width} ${SHOWN.height}`}
      role="img"
      aria-label={t("experiments.flashlag.view_expected")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      {rows.map((row, i) => {
        const top = SHOWN.top + i * SHOWN.row;
        const line = top + 14;
        return (
          <g key={row.key} className="fill-current" fontSize={11}>
            <text x={SHOWN.left} y={top + 2}>
              {c(row.key)}
            </text>
            <text x={SHOWN.right} y={top + 2} textAnchor="end" fontWeight={600}>
              {row.ms === null ? "–" : `${formatNumber(row.ms, 0, locale)} ms`}
            </text>
            <line x1={middle} y1={line - 6} x2={middle} y2={line + 6} stroke="currentColor" />
            <line x1={SHOWN.left} y1={line} x2={SHOWN.right} y2={line} stroke="currentColor" strokeOpacity={0.18} />
            {row.ms !== null && (
              <g data-testid={`row-${row.key}`}>
                <line x1={middle} y1={line} x2={x(row.ms)} y2={line} stroke={hue(row.hue)} strokeWidth={5} />
                <circle cx={x(row.ms)} cy={line} r={5} fill={hue(row.hue)} />
              </g>
            )}
          </g>
        );
      })}
      <g className="fill-current" fontSize={10}>
        {[-reach, -reach / 2, 0, reach / 2, reach].map((ms) => (
          <text key={ms} x={x(ms)} y={SHOWN.foot} textAnchor="middle">
            {formatNumber(ms, 0, locale)}
          </text>
        ))}
        <text x={SHOWN.left - 12} y={SHOWN.foot + 20}>
          {`← ${c("back")}`}
        </text>
        <text x={SHOWN.right + 12} y={SHOWN.foot + 20} textAnchor="end">
          {`${c("ahead")} →`}
        </text>
      </g>
    </svg>
  );
}

const TRICK = { width: 400, height: 196, first: 176, apart: 62, head: 22, top: 52, row: 36 };
/** Less than this counts as level, ms: the ring that stopped was seen a single millisecond off. */
const LEVEL_MS = 2;

/** Where a bar was seen: ahead, level or back. */
const side = (ms: number) => (Math.abs(ms) < LEVEL_MS ? 0 : Math.sign(ms));

/** An arrow ahead, a dot for level, an arrow back. */
function Mark({ x, y, way }: { x: number; y: number; way: number }) {
  if (way === 0) return <circle cx={x} cy={y} r={4} fill="currentColor" />;
  return (
    <path
      d={`M${x - 11 * way},${y} H${x + 11 * way} M${x + 5 * way},${y - 5} L${x + 11 * way},${y} L${x + 5 * way},${y + 5}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

/** What was seen for each of the four bars, and under it what each explanation expects: a frame marks a miss. */
export function TrickView({ start }: { start: Pass }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const x = (i: number) => TRICK.first + i * TRICK.apart;
  // The one that only starts is given in a drawing alone: "essentially unchanged" from the one that goes on.
  const seen = (after: After) => side(measuredMs(after) ?? measuredMs("on") ?? 0);
  const expected = (after: After) => figures({ ...start, after, change_ms: 0 }).expected;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.flashlag.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g className="fill-current" fontSize={10.5}>
        {AFTERS.map((after, i) => (
          <text key={after} x={x(i)} y={TRICK.head} textAnchor="middle">
            {t(`experiments.flashlag.trick.${after}`)}
          </text>
        ))}
        {(["seen", ...EXPLANATIONS] as const).map((row, k) => {
          const y = TRICK.top + k * TRICK.row;
          return (
            <g key={row}>
              <text x={12} y={y + 4} fontSize={11} fontWeight={row === "seen" ? 600 : undefined}>
                {t(`experiments.flashlag.trick.${row}`)}
              </text>
              {AFTERS.map((after, i) => {
                const way = row === "seen" ? seen(after) : side(expected(after)[row]);
                return (
                  <g key={after}>
                    {way !== seen(after) && (
                      <rect
                        x={x(i) - 21}
                        y={y - 13}
                        width={42}
                        height={26}
                        rx={4}
                        fill="none"
                        stroke={hue(FOUND_HUE)}
                        strokeWidth={2}
                        data-testid="miss"
                      />
                    )}
                    <Mark x={x(i)} y={y} way={way} />
                  </g>
                );
              })}
            </g>
          );
        })}
        <line x1={12} y1={70} x2={388} y2={70} stroke="currentColor" strokeOpacity={0.3} />
      </g>
    </svg>
  );
}
