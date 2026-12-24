import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HotspotRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hotspot";
import { ExhibitFrame } from "./exhibit-frame";
import { HotspotComputed, HotspotModel, HotspotTrick, type TrickStart } from "./hotspot-sections";
import { GlowView, ProfileView, SideView } from "./hotspot-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FARTHEST_HAND_M,
  FARTHEST_LAMP_M,
  NEAREST_HAND_M,
  NEAREST_LAMP_M,
  figures,
  hotZoneM,
  lampLight,
  sunLight,
  type HotspotFigures,
  type Lamp,
  type Mirror,
  type Source,
} from "./simulate/hotspot";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the light, the mirror (its width), the lamp (its distance), the hand. */
interface Setup {
  source: Source;
  mirror: Mirror;
  lamp: Lamp;
  hand_m: number;
}

/** The mirror's widths the slider offers, metres (at most twice the focal length). */
const WIDTH = { lowest: 0.3, highest: 2 } as const;
/** Above this a light reads in MW/m², below it in W/m². */
const MEGA = 1e5;
/** The preview's hand: swept from 0.55 to 2.35 m and back in 6 s. */
const SWEEP = { middle: 1.45, reach: 0.9, period_s: 6 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function startOf(start: HotspotRequest): Setup {
  const { diameter_m, focal_m, reflectance, power_w, face_m, distance_m } = start;
  return {
    source: start.source,
    mirror: { diameter_m, focal_m, reflectance },
    lamp: { power_w, face_m, distance_m },
    hand_m: start.hand_m,
  };
}

/** The setup a check case asks for, over the reader's: the light, the lamp's distance, the mirror's width, the hand. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    source: setting.source === "sun" ? "sun" : setting.source === "lamp" ? "lamp" : current.source,
    mirror: { ...current.mirror, diameter_m: settingNumber(setting, "diameter_m", current.mirror.diameter_m) },
    lamp: { ...current.lamp, distance_m: settingNumber(setting, "distance_m", current.lamp.distance_m) },
    hand_m: settingNumber(setting, "hand_m", current.hand_m),
  };
}

/** A light with its unit: W/m² up to 100 000, MW/m² above. */
function lightText(e: number, locale: string): string {
  return e < MEGA ? `${formatNumber(e, 0, locale)} W/m²` : `${formatNumber(e / 1e6, 2, locale)} MW/m²`;
}

/** What the skin's lines and the noon sun say of the light at the hand. */
function feelOf(f: HotspotFigures): string {
  const above = ["burn", "blister30", "blister18", "pain3", "pain0"];
  return f.level > 0 ? above[f.level - 1] : f.suns < 1 ? "cool" : "warm";
}

/**
 * The mirror's hot spot (`experiments.hotspot`): a concave mirror, a heat lamp
 * or the sun before it, and a hand on the line through the lamp's image, the
 * light on it and the mirror as it sees it, from the browser port
 * (`simulate/hotspot.ts`, held to the engine by `simulate.test.ts`). No route:
 * the mirror, the lamp and the hand's start come with the defaults.
 */
export function HotspotPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hotspot as HotspotRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  const first = start ? startOf(start) : null;
  const trick: TrickStart | null = first ? { mirror: first.mirror, lamp: first.lamp } : null;
  return (
    <ExhibitFrame
      exhibit="hotspot"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hotspot.at.mirror")}</p>
          <p>{t("experiments.hotspot.at.spot")}</p>
          <p>{t("experiments.hotspot.at.play")}</p>
        </>
      }
      whatHappens={<HotspotModel />}
      computed={<HotspotComputed />}
      sweetSpot={<HotspotTrick start={trick} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HotspotPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The side view as the page starts, the hand swept through the hot spot and back, for the overview. */
export function HotspotPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hotspot as HotspotRequest | undefined;
  return start ? <HotspotPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** The sliders, what the hand gets and the figures, in the column beside the views. */
function HotspotControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: HotspotFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.hotspot.play.${key}`);
  const sun = setup.source === "sun";
  const mega = shown.hand_w_m2 >= MEGA;
  const status = t("experiments.hotspot.play.status.hand", {
    z: formatNumber(setup.hand_m, 2, locale),
    e: lightText(shown.hand_w_m2, locale),
    share: formatNumber(100 * shown.lit, shown.lit < 0.1 ? 1 : 0, locale),
    feel: p(`feel.${feelOf(shown)}`),
  });
  return (
    <>
      <SliderField
        label={p("hand")}
        unit="m"
        value={setup.hand_m}
        min={NEAREST_HAND_M}
        max={FARTHEST_HAND_M}
        step={0.01}
        digits={2}
        marks={[
          setup.mirror.focal_m,
          ...(shown.image_m !== null && shown.image_m <= FARTHEST_HAND_M ? [shown.image_m] : []),
        ]}
        hint={p("hand_hint")}
        onChange={(v) => onSetup({ ...setup, hand_m: clamp(v, NEAREST_HAND_M, FARTHEST_HAND_M) })}
      />
      {!sun && (
        <SliderField
          label={p("distance")}
          unit="m"
          value={setup.lamp.distance_m}
          min={NEAREST_LAMP_M}
          max={FARTHEST_LAMP_M}
          step={0.05}
          digits={2}
          marks={[setup.mirror.focal_m, 2 * setup.mirror.focal_m]}
          hint={p("distance_hint")}
          onChange={(v) =>
            onSetup({ ...setup, lamp: { ...setup.lamp, distance_m: clamp(v, NEAREST_LAMP_M, FARTHEST_LAMP_M) } })
          }
        />
      )}
      <SliderField
        label={p("diameter")}
        unit="m"
        value={setup.mirror.diameter_m}
        min={WIDTH.lowest}
        max={Math.min(WIDTH.highest, 2 * setup.mirror.focal_m)}
        step={0.05}
        digits={2}
        marks={[1.2]}
        hint={p("diameter_hint")}
        onChange={(v) =>
          onSetup({ ...setup, mirror: { ...setup.mirror, diameter_m: clamp(v, WIDTH.lowest, WIDTH.highest) } })
        }
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          {
            key: "image",
            label: p(sun ? "image_sun" : "image"),
            value: shown.image_m,
            digits: 2,
            unit: "m",
            note: shown.image_m === null ? p("none") : undefined,
          },
          {
            key: "spot",
            label: p("spot"),
            value: shown.spot_m === null ? null : 100 * shown.spot_m,
            digits: 2,
            unit: "cm",
          },
          {
            key: "hand",
            label: p("hand_light"),
            value: mega ? shown.hand_w_m2 / 1e6 : shown.hand_w_m2,
            digits: mega ? 2 : 0,
            unit: mega ? "MW/m²" : "W/m²",
          },
          { key: "lit", label: p("lit"), value: 100 * shown.lit, digits: 1, unit: "%" },
          {
            key: "hottest",
            label: p("hottest"),
            value: shown.hottest_m,
            digits: 2,
            unit: "m",
            note: shown.hottest_w_m2 === null ? p("none") : lightText(shown.hottest_w_m2, locale),
          },
          ...(sun
            ? []
            : [
                {
                  key: "near",
                  label: p("equivalent"),
                  value: (shown.equivalent_m ?? NaN) * 100,
                  digits: 0,
                  unit: "cm",
                },
              ]),
          { key: "card", label: p("card"), value: shown.card_c, digits: 0, unit: "°C" },
        ]}
      />
    </>
  );
}

function HotspotPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  // Only the preview moves on its own: the hand swept through the hot spot.
  useFrameLoop(preview && running, (dt) => setClock((c) => c + dt));
  const hand = preview ? SWEEP.middle - SWEEP.reach * Math.cos((2 * Math.PI * clock) / SWEEP.period_s) : setup.hand_m;
  const sun = setup.source === "sun";
  const light = sun ? sunLight() : lampLight(setup.lamp);
  const shown = figures(setup.mirror, setup.lamp, setup.source, hand);

  // A check case's "Set it up": the case's light, lamp, mirror and hand.
  useCheckSetting("hotspot", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const side = (
    <SideView
      mirror={setup.mirror}
      light={light}
      sun={sun}
      hand={hand}
      handW={shown.hand_w_m2}
      zone={hotZoneM(setup.mirror, light)}
      onHand={preview || !onSetup ? undefined : (z) => onSetup({ ...setup, hand_m: z })}
    />
  );
  if (preview || !onSetup) return side;

  const p = (key: string) => t(`experiments.hotspot.play.${key}`);
  const reachable = shown.hottest_m !== null && shown.hottest_m <= FARTHEST_HAND_M;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={!reachable}
            onClick={() => shown.hottest_m !== null && onSetup({ ...setup, hand_m: shown.hottest_m })}
          >
            {p("to_spot")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => onSetup({ ...setup, hand_m: setup.mirror.focal_m })}>
            {p("to_focus")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("light")}
            labelPlacement="above"
            size="sm"
            value={setup.source}
            onChange={(v: Source) => onSetup({ ...setup, source: v })}
            options={[
              { value: "lamp", label: p("lamp") },
              { value: "sun", label: p("sun") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {/* The side view sticks on a phone, the mirror as the hand sees it docks beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
              {side}
              <GlowView lit={shown.lit} />
            </div>
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ProfileView mirror={setup.mirror} light={light} sun={sun} hand={setup.hand_m} image={shown.image_m} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hotspot.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HotspotControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
