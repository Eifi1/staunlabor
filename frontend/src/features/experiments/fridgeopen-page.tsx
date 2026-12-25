import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FridgeopenRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fridgeopen";
import { ExhibitFrame } from "./exhibit-frame";
import { FridgeopenComputed, FridgeopenModel, FridgeopenTrick } from "./fridgeopen-sections";
import { KitchenView } from "./fridgeopen-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AREAS_M2,
  COPS,
  DAY_H,
  LOSSES_W_K,
  POWERS_W,
  SEEPS_W,
  figures,
  type Kitchen,
  type KitchenFigures,
} from "./simulate/fridgeopen";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the day takes here and how long its end then stands, seconds. */
const PLAY_S = 12;
const REST_S = 2;
/** The three set-ups in the order of the buttons. */
const CHOICES: readonly Kitchen["setup"][] = ["open", "closed", "outside"];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The kitchen a check case asks for, over the reader's. */
function kitchenFrom(current: Kitchen, setting: CheckSetting): Kitchen {
  return {
    setup: CHOICES.find((setup) => setup === setting.setup) ?? current.setup,
    power_w: settingNumber(setting, "power_w", current.power_w),
    cop: settingNumber(setting, "cop", current.cop),
    area_m2: settingNumber(setting, "area_m2", current.area_m2),
    loss_w_k: settingNumber(setting, "loss_w_k", current.loss_w_k),
  };
}

/**
 * Leaving the fridge open (`experiments.fridgeopen`): what a fridge draws from a closed kitchen, what it gives back, and
 * the kitchen's temperature over a day, from the browser port (`simulate/fridgeopen.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FridgeopenPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fridgeopen as FridgeopenRequest | undefined) ?? null;
  const [chosen, setKitchen] = useState<Kitchen | null>(null);
  const kitchen = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="fridgeopen"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fridgeopen.at.kitchen")}</p>
          <p>{t("experiments.fridgeopen.at.page")}</p>
        </>
      }
      whatHappens={<FridgeopenModel />}
      computed={<FridgeopenComputed />}
      sweetSpot={<FridgeopenTrick />}
    >
      {defaults.isPending || !kitchen ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FridgeopenPlay kitchen={kitchen} onKitchen={setKitchen} />
      )}
    </ExhibitFrame>
  );
}

/** The page's kitchen over its day, for the overview. */
export function FridgeopenPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fridgeopen as FridgeopenRequest | undefined;
  return start ? <FridgeopenPlay kitchen={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what stays in the kitchen, or is taken out of it, and where a day leads. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  { setup, cop, power_w }: Kitchen,
  shown: KitchenFigures,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (shown.rests_h !== null) {
    return t("experiments.fridgeopen.play.status.rests", { hours: n(shown.rests_h, 1), day: n(shown.day_c, 1) });
  }
  // Too weak a machine never rests behind its closed door, and does not keep its inside cold.
  const line = setup === "closed" && cop * power_w < SEEPS_W ? "weak" : setup;
  return t(`experiments.fridgeopen.play.status.${line}`, {
    watts: n(Math.abs(shown.gain_w), 0),
    day: n(shown.day_c, 1),
  });
}

/** The machine and the kitchen. */
function KitchenSliders({ kitchen, onKitchen }: { kitchen: Kitchen; onKitchen: (next: Kitchen) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fridgeopen.play.${key}`);
  return (
    <>
      <SliderField
        label={p("cop")}
        unit=""
        value={kitchen.cop}
        min={COPS[0]}
        max={COPS[1]}
        step={0.1}
        digits={1}
        marks={[2]}
        hint={p("cop_hint")}
        onChange={(v) => onKitchen({ ...kitchen, cop: clamp(v, COPS) })}
      />
      <SliderField
        label={p("power")}
        unit="W"
        value={kitchen.power_w}
        min={POWERS_W[0]}
        max={POWERS_W[1]}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("power_hint")}
        onChange={(v) => onKitchen({ ...kitchen, power_w: clamp(v, POWERS_W) })}
      />
      <SliderField
        label={p("area")}
        unit="m²"
        value={kitchen.area_m2}
        min={AREAS_M2[0]}
        max={AREAS_M2[1]}
        step={1}
        digits={0}
        marks={[12]}
        hint={p("area_hint")}
        onChange={(v) => onKitchen({ ...kitchen, area_m2: clamp(v, AREAS_M2) })}
      />
      <SliderField
        label={p("loss")}
        unit="W/K"
        value={kitchen.loss_w_k}
        min={LOSSES_W_K[0]}
        max={LOSSES_W_K[1]}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("loss_hint")}
        onChange={(v) => onKitchen({ ...kitchen, loss_w_k: clamp(v, LOSSES_W_K) })}
      />
    </>
  );
}

/** The balance, the day and where it leads. */
function KitchenTiles({ shown }: { shown: KitchenFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.fridgeopen.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const { lag_h, settles_c } = shown;
  return (
    <Figures
      tiles={[
        { key: "gain", label: p("gain"), value: shown.gain_w, digits: 0, unit: "W" },
        { key: "hour", label: p("hour"), value: shown.first_hour_k, digits: 2, unit: "K" },
        { key: "day", label: p("day"), value: shown.day_c, digits: 1, unit: "°C" },
        {
          key: "settles",
          label: p("settles"),
          value: settles_c,
          digits: 1,
          unit: "°C",
          note: settles_c === null ? p("settles_never") : undefined,
        },
        {
          key: "capacity",
          label: p("capacity"),
          value: shown.capacity_mj_k,
          digits: 2,
          unit: "MJ/K",
          note: lag_h === null ? undefined : p("capacity_note", { hours: n(lag_h, 1) }),
        },
        { key: "kwh", label: p("kwh"), value: shown.day_kwh, digits: 2, unit: "kWh" },
      ]}
    />
  );
}

function FridgeopenPlay({
  kitchen,
  onKitchen,
  preview = false,
  paused = false,
}: { kitchen: Kitchen; onKitchen?: (next: Kitchen) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(kitchen), [kitchen]);

  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (PLAY_S + REST_S)));

  // A check case's "Set it up": its fridge and its kitchen.
  useCheckSetting("fridgeopen", (setting) => {
    if (preview || !onKitchen) return false;
    onKitchen(kitchenFrom(kitchen, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.fridgeopen.play.${key}`);
  const scene = <KitchenView kitchen={kitchen} shown={shown} hours={DAY_H * Math.min(1, clock / PLAY_S)} />;
  if (preview || !onKitchen) return scene;

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("setup")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={kitchen.setup}
            onChange={(v: string) => onKitchen({ ...kitchen, setup: v as Kitchen["setup"] })}
            options={CHOICES.map((setup) => ({ value: setup, label: p(`setup_${setup}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <KitchenSliders kitchen={kitchen} onKitchen={onKitchen} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, kitchen, shown, locale)}
          </p>
          <KitchenTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
