/**
 * The drawings of the page of the names out of a hat: `DrawView`, `OwnChart` with its `OwnKey`, and `GuestsChart`.
 *
 * Apart from `wrongpresent-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `wrongpresent-sections.tsx` the text below it. Every number drawn is the port's (`simulate/wrongpresent.ts`).
 */

import { useId, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { chances, MANY } from "./simulate/wrongpresent";
import { STAGE, VIEW_FRAME } from "./stage";

const HUE = { chance: 0, own: 1 } as const;
/** The slips' paper and ink: the same in light and dark. */
const PAPER = { slip: "#fefce8", own: "#fecaca", ink: "#1c1917" };

/** The room all guests share, whatever their number, so that nothing on the page moves with it. */
const ROOM = { width: 380, height: 250, pad: 5 };
/** A guest with the slip below, in the drawing's units at the smallest; and how much larger a few guests are drawn at most. */
const TILE = { width: 37, height: 40, largest: 2.2 };
/** Up to so many guests have their numbers in the drawing; more of them are dots. */
const NUMBERED = 60;

/** The rows and columns in which so many guests fill the room, and the middle of each one's place. */
function placesOf(guests: number) {
  const width = ROOM.width - 2 * ROOM.pad;
  const height = ROOM.height - 2 * ROOM.pad;
  const columns = Math.ceil(Math.sqrt((guests * width) / height));
  const rows = Math.ceil(guests / columns);
  const cell = { width: width / columns, height: height / rows };
  const at = (i: number): [number, number] => [
    ROOM.pad + ((i % columns) + 0.5) * cell.width,
    ROOM.pad + (Math.floor(i / columns) + 0.5) * cell.height,
  ];
  return { columns, cell, at };
}

interface DrawProps {
  /** The name each guest draws, and how many of them have drawn by now. */
  names: readonly number[];
  drawn: number;
}

/** Guests with their numbers, each with the slip drawn below. */
function Numbered({ names, drawn }: DrawProps) {
  const hue = useChartHue();
  const { cell, at } = placesOf(names.length);
  const scale = Math.min(TILE.largest, cell.width / TILE.width, cell.height / TILE.height);
  return names.map((name, i) => {
    const [x, y] = at(i);
    const has = i < drawn;
    const self = has && name === i + 1;
    return (
      <g
        key={i}
        transform={`translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${scale.toFixed(3)})`}
        textAnchor="middle"
      >
        {self && (
          <rect x={-17} y={-18.6} width={34} height={37.2} rx={4} fill="none" stroke={hue(HUE.own)} strokeWidth={2.2} />
        )}
        <circle cy={-8.4} r={8.2} fill="currentColor" fillOpacity={0.14} stroke="currentColor" strokeWidth={0.7} />
        <text y={-4.6} fontSize={10.8} fill="var(--text-primary)">
          {String(i + 1)}
        </text>
        <rect
          x={-12}
          y={1.8}
          width={24}
          height={14}
          rx={1.5}
          fill={has ? (self ? PAPER.own : PAPER.slip) : "none"}
          stroke="currentColor"
          strokeWidth={0.7}
          strokeDasharray={has ? undefined : "2 2"}
        />
        {has && (
          <text y={13} fontSize={11.5} fontWeight={700} fill={PAPER.ink}>
            {String(name)}
          </text>
        )}
      </g>
    );
  });
}

/** Many guests as dots: grey before they draw, coloured after; those with their own name large. */
function Dotted({ names, drawn }: DrawProps) {
  const hue = useChartHue();
  const clip = useId();
  const guests = names.length;
  const { columns, cell, at } = useMemo(() => placesOf(guests), [guests]);
  const dot = Math.min(10, 0.6 * Math.min(cell.width, cell.height));
  // Ten thousand dots are two paths, not ten thousand elements; a clip of whole rows and the row begun uncovers the drawn ones.
  const dots = useMemo(
    () =>
      Array.from({ length: guests }, (_, i) => {
        const [x, y] = at(i);
        return `M${x.toFixed(2)},${y.toFixed(2)}h0`;
      }).join(""),
    [guests, at],
  );
  const whole = Math.floor(drawn / columns);
  const pen = { d: dots, strokeWidth: dot, strokeLinecap: "round", fill: "none" } as const;
  return (
    <>
      <clipPath id={clip}>
        <rect x={0} y={0} width={ROOM.width} height={ROOM.pad + whole * cell.height} />
        <rect
          x={0}
          y={ROOM.pad + whole * cell.height}
          width={ROOM.pad + (drawn % columns) * cell.width}
          height={cell.height}
        />
      </clipPath>
      <path {...pen} stroke="currentColor" strokeOpacity={0.3} />
      <path {...pen} stroke={hue(HUE.chance)} clipPath={`url(#${clip})`} />
      {names.map((name, i) => {
        if (name !== i + 1 || i >= drawn) return null;
        const [x, y] = at(i);
        return (
          <circle
            key={name}
            cx={x}
            cy={y}
            r={dot / 2 + 3.5}
            fill={hue(HUE.own)}
            stroke="var(--text-primary)"
            strokeWidth={1.5}
          />
        );
      })}
    </>
  );
}

/** The guests and the names they have drawn. */
export function DrawView(props: DrawProps) {
  const { t } = useTranslation();
  return (
    <svg
      viewBox={`0 0 ${ROOM.width} ${ROOM.height}`}
      role="img"
      aria-label={t("experiments.wrongpresent.view_draw")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {props.names.length <= NUMBERED ? <Numbered {...props} /> : <Dotted {...props} />}
    </svg>
  );
}

/** Whether the guests are drawn with their numbers: the caption says what stands there. */
export const isNumbered = (guests: number) => guests <= NUMBERED;

/** The bars' frame, in its own units. */
const BARS = { width: 380, height: 212, left: 46, right: 372, top: 12, base: 150 };

/** The next full ten above the chart's highest value. */
const ceiling = (values: number[]) => Math.min(100, 10 * Math.ceil(Math.max(...values) / 10 + 1e-9));

/** How likely every number of own names is, %, as bars; the draws made on the page as diamonds. */
export function OwnChart({ guests, played }: { guests: number; played: readonly number[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base } = BARS;
  const likely = useMemo(() => chances(guests), [guests]);
  const rounds = played.reduce((sum, count) => sum + count, 0);
  const shares = rounds > 0 ? played.map((count) => (100 * count) / rounds) : [];
  const full = ceiling([...likely, ...shares]);
  const step = (right - left) / likely.length;
  const x = (k: number) => left + (k + 0.5) * step;
  const y = (percent: number) => base - (percent / full) * (base - top);
  const percent = (value: number, digits: number) => `${formatNumber(value, digits, locale)}\u00a0%`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.wrongpresent.view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      {[0, full / 2, full].map((value) => (
        <text key={value} x={left - 6} y={y(value) + 4} fontSize={11.5} textAnchor="end" className="fill-current">
          {percent(value, 0)}
        </text>
      ))}
      {likely.map((value, k) => (
        <g key={k} textAnchor="middle" className="fill-current">
          <rect
            x={x(k) - step * 0.32}
            y={y(value)}
            width={step * 0.64}
            height={base - y(value)}
            fill={hue(HUE.chance)}
          />
          <text x={x(k)} y={base + 17} fontSize={13} fontWeight={700}>
            {k === MANY ? `≥\u00a0${MANY}` : String(k)}
          </text>
          <text x={x(k)} y={base + 33} fontSize={11}>
            {percent(value, 1)}
          </text>
        </g>
      ))}
      {shares.map((share, k) => (
        <path
          key={k}
          d={`M${x(k)},${y(share) - 6}l6,6l-6,6l-6,-6z`}
          fill={hue(HUE.own)}
          stroke="var(--text-primary)"
          strokeWidth={1.2}
        />
      ))}
      <text x={right} y={height - 8} fontSize={11.5} textAnchor="end" className="fill-current">
        {t("experiments.wrongpresent.chart.axis")}
      </text>
    </svg>
  );
}

/** What the chart's marks mean. */
export function OwnKey() {
  const { t } = useTranslation();
  const hue = useChartHue();
  return (
    <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-caption text-muted">
      <li className="flex items-center gap-1.5">
        <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden="true" data-no-dock>
          <rect x={4} y={2} width={8} height={12} fill={hue(HUE.chance)} />
        </svg>
        {t("experiments.wrongpresent.chart.chance")}
      </li>
      <li className="flex items-center gap-1.5">
        <svg viewBox="0 0 16 16" className="size-4 shrink-0" aria-hidden="true" data-no-dock>
          <path d="M8,2l6,6l-6,6l-6,-6z" fill={hue(HUE.own)} stroke="var(--text-primary)" strokeWidth={1.2} />
        </svg>
        {t("experiments.wrongpresent.chart.played")}
      </li>
    </ul>
  );
}

/** The second chart's frame, the percent at its foot and top, and the last number of guests. */
const LINE = { width: 380, height: 226, left: 52, right: 366, top: 12, base: 180, low: 30, high: 52, last: 12 };
/** Where the first points' figures stand beside them: the later ones lie on the line to which they run. */
const NOTES: Readonly<Record<number, readonly [number, number]>> = { 2: [27, 4], 3: [0, 17], 4: [0, -9], 5: [0, 17] };

/** The chance that nobody draws the own name against the number of guests, from two on: it swings and stands still. */
export function GuestsChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { width, height, left, right, top, base, low, high, last } = LINE;
  const x = (guests: number) => left + ((guests - 1.5) / (last - 1)) * (right - left);
  const y = (percent: number) => base - ((percent - low) / (high - low)) * (base - top);
  const points = Array.from({ length: last - 1 }, (_, i) => ({ guests: i + 2, percent: chances(i + 2)[0] }));
  const limit = 100 / Math.E;
  const percent = (value: number, digits: number) => `${formatNumber(value, digits, locale)}\u00a0%`;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      data-no-dock
      aria-label={t("experiments.wrongpresent.view_guests")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={left} y1={base} x2={right} y2={base} stroke="currentColor" />
      <line x1={left} y1={top} x2={left} y2={base} stroke="currentColor" />
      <line x1={left} y1={y(limit)} x2={right} y2={y(limit)} stroke="currentColor" strokeDasharray="4 4" />
      {[low, limit, 50].map((value) => (
        <text key={value} x={left - 6} y={y(value) + 4} fontSize={11.5} textAnchor="end" className="fill-current">
          {percent(value, value === limit ? 1 : 0)}
        </text>
      ))}
      <polyline
        points={points.map((p) => `${x(p.guests).toFixed(2)},${y(p.percent).toFixed(2)}`).join(" ")}
        fill="none"
        stroke={hue(HUE.chance)}
        strokeWidth={2}
      />
      {points.map(({ guests, percent: value }) => {
        const note = NOTES[guests];
        return (
          <g key={guests} textAnchor="middle" className="fill-current">
            <circle cx={x(guests)} cy={y(value)} r={4} fill={hue(HUE.chance)} />
            {note && (
              <text x={x(guests) + note[0]} y={y(value) + note[1]} fontSize={11.5}>
                {percent(value, 1)}
              </text>
            )}
            <text x={x(guests)} y={base + 17} fontSize={12}>
              {String(guests)}
            </text>
          </g>
        );
      })}
      <text x={right} y={height - 8} fontSize={11.5} textAnchor="end" className="fill-current">
        {t("experiments.wrongpresent.guests.axis")}
      </text>
    </svg>
  );
}
