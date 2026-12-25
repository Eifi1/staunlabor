import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SprinklerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sprinkler";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { AFTER_S, figures, ON_S, track, type Mode, type Run, type SprinklerFigures } from "./simulate/sprinkler";
import { SprinklerComputed, SprinklerModel, SprinklerTrick } from "./sprinkler-sections";
import { TankView, TurnChart } from "./sprinkler-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const MODES: readonly Mode[] = ["blow", "suck"];
/** The bearings one press sets, by their dry friction, µN·m. */
const BEARINGS = { fine: 1, common: 300 } as const;
type Bearing = keyof typeof BEARINGS;
const BEARING_NAMES = Object.keys(BEARINGS) as Bearing[];

/** The sliders' ends: mL/s, metres, millimetres. */
const FLOW = [20, 200] as const;
const ARM = [0.08, 0.15] as const;
const OFFSET = [0, 0.2] as const;
const SPEEDS = [1, 0.25] as const;
const END_S = ON_S + AFTER_S;
/** How long the starting jerk is spoken of, seconds. */
const JERK_S = 2;
/** What turns slower than this, a minute, is said to stand. */
const STANDS_RPM = 0.005;
/** The preview: seconds of blowing, then of sucking. */
const PREVIEW_S = 7;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/**
 * The sprinkler in reverse (`experiments.sprinkler`): a two-armed sprinkler under water, blowing or sucking, from the
 * browser port (`simulate/sprinkler.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function SprinklerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sprinkler as SprinklerRequest | undefined;
  const shown = useMemo(() => (start ? figures(start) : null), [start]);
  return (
    <ExhibitFrame
      exhibit="sprinkler"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sprinkler.at.lawn")}</p>
          <p>{t("experiments.sprinkler.at.tank")}</p>
          <p>{t("experiments.sprinkler.at.you")}</p>
        </>
      }
      whatHappens={<SprinklerModel />}
      computed={<SprinklerComputed />}
      sweetSpot={<SprinklerTrick shown={shown} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SprinklerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The sprinkler blowing, then sucking, again and again, for the overview. */
export function SprinklerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sprinkler as SprinklerRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Run } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  // From one second in, so that the still card shows the jets.
  const [clock, setClock] = useState(1);
  const shown = useMemo(() => figures(start), [start]);
  const runs = useMemo(
    () => MODES.map((mode) => ({ run: { ...start, mode }, turned: track({ ...start, mode }) })),
    [start],
  );
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (2 * PREVIEW_S)));
  const { run, turned } = runs[clock < PREVIEW_S ? 0 : 1];
  return <TankView run={run} shown={shown} turned={turned} clock={clock % PREVIEW_S} />;
}

/** Blowing or sucking, the bearing and how fast the clock runs, above the views. */
function RunChoices({
  run,
  onChange,
  speed,
  onSpeed,
}: {
  run: Run;
  onChange: (change: Partial<Run>) => void;
  speed: (typeof SPEEDS)[number];
  onSpeed: (speed: (typeof SPEEDS)[number]) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sprinkler.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("pump")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={run.mode}
        onChange={(v: Mode) => onChange({ mode: v })}
        options={MODES.map((mode) => ({ value: mode, label: p(`modes.${mode}`) }))}
      />
      <ToggleGroup
        label={p("bearing")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={BEARING_NAMES.find((name) => BEARINGS[name] === run.friction_unm) ?? ""}
        onChange={(v: string) => {
          const name = BEARING_NAMES.find((one) => one === v);
          if (name) onChange({ friction_unm: BEARINGS[name] });
        }}
        options={BEARING_NAMES.map((name) => ({ value: name, label: p(`bearings.${name}`) }))}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </>
  );
}

/** The water, the arms and how far the inner jets miss the middle. */
function RunSliders({ run, onChange }: { run: Run; onChange: (change: Partial<Run>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sprinkler.play.${key}`);
  return (
    <>
      <SliderField
        label={p("flow")}
        unit="mL/s"
        value={run.flow_ml_s}
        min={FLOW[0]}
        max={FLOW[1]}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("flow_hint")}
        onChange={(v) => onChange({ flow_ml_s: clamp(v, FLOW) })}
      />
      <SliderField
        label={p("arm")}
        unit="m"
        value={run.arm_m}
        min={ARM[0]}
        max={ARM[1]}
        step={0.01}
        digits={2}
        onChange={(v) => onChange({ arm_m: clamp(v, ARM) })}
      />
      <SliderField
        label={p("offset")}
        unit="mm"
        value={run.offset_mm}
        min={OFFSET[0]}
        max={OFFSET[1]}
        step={0.001}
        digits={3}
        marks={[0.031]}
        hint={p("offset_hint")}
        onChange={(v) => onChange({ offset_mm: clamp(v, OFFSET) })}
      />
    </>
  );
}

function RunTiles({ shown }: { shown: SprinklerFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sprinkler.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "blow", label: p("blow_tile"), value: shown.blow_rpm, digits: 1, unit: "1/min" },
        { key: "suck", label: p("suck_tile"), value: shown.suck_rpm, digits: 2, unit: "1/min" },
        {
          key: "slower",
          label: p("slower_tile"),
          value: shown.slower,
          digits: 0,
          unit: shown.slower === null ? undefined : "×",
          note: shown.slower === null ? p("stands") : undefined,
        },
        { key: "jerk", label: p("jerk_tile"), value: shown.jerk_rpm, digits: 1, unit: "1/min" },
        { key: "jets", label: p("jets_tile"), value: shown.jets_unm, digits: 0, unit: "µN·m" },
        { key: "inner", label: p("inner_tile"), value: shown.inner_unm, digits: 1, unit: "µN·m" },
        { key: "water", label: p("water_tile"), value: shown.water_ms, digits: 2, unit: "m/s" },
        {
          key: "least",
          label: p("least_tile"),
          value: shown.least_ml_s,
          digits: 0,
          unit: shown.least_ml_s === null ? undefined : "mL/s",
          note: shown.least_ml_s === null ? p("never") : undefined,
        },
      ]}
    />
  );
}

/** The run a check case asks for, over the reader's. */
function runFrom(was: Run, setting: CheckSetting): Run {
  const n = (key: "flow_ml_s" | "arm_m" | "friction_unm" | "offset_mm") => settingNumber(setting, key, was[key]);
  return {
    mode: MODES.find((mode) => mode === setting.mode) ?? was.mode,
    flow_ml_s: n("flow_ml_s"),
    arm_m: n("arm_m"),
    friction_unm: n("friction_unm"),
    offset_mm: n("offset_mm"),
  };
}

/** Which of the page's lines says what the sprinkler does at `clock`. */
function statusKey(run: Run, shown: SprinklerFigures, clock: number | null): string {
  const off = clock !== null && clock >= ON_S;
  if (run.mode === "blow") return off ? "blow_off" : "blow";
  const jerks = shown.jerk_rpm >= 0.05;
  if (off) return jerks ? "suck_off" : "off";
  if (clock !== null && clock < JERK_S && jerks) return "jerk";
  if (shown.suck_rpm >= STANDS_RPM) return "suck";
  return jerks ? "stands_after" : "stands";
}

function SprinklerPlay({ start }: { start: Run }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.sprinkler.play.${key}`, o);
  const { running, setRunning } = useRunning({ initially: false });
  const [run, setRun] = useState<Run>(start);
  // None before a start and after a change: then the picture shows the steady turning.
  const [clock, setClock] = useState<number | null>(null);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const shown = useMemo(() => figures(run), [run]);
  const turned = useMemo(() => track(run), [run]);
  const status = p(`status.${statusKey(run, shown, clock)}`, {
    blow: formatNumber(shown.blow_rpm, 1, locale),
    suck: formatNumber(shown.suck_rpm, 2, locale),
    jerk: formatNumber(shown.jerk_rpm, 1, locale),
    slower: formatNumber(shown.slower ?? 0, 0, locale),
  });

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * speed;
    setClock(Math.min(next, END_S));
    if (next >= END_S) setRunning(false);
  });

  const change = (next: Partial<Run>) => {
    setRun({ ...run, ...next });
    setClock(null);
    setRunning(false);
  };
  const go = (on: boolean) => {
    if (on && (clock === null || clock >= END_S)) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": its run, from the pump's start unless the reader asked for less motion.
  useCheckSetting("sprinkler", (setting) => {
    change(runFrom(run, setting));
    if (startsRunning()) {
      setClock(0);
      setRunning(true);
    }
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={clock !== null && clock > 0 && clock < END_S}
            onRunningChange={go}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <RunChoices run={run} onChange={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <TankView run={run} shown={shown} turned={turned} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TurnChart run={run} shown={shown} turned={turned} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <RunSliders run={run} onChange={change} />
          <RunTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
