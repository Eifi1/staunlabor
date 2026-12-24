import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, LoadingState, StaticLegend, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BellBuild, BellComputed, BellModel, BellTrick, cm } from "./bell-sections";
import { BellView, type Made, type Poke, SLOW, WATER_HUE } from "./bell-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bell";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BASIN_M, figures, sheet, type Bell } from "./simulate/bell";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The hand's three controls and the build's, as the sliders reach them. */
const FLOW = { min: 1, max: 8 } as const;
const DISC_CM = { min: 1.5, max: 6 } as const;
const ANGLE = { min: -45, max: 30 } as const;
/** The chart's flows, l/min. */
const CHART_STEP = 0.2;
/** The preview's flow swings between these and back in this long, s. */
const PREVIEW = { low: 3, high: 6.5, cycle_s: 8 } as const;
const DEPTH_HUE = 2;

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
      checks={CHECKS}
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
