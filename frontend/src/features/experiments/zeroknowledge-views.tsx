/**
 * The drawings of the page on proving without telling: `MapView` (the covered map), `NotesView` (what the visitor has seen so far),
 * `ChanceChart` with its `ChanceKey`, and `TapesView` (a recording and one made up).
 *
 * Apart from `zeroknowledge-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and the
 * play, `zeroknowledge-sections.tsx` the text below it. The maps and every number drawn are the port's
 * (`simulate/zeroknowledge.ts`). A colour never stands alone: each has a shape of its own, for eyes that mix colours up.
 */

import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { borders, MAPS, type MapName, type ProofFigures, type TapeRound } from "./simulate/zeroknowledge";
import { STAGE, VIEW_FRAME } from "./stage";

/** The three colours by the palette's index: easy to tell apart. */
const POT = [1, 5, 6] as const;
const HUE = { map: 0, half: 1 } as const;
/** The shapes' ink on the colours: the same in light and dark. */
const INK = { fill: "#ffffff", line: "#1c1917" };
const SHEET = { width: 380, height: 250 };
/** A tap this far from the nearest border, in the drawing's units, still means it. */
const REACH = 45;

type Point = [x: number, y: number];

function usePot(): (colour: number) => string {
  const hue = useChartHue();
  return (colour) => hue(POT[colour - 1]);
}

const cornersOf = (outline: string): Point[] =>
  outline.split(" ").map((corner): Point => {
    const [x, y] = corner.split(",").map(Number);
    return [x, y];
  });

/** A country's middle: the centroid of its outline. */
function middleOf(outline: string): Point {
  const corners = cornersOf(outline);
  let [area, x, y] = [0, 0, 0];
  corners.forEach(([bx, by], k) => {
    const [ax, ay] = corners.at(k - 1)!;
    const cross = ax * by - bx * ay;
    area += cross;
    x += (ax + bx) * cross;
    y += (ay + by) * cross;
  });
  return [x / (3 * area), y / (3 * area)];
}

/** The side two neighbours share: the two corners both outlines have. */
function sideOf(map: MapName, [a, b]: readonly [number, number]): [Point, Point] {
  const others = MAPS[map][b].split(" ");
  const shared = MAPS[map][a].split(" ").filter((corner) => others.includes(corner));
  const [from, to] = cornersOf(shared.join(" "));
  return [from, to];
}

/** How far a point lies from a side. */
function distance([x, y]: Point, [[ax, ay], [bx, by]]: [Point, Point]): number {
  const [dx, dy] = [bx - ax, by - ay];
  const along = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - ax - along * dx, y - ay - along * dy);
}

/** The colour's shape: a disc, a square, a triangle. */
function Mark({ colour, x, y, r }: { colour: number; x: number; y: number; r: number }) {
  const ink = { fill: INK.fill, stroke: INK.line, strokeWidth: 1.4 };
  if (colour === 1) return <circle cx={x} cy={y} r={r} {...ink} />;
  if (colour === 2) return <rect x={x - 0.9 * r} y={y - 0.9 * r} width={1.8 * r} height={1.8 * r} {...ink} />;
  return <path d={`M${x} ${y - 1.1 * r}l${1.1 * r} ${2 * r}h${-2.2 * r}z`} {...ink} />;
}

interface MapViewProps {
  map: MapName;
  /** What lies under the caps in this round. */
  colours: readonly number[];
  /** The border whose two caps are lifted, or -1. */
  asked: number;
  /** All caps lifted: the exhibit's own look behind the scenes. */
  peek?: boolean;
  onAsk?: (border: number) => void;
}

/** The map: grey and with a question mark what is covered; the border asked for thick, red where both sides are alike. */
export function MapView({ map, colours, asked, peek = false, onAsk }: MapViewProps) {
  const { t } = useTranslation();
  const pot = usePot();
  const net = borders(map);
  const lifted = net[asked] ?? [];
  const shows = (country: number) => peek || lifted.includes(country);

  const tap = (e: MouseEvent<SVGSVGElement>) => {
    const p = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (!p) return;
    const far = net.map((pair) => distance([p[0], p[1]], sideOf(map, pair)));
    const nearest = far.indexOf(Math.min(...far));
    if (far[nearest] <= REACH) onAsk?.(nearest);
  };

  return (
    <svg
      viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}
      role="img"
      aria-label={t("experiments.zeroknowledge.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onAsk ? "cursor-pointer" : ""}`}
      onClick={onAsk && tap}
    >
      {MAPS[map].map((outline, country) => (
        <polygon
          key={outline}
          points={outline}
          fill={shows(country) ? pot(colours[country]) : "currentColor"}
          fillOpacity={shows(country) ? 1 : 0.22}
          stroke="var(--text-primary)"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      ))}
      {net.map((pair, k) => {
        const alike = colours[pair[0]] === colours[pair[1]] && (peek || k === asked);
        if (k !== asked && !alike) return null;
        const [[ax, ay], [bx, by]] = sideOf(map, pair);
        return (
          <path
            key={pair.join(" ")}
            d={`M${ax} ${ay}L${bx} ${by}`}
            stroke={alike ? undefined : "var(--text-primary)"}
            className={alike ? "stroke-current text-danger" : undefined}
            strokeWidth={6}
            strokeLinecap="round"
          />
        );
      })}
      {MAPS[map].map((outline, country) => {
        const [x, y] = middleOf(outline);
        return shows(country) ? (
          <Mark key={outline} colour={colours[country]} x={x} y={y} r={8} />
        ) : (
          <text
            key={outline}
            x={x}
            y={y + 6}
            fontSize={17}
            fontWeight={600}
            textAnchor="middle"
            fill="var(--text-primary)"
          >
            ?
          </text>
        );
      })}
    </svg>
  );
}

/** A bar of the notes, in the map's units. */
const BAR = { width: 9, gap: 3, tall: 30 };
const COLOURS = [1, 2, 3] as const;

/** The visitor's notes on the map: how often each colour turned up in each country; without the swap, the colour itself. */
export function NotesView({ map, seen, known }: { map: MapName; seen: number[][]; known: boolean }) {
  const { t } = useTranslation();
  const pot = usePot();
  const most = Math.max(1, ...seen.flat());
  return (
    <svg
      viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}
      role="img"
      aria-label={t("experiments.zeroknowledge.view_notes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {MAPS[map].map((outline, country) => {
        const [x, y] = middleOf(outline);
        const notes = seen[country];
        const colour = known ? notes.findIndex((count) => count > 0) + 1 : 0;
        const left = x - (3 * BAR.width + 2 * BAR.gap) / 2;
        const foot = y + BAR.tall / 2;
        return (
          <g key={outline}>
            <polygon
              points={outline}
              fill={colour ? pot(colour) : "var(--bg-surface)"}
              stroke="var(--text-primary)"
              strokeWidth={1.2}
              strokeLinejoin="round"
            />
            {colour > 0 && <Mark colour={colour} x={x} y={y} r={8} />}
            {!known && (
              <>
                {COLOURS.map((one, k) => {
                  const tall = (notes[k] / most) * BAR.tall;
                  return (
                    <rect
                      key={one}
                      x={left + k * (BAR.width + BAR.gap)}
                      y={foot - tall}
                      width={BAR.width}
                      height={tall}
                      fill={pot(one)}
                    />
                  );
                })}
                <path d={`M${left - 2} ${foot}h${3 * BAR.width + 2 * BAR.gap + 4}`} stroke="currentColor" />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** The chart's frame, in its own units. */
const CHART = { width: 380, height: 204, left: 50, right: 362, top: 14, base: 158 };
const STEPS = 90;

/** A cheat's chance to pass so many rounds: on this map, and where every second question finds the cheat. */
export function ChanceChart({ shown }: { shown: ProofFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base } = CHART;
  const end = Math.max(shown.rounds, 20 * Math.ceil((1.2 * shown.needed) / 20));
  const x = (rounds: number) => left + (rounds / end) * (right - left);
  const y = (percent: number) => base - (percent / 100) * (base - top);
  const curve = (passes: number) =>
    Array.from({ length: STEPS + 1 }, (_, k) => {
      const rounds = (k / STEPS) * end;
      return `${x(rounds).toFixed(1)},${y(100 * passes ** rounds).toFixed(1)}`;
    }).join(" ");
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.zeroknowledge.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <path d={`M${left} ${top}V${base}H${right}`} fill="none" stroke="currentColor" />
      {[0, 50, 100].map((percent) => (
        <text key={percent} x={left - 6} y={y(percent) + 4} fontSize={11} textAnchor="end" className="fill-current">
          {`${formatNumber(percent, 0, locale)}\u00a0%`}
        </text>
      ))}
      {[0, end / 2, end].map((rounds) => (
        <text key={rounds} x={x(rounds)} y={base + 17} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(rounds, 0, locale)}
        </text>
      ))}
      <text x={right} y={height - 8} fontSize={11} textAnchor="end" className="fill-current">
        {t("experiments.zeroknowledge.chart.axis")}
      </text>
      <path d={`M${x(shown.needed)} ${top}V${base}`} stroke="var(--text-primary)" strokeDasharray="4 4" />
      <polyline points={curve(0.5)} fill="none" stroke={hue(HUE.half)} strokeWidth={2} strokeDasharray="7 3" />
      <polyline points={curve(1 - 1 / shown.borders)} fill="none" stroke={hue(HUE.map)} strokeWidth={2.6} />
      <circle
        cx={x(shown.rounds)}
        cy={y(shown.cheat_percent)}
        r={5}
        fill="var(--text-primary)"
        stroke="var(--bg-surface)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

const LINES = ["map", "half", "enough", "now"] as const;

/** What the chart's marks mean. */
export function ChanceKey() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      {LINES.map((kind) => (
        <li key={kind} className="flex items-center gap-1.5">
          <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden="true" data-no-dock>
            {kind === "map" && <path d="M1 8H15" stroke={hue(HUE.map)} strokeWidth={3} />}
            {kind === "half" && <path d="M1 8H15" stroke={hue(HUE.half)} strokeWidth={2.5} strokeDasharray="6 2" />}
            {kind === "enough" && <path d="M8 1V15" stroke="var(--text-primary)" strokeDasharray="3 2" />}
            {kind === "now" && <circle cx={8} cy={8} r={4.5} fill="var(--text-primary)" />}
          </svg>
          {t(`experiments.zeroknowledge.chart.${kind}`)}
        </li>
      ))}
    </ul>
  );
}

/** The two films' frame: a row each, its name above, the rounds side by side. */
const FILM = { width: 380, row: 84, left: 8, pitch: 46, wide: 40, top: 42, tall: 32 };

/** Two films of rounds, each round with its border's number and the two colours on it. */
export function TapesView({ tapes }: { tapes: readonly { name: string; rounds: readonly TapeRound[] }[] }) {
  const { t } = useTranslation();
  const pot = usePot();
  const { width, row, left, pitch, wide, top, tall } = FILM;
  return (
    <svg
      viewBox={`0 0 ${width} ${row * tapes.length}`}
      role="img"
      aria-label={t("experiments.zeroknowledge.view_tapes")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {tapes.map(({ name, rounds }, k) => (
        <g key={name} transform={`translate(0 ${k * row})`}>
          <text x={left} y={19} fontSize={13} fontWeight={600} fill="var(--text-primary)">
            {name}
          </text>
          {rounds.map(([border, first, second], turn) => {
            const x = left + turn * pitch;
            const middle = top + tall / 2;
            return (
              <g key={turn}>
                <text x={x + wide / 2} y={top - 6} fontSize={11} textAnchor="middle" className="fill-current">
                  {String(border + 1)}
                </text>
                <rect x={x} y={top} width={wide / 2} height={tall} fill={pot(first)} />
                <rect x={x + wide / 2} y={top} width={wide / 2} height={tall} fill={pot(second)} />
                <path d={`M${x + wide / 2} ${top}v${tall}`} stroke="var(--text-primary)" strokeWidth={2} />
                <Mark colour={first} x={x + wide / 4} y={middle} r={5.5} />
                <Mark colour={second} x={x + (3 * wide) / 4} y={middle} r={5.5} />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
