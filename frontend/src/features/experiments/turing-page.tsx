import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { StepForward } from "lucide-react";
import { useFrameLoop } from "@eifi1/ui-kit";
import type { TuringRequest } from "@/shared/types/experiments";
import { WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/turing";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { checkMachine, MACHINES, readCards, type Machine, type MachineName } from "./simulate/turing";
import { SIDE } from "./stage";
import { CardsEditor, MachineControls, machineOf, type Rate } from "./turing-controls";
import { atRest, onward, setOut, type Way } from "./turing-history";
import { MapCard } from "./turing-map";
import { TuringComputed, TuringModel, TuringTrick } from "./turing-sections";
import { TapeView, WayView } from "./turing-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the cards and the tape beforehand, the rule
 *  being changed, how fast it runs, and whether they asked for its end. */
interface Setup {
  machine: Machine;
  line: number;
  rate: Rate;
  asked: boolean;
}

const PREVIEW_RATE = 4;
/** The preview rests this long at the end before it starts over, s. */
const PREVIEW_HOLD_S = 3;

function startOf(start: TuringRequest): Setup {
  const machine = { code: start.code, ones: start.ones };
  checkMachine(machine);
  return { machine, line: 0, rate: 3, asked: false };
}

/** The rate at which a machine of the page is worth watching. */
const rateOf = (code: string): Rate =>
  code === MACHINES.five || code === MACHINES.antihydra ? 10_000_000 : code === MACHINES.four ? 30 : 3;

/** The machine a check case asks for: by its name, and with so many strokes on the tape if it says so. */
function machineFrom(setting: CheckSetting): Machine | null {
  const name = String(setting.machine);
  if (!(name in MACHINES)) return null;
  const machine = machineOf(name as MachineName);
  if (typeof setting.strokes !== "number") return machine;
  return { ...machine, ones: Array.from({ length: setting.strokes }, (_, i) => i) };
}

/**
 * The machine of four rules (`experiments.turing`): a tape of 0 and 1, a head,
 * and cards the reader may change; the machines that run the longest, some
 * that reckon and one of which nobody knows whether it stops; a second card
 * with all 20,736 machines of two cards, from the browser port
 * (`simulate/turing.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults. Nothing is held back: "Does it ever stop?"
 * is a button, and what can be said in general is the trick.
 */
export function TuringPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.turing as TuringRequest | undefined;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="turing"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.turing.at.tape")}</p>
          <p>{t("experiments.turing.at.cards")}</p>
          <p>{t("experiments.turing.at.real")}</p>
        </>
      }
      whatHappens={<TuringModel />}
      computed={<TuringComputed />}
      sweetSpot={<TuringTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TuringCards setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The play and the map, whose machine goes up into the play. */
function TuringCards({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const take = (machine: Machine) => onSetup({ machine, line: 0, rate: rateOf(machine.code), asked: false });
  return (
    <>
      <TuringPlay setup={setup} onSetup={onSetup} onTake={take} />
      <MapCard
        onTake={(code) => {
          take({ code, ones: [] });
          document.getElementById("try-it")?.scrollIntoView?.({ behavior: "smooth", block: "start" });
        }}
      />
    </>
  );
}

/** The longest way of four cards, over and over, for the overview. */
export function TuringPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  if (!defaults.data) return <PreviewPending />;
  return <TuringPlay setup={{ machine: machineOf("four"), line: 0, rate: 3, asked: false }} preview paused={paused} />;
}

/** Which machine this is: its cards and its tape. */
const idOf = (machine: Machine) => `${machine.code} ${machine.ones.join(",")}`;

/** The machine on its way: started, held, set back, a step at a time. Another
 *  machine, or a rule changed, stands at its start; the card round it stays,
 *  and with it the reader's place and focus. */
function useWay(machine: Machine, rate: number, { preview = false, paused = false }: PreviewMode) {
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const id = idOf(machine);
  // Kept, since a machine at its start is a whole empty tape.
  const start = useMemo(() => ({ id: idOf(machine), way: setOut(machine), owed: 0 }), [machine]);
  // `owed`: the part of a step that the time gone by has not yet paid for.
  const [state, setState] = useState<{ id: string; way: Way; owed: number }>(start);
  const { way, owed } = state.id === id ? state : start;
  const resting = atRest(way.walk);
  const active = running && (preview || (state.id === id && !resting));
  useFrameLoop(active, (dt) => {
    if (resting) {
      const waited = owed + dt;
      setState(waited < PREVIEW_HOLD_S ? { id, way, owed: waited } : start);
      return;
    }
    const due = owed + dt * rate;
    const whole = Math.floor(due);
    const next = whole > 0 ? onward(machine, way, whole) : way;
    setState({ id, way: next, owed: atRest(next.walk) ? 0 : due - whole });
  });
  return {
    way,
    resting,
    active,
    /** Run or hold; once stopped, from the start again. */
    run: (on: boolean) => {
      if (on) setState(resting ? start : { id, way, owed });
      setRunning(on);
    },
    back: () => setState(start),
    step: () => {
      setRunning(false);
      setState({ id, way: onward(machine, way, 1), owed: 0 });
    },
  };
}

function TuringPlay({
  setup,
  onSetup,
  onTake,
  preview = false,
  paused = false,
}: {
  setup: Setup;
  onSetup?: (next: Setup) => void;
  onTake?: (machine: Machine) => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const { machine, line, rate, asked } = setup;
  const { way, resting, active, run, back, step } = useWay(machine, preview ? PREVIEW_RATE : rate, {
    preview,
    paused,
  });
  useCheckSetting("turing", (setting) => {
    const wanted = machineFrom(setting);
    if (!wanted || !onTake) return false;
    onTake(wanted);
    return true;
  });
  const cards = readCards(machine.code);
  const fresh = way.walk.steps === 0;
  if (preview || !onSetup || !onTake) return <TapeView walk={way.walk} cards={cards} />;

  const p = (key: string, values?: Record<string, string>) => t(`experiments.turing.play.${key}`, values);
  /** Other cards or another tape: the reader's own machine, at its start, the rule being changed still open. */
  const alter = (then: Machine) => {
    const lines = 2 * then.code.split("_").length;
    onSetup({ ...setup, machine: then, line: Math.min(line, lines - 1), asked: false });
  };
  const turn = (at: number) => {
    const ones = machine.ones.includes(at) ? machine.ones.filter((x) => x !== at) : [...machine.ones, at];
    alter({ ...machine, ones: ones.sort((a, b) => a - b) });
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={active} onRunningChange={run} started={!fresh && !resting} />
          <RestartButton disabled={fresh} onClick={back} />
          <IconAction icon={StepForward} variant="secondary" label={p("step")} disabled={resting} onClick={step} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <TapeView walk={way.walk} cards={cards} onTurn={fresh ? turn : undefined} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <WayView way={way} ones={machine.ones} />
            <figcaption className="text-center text-caption text-muted">{p("way_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MachineControls
            machine={machine}
            walk={way.walk}
            rate={rate}
            asked={asked}
            onMachine={onTake}
            onRate={(next) => onSetup({ ...setup, rate: next })}
            onAsk={() => onSetup({ ...setup, asked: true })}
          />
          <CardsEditor
            machine={machine}
            walk={way.walk}
            line={line}
            onLine={(next) => onSetup({ ...setup, line: next })}
            onCards={(code) => alter({ ...machine, code })}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
