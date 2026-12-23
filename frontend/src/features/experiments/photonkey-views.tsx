/**
 * The drawings of the page of the eavesdropper who gives herself away: `SceneView`, `TableView`,
 * `ErrorChart`, `KeyChart`.
 *
 * Apart from `photonkey-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the
 * page holds the state and the play, `photonkey-sections.tsx` the text below it, and this file
 * the drawings. Every direction, bit and share drawn is the port's (`simulate/photonkey.ts`).
 * A bit of the `+` cross is drawn in one colour, one of the `×` cross in another, and the
 * photon's own direction says the same without colour.
 */

import { memo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { ERROR_LIMIT, keyLeft, SLANT_DEG, spoiled, type Flash } from "./simulate/photonkey";
import { STAGE, VIEW_FRAME } from "./stage";

const PLUS_HUE = 0;
const CROSS_HUE = 1;

/** Which cross a direction belongs to; one in between belongs to neither. */
const hueOf = (deg: number): number | null => (deg % 90 === 0 ? PLUS_HUE : deg % 90 === SLANT_DEG ? CROSS_HUE : null);

/** A direction: a line through its middle with a tip at either end, `deg` from lying. */
function Direction({ x, y, deg, size, colour }: { x: number; y: number; deg: number; size: number; colour: string }) {
  const tip = size * 0.36;
  const ends = [1, -1].map((side) => `M${side * size},0 l${-side * tip},${-tip * 0.7} v${tip * 1.4} Z`).join(" ");
  return (
    <g transform={`translate(${x},${y}) rotate(${-deg})`} fill={colour} stroke={colour}>
      <line x1={-size * 0.8} y1={0} x2={size * 0.8} y2={0} strokeWidth={size / 6} />
      <path d={ends} stroke="none" />
    </g>
  );
}

/** A filter seen along the light: its two axes, `deg` from lying, and the ring that holds them. */
function Cross({ x, y, deg, size, colour }: { x: number; y: number; deg: number; size: number; colour: string }) {
  return (
    <g transform={`translate(${x},${y}) rotate(${-deg})`} stroke={colour} strokeWidth={size / 7}>
      <line x1={-size} y1={0} x2={size} y2={0} />
      <line x1={0} y1={-size} x2={0} y2={size} />
    </g>
  );
}

/** The scene in its own units: the three stations, the light's height, the boxes' room under it. */
const SCENE = { width: 560, height: 290, light: 92, ring: 34, at: [78, 280, 482], boxes: 215, room: 62 } as const;

/** Where the photon is once it has gone `share` of its way, and whether the listener is behind it. */
const photonX = (share: number) => SCENE.at[0] + share * (SCENE.at[2] - SCENE.at[0]);

interface Station {
  x: number;
  name: string;
  /** The filter's angle, `null` for the listener who let the flash pass. */
  deg: number | null;
  /** The direction at this station and its bit, once the photon has come by. */
  answer: { deg: number; bit: number } | null;
}

function StationView({ station }: { station: Station }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { x, name, deg, answer } = station;
  const colour = (of: number) => {
    const index = hueOf(of);
    return index === null ? "currentColor" : hue(index);
  };
  return (
    <g>
      <text x={x} y={28} fontSize={18} textAnchor="middle" className="fill-current font-medium">
        {name}
      </text>
      <circle
        cx={x}
        cy={SCENE.light}
        r={SCENE.ring}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeOpacity={0.7}
        strokeWidth={2}
        strokeDasharray={deg === null ? "5 5" : undefined}
      />
      {deg !== null && (
        <g opacity={answer ? 0.35 : 0.9}>
          <Cross x={x} y={SCENE.light} deg={deg} size={24} colour={colour(deg)} />
        </g>
      )}
      {answer && deg !== null && (
        <Direction x={x} y={SCENE.light} deg={answer.deg} size={26} colour={colour(answer.deg)} />
      )}
      <text x={x} y={SCENE.light + 62} fontSize={18} textAnchor="middle" className="fill-current">
        {deg === null
          ? t("experiments.photonkey.scene.passes")
          : answer && t("experiments.photonkey.scene.bit", { bit: answer.bit })}
      </text>
    </g>
  );
}

/** The bits compared aloud, a box for each: empty until it is told, a tick if both have the same,
 *  a cross on red if not. */
function Boxes({ told, places }: { told: readonly Flash[]; places: number }) {
  const [columns, pitch] = places <= 20 ? [20, 27] : [27, 20];
  const size = pitch - 5;
  const left = (SCENE.width - columns * pitch + 5) / 2;
  const top = SCENE.boxes + (SCENE.room - Math.ceil(places / columns) * pitch) / 2;
  return (
    <>
      {Array.from({ length: places }, (_, i) => {
        const x = left + (i % columns) * pitch;
        const y = top + Math.floor(i / columns) * pitch;
        const flash = told.at(i);
        const said = i < told.length ? flash : undefined;
        const c = [x + size / 2, y + size / 2];
        const r = size * 0.28;
        return (
          <g key={i} className={said?.wrong ? "text-danger" : undefined}>
            <rect
              x={x}
              y={y}
              width={size}
              height={size}
              rx={3}
              fill={said?.wrong ? "currentColor" : "none"}
              fillOpacity={0.25}
              stroke="currentColor"
              strokeOpacity={said ? 1 : 0.35}
            />
            {said && (
              <path
                d={
                  said.wrong
                    ? `M${c[0] - r},${c[1] - r} l${2 * r},${2 * r} M${c[0] + r},${c[1] - r} l${-2 * r},${2 * r}`
                    : `M${c[0] - r},${c[1]} l${r * 0.8},${r * 0.9} l${r * 1.3},${-r * 1.9}`
                }
                fill="none"
                stroke="currentColor"
                strokeWidth={size / 9}
              />
            )}
          </g>
        );
      })}
    </>
  );
}

/** What became of the flash, in words: which line of the catalogue. */
function verdictOf(flash: Flash): string {
  if (!flash.kept) return "dropped";
  return flash.wrong ? "wrong" : "same";
}

/**
 * One flash from Anna's filter through the listener's to Ben's, with each one's reading, and
 * under it the bits the two have compared aloud so far.
 */
export function SceneView({
  flash,
  share,
  told,
  places,
}: {
  flash: Flash | null;
  /** How far the photon has come, 0 to 1. */
  share: number;
  told: readonly Flash[];
  places: number;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.photonkey.scene.${key}`);
  const past = share >= 0.5;
  const there = share >= 1;
  const flying = flash && (past ? flash.arrives_deg : flash.sent_deg);
  const shade = flying === null ? null : hueOf(flying);
  const stations: Station[] = flash
    ? [
        {
          x: SCENE.at[0],
          name: w("anna"),
          deg: flash.slanted ? SLANT_DEG : 0,
          answer: { deg: flash.sent_deg, bit: flash.bit },
        },
        {
          x: SCENE.at[1],
          name: w("listener"),
          deg: flash.read_deg,
          answer: past && flash.read_bit !== null ? { deg: flash.arrives_deg, bit: flash.read_bit } : null,
        },
        {
          x: SCENE.at[2],
          name: w("ben"),
          deg: flash.asked_slanted ? SLANT_DEG : 0,
          answer: there
            ? { deg: (flash.asked_slanted ? SLANT_DEG : 0) + 90 * flash.got_bit, bit: flash.got_bit }
            : null,
        },
      ]
    : SCENE.at.map((x, i) => ({ x, name: w(["anna", "listener", "ben"][i]), deg: 0, answer: null }));
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.photonkey.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line
        x1={SCENE.at[0]}
        y1={SCENE.light}
        x2={SCENE.at[2]}
        y2={SCENE.light}
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeWidth={2}
      />
      {stations.map((station) => (
        <StationView key={station.x} station={station} />
      ))}
      {flash &&
        there &&
        [flash.sent_deg, flash.arrives_deg].map((deg, i) => (
          <Direction
            key={i}
            x={(SCENE.at[i] + SCENE.at[i + 1]) / 2}
            y={SCENE.light}
            deg={deg}
            size={24}
            colour={hueOf(deg) === null ? "currentColor" : hue(hueOf(deg) ?? 0)}
          />
        ))}
      {flying !== null && !there && (
        <Direction
          x={photonX(share)}
          y={SCENE.light}
          deg={flying}
          size={24}
          colour={shade === null ? "currentColor" : hue(shade)}
        />
      )}
      {flash && there && (
        <text
          x={SCENE.width / 2}
          y={193}
          fontSize={18}
          textAnchor="middle"
          className={flash.wrong ? "fill-current font-medium text-danger" : "fill-current"}
        >
          {w(verdictOf(flash))}
        </text>
      )}
      <Boxes told={told} places={places} />
    </svg>
  );
}

/** The table in its own units: the words at the left, a column for each of the last flashes. */
const TABLE = { width: 400, words: 140, columns: 8, column: 32, row: 27, top: 22 } as const;
const ROWS = ["anna_filter", "anna_bit", "listener_filter", "listener_bit", "ben_filter", "ben_bit", "result"] as const;

function TableCell({ row, flash, x, y }: { row: (typeof ROWS)[number]; flash: Flash; x: number; y: number }) {
  const hue = useChartHue();
  const cross = (deg: number | null) => {
    if (deg === null) return digit("–");
    const index = hueOf(deg);
    return <Cross x={x} y={y - 5} deg={deg} size={8} colour={index === null ? "currentColor" : hue(index)} />;
  };
  const digit = (text: string, bold = false) => (
    <text
      x={x}
      y={y}
      fontSize={15}
      textAnchor="middle"
      className={bold ? "fill-current font-semibold text-danger" : "fill-current"}
    >
      {text}
    </text>
  );
  if (row === "anna_filter") return cross(flash.slanted ? SLANT_DEG : 0);
  if (row === "anna_bit") return digit(`${flash.bit}`);
  if (row === "listener_filter") return cross(flash.read_deg);
  if (row === "listener_bit") return digit(flash.read_bit === null ? "–" : `${flash.read_bit}`);
  if (row === "ben_filter") return cross(flash.asked_slanted ? SLANT_DEG : 0);
  if (row === "ben_bit") return digit(`${flash.got_bit}`, flash.wrong);
  return digit(!flash.kept ? "·" : flash.wrong ? "✗" : "✓", flash.wrong);
}

/** The last flashes as Bennett and Brassard's table has them, the newest at the right. */
export const TableView = memo(function TableView({ flashes }: { flashes: readonly Flash[] }) {
  const { t } = useTranslation();
  const last = flashes.slice(-TABLE.columns);
  const height = TABLE.top + ROWS.length * TABLE.row;
  return (
    <svg
      viewBox={`0 0 ${TABLE.width} ${height}`}
      role="img"
      aria-label={t("experiments.photonkey.view_table")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {last.map(
        (flash, i) =>
          flash.kept && (
            <rect
              key={i}
              x={TABLE.words + i * TABLE.column + 1}
              y={6}
              width={TABLE.column - 2}
              height={height - 12}
              rx={4}
              fill="currentColor"
              fillOpacity={0.1}
            />
          ),
      )}
      {ROWS.map((row, r) => {
        const y = TABLE.top + r * TABLE.row + 5;
        return (
          <g key={row}>
            {r > 0 && r % 2 === 0 && (
              <line x1={8} y1={y - 19} x2={TABLE.width - 4} y2={y - 19} stroke="currentColor" strokeOpacity={0.25} />
            )}
            <text x={8} y={y} fontSize={13} className="fill-current">
              {t(`experiments.photonkey.table.${row}`)}
            </text>
            {last.map((flash, i) => (
              <TableCell key={i} row={row} flash={flash} x={TABLE.words + (i + 0.5) * TABLE.column} y={y} />
            ))}
          </g>
        );
      })}
    </svg>
  );
});

/** Both charts in their own units. */
const CHART = { width: 320, height: 200, left: 40, right: 308, base: 160, top: 14 } as const;

/** A chart's frame: its two axes, the marks on them and the words under the lower one. */
function ChartFrame({
  xs,
  ys,
  axis,
}: {
  xs: readonly { at: number; text: string }[];
  ys: readonly { at: number; text: string }[];
  axis: string;
}) {
  return (
    <g>
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      {ys.map(({ at, text }) => (
        <text key={text} x={CHART.left - 5} y={at + 4} fontSize={10} textAnchor="end" className="fill-current">
          {text}
        </text>
      ))}
      {xs.map(({ at, text }) => (
        <text key={text} x={at} y={CHART.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {text}
        </text>
      ))}
      <text x={CHART.right} y={CHART.height - 8} fontSize={10} textAnchor="end" className="fill-current">
        {axis}
      </text>
    </g>
  );
}

const turnX = (deg: number) => CHART.left + (deg / SLANT_DEG) * (CHART.right - CHART.left);
/** Up to 60 %, so that the words over the lines have room. */
const wrongY = (share: number) => CHART.base - (share / 0.6) * (CHART.base - CHART.top);

/** How many of the kept bits are wrong over the listener's angle: those of either cross, and the
 *  mean of both, which does not move. */
export function ErrorChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const curve = (which: 0 | 1) =>
    Array.from({ length: 46 }, (_, deg) => `${turnX(deg).toFixed(1)},${wrongY(spoiled(deg)[which]).toFixed(1)}`).join(
      " ",
    );
  const degrees = [0, 22.5, 45].map((deg) => ({
    at: turnX(deg),
    text: `${formatNumber(deg, deg === 22.5 ? 1 : 0, locale)}°`,
  }));
  const shares = [0, 0.25, 0.5].map((share) => ({ at: wrongY(share), text: `${100 * share} %` }));
  const w = (key: string) => t(`experiments.photonkey.errors.${key}`);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.photonkey.view_errors")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartFrame xs={degrees} ys={shares} axis={w("axis")} />
      <polyline points={curve(0)} fill="none" stroke={hue(PLUS_HUE)} strokeWidth={2} />
      <polyline points={curve(1)} fill="none" stroke={hue(CROSS_HUE)} strokeWidth={2} />
      <line
        x1={turnX(0)}
        y1={wrongY(0.25)}
        x2={turnX(SLANT_DEG)}
        y2={wrongY(0.25)}
        stroke="currentColor"
        strokeWidth={3.5}
      />
      <Cross x={turnX(2)} y={wrongY(0.545)} deg={SLANT_DEG} size={5} colour={hue(CROSS_HUE)} />
      <text x={turnX(2) + 10} y={wrongY(0.53)} fontSize={11} className="fill-current">
        {w("slanted")}
      </text>
      <text x={turnX(43) - 10} y={wrongY(0.53)} fontSize={11} textAnchor="end" className="fill-current">
        {w("upright")}
      </text>
      <Cross x={turnX(43)} y={wrongY(0.545)} deg={0} size={5} colour={hue(PLUS_HUE)} />
      <text x={turnX(0.8)} y={wrongY(0.265)} fontSize={11} className="fill-current">
        {w("mean")}
      </text>
    </svg>
  );
}

const MOST_ERROR = 0.28;
const errorX = (share: number) => CHART.left + (share / MOST_ERROR) * (CHART.right - CHART.left);
const leftY = (share: number) => CHART.base - share * (CHART.base - CHART.top);

/** What a secret key keeps of the bits, over the share that is wrong: nothing from 11 % on, long
 *  before the quarter a listener to every flash leaves. */
export function KeyChart() {
  const { t } = useTranslation();
  const hue = useChartHue();
  const steps = 60;
  const points = Array.from({ length: steps + 1 }, (_, i) => (i / steps) * ERROR_LIMIT)
    .map((error) => `${errorX(error).toFixed(1)},${leftY(keyLeft(error)).toFixed(1)}`)
    .join(" ");
  const w = (key: string) => t(`experiments.photonkey.left.${key}`);
  const errors = [0, 5, 11, 25].map((percent) => ({ at: errorX(percent / 100), text: `${percent} %` }));
  const shares = [0, 0.5, 1].map((share) => ({ at: leftY(share), text: `${100 * share} %` }));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.photonkey.view_left")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <ChartFrame xs={errors} ys={shares} axis={w("axis")} />
      <polyline points={points} fill="none" stroke={hue(PLUS_HUE)} strokeWidth={2.5} />
      <line
        x1={errorX(ERROR_LIMIT)}
        y1={CHART.base}
        x2={CHART.right}
        y2={CHART.base}
        stroke={hue(PLUS_HUE)}
        strokeWidth={4}
      />
      {[
        { at: 0.11, text: w("limit"), y: 0.4 },
        { at: 0.25, text: w("all"), y: 0.7 },
      ].map(({ at, text, y }) => (
        <g key={at}>
          <line
            x1={errorX(at)}
            y1={leftY(y)}
            x2={errorX(at)}
            y2={CHART.base}
            stroke="currentColor"
            strokeDasharray="4 3"
          />
          <text
            x={errorX(at) + (at > 0.2 ? 18 : 4)}
            y={leftY(y) - 5}
            fontSize={11}
            textAnchor={at > 0.2 ? "end" : "start"}
            className="fill-current"
          >
            {text}
          </text>
        </g>
      ))}
    </svg>
  );
}
