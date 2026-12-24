import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/shadows";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { ShadowsBuild, ShadowsComputed, ShadowsModel, ShadowsTrick } from "./shadows-sections";
import { ChartView, PlanView, WallView, brightnessOf } from "./shadows-views";
import { css } from "./simulate/colour";
import {
  LAMPS,
  REACHES,
  blocked,
  chromaticity,
  light,
  makeScene,
  onScreen,
  tristimulus,
  type Rgb,
  type Scene,
} from "./simulate/shadows";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Where the reader's tap starts: on the lit wall, above the hand's shadows. */
const START_PROBE: [number, number] = [0.25, 1.35];
/** The preview's hand goes to the wall and back in this long, s, and its picture is drawn this often. */
const PREVIEW_CYCLE_S = 10;
const PREVIEW_STEP_S = 0.25;
const PREVIEW_PIXELS = 160;
/** The colours a patch whole in the light of some lamps has at full brightness, in `REACHES`' order. */
const COLOURS = ["white", "cyan", "magenta", "yellow", "red", "green", "blue", "black"] as const;

/** The page's state: where the lamps and the object stand (`places`, every lamp at full light), the lamps'
 *  brightness, and the point of the wall the reader reads. Apart, so a dimmed lamp casts no shadow again. */
interface Setup {
  places: Scene;
  brightness: Rgb;
  probe: [number, number];
}

const lit = (scene: Scene, brightness: Rgb): Scene => ({
  ...scene,
  red: { ...scene.red, brightness: brightness[0] },
  green: { ...scene.green, brightness: brightness[1] },
  blue: { ...scene.blue, brightness: brightness[2] },
});

const setupOf = (start: Scene): Setup => ({
  places: lit(start, [1, 1, 1]),
  brightness: brightnessOf(start),
  probe: START_PROBE,
});

/** The setup a check case asks for: the page's scene with the case's object, lamps and tapped point. */
function setupFor(start: Scene, setting: CheckSetting): Setup {
  const base = setupOf(start);
  const shape = setting.shape === "rod" || setting.shape === "hand" ? setting.shape : base.places.shape;
  return {
    // The engine's checks on the scene: a case asking for one it refuses fails here, not in a drawing.
    places: makeScene({
      ...base.places,
      shape,
      lamp_m: settingNumber(setting, "lamp_m", base.places.lamp_m),
      object_distance_m: settingNumber(setting, "object_distance_m", base.places.object_distance_m),
    }),
    brightness: [
      settingNumber(setting, "red", 1),
      settingNumber(setting, "green", 1),
      settingNumber(setting, "blue", 1),
    ],
    probe: [settingNumber(setting, "x_m", START_PROBE[0]), settingNumber(setting, "z_m", START_PROBE[1])],
  };
}

/**
 * The coloured shadows (`experiments.shadows`): a red, a green and a blue lamp,
 * a hand or a rod before a white wall, from the browser port
 * (`simulate/shadows.ts`, held to the engine by `simulate.test.ts`). No route:
 * the scene comes with the defaults.
 */
export function ShadowsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shadows;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? setupOf(start) : null);
  const scene = useMemo(() => (setup ? lit(setup.places, setup.brightness) : null), [setup]);
  return (
    <ExhibitFrame
      exhibit="shadows"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shadows.at.lamps")}</p>
          <p>{t("experiments.shadows.at.hand")}</p>
        </>
      }
      whatHappens={<ShadowsModel />}
      computed={<ShadowsComputed />}
      sweetSpot={scene ? <ShadowsTrick scene={scene} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !start || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ShadowsPlay setup={setup} onSetup={setSetup} start={start} />
          <ShadowsBuild places={setup.places} onPlaces={(places) => setSetup({ ...setup, places })} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The hand going nearer the wall and back: the three shadows close up and spread apart. */
export function ShadowsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shadows;
  const [time, setTime] = useState(0);
  useFrameLoop(!paused, (dt) => setTime((s) => s + dt));
  // Drawn a few times a second, not every frame: each picture casts three shadows point by point.
  const step = Math.floor(time / PREVIEW_STEP_S);
  const places = useMemo(() => {
    if (!start) return null;
    const phase = (2 * Math.PI * step * PREVIEW_STEP_S) / PREVIEW_CYCLE_S;
    return { ...lit(start, [1, 1, 1]), object_distance_m: 0.45 - 0.3 * Math.cos(phase) };
  }, [start, step]);
  return places && start ? (
    <WallView places={places} brightness={brightnessOf(start)} width={PREVIEW_PIXELS} />
  ) : (
    <PreviewPending />
  );
}

function ShadowsPlay({ setup, onSetup, start }: { setup: Setup; onSetup: (next: Setup) => void; start: Scene }) {
  const { t } = useTranslation();
  const scene = lit(setup.places, setup.brightness);
  // A check case's "Set it up": the object, the lamps' size and brightness, the point read.
  useCheckSetting("shadows", (setting) => {
    onSetup(setupFor(start, setting));
    return true;
  });
  const setBrightness = (index: number, percent: number) => {
    const next: Rgb = [...setup.brightness];
    next[index] = Math.min(1, Math.max(0, percent / 100));
    onSetup({ ...setup, brightness: next });
  };
  const [x, z] = setup.probe;
  const shares = [0, 1, 2].map((k) => 1 - blocked(setup.places, k, x, z));
  const patch = light(scene, x, z);
  return (
    <WidgetCard title={t("experiments.shadows.play.title")} hint={t("experiments.shadows.play.hint")}>
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,5fr)_minmax(0,2fr)] sm:items-center">
              <WallView
                places={setup.places}
                brightness={setup.brightness}
                probe={setup.probe}
                onProbe={(probe) => onSetup({ ...setup, probe })}
              />
              <PlanView scene={scene} onScene={(places) => onSetup({ ...setup, places: lit(places, [1, 1, 1]) })} />
            </div>
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.shadows.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {LAMPS.map((name, k) => (
            <SliderField
              key={name}
              label={t(`experiments.shadows.play.${name}`)}
              unit="%"
              value={100 * setup.brightness[k]}
              min={0}
              max={100}
              step={1}
              digits={0}
              hint={t("experiments.shadows.play.brightness_hint")}
              onChange={(v) => setBrightness(k, v)}
            />
          ))}
          <PatchReadout shares={shares} brightness={setup.brightness} patch={patch} />
          <div className="mx-auto w-full max-w-xs">
            <ChartView scene={scene} tapped={patch} />
          </div>
          <p className="text-caption text-muted">{t("experiments.shadows.play.chart_caption")}</p>
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the tapped patch gets: which lamps reach it, its colour, its brightness and chromaticity. */
function PatchReadout({ shares, brightness, patch }: { shares: number[]; brightness: Rgb; patch: Rgb }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const list = new Intl.ListFormat(locale, { type: "conjunction" });
  const names = (keep: (share: number) => boolean) =>
    list.format(
      LAMPS.filter((_, k) => keep(shares[k])).map((name) => t(`experiments.shadows.play.lamp_names.${name}`)),
    );
  // A share the disc against the outline leaves a hair off whole is whole.
  const whole = (share: number) => share > 1 - 1e-9;
  const none = (share: number) => share < 1e-9;
  const partly = shares.some((share) => !whole(share) && !none(share));
  const reach = shares.map(whole);
  const clean = !partly && LAMPS.every((_, k) => !reach[k] || brightness[k] === 1);
  const colour = COLOURS[REACHES.findIndex((r) => r.every((on, k) => on === reach[k]))];
  const screen = onScreen(patch);
  const xy = chromaticity(patch);
  const lines = [
    shares.some(whole)
      ? t("experiments.shadows.play.reach_some", { lamps: names(whole) })
      : t("experiments.shadows.play.reach_none"),
    partly ? t("experiments.shadows.play.partly", { lamps: names((s) => !whole(s) && !none(s)) }) : "",
    clean ? t("experiments.shadows.play.together", { colour: t(`experiments.shadows.play.colours.${colour}`) }) : "",
  ];
  const tiles: Tile[] = [
    ...LAMPS.map((name, k) => ({
      key: name,
      label: t(`experiments.shadows.figures.${name}`),
      value: 100 * patch[k],
      digits: 0,
      unit: "%",
    })),
    {
      key: "luminance",
      label: t("experiments.shadows.figures.luminance"),
      value: 100 * tristimulus(patch)[1],
      digits: 1,
      unit: "%",
    },
    { key: "x", label: t("experiments.shadows.figures.x"), value: xy ? xy[0] : null, digits: 3 },
    { key: "y", label: t("experiments.shadows.figures.y"), value: xy ? xy[1] : null, digits: 3 },
  ];
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3">
        <span
          className="mt-0.5 size-8 shrink-0 rounded border border-subtle"
          style={{ background: css(screen) }}
          aria-hidden
        />
        <p className="text-sm font-medium text-primary" role="status">
          {lines.filter(Boolean).join(" ")}
        </p>
      </div>
      <p className="text-sm text-secondary">
        {t("experiments.shadows.play.screen", {
          r: Math.round(255 * screen[0]),
          g: Math.round(255 * screen[1]),
          b: Math.round(255 * screen[2]),
        })}
      </p>
      <Figures tiles={tiles} />
    </div>
  );
}
