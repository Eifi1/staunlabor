/**
 * The drawings of where did the earth shake?: `MapView`, `RecordsView`, `TrickView`.
 *
 * Apart from `quake-page.tsx` from the first line (the size limits, Marcel,
 * 2026-12-11): the page holds the state and the play, `quake-sections.tsx` the
 * text below it, and this file the drawings. Every number drawn is the port's
 * (`simulate/quake.ts`); the seismograms' wiggles are drawn, only where they
 * start and their largest swing are the port's.
 */

import type { KeyboardEvent, MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { svgPoint } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  MAP_EAST_KM,
  MAP_NORTH_KM,
  crossings,
  frontKm,
  type Point,
  type Quake,
  type QuakeFigures,
  type Reading,
} from "./simulate/quake";
import { STAGE, VIEW_FRAME } from "./stage";

const P_HUE = 1;
const S_HUE = 4;
const CIRCLE_HUE = 2;
/** The keys' step on the map, km; with Shift, four of them. */
const KEY_KM = 5;

/**
 * Switzerland's border (Natural Earth 1:50m, public domain), laid flat as the
 * stations are, about 46.8° N, 8.2° E, and thinned to 1.5 km: km east and north
 * of the map's middle, in pairs.
 */
const BORDER_KM = [
  -170, -65, -160, -58, -158, -47, -163, -41, -162, -38, -155, -21, -136, -5, -133, 16, -117, 25, -91, 58, -99, 66, -94,
  73, -87, 77, -81, 77, -76, 70, -65, 70, -59, 73, -54, 83, -44, 88, -38, 86, -21, 85, -8, 86, 0, 90, 19, 89, 28, 93,
  27, 96, 16, 96, 18, 104, 24, 108, 32, 107, 40, 100, 45, 102, 52, 95, 75, 97, 109, 74, 98, 41, 98, 29, 108, 29, 125,
  23, 128, 15, 147, 6, 164, 21, 169, 18, 172, 11, 167, -15, 170, -20, 170, -28, 158, -26, 152, -20, 144, -22, 140, -35,
  145, -49, 147, -62, 140, -62, 132, -49, 128, -48, 110, -56, 101, -55, 98, -50, 93, -35, 84, -34, 81, -36, 80, -57, 61,
  -87, 64, -103, 63, -106, 57, -108, 54, -104, 52, -98, 44, -89, 47, -80, 34, -77, 20, -62, 17, -39, 13, -39, -8, -59,
  -6, -71, -16, -87, -31, -98, -50, -91, -66, -99, -82, -102, -87, -100, -109, -71, -105, -58, -110, -43, -123, -40,
  -135, -41, -143, -45, -150, -52, -147, -61, -152, -67, -161, -73, -167, -73, -170, -72,
];
const BORDER_PATH =
  BORDER_KM.reduce((path, v, i) => (i % 2 === 0 ? `${path}${i === 0 ? "M" : " L"}${v},` : `${path}${-v}`), "") + " Z";

/** A swing in µm with three digits at most, as the tiles and the drawings write it. */
export function micrometres(nm: number, locale: string): string {
  const um = nm / 1000;
  const digits = Math.min(4, Math.max(0, 2 - Math.floor(Math.log10(Math.max(um, 1e-9)))));
  return `${formatNumber(um, digits, locale)} µm`;
}

/** Which stations' S waves have arrived by `clock`, in the order they arrived. */
export function arrived(shown: QuakeFigures, clock: number): Reading[] {
  return shown.readings.filter((r) => r.s_s <= clock).sort((a, b) => a.s_s - b.s_s);
}

/** A station: a triangle, filled once the P wave has come, and its place. */
function StationMark({ r, felt, name }: { r: Reading; felt: boolean; name: string }) {
  const [x, y] = [r.east_km, -r.north_km];
  return (
    <g>
      <path
        d={`M${x},${y - 6} L${x + 5.5},${y + 4} L${x - 5.5},${y + 4} Z`}
        className={felt ? "fill-current" : "fill-none"}
        stroke="currentColor"
        strokeWidth={1.4}
      />
      <text x={x + 8} y={y + 4} fontSize={11} className="fill-current">
        {name}
      </text>
    </g>
  );
}

/** The epicentre: a star. */
function Star({ east, north, color }: { east: number; north: number; color: string }) {
  const points = Array.from({ length: 10 }, (_, k) => {
    const a = (Math.PI * k) / 5 - Math.PI / 2;
    const r = k % 2 === 0 ? 7 : 3;
    return `${(east + r * Math.cos(a)).toFixed(2)},${(-north + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
  return <polygon points={points} fill={color} stroke="currentColor" strokeWidth={0.6} />;
}

/** What the circles have found by now: two crossings for two, the place for three. */
function Found({ shown, circles }: { shown: QuakeFigures; circles: Reading[] }) {
  if (circles.length === 2) {
    const [a, b] = circles;
    const two = crossings([a.east_km, a.north_km], a.distance_km, [b.east_km, b.north_km], b.distance_km);
    return (
      <g>
        {two.map(([x, y]: Point) => (
          <circle key={`${x},${y}`} cx={x} cy={-y} r={4} fill="none" stroke="currentColor" strokeWidth={1.6} />
        ))}
      </g>
    );
  }
  if (circles.length < 3) return null;
  const { east_km: x, north_km: y } = shown.located;
  return (
    <g stroke="currentColor" strokeWidth={1.6}>
      <circle cx={x} cy={-y} r={9} fill="none" />
      <line x1={x - 13} y1={-y} x2={x + 13} y2={-y} />
      <line x1={x} y1={-y - 13} x2={x} y2={-y + 13} />
    </g>
  );
}

/**
 * The map: Switzerland's border, three stations of the Swiss network, the
 * epicentre as a star (once found, for a quake whose place is kept back), the
 * P and the S wave along the ground as two rings while they run, and round each
 * station whose S wave has come the circle its lag gives; two circles' two
 * crossings, the three circles' place as a cross. A tap or the arrow keys put
 * the quake elsewhere.
 */
export function MapView({
  quake,
  shown,
  clock,
  end,
  star,
  onPlace,
}: {
  quake: Quake;
  shown: QuakeFigures;
  clock: number;
  end: number;
  star: boolean;
  onPlace?: (east: number, north: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const circles = arrived(shown, clock);
  const running = clock < end;
  const p = running ? frontKm(clock, quake.vp_km_s, quake.depth_km) : null;
  const s = running ? frontKm(clock, quake.vs_km_s, quake.depth_km) : null;
  const clampTo = (east: number, north: number) =>
    onPlace?.(
      Math.round(Math.min(MAP_EAST_KM, Math.max(-MAP_EAST_KM, east))),
      Math.round(Math.min(MAP_NORTH_KM, Math.max(-MAP_NORTH_KM, north))),
    );
  const click = (e: MouseEvent<SVGSVGElement>) => {
    const at = svgPoint(e.currentTarget, e.clientX, e.clientY);
    if (at) clampTo(at[0], -at[1]);
  };
  const keys = (e: KeyboardEvent<SVGSVGElement>) => {
    const step = e.shiftKey ? 4 * KEY_KM : KEY_KM;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    clampTo(quake.east_km + move[0], quake.north_km + move[1]);
  };
  return (
    <svg
      viewBox={`${-MAP_EAST_KM} ${-MAP_NORTH_KM} ${2 * MAP_EAST_KM} ${2 * MAP_NORTH_KM}`}
      role={onPlace ? "group" : "img"}
      tabIndex={onPlace ? 0 : undefined}
      aria-label={t("experiments.quake.view_map")}
      className={`${VIEW_FRAME} ${STAGE.wide} select-none ${onPlace ? "cursor-crosshair" : ""}`}
      onClick={onPlace ? click : undefined}
      onKeyDown={onPlace ? keys : undefined}
    >
      <path d={BORDER_PATH} className="fill-current" fillOpacity={0.06} stroke="currentColor" strokeWidth={1} />
      <g fill="none" strokeWidth={1.6}>
        {p !== null && <circle cx={quake.east_km} cy={-quake.north_km} r={p} stroke={hue(P_HUE)} />}
        {s !== null && <circle cx={quake.east_km} cy={-quake.north_km} r={s} stroke={hue(S_HUE)} strokeWidth={2.4} />}
        {circles.map((r) => (
          <circle
            key={r.code}
            cx={r.east_km}
            cy={-r.north_km}
            r={r.distance_km}
            stroke={hue(CIRCLE_HUE)}
            strokeDasharray="5 3"
          />
        ))}
      </g>
      {star && <Star east={quake.east_km} north={quake.north_km} color={hue(S_HUE)} />}
      <Found shown={shown} circles={circles} />
      {shown.readings.map((r) => (
        <StationMark key={r.code} r={r} felt={r.p_s <= clock} name={t(`experiments.quake.stations.${r.code}`)} />
      ))}
      <g className="fill-current">
        <line x1={-160} y1={100} x2={-110} y2={100} stroke="currentColor" strokeWidth={2} />
        <text x={-135} y={95} fontSize={10} textAnchor="middle">
          50 km
        </text>
      </g>
    </svg>
  );
}

/** The seismograms' frame, in its own units: the label's column, the traces' span, a row's height. */
const REC = { width: 400, label: 82, right: 392, top: 12, row: 66, swing: 24 };

/** A wave's envelope, rising to 1 at `rise` and dying away. */
const envelope = (u: number, rise: number) => (u <= 0 ? 0 : (u / rise) * Math.exp(1 - u / rise));

/** The drawn ground motion at `t`: a weaker, quicker P wave and the S wave, each from its onset. */
function wiggle(r: Reading, t: number): number {
  const p = 0.3 * envelope(t - r.p_s, 0.8) * Math.sin(2 * Math.PI * 1.3 * (t - r.p_s));
  const s = envelope(t - r.s_s, 1.6) * Math.sin(2 * Math.PI * 0.8 * (t - r.s_s));
  return r.amplitude_nm * (p + s);
}

/**
 * The three seismograms: each station's ground motion over the first `end`
 * seconds, written as far as `clock`, every trace to one scale so the nearer
 * station swings wider; the P and the S wave's onsets marked, the lag between
 * them and the distance it gives, and the largest swing.
 */
export function RecordsView({ shown, clock, end }: { shown: QuakeFigures; clock: number; end: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const height = REC.top + 3 * REC.row + 22;
  const x = (s: number) => REC.label + (s / end) * (REC.right - REC.label);
  const most = Math.max(...shown.readings.map((r) => r.amplitude_nm));
  const now = Math.min(clock, end);
  const n = (v: number, d: number) => formatNumber(v, d, locale);
  return (
    <svg
      viewBox={`0 0 ${REC.width} ${height}`}
      role="img"
      aria-label={t("experiments.quake.view_records")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {shown.readings.map((r, row) => {
        const mid = REC.top + row * REC.row + REC.row / 2;
        const samples = Math.max(2, Math.ceil(now / 0.1));
        const trace = Array.from({ length: samples + 1 }, (_, k) => {
          const at = (k * now) / samples;
          return `${x(at).toFixed(1)},${(mid - (REC.swing * wiggle(r, at)) / most).toFixed(1)}`;
        }).join(" ");
        const pX = x(r.p_s);
        const sX = x(r.s_s);
        return (
          <g key={r.code}>
            <text x={6} y={mid - 12} fontSize={12} fontWeight={600} className="fill-current">
              {t(`experiments.quake.stations.${r.code}`)}
            </text>
            <text x={6} y={mid + 1} fontSize={10} className="fill-current">
              {r.code}
            </text>
            <line x1={REC.label} y1={mid} x2={REC.right} y2={mid} stroke="currentColor" strokeOpacity={0.2} />
            <polyline points={trace} fill="none" stroke="currentColor" strokeWidth={1.1} />
            {clock >= r.p_s && (
              <g fill={hue(P_HUE)}>
                <line x1={pX} y1={mid - 28} x2={pX} y2={mid + 28} stroke={hue(P_HUE)} strokeWidth={1.4} />
                <text x={pX + 2} y={mid - 22} fontSize={11} fontWeight={700}>
                  P
                </text>
              </g>
            )}
            {clock >= r.s_s && (
              <g fill={hue(S_HUE)}>
                <line x1={sX} y1={mid - 28} x2={sX} y2={mid + 28} stroke={hue(S_HUE)} strokeWidth={1.4} />
                <text x={sX + 2} y={mid - 22} fontSize={11} fontWeight={700}>
                  S
                </text>
                <line x1={pX} y1={mid + 27} x2={sX} y2={mid + 27} stroke={hue(S_HUE)} strokeWidth={1.4} />
                <text x={6} y={mid + 14} fontSize={10} className="fill-current">
                  {t("experiments.quake.records.lag", { lag: n(r.read_lag_s, 1), km: n(r.distance_km, 0) })}
                </text>
                <text x={6} y={mid + 27} fontSize={10} className="fill-current">
                  {micrometres(r.amplitude_nm, locale)}
                </text>
              </g>
            )}
          </g>
        );
      })}
      {now < end && (
        <line x1={x(now)} y1={REC.top} x2={x(now)} y2={height - 22} stroke="currentColor" strokeOpacity={0.4} />
      )}
      {Array.from({ length: Math.floor(end / 10) + 1 }, (_, k) => (
        <text key={k} x={x(10 * k)} y={height - 6} fontSize={10} textAnchor="middle" className="fill-current">
          {k === Math.floor(end / 10) ? `${10 * k} s` : 10 * k}
        </text>
      ))}
    </svg>
  );
}

/** The trick's chart, in its own units. */
const TT = { width: 340, height: 210, left: 34, right: 326, base: 176, top: 14 };

/**
 * Why a second is 8 km: the P and the S wave's travel times over the distance
 * from the hypocentre, two straight lines from the same start, and at each
 * station's distance the lag between them, as a bar with its seconds.
 */
export function TrickView({ quake, shown }: { quake: Quake; shown: QuakeFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const far = Math.max(150, 50 * Math.ceil(Math.max(...shown.readings.map((r) => r.hypocentral_km)) / 50));
  const most = far / quake.vs_km_s;
  const x = (km: number) => TT.left + (km / far) * (TT.right - TT.left);
  const y = (s: number) => TT.base - (s / most) * (TT.base - TT.top);
  const n = (v: number, d: number) => formatNumber(v, d, locale);
  return (
    <svg
      viewBox={`0 0 ${TT.width} ${TT.height}`}
      role="img"
      aria-label={t("experiments.quake.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <line x1={TT.left} y1={TT.base} x2={TT.right} y2={TT.base} stroke="currentColor" />
      <line x1={TT.left} y1={TT.top} x2={TT.left} y2={TT.base} stroke="currentColor" />
      <line x1={x(0)} y1={y(0)} x2={x(far)} y2={y(far / quake.vp_km_s)} stroke={hue(P_HUE)} strokeWidth={2} />
      <line x1={x(0)} y1={y(0)} x2={x(far)} y2={y(most)} stroke={hue(S_HUE)} strokeWidth={2} />
      <text
        x={x(far) - 4}
        y={y(far / quake.vp_km_s) + 14}
        fontSize={11}
        fontWeight={700}
        textAnchor="end"
        fill={hue(P_HUE)}
      >
        P
      </text>
      <text x={x(far) - 8} y={y(most) + 4} fontSize={11} fontWeight={700} textAnchor="end" fill={hue(S_HUE)}>
        S
      </text>
      {shown.readings.map((r) => (
        <g key={r.code}>
          <line
            x1={x(r.hypocentral_km)}
            y1={y(r.p_s)}
            x2={x(r.hypocentral_km)}
            y2={y(r.s_s)}
            stroke="currentColor"
            strokeWidth={2.4}
          />
          <text x={x(r.hypocentral_km) + 4} y={(y(r.p_s) + y(r.s_s)) / 2 + 4} fontSize={10} className="fill-current">
            {`${n(r.lag_s, 1)} s`}
          </text>
          <text x={x(r.hypocentral_km)} y={TT.base + 12} fontSize={9} textAnchor="middle" className="fill-current">
            {r.code}
          </text>
        </g>
      ))}
      <text x={TT.left + 6} y={TT.top + 10} fontSize={10} className="fill-current">
        {t("experiments.quake.trick.factor", { km: n(shown.factor_km_s, 2) })}
      </text>
      <text x={TT.right} y={TT.height - 4} fontSize={9} textAnchor="end" className="fill-current">
        {t("experiments.quake.trick.axis_km", { far: n(far, 0) })}
      </text>
      <text x={4} y={TT.top + 4} fontSize={9} className="fill-current">
        s
      </text>
    </svg>
  );
}
