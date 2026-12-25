/**
 * The drawings of the smoke alarms' page: `SceneView` (the ion chamber and the light chamber in the same smoke),
 * `AlarmChart` (how much smoke each needs, over the droplets' size) and `ShareView` (one coarse droplet and the same mass
 * as fine ones).
 *
 * Apart from `smokealarm-page.tsx` from the first line (the size limits): the page holds the state and the play,
 * `smokealarm-sections.tsx` the text below it. Every number written and both curves are the port's
 * (`simulate/smokealarm.ts`); how many droplets and ions are drawn, how large and how fast, is the picture's.
 */

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import {
  EYE_DEG,
  figures,
  ionAlarmMg,
  lightAlarmMg,
  MASS_MG_M3,
  SIZE_UM,
  type Smoke,
  type SmokeFigures,
} from "./simulate/smokealarm";
import { STAGE, VIEW_FRAME } from "./stage";

/** The palette's places: the current and its positive ions, the negative ones, the light, and an alarm. */
const ION_HUE = 0;
const NEGATIVE_HUE = 3;
const LIGHT_HUE = 2;
const ALARM_HUE = 1;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));
const scatter = (k: number, step: number) => (0.37 + k * step) % 1;

// ── the two chambers ─────────────────────────────────────────────────────────

const SCENE = { width: 360, height: 212 } as const;
const BOX = { top: 22, bottom: 168, width: 168 } as const;
const ION_X = 6;
const LIGHT_X = 186;
/** Where the ions end, and how long one needs across the whole chamber on the drawing, s. */
const PLATES = { up: 34, down: 158, across_s: 5 } as const;
const IONS = 26;
const BEAM = { y: 74, half: 9, seen: 62, eye: 146 } as const;
const EYE_Y = BEAM.y + (BEAM.eye - BEAM.seen) * Math.tan((EYE_DEG * Math.PI) / 180);
/** The bar of the light ends at twice what sounds the alarm. */
const LIGHT_BAR = 2;

interface Dot {
  x: number;
  y: number;
}

/** The droplets drawn in a chamber: more of them with every ten times as many in the air. */
function dropletsOf(smoke: Smoke, shown: SmokeFigures): { places: Dot[]; r: number } {
  const count = Math.round(clamp(4 * (Math.log10(shown.per_cm3) - 1), 3, 34));
  const places = Array.from({ length: count }, (_, k) => ({
    x: 16 + 136 * scatter(k, 0.7548776662),
    y: BOX.top + 26 + 96 * scatter(k, 0.5698402909),
  }));
  return { places, r: 1.2 + 4.2 * Math.sqrt(smoke.size_um) };
}

/** An ion at `time`: on its way to its plate, or, caught, to a droplet; null once it has arrived at the plate. */
function ionAt(k: number, time: number, left: number, places: readonly Dot[]): Dot | null {
  const born = { x: 18 + 132 * scatter(k, 0.6180339887), y: PLATES.up + 14 + 96 * scatter(k, 0.4142135624) };
  const phase = (time / PLATES.across_s + scatter(k, 0.3247179572)) % 1;
  if (scatter(k, 0.2360679775) >= left) {
    const droplet = places[k % places.length];
    const way = Math.min(1, 2.5 * phase);
    return { x: born.x + way * (droplet.x - born.x), y: born.y + way * (droplet.y - born.y) };
  }
  const y = born.y + (k % 2 === 0 ? -1 : 1) * phase * (PLATES.down - PLATES.up);
  return y > PLATES.up + 3 && y < PLATES.down - 3 ? { x: born.x, y } : null;
}

/** A chamber's frame with its name, its lamp, and under it a bar with the mark at which it sounds. */
function Chamber({
  x,
  name,
  sounds,
  says,
  bar,
  mark,
  colour,
  children,
}: {
  x: number;
  name: string;
  sounds: boolean;
  says: string;
  bar: number;
  mark: number;
  colour: string;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const alarm = hue(ALARM_HUE);
  return (
    <g transform={`translate(${x},0)`}>
      <text x={2} y={14} fontSize={11} fontWeight={600} className="fill-current">
        {name}
      </text>
      {sounds && (
        <text x={BOX.width - 14} y={14} fontSize={11} fontWeight={700} textAnchor="end" fill={alarm}>
          {t("experiments.smokealarm.scene.alarm")}
        </text>
      )}
      <circle
        cx={BOX.width - 6}
        cy={10}
        r={4.5}
        fill={sounds ? alarm : "none"}
        stroke={sounds ? alarm : "currentColor"}
      />
      <rect
        x={0}
        y={BOX.top}
        width={BOX.width}
        height={BOX.bottom - BOX.top}
        rx={5}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.5}
      />
      {children}
      <rect x={0} y={177} width={BOX.width} height={9} rx={2} className="fill-current" fillOpacity={0.15} />
      <rect x={0} y={177} width={BOX.width * clamp(bar, 0, 1)} height={9} rx={2} fill={colour} />
      <line x1={BOX.width * mark} x2={BOX.width * mark} y1={173} y2={190} stroke={alarm} strokeWidth={2.5} />
      <text x={2} y={204} fontSize={12} className="fill-current">
        {says}
      </text>
    </g>
  );
}

function Droplets({ places, r }: { places: readonly Dot[]; r: number }) {
  return (
    <g className="fill-current" fillOpacity={0.45}>
      {places.map(({ x, y }, k) => (
        <circle key={k} cx={x} cy={y} r={r} />
      ))}
    </g>
  );
}

/** Two plates, the source on the lower one with its short rays, and the ions on their way. */
function IonInside({ time, left, places, r }: { time: number; left: number; places: Dot[]; r: number }) {
  const hue = useChartHue();
  const middle = BOX.width / 2;
  return (
    <>
      {[-60, -30, 0, 30, 60].map((degrees) => {
        const a = (degrees * Math.PI) / 180;
        return (
          <line
            key={degrees}
            x1={middle + 8 * Math.sin(a)}
            y1={PLATES.down - 6 - 8 * Math.cos(a)}
            x2={middle + 52 * Math.sin(a)}
            y2={PLATES.down - 6 - 52 * Math.cos(a)}
            stroke="currentColor"
            strokeOpacity={0.45}
            strokeDasharray="2 4"
          />
        );
      })}
      <rect x={middle - 7} y={PLATES.down - 6} width={14} height={5} rx={1.5} className="fill-current" />
      {[PLATES.up, PLATES.down].map((y) => (
        <line key={y} x1={10} x2={BOX.width - 10} y1={y} y2={y} stroke="currentColor" strokeWidth={3} />
      ))}
      <Droplets places={places} r={r} />
      {Array.from({ length: IONS }, (_, k) => {
        const ion = ionAt(k, time, left, places);
        return ion && <circle key={k} cx={ion.x} cy={ion.y} r={2.4} fill={hue(k % 2 === 0 ? ION_HUE : NEGATIVE_HUE)} />;
      })}
    </>
  );
}

/** A lamp, its beam and the trap it ends in; beside the beam the eye, and what the droplets send there. */
function LightInside({ share, places, r }: { share: number; places: Dot[]; r: number }) {
  const hue = useChartHue();
  const light = hue(LIGHT_HUE);
  // A thousandth of what sounds the alarm is not to be seen, all of it is as bright as the drawing goes.
  const bright = clamp(1 + Math.log10(share) / 3, 0, 1);
  return (
    <>
      <rect x={14} y={BEAM.y - BEAM.half} width={140} height={2 * BEAM.half} fill={light} fillOpacity={0.28} />
      <rect x={5} y={BEAM.y - 12} width={10} height={24} rx={2} fill={light} />
      <rect x={153} y={BEAM.y - 12} width={10} height={24} rx={2} className="fill-current" />
      <Droplets places={places} r={r} />
      {[-9, 0, 9].map((aside) => (
        <g key={aside} opacity={bright}>
          <line
            x1={BEAM.seen + aside}
            y1={BEAM.y + aside / 3}
            x2={BEAM.eye}
            y2={EYE_Y}
            stroke={light}
            strokeWidth={1.6}
          />
          <circle cx={BEAM.seen + aside} cy={BEAM.y + aside / 3} r={Math.max(r, 2)} fill={light} />
        </g>
      ))}
      <circle cx={BEAM.eye + 6} cy={EYE_Y + 2} r={8} fill="none" stroke="currentColor" strokeWidth={2} />
      <circle cx={BEAM.eye + 4} cy={EYE_Y + 1} r={3} className="fill-current" />
    </>
  );
}

/** Both alarms in the same smoke: the ions that still arrive, the light that finds the eye, and under each its bar. */
export function SceneView({ smoke, shown, time }: { smoke: Smoke; shown: SmokeFigures; time: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = (key: string, share: number) =>
    t(`experiments.smokealarm.scene.${key}`, { share: formatSig(100 * share, locale, 3) });
  const { places, r } = dropletsOf(smoke, shown);
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={t("experiments.smokealarm.view_scene")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <Chamber
        x={ION_X}
        name={t("experiments.smokealarm.names.ion")}
        sounds={shown.ion_sounds}
        says={s("current", shown.current_left)}
        bar={shown.current_left}
        mark={1 - smoke.drop_pct / 100}
        colour={hue(ION_HUE)}
      >
        <IonInside time={time} left={shown.current_left} places={places} r={r} />
      </Chamber>
      <Chamber
        x={LIGHT_X}
        name={t("experiments.smokealarm.names.light")}
        sounds={shown.light_sounds}
        says={s("light", shown.light_share)}
        bar={shown.light_share / LIGHT_BAR}
        mark={1 / LIGHT_BAR}
        colour={hue(LIGHT_HUE)}
      >
        <LightInside share={shown.light_share} places={places} r={r} />
      </Chamber>
    </svg>
  );
}

// ── how much smoke, over the droplets' size ──────────────────────────────────

const CHART = { width: 360, height: 236, left: 40, right: 350, top: 22, base: 184 } as const;
const SIZES = Array.from({ length: 81 }, (_, k) => SIZE_UM[0] * (SIZE_UM[1] / SIZE_UM[0]) ** (k / 80));
const LIGHT_CURVE = SIZES.map(lightAlarmMg);
/** Where the paper found the smoke of burning and of smouldering things, µm; the second up to the slider's end. */
const FIRES = [
  { key: "flames", from: 0.1, to: 0.3 },
  { key: "embers", from: 0.5, to: SIZE_UM[1] },
] as const;

const along = (um: number) =>
  CHART.left + (Math.log(um / SIZE_UM[0]) / Math.log(SIZE_UM[1] / SIZE_UM[0])) * (CHART.right - CHART.left);
const up = (mg: number) =>
  CHART.base - (Math.log(mg / MASS_MG_M3[0]) / Math.log(MASS_MG_M3[1] / MASS_MG_M3[0])) * (CHART.base - CHART.top);

/** The part of a curve that lies on the chart. */
const curve = (masses: readonly number[]) =>
  masses.flatMap((mg, k) =>
    mg >= MASS_MG_M3[0] && mg <= MASS_MG_M3[1] ? [`${along(SIZES[k]).toFixed(1)},${up(mg).toFixed(1)}`] : [],
  );

/** How much smoke each alarm needs, over the size of the droplets, and where the smoke of the play is. */
export function AlarmChart({ smoke }: { smoke: Smoke }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const w = (key: string) => t(`experiments.smokealarm.${key}`);
  const n = (v: number) => formatSig(v, locale, 2);
  const ion = SIZES.map((um) => ionAlarmMg(um, smoke.drop_pct));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={w("view_chart")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {FIRES.map(({ key, from, to }) => (
        <g key={key}>
          <rect
            x={along(from)}
            y={CHART.top}
            width={along(to) - along(from)}
            height={CHART.base - CHART.top}
            className="fill-current"
            fillOpacity={0.1}
          />
          <text x={(along(from) + along(to)) / 2} y={212} fontSize={11} textAnchor="middle" className="fill-current">
            {w(`chart.${key}`)}
          </text>
        </g>
      ))}
      <path
        d={`M${CHART.left},${CHART.top} V${CHART.base} H${CHART.right}`}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.7}
      />
      {[0.1, 1, 10, 100, 1000].map((mg) => (
        <text key={mg} x={CHART.left - 5} y={up(mg) + 4} fontSize={10} textAnchor="end" className="fill-current">
          {n(mg)}
        </text>
      ))}
      {[0.05, 0.1, 0.3, 1].map((um) => (
        <text key={um} x={along(um)} y={CHART.base + 13} fontSize={10} textAnchor="middle" className="fill-current">
          {n(um)}
        </text>
      ))}
      <polyline points={curve(ion).join(" ")} fill="none" stroke={hue(ION_HUE)} strokeWidth={2.5} />
      <polyline points={curve(LIGHT_CURVE).join(" ")} fill="none" stroke={hue(LIGHT_HUE)} strokeWidth={2.5} />
      <text x={138} y={36} fontSize={11} fontWeight={600} fill={hue(LIGHT_HUE)}>
        {w("names.light")}
      </text>
      {/* Under its curve wherever the threshold puts it, and above the dot of clean air. */}
      <text x={118} y={174} fontSize={11} fontWeight={600} fill={hue(ION_HUE)}>
        {w("names.ion")}
      </text>
      <circle
        cx={along(smoke.size_um)}
        cy={up(smoke.mass_mg_m3)}
        r={5}
        className="fill-current"
        stroke="var(--bg-surface-2)"
        strokeWidth={1.5}
      />
      <text x={4} y={13} fontSize={11} className="fill-current">
        {w("chart.up")}
      </text>
      <text x={CHART.right} y={229} fontSize={11} textAnchor="end" className="fill-current">
        {w("chart.along")}
      </text>
    </svg>
  );
}

// ── the same mass, coarse and fine ───────────────────────────────────────────

const SHARE = { width: 360, height: 168, panel: 168, floor: 120 } as const;
/** A droplet of 1 µm and what it makes at a fifth of its size. */
const COARSE_UM = 1;
const FINE_UM = 0.2;
const COARSE_R = 24;

/** One droplet of 1 µm and the 125 of 0.2 µm it could be: what each catches of ions and sends of light. */
export function ShareView() {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string, times?: number) =>
    t(`experiments.smokealarm.share.${key}`, times ? { times: formatSig(times, locale, 2) } : undefined);
  const at = (size_um: number) => figures({ size_um, mass_mg_m3: 1, drop_pct: 23 });
  const [coarse, fine] = [at(COARSE_UM), at(FINE_UM)];
  const many = Math.round((COARSE_UM / FINE_UM) ** 3);
  const panels = [
    { key: "coarse", x: 6, ions: 1, light: coarse.light_share / fine.light_share },
    { key: "fine", x: 186, ions: coarse.ion_alarm_mg / fine.ion_alarm_mg, light: 1 },
  ];
  return (
    <svg
      viewBox={`0 0 ${SHARE.width} ${SHARE.height}`}
      role="img"
      aria-label={w("view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {panels.map(({ key, x, ions, light }) => (
        <g key={key} transform={`translate(${x},0)`}>
          <rect
            x={0}
            y={22}
            width={SHARE.panel}
            height={SHARE.floor - 22}
            rx={5}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.5}
          />
          <text x={2} y={15} fontSize={12} className="fill-current">
            {w(key)}
          </text>
          <text x={2} y={138} fontSize={12} className="fill-current">
            {w("ions", ions)}
          </text>
          <text x={2} y={156} fontSize={12} className="fill-current">
            {w("light", light)}
          </text>
        </g>
      ))}
      <g className="fill-current" fillOpacity={0.55}>
        <circle cx={6 + SHARE.panel / 2} cy={71} r={COARSE_R} />
        {Array.from({ length: many }, (_, k) => (
          <circle
            key={k}
            cx={186 + 8 + ((k * 0.7548776662) % 1) * (SHARE.panel - 16)}
            cy={30 + ((k * 0.5698402909) % 1) * (SHARE.floor - 38)}
            r={(COARSE_R * FINE_UM) / COARSE_UM}
          />
        ))}
      </g>
    </svg>
  );
}
