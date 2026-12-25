import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CHECKS } from "./checks/jet";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { JetBuild, JetComputed, JetModel, JetTrick, type Traced } from "./jet-sections";
import { CloseView, LEVEL_MAX, SceneView } from "./jet-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { MAX_TILT_DEG, beam, figuresOf, type Jet } from "./simulate/jet";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's laser tilts from straight up past its limit and back in this long, s. */
const PREVIEW_CYCLE_S = 12;
const PREVIEW_TILT_DEG = 48;
const LEVEL_MIN = 0.005;

/**
 * The light in the water jet (`experiments.jet`): a laser through a tank into
 * the hole its water leaves by, the jet arcing into a basin, and the beam
 * traced through it, from the browser port (`simulate/jet.ts`, held to the
 * engine by `simulate.test.ts`). No route.
 */
export function JetPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.jet;
  const [built, setJet] = useState<Jet | null>(null);
  const [tilt, setTilt] = useState(0);
  const jet = built ?? data ?? null;
  // The beam is traced again with each step of a slider: a moment's work, but
  // deferred, so a slider never waits for it. Once, for the twin and the build.
  const tracedJet = useDeferredValue(jet);
  const tracedTilt = useDeferredValue(tilt);
  const light = useMemo(() => (tracedJet ? beam(tracedJet, tracedTilt) : null), [tracedJet, tracedTilt]);
  return (
    <ExhibitFrame
      exhibit="jet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.jet.at.tank")}</p>
          <p>{t("experiments.jet.at.follows")}</p>
          <p>{t("experiments.jet.at.colladon")}</p>
        </>
      }
      whatHappens={<JetModel />}
      computed={<JetComputed />}
      sweetSpot={jet ? <JetTrick jet={jet} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !jet || !tracedJet || !light ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <JetPlay
            jet={jet}
            tilt={tilt}
            traced={{ jet: tracedJet, tilt: tracedTilt, light }}
            onTilt={setTilt}
            onJet={setJet}
          />
          <JetBuild jet={jet} traced={{ jet: tracedJet, tilt: tracedTilt, light }} onChange={setJet} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The laser tilting up past its limit and back: the jet glows, then the light leaves at the hole. */
export function JetPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.jet;
  return data ? <JetPlay jet={data} tilt={0} preview paused={paused} /> : <PreviewPending />;
}

function JetPlay({
  jet,
  tilt,
  traced: given,
  onTilt,
  onJet,
  preview = false,
  paused = false,
}: {
  jet: Jet;
  tilt: number;
  /** The page's beam; a preview traces its own, frame by frame. */
  traced?: Traced;
  onTilt?: (deg: number) => void;
  onJet?: (next: Jet) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // A check case's "Set it up" takes the whole case here: the laser's tilt and the build.
  useCheckSetting("jet", (setting) => {
    if (preview) return false;
    onTilt?.(settingNumber(setting, "tilt_deg", tilt));
    onJet?.({
      ...jet,
      level_m: settingNumber(setting, "level_m", jet.level_m),
      hole_m: settingNumber(setting, "hole_m", jet.hole_m),
      drop_m: settingNumber(setting, "drop_m", jet.drop_m),
      index: settingNumber(setting, "index", jet.index),
    });
    return true;
  });
  const [time, setTime] = useState(0);
  // Only a preview runs a clock, for its auto mode; on the page the reader moves it.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  const shownTilt = preview ? 0.5 * PREVIEW_TILT_DEG * (1 - Math.cos((2 * Math.PI * time) / PREVIEW_CYCLE_S)) : tilt;
  const own = useMemo(
    () => (given ? null : { jet, tilt: shownTilt, light: beam(jet, shownTilt) }),
    [given, jet, shownTilt],
  );
  // `own` is traced exactly when no beam is given: the fallback never runs.
  const traced = given ?? own ?? { jet, tilt: shownTilt, light: beam(jet, shownTilt) };
  const light = traced.light;
  const scene = <SceneView jet={traced.jet} tilt={traced.tilt} light={light} />;
  if (preview) return scene;

  const shown = figuresOf(traced.jet, light);
  const pct = (share: number) => formatNumber(share * 100, 1, locale);
  const status =
    shown.arrives === 1
      ? t("experiments.jet.play.all_in", {
          steepest: formatNumber(shown.steepest_deg ?? 90, 1, locale),
          critical: formatNumber(shown.critical_deg, 1, locale),
        })
      : shown.arrives === 0
        ? t("experiments.jet.play.all_out", { critical: formatNumber(shown.critical_deg, 1, locale) })
        : t("experiments.jet.play.some_out", { out: pct(1 - shown.arrives), arrives: pct(shown.arrives) });
  return (
    <WidgetCard title={t("experiments.jet.play.title")} hint={t("experiments.jet.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.jet.play.level")}
            unit="cm"
            value={jet.level_m * 100}
            min={LEVEL_MIN * 100}
            max={LEVEL_MAX * 100}
            step={0.1}
            digits={1}
            hint={t("experiments.jet.play.level_hint")}
            onChange={(v) => onJet?.({ ...jet, level_m: v / 100 })}
          />
          <SliderField
            label={t("experiments.jet.play.tilt")}
            unit="°"
            value={tilt}
            min={-MAX_TILT_DEG}
            max={MAX_TILT_DEG}
            step={0.5}
            digits={1}
            hint={t("experiments.jet.play.tilt_hint")}
            onChange={(v) => onTilt?.(v)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <div className="view-group grid grid-cols-1 gap-4 md:grid-cols-2">
            <figure className="space-y-1">
              {scene}
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.jet.play.scene_caption")}
              </figcaption>
            </figure>
            <figure className="space-y-1">
              <CloseView jet={traced.jet} tilt={traced.tilt} light={light} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.jet.play.close_caption")}
              </figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Figures
            tiles={[
              {
                key: "speed",
                label: t("experiments.jet.figures.speed"),
                value: shown.speed_m_s,
                digits: 2,
                unit: "m/s",
              },
              {
                key: "bend",
                label: t("experiments.jet.figures.bend"),
                value: shown.bend_radius_m * 100,
                digits: 1,
                unit: "cm",
              },
              {
                key: "critical",
                label: t("experiments.jet.figures.critical"),
                value: shown.critical_deg,
                digits: 1,
                unit: "°",
              },
              {
                key: "steepest",
                label: t("experiments.jet.figures.steepest"),
                value: shown.steepest_deg,
                digits: 1,
                unit: "°",
              },
              {
                key: "arrives",
                label: t("experiments.jet.figures.arrives"),
                value: shown.arrives * 100,
                digits: 1,
                unit: "%",
              },
              {
                key: "first_out",
                label: t("experiments.jet.figures.first_out"),
                value: shown.first_out_m === null ? null : shown.first_out_m * 100,
                digits: 1,
                unit: "cm",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
