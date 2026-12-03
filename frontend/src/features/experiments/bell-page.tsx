import { useDeferredValue, useMemo, useRef, useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button, LoadingState, StaticLegend, seriesLegendEntries, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BASIN_M, figures, pipeRadiusM, sheet, throwZM, type Bell, type Sheet } from "./simulate/bell";
import { G } from "./simulate/constants";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The hand's three controls and the build's, as the sliders reach them. */
const FLOW = { min: 1, max: 8 } as const;
const DISC_CM = { min: 1.5, max: 6 } as const;
const ANGLE = { min: -45, max: 30 } as const;
const NOZZLE_MM = { min: 5, max: 12 } as const;
const TENSION_MN = { min: 25, max: 75 } as const;

/** The drawing, in metres: half its width, how far it reaches above the disc
 *  and below the basin's water; the nozzle's gap under the disc and the disc's
 *  thickness, drawn. */
const VIEW = { half: 0.33, above: 0.08, below: 0.06, gap: 0.006, disc: 0.004 } as const;
/** "The trick"'s drawing: the bell's right half and the thrown water, as far
 *  out as the throw from the page's bell lands. */
const TRICK = { left: -0.04, right: 0.56 } as const;
/** A poke is drawn ten times slower than the water runs: a bell's water is
 *  from the disc to the pipe in a fraction of a second. */
const SLOW = 10;
/** The chart's flows, l/min. */
const CHART_STEP = 0.2;
/** The preview's flow swings between these and back in this long, s. */
const PREVIEW = { low: 3, high: 6.5, cycle_s: 8 } as const;

/** The water: the palette's cyan; the depth's line beside the width's, and the
 *  water thrown without surface tension, in the palette's blue and ochre. */
const WATER_HUE = 5;
const DEPTH_HUE = 2;
const THROWN_HUE = 3;

const cm = (m: number) => m * 100;

/** The bell a check case's setting asks for, the rest as `bell`. */
function bellOf(bell: Bell, setting: CheckSetting): Bell {
  return {
    flow_l_min: settingNumber(setting, "flow_l_min", bell.flow_l_min),
    disc_m: settingNumber(setting, "disc_m", bell.disc_m),
    angle_deg: settingNumber(setting, "angle_deg", bell.angle_deg),
    nozzle_m: settingNumber(setting, "nozzle_m", bell.nozzle_m),
    tension_n_m: settingNumber(setting, "tension_n_m", bell.tension_n_m),
    gravity_m_s2: settingNumber(setting, "gravity_m_s2", bell.gravity_m_s2),
  };
}

/** A bell and the sheet stepped for it. */
interface Made {
  bell: Bell;
  sheet: Sheet;
}

/**
 * The water bell (`experiments.bell`): a jet against a disc, its sheet stepped
 * from the disc's edge to where it closes by the browser port
 * (`simulate/bell.ts`, held to the engine by `simulate.test.ts`). No route.
 */
export function BellPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBell] = useState<Bell | null>(null);
  const bell = built ?? defaults.data?.bell ?? null;
  // The sheet is stepped again with each step of a slider: a moment's work,
  // but deferred, so a slider never waits for it.
  const traced = useDeferredValue(bell);
  const made = useMemo(() => (traced ? { bell: traced, sheet: sheet(traced) } : null), [traced]);
  return (
    <ExhibitFrame
      exhibit="bell"
      atTheExhibit={
        <>
          <p>{t("experiments.bell.at.fountain")}</p>
          <p>{t("experiments.bell.at.poke")}</p>
        </>
      }
      whatHappens={<BellModel />}
      computed={<BellComputed />}
      sweetSpot={made ? <BellTrick made={made} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !bell || !made ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <BellPlay bell={bell} made={made} onBell={setBell} />
          <BellBuild bell={bell} made={made} onChange={setBell} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The flow swinging up and down: the bell grows and shrinks. */
export function BellPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.bell;
  return data ? <BellPlay bell={data} preview paused={paused} /> : <PreviewPending />;
}

/** Where on the sheet the water is `time` seconds after leaving the disc's edge,
 *  between two of its points; `null` past the sheet's end. */
function along(path: Sheet, time: number): [number, number] | null {
  const ts = path.t_s;
  if (time < 0 || time > ts[ts.length - 1] || ts.length < 2) return null;
  let i = 1;
  while (i < ts.length - 1 && ts[i] < time) i++;
  const f = (time - ts[i - 1]) / (ts[i] - ts[i - 1] || 1);
  return [path.r_m[i - 1] + f * (path.r_m[i] - path.r_m[i - 1]), path.z_m[i - 1] + f * (path.z_m[i] - path.z_m[i - 1])];
}

/** A poke: which side, where on the sheet (the water's time there), and how
 *  long ago in the page's seconds, which run `SLOW` times the water's. */
interface Poke {
  side: 1 | -1;
  from_s: number;
  age_s: number;
}

/** The bell in a section through its axis, to scale: the pipe and its nozzle,
 *  the disc, the sheet as a glassy shell, the basin under it. A click on the
 *  sheet pokes it there. */
function BellView({ made, poke, onPoke }: { made: Made; poke?: Poke | null; onPoke?: (x: number, y: number) => void }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const water = hue(WATER_HUE);
  const svg = useRef<SVGSVGElement>(null);
  const { bell, sheet: path } = made;
  const disc = bell.disc_m / 2;
  const pipe = pipeRadiusM(bell);
  const bore = bell.nozzle_m / 2;
  // The scale stays while the bell hangs; a sheet that climbs over the disc
  // (an upside-down bell) widens the view upwards, so all of it stays in sight.
  const above = Math.max(VIEW.above, path.top_m + 0.03);
  const top = -above;
  const height = above + BASIN_M + VIEW.below;
  const side = (s: 1 | -1) => path.r_m.map((r, i) => `${s * r},${-path.z_m[i]}`);
  const right = side(1);
  const left = side(-1).reverse();
  const shell = path.ends === "none" ? null : `M ${-disc},0 L ${right.join(" L ")} L ${left.join(" L ")} Z`;
  const n = path.r_m.length;
  const end: [number, number] = [path.end_r_m, -path.end_z_m];
  // The last step's direction, for the drops off a torn rim.
  const dx = n > 1 ? path.r_m[n - 1] - path.r_m[n - 2] : 1;
  const dy = n > 1 ? -(path.z_m[n - 1] - path.z_m[n - 2]) : 0;
  const norm = Math.hypot(dx, dy) || 1;
  const hole = poke ? along(path, poke.from_s + poke.age_s / SLOW) : null;
  const click = (e: MouseEvent<SVGSVGElement>) => {
    if (!onPoke || !svg.current) return;
    const p = svgPoint(svg.current, e.clientX, e.clientY);
    if (p) onPoke(p[0], p[1]);
  };
  return (
    <svg
      ref={svg}
      viewBox={`${-VIEW.half} ${top} ${2 * VIEW.half} ${height}`}
      role="img"
      aria-label={t("experiments.bell.view")}
      className={`${STAGE.wide} ${VIEW_FRAME} ${onPoke ? "cursor-pointer" : ""}`}
      onClick={click}
    >
      <defs>
        <radialGradient id="bell-sheen" cx="0.38" cy="0.3" r="0.75">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={0.55} />
          <stop offset="45%" stopColor={water} stopOpacity={0.18} />
          <stop offset="100%" stopColor={water} stopOpacity={0.42} />
        </radialGradient>
      </defs>
      {/* The basin and its water. */}
      <rect x={-VIEW.half} y={BASIN_M} width={2 * VIEW.half} height={VIEW.below} fill={water} opacity={0.25} />
      <line
        x1={-VIEW.half}
        y1={BASIN_M}
        x2={VIEW.half}
        y2={BASIN_M}
        stroke={water}
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      {/* The holder over the disc, the pipe under it and the jet in the gap. */}
      <line x1={0} y1={top} x2={0} y2={-VIEW.disc} stroke="currentColor" vectorEffect="non-scaling-stroke" />
      <rect
        x={-pipe}
        y={VIEW.gap}
        width={2 * pipe}
        height={BASIN_M + VIEW.below - VIEW.gap}
        className="fill-current"
        fillOpacity={0.25}
        stroke="currentColor"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
      <rect x={-bore} y={0} width={2 * bore} height={VIEW.gap} fill={water} opacity={0.7} />
      <rect x={-disc} y={-VIEW.disc} width={2 * disc} height={VIEW.disc} className="fill-current" />
      {shell && (
        <>
          <path d={shell} fill="url(#bell-sheen)" />
          {[right, side(-1)].map((points, k) => (
            <polyline
              key={k}
              points={points.join(" ")}
              fill="none"
              stroke={water}
              strokeWidth={2}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </>
      )}
      {path.ends === "closed" &&
        [1, -1].map((s) => (
          <line
            key={s}
            x1={s * (pipe + 0.0015)}
            y1={end[1]}
            x2={s * (pipe + 0.0015)}
            y2={BASIN_M}
            stroke={water}
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      {path.ends === "basin" &&
        [1, -1].map((s) => (
          <ellipse key={s} cx={s * end[0]} cy={BASIN_M} rx={0.025} ry={0.006} fill={water} opacity={0.6} />
        ))}
      {path.ends === "rim" &&
        [1, -1].flatMap((s) =>
          [0.012, 0.026, 0.042].map((d, k) => (
            <circle
              key={`${s}${k}`}
              cx={s * (end[0] + (d * dx) / norm)}
              cy={end[1] + (d * dy) / norm + d * d * 4}
              r={0.0035 - k * 0.0007}
              fill={water}
              opacity={0.8}
            />
          )),
        )}
      {path.ends === "none" &&
        [1, -1].map((s) => (
          <line
            key={s}
            x1={s * disc}
            y1={0}
            x2={s * disc}
            y2={BASIN_M}
            stroke={water}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      {poke && hole && (
        <g>
          <circle cx={poke.side * hole[0]} cy={-hole[1]} r={0.008} fill="var(--bg-surface-2)" />
          {[0.012, 0.02].map((r, k) => (
            <circle
              key={k}
              cx={poke.side * hole[0]}
              cy={-hole[1]}
              r={r + 0.01 * Math.min(1, poke.age_s)}
              fill="none"
              stroke={water}
              strokeOpacity={Math.max(0, 0.8 - 0.6 * poke.age_s)}
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </g>
      )}
      {/* A ruler of 10 cm on the basin's floor. */}
      <line
        x1={-VIEW.half + 0.02}
        y1={BASIN_M + VIEW.below - 0.015}
        x2={-VIEW.half + 0.12}
        y2={BASIN_M + VIEW.below - 0.015}
        stroke="currentColor"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      <text
        x={-VIEW.half + 0.07}
        y={BASIN_M + VIEW.below - 0.025}
        fontSize={0.018}
        textAnchor="middle"
        fill="currentColor"
      >
        10 cm
      </text>
    </svg>
  );
}

/** Width and depth over the flow, for the bell's disc, angle and build. */
function FlowChart({ bell }: { bell: Bell }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const count = Math.round((FLOW.max - FLOW.min) / CHART_STEP);
    return Array.from({ length: count + 1 }, (_, k) => {
      const flow = FLOW.min + k * CHART_STEP;
      const f = figures({ ...bell, flow_l_min: flow });
      return {
        flow,
        width: f.ends === "none" ? undefined : cm(f.width_m),
        depth: f.depth_m === null ? undefined : cm(f.depth_m),
      };
    });
  }, [bell]);
  const series = [
    { key: "width", label: t("experiments.bell.chart.width"), color: hue(WATER_HUE) },
    { key: "depth", label: t("experiments.bell.chart.depth"), color: hue(DEPTH_HUE) },
  ];
  return (
    <>
      <p className="text-sm text-secondary">{t("experiments.bell.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.bell.chart.size")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "flow",
          title: `${t("experiments.bell.chart.flow")} (l/min)`,
          format: (v) => formatNumber(v, 1, locale),
        }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
    </>
  );
}

function BellPlay({
  bell,
  made: given,
  onBell,
  preview = false,
  paused = false,
}: {
  bell: Bell;
  /** The page's sheet; a preview steps its own, frame by frame. */
  made?: Made;
  onBell?: (next: Bell) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // A check case's "Set it up" takes the whole bell here.
  useCheckSetting("bell", (setting) => {
    if (preview) return false;
    onBell?.(bellOf(bell, setting));
    return true;
  });
  const [clock, setClock] = useState(0);
  const [poke, setPoke] = useState<Poke | null>(null);
  const shownFlow = preview
    ? PREVIEW.low + ((PREVIEW.high - PREVIEW.low) / 2) * (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.cycle_s))
    : bell.flow_l_min;
  const own = useMemo(() => {
    if (given) return null;
    const b = { ...bell, flow_l_min: shownFlow };
    return { bell: b, sheet: sheet(b) };
  }, [given, bell, shownFlow]);
  // `own` is stepped exactly when no sheet is given: the fallback never runs.
  const made = given ?? own ?? { bell, sheet: sheet(bell) };
  const transit = made.sheet.transit_s;
  // A preview runs a clock for the flow; on the page, only a poke does, until
  // the water has carried the hole to the sheet's end.
  useFrameLoop((preview && !paused) || poke !== null, (dt) => {
    if (preview) setClock((c) => c + dt);
    setPoke((p) => (p === null || p.from_s + (p.age_s + dt) / SLOW > transit ? null : { ...p, age_s: p.age_s + dt }));
  });
  const pokeAt = (x: number, y: number) => {
    const path = made.sheet;
    if (path.ends === "none") return;
    const r = Math.abs(x);
    let best = 0;
    path.r_m.forEach((ri, i) => {
      const d = Math.hypot(ri - r, -path.z_m[i] - y);
      const b = Math.hypot(path.r_m[best] - r, -path.z_m[best] - y);
      if (d < b) best = i;
    });
    setPoke({ side: x < 0 ? -1 : 1, from_s: path.t_s[best], age_s: 0 });
  };
  const view = <BellView made={made} poke={poke} onPoke={preview ? undefined : pokeAt} />;
  if (preview) return view;

  const shown = figures(made.bell, made.sheet);
  const path = made.sheet;
  const one = (m: number) => formatNumber(cm(m), 1, locale);
  const status =
    shown.ends === "closed"
      ? t("experiments.bell.play.closed", { depth: one(shown.depth_m ?? 0), width: one(shown.width_m) })
      : shown.ends === "basin"
        ? t("experiments.bell.play.basin", { basin: formatNumber(cm(BASIN_M), 0, locale), width: one(shown.width_m) })
        : shown.ends === "rim"
          ? t("experiments.bell.play.rim", { radius: one(path.end_r_m) })
          : shown.ends === "above"
            ? t("experiments.bell.play.above", { height: one(path.top_m) })
            : t("experiments.bell.play.none", { least: formatNumber(shown.least_flow_l_min, 2, locale) });
  const widest = () => {
    const i = path.r_m.indexOf(Math.max(...path.r_m));
    setPoke({ side: 1, from_s: path.t_s[Math.max(0, i)], age_s: 0 });
  };
  return (
    <WidgetCard
      title={t("experiments.bell.play.title")}
      hint={t("experiments.bell.play.hint")}
      actions={
        <Button size="sm" variant="secondary" onClick={widest} disabled={path.ends === "none"}>
          {t("experiments.bell.play.poke")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.bell.play.flow")}
            unit="l/min"
            value={bell.flow_l_min}
            min={FLOW.min}
            max={FLOW.max}
            step={0.1}
            digits={1}
            hint={t("experiments.bell.play.flow_hint")}
            onChange={(v) => onBell?.({ ...bell, flow_l_min: v })}
          />
          <SliderField
            label={t("experiments.bell.play.disc")}
            unit="cm"
            value={cm(bell.disc_m)}
            min={DISC_CM.min}
            max={DISC_CM.max}
            step={0.1}
            digits={1}
            hint={t("experiments.bell.play.disc_hint")}
            onChange={(v) => onBell?.({ ...bell, disc_m: v / 100 })}
          />
          <SliderField
            label={t("experiments.bell.play.angle")}
            unit="°"
            value={bell.angle_deg}
            min={ANGLE.min}
            max={ANGLE.max}
            step={1}
            digits={0}
            hint={t("experiments.bell.play.angle_hint")}
            onChange={(v) => onBell?.({ ...bell, angle_deg: v })}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bell.play.caption", { slow: SLOW })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Figures
            tiles={[
              {
                key: "speed",
                label: t("experiments.bell.figures.speed"),
                value: shown.speed_m_s,
                digits: 2,
                unit: "m/s",
              },
              {
                key: "width",
                label: t("experiments.bell.figures.width"),
                value: shown.ends === "none" ? null : cm(shown.width_m),
                digits: 1,
                unit: "cm",
              },
              {
                key: "depth",
                label: t("experiments.bell.figures.depth"),
                value: shown.depth_m === null ? null : cm(shown.depth_m),
                digits: 1,
                unit: "cm",
              },
              {
                key: "thickness",
                label: t("experiments.bell.figures.thickness"),
                value: shown.thickness_m * 1000,
                digits: 2,
                unit: "mm",
              },
              {
                key: "widest_thickness",
                label: t("experiments.bell.figures.widest_thickness"),
                value: shown.ends === "none" ? null : shown.widest_thickness_m * 1e6,
                digits: 0,
                unit: "µm",
              },
              {
                key: "transit",
                label: t("experiments.bell.figures.transit"),
                value: shown.ends === "none" ? null : shown.transit_s,
                digits: 2,
                unit: "s",
              },
            ]}
          />
        </div>
      </div>
      <FlowChart bell={made.bell} />
    </WidgetCard>
  );
}

function BellBuild({ bell, made, onChange }: { bell: Bell; made: Made; onChange: (next: Bell) => void }) {
  const { t } = useTranslation();
  const shown = figures(made.bell, made.sheet);
  return (
    <WidgetCard title={t("experiments.bell.change.title")} hint={t("experiments.bell.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={t("experiments.bell.change.nozzle")}
          unit="mm"
          value={bell.nozzle_m * 1000}
          min={NOZZLE_MM.min}
          max={NOZZLE_MM.max}
          step={0.5}
          digits={1}
          hint={t("experiments.bell.change.nozzle_hint")}
          onChange={(v) => onChange({ ...bell, nozzle_m: v / 1000 })}
        />
        <SliderField
          label={t("experiments.bell.change.tension")}
          unit="mN/m"
          value={bell.tension_n_m * 1000}
          min={TENSION_MN.min}
          max={TENSION_MN.max}
          step={0.1}
          digits={1}
          hint={t("experiments.bell.change.tension_hint")}
          onChange={(v) => onChange({ ...bell, tension_n_m: v / 1000 })}
        />
        <SliderField
          label={t("experiments.bell.change.gravity")}
          unit="m/s²"
          value={bell.gravity_m_s2}
          min={0}
          max={G}
          step={0.01}
          digits={2}
          hint={t("experiments.bell.change.gravity_hint")}
          onChange={(v) => onChange({ ...bell, gravity_m_s2: v })}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "taylor",
            label: t("experiments.bell.figures.taylor"),
            value: cm(shown.taylor_m),
            digits: 1,
            unit: "cm",
          },
          {
            key: "least",
            label: t("experiments.bell.figures.least"),
            value: shown.least_flow_l_min,
            digits: 2,
            unit: "l/min",
          },
          {
            key: "bend",
            label: t("experiments.bell.figures.bend"),
            value: shown.turning_per_m === 0 ? null : cm(1 / Math.abs(shown.turning_per_m)),
            digits: 1,
            unit: "cm",
          },
          { key: "weber", label: t("experiments.bell.figures.weber"), value: shown.weber, digits: 0 },
        ]}
      />
    </WidgetCard>
  );
}

function BellModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.bell.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.bell.model.intro")}</p>
      <Equation
        tex={String.raw`U = \frac{Q}{\pi D^2/4}`}
        reads={t("experiments.bell.model.speed")}
        symbols={[
          { tex: "U", meaning: s("u0"), unit: "m/s" },
          { tex: "Q", meaning: s("q"), unit: "m³/s" },
          { tex: "D", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`u^2 = U^2 - 2 g z`}
        reads={t("experiments.bell.model.bernoulli")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "m/s" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`h = \frac{Q}{2\pi r u}`}
        reads={t("experiments.bell.model.thickness")}
        symbols={[
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\left(\rho h u^2 - 2\sigma\right)\kappa = \frac{2\sigma\cos\varphi}{r} + \rho g h \sin\varphi`}
        reads={t("experiments.bell.model.balance")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: String.raw`\sigma`, meaning: s("sigma"), unit: "N/m" },
          { tex: String.raw`\kappa`, meaning: s("kappa"), unit: "1/m" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`R_T = \frac{\rho\,Q\,U}{4\pi\sigma}`}
        reads={t("experiments.bell.model.taylor")}
        symbols={[{ tex: "R_T", meaning: s("rt"), unit: "m" }]}
      />
    </>
  );
}

function BellComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.bell.computed.${key}`);
  const s = (key: string) => t(`experiments.bell.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{dr}{ds} = \cos\psi, \quad \frac{dz}{ds} = \sin\psi, \quad \frac{d\psi}{ds} = \frac{\sin\psi - (\tau g/u)\cos\psi}{\tau u - r}, \quad \frac{dt}{ds} = \frac{1}{u}, \qquad \tau = \frac{\rho Q}{4\pi\sigma}`}
        reads={c("steps")}
        symbols={[
          { tex: "s", meaning: s("s"), unit: "m" },
          { tex: String.raw`\psi`, meaning: s("psi"), unit: "°" },
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
        ]}
      />
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

/** The bell's right half against the water thrown without surface tension. */
function TrickView({ made }: { made: Made }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const water = hue(WATER_HUE);
  const thrown = hue(THROWN_HUE);
  const { bell, sheet: path } = made;
  const disc = bell.disc_m / 2;
  const pipe = pipeRadiusM(bell);
  const points: string[] = [];
  for (let k = 0; k <= 240; k++) {
    const r = disc + ((TRICK.right - disc) * k) / 240;
    const z = throwZM(bell, r);
    points.push(`${r},${-Math.max(z, -BASIN_M)}`);
    if (z <= -BASIN_M) break;
  }
  const height = VIEW.above + BASIN_M + 0.02;
  return (
    <svg
      viewBox={`${TRICK.left} ${-VIEW.above} ${TRICK.right - TRICK.left} ${height}`}
      role="img"
      aria-label={t("experiments.bell.trick_view")}
      className={`${STAGE.wide} ${VIEW_FRAME}`}
    >
      <line
        x1={TRICK.left}
        y1={BASIN_M}
        x2={TRICK.right}
        y2={BASIN_M}
        stroke={water}
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
      />
      <rect x={-disc} y={-VIEW.disc} width={2 * disc} height={VIEW.disc} className="fill-current" />
      <rect
        x={-pipe}
        y={VIEW.gap}
        width={2 * pipe}
        height={BASIN_M - VIEW.gap}
        className="fill-current"
        fillOpacity={0.25}
        stroke="currentColor"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
      {/* A ruler of 10 cm in the empty corner over the throw. */}
      <line
        x1={TRICK.right - 0.12}
        y1={0}
        x2={TRICK.right - 0.02}
        y2={0}
        stroke="currentColor"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      <text x={TRICK.right - 0.07} y={-0.01} fontSize={0.018} textAnchor="middle" fill="currentColor">
        10 cm
      </text>
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke={thrown}
        strokeWidth={2}
        strokeDasharray="6 4"
        vectorEffect="non-scaling-stroke"
      />
      {path.ends !== "none" && (
        <polyline
          points={path.r_m.map((r, i) => `${r},${-path.z_m[i]}`).join(" ")}
          fill="none"
          stroke={water}
          strokeWidth={2.5}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}

function BellTrick({ made }: { made: Made }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = (key: string) => t(`experiments.bell.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.bell.sweet.hoop")}</p>
      <figure className="mx-auto w-full max-w-xl space-y-1">
        <TrickView made={made} />
        <figcaption>
          <StaticLegend
            entries={seriesLegendEntries([
              { key: "bell", label: t("experiments.bell.sweet.bell"), color: hue(WATER_HUE) },
              { key: "thrown", label: t("experiments.bell.sweet.thrown"), color: hue(THROWN_HUE), dash: "6 4" },
            ])}
          />
        </figcaption>
      </figure>
      <p>{t("experiments.bell.sweet.gravity")}</p>
      <Equation
        tex={String.raw`L - r = a\cosh\frac{z - z_e}{a}, \qquad a = (L - R)\,\sin\theta_0, \qquad L = R_T`}
        reads={t("experiments.bell.sweet.catenary")}
        symbols={[
          { tex: "L", meaning: s("l"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "z_e", meaning: s("ze"), unit: "m" },
          { tex: "R", meaning: s("r0"), unit: "m" },
          { tex: String.raw`\theta_0`, meaning: s("theta0"), unit: "°" },
        ]}
      />
      <p>{t("experiments.bell.sweet.heal")}</p>
    </>
  );
}
