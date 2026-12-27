/**
 * The drawings of the page of "Two nails, and one is not enough": `HangingView`, `WordView`.
 *
 * `picturenails-page.tsx` holds the state and the play, `picturenails-sections.tsx` the text below it. How the cord lies
 * and moves is `picturenails-cord.ts`; what undoes itself is the port's (`simulate/picturenails.ts`).
 */

import { useTranslation } from "react-i18next";
import { RotateCcw, RotateCw } from "lucide-react";
import { useChartHue } from "@/shared/state/palette-store";
import { momentAt, nailsAt, SCENE, strands, type Point, type Pull } from "./picturenails-cord";
import { STAGE, VIEW_FRAME } from "./stage";

const CORD = 2.6;
/** The room round a piece of cord that lies over another. */
const CLEAR = 6;
const CORNER = 7;
const HEAD = 10.5;
/** The picture's frame, and how far it sinks as its cord loses its turns. */
const PICTURE = { wide: 92, tall: 62, sinks: 22, tilt: 9 };

/** A way as an SVG path, its corners rounded. */
function smooth(points: readonly Point[]): string {
  const at = ([x, y]: Point) => `${x.toFixed(1)},${y.toFixed(1)}`;
  const towards = ([ax, ay]: Point, [bx, by]: Point): Point => {
    const long = Math.hypot(bx - ax, by - ay);
    const share = long > 0 ? Math.min(CORNER / long, 0.5) : 0;
    return [ax + share * (bx - ax), ay + share * (by - ay)];
  };
  const bends = points
    .slice(1, -1)
    .map((p, k) => `L${at(towards(p, points[k]))} Q${at(p)} ${at(towards(p, points[k + 2]))}`);
  return `M${at(points[0])} ${bends.join(" ")} L${at(points[points.length - 1])}`;
}

/** The picture: hills under a sun, its top edge's middle at `y`, tilted as it lands. */
function Picture({ y, landed }: { y: number; landed: number }) {
  const hue = useChartHue();
  const { wide, tall, tilt } = PICTURE;
  const [left, top] = [SCENE.width / 2 - wide / 2, y];
  const inside = { x: left + 6, y: top + 6, wide: wide - 12, tall: tall - 12 };
  const foot = inside.y + inside.tall;
  return (
    <g transform={`rotate(${(tilt * landed).toFixed(2)} ${left + wide} ${top + tall})`}>
      <rect
        x={left}
        y={top}
        width={wide}
        height={tall}
        rx={2}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={3}
      />
      <rect x={inside.x} y={inside.y} width={inside.wide} height={inside.tall} fill={hue(0)} fillOpacity={0.15} />
      <circle cx={inside.x + 20} cy={inside.y + 14} r={7} fill={hue(1)} />
      <path
        d={`M${inside.x},${foot} V${foot - 14} Q${inside.x + 22},${foot - 34} ${inside.x + 44},${foot - 12} Q${inside.x + 60},${foot - 28} ${inside.x + inside.wide},${foot - 16} V${foot} Z`}
        fill={hue(2)}
        fillOpacity={0.6}
      />
    </g>
  );
}

function Nail({ x, name, out, hue }: { x: number; name: string; out: boolean; hue: string }) {
  return (
    <g>
      <circle
        cx={x}
        cy={SCENE.nailY}
        r={HEAD}
        fill={out ? "none" : "var(--bg-surface-2)"}
        stroke={hue}
        strokeWidth={out ? 1.2 : 2.4}
        strokeDasharray={out ? "3 3" : undefined}
        strokeOpacity={out ? 0.6 : 1}
      />
      <text
        x={x}
        y={SCENE.nailY + 4.8}
        fontSize={14}
        fontWeight={700}
        textAnchor="middle"
        className="fill-current"
        fillOpacity={out ? 0.45 : 1}
      >
        {name}
      </text>
    </g>
  );
}

/**
 * The wall from the front: the nails, the cord with each turn in its nail's colour, the picture. A pulled nail leaves a
 * dashed hole; its loops sink, then pairs of opposite turns draw back one after the other.
 */
export function HangingView({ nails, pull, clock }: { nails: number; pull: Pull; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { word, gone, pulling } = pull;
  const moment = momentAt(pull, clock);
  const { live, fallenBy } = moment;
  const lower = PICTURE.sinks * (word === "" ? 1 : 1 - live.length / word.length);
  const hangsAt = SCENE.hookY + lower;
  const y = hangsAt + fallenBy ** 2 * (SCENE.floor - PICTURE.tall - hangsAt);
  const [left, right] = SCENE.hooks;
  const cord = live.length > 0 ? strands(word, nails, moment, lower) : [];
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.picturenails.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={0} x2={SCENE.width} y1={SCENE.floor} y2={SCENE.floor} stroke="currentColor" strokeOpacity={0.5} />
      <Picture y={y} landed={fallenBy} />
      {cord.length === 0 && (
        <path
          d={`M${left},${y} C${left - 14},${y - 34} ${right + 14},${y - 34} ${right},${y}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={CORD}
          strokeOpacity={1 - fallenBy}
        />
      )}
      <g fill="none" strokeLinejoin="round">
        {cord.map(({ key, nail, points }) => (
          <g key={key}>
            <path d={smooth(points)} stroke="var(--bg-surface-2)" strokeWidth={CLEAR} />
            <path d={smooth(points)} stroke={hue(nail)} strokeWidth={CORD} strokeLinecap="round" />
          </g>
        ))}
      </g>
      {cord.map(({ key, nail, arrow }) => {
        if (!arrow) return null;
        const [x, top] = arrow.at;
        const on = arrow.clockwise ? 1 : -1;
        return (
          <path key={key} d={`M${x + 5 * on},${top} l${-9 * on},-3.4 v6.8 Z`} fill={hue(nail)} data-arrow={nail + 1} />
        );
      })}
      {nailsAt(nails).map((x, nail) => {
        const name = "abcd"[nail];
        return <Nail key={name} x={x} name={String(nail + 1)} out={(gone + pulling).includes(name)} hue={hue(nail)} />;
      })}
    </svg>
  );
}

/** The cord's way as a word: each turn its nail's number and which way round, those no longer there faint and struck. */
export function WordView({ pull, clock }: { pull: Pull; clock: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { live, sinking } = momentAt(pull, clock);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.picturenails.word.${key}`, o);
  return (
    <ol className="flex min-h-8 flex-wrap gap-1" aria-label={p("label")}>
      {[...pull.word].map((turn, place) => {
        const nail = "abcd".indexOf(turn.toLowerCase());
        const clockwise = turn === turn.toLowerCase();
        const there = live.includes(place) && turn.toLowerCase() !== sinking;
        const says = p(clockwise ? "clockwise" : "counter", { nail: String(nail + 1) });
        const Way = clockwise ? RotateCw : RotateCcw;
        return (
          <li
            key={place}
            data-there={there}
            className={`flex items-center gap-0.5 rounded border px-1.5 py-0.5 font-mono text-sm text-primary ${there ? "" : "line-through opacity-35"}`}
            style={{ borderColor: hue(nail) }}
          >
            <span aria-hidden>{nail + 1}</span>
            <Way className="size-3.5" aria-hidden />
            <span className="sr-only">{there ? says : p("gone", { turn: says })}</span>
          </li>
        );
      })}
    </ol>
  );
}
