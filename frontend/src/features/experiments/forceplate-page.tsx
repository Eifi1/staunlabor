import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ForceplateRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/forceplate";
import { ExhibitFrame } from "./exhibit-frame";
import { ForceplateComputed, ForceplateModel, ForceplateTrick } from "./forceplate-sections";
import { ReadingChart, ScaleView } from "./forceplate-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DEPTH_CM,
  figures,
  GIVE_CM,
  LEAST,
  LOWER_CM,
  MASS_KG,
  moment,
  MOST,
  type ForceplateFigures,
  type Setup,
} from "./simulate/forceplate";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SPEEDS = [1, 0.25, 0.1] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview: this slow, and this long at rest after each jump, s of the jump's own time. */
const PREVIEW = { speed: 0.4, rest: 0.4 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * A jump on a scale (`experiments.forceplate`): what the scale shows from standing to standing, from the browser port
 * (`simulate/forceplate.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ForceplatePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.forceplate as ForceplateRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="forceplate"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.forceplate.at.scale")}</p>
          <p>{t("experiments.forceplate.at.you")}</p>
        </>
      }
      whatHappens={<ForceplateModel />}
      computed={<ForceplateComputed />}
      sweetSpot={<ForceplateTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ForceplatePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One jump after the other in slow motion, for the overview. */
export function ForceplatePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.forceplate as ForceplateRequest | undefined;
  return start ? <Preview start={start} paused={paused} /> : <PreviewPending />;
}

function Preview({ start, paused }: { start: Setup } & Pick<PreviewMode, "paused">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + PREVIEW.speed * dt));
  return <ScaleView setup={start} clock={clock % (figures(start).total_s + PREVIEW.rest)} />;
}

/** Which status line holds at `clock` seconds of the jump. */
function statusKind(setup: Setup, shown: ForceplateFigures, clock: number): string {
  if (clock <= 0) return "before";
  if (clock >= shown.total_s) return "after";
  const { part, share } = moment(setup, clock);
  if (part === "dip" || part === "brake") return share < 1 ? "sinking" : "braking";
  if (part === "push") return share < 1 ? "last" : "pushing";
  if (part === "stand") return "after";
  return part;
}

/** What happens now, in words; its numbers hold for the whole part, so a screen reader hears each line once. */
function Status({ setup, shown, clock }: { setup: Setup; shown: ForceplateFigures; clock: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.forceplate.play.status.${statusKind(setup, shown, clock)}`, {
        kg: n(setup.mass_kg, 0),
        least: n(shown.least_kg, 0),
        most: n(shown.most_kg, 0),
        landing: n(shown.landing_kg, 0),
        height: n(100 * shown.height_m, 0),
        flight: n(shown.flight_s, 2),
        mean: n(shown.mean_kg, 0),
      })}
    </p>
  );
}

function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.forceplate.play.${key}`);
  const slider = (
    key: "depth" | "most" | "least" | "give" | "lower" | "mass",
    value: number,
    range: readonly [number, number],
    set: (v: number) => Partial<Setup>,
    look: { unit: string; step: number; digits: number; marks: number[] },
  ) => (
    <SliderField
      label={p(key)}
      value={value}
      min={range[0]}
      max={range[1]}
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange(set(clamp(v, range)))}
      {...look}
    />
  );
  return (
    <>
      {slider("depth", setup.depth_cm, DEPTH_CM, (depth_cm) => ({ depth_cm }), {
        unit: "cm",
        step: 1,
        digits: 0,
        marks: [26],
      })}
      {slider("most", setup.most, MOST, (most) => ({ most }), { unit: "×", step: 0.05, digits: 2, marks: [2.8] })}
      {slider("least", setup.least, LEAST, (least) => ({ least }), { unit: "×", step: 0.05, digits: 2, marks: [0.25] })}
      {slider("give", setup.give_cm, GIVE_CM, (give_cm) => ({ give_cm }), {
        unit: "cm",
        step: 1,
        digits: 0,
        marks: [30],
      })}
      {slider("lower", setup.lower_cm, LOWER_CM, (lower_cm) => ({ lower_cm }), {
        unit: "cm",
        step: 0.5,
        digits: 1,
        marks: [1],
      })}
      {slider("mass", setup.mass_kg, MASS_KG, (mass_kg) => ({ mass_kg }), {
        unit: "kg",
        step: 1,
        digits: 0,
        marks: [70],
      })}
    </>
  );
}

function Tiles({ shown }: { shown: ForceplateFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.forceplate.play.${key}`);
  return (
    <Figures
      tiles={[
        {
          key: "height",
          label: p("height"),
          value: 100 * shown.height_m,
          digits: 1,
          unit: "cm",
          note: p("height_note"),
        },
        { key: "clock", label: p("clock"), value: 100 * shown.clock_m, digits: 1, unit: "cm", note: p("clock_note") },
        { key: "flight", label: p("flight"), value: shown.flight_s, digits: 2, unit: "s" },
        { key: "takeoff", label: p("takeoff"), value: shown.takeoff_m_s, digits: 2, unit: "m/s" },
        { key: "contact", label: p("contact"), value: shown.contact_s, digits: 2, unit: "s" },
        { key: "peak", label: p("peak"), value: shown.landing_kg, digits: 0, unit: "kg" },
        { key: "mean", label: p("mean"), value: shown.mean_kg, digits: 0, unit: "kg", note: p("mean_note") },
      ]}
    />
  );
}

function ForceplatePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  // The jump waits for the visitor: the scale at rest is what the first line speaks of.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const [clock, setClock] = useState(0);
  const shown = figures(setup);
  const done = clock >= shown.total_s;

  useFrameLoop(running && !done, (dt) => setClock((was) => Math.min(shown.total_s, was + speed * dt)));

  /** Another jumper or jump: back to standing, before it. */
  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setClock(0);
    setRunning(false);
  };
  /** Run after the end jumps again. */
  const go = (on: boolean) => {
    if (on && done) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its jump, not yet begun.
  useCheckSetting("forceplate", (setting) => {
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    change({
      mass_kg: n("mass_kg"),
      least: n("least"),
      most: n("most"),
      depth_cm: n("depth_cm"),
      lower_cm: n("lower_cm"),
      give_cm: n("give_cm"),
    });
    return true;
  });

  const p = (key: string) => t(`experiments.forceplate.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} onRunningChange={go} started={clock > 0 && !done} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <ScaleView setup={setup} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ReadingChart setup={setup} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} clock={clock} />
          <SliderField
            label={p("play.moment")}
            unit="s"
            value={clock}
            min={0}
            max={shown.total_s}
            step={0.01}
            digits={2}
            hint={p("play.moment_hint")}
            onChange={(v) => {
              setRunning(false);
              setClock(clamp(v, [0, shown.total_s]));
            }}
          />
          <Sliders setup={setup} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
