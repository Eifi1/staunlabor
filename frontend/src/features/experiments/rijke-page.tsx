import { useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { RunPauseButton, Switch, holdTouch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { useGlidingTones } from "./doppler-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HIGHEST,
  HUSH,
  KELVIN,
  LEAST_K,
  MOST_K,
  drivePerS,
  figures,
  growthPerS,
  motionShare,
  pressureShare,
  swell,
  type Tube,
} from "./simulate/rijke";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** What the defaults carry: the engine's tube and where the page starts, the
 *  grid's place and how much it warms the air. */
type Start = Tube & { grid_m: number; warming_k: number };

/** The drawing, in its own units: the tube's inside from `TOP` to `BOTTOM`,
 *  `WIDTH` wide (not to scale: a tube 23 times as long as it is wide would be
 *  a line on a phone), and the standing wave's two curves beside it. */
const TOP = 30;
const BOTTOM = 330;
const LEFT = 64;
const WIDTH = 40;
const P_AXIS = 152;
const U_AXIS = 206;
const SWING = 22;
const WAVE_POINTS = 61;
/** The standing wave drawn slowed down to this many swings a second, as a
 *  strobe lamp a little off the tone shows it. */
const STROBE_HZ = 0.6;
/** The air drawn this many times slower than it moves, and its wisps this far
 *  apart, m. */
const SLOW = 10;
const WISP_M = 0.06;
/** The chart's points along the tube, and the trick's. */
const CHART_POINTS = 150;
const TRICK_POINTS = 200;
/** Heat in its own colours, the same in light and dark: the cool air coming in,
 *  the warm air leaving the grid, and the grid glowing. */
const COOL = "#60a5fa";
const WARM = "#f97316";
const GLOW = "#ef4444";
const PRESSURE_HUE = 0;
const MOTION_HUE = 3;
const DRIVE_HUE = 0;
const LOSSES_HUE = 5;
const PRODUCT_HUE = 1;

/** The engine's bounds, kept as the reader moves one slider: the tube at least
 *  five times as long as it is wide. */
function fitted(next: Tube): Tube {
  return { ...next, diameter_m: Math.min(next.diameter_m, next.length_m / 5) };
}

/**
 * The hot-air organ (`experiments.rijke`): a tube open at both ends, a heated
 * grid inside. From the browser port (`simulate/rijke.ts`, held to the engine
 * by `simulate.test.ts`): the tone, the drive by Rayleigh's criterion and the
 * swing that grows or dies at its rate, frame by frame. No route.
 */
export function RijkePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rijke as Start | undefined) ?? null;
  const [built, setBuilt] = useState<Tube | null>(null);
  const tube = built ?? start;
  return (
    <ExhibitFrame
      exhibit="rijke"
      atTheExhibit={
        <>
          <p>{t("experiments.rijke.at.tubes")}</p>
          <p>{t("experiments.rijke.at.grid")}</p>
        </>
      }
      whatHappens={<RijkeModel />}
      computed={<RijkeComputed />}
      sweetSpot={<RijkeTrick />}
    >
      {defaults.isPending || !tube || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <RijkePlay tube={tube} start={start} onChange={(next) => setBuilt(fitted(next))} />
          <RijkeBuild tube={tube} onChange={(next) => setBuilt(fitted(next))} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The tube howling with its grid a quarter of the way up, for the overview. */
export function RijkePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rijke as Start | undefined;
  if (!start) return <PreviewPending />;
  return <RijkePlay tube={start} start={start} preview paused={paused} />;
}

interface Motion {
  /** The swing, as a share of its full size. */
  amp: number;
  /** The strobe's phase of the standing wave. */
  phase: number;
  /** How far the cool air below the grid and the warm air above it have come, m. */
  cool: number;
  warm: number;
}

/** A path through `points`. */
const pathOf = (points: [number, number][]) =>
  points.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");

/** The tube upright, open at both ends: the grid in it (a grip beside it to
 *  slide it, given `onGrid`), the cool air coming in below and the warm air
 *  leaving above, and beside the tube the standing wave, the pressure's swing
 *  and the air's, as a strobe shows them. */
function TubeView({
  tube,
  x,
  warming,
  motion,
  onGrid,
}: {
  tube: Tube;
  x: number;
  warming: number;
  motion: Motion;
  onGrid?: (x: number) => void;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(false);
  const scale = (BOTTOM - TOP) / tube.length_m;
  const at = (m: number) => BOTTOM - m * scale;
  const gridY = at(x);
  const right = LEFT + WIDTH;
  const heat = warming / MOST_K;
  const slide = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (p && onGrid) onGrid(Math.min(HIGHEST * tube.length_m, Math.max(0, (BOTTOM - p[1]) / scale)));
  };
  // The wisps of air: below the grid at the draft's speed, above it faster by
  // as much as the warm air has grown, both drawn slowed down.
  const wisps = (from: number, to: number, travelled: number) => {
    const out: number[] = [];
    for (let m = from + (travelled % WISP_M); m < to; m += WISP_M) out.push(m);
    return out;
  };
  const half = WISP_M / 2;
  const cool = warming > 0 ? [wisps(0, x, motion.cool), wisps(0, x, motion.cool + half)] : [[], []];
  const warm =
    warming > 0 ? [wisps(x, tube.length_m, motion.warm), wisps(x, tube.length_m, motion.warm + half)] : [[], []];
  const wave = Array.from({ length: WAVE_POINTS }, (_, k) => (k / (WAVE_POINTS - 1)) * tube.length_m);
  const pressure = pathOf(
    wave.map((m) => [P_AXIS + SWING * motion.amp * pressureShare(tube, m) * Math.cos(motion.phase), at(m)]),
  );
  const air = pathOf(
    wave.map((m) => [U_AXIS - SWING * motion.amp * motionShare(tube, m) * Math.sin(motion.phase), at(m)]),
  );
  // The band each swings within, the strobe's line inside it.
  const band = (axis: number, share: (m: number) => number) =>
    `${pathOf([
      ...wave.map((m): [number, number] => [axis + SWING * motion.amp * Math.abs(share(m)), at(m)]),
      ...[...wave].reverse().map((m): [number, number] => [axis - SWING * motion.amp * Math.abs(share(m)), at(m)]),
    ])} Z`;
  const pressureBand = band(P_AXIS, (m) => pressureShare(tube, m));
  const airBand = band(U_AXIS, (m) => motionShare(tube, m));
  const loud = Math.min(1, motion.amp);
  return (
    <svg
      ref={svg}
      viewBox="0 0 240 360"
      role={onGrid ? "group" : "img"}
      aria-label={t("experiments.rijke.view")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onGrid ? "select-none" : ""}`}
      onPointerMove={(e) => {
        if (held.current) slide(e);
      }}
      onPointerUp={() => {
        held.current = false;
      }}
      onPointerCancel={() => {
        held.current = false;
      }}
    >
      {/* The sound leaving both open ends. */}
      {loud > 0.05 &&
        [1, 2, 3].map((k) => (
          <g key={k} fill="none" stroke="currentColor" strokeOpacity={loud * (1 - k / 4)} strokeWidth={1.2}>
            <path d={`M ${LEFT + 4} ${TOP - 4 * k} Q ${LEFT + WIDTH / 2} ${TOP - 9 * k} ${right - 4} ${TOP - 4 * k}`} />
            <path
              d={`M ${LEFT + 4} ${BOTTOM + 4 * k} Q ${LEFT + WIDTH / 2} ${BOTTOM + 9 * k} ${right - 4} ${BOTTOM + 4 * k}`}
            />
          </g>
        ))}
      {cool.flatMap((column, side) =>
        column.map((m, i) => (
          <circle key={`c${side}-${i}`} cx={LEFT + WIDTH / 2 + (side ? 8 : -8)} cy={at(m)} r={2} fill={COOL} />
        )),
      )}
      {warm.flatMap((column, side) =>
        column.map((m, i) => (
          <circle
            key={`w${side}-${i}`}
            cx={LEFT + WIDTH / 2 + (side ? -8 : 8)}
            cy={at(m)}
            r={2.4}
            fill={WARM}
            fillOpacity={0.35 + 0.65 * heat}
          />
        )),
      )}
      <line x1={LEFT} y1={TOP} x2={LEFT} y2={BOTTOM} stroke="currentColor" strokeWidth={2.5} />
      <line x1={right} y1={TOP} x2={right} y2={BOTTOM} stroke="currentColor" strokeWidth={2.5} />
      {/* The quarter and the middle, on the tube's left. */}
      {[
        [0.25, "¼"],
        [0.5, "½"],
      ].map(([share, label]) => (
        <g key={label as string}>
          <line
            x1={LEFT - 6}
            y1={at((share as number) * tube.length_m)}
            x2={LEFT}
            y2={at((share as number) * tube.length_m)}
            stroke="currentColor"
          />
          <text
            x={LEFT - 9}
            y={at((share as number) * tube.length_m) + 3}
            fontSize={9}
            textAnchor="end"
            className="fill-current"
          >
            {label}
          </text>
        </g>
      ))}
      <g
        ref={onGrid ? holdTouch : undefined}
        className={onGrid ? "cursor-ns-resize" : undefined}
        onPointerDown={(e) => {
          if (!onGrid) return;
          svg.current?.setPointerCapture?.(e.pointerId);
          held.current = true;
          slide(e);
        }}
      >
        <line
          x1={LEFT + 2}
          y1={gridY}
          x2={right - 2}
          y2={gridY}
          stroke={warming > 0 ? GLOW : "currentColor"}
          strokeOpacity={warming > 0 ? 0.45 + 0.55 * heat : 0.7}
          strokeWidth={4}
          strokeDasharray="2 2"
        />
        {onGrid && <circle cx={LEFT - 24} cy={gridY} r={6} className="fill-current text-brand" />}
        {/* A larger target than the grip, for a finger. */}
        {onGrid && <rect x={LEFT - 34} y={gridY - 12} width={WIDTH + 38} height={24} fill="transparent" />}
      </g>
      {/* The standing wave beside the tube: the pressure's swing and the air's. */}
      <line x1={P_AXIS} y1={TOP} x2={P_AXIS} y2={BOTTOM} stroke="currentColor" strokeDasharray="3 4" />
      <line x1={U_AXIS} y1={TOP} x2={U_AXIS} y2={BOTTOM} stroke="currentColor" strokeDasharray="3 4" />
      <line x1={right + 6} y1={gridY} x2={234} y2={gridY} stroke={GLOW} strokeOpacity={0.35} />
      <path d={pressureBand} fill={hue(PRESSURE_HUE)} fillOpacity={0.15} stroke="none" />
      <path d={airBand} fill={hue(MOTION_HUE)} fillOpacity={0.15} stroke="none" />
      <path d={pressure} fill="none" stroke={hue(PRESSURE_HUE)} strokeWidth={2.5} />
      <path d={air} fill="none" stroke={hue(MOTION_HUE)} strokeWidth={2.5} />
      <text x={P_AXIS} y={TOP - 12} fontSize={9} textAnchor="middle" fill={hue(PRESSURE_HUE)}>
        {t("experiments.rijke.play.pressure")}
      </text>
      <text x={U_AXIS} y={TOP - 12} fontSize={9} textAnchor="middle" fill={hue(MOTION_HUE)}>
        {t("experiments.rijke.play.motion")}
      </text>
    </svg>
  );
}

function RijkePlay({
  tube,
  start,
  onChange,
  preview = false,
  paused = false,
}: { tube: Tube; start: Start; onChange?: (next: Tube) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [grid, setGrid] = useState(preview ? tube.length_m / 4 : start.grid_m);
  const [warming, setWarming] = useState(start.warming_k);
  const [heated, setHeated] = useState(true);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const [motion, setMotion] = useState<Motion>({ amp: preview ? 1 : HUSH, phase: 0, cool: 0, warm: 0 });
  const held = useHeld();
  const { running, setRunning } = useRunning({ preview, paused });

  const x = Math.min(grid, HIGHEST * tube.length_m);
  const warm = heated ? warming : 0;

  /** Sets the grid and its heat; once they make the tube howl, the answer is out. */
  const set = (next: { grid?: number; warming?: number; heated?: boolean }) => {
    const at = Math.min(HIGHEST * tube.length_m, Math.max(0, next.grid ?? grid));
    const hot = Math.min(MOST_K, Math.max(LEAST_K, next.warming ?? warming));
    const on = next.heated ?? heated;
    setGrid(at);
    setWarming(hot);
    setHeated(on);
    if (on && growthPerS(tube, at, hot) > 0) held.show();
    if (on) setRunning(true);
  };
  const shown = useMemo(() => figures(tube, x, warm), [tube, x, warm]);

  useFrameLoop(running, (dt) => {
    const rise = (KELVIN + tube.air_c + warm) / (KELVIN + tube.air_c);
    setMotion((m) => ({
      amp: swell(m.amp, shown.growth_per_s, dt),
      phase: (m.phase + 2 * Math.PI * STROBE_HZ * dt) % (2 * Math.PI),
      cool: (m.cool + (shown.draft_m_s * dt) / SLOW) % 1000,
      warm: (m.warm + (shown.draft_m_s * rise * dt) / SLOW) % 1000,
    }));
  });
  // A check case's "Set it up": the page's tube in the case's room, the grid
  // where the case puts it, heated as the case says.
  useCheckSetting("rijke", (setting) => {
    if (preview) return false;
    onChange?.({ ...start, air_c: settingNumber(setting, "air_c", start.air_c) });
    set({
      grid: settingNumber(setting, "x_m", grid),
      warming: settingNumber(setting, "warming_k", warming),
      heated: true,
    });
    return true;
  });

  const tones = useGlidingTones(soundOn && !preview, [{ hz: shown.tone_hz, level: motion.amp }], volume / 100);
  const rows = useMemo(() => {
    if (preview) return [];
    const top = HIGHEST * tube.length_m;
    const places = [...Array.from({ length: CHART_POINTS + 1 }, (_, k) => (k / CHART_POINTS) * top), x].sort(
      (a, b) => a - b,
    );
    return places.map((m) => {
      const drive = drivePerS(tube, m, warming);
      return {
        place: m * 100,
        drive,
        losses: tube.losses_per_s,
        sounds: drive > tube.losses_per_s ? drive : null,
      };
    });
  }, [tube, warming, x, preview]);

  const view = (
    <div className="view-group mx-auto w-full max-w-md">
      <TubeView
        tube={tube}
        x={x}
        warming={warm}
        motion={motion}
        onGrid={preview ? undefined : (m) => set({ grid: m })}
      />
    </div>
  );
  if (preview) return view;

  const zone = shown.zone_m;
  return (
    <WidgetCard
      title={t("experiments.rijke.play.title")}
      hint={t("experiments.rijke.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rijke.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.rijke.play.grid")}
            unit="cm"
            value={x * 100}
            min={0}
            max={HIGHEST * tube.length_m * 100}
            step={0.5}
            digits={1}
            marks={[(tube.length_m / 4) * 100, (tube.length_m / 2) * 100]}
            hint={t("experiments.rijke.play.grid_hint")}
            onChange={(v) => set({ grid: v / 100 })}
          />
          <Switch
            label={t("experiments.rijke.play.heat")}
            description={t("experiments.rijke.play.heat_hint")}
            checked={heated}
            onCheckedChange={(on) => set({ heated: on })}
          />
          <SliderField
            label={t("experiments.rijke.play.warming")}
            unit="K"
            value={warming}
            min={LEAST_K}
            max={MOST_K}
            step={10}
            digits={0}
            hint={t("experiments.rijke.play.warming_hint")}
            onChange={(v) => set({ warming: v })}
          />
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={tones.available}
            hint={t("experiments.rijke.play.sound_hint")}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.rijke.play.volume")}
              unit="%"
              value={volume}
              min={0}
              max={100}
              step={5}
              digits={0}
              onChange={(v) => setVolume(Math.min(100, Math.max(0, v)))}
            />
          )}
          <Figures
            tiles={[
              { key: "tone", label: t("experiments.rijke.play.tone"), value: shown.tone_hz, digits: 1, unit: "Hz" },
              {
                key: "growth",
                label: t("experiments.rijke.play.growth"),
                value: shown.growth_per_s,
                digits: 1,
                unit: "1/s",
              },
              { key: "power", label: t("experiments.rijke.play.power"), value: shown.power_w, digits: 0, unit: "W" },
              {
                key: "draft",
                label: t("experiments.rijke.play.draft"),
                value: shown.draft_m_s,
                digits: 2,
                unit: "m/s",
              },
            ]}
          />
        </div>
      </div>
      <HeldAnswer held={held}>
        <p className="text-sm font-medium text-primary" role="status">
          {zone
            ? t("experiments.rijke.play.verdict", {
                lowest: formatNumber(zone[0] * 100, 1, locale),
                highest: formatNumber(zone[1] * 100, 1, locale),
                best: formatNumber((shown.best_m ?? 0) * 100, 1, locale),
              })
            : t("experiments.rijke.play.verdict_none")}
        </p>
        <Figures
          tiles={[
            {
              key: "onset",
              label: t("experiments.rijke.play.onset"),
              value: shown.onset_k,
              digits: 0,
              unit: "K",
            },
            {
              key: "onset_w",
              label: t("experiments.rijke.play.onset_w"),
              value: shown.onset_w,
              digits: 0,
              unit: "W",
            },
            {
              key: "tenfold",
              label: t("experiments.rijke.play.tenfold"),
              value: shown.tenfold_s,
              digits: 2,
              unit: "s",
            },
          ]}
        />
        <figure className="space-y-1">
          <SeriesChart
            rows={rows}
            series={[
              {
                key: "sounds",
                label: t("experiments.rijke.chart.sounds"),
                color: hue(DRIVE_HUE),
                type: "area",
                fillOpacity: 0.3,
              },
              { key: "drive", label: t("experiments.rijke.chart.drive"), color: hue(DRIVE_HUE) },
              { key: "losses", label: t("experiments.rijke.chart.losses"), color: hue(LOSSES_HUE), dashed: true },
            ]}
            axes={[
              {
                id: "y",
                title: `${t("experiments.rijke.chart.rate")} (1/s)`,
                format: (v) => formatNumber(v, 0, locale),
                includeZero: true,
              },
            ]}
            x={{
              key: "place",
              title: `${t("experiments.rijke.chart.place")} (cm)`,
              format: (v) => formatNumber(v, 0, locale),
            }}
            references={[{ axis: "x", value: x * 100 }]}
            markers={[{ x: x * 100, y: drivePerS(tube, x, warming), label: t("experiments.rijke.chart.here") }]}
          />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.rijke.chart.caption", { warming: formatNumber(warming, 0, locale) })}
          </figcaption>
        </figure>
      </HeldAnswer>
    </WidgetCard>
  );
}

function RijkeBuild({ tube, onChange }: { tube: Tube; onChange: (next: Tube) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rijke.change.${key}`);
  const shown = figures(tube, tube.length_m / 4, 0);
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("length")}
          unit="m"
          value={tube.length_m}
          min={0.5}
          max={3}
          step={0.05}
          digits={2}
          hint={c("length_hint")}
          onChange={(v) => onChange({ ...tube, length_m: Math.min(3, Math.max(0.5, v)) })}
        />
        <SliderField
          label={c("diameter")}
          unit="cm"
          value={tube.diameter_m * 100}
          min={1}
          max={15}
          step={0.5}
          digits={1}
          hint={c("diameter_hint")}
          onChange={(v) => onChange({ ...tube, diameter_m: Math.min(0.15, Math.max(0.01, v / 100)) })}
        />
        <SliderField
          label={c("air")}
          unit="°C"
          value={tube.air_c}
          min={-30}
          max={50}
          step={1}
          digits={0}
          hint={c("air_hint")}
          onChange={(v) => onChange({ ...tube, air_c: Math.min(50, Math.max(-30, v)) })}
        />
        <SliderField
          label={c("losses")}
          unit="1/s"
          value={tube.losses_per_s}
          min={1}
          max={100}
          step={1}
          digits={0}
          log
          hint={c("losses_hint")}
          onChange={(v) => onChange({ ...tube, losses_per_s: Math.min(100, Math.max(1, v)) })}
        />
      </div>
      <Figures
        tiles={[
          { key: "tone", label: c("tone"), value: shown.tone_hz, digits: 1, unit: "Hz" },
          { key: "end", label: c("end"), value: shown.end_m * 100, digits: 2, unit: "cm" },
          { key: "onset", label: c("onset"), value: shown.onset_k, digits: 0, unit: "K" },
          { key: "onset_w", label: c("onset_w"), value: shown.onset_w, digits: 0, unit: "W" },
        ]}
      />
    </WidgetCard>
  );
}

function RijkeModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.rijke.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.rijke.model.intro")}</p>
      <Equation
        tex={String.raw`f = \frac{c}{2L'}, \qquad L' = L + 2 \cdot 0.6133\,r, \qquad c = 331.3\,\sqrt{1 + \frac{\theta}{273.15}}\ \text{m/s}`}
        reads={t("experiments.rijke.model.tone")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "L", meaning: s("l"), unit: "m" },
          { tex: "L'", meaning: s("l_eff"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°C" },
        ]}
      />
      <p>{t("experiments.rijke.model.rayleigh")}</p>
      <Equation
        tex={String.raw`D = \frac{1}{2}\,\sin(\omega\tau)\; f\;\frac{\Delta T}{T_0}\;\sin\frac{2\pi\,(x + \Delta)}{L'}`}
        reads={t("experiments.rijke.model.drive")}
        symbols={[
          { tex: "D", meaning: s("drive"), unit: "1/s" },
          { tex: String.raw`\omega = 2\pi f`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: String.raw`\Delta T`, meaning: s("warming"), unit: "K" },
          { tex: "T_0", meaning: s("room"), unit: "K" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: String.raw`\Delta = 0.6133\,r`, meaning: s("end"), unit: "m" },
        ]}
      />
      <p>{t("experiments.rijke.model.losses")}</p>
      <Equation
        tex={String.raw`g = D - \delta, \qquad g > 0:\ \text{the tube sounds}`}
        reads={t("experiments.rijke.model.growth")}
        symbols={[
          { tex: "g", meaning: s("growth"), unit: "1/s" },
          { tex: String.raw`\delta`, meaning: s("losses"), unit: "1/s" },
        ]}
      />
      <p>{t("experiments.rijke.model.numbers")}</p>
    </>
  );
}

function RijkeComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rijke.computed.${key}`);
  const s = (key: string) => t(`experiments.rijke.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\bar u = C\,\sqrt{2gh\,\frac{\Delta T}{T_0 + \Delta T}}, \qquad h = L - x, \qquad P = \rho_0\,c_p\,S\,\bar u\,\Delta T`}
        reads={c("draft")}
        symbols={[
          { tex: String.raw`\bar u`, meaning: s("draft"), unit: "m/s" },
          { tex: "C", meaning: s("discharge") },
          { tex: "g", meaning: s("gravity"), unit: "m/s²" },
          { tex: "h", meaning: s("column"), unit: "m" },
          { tex: "P", meaning: s("power"), unit: "W" },
          { tex: String.raw`\rho_0`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "c_p", meaning: s("cp"), unit: "J/(kg·K)" },
          { tex: "S", meaning: s("area"), unit: "m²" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{Q'(t)}{\bar Q} = \frac{1}{2}\,\frac{u'(t - \tau)}{\bar u}, \qquad \tau = 0.2\,\frac{d}{\bar u}`}
        reads={c("lag")}
        symbols={[
          { tex: String.raw`Q', \bar Q`, meaning: s("heat"), unit: "W" },
          { tex: "u'", meaning: s("swing"), unit: "m/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "d", meaning: s("wire"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`s^2 + \omega^2 + K\,e^{-s\tau} = 0, \qquad s \approx i\omega + D`}
        reads={c("root")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "1/s" },
          { tex: "K", meaning: s("k"), unit: "1/s²" },
        ]}
      />
      <Equation
        tex={String.raw`\dot a = g\,a\,(1 - a^2)\ \ (g > 0), \qquad \dot a = g\,a\ \ (g \le 0)`}
        reads={c("swell")}
        symbols={[{ tex: "a", meaning: s("a") }]}
      />
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

function RijkeTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const defaults = useExperimentsDefaults();
  const tube = (defaults.data?.rijke as Start | undefined) ?? null;
  const rows = useMemo(
    () =>
      tube
        ? Array.from({ length: TRICK_POINTS + 1 }, (_, k) => (k / TRICK_POINTS) * tube.length_m).map((m) => ({
            place: m * 100,
            pressure: pressureShare(tube, m),
            motion: motionShare(tube, m),
            product: pressureShare(tube, m) * motionShare(tube, m),
          }))
        : [],
    [tube],
  );
  return (
    <>
      <p>{t("experiments.rijke.sweet.trick")}</p>
      <p>{t("experiments.rijke.sweet.numbers")}</p>
      <p>{t("experiments.rijke.sweet.sources")}</p>
      {tube && (
        <figure className="space-y-1">
          <SeriesChart
            rows={rows}
            series={[
              { key: "pressure", label: t("experiments.rijke.trick.pressure"), color: hue(PRESSURE_HUE) },
              { key: "motion", label: t("experiments.rijke.trick.motion"), color: hue(MOTION_HUE) },
              { key: "product", label: t("experiments.rijke.trick.product"), color: hue(PRODUCT_HUE), dashed: true },
            ]}
            axes={[
              {
                id: "y",
                title: t("experiments.rijke.trick.share"),
                format: (v) => formatNumber(v, 1, locale),
                includeZero: true,
              },
            ]}
            x={{
              key: "place",
              title: `${t("experiments.rijke.trick.place")} (cm)`,
              format: (v) => formatNumber(v, 0, locale),
            }}
            references={[
              { axis: "x", value: (tube.length_m / 4) * 100, label: "L/4" },
              { axis: "x", value: (tube.length_m / 2) * 100, label: "L/2" },
            ]}
          />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.rijke.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
