/**
 * The drawings of the page "Where does the sound come from?": `SceneView`, `EarsView`,
 * `PitchChart`, `PlaceChart`.
 *
 * Apart from `locate-page.tsx` from the first line (the size limits, Marcel, 2026-12-11):
 * the page holds the state and the play, `locate-sections.tsx` the text below it, and
 * this file the drawings. Every number drawn is the port's (`simulate/locate.ts`).
 */

import { useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  JUST_DB,
  PITCH_LEAST,
  PITCH_MOST,
  SOUND_M_S,
  TIME_LIMIT_HZ,
  clickUs,
  figures,
  toneAt,
  wrappedDeg,
  type Listening,
  type LocateFigures,
} from "./simulate/locate";
import { STAGE, VIEW_FRAME } from "./stage";

const SOUND_HUE = 2;
const WAY_HUE = 1;
const TURNED_HUE = 4;

/** The drawn time: from a little before the near ear hears the sound to after the latest the far one can, µs. */
export const FROM_US = -200;
export const TO_US = 1100;

/** The room from above in its own units: the middle, the bird's circle, how far waves are drawn, a centimetre. */
const ROOM = { width: 400, height: 320, cx: 200, cy: 160, bird: 122, within: 90, wave: 100, cm: 4.6 } as const;
/** How near two places are one, in degrees: exactly at the side a bird and its mirror image coincide. */
const ONE_PLACE_DEG = 0.5;

/** Whether the first hearing fitted one place only, the bird exactly at the side of the head. */
export const onePlace = (listening: Listening, shown: LocateFigures) =>
  Math.abs(wrappedDeg(shown.mirror_deg - listening.source_deg)) < ONE_PLACE_DEG;

/** The unit arrow towards `deg`, clockwise from the room's front, which is up. */
function towards(deg: number): readonly [number, number] {
  const a = (deg * Math.PI) / 180;
  return [Math.sin(a), -Math.cos(a)];
}

const at = (deg: number, r: number) => {
  const [x, y] = towards(deg);
  return [ROOM.cx + r * x, ROOM.cy + r * y] as const;
};
const pair = ([x, y]: readonly [number, number]) => `${x.toFixed(1)},${y.toFixed(1)}`;

/** The delay the page tells: the click's, or the tone's. */
export const leadOf = (listening: Listening, shown: LocateFigures) =>
  listening.kind === "click" ? shown.click_us : shown.tone.late_us;

/** A small bird from the side, its beak to the left. */
function Bird({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}>
      <circle r={17} fill="transparent" />
      <path d="M-13,-4 L-8,-7 L-8,-2 Z" className="fill-current" />
      <circle cx={-5} cy={-5} r={5} className="fill-current" />
      <path d="M-9,-2 C-8,8 5,9 14,2 C8,2 4,-3 -1,-6 Z" className="fill-current" />
      <circle cx={-6} cy={-6} r={1.2} fill="var(--bg-surface-2)" />
    </g>
  );
}

/** A place the delay fits just as well: a dashed ring with a question mark. */
function Perhaps({ deg, r = ROOM.bird }: { deg: number; r?: number }) {
  const [x, y] = at(deg, r);
  return (
    <g>
      <circle cx={x} cy={y} r={13} fill="none" stroke="currentColor" strokeDasharray="3 3" />
      <text x={x} y={y + 5} fontSize={14} fontWeight={700} textAnchor="middle" className="fill-current">
        ?
      </text>
    </g>
  );
}

/** The head from above, its nose towards `turn`, and its two ears, each lit once the sound is there. */
function Head({ turn, r, heard }: { turn: number; r: number; heard: { right: boolean; left: boolean } }) {
  const hue = useChartHue();
  const nose = [at(turn - 9, r * 0.98), at(turn, r * 1.2), at(turn + 9, r * 0.98)].map(pair).join(" ");
  return (
    <g>
      <polygon points={nose} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
      <circle cx={ROOM.cx} cy={ROOM.cy} r={r} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2} />
      {([90, -90] as const).map((side) => {
        const [x, y] = at(turn + side, r);
        const lit = side === 90 ? heard.right : heard.left;
        return (
          <circle
            key={side}
            cx={x}
            cy={y}
            r={7}
            fill={lit ? hue(SOUND_HUE) : "var(--bg-surface-2)"}
            stroke="currentColor"
            strokeWidth={2}
          />
        );
      })}
    </g>
  );
}

/** The way to each ear, and what the far ear's is longer by: straight as far as it touches the head, then round it. */
function Ways({ listening, shown, r }: { listening: Listening; shown: LocateFigures; r: number }) {
  const hue = useChartHue();
  const [dx, dy] = towards(listening.source_deg);
  const right = shown.lateral_deg >= 0;
  const nearDeg = listening.turn_deg + (right ? 90 : -90);
  const farDeg = nearDeg + 180;
  const depth = r * Math.sin((Math.abs(shown.lateral_deg) * Math.PI) / 180);
  /** A point `along` towards the bird from the line through the middle, level with `from`. */
  const up = (from: readonly [number, number], along: number) => {
    const has = (from[0] - ROOM.cx) * dx + (from[1] - ROOM.cy) * dy;
    return [from[0] + (along - has) * dx, from[1] + (along - has) * dy] as const;
  };
  const near = at(nearDeg, r);
  // The touching point is a quarter turn from the bird's direction, on the far ear's side.
  const turned = wrappedDeg(farDeg - (listening.source_deg + 90));
  const from = Math.abs(turned) <= 90 ? listening.source_deg + 90 : listening.source_deg - 90;
  const span = wrappedDeg(farDeg - from);
  const touch = at(from, r);
  const round = Array.from({ length: 25 }, (_, i) => pair(at(from + (span * i) / 24, r)));
  const line = { fill: "none", strokeWidth: 1.5, stroke: hue(SOUND_HUE) };
  return (
    <g>
      <polyline points={[up(near, ROOM.wave), near].map(pair).join(" ")} {...line} />
      <polyline points={[up(touch, ROOM.wave), up(touch, depth)].map(pair).join(" ")} {...line} />
      <polyline
        points={[pair(up(touch, depth)), pair(touch), ...round].join(" ")}
        fill="none"
        stroke={hue(WAY_HUE)}
        strokeWidth={5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </g>
  );
}

/** The straight fronts `t` microseconds after the near ear hears the sound: one of a click, a tone's all. */
function Fronts({ listening, shown, r, t }: { listening: Listening; shown: LocateFigures; r: number; t: number }) {
  const hue = useChartHue();
  const [dx, dy] = towards(listening.source_deg);
  const depth = r * Math.sin((Math.abs(shown.lateral_deg) * Math.PI) / 180);
  const now = depth - t * 1e-4 * SOUND_M_S * ROOM.cm;
  const apart = (SOUND_M_S / listening.pitch_hz) * 100 * ROOM.cm;
  const first = Math.ceil((-ROOM.wave - now) / apart);
  const last = Math.floor((ROOM.wave - now) / apart);
  const places =
    listening.kind === "click"
      ? [now].filter((s) => Math.abs(s) < ROOM.wave)
      : Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => now + (first + i) * apart);
  return (
    <g>
      {places.map((s, i) => {
        const half = Math.sqrt(Math.max(0, ROOM.wave ** 2 - s ** 2));
        const [x, y] = [ROOM.cx + s * dx, ROOM.cy + s * dy];
        return (
          <line
            key={i}
            x1={x - half * dy}
            y1={y + half * dx}
            x2={x + half * dy}
            y2={y - half * dx}
            stroke={hue(SOUND_HUE)}
            strokeWidth={listening.kind === "click" ? 3 : 2}
            strokeOpacity={0.55}
          />
        );
      })}
    </g>
  );
}

/**
 * The listener from above, the room's front at the top: the bird, to be dragged round, the
 * other place that fits, the wave coming in, and the longer way to the far ear in bold.
 * With the bird hidden only the two places are drawn, for the way and the wave would tell;
 * for a tone that fits more places than two, no ring at all.
 */
export function SceneView({
  listening,
  shown,
  t,
  hidden,
  onSource,
}: {
  listening: Listening;
  shown: LocateFigures;
  t: number;
  hidden: boolean;
  onSource?: (deg: number) => void;
}) {
  const { t: say } = useTranslation();
  const held = useRef(false);
  const r = listening.radius_cm * ROOM.cm;
  const lead = leadOf(listening, shown);
  const heard = { right: t >= Math.max(0, -lead), left: t >= Math.max(0, lead) };
  const draggable = onSource !== undefined && !hidden;
  const drag = (event: PointerEvent<SVGSVGElement>) => {
    const p = held.current ? svgPoint(event.currentTarget, event.clientX, event.clientY) : null;
    if (p) onSource?.(Math.round((Math.atan2(p[0] - ROOM.cx, ROOM.cy - p[1]) * 180) / Math.PI));
  };
  const release = () => {
    held.current = false;
  };
  const [x, y] = at(listening.source_deg, ROOM.bird);
  // Nearly at the side the two places would cover each other: the other one stands further in.
  const beside = Math.abs(wrappedDeg(shown.mirror_deg - listening.source_deg)) < 15;
  return (
    <svg
      viewBox={`0 0 ${ROOM.width} ${ROOM.height}`}
      role="img"
      aria-label={say("experiments.locate.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      onPointerMove={draggable ? drag : undefined}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <circle cx={ROOM.cx} cy={ROOM.cy} r={ROOM.bird} fill="none" stroke="currentColor" strokeOpacity={0.25} />
      {!hidden && <Fronts listening={listening} shown={shown} r={r} t={t} />}
      <Head turn={listening.turn_deg} r={r} heard={heard} />
      {!hidden && <Ways listening={listening} shown={shown} r={r} />}
      {shown.clear && (hidden || !shown.told) && !onePlace(listening, shown) && (
        <Perhaps deg={shown.mirror_deg} r={beside ? ROOM.within : ROOM.bird} />
      )}
      {hidden ? (
        shown.clear && <Perhaps deg={listening.source_deg} />
      ) : (
        <g
          ref={draggable ? holdTouch : undefined}
          className={draggable ? "cursor-grab text-primary" : "text-primary"}
          onPointerDown={(event) => {
            if (!draggable) return;
            event.currentTarget.ownerSVGElement?.setPointerCapture?.(event.pointerId);
            held.current = true;
          }}
        >
          <Bird x={x} y={y} />
        </g>
      )}
      <text x={ROOM.cx} y={13} fontSize={11} textAnchor="middle" className="fill-current">
        {say("experiments.locate.scene.front")}
      </text>
      <text x={ROOM.cx} y={ROOM.height - 5} fontSize={11} textAnchor="middle" className="fill-current">
        {say("experiments.locate.scene.behind")}
      </text>
    </svg>
  );
}

/** Both ears' traces in their own units: the time's ends, each ear's middle line, a pressure of one. */
const TRACE = { width: 400, height: 160, left: 62, right: 390, ears: { left: 38, right: 104 }, one: 13, foot: 138 };
/** The drawn click: how fast it dies away and swings, µs. */
const DRAWN = { fades: 70, swing: 160 } as const;

const traceX = (us: number) => TRACE.left + ((us - FROM_US) / (TO_US - FROM_US)) * (TRACE.right - TRACE.left);

/** What both ears hear over the time, and between them how much later the far one does. */
export function EarsView({ listening, shown, t }: { listening: Listening; shown: LocateFigures; t: number }) {
  const { t: say } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const lead = leadOf(listening, shown);
  const click = listening.kind === "click";
  const ears = [
    { ear: "left", late: Math.max(0, lead), level: shown.tone.left },
    { ear: "right", late: Math.max(0, -lead), level: shown.tone.right },
  ] as const;
  const points = Array.from({ length: 657 }, (_, i) => FROM_US + (i * (TO_US - FROM_US)) / 656);
  const pressure = (us: number, level: number) => {
    if (!click) return level * Math.sin(2 * Math.PI * listening.pitch_hz * us * 1e-6);
    return us < 0 ? 0 : 2 * Math.exp(-us / DRAWN.fades) * Math.sin((2 * Math.PI * us) / DRAWN.swing);
  };
  const late = Math.abs(lead);
  // The number stands after the later ear's line, or before the earlier one's where the frame ends.
  const after = traceX(late) < TRACE.right - 60;
  return (
    <svg
      viewBox={`0 0 ${TRACE.width} ${TRACE.height}`}
      role="img"
      aria-label={say("experiments.locate.view_ears")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {ears.map(({ ear, late: from, level }) => (
        <g key={ear}>
          <text x={6} y={TRACE.ears[ear] + 4} fontSize={11} className="fill-current">
            {say(`experiments.locate.scene.${ear}`)}
          </text>
          <polyline
            points={points
              .map(
                (us) =>
                  `${traceX(us).toFixed(1)},${(TRACE.ears[ear] - TRACE.one * pressure(us - from, level)).toFixed(1)}`,
              )
              .join(" ")}
            fill="none"
            stroke={hue(SOUND_HUE)}
            strokeWidth={2}
          />
        </g>
      ))}
      {[0, late].map((us, i) => (
        <line
          key={i}
          x1={traceX(us)}
          x2={traceX(us)}
          y1={TRACE.ears.left - 28}
          y2={TRACE.ears.right + 28}
          stroke={hue(WAY_HUE)}
          strokeDasharray="4 3"
        />
      ))}
      <text
        x={after ? traceX(late) + 5 : traceX(0) - 5}
        y={(TRACE.ears.left + TRACE.ears.right) / 2 + 4}
        fontSize={12}
        fontWeight={700}
        textAnchor={after ? "start" : "end"}
        className="fill-current"
      >
        {`${formatNumber(late, 0, locale)} µs`}
      </text>
      <line x1={traceX(t)} x2={traceX(t)} y1={6} y2={TRACE.foot} stroke="currentColor" strokeOpacity={0.6} />
      <line x1={TRACE.left} x2={TRACE.right} y1={TRACE.foot} y2={TRACE.foot} stroke="currentColor" />
      {[0, 500, 1000].map((us) => (
        <text key={us} x={traceX(us)} y={TRACE.foot + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {`${formatNumber(us, 0, locale)} µs`}
        </text>
      ))}
    </svg>
  );
}

/** The loudness chart's frame, in its own units. */
const PITCH = { width: 400, height: 190, left: 34, right: 388, top: 30, base: 158 } as const;

/** How much louder the near ear hears a tone from here, over its pitch; where delays stop helping; 1 dB. */
export function PitchChart({ listening, shown }: { listening: Listening; shown: LocateFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.locate.chart.${key}`);
  const pitches = Array.from({ length: 121 }, (_, i) => PITCH_LEAST * (PITCH_MOST / PITCH_LEAST) ** (i / 120));
  const levels = pitches.map((hz) => Math.abs(toneAt(shown.relative_deg, listening.radius_cm, hz).level_db));
  const top = Math.max(10, 5 * Math.ceil(Math.max(...levels) / 5));
  const x = (hz: number) =>
    PITCH.left + (Math.log(hz / PITCH_LEAST) / Math.log(PITCH_MOST / PITCH_LEAST)) * (PITCH.right - PITCH.left);
  const y = (db: number) => PITCH.base - (db / top) * (PITCH.base - PITCH.top);
  const limit = x(TIME_LIMIT_HZ);
  return (
    <svg
      viewBox={`0 0 ${PITCH.width} ${PITCH.height}`}
      role="img"
      aria-label={t("experiments.locate.view_pitch")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={PITCH.left} x2={PITCH.right} y1={PITCH.base} y2={PITCH.base} stroke="currentColor" />
      <line x1={PITCH.left} x2={PITCH.left} y1={PITCH.top} y2={PITCH.base} stroke="currentColor" />
      <line
        x1={PITCH.left}
        x2={PITCH.right}
        y1={y(JUST_DB)}
        y2={y(JUST_DB)}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      <line x1={limit} x2={limit} y1={PITCH.top - 12} y2={PITCH.base} stroke={hue(WAY_HUE)} strokeDasharray="5 3" />
      <text x={limit - 5} y={PITCH.top - 5} fontSize={10} textAnchor="end" className="fill-current">
        {c("both")}
      </text>
      <text x={limit + 5} y={PITCH.top - 5} fontSize={10} className="fill-current">
        {c("loudness")}
      </text>
      <text x={PITCH.left + 6} y={y(JUST_DB) - 5} fontSize={10} className="fill-current">
        {c("just")}
      </text>
      <polyline
        points={pitches.map((hz, i) => `${x(hz).toFixed(1)},${y(levels[i]).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(SOUND_HUE)}
        strokeWidth={2.5}
      />
      {listening.kind === "tone" && (
        <circle cx={x(listening.pitch_hz)} cy={y(Math.abs(shown.tone.level_db))} r={5} fill={hue(SOUND_HUE)} />
      )}
      <text x={PITCH.left - 5} y={PITCH.top + 4} fontSize={10} textAnchor="end" className="fill-current">
        {formatNumber(top, 0, locale)}
      </text>
      <text x={PITCH.left - 5} y={PITCH.base} fontSize={10} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={4} y={12} fontSize={10} className="fill-current">
        dB
      </text>
      {[100, 1000, 8000].map((hz) => (
        <text
          key={hz}
          x={x(hz)}
          y={PITCH.base + 14}
          fontSize={10}
          textAnchor={hz === PITCH_MOST ? "end" : "middle"}
          className="fill-current"
        >
          {`${formatNumber(hz, 0, locale)} Hz`}
        </text>
      ))}
    </svg>
  );
}

/** The trick's frame: the places on the right from ahead to behind, the right ear's lead from -200 to 700 µs. */
const PLACE = { width: 400, height: 230, left: 40, right: 380, top: 14, base: 190, low: -200, high: 700 } as const;

/**
 * The right ear's lead over the places on the right, for the head straight ahead and turned: each
 * lead heard cuts its own curve twice, and only the bird's place lies under a cut of both.
 */
export function PlaceChart({ listening, turnDeg }: { listening: Listening; turnDeg: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string, o?: Record<string, string>) => t(`experiments.locate.trick.${key}`, o);
  const x = (deg: number) => PLACE.left + (deg / 180) * (PLACE.right - PLACE.left);
  const y = (us: number) => PLACE.base - ((us - PLACE.low) / (PLACE.high - PLACE.low)) * (PLACE.base - PLACE.top);
  const curves = [0, turnDeg].map((turn, i) => {
    const shown = figures({ ...listening, turn_deg: turn, before_deg: turn });
    return {
      colour: hue(i === 0 ? SOUND_HUE : TURNED_HUE),
      dash: i === 0 ? undefined : "7 4",
      lead: shown.click_us,
      mirror: shown.mirror_deg,
      points: Array.from({ length: 91 }, (_, k) => 2 * k)
        .map((deg) => `${x(deg).toFixed(1)},${y(clickUs(deg - turn, listening.radius_cm)).toFixed(1)}`)
        .join(" "),
    };
  });
  const bird = listening.source_deg;
  return (
    <svg
      viewBox={`0 0 ${PLACE.width} ${PLACE.height}`}
      role="img"
      aria-label={t("experiments.locate.view_place")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <line x1={PLACE.left} x2={PLACE.right} y1={y(0)} y2={y(0)} stroke="currentColor" strokeOpacity={0.6} />
      <line x1={PLACE.left} x2={PLACE.left} y1={PLACE.top} y2={PLACE.base} stroke="currentColor" />
      <line
        x1={x(bird)}
        x2={x(bird)}
        y1={y(curves[0].lead)}
        y2={PLACE.base}
        stroke="currentColor"
        strokeDasharray="3 3"
      />
      {curves.map(({ colour, dash, lead, mirror, points }) => (
        <g key={colour}>
          <line x1={x(bird)} x2={x(mirror)} y1={y(lead)} y2={y(lead)} stroke={colour} strokeOpacity={0.6} />
          <polyline points={points} fill="none" stroke={colour} strokeWidth={2.5} strokeDasharray={dash} />
          <circle cx={x(bird)} cy={y(lead)} r={5} fill={colour} />
          <circle cx={x(mirror)} cy={y(lead)} r={5} fill="var(--bg-surface-2)" stroke={colour} strokeWidth={2} />
        </g>
      ))}
      <text x={x(62)} y={y(600)} fontSize={10} textAnchor="end" className="fill-current">
        {c("straight")}
      </text>
      <text x={x(131)} y={y(620)} fontSize={10} className="fill-current">
        {c("turned", { deg: formatNumber(turnDeg, 0, locale) })}
      </text>
      {[0, 300, 600].map((us) => (
        <text key={us} x={PLACE.left - 5} y={y(us) + 4} fontSize={10} textAnchor="end" className="fill-current">
          {formatNumber(us, 0, locale)}
        </text>
      ))}
      <text x={4} y={PLACE.top - 3} fontSize={10} className="fill-current">
        µs
      </text>
      {[bird, 90, curves[0].mirror].map((deg) => (
        <text key={deg} x={x(deg)} y={PLACE.base + 14} fontSize={10} textAnchor="middle" className="fill-current">
          {`${formatNumber(deg, 0, locale)}°`}
        </text>
      ))}
      <text x={PLACE.left} y={PLACE.base + 30} fontSize={10} className="fill-current">
        {t("experiments.locate.scene.front")}
      </text>
      <text x={PLACE.right} y={PLACE.base + 30} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.locate.scene.behind")}
      </text>
    </svg>
  );
}
