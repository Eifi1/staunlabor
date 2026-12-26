import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WaterstriderRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/waterstrider";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ANIMALS,
  CONTACT_DEG,
  figures,
  RIDERS,
  TENSION_MN_M,
  TIMES,
  type Animal,
  type Setup,
  type WaterstriderFigures,
} from "./simulate/waterstrider";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WaterstriderComputed, WaterstriderModel, WaterstriderTrick } from "./waterstrider-sections";
import { DimpleView, forceDigits, LATIN, ReserveChart, StriderView } from "./waterstrider-views";

const ANIMAL_KEYS = Object.keys(ANIMALS) as Animal[];
/** Soapy water: half the tension, as most soaps leave it, and legs it wets through and through. */
const SOAPY = { tension_mn_m: 36, contact_deg: 0 } as const;
/** The preview puts one more on its back at every step, until the animal has sunk for a while; its first picture
 *  has five there already. */
const PREVIEW = { from_s: 3.6, step_s: 0.7, steps: 17, most: 14 } as const;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The animal and the water a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "animal">) => settingNumber(setting, key, current[key]);
  return {
    animal: ANIMAL_KEYS.find((animal) => animal === setting.animal) ?? current.animal,
    times: n("times"),
    riders: Math.round(n("riders")),
    tension_mn_m: n("tension_mn_m"),
    contact_deg: n("contact_deg"),
  };
}

/**
 * The runner on the water (`experiments.waterstrider`): a water strider on the surface of a pond, others of its kind on its back,
 * made larger, or in soapy water, from the browser port (`simulate/waterstrider.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function WaterstriderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.waterstrider as WaterstriderRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="waterstrider"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.waterstrider.at.pond")}</p>
          <p>{t("experiments.waterstrider.at.you")}</p>
        </>
      }
      whatHappens={<WaterstriderModel />}
      computed={<WaterstriderComputed />}
      sweetSpot={<WaterstriderTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WaterstriderPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One more on its back, and one more, until it sinks, for the overview. */
export function WaterstriderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.waterstrider as WaterstriderRequest | undefined;
  return start ? <LoadedMore start={start} paused={paused} /> : <PreviewPending />;
}

function LoadedMore({ start, paused }: { start: WaterstriderRequest } & PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from_s);
  useFrameLoop(running, (dt) => setClock((s) => (s + dt) % (PREVIEW.step_s * PREVIEW.steps)));
  const setup: Setup = { ...start, riders: Math.min(PREVIEW.most, Math.floor(clock / PREVIEW.step_s)) };
  return <StriderView setup={setup} shown={figures(setup)} />;
}

/** What the reader is told: it stands, it has broken through, or the water wets it and carries nothing. */
function useStatus(setup: Setup, shown: WaterstriderFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.waterstrider.play.status.${key}`, values);
  if (shown.most_mn === 0) return s("wet");
  const digits = forceDigits(shown);
  const values = {
    load: formatNumber(shown.load_mn, digits, locale),
    most: formatNumber(shown.most_mn, digits, locale),
  };
  if (!shown.floats) return s("sinks", values);
  return s(setup.riders > 0 ? "carries" : "stands", { ...values, riders: String(setup.riders) });
}

function WaterstriderSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.waterstrider.play.${key}`);
  return (
    <>
      <SliderField
        label={p("riders")}
        unit=""
        value={setup.riders}
        min={RIDERS[0]}
        max={RIDERS[1]}
        step={1}
        digits={0}
        hint={p("riders_hint")}
        onChange={(v) => onSetup({ ...setup, riders: Math.round(clamp(v, RIDERS)) })}
      />
      <SliderField
        label={p("times")}
        unit="×"
        value={setup.times}
        min={TIMES[0]}
        max={TIMES[1]}
        step={0.01}
        digits={2}
        hint={p("times_hint")}
        onChange={(v) => onSetup({ ...setup, times: clamp(v, TIMES) })}
      />
      <SliderField
        label={p("tension")}
        unit="mN/m"
        value={setup.tension_mn_m}
        min={TENSION_MN_M[0]}
        max={TENSION_MN_M[1]}
        step={0.1}
        digits={1}
        hint={p("tension_hint")}
        onChange={(v) => onSetup({ ...setup, tension_mn_m: clamp(v, TENSION_MN_M) })}
      />
      <SliderField
        label={p("contact")}
        unit="°"
        value={setup.contact_deg}
        min={CONTACT_DEG[0]}
        max={CONTACT_DEG[1]}
        step={1}
        digits={0}
        hint={p("contact_hint")}
        onChange={(v) => onSetup({ ...setup, contact_deg: clamp(v, CONTACT_DEG) })}
      />
    </>
  );
}

function WaterstriderTiles({ shown }: { shown: WaterstriderFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.waterstrider.play.${key}`);
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "margin", label: p("margin_tile"), value: shown.margin, digits: 1, unit: "×", note: p("margin_note") },
        {
          key: "weight",
          label: p("weight_tile"),
          value: shown.weight_mn,
          digits: 2,
          unit: "mN",
          note: p("alone_note"),
        },
        { key: "mass", label: p("mass_tile"), value: shown.mass_mg, digits: 0, unit: "mg", note: p("alone_note") },
        { key: "body", label: p("body_tile"), value: shown.body_mm, digits: 1, unit: "mm" },
        { key: "legs", label: p("legs_tile"), value: shown.legs_mm, digits: 1, unit: "mm", note: p("legs_note") },
        {
          key: "needed",
          label: p("needed_tile"),
          value: shown.needed_mm,
          digits: 1,
          unit: "mm",
          note: shown.needed_mm === null ? p("needed_never") : p("needed_note"),
        },
        { key: "break", label: p("break_tile"), value: shown.break_mn_m, digits: 1, unit: "mN/m" },
        {
          key: "slope",
          label: p("slope_tile"),
          value: shown.slope_deg,
          digits: 1,
          unit: "°",
          note: shown.slope_deg === null ? p("none_note") : undefined,
        },
        {
          key: "hollow",
          label: p("hollow_tile"),
          value: shown.hollow_mm3,
          digits: 0,
          unit: "mm³",
          note: shown.hollow_mm3 === null ? p("none_note") : p("hollow_note"),
        },
        { key: "limit", label: p("limit_tile"), value: shown.limit_times, digits: 2, unit: "×", note: p("limit_note") },
      ]}
    />
  );
}

function WaterstriderPlay({ start }: { start: WaterstriderRequest }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  useCheckSetting("waterstrider", (setting) => {
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.waterstrider.${key}`);
  const clean = { tension_mn_m: start.tension_mn_m, contact_deg: start.contact_deg };
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("play.one_more")}
            disabled={setup.riders >= RIDERS[1]}
            onClick={() => setSetup({ ...setup, riders: setup.riders + 1 })}
          >
            +1
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setSetup({ ...setup, ...SOAPY })}>
            {p("play.soap")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setSetup({ ...setup, ...clean })}>
            {p("play.clean")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.animal")}
            labelPlacement="above"
            size="sm"
            value={setup.animal}
            onChange={(animal: Animal) => setSetup({ ...setup, animal })}
            options={ANIMAL_KEYS.map((animal) => ({ value: animal, label: LATIN[animal] }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <StriderView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("scene.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <DimpleView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("dimple.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ReserveChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <WaterstriderSliders setup={setup} onSetup={setSetup} />
          <WaterstriderTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
