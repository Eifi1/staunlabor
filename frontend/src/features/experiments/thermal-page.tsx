import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, StaticLegend, Switch, ToggleGroup, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/thermal";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CUP_NAMES,
  apparentC,
  bandShare,
  exitanceWM2,
  kelvin,
  peakM,
  spectralRadiance,
  type CupName,
} from "./simulate/thermal";
import { SIDE, STAGE } from "./stage";
import { ROOM_HUE, ThermalComputed, ThermalModel, ThermalTrick, WATER_HUE } from "./thermal-sections";
import { EyeView, HeatView, type Range, type Scene, type Seen, type Target } from "./thermal-views";
import { useExperimentsDefaults } from "./use-experiments";

const TARGETS: readonly Target[] = [...CUP_NAMES, "hand"];

/** The sliders' ranges, °C: water from ice-cold to nearly boiling, a room from
 *  cool to hot. The engine allows 0–100 and 0–40. */
const WATER = { min: 0, max: 95 } as const;
const ROOM = { min: 10, max: 35 } as const;

function look(scene: Scene): Seen {
  const cups = Object.fromEntries(
    CUP_NAMES.map((name) => {
      const e = scene.cups[name].emissivity;
      return [
        name,
        {
          emissivity: e,
          apparent: apparentC(scene, e, scene.water_c),
          mirror: apparentC(scene, e, scene.water_c, "hand"),
        },
      ];
    }),
  ) as Seen["cups"];
  return {
    cups,
    surface: apparentC(scene, scene.water, scene.water_c),
    hand: apparentC(scene, scene.skin, scene.hand_c),
    room: scene.room_c,
  };
}

function rangeOf(seen: Seen): Range {
  const all = [
    seen.room,
    seen.hand,
    seen.surface,
    ...CUP_NAMES.flatMap((n) => [seen.cups[n].apparent, seen.cups[n].mirror]),
  ];
  const lo = Math.floor(Math.min(...all) / 5) * 5;
  const hi = Math.max(lo + 10, Math.ceil(Math.max(...all) / 5) * 5);
  return { lo, hi };
}

/**
 * The heat picture (`experiments.thermal`): four cups of the same hot water
 * and a hand, as the eye sees them and as a heat camera does, from the
 * browser port (`simulate/thermal.ts`, held to the engine by
 * `simulate.test.ts`). No route: the scene and its cups come with the defaults.
 */
export function ThermalPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.thermal;
  const [built, setBuilt] = useState<Scene | null>(null);
  const scene = built ?? data ?? null;
  const [target, setTarget] = useState<Target>("metal");
  return (
    <ExhibitFrame
      exhibit="thermal"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.thermal.at.table")}</p>
          <p>{t("experiments.thermal.at.screen")}</p>
        </>
      }
      whatHappens={<ThermalModel />}
      computed={<ThermalComputed />}
      sweetSpot={scene ? <ThermalTrick scene={scene} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !scene ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <ThermalPlay scene={scene} onScene={setBuilt} target={target} onTarget={setTarget} />
          <ThermalCurves scene={scene} target={target} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The preview: the camera's picture, the hand moving from cup to cup. */
export function ThermalPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.thermal;
  return data ? <ThermalPlay scene={data} target="metal" preview paused={paused} /> : <PreviewPending />;
}
/** The preview's hand moves on to the next cup after this long, s. */
const PREVIEW_STAY_S = 1.6;

function ThermalPlay({
  scene,
  onScene,
  target,
  onTarget,
  preview = false,
  paused = false,
}: {
  scene: Scene;
  onScene?: (next: Scene) => void;
  target: Target;
  onTarget?: (next: Target) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [camera, setCamera] = useState(false);
  const [handAt, setHandAt] = useState<CupName>(target === "hand" ? "metal" : target);
  const [clock, setClock] = useState(0);
  useFrameLoop(preview && !paused, (dt) => setClock((s) => s + dt));
  const seen = useMemo(() => look(scene), [scene]);
  const range = rangeOf(seen);
  const choose = (next: Target) => {
    if (next !== "hand") setHandAt(next);
    onTarget?.(next);
  };
  // A check case's "Set it up": the cup, the water and the room, the camera on;
  // the cases about a body as warm as skin read the hand.
  useCheckSetting("thermal", (setting) => {
    if (preview) return false;
    const cup = setting.cup;
    if (typeof cup === "string" && (CUP_NAMES as readonly string[]).includes(cup)) choose(cup as CupName);
    else if ("hand_c" in setting) choose("hand");
    onScene?.({
      ...scene,
      water_c: settingNumber(setting, "water_c", scene.water_c),
      room_c: settingNumber(setting, "room_c", scene.room_c),
    });
    setCamera(true);
    return true;
  });
  if (preview) {
    const at = CUP_NAMES[Math.floor(clock / PREVIEW_STAY_S) % CUP_NAMES.length];
    return <HeatView seen={seen} range={range} handAt={at} target={at} on />;
  }

  const c = (v: number) => formatNumber(v, 1, locale);
  const cup = target === "hand" ? null : seen.cups[target];
  const status = !camera
    ? t("experiments.thermal.play.guess")
    : cup
      ? t("experiments.thermal.play.status_cup", {
          cup: t(`experiments.thermal.in_text.${target}`),
          true: formatNumber(scene.water_c, 0, locale),
          seen: c(cup.apparent),
          mirror: c(cup.mirror),
        })
      : t("experiments.thermal.play.status_hand", { true: formatNumber(scene.hand_c, 0, locale), seen: c(seen.hand) });
  const tiles: Tile[] = [
    {
      key: "emissivity",
      label: t("experiments.thermal.figures.emissivity"),
      value: cup ? cup.emissivity : scene.skin,
      // Polished steel's 0.075 needs its third digit; paint's 0.90 does not.
      digits: (cup ? cup.emissivity : scene.skin) < 0.1 ? 3 : 2,
    },
    {
      key: "true",
      label: t("experiments.thermal.figures.true"),
      value: cup ? scene.water_c : scene.hand_c,
      digits: 0,
      unit: "°C",
    },
    {
      key: "seen",
      label: t("experiments.thermal.figures.seen"),
      value: cup ? cup.apparent : seen.hand,
      digits: 1,
      unit: "°C",
      held: !camera,
    },
    ...(cup
      ? [
          {
            key: "mirror",
            label: t("experiments.thermal.figures.mirror"),
            value: cup.mirror,
            digits: 1,
            unit: "°C",
            held: !camera,
          },
        ]
      : []),
  ];
  return (
    <WidgetCard title={t("experiments.thermal.play.title")} hint={t("experiments.thermal.play.hint")}>
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.views}>
          <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
            <figure className="space-y-1">
              <HeatView
                seen={seen}
                range={range}
                handAt={handAt}
                target={target}
                on={camera}
                onTarget={choose}
                onCamera={() => setCamera(true)}
              />
              <figcaption className="text-center text-caption text-muted">
                {t(camera ? "experiments.thermal.play.caption_heat" : "experiments.thermal.play.caption_off", {
                  room: formatNumber(scene.room_c, 0, locale),
                })}
              </figcaption>
            </figure>
            <figure className="space-y-1">
              <EyeView scene={scene} handAt={handAt} target={target} onTarget={choose} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.thermal.play.caption_eye")}
              </figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Switch
            label={t("experiments.thermal.play.camera")}
            description={t("experiments.thermal.play.camera_hint")}
            checked={camera}
            onCheckedChange={setCamera}
          />
          <ToggleGroup
            label={t("experiments.thermal.play.target")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={target}
            onChange={(v: string) => choose(v as Target)}
            options={TARGETS.map((n) => ({ value: n, label: t(`experiments.thermal.objects.${n}`) }))}
          />
          <SliderField
            label={t("experiments.thermal.play.water")}
            unit="°C"
            value={scene.water_c}
            min={WATER.min}
            max={WATER.max}
            step={1}
            digits={0}
            hint={t("experiments.thermal.play.water_hint")}
            onChange={(v) => onScene?.({ ...scene, water_c: Math.min(WATER.max, Math.max(WATER.min, v)) })}
          />
          <SliderField
            label={t("experiments.thermal.play.room")}
            unit="°C"
            value={scene.room_c}
            min={ROOM.min}
            max={ROOM.max}
            step={1}
            digits={0}
            hint={t("experiments.thermal.play.room_hint")}
            onChange={(v) => onScene?.({ ...scene, room_c: Math.min(ROOM.max, Math.max(ROOM.min, v)) })}
          />
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** Planck's curves: from 2 to 30 µm, every tenth of a micrometre. */
const CURVE = { from: 2, to: 30, step: 0.1 } as const;
const SENT_HUE = 2;
const BAND_HUE = 6;

/** Planck's law per micrometre of wavelength, W/(m²·sr·µm). */
const perUm = (wavelengthUm: number, tK: number) => spectralRadiance(wavelengthUm * 1e-6, tK) * 1e-6;

function ThermalCurves({ scene, target }: { scene: Scene; target: Target }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [low, high] = [scene.band.low_m * 1e6, scene.band.high_m * 1e6];
  const e = target === "hand" ? scene.skin : scene.cups[target].emissivity;
  const own = kelvin(target === "hand" ? scene.hand_c : scene.water_c);
  const water = kelvin(scene.water_c);
  const room = kelvin(scene.room_c);
  const hand = kelvin(scene.hand_c);
  const rows = useMemo(
    () =>
      Array.from({ length: Math.round((CURVE.to - CURVE.from) / CURVE.step) + 1 }, (_, k) => {
        const um = CURVE.from + k * CURVE.step;
        const inBand = um >= low - 1e-9 && um <= high + 1e-9;
        return {
          um,
          water: perUm(um, water),
          room: perUm(um, room),
          sent: e * perUm(um, own) + (1 - e) * perUm(um, room),
          ...(inBand ? { band: perUm(um, water) } : {}),
        };
      }),
    [low, high, water, room, own, e],
  );
  const series = [
    {
      key: "water",
      label: t("experiments.thermal.curves.black_body", { t: formatNumber(scene.water_c, 0, locale) }),
      color: hue(WATER_HUE),
    },
    { key: "sent", label: t(`experiments.thermal.curves.sent.${target}`), color: hue(SENT_HUE), dash: 1 },
    {
      key: "room",
      label: t("experiments.thermal.curves.black_body", { t: formatNumber(scene.room_c, 0, locale) }),
      color: hue(ROOM_HUE),
    },
    { key: "band", label: t("experiments.thermal.curves.band"), color: hue(BAND_HUE), type: "area" as const },
  ];
  const tiles: Tile[] = [
    {
      key: "water_peak",
      label: t("experiments.thermal.figures.water_peak"),
      value: peakM(water) * 1e6,
      digits: 1,
      unit: "µm",
    },
    {
      key: "hand_peak",
      label: t("experiments.thermal.figures.hand_peak"),
      value: peakM(hand) * 1e6,
      digits: 2,
      unit: "µm",
    },
    {
      key: "room_peak",
      label: t("experiments.thermal.figures.room_peak"),
      value: peakM(room) * 1e6,
      digits: 1,
      unit: "µm",
    },
    {
      key: "share",
      label: t("experiments.thermal.figures.hand_share"),
      value: 100 * bandShare(hand, scene.band),
      digits: 0,
      unit: "%",
    },
    {
      key: "black",
      label: t("experiments.thermal.figures.black_exitance"),
      value: exitanceWM2(hand),
      digits: 0,
      unit: "W/m²",
    },
    {
      key: "skin",
      label: t("experiments.thermal.figures.skin_exitance"),
      value: exitanceWM2(hand, scene.skin),
      digits: 0,
      unit: "W/m²",
    },
  ];
  return (
    <WidgetCard title={t("experiments.thermal.curves.title")} hint={t("experiments.thermal.curves.hint")}>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.thermal.curves.radiance")} (W/(m²·sr·µm))`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "um",
          title: `${t("experiments.thermal.curves.wavelength")} (µm)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[
          { axis: "x", value: low, label: `${formatNumber(low, 0, locale)} µm` },
          { axis: "x", value: high, label: `${formatNumber(high, 0, locale)} µm` },
        ]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}
