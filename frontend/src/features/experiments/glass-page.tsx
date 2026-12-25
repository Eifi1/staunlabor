import { useMemo, useRef, useState } from "react";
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
import { CHECKS } from "./checks/glass";
import { ExhibitFrame } from "./exhibit-frame";
import { CHART_POINTS, GlassBuild, GlassComputed, GlassModel, GlassTrick } from "./glass-sections";
import { SideView, TopView } from "./glass-views";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { THINNEST, figures, toneHz, type Glass } from "./simulate/glass";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The answer comes out once the reader has rubbed the glass nearly empty and
 *  nearly full: the museum's question is which of the two sings higher. */
const LOW_FILL = 0.2;
const HIGH_FILL = 0.8;
/** The preview pours and empties the glass once in this many seconds. */
const PREVIEW_POUR_S = 10;
const TONE_HUE = 0;

/** The engine's bounds, kept as the reader moves one slider: a wall at most an
 *  eighth of the rim's radius, a bowl at least as tall as that radius. */
function fitted(next: Glass): Glass {
  return {
    ...next,
    wall_m: Math.min(next.wall_m, THINNEST * next.radius_m),
    height_m: Math.max(next.height_m, next.radius_m),
  };
}

/**
 * The singing glass (`experiments.glass`): a wine glass rubbed on its rim,
 * water poured in. From the browser port (`simulate/glass.ts`, held to the
 * engine by `simulate.test.ts`): the tone, a closed form. No route.
 */
export function GlassPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.glass as Glass | undefined) ?? null;
  const [built, setBuilt] = useState<Glass | null>(null);
  const glass = built ?? start;
  return (
    <ExhibitFrame
      exhibit="glass"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.glass.at.table")}</p>
          <p>{t("experiments.glass.at.rub")}</p>
        </>
      }
      whatHappens={<GlassModel />}
      computed={<GlassComputed />}
      sweetSpot={<GlassTrick />}
    >
      {defaults.isPending || !glass || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <GlassPlay glass={glass} start={start} onChange={(next) => setBuilt(fitted(next))} />
          <GlassBuild glass={glass} onChange={(next) => setBuilt(fitted(next))} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The glass being filled and emptied while the finger goes round, for the overview. */
export function GlassPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const glass = defaults.data?.glass as Glass | undefined;
  if (!glass) return <PreviewPending />;
  return <GlassPlay glass={glass} start={glass} preview paused={paused} />;
}

function GlassPlay({
  glass,
  start,
  onChange,
  preview = false,
  paused = false,
}: { glass: Glass; start: Glass; onChange?: (next: Glass) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [fill, setFill] = useState(0);
  const [rubbing, setRubbing] = useState(preview);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const [clock, setClock] = useState(0);
  const held = useHeld();
  const heard = useRef({ low: false, high: false });
  const { running, setRunning } = useRunning({ preview, paused });

  // The preview pours and empties the glass, the finger always on the rim.
  useFrameLoop(preview && running, (dt) => setClock((c) => (c + dt) % PREVIEW_POUR_S));
  const level = preview ? 0.5 - 0.5 * Math.cos((2 * Math.PI * clock) / PREVIEW_POUR_S) : fill;

  /** Notes a level heard: once nearly empty and nearly full, the answer is out. */
  const hear = (at: number, on: boolean) => {
    if (!on) return;
    if (at <= LOW_FILL) heard.current.low = true;
    if (at >= HIGH_FILL) heard.current.high = true;
    if (heard.current.low && heard.current.high) held.show();
  };
  const pour = (next: number) => {
    const at = Math.min(1, Math.max(0, next));
    setFill(at);
    hear(at, rubbing);
  };
  const rub = (on: boolean) => {
    setRubbing(on);
    if (on) setRunning(true);
    hear(fill, on);
  };

  // A check case's "Set it up": the page's glass with the case's liquid,
  // filled as the case says, the finger on the rim.
  useCheckSetting("glass", (setting) => {
    if (preview) return false;
    onChange?.({ ...start, liquid_kg_m3: settingNumber(setting, "liquid_kg_m3", start.liquid_kg_m3) });
    setFill(Math.min(1, Math.max(0, settingNumber(setting, "fill", fill))));
    setRubbing(true);
    setRunning(true);
    return true;
  });

  const shown = useMemo(() => figures(glass, level), [glass, level]);
  const tones = useGlidingTones(soundOn && !preview, [{ hz: shown.tone_hz, level: rubbing ? 1 : 0 }], volume / 100);
  const rows = useMemo(() => {
    if (preview) return [];
    const grid = [...Array.from({ length: CHART_POINTS + 1 }, (_, k) => k / CHART_POINTS), fill].sort((a, b) => a - b);
    return grid.map((x) => ({ fill: x * 100, tone: toneHz(glass, x) }));
  }, [glass, fill, preview]);

  const views = (
    <div className="view-group mx-auto grid w-full max-w-[18rem] grid-cols-1 gap-4 sm:max-w-none sm:grid-cols-2">
      <SideView glass={glass} fill={level} onPour={preview ? undefined : pour} />
      <TopView fill={level} rubbing={rubbing} running={running} preview={preview} />
    </div>
  );
  if (preview) return views;

  return (
    <WidgetCard
      title={t("experiments.glass.play.title")}
      hint={t("experiments.glass.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-1">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.glass.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.glass.play.fill")}
            unit="%"
            value={fill * 100}
            min={0}
            max={100}
            step={1}
            digits={0}
            hint={t("experiments.glass.play.fill_hint")}
            onChange={(v) => pour(v / 100)}
          />
          <Switch
            label={t("experiments.glass.play.rub")}
            description={t("experiments.glass.play.rub_hint")}
            checked={rubbing}
            onCheckedChange={rub}
          />
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={tones.available}
            hint={t("experiments.glass.play.sound_hint")}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.glass.play.volume")}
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
              { key: "tone", label: t("experiments.glass.play.tone"), value: shown.tone_hz, digits: 1, unit: "Hz" },
              { key: "empty", label: t("experiments.glass.play.empty"), value: shown.empty_hz, digits: 1, unit: "Hz" },
              {
                key: "level",
                label: t("experiments.glass.play.level"),
                value: fill * glass.height_m * 100,
                digits: 1,
                unit: "cm",
              },
            ]}
          />
        </div>
      </div>
      <HeldAnswer held={held}>
        <p className="text-sm font-medium text-primary" role="status">
          {t("experiments.glass.play.verdict", {
            full: formatNumber(shown.full_hz, 0, locale),
            empty: formatNumber(shown.empty_hz, 0, locale),
            cents: formatNumber(shown.full_cents, 0, locale),
          })}
        </p>
        <Figures
          tiles={[
            { key: "cents", label: t("experiments.glass.play.cents"), value: shown.cents, digits: 0, unit: "Cent" },
            { key: "half", label: t("experiments.glass.play.half"), value: shown.half_hz, digits: 1, unit: "Hz" },
            { key: "full", label: t("experiments.glass.play.full"), value: shown.full_hz, digits: 1, unit: "Hz" },
          ]}
        />
        <figure className="space-y-1">
          <SeriesChart
            rows={rows}
            series={[{ key: "tone", label: t("experiments.glass.chart.tone"), color: hue(TONE_HUE) }]}
            axes={[
              {
                id: "y",
                title: `${t("experiments.glass.chart.tone")} (Hz)`,
                format: (v) => formatNumber(v, 0, locale),
                includeZero: true,
              },
            ]}
            x={{
              key: "fill",
              title: `${t("experiments.glass.chart.fill")} (%)`,
              format: (v) => formatNumber(v, 0, locale),
            }}
            references={[{ axis: "x", value: fill * 100 }]}
            markers={[{ x: fill * 100, y: shown.tone_hz, label: t("experiments.glass.chart.here") }]}
          />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.glass.chart.caption")}
          </figcaption>
        </figure>
      </HeldAnswer>
    </WidgetCard>
  );
}
