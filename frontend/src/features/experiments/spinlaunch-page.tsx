import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpinlaunchRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spinlaunch";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BOUNDS,
  figures,
  fly,
  type Bounded,
  type Material,
  type Sling,
  type SpinlaunchFigures,
} from "./simulate/spinlaunch";
import { SpinlaunchComputed, SpinlaunchModel, SpinlaunchTrick } from "./spinlaunch-sections";
import { ArmChart, MATERIAL_KEYS, MOST_LOADS, SHOW_S, SPIN_S, SlingView } from "./spinlaunch-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview starts this many seconds before the release. */
const RUN_UP_S = 1;
/** The buttons' angles: the planned machine's, and straight up. */
const ANGLES = [
  ["slanting", 35],
  ["upright", 90],
] as const;

/** The sliders: which setting, its unit, how many of the unit one of it is, its step and its digits. */
const SLIDERS = [
  { of: "speed_m_s", unit: "km/s", per: 0.001, step: 0.05, digits: 2, log: false },
  { of: "arm_m", unit: "m", per: 1, step: 1, digits: 0, log: false },
  { of: "angle_deg", unit: "°", per: 1, step: 1, digits: 0, log: false },
  { of: "safety", unit: "", per: 1, step: 0.1, digits: 1, log: false },
  { of: "mass_kg", unit: "kg", per: 1, step: 10, digits: 0, log: true },
  { of: "width_m", unit: "m", per: 1, step: 0.05, digits: 2, log: false },
] as const;

/**
 * A sling into space (`experiments.spinlaunch`): an arm spins a load in a vacuum and lets go, and the page asks how fast
 * it must turn, how heavy it must be to hold, and how high the load then flies, from the browser port
 * (`simulate/spinlaunch.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SpinlaunchPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.spinlaunch as SpinlaunchRequest | undefined) ?? null;
  const [chosen, setSling] = useState<Sling | null>(null);
  const sling = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="spinlaunch"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spinlaunch.at.machine")}</p>
          <p>{t("experiments.spinlaunch.at.tested")}</p>
          <p>{t("experiments.spinlaunch.at.you")}</p>
        </>
      }
      whatHappens={<SpinlaunchModel />}
      computed={<SpinlaunchComputed />}
      sweetSpot={<SpinlaunchTrick start={start} />}
    >
      {defaults.isPending || !sling ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpinlaunchPlay sling={sling} onSling={setSling} />
      )}
    </ExhibitFrame>
  );
}

/** The page's sling letting go and its load's flight, again and again, for the overview. */
export function SpinlaunchPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spinlaunch as SpinlaunchRequest | undefined;
  return start ? <SpinlaunchPlay sling={start} preview paused={paused} /> : <PreviewPending />;
}

/** The arm and the throw the reader sets. */
function SlingControls({ sling, onSling }: { sling: Sling; onSling: (next: Partial<Sling>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spinlaunch.play.${key}`);
  return (
    <>
      {SLIDERS.map(({ of, unit, per, step, digits, log }) => {
        const [low, high] = BOUNDS[of];
        return (
          <SliderField
            key={of}
            label={p(of)}
            unit={unit}
            value={sling[of] * per}
            min={low * per}
            max={high * per}
            step={step}
            digits={digits}
            log={log}
            hint={p(`${of}_hint`)}
            onChange={(v) => onSling({ [of]: Math.min(high, Math.max(low, v / per)) })}
          />
        );
      })}
    </>
  );
}

/** What the arm weighs and how high the load gets, in words, and the numbers of this sling. */
function SlingReadout({ shown }: { shown: SpinlaunchFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.spinlaunch.play.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const loads = shown.arm_loads;
  const digits = loads < 1 ? 2 : loads < 10 ? 1 : 0;
  const huge = loads > MOST_LOADS;
  const tonnes = shown.arm_kg / 1000;
  // Just under the edge of space the height must not round up to it.
  const top = shown.in_space ? shown.top_m / 1000 : Math.min(99.9, shown.top_m / 1000);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {huge ? p("status.huge") : p("status.arm", { loads: n(loads, digits) })}{" "}
        {p(shown.in_space ? "status.space" : "status.below", { km: n(top, 1) })}
      </p>
      <Figures
        tiles={[
          { key: "turns", label: p("turns"), value: shown.turns_s, digits: 1, unit: "/s" },
          { key: "load_g", label: p("load_g"), value: shown.load_g, digits: 0, unit: "g" },
          { key: "pull", label: p("pull"), value: shown.pull_n / 1e6, digits: 1, unit: "MN" },
          {
            key: "arm",
            label: p("arm"),
            value: huge ? null : tonnes,
            digits: tonnes < 10 ? 2 : 0,
            unit: "t",
            note: huge ? p("huge") : undefined,
          },
          {
            key: "hub",
            label: p("hub"),
            value: huge ? null : shown.hub,
            digits: shown.hub < 100 ? 1 : 0,
            note: huge ? p("huge") : undefined,
          },
          { key: "limit", label: p("limit"), value: shown.limit_m_s / 1000, digits: 2, unit: "km/s" },
          {
            key: "even",
            label: p("even"),
            value: shown.even_loads,
            digits: 1,
            note: shown.even_loads === null ? p("never") : undefined,
          },
          { key: "top", label: p("top"), value: top, digits: 1, unit: "km" },
          { key: "free", label: p("free"), value: shown.free_top_m / 1000, digits: 1, unit: "km" },
          { key: "lasts", label: p("lasts"), value: shown.lasts_s, digits: 0, unit: "s" },
          { key: "energy", label: p("energy"), value: shown.energy_j_kg / 1e6, digits: 1, unit: "MJ/kg" },
          { key: "orbit", label: p("orbit"), value: 100 * shown.orbit_speed, digits: 0, unit: "%" },
          { key: "orbit_energy", label: p("orbit_energy"), value: 100 * shown.orbit_energy, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

/** What the arm is made of, and the two angles worth a look, above the views. */
function Choices({ sling, onSling }: { sling: Sling; onSling: (next: Partial<Sling>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.spinlaunch.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("material")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={sling.material}
        onChange={(material: Material) => onSling({ material })}
        options={MATERIAL_KEYS.map((key) => ({ value: key, label: p(`materials.${key}`) }))}
      />
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={p("angle_deg")}>
        {ANGLES.map(([key, angle_deg]) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onSling({ angle_deg })}>
            {p(key)}
          </Button>
        ))}
      </div>
    </>
  );
}

function SpinlaunchPlay({
  sling,
  onSling,
  preview = false,
  paused = false,
}: { sling: Sling; onSling?: (next: Sling) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const { flight, free, shown } = useMemo(() => {
    const [air, none] = [fly(sling, true), fly(sling, false)];
    return { flight: air, free: none, shown: figures(sling, air, none) };
  }, [sling]);
  /** Seconds of the show; `null` is the moment of the release, as the page opens. */
  const [clock, setClock] = useState<number | null>(preview ? SPIN_S - RUN_UP_S : null);
  const time = clock ?? SPIN_S;
  const over = time >= SHOW_S;

  useFrameLoop(running, (dt) => {
    const next = time + dt;
    if (next < SHOW_S) setClock(next);
    else if (preview) setClock(0);
    else {
      setClock(SHOW_S);
      setRunning(false);
    }
  });

  /** Another sling: back to the moment of the release. */
  const show = (next: Sling) => {
    setRunning(false);
    setClock(null);
    onSling?.(next);
  };

  // A check case's "Set it up": the whole sling.
  useCheckSetting("spinlaunch", (setting) => {
    if (preview || !onSling) return false;
    const n = (key: Bounded) => settingNumber(setting, key, sling[key]);
    show({
      speed_m_s: n("speed_m_s"),
      arm_m: n("arm_m"),
      material: MATERIAL_KEYS.find((key) => key === setting.material) ?? sling.material,
      safety: n("safety"),
      mass_kg: n("mass_kg"),
      width_m: n("width_m"),
      angle_deg: n("angle_deg"),
    });
    return true;
  });

  const scene = <SlingView sling={sling} flight={flight} free={free} shown={shown} clock={time} />;
  if (preview || !onSling) return scene;

  const p = (key: string) => t(`experiments.spinlaunch.play.${key}`);
  const change = (next: Partial<Sling>) => show({ ...sling, ...next });
  /** From the run-up where the page stands at the release or at the end. */
  const run = (on: boolean) => {
    if (on && (clock === null || over)) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock > 0 && !over} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-2`}>
          <Choices sling={sling} onSling={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ArmChart sling={sling} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spinlaunch.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SlingReadout shown={shown} />
          <SlingControls sling={sling} onSling={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
