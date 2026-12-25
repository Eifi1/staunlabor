/**
 * The drawings of the bridge that twisted: `SceneView`, `TraceChart`, `TrickView`.
 *
 * Apart from `flutter-page.tsx` from the first line (the size limits, Marcel, 2026-12-11): the page holds
 * the state and the play, `flutter-sections.tsx` the text below it, and this file the drawings. Every
 * angle is the port's (`simulate/flutter.ts`). The deck is to scale, 11.9 m wide with girders 2.4 m high;
 * the swirls are a sketch after Larsen's picture, worked out here: no figure comes from them.
 */

import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { DEPTH_M, MOST_RAD, WIDTH_M, WINDS_M_S, figures, type Deck, type Twist } from "./simulate/flutter";
import { STAGE, VIEW_FRAME } from "./stage";

const WIND_HUE = 2;
const DECK_HUE = 0;
const STIFF_HUE = 3;
const TWIST_HUE = 4;

const DEG = 180 / Math.PI;
const KMH = 3.6;
const points = (list: readonly (readonly [number, number])[]) =>
  list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

/** One moment of the deck's track, as the chart keeps it: the time, s, and the angle, rad. */
export interface Moment {
  t: number;
  angle: number;
}

/** The scene in its own units: the deck's middle, its half width and half height. */
const SCENE = { width: 480, height: 300, x: 240, y: 145, half: 115, deep: (115 * DEPTH_M) / WIDTH_M } as const;
/** The twist from which the swirls are drawn in full, rad. */
const FULL_SWIRL = 0.17;
/** How fast a swirl drifts over the deck, as a share of the wind (Larsen, in Green and Unruh 2006), and how many of the
 *  newest the drawing keeps on either face. */
const DRIFT = 0.25;
const SWIRLS = 2;

/** A swirl on the deck: on its upper face or its lower one, and how far from the windward edge, 0 to 1. */
interface Swirl {
  above: boolean;
  along: number;
}

/** The swirls on the deck at this moment; none without wind. The twist is `size·cos(phase)`, the windward edge up, so
 *  that edge rises through the level at three quarters of a turn, when one forms above, and sinks through it at one. */
function swirls(deck: Deck, twist: Twist): Swirl[] {
  const speed = DRIFT * figures(deck).reduced;
  if (speed === 0) return [];
  return [true, false]
    .flatMap((above) => {
      const turns = twist.phase / (2 * Math.PI) - (above ? 0.75 : 0.25);
      const since = turns - Math.floor(turns);
      return Array.from({ length: SWIRLS }, (_, older) => ({ above, along: speed * (since + older) }));
    })
    .filter((swirl) => swirl.along <= 1);
}

/** Three arrows from the left, as long as the wind is strong; none without wind. */
function Wind({ wind }: { wind: number }) {
  const hue = useChartHue();
  if (wind === 0) return null;
  const tip = 14 + 14 + (70 * wind) / WINDS_M_S[1];
  return (
    <g stroke={hue(WIND_HUE)} fill={hue(WIND_HUE)}>
      {[80, 145, 210].map((y) => (
        <g key={y}>
          <line x1={14} y1={y} x2={tip - 8} y2={y} strokeWidth={3} />
          <path d={`M${tip - 10},${y - 6} L${tip},${y} L${tip - 10},${y + 6} Z`} stroke="none" />
        </g>
      ))}
    </g>
  );
}

/** One swirl between the girders, turning over with the wind above and the other way round below. */
function SwirlMark({ swirl }: { swirl: Swirl }) {
  const hue = useChartHue();
  const room = SCENE.half - 16;
  const x = -room + 2 * room * swirl.along;
  return (
    <path
      transform={`translate(${x.toFixed(1)} ${swirl.above ? -17 : 17}) scale(1 ${swirl.above ? 1 : -1})`}
      d="M-11,0 A11,11 0 0 1 11,0 A8.5,8.5 0 0 1 -6,0 A5,5 0 0 1 4,0"
      fill="none"
      stroke={hue(WIND_HUE)}
      strokeWidth={2.4}
    />
  );
}

/** The deck in section between its hangers, the wind from the left, twisted as far as it is at this moment. */
export function SceneView({ deck, twist, seconds }: { deck: Deck; twist: Twist; seconds: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string, o?: Record<string, string>) => t(`experiments.flutter.scene.${key}`, o);
  const angle = twist.size * Math.cos(twist.phase);
  const { x, y, half, deep } = SCENE;
  // The girders' upper ends, where the hangers hold: turned clockwise, the windward edge up.
  const ends = [-half, half].map((dx) => ({
    x: x + dx * Math.cos(angle) + deep * Math.sin(angle),
    y: y + dx * Math.sin(angle) - deep * Math.cos(angle),
  }));
  const whole = Math.floor(seconds);
  const clock = `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.flutter.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Wind wind={deck.wind_m_s} />
      <line
        x1={x - half - 8}
        y1={y}
        x2={x + half + 8}
        y2={y}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 4"
      />
      {ends.map((end, k) => (
        <line key={k} x1={end.x} y1={0} x2={end.x} y2={end.y} stroke="currentColor" strokeWidth={2} />
      ))}
      <g transform={`rotate(${(angle * DEG).toFixed(2)} ${x} ${y}) translate(${x} ${y})`}>
        <rect x={-half} y={-3} width={2 * half} height={6} fill={hue(DECK_HUE)} stroke="currentColor" />
        {[-half, half - 7].map((left) => (
          <rect key={left} x={left} y={-deep} width={7} height={2 * deep} fill={hue(DECK_HUE)} stroke="currentColor" />
        ))}
        <g opacity={Math.min(1, twist.size / FULL_SWIRL).toFixed(2)}>
          {swirls(deck, twist).map((swirl, k) => (
            <SwirlMark key={k} swirl={swirl} />
          ))}
        </g>
      </g>
      <g fontSize={15} fontWeight={600} className="fill-current">
        <text x={14} y={284}>
          {w("wind", { kmh: formatNumber(deck.wind_m_s * KMH, 0, locale) })}
        </text>
        <text x={466} y={284} textAnchor="end">
          {w("twist", { deg: formatNumber(twist.size * DEG, 1, locale) })}
        </text>
        <text x={466} y={24} textAnchor="end">
          {clock}
        </text>
      </g>
    </svg>
  );
}

/** The seconds the track shows, and the page keeps. */
export const TRACK_S = 240;
const TRACE = { width: 340, height: 190, left: 34, right: 328, middle: 86, half: 68, most: 45 } as const;

/** The deck's angle over the last four minutes; the page's limits dashed. */
export function TraceChart({ track }: { track: readonly Moment[] }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const { left, right, middle, half, most } = TRACE;
  const from = Math.max(0, track[track.length - 1].t - TRACK_S);
  const x = (s: number) => left + ((s - from) / TRACK_S) * (right - left);
  const y = (deg: number) => middle - (deg / most) * half;
  const limit = Math.round(MOST_RAD * DEG);
  const minutes = Array.from({ length: 5 }, (_, k) => Math.ceil(from / 60) + k).filter((m) => m * 60 <= from + TRACK_S);
  return (
    <svg
      viewBox={`0 0 ${TRACE.width} ${TRACE.height}`}
      role="img"
      aria-label={t("experiments.flutter.view_trace")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[-limit, 0, limit].map((deg) => (
        <g key={deg}>
          <line
            x1={left}
            y1={y(deg)}
            x2={right}
            y2={y(deg)}
            stroke="currentColor"
            strokeOpacity={0.6}
            strokeDasharray={deg ? "4 3" : undefined}
          />
          <text x={left - 5} y={y(deg) + 3} fontSize={10} textAnchor="end" className="fill-current">
            {`${deg < 0 ? "−" : ""}${Math.abs(deg)}°`}
          </text>
        </g>
      ))}
      <polyline
        points={points(track.map((m) => [x(m.t), y(m.angle * DEG)]))}
        fill="none"
        stroke={hue(TWIST_HUE)}
        strokeWidth={1.8}
      />
      {minutes.map((m) => (
        <text key={m} x={x(m * 60)} y={168} fontSize={10} textAnchor="middle" className="fill-current">
          {m}
        </text>
      ))}
      <text x={right} y={183} fontSize={10} textAnchor="end" className="fill-current">
        {t("experiments.flutter.trace.axis_time")}
      </text>
    </svg>
  );
}

const TRICK = { width: 340, height: 262, left: 30, right: 328, top: 26, bottom: 178, winds: 100 } as const;
/** The chart's lowest and highest share, percent. */
const SHARES = [-0.5, 2.5] as const;

const trickX = (kmh: number) => TRICK.left + (kmh / TRICK.winds) * (TRICK.right - TRICK.left);
const trickY = (share: number) =>
  TRICK.bottom - ((100 * share - SHARES[0]) / (SHARES[1] - SHARES[0])) * (TRICK.bottom - TRICK.top);

/** What the air feeds into one deck over the wind, dashed where the measured curve has ended. */
function FedLine({ deck, colour }: { deck: Deck; colour: string }) {
  const all = Array.from({ length: TRICK.winds + 1 }, (_, kmh) => {
    const { fed, beyond } = figures({ ...deck, wind_m_s: kmh / KMH });
    return { beyond, at: [trickX(kmh), trickY(fed)] as const };
  });
  const measured = all.filter((p) => !p.beyond).map((p) => p.at);
  const kept = all.slice(Math.max(0, measured.length - 1)).map((p) => p.at);
  return (
    <g fill="none" stroke={colour} strokeWidth={2.4}>
      <polyline points={points(measured)} />
      {kept.length > 1 && <polyline points={points(kept)} strokeDasharray="5 4" />}
    </g>
  );
}

/** Where the air feeds in as much as the deck takes out: a dot and its wind. */
function Crossing({ deck, colour }: { deck: Deck; colour: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const kmh = figures(deck).critical_m_s * KMH;
  const y = trickY(deck.damping);
  return (
    <g>
      <circle cx={trickX(kmh)} cy={y} r={4} fill={colour} stroke="currentColor" />
      <text x={trickX(kmh) - 7} y={y - 7} fontSize={11} fontWeight={600} textAnchor="end" className="fill-current">
        {t("experiments.flutter.trick.kmh", { n: formatNumber(kmh, 0, locale) })}
      </text>
    </g>
  );
}

/** What the air feeds in over the wind, for the old deck and one four times as stiff, against what the deck takes out. */
export function TrickView({ start }: { start: Deck }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.flutter.trick.${key}`);
  const { left, right, bottom } = TRICK;
  const stiff = { ...start, stiffness: 4 };
  const own = trickY(start.damping);
  const legend = [
    { key: "old", colour: hue(DECK_HUE), dash: undefined },
    { key: "stiff", colour: hue(STIFF_HUE), dash: undefined },
    { key: "own", colour: "currentColor", dash: "2 3" },
  ] as const;
  return (
    <svg
      viewBox={`0 0 ${TRICK.width} ${TRICK.height}`}
      role="img"
      aria-label={t("experiments.flutter.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <g fontSize={10} className="fill-current">
        <text x={left} y={14}>
          {w("axis_share")}
        </text>
        {[0, 1, 2].map((share) => (
          <text key={share} x={left - 5} y={trickY(share / 100) + 3} textAnchor="end">
            {share}
          </text>
        ))}
        {[0, 20, 40, 60, 80, 100].map((kmh) => (
          <text key={kmh} x={trickX(kmh)} y={bottom + 13} textAnchor="middle">
            {kmh}
          </text>
        ))}
        <text x={right} y={bottom + 27} textAnchor="end">
          {w("axis_wind")}
        </text>
        {legend.map(({ key, colour, dash }, k) => (
          <g key={key}>
            <line
              x1={left}
              y1={217 + 15 * k}
              x2={left + 22}
              y2={217 + 15 * k}
              stroke={colour}
              strokeWidth={2.4}
              strokeDasharray={dash}
            />
            <text x={left + 29} y={220 + 15 * k}>
              {w(key)}
            </text>
          </g>
        ))}
      </g>
      <line x1={left} y1={trickY(0)} x2={right} y2={trickY(0)} stroke="currentColor" strokeOpacity={0.6} />
      <line x1={left} y1={own} x2={right} y2={own} stroke="currentColor" strokeWidth={2} strokeDasharray="2 3" />
      <FedLine deck={start} colour={hue(DECK_HUE)} />
      <FedLine deck={stiff} colour={hue(STIFF_HUE)} />
      <Crossing deck={start} colour={hue(DECK_HUE)} />
      <Crossing deck={stiff} colour={hue(STIFF_HUE)} />
    </svg>
  );
}
