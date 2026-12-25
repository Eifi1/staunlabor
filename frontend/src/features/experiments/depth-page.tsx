import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, LoadingState, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DepthRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { DepthComputed, DepthModel, DepthTrick } from "./depth-sections";
import { type Build, DisparityChart, PlanView, SeenView, distanceText } from "./depth-views";
import { CHECKS } from "./checks/depth";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ACUITY_MAX_ARCSEC,
  ACUITY_MIN_ARCSEC,
  ARCSEC_RAD,
  BASE_MAX_M,
  BASE_MIN_M,
  EYES_M,
  FARTHEST_M,
  KINDS,
  NEAREST_M,
  baseForM,
  figures,
  type DepthFigures,
  type Kind,
  type Thing,
} from "./simulate/depth";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: the mirrors open from the eyes' distance to the widest and
 *  close again in this long, s. */
const PREVIEW_S = 8;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const isKind = (v: unknown): v is Kind => typeof v === "string" && (KINDS as readonly string[]).includes(v);
/** Whether the mirrors stand wider than the eyes: a hair over, as a log slider lands. */
const throughMirrors = (build: Build) => build.device.base_m > EYES_M * 1.001;

/** The page as it starts: without the mirrors, the visitor's first act as at the exhibit. */
function startBuild(data: DepthRequest): Build {
  return { device: { base_m: EYES_M, acuity_arcsec: data.acuity_arcsec }, scene: data.scene, chosen: data.chosen };
}

/** A check case's build: its mirrors and acuity, the page's scene with the
 *  thing looked at moved to the case's distance. */
function fromSetting(setting: CheckSetting, build: Build, scene: Thing[]): Build {
  const chosen = isKind(setting.chosen) ? setting.chosen : build.chosen;
  const distance = clamp(settingNumber(setting, "distance_m", NaN), NEAREST_M, FARTHEST_M);
  return {
    device: {
      base_m: clamp(settingNumber(setting, "base_m", build.device.base_m), BASE_MIN_M, BASE_MAX_M),
      acuity_arcsec: clamp(
        settingNumber(setting, "acuity_arcsec", build.device.acuity_arcsec),
        ACUITY_MIN_ARCSEC,
        ACUITY_MAX_ARCSEC,
      ),
    },
    scene: scene.map((t) => (t.kind === chosen && Number.isFinite(distance) ? { ...t, distance_m: distance } : t)),
    chosen,
  };
}

/**
 * The depth amplifier (`experiments.depth`): two pairs of mirrors set the
 * eyes' viewpoints metres apart, and the world looks like a model. The scene
 * from above and as the brain builds it, from the browser port
 * (`simulate/depth.ts`, held to the engine by `simulate.test.ts`). No route:
 * the mirrors and the scene come with the defaults.
 */
export function DepthPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuilt] = useState<Build | null>(null);
  const data = defaults.data?.depth;
  const build = built ?? (data ? startBuild(data) : null);
  return (
    <ExhibitFrame
      exhibit="depth"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.depth.at.mirrors")}</p>
          <p>{t("experiments.depth.at.model")}</p>
          <p>{t("experiments.depth.at.far")}</p>
        </>
      }
      whatHappens={<DepthModel />}
      computed={<DepthComputed />}
      sweetSpot={build ? <DepthTrick build={build} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !build || !data ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DepthPlay build={build} wide={data.base_m} scene={data.scene} onBuild={setBuilt} />
      )}
    </ExhibitFrame>
  );
}

/** The mirrors opening and closing: the scene shrinks to a model and grows back. */
export function DepthPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.depth;
  return data ? (
    <DepthPlay build={startBuild(data)} wide={data.base_m} scene={data.scene} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function DepthPlay({
  build,
  wide,
  scene,
  onBuild,
  preview = false,
  paused = false,
}: { build: Build; wide: number; scene: Thing[]; onBuild?: (next: Build) => void } & PreviewMode) {
  const { t } = useTranslation();
  const [time, setTime] = useState(0);
  // Only a preview runs a clock: the mirrors open and close.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  // A check case's "Set it up": its mirrors, acuity, thing and distance.
  useCheckSetting("depth", (setting) => {
    if (preview) return false;
    onBuild?.(fromSetting(setting, build, scene));
    return true;
  });
  const look: Build = useMemo(() => {
    if (!preview) return build;
    const open = (1 - Math.cos((2 * Math.PI * time) / PREVIEW_S)) / 2;
    return { ...build, device: { ...build.device, base_m: EYES_M * (wide / EYES_M) ** open } };
  }, [preview, build, time, wide]);
  const shown = useMemo(() => figures(look.device, look.scene), [look]);
  const choose = onBuild ? (kind: Kind) => onBuild({ ...build, chosen: kind }) : undefined;
  const views = (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
      <figure className="space-y-1">
        <PlanView build={look} shown={shown} onChoose={choose} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.depth.play.caption_plan")}
          </figcaption>
        )}
      </figure>
      <figure className="space-y-1">
        <SeenView build={look} shown={shown} onChoose={choose} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.depth.play.caption_seen")}
          </figcaption>
        )}
      </figure>
    </div>
  );
  if (preview || !onBuild) return views;
  return (
    <WidgetCard title={t("experiments.depth.play.title")} hint={t("experiments.depth.play.hint")}>
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.views}>{views}</div>
        <div className={SIDE.column}>
          <DepthStatus build={build} shown={shown} />
          <DepthControls build={build} wide={wide} onBuild={onBuild} />
          <DepthReadings build={build} shown={shown} />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <p className="text-sm text-secondary">{t("experiments.depth.chart.hint")}</p>
        <DisparityChart build={build} />
      </div>
    </WidgetCard>
  );
}

/** What the brain makes of the thing looked at, in words: where and how tall,
 *  and whether stereo vision tells it from the horizon. */
function DepthStatus({ build, shown }: { build: Build; shown: DepthFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = shown.things.find((k) => k.kind === build.chosen) ?? shown.things[0];
  const through = throughMirrors(build);
  const depthKey = !through
    ? s.eyes_stand_out
      ? "alone_yes"
      : "alone_no"
    : !s.stands_out
      ? "neither"
      : s.eyes_stand_out
        ? "both"
        : "mirrors";
  return (
    <div className="space-y-1" role="status">
      <p className="text-sm font-medium text-primary">
        {t(`experiments.depth.status.${through ? "model" : "alone"}`, {
          thing: t(`experiments.depth.the.${s.kind}`),
          distance: distanceText(s.distance_m, locale),
          height: distanceText(s.height_m, locale),
          seen_distance: distanceText(s.seen_distance_m, locale),
          seen_height: distanceText(s.seen_height_m, locale),
          scale: formatNumber(1 / shown.scale, 0, locale),
        })}
      </p>
      <p className="text-sm text-secondary">{t(`experiments.depth.depth.${depthKey}`)}</p>
    </div>
  );
}

function DepthControls({ build, wide, onBuild }: { build: Build; wide: number; onBuild: (next: Build) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.depth.play.${key}`);
  const through = throughMirrors(build);
  const thing = build.scene.find((k) => k.kind === build.chosen) ?? build.scene[0];
  const setDevice = (patch: Partial<Build["device"]>) => onBuild({ ...build, device: { ...build.device, ...patch } });
  const move = (v: number) =>
    onBuild({
      ...build,
      scene: build.scene.map((k) =>
        k.kind === build.chosen ? { ...k, distance_m: clamp(v, NEAREST_M, FARTHEST_M) } : k,
      ),
    });
  return (
    <>
      <Button
        variant={through ? "secondary" : "accent"}
        size="sm"
        onClick={() => setDevice({ base_m: through ? EYES_M : wide })}
      >
        {p(through ? "mirrors_off" : "mirrors_on")}
      </Button>
      <SliderField
        label={p("base")}
        unit="m"
        value={build.device.base_m}
        min={BASE_MIN_M}
        max={BASE_MAX_M}
        step={0.001}
        digits={3}
        log
        hint={p("base_hint")}
        onChange={(v) => setDevice({ base_m: clamp(v, BASE_MIN_M, BASE_MAX_M) })}
      />
      <ToggleGroup
        label={p("thing")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={build.chosen}
        onChange={(kind: Kind) => onBuild({ ...build, chosen: kind })}
        options={KINDS.map((kind) => ({ value: kind, label: t(`experiments.depth.kinds.${kind}`) }))}
      />
      <SliderField
        label={t("experiments.depth.play.distance", { thing: t(`experiments.depth.kinds.${thing.kind}`) })}
        unit="m"
        value={thing.distance_m}
        min={NEAREST_M}
        max={FARTHEST_M}
        step={1}
        digits={0}
        log
        hint={p("distance_hint")}
        onChange={move}
      />
      <SliderField
        label={p("acuity")}
        unit="″"
        value={build.device.acuity_arcsec}
        min={ACUITY_MIN_ARCSEC}
        max={ACUITY_MAX_ARCSEC}
        step={1}
        digits={0}
        log
        hint={p("acuity_hint")}
        onChange={(v) => setDevice({ acuity_arcsec: clamp(v, ACUITY_MIN_ARCSEC, ACUITY_MAX_ARCSEC) })}
      />
    </>
  );
}

/** The figures of the thing looked at and of the mirrors, open from the
 *  start: without the mirrors they give nothing away, and the button that
 *  sets them stands beside them (Marcel, 2026-12-15). */
function DepthReadings({ build, shown }: { build: Build; shown: DepthFigures }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.depth.figures.${key}`);
  const s = shown.things.find((k) => k.kind === build.chosen) ?? shown.things[0];
  const tiles: Tile[] = [
    { key: "scale", label: f("scale"), value: 1 / shown.scale, digits: 1 },
    { key: "seen_distance", label: f("seen_distance"), value: s.seen_distance_m, digits: 2, unit: "m" },
    { key: "seen_height", label: f("seen_height"), value: s.seen_height_m, digits: 2, unit: "m" },
    { key: "angle", label: f("angle"), value: s.vergence_rad / ARCSEC_RAD, digits: 0, unit: "″" },
    { key: "eyes_angle", label: f("eyes_angle"), value: s.eyes_vergence_rad / ARCSEC_RAD, digits: 1, unit: "″" },
    { key: "step", label: f("step"), value: s.step_m, digits: 2, unit: "m" },
    { key: "eyes_step", label: f("eyes_step"), value: s.eyes_step_m, digits: 2, unit: "m" },
    {
      key: "from_base",
      label: f("from_base"),
      value: baseForM(s.distance_m, build.device.acuity_arcsec),
      digits: 3,
      unit: "m",
    },
    { key: "reach", label: f("reach"), value: shown.farthest_m, digits: 0, unit: "m" },
    { key: "eyes_reach", label: f("eyes_reach"), value: shown.eyes_farthest_m, digits: 0, unit: "m" },
  ];
  return <Figures tiles={tiles} />;
}
