import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ShrewRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/shrew";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { ShrewComputed, ShrewModel, ShrewTrick } from "./shrew-sections";
import { SceneView, ShareChart, digitsFor, timeParts, weightParts } from "./shrew-views";
import {
  ACTIVITY,
  AIR_C,
  BODY_C,
  COLD_H,
  ELEPHANT_KG,
  FAT,
  FUR,
  MASS_KG,
  figures,
  type Setup,
  type ShrewFigures,
} from "./simulate/shrew";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The buttons' animals, kg: the common shrew and a cat; the elephant is the engine's. */
const SHREW_KG = 0.008;
const CAT_KG = 4;
/** The preview shrinks the elephant to the shrew in this many seconds, then holds. */
const PREVIEW_SHRINK_S = 5;
const PREVIEW_HOLD_S = 2;
/** A body this near 37 °C counts as not cooled at all. */
const HARDLY_K = 0.05;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, asked: CheckSetting): Setup {
  return {
    mass_kg: clamp(settingNumber(asked, "mass_kg", current.mass_kg), MASS_KG),
    air_c: clamp(settingNumber(asked, "air_c", current.air_c), AIR_C),
    fur: clamp(settingNumber(asked, "fur", current.fur), FUR),
    fat: clamp(settingNumber(asked, "fat", current.fat), FAT),
    cold_h: clamp(settingNumber(asked, "cold_h", current.cold_h), COLD_H),
  };
}

/**
 * Why the shrew is always eating (`experiments.shrew`): a mammal between 1.8 g and 6 t, the warmth it makes and the
 * warmth the air takes, its food for a day and how long its fat lasts, from the browser port (`simulate/shrew.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults. Nothing is held.
 */
export function ShrewPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shrew as ShrewRequest | undefined;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  // A check case's "Set it up": its animal and its air.
  useCheckSetting("shrew", (asked) => {
    if (!setup) return false;
    setSetup(setupFrom(setup, asked));
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="shrew"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.shrew.at.shrew")}</p>
          <p>{t("experiments.shrew.at.page")}</p>
        </>
      }
      whatHappens={<ShrewModel />}
      computed={<ShrewComputed />}
      sweetSpot={<ShrewTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ShrewPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** What the reader is told: who warms the animal, what it eats, and what the cold sleep does. */
function useStatus(shown: ShrewFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.shrew.play.status.${key}`, o);
  const times = shown.loss_w / shown.rest_w;
  const warmth =
    times > ACTIVITY ? s("heats", { times: n(times, digitsFor(times)) }) : times > 1 ? s("moves") : s("rests");
  const percent = 100 * shown.food_share;
  const fast = timeParts(shown.fast_h);
  const time = t(`experiments.shrew.units.${fast.unit}`, { n: n(fast.value, digitsFor(fast.value)) });
  const eats = s("eats", { share: n(percent, digitsFor(percent)), time });
  if (!shown.night) return `${warmth} ${eats}`;
  const cold =
    shown.night.end_c > BODY_C - HARDLY_K
      ? s("stays_warm")
      : s("cools", { c: n(shown.night.end_c, 0), saved: n(100 * shown.saved, digitsFor(100 * shown.saved)) });
  return `${warmth} ${eats} ${cold}`;
}

function ShrewSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shrew.play.${key}`);
  const { mass_kg } = setup;
  return (
    <>
      <SliderField
        label={p("mass")}
        unit="kg"
        value={mass_kg}
        min={MASS_KG[0]}
        max={MASS_KG[1]}
        step={0.0001}
        digits={mass_kg < 0.1 ? 4 : mass_kg < 10 ? 2 : 0}
        log
        marks={[SHREW_KG, CAT_KG]}
        hint={p("mass_hint")}
        readoutClassName="w-40"
        onChange={(v) => onSetup({ ...setup, mass_kg: clamp(v, MASS_KG) })}
      />
      <SliderField
        label={p("air")}
        unit="°C"
        value={setup.air_c}
        min={AIR_C[0]}
        max={AIR_C[1]}
        step={1}
        digits={0}
        marks={[10]}
        hint={p("air_hint")}
        onChange={(v) => onSetup({ ...setup, air_c: clamp(v, AIR_C) })}
      />
      <SliderField
        label={p("fur")}
        unit=""
        value={setup.fur}
        min={FUR[0]}
        max={FUR[1]}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("fur_hint")}
        onChange={(v) => onSetup({ ...setup, fur: clamp(v, FUR) })}
      />
      <SliderField
        label={p("fat")}
        unit="%"
        value={100 * setup.fat}
        min={100 * FAT[0]}
        max={100 * FAT[1]}
        step={1}
        digits={0}
        marks={[10]}
        hint={p("fat_hint")}
        onChange={(v) => onSetup({ ...setup, fat: clamp(v / 100, FAT) })}
      />
      <SliderField
        label={p("cold")}
        unit="h"
        value={setup.cold_h}
        min={COLD_H[0]}
        max={COLD_H[1]}
        step={0.5}
        digits={1}
        marks={[8]}
        hint={p("cold_hint")}
        onChange={(v) => onSetup({ ...setup, cold_h: clamp(v, COLD_H) })}
      />
    </>
  );
}

function ShrewTiles({ shown }: { shown: ShrewFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shrew.play.${key}`);
  const scaled = ({ value, unit }: { value: number; unit: string }) => ({ value, unit, digits: digitsFor(value) });
  const time = (hours: number) => {
    const { value, unit } = timeParts(hours);
    return { value, unit: unit === "days" ? p("days") : "h", digits: digitsFor(value) };
  };
  const watts = (w: number) => ({ value: w, unit: "W", digits: w < 0.1 ? 3 : digitsFor(w) });
  const minutes = shown.cooling_s / 60;
  const frosty = shown.critical_c < AIR_C[0];
  return (
    <Figures
      tiles={[
        { key: "food", label: p("food"), ...scaled(weightParts(shown.food_g / 1000)) },
        { key: "fast", label: p("fast"), ...time(shown.fast_h) },
        { key: "rest", label: p("rest"), ...watts(shown.rest_w) },
        { key: "loss", label: p("loss"), ...watts(shown.loss_w) },
        { key: "awake", label: p("awake"), ...watts(shown.awake_w) },
        {
          key: "critical",
          label: p("critical"),
          value: frosty ? null : shown.critical_c,
          digits: 0,
          unit: "°C",
          note: frosty ? p("frosty") : undefined,
        },
        { key: "warm_from", label: p("warm_from"), ...scaled(weightParts(shown.warm_from_kg)) },
        {
          key: "cooling",
          label: p("cooling"),
          ...(minutes < 120 ? { value: minutes, unit: "min", digits: 0 } : time(minutes / 60)),
        },
      ]}
    />
  );
}

function ShrewPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.shrew.play.${key}`);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(shown);
  const animals = [
    { key: "shrew", kg: SHREW_KG },
    { key: "cat", kg: CAT_KG },
    { key: "elephant", kg: ELEPHANT_KG },
  ];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={animals.map(({ key, kg }) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onSetup({ ...setup, mass_kg: kg })}>
          {p(key)}
        </Button>
      ))}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ShareChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.shrew.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ShrewSliders setup={setup} onSetup={onSetup} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ShrewTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The elephant shrunk to the shrew in five seconds, its food growing beside it; held, and again, for the overview. */
export function ShrewPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.shrew as ShrewRequest | undefined;
  return start ? <ShrewPreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function ShrewPreviewPlay({ start, paused }: { start: Setup; paused: boolean }) {
  const [time, setTime] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => setTime((s) => (s + dt) % (PREVIEW_SHRINK_S + PREVIEW_HOLD_S)));
  const into = Math.min(1, time / PREVIEW_SHRINK_S);
  const setup: Setup = {
    ...start,
    mass_kg: clamp(ELEPHANT_KG * (start.mass_kg / ELEPHANT_KG) ** into, MASS_KG),
  };
  return <SceneView setup={setup} shown={figures(setup)} />;
}
