import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pulfrich";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { DENSITY, PulfrichBuild, PulfrichComputed, PulfrichModel, PulfrichTrick, clamp } from "./pulfrich-sections";
import { FrontView, SEEN_HUE, TopView } from "./pulfrich-views";
import {
  GLASS_EYES,
  depthM,
  figures,
  periodS,
  swingM,
  type GlassEye,
  type Pulfrich,
  type PulfrichFigures,
} from "./simulate/pulfrich";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** The play's chart: points over one swing. */
const SWING_POINTS = 240;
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
      checks={CHECKS}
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
          <RestartButton onRunningChange={setRunning} onClick={() => setTime(0)} />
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
