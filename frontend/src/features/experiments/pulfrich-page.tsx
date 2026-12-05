import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, RestartButton, RunPauseButton, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  EYES_M,
  GLASS_EYES,
  depthM,
  eyesSeeM,
  figures,
  lagS,
  pathM,
  periodS,
  seenM,
  swingM,
  type GlassEye,
  type Pulfrich,
  type PulfrichFigures,
} from "./simulate/pulfrich";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The views: squares of this many units. The top view keeps its lowest
 *  `BAND` for the eyes, below a break: the metres between them and the
 *  pendulum are not drawn to scale, the pendulum's surroundings are. */
const VIEW = 320;
const PAD = 12;
const BAND = 70;
/** The dark glass, drawn dark in either appearance, as a glass is. */
const GLASS = "#2f343d";
const SEEN_HUE = 0;
const LATE_HUE = 3;
/** The page's sliders, as the exhibit allows: a bob at most half the length out. */
const LENGTH_M = { min: 0.6, max: 2.0 };
const AMPLITUDE_CM = { min: 5, max: 30 };
const DISTANCE_M = { min: 1, max: 4 };
const DENSITY = { min: 0, max: 2 };
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** The trick's chart: the oval's reach at densities this far apart. */
const DENSITY_STEP = 0.02;
/** The play's chart: points over one swing. */
const SWING_POINTS = 240;

const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));
/** The same pendulum with the glass on an eye: the left one, if it lies on the table. */
const glassed = (p: Pulfrich): Pulfrich => (p.eye === "none" ? { ...p, eye: "left" } : p);

/**
 * The Pulfrich pendulum (`experiments.pulfrich`): a pendulum swinging in a
 * plane, seen with a dark glass over one eye, goes round an oval. Drawn from
 * above and from the front, from the browser port (`simulate/pulfrich.ts`,
 * held to the engine by `simulate.test.ts`). No route: the pendulum comes with
 * the defaults. The page starts with the glass put down: holding it before an
 * eye is the visitor's first act, as at the exhibit.
 */
export function PulfrichPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.pulfrich;
  const [built, setBuilt] = useState<Pulfrich | null>(null);
  const build: Pulfrich | null = built ?? (data ? { ...data, eye: "none" } : null);
  return (
    <ExhibitFrame
      exhibit="pulfrich"
      atTheExhibit={
        <>
          <p>{t("experiments.pulfrich.at.swing")}</p>
          <p>{t("experiments.pulfrich.at.oval")}</p>
          <p>{t("experiments.pulfrich.at.shadow")}</p>
        </>
      }
      whatHappens={<PulfrichModel />}
      computed={<PulfrichComputed />}
      sweetSpot={
        build ? <PulfrichTrick p={glassed(build)} /> : <LoadingState className="py-6" label={t("common.loading")} />
      }
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <PulfrichPlay p={build} onBuild={setBuilt} />
          <PulfrichBuild p={build} onBuild={setBuilt} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The exhibit's pendulum with the glass on the left eye, going round its oval. */
export function PulfrichPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.pulfrich;
  return data ? <PulfrichPlay p={data} preview paused={paused} /> : <PreviewPending />;
}

/** Where the top view draws a place `[x, z]`, and how big a metre is there. */
interface TopScale {
  px: (x: number) => number;
  py: (z: number) => number;
  k: number;
  zLow: number;
}

/**
 * The scale of the top view: the pendulum's swing and the oval the glass
 * makes on the left eye (so moving the glass from eye to eye keeps the
 * scale), with a margin, fitted into the square above the eyes' band at one
 * scale both ways. A darker glass or a faster swing makes the oval larger,
 * and the whole drawing smaller.
 */
function topScale(p: Pulfrich, shown: PulfrichFigures): TopScale {
  const margin = 0.15 * p.amplitude_m + 0.03;
  const half = p.amplitude_m + margin;
  const zLow = p.distance_m - shown.nearest_m - margin;
  const zHigh = p.distance_m + shown.farthest_m + margin;
  const region = VIEW - BAND - PAD;
  const k = Math.min((VIEW - 2 * PAD) / (2 * half), region / (zHigh - zLow));
  const bottom = VIEW - BAND;
  return { px: (x) => VIEW / 2 + k * x, py: (z) => bottom - k * (z - zLow), k, zLow };
}

/**
 * The pendulum from above: its straight path in its plane, the oval the bob
 * is seen on, the bob, where the eye behind the glass sees it, and the two
 * lines of sight to where they cross; below a break, the two eyes and the
 * glass.
 */
function TopView({ p, t, scaleFor }: { p: Pulfrich; t: number; scaleFor: PulfrichFigures }) {
  const { t: tr } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const s = topScale(p, scaleFor);
  const path = useMemo(() => pathM(p), [p]);
  const oval = path[0].map((x, i) => `${i ? "L" : "M"}${s.px(x).toFixed(2)},${s.py(path[1][i]).toFixed(2)}`).join("");
  const [left, right] = eyesSeeM(p, t);
  const [seenX, seenZ] = seenM(p, t);
  const now = swingM(p, t);
  const late = p.eye === "left" ? left : p.eye === "right" ? right : null;
  const bottom = VIEW - BAND;
  const eyeY = VIEW - 14;
  // A line of sight from an eye through its picture on the plane, drawn from
  // the region's lower edge up to the crossing, or to the plane if the lines
  // cross in front of it.
  const sight = (eyeX: number, picture: number) => {
    const at = (z: number) => eyeX + ((picture - eyeX) * z) / p.distance_m;
    const top = Math.max(seenZ, p.distance_m);
    return { x1: s.px(at(s.zLow)), y1: bottom, x2: s.px(at(top)), y2: s.py(top), entry: s.px(at(s.zLow)) };
  };
  const leftLine = sight(-EYES_M / 2, left);
  const rightLine = sight(EYES_M / 2, right);
  const eyes = [
    { side: "left" as const, x: s.px(-EYES_M / 2), line: leftLine },
    { side: "right" as const, x: s.px(EYES_M / 2), line: rightLine },
  ];
  const r = Math.max(4, Math.min(9, 0.025 * s.k));
  const zig = (y: number) =>
    Array.from({ length: 17 }, (_, i) => `${i ? "L" : "M"}${(i * VIEW) / 16},${y + (i % 2 ? 3 : -3)}`).join("");
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={tr("experiments.pulfrich.view_top")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      <line
        x1={PAD}
        y1={s.py(p.distance_m)}
        x2={VIEW - PAD}
        y2={s.py(p.distance_m)}
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeDasharray="2 4"
      />
      <text x={PAD} y={s.py(p.distance_m) - 5} fontSize={10} fill="currentColor">
        {tr("experiments.pulfrich.top.plane")}
      </text>
      {eyes.map(({ side, line }) => (
        <line
          key={side}
          x1={line.x1}
          y1={line.y1}
          x2={line.x2}
          y2={line.y2}
          stroke={side === p.eye ? hue(LATE_HUE) : "currentColor"}
          strokeWidth={1.2}
          strokeDasharray={side === p.eye ? "5 3" : undefined}
          strokeOpacity={0.85}
        />
      ))}
      <line
        x1={s.px(-p.amplitude_m)}
        y1={s.py(p.distance_m)}
        x2={s.px(p.amplitude_m)}
        y2={s.py(p.distance_m)}
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeOpacity={0.6}
      />
      {p.eye !== "none" && (
        <path d={`${oval}Z`} fill="none" stroke={hue(SEEN_HUE)} strokeWidth={1.5} strokeDasharray="6 4" />
      )}
      {late !== null && (
        <circle cx={s.px(late)} cy={s.py(p.distance_m)} r={r} fill="none" stroke={hue(LATE_HUE)} strokeWidth={1.5} />
      )}
      <circle cx={s.px(now)} cy={s.py(p.distance_m)} r={r} fill="currentColor" />
      <circle cx={s.px(seenX)} cy={s.py(seenZ)} r={r} fill={hue(SEEN_HUE)} />
      {/* The eyes' band: the lines of sight run on to the eyes, below a break. */}
      {eyes.map(({ side, x, line }) => (
        <line
          key={side}
          x1={x}
          y1={eyeY}
          x2={line.entry}
          y2={bottom}
          stroke={side === p.eye ? hue(LATE_HUE) : "currentColor"}
          strokeWidth={1.2}
          strokeOpacity={0.5}
        />
      ))}
      {/* The break hides where the lines' true slope gives way to the band's. */}
      <rect x={1} y={bottom + 8} width={VIEW - 2} height={22} fill="var(--bg-surface-2)" />
      <path d={zig(bottom + 12)} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <path d={zig(bottom + 26)} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <text x={VIEW - PAD} y={bottom + 44} fontSize={10} fill="currentColor" textAnchor="end">
        {tr("experiments.pulfrich.top.away", { distance: formatNumber(p.distance_m, 1, locale) })}
      </text>
      {eyes.map(({ side, x }) => (
        <g key={side}>
          <circle cx={x} cy={eyeY} r={4} fill="none" stroke="currentColor" strokeWidth={1.5} />
          <text
            x={side === "left" ? x - 9 : x + 9}
            y={eyeY + 4}
            fontSize={10}
            fill="currentColor"
            textAnchor={side === "left" ? "end" : "start"}
          >
            {tr(`experiments.pulfrich.top.${side}`)}
          </text>
          {side === p.eye && (
            <rect
              x={x - 7}
              y={eyeY - 11}
              width={14}
              height={5}
              rx={1}
              fill={GLASS}
              stroke="currentColor"
              strokeWidth={0.75}
            />
          )}
        </g>
      ))}
    </svg>
  );
}

/**
 * The pendulum from the front, as the bare eye sees it: the rod from its
 * pivot, the bob, and, ringed, where the eye behind the glass sees it now.
 */
function FrontView({ p, t }: { p: Pulfrich; t: number }) {
  const { t: tr } = useTranslation();
  const hue = useChartHue();
  const reach = p.amplitude_m + 0.05;
  const k = Math.min((VIEW - 2 * PAD) / (2 * reach), (VIEW - 3 * PAD) / (p.length_m + 0.05));
  const pivot = { x: VIEW / 2, y: 2 * PAD };
  const bob = (x: number) => ({ x: pivot.x + k * x, y: pivot.y + k * Math.sqrt(p.length_m ** 2 - x ** 2) });
  const now = bob(swingM(p, t));
  const late = p.eye === "none" ? null : bob(swingM(p, t - lagS(p)));
  const r = Math.max(5, Math.min(12, 0.04 * k));
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={tr("experiments.pulfrich.view_front")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      <line x1={pivot.x - 40} y1={pivot.y} x2={pivot.x + 40} y2={pivot.y} stroke="currentColor" strokeWidth={3} />
      <line x1={pivot.x} y1={pivot.y} x2={now.x} y2={now.y} stroke="currentColor" strokeWidth={1.5} />
      <circle cx={now.x} cy={now.y} r={r} fill="currentColor" />
      {late && (
        <circle
          cx={late.x}
          cy={late.y}
          r={r}
          fill="none"
          stroke={hue(LATE_HUE)}
          strokeWidth={1.5}
          strokeDasharray="3 2"
        />
      )}
    </svg>
  );
}

/** What the visitor sees the bob do, in words. */
function statusKey(p: Pulfrich, shown: PulfrichFigures): string {
  if (p.eye === "none") return "none";
  return shown.sense === "none" ? "clear" : shown.sense;
}

function PulfrichPlay({
  p,
  onBuild,
  preview = false,
  paused = false,
}: { p: Pulfrich; onBuild?: (next: Pulfrich) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(1);
  const [time, setTime] = useState(0);
  const period = periodS(p.length_m);
  useFrameLoop(running, (dt) => setTime((now) => (now + dt * (preview ? 1 : speed)) % period));
  // A check case's "Set it up": the pendulum, the glass and its eye; held at
  // the case's moment if it names one, else swinging.
  useCheckSetting("pulfrich", (setting) => {
    if (preview) return false;
    const eye = GLASS_EYES.find((e) => e === setting.eye) ?? p.eye;
    onBuild?.({
      length_m: settingNumber(setting, "length_m", p.length_m),
      amplitude_m: settingNumber(setting, "amplitude_m", p.amplitude_m),
      distance_m: settingNumber(setting, "distance_m", p.distance_m),
      density: settingNumber(setting, "density", p.density),
      eye,
    });
    const at = settingNumber(setting, "t_s", Number.NaN);
    setTime(Number.isNaN(at) ? 0 : at);
    setRunning(Number.isNaN(at));
    return true;
  });

  const shown = figures(p);
  const scaleFor = figures(glassed(p));
  const views = (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-center">
      <TopView p={p} t={time} scaleFor={scaleFor} />
      <FrontView p={p} t={time} />
    </div>
  );
  if (preview) return views;

  const tiles: Tile[] = [
    {
      key: "light",
      label: t("experiments.pulfrich.figures.light"),
      value: 100 * shown.light_share,
      digits: 1,
      unit: "%",
    },
    {
      key: "delay",
      label: t("experiments.pulfrich.figures.delay"),
      value: 1000 * shown.delay_s,
      digits: 1,
      unit: "ms",
    },
    { key: "speed", label: t("experiments.pulfrich.figures.speed"), value: shown.speed_m_s, digits: 2, unit: "m/s" },
    {
      key: "shift",
      label: t("experiments.pulfrich.figures.shift"),
      value: 1000 * shown.shift_m,
      digits: 1,
      unit: "mm",
    },
    {
      key: "farthest",
      label: t("experiments.pulfrich.figures.farthest"),
      value: 100 * shown.farthest_m,
      digits: 1,
      unit: "cm",
    },
    {
      key: "nearest",
      label: t("experiments.pulfrich.figures.nearest"),
      value: 100 * shown.nearest_m,
      digits: 1,
      unit: "cm",
    },
    { key: "now", label: t("experiments.pulfrich.figures.now"), value: 100 * depthM(p, time), digits: 1, unit: "cm" },
  ];
  const setGlass = (next: Partial<Pulfrich>) => {
    onBuild?.({ ...p, ...next });
    setRunning(true);
  };
  return (
    <WidgetCard
      title={t("experiments.pulfrich.play.title")}
      hint={t("experiments.pulfrich.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              setTime(0);
              setRunning(true);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <ToggleGroup
            label={t("experiments.pulfrich.play.glass")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={p.eye}
            onChange={(eye: GlassEye) => setGlass({ eye })}
            options={GLASS_EYES.map((eye) => ({ value: eye, label: t(`experiments.pulfrich.play.eyes.${eye}`) }))}
          />
          <SliderField
            label={t("experiments.pulfrich.play.density")}
            unit=""
            value={p.density}
            min={DENSITY.min}
            max={DENSITY.max}
            step={0.1}
            digits={1}
            hint={t("experiments.pulfrich.play.density_hint")}
            onChange={(v) => setGlass({ density: clamp(v, DENSITY) })}
          />
        </div>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pulfrich.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.pulfrich.status.${statusKey(p, shown)}`)}
          </p>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <Figures tiles={tiles} />
        </div>
      </div>
      <SwingChart p={p} hue={hue} locale={locale} />
    </WidgetCard>
  );
}

/** The depth the bob is seen at over one swing, and where it is sideways, from the middle moving right. */
function SwingChart({ p, hue, locale }: { p: Pulfrich; hue: (i: number) => string; locale: string }) {
  const { t } = useTranslation();
  const rows = useMemo(() => {
    const period = periodS(p.length_m);
    return Array.from({ length: SWING_POINTS + 1 }, (_, i) => {
      const at = (period * i) / SWING_POINTS;
      return { t: at, depth: 100 * depthM(p, at), x: 100 * swingM(p, at) };
    });
  }, [p]);
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm text-secondary">{t("experiments.pulfrich.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "depth", label: t("experiments.pulfrich.chart.depth"), color: hue(SEEN_HUE) },
          { key: "x", label: t("experiments.pulfrich.chart.sideways"), color: hue(1), dashed: true, axis: "x_cm" },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.pulfrich.chart.depth")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
          {
            id: "x_cm",
            title: `${t("experiments.pulfrich.chart.sideways")} (cm)`,
            orientation: "right",
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{
          key: "t",
          title: `${t("experiments.pulfrich.chart.time")} (s)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
      />
    </div>
  );
}

function PulfrichBuild({ p, onBuild }: { p: Pulfrich; onBuild: (next: Pulfrich) => void }) {
  const { t } = useTranslation();
  const tiles: Tile[] = [
    {
      key: "period",
      label: t("experiments.pulfrich.figures.period"),
      value: periodS(p.length_m),
      digits: 2,
      unit: "s",
    },
  ];
  return (
    <WidgetCard title={t("experiments.pulfrich.change.title")} hint={t("experiments.pulfrich.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.pulfrich.change.length")}
          unit="m"
          value={p.length_m}
          min={LENGTH_M.min}
          max={LENGTH_M.max}
          step={0.05}
          digits={2}
          hint={t("experiments.pulfrich.change.length_hint")}
          onChange={(v) => onBuild({ ...p, length_m: clamp(v, LENGTH_M) })}
        />
        <SliderField
          label={t("experiments.pulfrich.change.amplitude")}
          unit="cm"
          value={p.amplitude_m * 100}
          min={AMPLITUDE_CM.min}
          max={AMPLITUDE_CM.max}
          step={1}
          digits={0}
          hint={t("experiments.pulfrich.change.amplitude_hint")}
          onChange={(v) => onBuild({ ...p, amplitude_m: clamp(v, AMPLITUDE_CM) / 100 })}
        />
        <SliderField
          label={t("experiments.pulfrich.change.distance")}
          unit="m"
          value={p.distance_m}
          min={DISTANCE_M.min}
          max={DISTANCE_M.max}
          step={0.1}
          digits={1}
          hint={t("experiments.pulfrich.change.distance_hint")}
          onChange={(v) => onBuild({ ...p, distance_m: clamp(v, DISTANCE_M) })}
        />
      </div>
      <div className="mt-4">
        <Figures tiles={tiles} />
      </div>
    </WidgetCard>
  );
}

function PulfrichModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.pulfrich.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.pulfrich.model.intro")}</p>
      <Equation
        tex={String.raw`\Delta t = k\,d, \qquad \frac{I}{I_0} = 10^{-d}`}
        reads={t("experiments.pulfrich.model.delay")}
        symbols={[
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "k", meaning: s("k"), unit: "ms" },
          { tex: "d", meaning: s("d") },
          { tex: String.raw`I/I_0`, meaning: s("light") },
        ]}
      />
      <Equation
        tex={String.raw`x(t) = A \sin \omega t, \qquad \omega = \sqrt{\frac{g}{L}}, \qquad v = A\,\omega`}
        reads={t("experiments.pulfrich.model.swing")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "A", meaning: s("A"), unit: "m" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "L", meaning: s("L"), unit: "m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\Delta x = x(t) - x(t - \Delta t) \approx v\,\Delta t`}
        reads={t("experiments.pulfrich.model.shift")}
        symbols={[
          { tex: String.raw`\Delta x`, meaning: s("dx"), unit: "m" },
          { tex: String.raw`\Delta t`, meaning: s("dt"), unit: "s" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`z = \frac{D\,b}{b \mp \Delta x}`}
        reads={t("experiments.pulfrich.model.crossing")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "b", meaning: s("b"), unit: "m" },
          { tex: String.raw`\Delta x`, meaning: s("dx"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`z - D \approx \pm\,\frac{D}{b}\,v\,\Delta t`}
        reads={t("experiments.pulfrich.model.small")}
        symbols={[
          { tex: "z - D", meaning: s("depth"), unit: "m" },
          { tex: "D/b", meaning: s("ratio") },
        ]}
      />
    </>
  );
}

/** How far the oval reaches behind the plane and in front of it, against the glass's density. */
function reachRows(p: Pulfrich): Record<string, number>[] {
  const count = Math.round((DENSITY.max - DENSITY.min) / DENSITY_STEP);
  return Array.from({ length: count + 1 }, (_, i) => {
    const density = DENSITY.min + i * DENSITY_STEP;
    const shown = figures({ ...p, density });
    return { density, far: 100 * shown.farthest_m, near: 100 * shown.nearest_m };
  });
}

function PulfrichTrick({ p }: { p: Pulfrich }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => reachRows(p), [p]);
  return (
    <>
      <p>{t("experiments.pulfrich.sweet.behind")}</p>
      <p>{t("experiments.pulfrich.sweet.back")}</p>
      <p>{t("experiments.pulfrich.sweet.dark")}</p>
      <p className="text-sm text-secondary">{t("experiments.pulfrich.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "far", label: t("experiments.pulfrich.sweet.far"), color: hue(SEEN_HUE) },
          { key: "near", label: t("experiments.pulfrich.sweet.near"), color: hue(LATE_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.pulfrich.sweet.reach")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "density",
          title: t("experiments.pulfrich.sweet.density"),
          format: (v) => formatNumber(v, 1, locale),
        }}
        references={[{ axis: "x", value: p.density, label: t("experiments.pulfrich.sweet.now") }]}
      />
    </>
  );
}

function PulfrichComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pulfrich.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
