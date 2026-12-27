/**
 * The drawings of the page "The voice between the speakers": `SceneView`, `SeatChart`, `LevelChart`, `TrickView`.
 *
 * Apart from `stereo-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds the state and
 * the play, `stereo-sections.tsx` the text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/stereo.ts`).
 */

import { useRef, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { holdTouch, svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  PER_DB,
  SEAT_MOST,
  SOUND_M_S,
  STRAIGHT_PERCENT,
  TONE_HZ,
  ears,
  figures,
  type Stereo,
  type StereoFigures,
} from "./simulate/stereo";
import { STAGE, VIEW_FRAME } from "./stage";

const LEFT_HUE = 1;
const RIGHT_HUE = 4;
const VOICE_HUE = 2;

/** The room from above: the middle, the line the loudspeakers stand on, a metre, the voice's feet. */
const ROOM = { width: 400, height: 345, cx: 200, line: 74, m: 72, feet: 54 } as const;
/** The waves: how wide each is drawn, how many follow the first, and how far apart, m. */
const WAVE = { wide: 40, count: 3, apart: 0.12 } as const;

/** A figure with an open mouth, its feet at the origin. */
function Voice({ x }: { x: number }) {
  const hue = useChartHue();
  return (
    <g transform={`translate(${x.toFixed(1)},${ROOM.feet})`}>
      <circle cy={-33} r={7} fill={hue(VOICE_HUE)} />
      <ellipse cy={-30.5} rx={2} ry={2.6} fill="var(--bg-surface-2)" />
      <path d="M-9,0 L-6,-19 Q0,-25 6,-19 L9,0 Z" fill={hue(VOICE_HUE)} />
    </g>
  );
}

/** A loudspeaker from above, its front towards the middle seat. */
function Speaker({ x, turn, colour }: { x: number; turn: number; colour: string }) {
  return (
    <g transform={`translate(${x.toFixed(1)},${ROOM.line}) rotate(${turn})`}>
      <rect
        x={-10}
        y={-8}
        width={20}
        height={14}
        rx={2}
        fill="var(--bg-surface-2)"
        stroke="currentColor"
        strokeWidth={2}
      />
      <path d="M-7,6 Q0,1 7,6 Z" fill={colour} stroke={colour} />
    </g>
  );
}

/** One loudspeaker's waves, `r` metres out in front, those behind it fainter. */
function Waves({ x, headX, headY, r, colour }: { x: number; headX: number; headY: number; r: number; colour: string }) {
  const towards = Math.atan2(headX - x, headY - ROOM.line);
  const half = (WAVE.wide * Math.PI) / 180;
  const at = (radius: number, a: number) =>
    `${(x + radius * Math.sin(a)).toFixed(1)},${(ROOM.line + radius * Math.cos(a)).toFixed(1)}`;
  return (
    <g fill="none" stroke={colour}>
      {Array.from({ length: WAVE.count }, (_, i) => (r - i * WAVE.apart) * ROOM.m).map((radius, i) =>
        radius < 14 ? null : (
          <path
            key={i}
            d={`M${at(radius, towards - half)} A${radius.toFixed(1)},${radius.toFixed(1)} 0 0 0 ${at(radius, towards + half)}`}
            strokeWidth={i === 0 ? 3 : 1.5}
            strokeOpacity={0.75 - 0.2 * i}
          />
        ),
      )}
    </g>
  );
}

/** The listener from above, larger than to scale, the nose towards the loudspeakers. */
function Listener({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}>
      <circle r={20} fill="transparent" />
      <path d="M-3,-9 L0,-15 L3,-9 Z" className="fill-current" />
      <ellipse cx={-10} rx={2.5} ry={4} className="fill-current" />
      <ellipse cx={10} rx={2.5} ry={4} className="fill-current" />
      <circle r={10} fill="var(--bg-surface-2)" stroke="currentColor" strokeWidth={2.5} />
    </g>
  );
}

/**
 * The room from above, at the moment the first wave reaches the head: the loudspeakers, how far each one's wave has
 * come, the listener, to be dragged sideways, and the voice on the line between them where nothing stands.
 */
export function SceneView({
  room,
  shown,
  onSeat,
}: {
  room: Stereo;
  shown: StereoFigures;
  onSeat?: (cm: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const held = useRef(false);
  const half = (room.base_m / 2) * ROOM.m;
  const headX = ROOM.cx + (room.seat_cm / 100) * ROOM.m;
  const headY = ROOM.line + (room.base_m * Math.sqrt(3) * ROOM.m) / 2;
  // How far, in metres, each loudspeaker's sound starts behind the other's, and how far the first has come at the head.
  const behind = (room.lead_ms / 1000) * SOUND_M_S;
  const [leftLate, rightLate] = [Math.max(0, behind), Math.max(0, -behind)];
  const come = Math.min(shown.left_m + leftLate, shown.right_m + rightLate);
  const sides = [
    { key: "left", x: ROOM.cx - half, turn: -30, r: come - leftLate, d: shown.left_m, colour: hue(LEFT_HUE) },
    { key: "right", x: ROOM.cx + half, turn: 30, r: come - rightLate, d: shown.right_m, colour: hue(RIGHT_HUE) },
  ] as const;
  const drag = (event: PointerEvent<SVGSVGElement>) => {
    const p = held.current ? svgPoint(event.currentTarget, event.clientX, event.clientY) : null;
    if (p) onSeat?.(Math.round(((p[0] - ROOM.cx) / ROOM.m) * 100));
  };
  const release = () => {
    held.current = false;
  };
  return (
    <svg
      viewBox={`0 0 ${ROOM.width} ${ROOM.height}`}
      role="img"
      aria-label={t("experiments.stereo.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      onPointerMove={onSeat ? drag : undefined}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <line
        x1={ROOM.cx - half}
        x2={ROOM.cx + half}
        y1={ROOM.line}
        y2={ROOM.line}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 4"
      />
      <line x1={ROOM.cx} x2={ROOM.cx} y1={ROOM.line - 5} y2={ROOM.line + 5} stroke="currentColor" />
      <circle
        cx={ROOM.cx}
        cy={headY}
        r={14}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.6}
        strokeDasharray="3 3"
      />
      {sides.map((s) => (
        <g key={s.key}>
          <line x1={s.x} y1={ROOM.line} x2={headX} y2={headY} stroke={s.colour} strokeOpacity={0.6} />
          <Waves x={s.x} headX={headX} headY={headY} r={s.r} colour={s.colour} />
          <Speaker x={s.x} turn={s.turn} colour={s.colour} />
        </g>
      ))}
      {sides.map((s) => (
        <text
          key={s.key}
          x={(s.x + headX) / 2 + (s.key === "left" ? -10 : 10)}
          y={(ROOM.line + headY) / 2 + 8}
          fontSize={12}
          textAnchor={s.key === "left" ? "end" : "start"}
          className="fill-current"
          stroke="var(--bg-surface-2)"
          strokeWidth={8}
          paintOrder="stroke"
        >
          {`${formatNumber(s.d, 2, locale)} m`}
        </text>
      ))}
      <Voice x={ROOM.cx + (shown.shift / 100) * half} />
      <g
        ref={onSeat ? holdTouch : undefined}
        className={onSeat ? "cursor-grab text-primary" : "text-primary"}
        onPointerDown={(event) => {
          if (!onSeat) return;
          event.currentTarget.ownerSVGElement?.setPointerCapture?.(event.pointerId);
          held.current = true;
        }}
      >
        <Listener x={headX} y={headY} />
      </g>
    </svg>
  );
}

/** Both charts' frame, in its own units. */
const PLOT = { width: 400, height: 210, left: 58, right: 386, top: 26, base: 176 } as const;

/** Where the voice stands from every seat beside this one, all else as it is set. */
export function SeatChart({ room, shown }: { room: Stereo; shown: StereoFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.stereo.chart.${key}`);
  const x = (cm: number) => PLOT.left + ((cm + SEAT_MOST) / (2 * SEAT_MOST)) * (PLOT.right - PLOT.left);
  const y = (percent: number) => PLOT.base - ((percent + 100) / 200) * (PLOT.base - PLOT.top);
  const seats = Array.from({ length: 401 }, (_, i) => -SEAT_MOST + i / 2);
  const line = seats.map((cm) => `${x(cm).toFixed(1)},${y(figures({ ...room, seat_cm: cm }).shift).toFixed(1)}`);
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.stereo.view_seats")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={6} y={14} fontSize={11} className="fill-current">
        {c("place")}
      </text>
      {(
        [
          [100, "right"],
          [0, "middle"],
          [-100, "left"],
        ] as const
      ).map(([percent, key]) => (
        <g key={key}>
          <line
            x1={PLOT.left}
            x2={PLOT.right}
            y1={y(percent)}
            y2={y(percent)}
            stroke="currentColor"
            strokeOpacity={0.4}
            strokeDasharray="3 3"
          />
          <text x={PLOT.left - 6} y={y(percent) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {c(key)}
          </text>
        </g>
      ))}
      <polyline points={line.join(" ")} fill="none" stroke={hue(VOICE_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      <line
        x1={x(room.seat_cm)}
        x2={x(room.seat_cm)}
        y1={PLOT.top}
        y2={PLOT.base}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <circle cx={x(room.seat_cm)} cy={y(shown.shift)} r={5} fill={hue(VOICE_HUE)} stroke="currentColor" />
      {[-100, -50, 0, 50, 100].map((cm) => (
        <text
          key={cm}
          x={x(cm)}
          y={PLOT.base + 14}
          fontSize={11}
          textAnchor={cm === 100 ? "end" : cm === -100 ? "start" : "middle"}
          className="fill-current"
        >
          {formatNumber(cm, 0, locale)}
        </text>
      ))}
      <text
        x={(PLOT.left + PLOT.right) / 2}
        y={PLOT.height - 5}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {c("seat")}
      </text>
    </svg>
  );
}

/** What Sengpiel's 25 listeners said in 1992: the difference in level, dB, and the shift, percent. */
const LISTENERS = [
  [0, 0],
  [3, 25],
  [6.5, 50],
  [11, 75],
  [18, 100],
] as const;
const LEVELS_TO = 18;

/** The shift over the difference in level: the page's straight line, the listeners, and the tangent law. */
export function LevelChart({ room }: { room: Stereo }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.stereo.levels.${key}`);
  const x = (db: number) => PLOT.left + (db / LEVELS_TO) * (PLOT.right - PLOT.left - 6);
  const y = (percent: number) => PLOT.base - (percent / 100) * (PLOT.base - PLOT.top);
  // Up to the slider's 10 dB, which is also as far as the source's straight line goes.
  const law = Array.from({ length: 41 }, (_, i) => i / 4).map(
    (db) => `${x(db).toFixed(1)},${y(figures({ ...room, seat_cm: 0, lead_ms: 0, level_db: db }).tangent).toFixed(1)}`,
  );
  const straight = STRAIGHT_PERCENT / PER_DB;
  return (
    <svg
      viewBox={`0 0 ${PLOT.width} ${PLOT.height}`}
      role="img"
      aria-label={t("experiments.stereo.view_levels")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
      data-no-dock
    >
      <text x={6} y={14} fontSize={11} className="fill-current">
        {c("shift")}
      </text>
      {[0, 50, 100].map((percent) => (
        <g key={percent}>
          <line
            x1={PLOT.left}
            x2={PLOT.right}
            y1={y(percent)}
            y2={y(percent)}
            stroke="currentColor"
            strokeOpacity={0.3}
          />
          <text x={PLOT.left - 6} y={y(percent) + 4} fontSize={11} textAnchor="end" className="fill-current">
            {`${formatNumber(percent, 0, locale)} %`}
          </text>
        </g>
      ))}
      <line x1={x(0)} y1={y(0)} x2={x(straight)} y2={y(STRAIGHT_PERCENT)} stroke={hue(VOICE_HUE)} strokeWidth={3} />
      <line
        x1={x(straight)}
        y1={y(STRAIGHT_PERCENT)}
        x2={x(100 / PER_DB)}
        y2={y(100)}
        stroke={hue(VOICE_HUE)}
        strokeWidth={1}
      />
      <polyline points={law.join(" ")} fill="none" stroke={hue(RIGHT_HUE)} strokeWidth={2.5} strokeDasharray="6 4" />
      {LISTENERS.map(([db, percent]) => (
        <circle
          key={db}
          cx={x(db)}
          cy={y(percent)}
          r={4.5}
          fill="var(--bg-surface-2)"
          stroke="currentColor"
          strokeWidth={2}
        />
      ))}
      {[0, 6, 12, 18].map((db) => (
        <text key={db} x={x(db)} y={PLOT.base + 14} fontSize={11} textAnchor="middle" className="fill-current">
          {formatNumber(db, 0, locale)}
        </text>
      ))}
      <text
        x={(PLOT.left + PLOT.right) / 2}
        y={PLOT.height - 5}
        fontSize={11}
        textAnchor="middle"
        className="fill-current"
      >
        {c("level")}
      </text>
    </svg>
  );
}

/** The trick's setting, and its frame: each ear's middle line, a pressure of one, the time's ends, µs. */
const TRICK_DB = 10;
const EAR = {
  width: 400,
  height: 250,
  left: 12,
  right: 388,
  ears: { left: 72, right: 180 },
  one: 36,
  from: -900,
  to: 900,
};

/** One low tone at both ears: from each loudspeaker thin, their sum bold, its crest marked. */
export function TrickView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const heard = ears(TRICK_DB);
  const near = heard.apart_us / 2;
  const weak = 10 ** (-TRICK_DB / 20);
  const x = (us: number) => EAR.left + ((us - EAR.from) / (EAR.to - EAR.from)) * (EAR.right - EAR.left);
  const swing = (us: number) => Math.cos(2e-6 * Math.PI * TONE_HZ * us);
  const times = Array.from({ length: 121 }, (_, i) => EAR.from + (i * (EAR.to - EAR.from)) / 120);
  const wave = (middle: number, of: (us: number) => number) =>
    times.map((us) => `${x(us).toFixed(1)},${(middle - EAR.one * of(us)).toFixed(1)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${EAR.width} ${EAR.height}`}
      role="img"
      aria-label={t("experiments.stereo.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {(["left", "right"] as const).map((ear) => {
        const middle = EAR.ears[ear];
        // The ear's own loudspeaker comes first: a time on the drawing's axis, naught being the head's middle.
        const [leftAt, rightAt] = ear === "left" ? [-near, near] : [near, -near];
        const crest = ear === "left" ? heard.late_us / 2 : -heard.late_us / 2;
        const top = middle - EAR.one * (weak * swing(crest - leftAt) + swing(crest - rightAt));
        return (
          <g key={ear} fill="none">
            <line x1={EAR.left} x2={EAR.right} y1={middle} y2={middle} stroke="currentColor" strokeOpacity={0.3} />
            <polyline
              points={wave(middle, (us) => weak * swing(us - leftAt))}
              stroke={hue(LEFT_HUE)}
              strokeWidth={1.5}
            />
            <polyline points={wave(middle, (us) => swing(us - rightAt))} stroke={hue(RIGHT_HUE)} strokeWidth={1.5} />
            <polyline
              points={wave(middle, (us) => weak * swing(us - leftAt) + swing(us - rightAt))}
              stroke="currentColor"
              strokeWidth={3}
            />
            <line x1={x(crest)} x2={x(crest)} y1={top} y2={middle + 30} stroke="currentColor" strokeDasharray="4 3" />
            <text x={EAR.left + 4} y={middle - 50} fontSize={12} className="fill-current">
              {t(`experiments.stereo.trick.${ear}`)}
            </text>
          </g>
        );
      })}
      <text
        x={EAR.width / 2}
        y={EAR.height - 10}
        fontSize={12}
        fontWeight={700}
        textAnchor="middle"
        className="fill-current"
      >
        {t("experiments.stereo.trick.late", { us: formatNumber(heard.late_us, 0, locale) })}
      </text>
    </svg>
  );
}
