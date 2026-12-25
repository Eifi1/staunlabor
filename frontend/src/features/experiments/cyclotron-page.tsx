import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CyclotronRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cyclotron";
import { CyclotronComputed, CyclotronModel, CyclotronTrick } from "./cyclotron-sections";
import { energyText, lengthText, MachineView, PushChart } from "./cyclotron-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  crossings,
  FIELD_T,
  figures,
  GAP_KV,
  place,
  RADIUS_M,
  TUNED_PERCENT,
  type CyclotronFigures,
  type Field,
  type Machine,
  type Particle,
  type Run,
} from "./simulate/cyclotron";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const PARTICLES: readonly Particle[] = ["proton", "deuteron", "alpha"];
const FIELDS: readonly Field[] = ["uniform", "growing"];

/** The large machine: as wide as the last circle of PSI's ring, with a proton's beat close to the small one's. The small one
 *  is the page's start, from the defaults. */
const LARGE = { field_t: 0.55, radius_m: 4.5, gap_kv: 1400 } as const;

/** How fast the run is shown: one swing of the voltage a second, or the whole run in as many seconds. */
type Pace = "beat" | "whole";
const PACES: readonly Pace[] = ["beat", "whole"];
const WHOLE_S = 10;
/** The preview: a few rounds on from the start, and a rest at the edge, in seconds, one swing each. */
const PREVIEW = { from: 8, rest: 2 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const endOf = (run: Run) => run.crossings[run.crossings.length - 1].swings;

/** The page's words, and the reader's language. */
function useWords() {
  const { t } = useTranslation();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.cyclotron.play.${key}`, o),
    locale: useLocale(),
  };
}

/**
 * Particles going round (`experiments.cyclotron`): a push at every half turn, always in time until the particle nears the speed
 * of light, from the browser port (`simulate/cyclotron.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function CyclotronPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cyclotron as CyclotronRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cyclotron"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cyclotron.at.machine")}</p>
          <p>{t("experiments.cyclotron.at.push")}</p>
          <p>{t("experiments.cyclotron.at.guess")}</p>
        </>
      }
      whatHappens={<CyclotronModel />}
      computed={<CyclotronComputed />}
      sweetSpot={<CyclotronTrick machine={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CyclotronPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The small machine from the eighth round to the edge, again and again, for the overview. */
export function CyclotronPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cyclotron as CyclotronRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Machine } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const run = useMemo(() => crossings(start), [start]);
  const end = endOf(run);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const swings = Math.min(end, PREVIEW.from + (clock % (end - PREVIEW.from + PREVIEW.rest)));
  return <MachineView machine={start} run={run} swings={swings} />;
}

/** The machine a check case asks for, over the reader's. */
function machineFrom(was: Machine, setting: CheckSetting): Machine {
  const n = (key: "field_t" | "radius_m" | "gap_kv" | "tuned_percent") => settingNumber(setting, key, was[key]);
  return {
    particle: PARTICLES.find((name) => name === setting.particle) ?? was.particle,
    field: FIELDS.find((name) => name === setting.field) ?? was.field,
    field_t: n("field_t"),
    radius_m: n("radius_m"),
    gap_kv: n("gap_kv"),
    tuned_percent: n("tuned_percent"),
  };
}

/** The machine's size, its field, the particle and the pace, above the drawing. */
function CyclotronChoices({
  machine,
  small,
  pace,
  onChange,
  onPace,
}: {
  machine: Machine;
  small: Machine;
  pace: Pace;
  onChange: (change: Partial<Machine>, pace?: Pace) => void;
  onPace: (pace: Pace) => void;
}) {
  const { p } = useWords();
  const is = (size: Pick<Machine, "field_t" | "radius_m" | "gap_kv">) =>
    machine.field_t === size.field_t && machine.radius_m === size.radius_m && machine.gap_kv === size.gap_kv;
  const { field_t, radius_m, gap_kv } = small;
  const size = is(small) ? "small" : is(LARGE) ? "large" : "";
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("size")}
        labelPlacement="above"
        size="sm"
        value={size}
        onChange={(v: string) => {
          if (v === "small") onChange({ field_t, radius_m, gap_kv }, "beat");
          if (v === "large") onChange(LARGE, "whole");
        }}
        options={["small", "large"].map((name) => ({ value: name, label: p(`sizes.${name}`) }))}
      />
      <ToggleGroup
        label={p("field")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={machine.field}
        onChange={(v: Field) => onChange({ field: v })}
        options={FIELDS.map((name) => ({ value: name, label: p(`fields.${name}`) }))}
      />
      <ToggleGroup
        label={p("particle")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={machine.particle}
        onChange={(v: Particle) => onChange({ particle: v })}
        options={PARTICLES.map((name) => ({ value: name, label: p(`particles.${name}`) }))}
      />
      <ToggleGroup
        label={p("pace")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={pace}
        onChange={onPace}
        options={PACES.map((name) => ({ value: name, label: p(`paces.${name}`) }))}
      />
    </div>
  );
}

/** The voltage and its tuning, the field and the dees' radius. */
function CyclotronSliders({ machine, onChange }: { machine: Machine; onChange: (change: Partial<Machine>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("gap")}
        unit="kV"
        value={machine.gap_kv}
        min={GAP_KV[0]}
        max={GAP_KV[1]}
        step={1}
        digits={machine.gap_kv < 100 ? 1 : 0}
        log
        marks={[4, 1400]}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_kv: clamp(v, GAP_KV) })}
      />
      <SliderField
        label={p("tuned")}
        unit="%"
        value={machine.tuned_percent}
        min={TUNED_PERCENT[0]}
        max={TUNED_PERCENT[1]}
        step={0.05}
        digits={2}
        marks={[0]}
        hint={p("tuned_hint")}
        onChange={(v) => onChange({ tuned_percent: clamp(v, TUNED_PERCENT) })}
      />
      <SliderField
        label={p("strength")}
        unit="T"
        value={machine.field_t}
        min={FIELD_T[0]}
        max={FIELD_T[1]}
        step={0.005}
        digits={3}
        marks={[0.525]}
        hint={p("strength_hint")}
        onChange={(v) => onChange({ field_t: clamp(v, FIELD_T) })}
      />
      <SliderField
        label={p("radius")}
        unit="cm"
        value={100 * machine.radius_m}
        min={100 * RADIUS_M[0]}
        max={100 * RADIUS_M[1]}
        step={1}
        digits={1}
        log
        marks={[11.5, 450]}
        hint={p("radius_hint")}
        onChange={(v) => onChange({ radius_m: clamp(v / 100, RADIUS_M) })}
      />
    </>
  );
}

/** An energy as a tile's number, digits and unit: keV under a million, MeV from there. */
function energyTile(mev: number | null) {
  if (mev === null) return { value: null, digits: 0, unit: "MeV" };
  return mev < 1
    ? { value: 1000 * mev, digits: mev < 0.1 ? 1 : 0, unit: "keV" }
    : { value: mev, digits: 1, unit: "MeV" };
}

/** The whole run's figures, at the particle's fastest. */
function CyclotronTiles({ shown }: { shown: CyclotronFigures }) {
  const { p } = useWords();
  const small = shown.top_radius_m < 1;
  return (
    <Figures
      tiles={[
        { key: "top", label: p("top_tile"), ...energyTile(shown.top_mev) },
        {
          key: "radius",
          label: p("radius_tile"),
          value: shown.top_radius_m * (small ? 100 : 1),
          digits: small ? 1 : 2,
          unit: small ? "cm" : "m",
        },
        { key: "share", label: p("share_tile"), value: 100 * shown.top_share, digits: 1, unit: "%" },
        { key: "pushes", label: p("pushes_tile"), value: shown.top_pushes, digits: 0 },
        { key: "time", label: p("time_tile"), value: shown.top_us, digits: 1, unit: "µs" },
        { key: "beat", label: p("beat_tile"), value: shown.beat_mhz, digits: 2, unit: "MHz" },
        { key: "turn", label: p("turn_tile"), value: shown.top_turn_mhz, digits: 2, unit: "MHz" },
        {
          key: "ceiling",
          label: p("ceiling_tile"),
          ...energyTile(shown.ceiling_mev),
          note: shown.ceiling_mev === null ? p("ceiling_none") : undefined,
        },
        {
          key: "edge",
          label: p("edge_tile"),
          ...energyTile(shown.edge_mev),
          note: shown.edge_mev === null ? p("edge_none") : undefined,
        },
      ]}
    />
  );
}

function CyclotronPlay({ start }: { start: Machine }) {
  const { t } = useTranslation();
  const { p, locale } = useWords();
  const { running, setRunning } = useRunning({});
  const [machine, setMachine] = useState<Machine>(start);
  const [pace, setPace] = useState<Pace>("beat");
  const run = useMemo(() => crossings(machine), [machine]);
  const shown = useMemo(() => figures(machine), [machine]);
  const end = endOf(run);
  // For a reader who asked for reduced motion the run stands at its end from the start.
  const [swings, setSwings] = useState(() => (startsRunning() ? 0 : endOf(crossings(start))));
  const done = swings >= end;

  useFrameLoop(running, (dt) => {
    const next = swings + dt * (pace === "beat" ? 1 : end / WHOLE_S);
    setSwings(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** Begins the run of `next` over; under reduced motion it is at its end at once. */
  const go = (next: Machine) => {
    const moves = startsRunning();
    setMachine(next);
    setSwings(moves ? 0 : endOf(crossings(next)));
    setRunning(moves);
  };
  const change = (part: Partial<Machine>, withPace?: Pace) => {
    if (withPace) setPace(withPace);
    go({ ...machine, ...part });
  };

  // A check case's "Set it up": its machine, the whole run at once if it is long.
  useCheckSetting("cyclotron", (setting) => {
    const next = machineFrom(machine, setting);
    setPace(endOf(crossings(next)) > 3 * WHOLE_S ? "whole" : "beat");
    go(next);
    return true;
  });

  const onRun = (on: boolean) => {
    if (on && (done || !startsRunning())) go(machine);
    else setRunning(on);
  };
  const says = done
    ? p(`status.${run.outcome}`, {
        energy: energyText(shown.top_mev, locale),
        radius: lengthText(shown.top_radius_m, locale),
        pushes: formatNumber(shown.top_pushes, 0, locale),
        share: formatNumber(100 * shown.top_share, 1, locale),
      })
    : p("status.running");
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={swings > 0 && !done} onRunningChange={onRun} />
          <RestartButton onClick={() => setSwings(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <CyclotronChoices machine={machine} small={start} pace={pace} onChange={change} onPace={setPace} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <MachineView machine={machine} run={run} swings={swings} steady={pace === "whole"} />
            <figcaption className="text-center text-caption text-muted">
              {p(`captions.${pace}`, { swing: formatNumber(shown.swing_ns, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PushChart run={run} pushes={place(run, swings).pushes} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cyclotron.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <CyclotronSliders machine={machine} onChange={change} />
          <CyclotronTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
