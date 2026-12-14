/**
 * The drawings of the theremin exhibit's page: `ThereminView`, the instrument
 * from the side with the hand to drag, and the notes' names it uses.
 *
 * Apart from `theremin-page.tsx` since the size limits (Marcel, 2026-12-11):
 * the page holds the state and the play, `theremin-sections.tsx` the text
 * below it, and this file the drawing. Each part's own comment says what it shows.
 */

import { useMemo, useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { FARTHEST_GAP_M, NEAREST_GAP_M, gapForTone, handF, note, type Theremin } from "./simulate/theremin";
import { STAGE, VIEW_FRAME } from "./stage";

/** The side view, in its own units: the box on its stand, the antenna rising
 *  from its right end, the hand's path at the antenna's middle, the ruler
 *  under it, the floor. */
const VIEW = { width: 360, height: 200, rod: 94, rodHalf: 1.5, rodTop: 14, boxTop: 98, boxFoot: 126, path: 58 };
const RULER = 158;
const FLOOR = 194;
/** Units a metre, to scale: 80 cm and a hand 10 cm across fit right of the antenna. */
const PER_M = 280;
const HAND_HUE = 1;
/** The hand's capacitance at which the field lines are drawn darkest, F. */
const FULL_FIELD_F = 5e-12;
/** The A's whose places are marked, A1 to A9; a name nearer the last one
 *  named than this is left out, its tick kept. */
const A_HZ = [55, 110, 220, 440, 880, 1760, 3520, 7040, 14080];
const LABEL_APART = 11;
/** The band round the hand's path that takes a finger: above and below it a
 *  swipe still scrolls the page. */
const REACH = 10;

/** The twelve notes' names, as the reader's language writes them. */
export function useNotes(): string[] {
  const { t } = useTranslation();
  return t("experiments.theremin.notes")
    .split(",")
    .map((name) => name.trim());
}

/** Where along the drawing a gap from the antenna's surface stands. */
const atGap = (gapM: number) => VIEW.rod + VIEW.rodHalf + gapM * PER_M;

/** The A's the hand's reach plays, each with its gap; whether its name is drawn. */
function aMarks(theremin: Theremin): { hz: number; x: number; named: boolean }[] {
  const marks: { hz: number; x: number; named: boolean }[] = [];
  let lastNamed = Number.POSITIVE_INFINITY;
  // From the farthest, lowest A inwards: the low ones stand far apart.
  for (const hz of A_HZ) {
    const gap = gapForTone(theremin, hz);
    if (gap === null) continue;
    const x = atGap(gap);
    const named = lastNamed - x >= LABEL_APART;
    if (named) lastNamed = x;
    marks.push({ hz, x, named });
  }
  return marks;
}

/** The box on its stand and the antenna rising from its right end. */
function Instrument({ label }: { label: string }) {
  return (
    <g>
      <rect
        x={10}
        y={VIEW.boxTop}
        width={VIEW.rod - 10}
        height={VIEW.boxFoot - VIEW.boxTop}
        rx={3}
        className="fill-current"
        fillOpacity={0.18}
        stroke="currentColor"
      />
      {[0, 1, 2].map((i) => (
        <line
          key={i}
          x1={24 + 6 * i}
          y1={VIEW.boxTop + 8}
          x2={24 + 6 * i}
          y2={VIEW.boxFoot - 8}
          stroke="currentColor"
          strokeOpacity={0.5}
        />
      ))}
      <line x1={52} y1={VIEW.boxFoot} x2={52} y2={FLOOR} stroke="currentColor" strokeWidth={3} />
      <line x1={34} y1={FLOOR} x2={70} y2={FLOOR} stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
      <line
        x1={VIEW.rod}
        y1={VIEW.boxTop}
        x2={VIEW.rod}
        y2={VIEW.rodTop}
        stroke="currentColor"
        strokeWidth={2 * VIEW.rodHalf}
        strokeLinecap="round"
      />
      <text x={VIEW.rod - 5} y={VIEW.rodTop + 4} fontSize={9} textAnchor="end" className="fill-current">
        {label}
      </text>
    </g>
  );
}

/** The ruler from the antenna's surface out to 80 cm, every 10 cm, and above
 *  it where the A's sound. */
function Ruler({ theremin }: { theremin: Theremin }) {
  const locale = useLocale();
  const notes = useNotes();
  const marks = useMemo(() => aMarks(theremin), [theremin]);
  const tens = Array.from({ length: Math.round(FARTHEST_GAP_M * 10) + 1 }, (_, k) => k / 10);
  return (
    <g>
      <line x1={atGap(0)} y1={RULER} x2={atGap(FARTHEST_GAP_M)} y2={RULER} stroke="currentColor" />
      {tens.map((m) => (
        <g key={m}>
          <line x1={atGap(m)} y1={RULER} x2={atGap(m)} y2={RULER + 4} stroke="currentColor" />
          {Math.round(m * 10) % 2 === 0 && (
            <text x={atGap(m)} y={RULER + 13} fontSize={8} textAnchor="middle" className="fill-current">
              {formatNumber(m * 100, 0, locale)}
            </text>
          )}
        </g>
      ))}
      <text x={atGap(FARTHEST_GAP_M) + 6} y={RULER + 13} fontSize={8} className="fill-current">
        cm
      </text>
      {marks.map(({ hz, x, named }) => {
        const n = note(hz);
        return (
          <g key={hz}>
            <line x1={x} y1={RULER - 4} x2={x} y2={RULER} stroke="currentColor" strokeWidth={1.5} />
            {named && (
              <text x={x} y={RULER - 7} fontSize={8} textAnchor="middle" className="fill-current">
                {`${notes[n.key]}${n.octave}`}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

/** The hand, a ball on its forearm, its near side `gapM` from the antenna;
 *  between the two the field, darker as the hand's capacitance grows. */
function Hand({ theremin, gapM }: { theremin: Theremin; gapM: number }) {
  const hue = useChartHue();
  const radius = theremin.hand_m * PER_M;
  const near = atGap(gapM);
  const centre = near + radius;
  const field = Math.min(1, handF(theremin.hand_m, gapM) / FULL_FIELD_F);
  return (
    <g>
      {[-0.6, 0, 0.6].map((k) => (
        <line
          key={k}
          x1={atGap(0)}
          y1={VIEW.path + k * radius}
          x2={near + radius * (1 - Math.sqrt(1 - k * k))}
          y2={VIEW.path + k * radius}
          stroke={hue(HAND_HUE)}
          strokeOpacity={0.15 + 0.6 * field}
          strokeDasharray="3 3"
        />
      ))}
      <line
        x1={centre}
        y1={VIEW.path}
        x2={centre + 6 * radius}
        y2={VIEW.path + 2.5 * radius}
        stroke={hue(HAND_HUE)}
        strokeOpacity={0.35}
        strokeWidth={1.3 * radius}
        strokeLinecap="round"
      />
      <circle cx={centre} cy={VIEW.path} r={radius} fill={hue(HAND_HUE)} fillOpacity={0.85} />
      <path d={`M ${near} ${RULER} l -3 6 h 6 z`} fill={hue(HAND_HUE)} />
    </g>
  );
}

/** The theremin from the side, to scale: the box with its two oscillators,
 *  the antenna, the hand and its field, the ruler with the A's. Given
 *  `onGap`, the hand is a grip to drag along its path. */
export function ThereminView({
  theremin,
  gapM,
  onGap,
}: {
  theremin: Theremin;
  gapM: number;
  onGap?: (gapM: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(false);
  const radius = theremin.hand_m * PER_M;
  const take = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (!p || !onGap) return;
    const gap = (p[0] - radius - atGap(0)) / PER_M;
    onGap(Math.min(FARTHEST_GAP_M, Math.max(NEAREST_GAP_M, gap)));
  };
  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role={onGap ? "group" : "img"}
      aria-label={t("experiments.theremin.view_side", { cm: formatNumber(gapM * 100, 1, locale) })}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onGap ? "select-none" : ""}`}
      onPointerMove={(e) => {
        if (held.current) take(e);
      }}
      onPointerUp={() => {
        held.current = false;
      }}
      onPointerCancel={() => {
        held.current = false;
      }}
    >
      <Instrument label={t("experiments.theremin.play.antenna")} />
      <Ruler theremin={theremin} />
      <Hand theremin={theremin} gapM={gapM} />
      {onGap && (
        <g
          ref={holdTouch}
          data-testid="theremin-grip"
          className="cursor-ew-resize"
          onPointerDown={(e) => {
            svg.current?.setPointerCapture?.(e.pointerId);
            held.current = true;
            take(e);
          }}
        >
          <rect
            x={atGap(0)}
            y={VIEW.path - radius - REACH}
            width={VIEW.width - atGap(0)}
            height={2 * (radius + REACH)}
            fill="transparent"
          />
        </g>
      )}
    </svg>
  );
}
