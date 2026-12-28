import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { VinegareggRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/vinegaregg";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CHANGES,
  figures,
  HOURS,
  percentLeft,
  SHELL,
  STRENGTH,
  VINEGAR,
  type Change,
  type EggshellFigures,
  type Setup,
} from "./simulate/vinegaregg";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VinegareggComputed, VinegareggModel, VinegareggTrick } from "./vinegaregg-sections";
import { EggView, ShellChart } from "./vinegaregg-views";

/** How many hours pass in a second: the five days in fifteen. */
const HOURS_A_SECOND = 8;
/** The preview's hours: from a whole shell to an egg in its skin. */
const PREVIEW = { from: 6, to: 90 } as const;
/** The widest numbers of the sentences that run with the clock. */
const ROOM: Room = {
  at: "experiments.vinegaregg.play.status",
  widest: {
    works: { hours: "000", left: "000", gas: "0.00" },
    short: { hours: "000", left: "000" },
    spent: { left: "00" },
  },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "vinegar_ml" | "strength" | "shell_g" | "hours") => settingNumber(setting, key, current[key]);
  return {
    vinegar_ml: n("vinegar_ml"),
    strength: n("strength"),
    shell_g: n("shell_g"),
    change: CHANGES.find((name) => name === setting.change) ?? current.change,
    hours: n("hours"),
  };
}

/**
 * The egg without a shell (`experiments.vinegaregg`): vinegar takes an eggshell apart into gas and a dissolved salt, if there is enough of it, from
 * the browser port (`simulate/vinegaregg.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function VinegareggPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vinegaregg as VinegareggRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="vinegaregg"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.vinegaregg.at.egg")}</p>
          <p>{t("experiments.vinegaregg.at.page")}</p>
        </>
      }
      whatHappens={<VinegareggModel />}
      computed={<VinegareggComputed />}
      sweetSpot={<VinegareggTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VinegareggPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The shell goes and the balloon fills, again and again, for the overview. */
export function VinegareggPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vinegaregg as VinegareggRequest | undefined;
  return start ? (
    <VinegareggPlay start={{ ...start, hours: PREVIEW.from }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** Which of the page's sentences fits the glass just now. */
function phaseOf(hours: number, shown: EggshellFigures): string {
  if (shown.done_h !== null && hours >= shown.done_h) return "gone";
  if (hours < 1) return shown.done_h === null ? "start_short" : "start";
  if (shown.done_h !== null) return "works";
  // Within one and a half hundredths of what stays for good, the acid has done nearly all it can.
  return shown.now.left - shown.stays < 0.015 ? "spent" : "short";
}

/** What is left of the shell and what comes of it. */
function useStatus(setup: Setup, shown: EggshellFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const words: Record<string, string> = {
    // Whole hours that have passed, so that the sentence never runs ahead of the egg.
    hours: n(Math.floor(setup.hours)),
    left: n(percentLeft(shown.now.left)),
    gas: n(shown.now.gas_l, 2),
    salt: n(shown.now.salt_g, 1),
    done: n(shown.done_h ?? 0, 1),
    stays: n(percentLeft(shown.stays)),
  };
  return t(`experiments.vinegaregg.play.status.${phaseOf(setup.hours, shown)}`, words);
}

type Edit = (next: Partial<Setup>) => void;

/** The hours, the vinegar, its strength and the shell. */
function Controls({
  setup,
  onHold,
  onHours,
  onEdit,
}: {
  setup: Setup;
  /** A number that runs with the clock is about to be set by hand: the clock stops, or its next picture would overwrite what is typed. */
  onHold: () => void;
  onHours: (hours: number) => void;
  onEdit: Edit;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vinegaregg.play.${key}`);
  return (
    <>
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("hours")}
          unit="h"
          value={setup.hours}
          min={HOURS[0]}
          max={HOURS[1]}
          step={1}
          digits={0}
          onChange={(v) => onHours(clamp(v, HOURS))}
        />
      </div>
      <SliderField
        label={p("vinegar")}
        unit="mL"
        value={setup.vinegar_ml}
        min={VINEGAR[0]}
        max={VINEGAR[1]}
        step={5}
        digits={0}
        hint={p("vinegar_hint")}
        onChange={(v) => onEdit({ vinegar_ml: clamp(v, VINEGAR) })}
      />
      <SliderField
        label={p("strength")}
        unit="g/100 mL"
        value={setup.strength}
        min={STRENGTH[0]}
        max={STRENGTH[1]}
        step={0.1}
        digits={1}
        marks={[5]}
        hint={p("strength_hint")}
        onChange={(v) => onEdit({ strength: clamp(v, STRENGTH) })}
      />
      <SliderField
        label={p("shell")}
        unit="g"
        value={setup.shell_g}
        min={SHELL[0]}
        max={SHELL[1]}
        step={0.1}
        digits={1}
        marks={[6]}
        hint={p("shell_hint")}
        onChange={(v) => onEdit({ shell_g: clamp(v, SHELL) })}
      />
    </>
  );
}

/** What the shell needs and what the glass holds, and what has become of the shell so far. */
function EggTiles({ shown }: { shown: EggshellFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.vinegaregg.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "need", label: w("tiles.need"), value: shown.need_ml, digits: 0, unit: "mL" },
        { key: "takes", label: w("tiles.takes"), value: shown.takes_g, digits: 1, unit: "g" },
        {
          key: "done",
          label: w("tiles.done"),
          value: shown.done_h,
          digits: 1,
          unit: "h",
          note: shown.done_h === null ? w("never") : undefined,
        },
        { key: "chalk", label: w("tiles.chalk"), value: shown.now.chalk_g, digits: 1, unit: "g" },
        { key: "gas", label: w("tiles.gas"), value: shown.now.gas_l, digits: 2, unit: "L" },
        { key: "salt", label: w("tiles.salt"), value: shown.now.salt_g, digits: 1, unit: "g" },
        { key: "calcium", label: w("tiles.calcium"), value: shown.now.calcium_g, digits: 2, unit: "g" },
      ]}
    />
  );
}

function VinegareggPlay({ start, preview = false, paused = false }: { start: VinegareggRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The egg waits until the reader starts it: where its shell goes is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = setup.hours + dt * HOURS_A_SECOND;
    if (preview) {
      setSetup({ ...setup, hours: next > PREVIEW.to ? PREVIEW.from : next });
      return;
    }
    // A hair short of the end is the end.
    const over = next > HOURS[1] - 1e-6;
    setSetup({ ...setup, hours: over ? HOURS[1] : next });
    if (over) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. */
  const run = (on: boolean) => {
    if (on && setup.hours >= HOURS[1]) setSetup({ ...setup, hours: 0 });
    setRunning(on);
  };
  /** Hours set by hand stop the clock, or the next frame would overwrite them. */
  const setHours = (hours: number) => {
    setRunning(false);
    setSetup({ ...setup, hours });
  };

  // A check case's "Set it up": its glass, at rest.
  useCheckSetting("vinegaregg", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <EggView setup={setup} now={shown.now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.vinegaregg.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.hours > 0} onRunningChange={run} />
          <RestartButton onClick={() => setSetup({ ...setup, hours: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("change")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.change}
            onChange={(change: Change) => setSetup({ ...setup, change })}
            options={CHANGES.map((name) => ({ value: name, label: p(`changes.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <ShellChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls
            setup={setup}
            onHold={() => setRunning(false)}
            onHours={setHours}
            onEdit={(next) => setSetup({ ...setup, ...next })}
          />
          <EggTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
