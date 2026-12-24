/**
 * The drawings of the two lights that are one movement: `SceneView` (the two spots in the
 * dark and the cross to look at), `StrengthChart` (how strongly the model's cell answers at
 * every delay, the stretch in which movement is seen, Wertheimer's three intervals and what
 * the reader saw) and `TrickView` (the cell's two halves for three delays).
 *
 * Apart from `phi-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `phi-sections.tsx` the text below it. Every number drawn
 * is the port's (`simulate/phi.ts`).
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { WERTHEIMER_MS, figures, halves, signalMs, type FlashFigures, type Flashes, type Seen } from "./simulate/phi";
import { STAGE, VIEW_FRAME } from "./stage";

const MOVES_HUE = 0;
const BACK_HUE = 1;

/** The scene: a dark room, in its own colours in light and dark. A spot is small on purpose:
 * both together cover less than a sixtieth of the picture. */
const SCENE = { width: 400, height: 180, y: 74, r: 13, cross: 138 };
const ROOM = { ground: "#0e131b", ring: "#4b5666", light: "#ffe39a", cross: "#8b97a8" };

/**
 * The two lights `apart` percent of the picture's width from each other. The rings that show
 * where they are stand only while nothing runs (or in the preview): a mark that stays at both
 * places would spoil the jump.
 */
export function SceneView({
  apart,
  left,
  right,
  rings,
}: {
  apart: number;
  left: boolean;
  right: boolean;
  rings: boolean;
}) {
  const { t } = useTranslation();
  const middle = SCENE.width / 2;
  const half = (SCENE.width * apart) / 200;
  const spots = [
    { key: "left", x: middle - half, on: left },
    { key: "right", x: middle + half, on: right },
  ];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.phi.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <rect width={SCENE.width} height={SCENE.height} rx={8} fill={ROOM.ground} />
      {rings &&
        spots.map((spot) => (
          <circle
            key={spot.key}
            cx={spot.x}
            cy={SCENE.y}
            r={SCENE.r}
            fill="none"
            stroke={ROOM.ring}
            strokeWidth={1.5}
          />
        ))}
      {spots
        .filter((spot) => spot.on)
        .map((spot) => (
          <circle
            key={spot.key}
            cx={spot.x}
            cy={SCENE.y}
            r={SCENE.r}
            fill={ROOM.light}
            data-testid={`light-${spot.key}`}
          />
        ))}
      <path
        d={`M${middle - 5},${SCENE.cross} h10 M${middle},${SCENE.cross - 5} v10`}
        stroke={ROOM.cross}
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** What the reader saw at one delay. */
export interface Sight {
  delay_ms: number;
  seen: Seen;
}

/** The mark of an answer: a filled spot for both at once, an arrow for movement, a ring for one after the other. */
export function SightMark({ seen, x, y }: { seen: Seen; x: number; y: number }) {
  if (seen === "moves") {
    return (
      <path
        d={`M${x - 4.5},${y} h9 m-3.5,-3.5 l3.5,3.5 l-3.5,3.5`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  return (
    <circle
      cx={x}
      cy={y}
      r={3.6}
      fill={seen === "together" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.6}
    />
  );
}

const CHART = { width: 400, height: 236, left: 44, right: 388, top: 64, foot: 192, sights: 50 };
const POINTS = 200;
const LEGEND = { columns: [44, 226], rows: [14, 31] };

/** The chart's four words with their marks, two by two. */
function Legend() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const [a, b] = LEGEND.columns;
  const [first, second] = LEGEND.rows;
  const word = (key: string, x: number, y: number) => (
    <text x={x + 20} y={y} fontSize={11}>
      {t(`experiments.phi.chart.${key}`)}
    </text>
  );
  return (
    <g className="fill-current">
      <line x1={a} y1={first - 4} x2={a + 14} y2={first - 4} stroke={hue(MOVES_HUE)} strokeWidth={2.4} />
      {word("model", a, first)}
      <rect x={b} y={first - 9} width={14} height={10} fill={hue(MOVES_HUE)} fillOpacity={0.25} />
      {word("window", b, first)}
      <line
        x1={a + 7}
        y1={second - 11}
        x2={a + 7}
        y2={second + 2}
        stroke="currentColor"
        strokeWidth={1.4}
        strokeDasharray="3 3"
      />
      {word("wertheimer", a, second)}
      <SightMark seen="moves" x={b + 7} y={second - 4} />
      {word("own", b, second)}
    </g>
  );
}

/** How strongly the cell answers over the delay, up to `longest` ms. */
export function StrengthChart({
  flashes,
  shown,
  longest,
  sights,
}: {
  flashes: Flashes;
  shown: FlashFigures;
  longest: number;
  sights: readonly Sight[];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const x = (ms: number) => CHART.left + (Math.min(ms, longest) / longest) * (CHART.right - CHART.left);
  const y = (share: number) => CHART.foot - share * (CHART.foot - CHART.top);
  const most = signalMs(flashes, shown.best_ms);
  const points = Array.from({ length: POINTS + 1 }, (_, i) => {
    const ms = (longest * i) / POINTS;
    return `${x(ms).toFixed(1)},${y(signalMs(flashes, ms) / most).toFixed(1)}`;
  }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.phi.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <Legend />
      <rect
        x={x(shown.from_ms)}
        y={CHART.top}
        width={Math.max(0, x(shown.until_ms) - x(shown.from_ms))}
        height={CHART.foot - CHART.top}
        fill={hue(MOVES_HUE)}
        fillOpacity={0.18}
        data-testid="window"
      />
      <g className="fill-current" fontSize={10}>
        {[0, 0.5, 1].map((share) => (
          <g key={share}>
            <line
              x1={CHART.left}
              y1={y(share)}
              x2={CHART.right}
              y2={y(share)}
              stroke="currentColor"
              strokeOpacity={share ? 0.18 : 1}
            />
            <text x={CHART.left - 6} y={y(share) + 3.5} textAnchor="end">
              {`${formatNumber(100 * share, 0, locale)} %`}
            </text>
          </g>
        ))}
        {[0, 100, 200, 300, 400]
          .filter((ms) => ms <= longest)
          .map((ms) => (
            <text key={ms} x={x(ms)} y={CHART.foot + 15} textAnchor="middle">
              {formatNumber(ms, 0, locale)}
            </text>
          ))}
        <text x={CHART.right} y={CHART.foot + 33} textAnchor="end">
          {t("experiments.phi.chart.axis")}
        </text>
      </g>
      {WERTHEIMER_MS.map((ms) => (
        <line
          key={ms}
          x1={x(ms)}
          y1={CHART.top}
          x2={x(ms)}
          y2={CHART.foot}
          stroke="currentColor"
          strokeWidth={1.4}
          strokeDasharray="3 3"
          data-testid="wertheimer"
        />
      ))}
      <polyline points={points} fill="none" stroke={hue(MOVES_HUE)} strokeWidth={2.4} strokeLinejoin="round" />
      <circle
        cx={x(flashes.delay_ms)}
        cy={y(shown.strength)}
        r={5}
        fill={hue(MOVES_HUE)}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      {sights.map((sight) => (
        <g key={sight.delay_ms} data-testid="sight">
          <SightMark seen={sight.seen} x={x(sight.delay_ms)} y={CHART.sights} />
        </g>
      ))}
    </svg>
  );
}

/** The trick's three delays, ms, and its columns: where each begins, how wide, how much time it shows. */
const DELAYS = [0, 80, 300] as const;
const TRICK = { width: 400, height: 226, lefts: [18, 146, 274], wide: 108, span_ms: 540, middle: 134, reach: 46 };

/** One delay: the two flashes as bars, under them the cell's half for "left, then right" upwards, the other downwards. */
function Halves({ left, flashes, most }: { left: number; flashes: Flashes; most: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shown = figures(flashes);
  const centre = left + TRICK.wide / 2;
  const x = (ms: number) => left + (ms / TRICK.span_ms) * TRICK.wide;
  const area = (key: "there" | "back") => {
    const side = key === "there" ? -1 : 1;
    const line = Array.from({ length: 91 }, (_, i) => {
      const ms = (TRICK.span_ms * i) / 90;
      const high = (halves(flashes, ms)[key] / most) * TRICK.reach;
      return `L${x(ms).toFixed(1)},${(TRICK.middle + side * high).toFixed(1)}`;
    }).join(" ");
    return `M${left},${TRICK.middle} ${line} L${left + TRICK.wide},${TRICK.middle} Z`;
  };
  return (
    <g className="fill-current">
      <text x={centre} y={18} fontSize={12} textAnchor="middle">
        {`${formatNumber(flashes.delay_ms, 0, locale)} ms`}
      </text>
      <text x={centre} y={35} fontSize={11} fontWeight={600} textAnchor="middle">
        {t(`experiments.phi.trick.${shown.seen}`)}
      </text>
      {[0, flashes.delay_ms].map((from, i) => (
        <rect
          key={i}
          x={x(from)}
          y={48 + 13 * i}
          width={x(flashes.flash_ms) - x(0)}
          height={9}
          rx={2}
          stroke="currentColor"
          strokeWidth={0.8}
          fill={ROOM.light}
        />
      ))}
      <path d={area("there")} fill={hue(MOVES_HUE)} />
      <path d={area("back")} fill={hue(BACK_HUE)} />
      <line x1={left} y1={TRICK.middle} x2={left + TRICK.wide} y2={TRICK.middle} stroke="currentColor" />
      <text x={centre} y={194} fontSize={12} textAnchor="middle">
        {`${formatNumber(100 * shown.strength, 0, locale)} %`}
      </text>
    </g>
  );
}

/** The trick, for the page's own flashes and memory, whatever the sliders say: the words name its three delays. */
export function TrickView({ start }: { start: Flashes }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const peak = { ...start, delay_ms: DELAYS[1] };
  const most = Math.max(...Array.from({ length: 109 }, (_, i) => halves(peak, 5 * i).there));
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.phi.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {DELAYS.map((delay_ms, i) => (
        <Halves key={delay_ms} left={TRICK.lefts[i]} flashes={{ ...start, delay_ms }} most={most} />
      ))}
      {(["there", "back"] as const).map((key, i) => (
        <g key={key} className="fill-current">
          <rect x={18 + 190 * i} y={207} width={10} height={10} rx={2} fill={hue(i ? BACK_HUE : MOVES_HUE)} />
          <text x={33 + 190 * i} y={216} fontSize={11}>
            {t(`experiments.phi.trick.${key}`)}
          </text>
        </g>
      ))}
    </svg>
  );
}
