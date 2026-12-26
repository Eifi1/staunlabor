import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HydrogenlineRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hydrogenline";
import { ExhibitFrame } from "./exhibit-frame";
import { HydrogenlineComputed, HydrogenlineModel, HydrogenlineTrick } from "./hydrogenline-sections";
import { GalaxyMap, SpectrumView, type Seen } from "./hydrogenline-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LONGITUDE_DEG,
  MEASURED_KMS,
  ROTATION_KMS,
  SPEED_KMS,
  type Crossing,
  type HydrogenlineFigures,
  type Setup,
} from "./simulate/hydrogenline";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What the buttons set: a speed with two places, one with a single place, and a galaxy that does not turn. */
const PRESETS: readonly { key: string; change: Partial<Setup> }[] = [
  { key: "two", change: { longitude: 30, speed: 42, rotation: MEASURED_KMS } },
  { key: "outward", change: { longitude: 120, speed: -32, rotation: MEASURED_KMS } },
  { key: "still", change: { speed: 0, rotation: 0 } },
];

/** The preview's telescope turns so many degrees a second. */
const PREVIEW_DEG_S = 9;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** A whole number that is never "−0". */
const whole = (value: number) => Math.round(value) || 0;

/** The page's words, and the reader's language. */
function useWords() {
  const { t } = useTranslation();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.hydrogenline.play.${key}`, o),
    locale: useLocale(),
  };
}

/**
 * Hydrogen's whisper (`experiments.hydrogenline`): the galaxy from above, a radio telescope turned round the sky, the 21 cm
 * wave it receives and the places a speed in it can come from, from the browser port (`simulate/hydrogenline.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HydrogenlinePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hydrogenline as HydrogenlineRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="hydrogenline"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hydrogenline.at.wave")}</p>
          <p>{t("experiments.hydrogenline.at.map")}</p>
          <p>{t("experiments.hydrogenline.at.guess")}</p>
        </>
      }
      whatHappens={<HydrogenlineModel />}
      computed={<HydrogenlineComputed />}
      sweetSpot={<HydrogenlineTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HydrogenlinePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The telescope turning round the sky, for the overview. */
export function HydrogenlinePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hydrogenline as HydrogenlineRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [longitude, setLongitude] = useState(start.longitude);
  useFrameLoop(running, (dt) => setLongitude((was) => (was + PREVIEW_DEG_S * dt) % 360));
  return <GalaxyMap setup={{ ...start, longitude }} />;
}

/** A brightness from here on is no 0 on its tile. */
const SHINES_K = 0.5;

/** The line that says where gas of the speed looked at can be. */
function useStatus(setup: Setup, { tells, places_kpc: places, brightness_k: brightness }: HydrogenlineFigures): string {
  const { p, locale } = useWords();
  const kpc = (distance: number) => formatNumber(distance, 1, locale);
  if (setup.rotation === 0) return p("status.still");
  // It is the direction's doing only where the measured rotation would tell nothing either.
  if (!tells) return p(figures({ ...setup, rotation: MEASURED_KMS }).tells ? "status.slow" : "status.across");
  if (places.length === 0) return p(brightness >= SHINES_K ? "status.smeared" : "status.none");
  if (places.length === 2) return p("status.two", { near: kpc(places[0]), far: kpc(places[1]) });
  return places[0] < 0.05 ? p("status.here") : p("status.one", { distance: kpc(places[0]) });
}

/** Where the telescope points, which speed is looked at, how fast the galaxy turns. */
function HydrogenlineControls({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("longitude")}
        unit="°"
        value={setup.longitude}
        min={LONGITUDE_DEG[0]}
        max={LONGITUDE_DEG[1]}
        step={1}
        digits={0}
        hint={p("longitude_hint")}
        onChange={(v) => onChange({ longitude: clamp(v, LONGITUDE_DEG) })}
      />
      <SliderField
        label={p("speed")}
        unit="km/s"
        value={setup.speed}
        min={SPEED_KMS[0]}
        max={SPEED_KMS[1]}
        step={1}
        digits={0}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed: clamp(v, SPEED_KMS) })}
      />
      <SliderField
        label={p("rotation")}
        unit="km/s"
        value={setup.rotation}
        min={ROTATION_KMS[0]}
        max={ROTATION_KMS[1]}
        step={1}
        digits={0}
        hint={p("rotation_hint")}
        onChange={(v) => onChange({ rotation: clamp(v, ROTATION_KMS) })}
      />
    </>
  );
}

/** The arms on the line of sight, by the numbers of the drawings. */
function ArmList({ crossed }: { crossed: readonly Crossing[] }) {
  const { p, locale } = useWords();
  if (crossed.length === 0) return null;
  return (
    <div className="space-y-1 text-sm">
      <p>{p("crossed")}</p>
      <ol className="list-decimal pl-6">
        {crossed.map(({ arm, distance, speed }) => (
          <li key={`${arm} ${distance.toFixed(3)}`}>
            {p("crossing", {
              arm: p(`arms.${arm}`),
              distance: formatNumber(distance, 1, locale),
              speed: formatNumber(whole(speed), 0, locale),
            })}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** What the model says about the speed looked at. */
function HydrogenlineTiles({ shown }: { shown: HydrogenlineFigures }) {
  const { p } = useWords();
  const [near, far] = shown.places_kpc;
  return (
    <Figures
      tiles={[
        { key: "mhz", label: p("mhz_tile"), value: shown.mhz, digits: 3, unit: "MHz" },
        { key: "brightness", label: p("brightness_tile"), value: shown.brightness_k, digits: 0, unit: "K" },
        { key: "ring", label: p("ring_tile"), value: shown.ring_kpc, digits: 1, unit: "kpc" },
        { key: "near", label: p("near_tile"), value: near, digits: 1, unit: "kpc" },
        { key: "far", label: p("far_tile"), value: far, digits: 1, unit: "kpc" },
      ]}
    />
  );
}

function HydrogenlinePlay({ start }: { start: Setup }) {
  const { p } = useWords();
  const [setup, setSetup] = useState<Setup>(start);
  const [seen, setSeen] = useState<Seen>("radio");
  const shown = useMemo(() => figures(setup), [setup]);
  const says = useStatus(setup, shown);
  const change = (some: Partial<Setup>) => setSetup((was) => ({ ...was, ...some }));

  useCheckSetting("hydrogenline", (setting) => {
    change({
      longitude: settingNumber(setting, "longitude", setup.longitude),
      speed: settingNumber(setting, "speed", setup.speed),
      rotation: settingNumber(setting, "rotation", setup.rotation),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={PRESETS.map(({ key, change: some }) => (
        <Button key={key} size="sm" variant="secondary" onClick={() => change(some)}>
          {p(`presets.${key}`)}
        </Button>
      ))}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <GalaxyMap setup={setup} seen={seen} onLongitude={(longitude) => change({ longitude })} />
            <figcaption className="text-center text-caption text-muted">{p(`map_caption.${seen}`)}</figcaption>
          </figure>
          <figure className="space-y-2">
            <SpectrumView setup={setup} onSpeed={(speed) => change({ speed })} />
            <figcaption className="text-center text-caption text-muted">{p("wave_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <HydrogenlineControls setup={setup} onChange={change} />
          <ToggleGroup
            label={p("seen")}
            labelPlacement="above"
            size="sm"
            value={seen}
            onChange={(v: Seen) => setSeen(v)}
            options={[
              { value: "radio", label: p("seen_radio") },
              { value: "light", label: p("seen_light") },
            ]}
          />
          <HydrogenlineTiles shown={shown} />
          <ArmList crossed={shown.crossings} />
        </div>
      </div>
    </WidgetCard>
  );
}
