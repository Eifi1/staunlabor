import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WheelieRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wheelie";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { G } from "./simulate/constants";
import { figures, run, type Machine, type Run, type WheelieFigures } from "./simulate/wheelie";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WheelieComputed, WheelieModel, WheelieTrick } from "./wheelie-sections";
import { HoldChart, LoadChart, PUSH_MS2, SceneView, type Moment } from "./wheelie-views";

/** Everything the reader sets: the machine and the push, throttle positive, brake negative. */
interface Setup {
  machine: Machine;
  push: number;
}

/** The machines one press sets, beside the page's own: an upright bicycle, a long low motorbike. */
const OTHERS: Record<"bicycle" | "long", Machine> = {
  bicycle: { wheelbase_m: 1, centre_m: 0.4, height_m: 1.2, mass_kg: 90, grip: 0.8 },
  long: { wheelbase_m: 1.7, centre_m: 0.7, height_m: 0.5, mass_kg: 320, grip: 0.9 },
};

/** The sliders' ends: lengths in cm, the mass in kg, the grip; the centre keeps this far from either wheel. */
const WHEELBASE_CM = [100, 200] as const;
const HEIGHT_CM = [40, 130] as const;
const MASS_KG = [60, 400] as const;
const GRIP = [0.2, 1.4] as const;
const CLEAR_CM = 10;
const SPEEDS = [1, 0.25] as const;
/** The preview: the throttle opened to 11 m/s² at half speed, then a rest, and again. */
const PREVIEW = { push: 11, speed: 0.5, loop: 1.5 } as const;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The smallest push on the slider's tenths that is over `limit`. */
const justOver = (limit: number) => (Math.floor(limit * 10 + 1e-9) + 1) / 10;

function startOf({ push_ms2, wheelbase_m, centre_m, height_m, mass_kg, grip }: WheelieRequest): Setup {
  return { machine: { wheelbase_m, centre_m, height_m, mass_kg, grip }, push: push_ms2 };
}

/** The run at `t`, between its two nearest samples; past its end as it ended. */
function momentAt({ samples }: Run, t: number): Moment {
  const last = samples[samples.length - 1];
  if (t >= last[0]) return { t: last[0], pitch: last[1] };
  const next = samples.findIndex(([at]) => at > t);
  const [a, b] = [samples[next - 1], samples[next]];
  return { t, pitch: a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]) };
}

/**
 * When the front wheel rises (`experiments.wheelie`): a motorbike's weight moving from wheel to wheel as it speeds up
 * or brakes, and the push at which one wheel lifts, from the browser port (`simulate/wheelie.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WheeliePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wheelie as WheelieRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="wheelie"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wheelie.at.bike")}</p>
          <p>{t("experiments.wheelie.at.you")}</p>
          <p>{t("experiments.wheelie.at.real")}</p>
        </>
      }
      whatHappens={<WheelieModel />}
      computed={<WheelieComputed />}
      sweetSpot={<WheelieTrick machine={start ? startOf(start).machine : null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WheeliePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The front wheel rising to the balance point, slowed down, for the overview. */
export function WheeliePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wheelie as WheelieRequest | undefined;
  return start ? (
    <WheeliePlay start={{ ...start, push_ms2: PREVIEW.push }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: which wheel lifts, or how much the lighter one still carries and what it would take. */
function useStatus({ machine, push }: Setup, shown: WheelieFigures, held: Run): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.wheelie.play.status.${key}`, o);
  const share = (load: number) => n((100 * load) / (machine.mass_kg * G), 1);
  if (push === 0) return s("rest", { front: share(shown.front_n), rear: share(shown.rear_n) });
  const way = push > 0 ? "drive" : "brake";
  const [limit, grip] = push > 0 ? [shown.liftoff_ms2, shown.grip_drive_ms2] : [shown.tip_ms2, shown.grip_brake_ms2];
  if (shown.lifts !== "none") {
    const last = held.samples[held.samples.length - 1];
    const lifted = s(held.ending === "balance" ? `${way}_up` : `${way}_slow`, { s: n(last[0], 2) });
    return shown.slips ? `${lifted} ${s("slip_too", { a: n(Math.abs(shown.real_ms2), 1) })}` : lifted;
  }
  if (shown.slips) return s(`${way}_slip`, { a: n(grip, 1) });
  const light = share(push > 0 ? shown.front_n : shown.rear_n);
  return grip > limit ? s(way, { share: light, a: n(limit, 2) }) : s(`${way}_never`, { share: light, a: n(grip, 1) });
}

/** The machine's measures. */
function MachineSliders({ machine, onChange }: { machine: Machine; onChange: (next: Machine) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wheelie.play.${key}`);
  const base = Math.round(machine.wheelbase_m * 100);
  return (
    <>
      <SliderField
        label={p("height")}
        unit="cm"
        value={machine.height_m * 100}
        min={HEIGHT_CM[0]}
        max={HEIGHT_CM[1]}
        step={1}
        digits={0}
        hint={p("height_hint")}
        onChange={(v) => onChange({ ...machine, height_m: clamp(v, ...HEIGHT_CM) / 100 })}
      />
      <SliderField
        label={p("centre")}
        unit="cm"
        value={machine.centre_m * 100}
        min={CLEAR_CM}
        max={base - CLEAR_CM}
        step={1}
        digits={0}
        hint={p("centre_hint")}
        onChange={(v) => onChange({ ...machine, centre_m: clamp(v, CLEAR_CM, base - CLEAR_CM) / 100 })}
      />
      <SliderField
        label={p("wheelbase")}
        unit="cm"
        value={machine.wheelbase_m * 100}
        min={WHEELBASE_CM[0]}
        max={WHEELBASE_CM[1]}
        step={1}
        digits={0}
        hint={p("wheelbase_hint")}
        onChange={(v) => {
          const wheelbase = clamp(v, ...WHEELBASE_CM);
          const centre = clamp(machine.centre_m * 100, CLEAR_CM, wheelbase - CLEAR_CM);
          onChange({ ...machine, wheelbase_m: wheelbase / 100, centre_m: centre / 100 });
        }}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={machine.mass_kg}
        min={MASS_KG[0]}
        max={MASS_KG[1]}
        step={5}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ ...machine, mass_kg: clamp(v, ...MASS_KG) })}
      />
      <SliderField
        label={p("grip")}
        unit=""
        value={machine.grip}
        min={GRIP[0]}
        max={GRIP[1]}
        step={0.05}
        digits={2}
        hint={p("grip_hint")}
        onChange={(v) => onChange({ ...machine, grip: clamp(v, ...GRIP) })}
      />
    </>
  );
}

function WheelieTiles({ shown }: { shown: WheelieFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.wheelie.play.${key}`, o);
  const inG = (a: number) => p("in_g", { g: formatNumber(a / G, 2, locale) });
  return (
    <Figures
      tiles={[
        {
          key: "liftoff",
          label: p("liftoff_tile"),
          value: shown.liftoff_ms2,
          digits: 1,
          unit: "m/s²",
          note: inG(shown.liftoff_ms2),
        },
        { key: "tip", label: p("tip_tile"), value: shown.tip_ms2, digits: 1, unit: "m/s²", note: inG(shown.tip_ms2) },
        { key: "drive", label: p("drive_tile"), value: shown.grip_drive_ms2, digits: 1, unit: "m/s²" },
        { key: "brake", label: p("brake_tile"), value: shown.grip_brake_ms2, digits: 1, unit: "m/s²" },
        { key: "foot", label: p("foot_tile"), value: shown.foot_m * 100, digits: 0, unit: "cm" },
        { key: "balance", label: p("balance_tile"), value: (shown.balance_rad * 180) / Math.PI, digits: 0, unit: "°" },
        { key: "hold", label: p("hold_tile"), value: shown.hold_half_ms2, digits: 1, unit: "m/s²" },
        { key: "power", label: p("power_tile"), value: shown.power_w / 1000, digits: 1, unit: "kW" },
      ]}
    />
  );
}

/** The machines and the two pushes that just lift a wheel, above the views. */
function WheelieChoices({
  setup,
  own,
  shown,
  onSetup,
}: {
  setup: Setup;
  own: Machine;
  shown: WheelieFigures;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wheelie.play.${key}`);
  const machines = { sport: own, ...OTHERS };
  const names = Object.keys(machines) as (keyof typeof machines)[];
  const same = (a: Machine) => JSON.stringify(Object.values(a)) === JSON.stringify(Object.values(setup.machine));
  const [up, over] = [justOver(shown.liftoff_ms2), justOver(shown.tip_ms2)];
  return (
    <>
      <ToggleGroup
        label={p("machine")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={names.find((name) => same(machines[name])) ?? ""}
        onChange={(v: string) => {
          const name = names.find((one) => one === v);
          if (name) onSetup({ ...setup, machine: machines[name] });
        }}
        options={names.map((name) => ({ value: name, label: p(`machines.${name}`) }))}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={up > PUSH_MS2 || shown.grip_drive_ms2 <= shown.liftoff_ms2}
          onClick={() => onSetup({ ...setup, push: up })}
        >
          {p("just_up")}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={over > PUSH_MS2 || shown.grip_brake_ms2 <= shown.tip_ms2}
          onClick={() => onSetup({ ...setup, push: -over })}
        >
          {p("just_over")}
        </Button>
      </div>
    </>
  );
}

function WheeliePlay({ start, preview = false, paused = false }: { start: WheelieRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const own = startOf(start);
  const [setup, setSetup] = useState<Setup>(own);
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(0.25);
  const { machine, push } = setup;
  const shown = useMemo(() => figures(machine, push), [machine, push]);
  const held = useMemo(() => run(machine, push), [machine, push]);
  const status = useStatus(setup, shown, held);
  const end = held.samples[held.samples.length - 1][0];

  useFrameLoop(running, (dt) => {
    const next = clock + dt * (preview ? PREVIEW.speed : speed);
    if (preview) setClock(next % PREVIEW.loop);
    else if (next >= end) {
      setClock(end);
      setRunning(false);
    } else setClock(next);
  });
  /** Another machine or push: from level again, at once, unless the reader asked for less motion or nothing pushes. */
  const change = (next: Setup) => {
    setSetup(next);
    setClock(0);
    setRunning(next.push !== 0 && startsRunning());
  };
  const go = (on: boolean) => {
    if (on && clock >= end) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its machine and its push.
  useCheckSetting("wheelie", (setting) => {
    if (preview) return false;
    const n = (key: keyof Machine) => settingNumber(setting, key, machine[key]);
    change({
      machine: {
        wheelbase_m: n("wheelbase_m"),
        centre_m: n("centre_m"),
        height_m: n("height_m"),
        mass_kg: n("mass_kg"),
        grip: n("grip"),
      },
      push: settingNumber(setting, "push_ms2", push),
    });
    return true;
  });

  const now = momentAt(held, clock);
  const scene = <SceneView machine={machine} shown={shown} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.wheelie.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={clock > 0 && clock < end}
            onRunningChange={go}
            disabled={push === 0}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <WheelieChoices setup={setup} own={own.machine} shown={shown} onSetup={change} />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LoadChart machine={machine} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.load_caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <HoldChart machine={machine} shown={shown} pitch={now.pitch} />
            <figcaption className="text-center text-caption text-muted">{p("chart.hold_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("play.push")}
            unit="m/s²"
            value={push}
            min={-PUSH_MS2}
            max={PUSH_MS2}
            step={0.1}
            digits={1}
            marks={[0]}
            hint={p("play.push_hint")}
            onChange={(v) => change({ ...setup, push: clamp(v, -PUSH_MS2, PUSH_MS2) })}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <MachineSliders machine={machine} onChange={(next) => change({ ...setup, machine: next })} />
          <WheelieTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
