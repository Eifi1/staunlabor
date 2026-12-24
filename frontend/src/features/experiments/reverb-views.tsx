/**
 * The drawings of the ringing hall's page: `HallView`, `DecayChart`, `FoggChart`.
 *
 * Apart from `reverb-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `reverb-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/reverb.ts`).
 */

import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  clapAt,
  decay,
  DOTS,
  FALL_DB,
  FOGG,
  foggS,
  FOLLOWED,
  MATERIALS,
  onFloor,
  placeAt,
  type ReverbFigures,
  type Room,
  type Way,
} from "./simulate/reverb";
import { STAGE, VIEW_FRAME } from "./stage";

/** The scene in its own units: the room's middle, its floor, and the most it fills. */
const SCENE = { width: 560, height: 270, cx: 280, floor: 232, wide: 440, tall: 188 };
/** The dots' hue, the swallowing material's and the people's; Eyring's line in the chart. */
const DOT_HUE = 2;
const SOFT_HUE = 1;
const LINE_HUE = 4;
/** How thick a lining is drawn, and a head's room along the floor. */
const LINING = 6;
const HEAD = 7;

/** A lining on one face: the fuller its colour, the more of the sound the material swallows. */
function Lining({
  x,
  y,
  width,
  height,
  share,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  share: number;
}) {
  const hue = useChartHue();
  return (
    <rect x={x} y={y} width={width} height={height} fill={hue(SOFT_HUE)} fillOpacity={Math.min(1, 0.08 + share)} />
  );
}

/** A row of people from `x0` to `x1`, their feet at `y`, `tall` high: as many as there are, or as fit. */
function Row({ count, x0, x1, y, tall }: { count: number; x0: number; x1: number; y: number; tall: number }) {
  const step = Math.max(HEAD, tall * 0.5);
  const shown = Math.min(count, Math.max(1, Math.floor((x1 - x0) / step)));
  const r = Math.max(1.8, Math.min(9, tall * 0.13));
  const apart = (x1 - x0) / shown;
  return (
    <g className="fill-current" fillOpacity={0.6} aria-hidden>
      {Array.from({ length: shown }, (_, k) => {
        const x = x0 + (k + 0.5) * apart;
        return (
          <g key={k}>
            <circle cx={x} cy={y - tall + r} r={r} />
            <rect
              x={x - r * 1.2}
              y={y - tall + 2 * r}
              width={r * 2.4}
              height={Math.max(1, tall - 2 * r)}
              rx={r * 0.8}
            />
          </g>
        );
      })}
    </g>
  );
}

/** The one who claps, standing, 1.7 m (or as high as a low room lets him). */
function Clapper({ x, y, tall }: { x: number; y: number; tall: number }) {
  const r = tall * 0.075;
  return (
    <g stroke="currentColor" strokeWidth={Math.max(1, tall * 0.045)} strokeLinecap="round" fill="none" aria-hidden>
      <circle cx={x} cy={y - tall + r} r={r} className="fill-current" />
      <path d={`M${x},${y - tall + 2 * r} L${x},${y - tall * 0.45}`} />
      <path d={`M${x - tall * 0.12},${y} L${x},${y - tall * 0.45} L${x + tall * 0.12},${y}`} />
      <path d={`M${x},${y - tall * 0.76} L${x + tall * 0.2},${y - tall * 0.8}`} />
    </g>
  );
}

/** The dots at `clock`, from the side: the paler, the less energy is left to them. */
function Dots({
  ways,
  clock,
  at,
}: {
  ways: readonly Way[];
  clock: number;
  at: (x: number, z: number) => [number, number];
}) {
  const hue = useChartHue();
  // As many as are counted in a hard room, evenly out of those counted here.
  const every = ways.length / DOTS;
  return (
    <g fill={hue(DOT_HUE)}>
      {Array.from({ length: DOTS }, (_, k) => {
        const { x, z, db } = placeAt(ways[k * every], clock);
        if (db < -FALL_DB) return null;
        const [cx, cy] = at(x, z);
        return <circle key={k} cx={cx.toFixed(1)} cy={cy.toFixed(1)} r={2.3} fillOpacity={1 + (0.9 * db) / FALL_DB} />;
      })}
    </g>
  );
}

/**
 * The room from the side, along its length, always as large as fits, so the
 * people in it show its size: the linings in the colour of what they swallow,
 * people on the floor and, where it is full, on a gallery, the cushions, the one
 * who claps and the bits of sound on their way.
 */
export function HallView({
  room,
  ways,
  clock,
  level,
}: {
  room: Room;
  ways: readonly Way[];
  /** Seconds since the clap; null before it. */
  clock: number | null;
  /** The dots' level at the clock, dB. */
  level: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const scale = Math.min(SCENE.wide / room.length_m, SCENE.tall / room.height_m);
  const wide = room.length_m * scale;
  const tall = room.height_m * scale;
  const left = SCENE.cx - wide / 2;
  const top = SCENE.floor - tall;
  const at = (x: number, z: number): [number, number] => [left + x * scale, SCENE.floor - z * scale];
  const seated = Math.min(1.25, room.height_m * 0.6) * scale;
  const below = Math.floor(onFloor(room));
  const gallery = SCENE.floor - tall * 0.5;
  const stack = Math.min(12, Math.ceil(room.cushions_m2 / 8));
  const cushion = Math.min(wide / 14, 0.9 * scale);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.reverb.view_hall")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Lining x={left - LINING} y={top} width={LINING} height={tall} share={MATERIALS[room.walls]} />
      <Lining x={left + wide} y={top} width={LINING} height={tall} share={MATERIALS[room.walls]} />
      <Lining x={left} y={top - LINING} width={wide} height={LINING} share={MATERIALS[room.ceiling]} />
      <Lining x={left} y={SCENE.floor} width={wide} height={LINING} share={MATERIALS[room.floor]} />
      <rect x={left} y={top} width={wide} height={tall} fill="none" stroke="currentColor" strokeWidth={1.5} />
      {Array.from({ length: stack }, (_, k) => (
        <rect
          key={k}
          x={left + wide - (k + 1) * cushion}
          y={SCENE.floor - 0.22 * scale - 1}
          width={cushion * 0.9}
          height={0.22 * scale + 1}
          rx={1.5}
          className="fill-current"
          fillOpacity={0.35}
        />
      ))}
      {below > 0 && <Row count={below} x0={left + 2} x1={left + wide - 2} y={SCENE.floor} tall={seated} />}
      {room.people > below && (
        <>
          <line x1={left} y1={gallery} x2={left + wide} y2={gallery} stroke="currentColor" strokeOpacity={0.5} />
          <Row count={room.people - below} x0={left + 2} x1={left + wide - 2} y={gallery} tall={seated} />
        </>
      )}
      <Clapper x={at(clapAt(room)[0], 0)[0]} y={SCENE.floor} tall={Math.min(1.7, room.height_m * 0.85) * scale} />
      {clock !== null && <Dots ways={ways} clock={clock} at={at} />}
      <text x={12} y={22} fontSize={15} className="fill-current">
        {clock === null ? t("experiments.reverb.play.before") : `${n(clock, 2)} s`}
      </text>
      {clock !== null && (
        <text x={SCENE.width - 12} y={22} fontSize={15} textAnchor="end" className="fill-current">
          {/* Barely quieter is no "−0". */}
          {`${n(level > -0.5 ? 0 : level, 0)} dB`}
        </text>
      )}
      <text x={SCENE.cx} y={SCENE.floor + 26} fontSize={13} textAnchor="middle" className="fill-current">
        {`${n(room.length_m, 1)} m`}
      </text>
      <text x={left + wide + LINING + 5} y={SCENE.floor - tall / 2 + 4} fontSize={13} className="fill-current">
        {`${n(room.height_m, 1)} m`}
      </text>
    </svg>
  );
}

/** The charts' frame in their own units, and how far down the decay is drawn, dB. */
const CHART = { width: 320, height: 196, left: 34, right: 308, top: 22, base: 150 };
const DEEPEST = 70;
const STEPS = 100;

/** A key under a chart: a short piece of its line and its name. */
function Key({ x, name, stroke, dashed = false }: { x: number; name: string; stroke: string; dashed?: boolean }) {
  return (
    <g>
      <line
        x1={x}
        y1={CHART.height - 9}
        x2={x + 16}
        y2={CHART.height - 9}
        stroke={stroke}
        strokeWidth={2}
        strokeDasharray={dashed ? "4 3" : undefined}
      />
      <text x={x + 20} y={CHART.height - 6} fontSize={9} className="fill-current">
        {name}
      </text>
    </g>
  );
}

function Axes({ level, time }: { level: string; time: string }) {
  return (
    <>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      <text x={4} y={11} fontSize={9} className="fill-current">
        {level}
      </text>
      <text x={CHART.right} y={CHART.base + 24} fontSize={9} textAnchor="end" className="fill-current">
        {time}
      </text>
    </>
  );
}

/** How the clap falls silent: Sabine's and Eyring's straight lines, the dots counted, and where the clock is. */
export function DecayChart({
  shown,
  ways,
  clock,
}: {
  shown: ReverbFigures;
  ways: readonly Way[];
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.reverb.chart.${key}`);
  const end = FOLLOWED * shown.sabine_s;
  const x = (s: number) => CHART.left + (Math.min(s, end) / end) * (CHART.right - CHART.left);
  const y = (db: number) => CHART.top + (Math.min(-db, DEEPEST) / DEEPEST) * (CHART.base - CHART.top);
  const points = useMemo(() => {
    const levels = decay(ways, end, STEPS);
    // Down to the chart's foot and no further: below it the line would run along the axis.
    const gone = levels.findIndex((db) => -db >= DEEPEST);
    return levels.slice(0, gone < 0 ? undefined : gone + 1);
  }, [ways, end]);
  const straight = (time: number) => {
    const foot = Math.min(end, (time * DEEPEST) / FALL_DB);
    return { x1: x(0), y1: y(0), x2: x(foot), y2: y((-FALL_DB * foot) / time) };
  };
  const digits = shown.sabine_s < 1 ? 2 : 1;
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.reverb.view_decay")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes level={c("level")} time={c("time")} />
      <line
        x1={CHART.left}
        y1={y(-FALL_DB)}
        x2={CHART.right}
        y2={y(-FALL_DB)}
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeDasharray="2 3"
      />
      <polyline
        points={points.map((db, i) => `${x((end * i) / STEPS).toFixed(1)},${y(db).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={hue(DOT_HUE)}
        strokeWidth={4}
        strokeOpacity={0.55}
      />
      <line {...straight(shown.sabine_s)} stroke="currentColor" strokeWidth={1.6} />
      {shown.eyring_s !== null && (
        <line {...straight(shown.eyring_s)} stroke={hue(LINE_HUE)} strokeWidth={1.6} strokeDasharray="4 3" />
      )}
      {clock !== null && (
        <line x1={x(clock)} y1={CHART.top} x2={x(clock)} y2={CHART.base} stroke="currentColor" strokeOpacity={0.5} />
      )}
      <text x={CHART.left - 4} y={CHART.top + 4} fontSize={9} textAnchor="end" className="fill-current">
        0
      </text>
      <text x={CHART.left - 4} y={y(-FALL_DB) + 3} fontSize={9} textAnchor="end" className="fill-current">
        {formatNumber(-FALL_DB, 0, locale)}
      </text>
      <text x={CHART.left} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
        0
      </text>
      <text x={x(shown.sabine_s)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
        {`${formatNumber(shown.sabine_s, digits, locale)} s`}
      </text>
      <Key x={CHART.left} name={c("dots")} stroke={hue(DOT_HUE)} />
      <Key x={CHART.left + 96} name="Sabine" stroke="currentColor" />
      <Key x={CHART.left + 176} name="Eyring" stroke={hue(LINE_HUE)} dashed />
    </svg>
  );
}

/** The trick's chart: metres of cushion along, seconds up. */
const FOGG_SPAN = { metres: 250, seconds: 7 };

/** Sabine's lecture-room: his fourteen readings as he brought cushions in, and the page's formula through them. */
export function FoggChart() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const c = (key: string) => t(`experiments.reverb.fogg.${key}`);
  const x = (m: number) => CHART.left + (m / FOGG_SPAN.metres) * (CHART.right - CHART.left);
  const y = (s: number) => CHART.base - (s / FOGG_SPAN.seconds) * (CHART.base - CHART.top);
  const line = Array.from({ length: 51 }, (_, i) => (FOGG_SPAN.metres * i) / 50);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.reverb.view_fogg")}
      data-no-dock
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Axes level={c("seconds")} time={c("metres")} />
      <polyline
        points={line.map((m) => `${x(m).toFixed(1)},${y(foggS(m)).toFixed(1)}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
      />
      {FOGG.map(([m, s]) => (
        <circle key={m} cx={x(m)} cy={y(s)} r={3.2} fill={hue(DOT_HUE)} />
      ))}
      {[0, 100, 200].map((m) => (
        <text key={m} x={x(m)} y={CHART.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
          {formatNumber(m, 0, locale)}
        </text>
      ))}
      {[2, 4, 6].map((s) => (
        <text key={s} x={CHART.left - 4} y={y(s) + 3} fontSize={9} textAnchor="end" className="fill-current">
          {formatNumber(s, 0, locale)}
        </text>
      ))}
      <circle cx={CHART.left + 8} cy={CHART.height - 9} r={3.2} fill={hue(DOT_HUE)} />
      <text x={CHART.left + 20} y={CHART.height - 6} fontSize={9} className="fill-current">
        {c("read")}
      </text>
      <Key x={CHART.left + 150} name={c("line")} stroke="currentColor" />
    </svg>
  );
}
