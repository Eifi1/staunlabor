import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { useGlidingTones } from "./doppler-sound";
import { CHECKS } from "./checks/rijke";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RijkeBuild, RijkeComputed, RijkeModel, RijkeTrick, type Start } from "./rijke-sections";
import { type Motion, TubeView } from "./rijke-views";
import {
  HIGHEST,
  HUSH,
  KELVIN,
  LEAST_K,
  MOST_K,
  drivePerS,
  figures,
  growthPerS,
  swell,
  type Tube,
} from "./simulate/rijke";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The standing wave drawn slowed down to this many swings a second, as a
 *  strobe lamp a little off the tone shows it. */
const STROBE_HZ = 0.6;
/** The air drawn this many times slower than it moves, and its wisps this far
 *  apart, m. */
const SLOW = 10;
/** The chart's points along the tube, and the trick's. */
const CHART_POINTS = 150;
const DRIVE_HUE = 0;
const LOSSES_HUE = 5;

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
      checks={CHECKS}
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
