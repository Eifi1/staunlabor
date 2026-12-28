import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DriftRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { DriftComputed, DriftModel, DriftTrick } from "./drift-sections";
import { BothView, FliesView, PathsView, ShelfView } from "./drift-views";
import { CHECKS } from "./checks/drift";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BOTTLES,
  MOST_ANIMALS,
  MOST_GENERATIONS,
  begin,
  breed,
  copiesOf,
  figures,
  isOver,
  outlook,
  startOf,
  tally,
  type Outlook,
  type Run,
} from "./simulate/drift";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.drift",
  widest: {
    "shelf.generation": { g: "000" },
    "play.status.running": { g: "000", lost: "00", taken: "00", both: "000" },
  },
};

/** Generations a second. */
const SPEEDS = [2, 10, 50] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's bottles run forty generations, then others begin. */
const PREVIEW = { speed: 2, generations: 40 } as const;
/** How many generations the charts show: the first of these that holds the run. */
const SPANS = [20, 50, 100, 200, 500, 1000, MOST_GENERATIONS] as const;
const SEEDS = 2 ** 32;

/** The bottles of the page: the run, and the part of a generation the clock is into the next. */
interface Brood {
  run: Run;
  due: number;
}

const fresh = (setup: DriftRequest): Brood => ({ run: begin(setup, setup.seed), due: 0 });

/** The brood gone on by `dt` seconds at `speed` generations a second. */
function goOn(setup: DriftRequest, brood: Brood, dt: number, speed: number): Brood {
  const due = brood.due + dt * speed;
  const whole = Math.floor(due);
  return whole === 0 ? { ...brood, due } : { run: breed(setup, brood.run, whole), due: due - whole };
}

/** The bottles a check case asks for, over the reader's. */
function setupFrom(current: DriftRequest, setting: CheckSetting): DriftRequest {
  const n = (key: keyof DriftRequest) => settingNumber(setting, key, current[key]);
  return { animals: n("animals"), share: n("share"), seed: n("seed") };
}

/**
 * Chance in heredity (`experiments.drift`): Buri's 107 bottles of fruit flies of
 * 1956, whose eye-colour variant neither helps nor harms and is lost or takes
 * over all the same; the flies of a bottle, the share at the start and the dice
 * are the reader's. From the browser port (`simulate/drift.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DriftPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.drift as DriftRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="drift"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.drift.at.flies")}</p>
          <p>{t("experiments.drift.at.play")}</p>
          <p>{t("experiments.drift.at.end")}</p>
        </>
      }
      whatHappens={<DriftModel />}
      computed={<DriftComputed />}
      sweetSpot={<DriftTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DriftPlay buri={start} />
      )}
    </ExhibitFrame>
  );
}

/** Buri's shelf, generation by generation, for the overview. */
export function DriftPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.drift as DriftRequest | undefined;
  return start ? <DriftPlay buri={start} preview paused={paused} /> : <PreviewPending />;
}

/** The two sliders, the status and the figures, beside the views. */
function DriftControls({
  setup,
  onSetup,
  run,
  model,
}: {
  setup: DriftRequest;
  onSetup: (next: DriftRequest) => void;
  run: Run;
  model: Outlook;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.drift.play.${key}`, o);
  const n = (v: number) => formatNumber(v, 0, locale);
  const { animals, share } = setup;
  const shown = useMemo(() => figures({ animals, share }), [animals, share]);
  const generation = run.history.length - 1;
  const now = tally(setup, run.history[generation]);
  const counted = { g: n(generation), lost: n(now.lost), taken: n(now.taken), both: n(now.both) };
  const status = () => {
    if (generation === 0) return p("status.start", { k: n(startOf(setup)), m: n(copiesOf(setup)) });
    if (now.both === 0) return p("status.done", counted);
    return p(generation >= MOST_GENERATIONS ? "status.capped" : "status.running", counted);
  };
  const unit = p("generations");
  return (
    <>
      <SliderField
        label={p("animals")}
        unit=""
        value={animals}
        min={2}
        max={MOST_ANIMALS}
        step={1}
        digits={0}
        log
        marks={[9, 16]}
        hint={p("animals_hint")}
        onChange={(v) => onSetup({ ...setup, animals: Math.min(MOST_ANIMALS, Math.max(2, Math.round(v))) })}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={Math.round(100 * share)}
        min={1}
        max={99}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("share_hint")}
        onChange={(v) => onSetup({ ...setup, share: Math.min(99, Math.max(1, v)) / 100 })}
      />
      <StatusLine room={ROOM}>{status()}</StatusLine>
      <Figures
        tiles={[
          { key: "takes_over", label: p("takes_over_tile"), value: 100 * shown.takes_over, digits: 1, unit: "%" },
          { key: "decided", label: p("decided_tile"), value: shown.decided, digits: 1, unit },
          { key: "taken", label: p("decided_taken_tile"), value: shown.decided_taken, digits: 1, unit },
          { key: "lost", label: p("decided_lost_tile"), value: shown.decided_lost, digits: 1, unit },
          { key: "both", label: p("both_tile"), value: BOTTLES * model.both[generation], digits: 1 },
          { key: "mixed", label: p("mixed_tile"), value: 100 * now.mixed, digits: 1, unit: "%" },
          { key: "kept", label: p("kept_tile"), value: 100 * (1 - shown.kept), digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

function DriftPlay({ buri, preview = false, paused = false }: { buri: DriftRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState(buri);
  const [brood, setBrood] = useState(() => fresh(buri));
  const [speed, setSpeed] = useState<Speed>(2);
  const { run } = brood;
  const over = isOver(setup, run);

  /** Other bottles or other dice: from generation 0 again, running on if it ran. */
  const change = (next: DriftRequest) => {
    setSetup(next);
    setBrood(fresh(next));
  };

  useFrameLoop(running, (dt) => {
    if (preview && run.history.length > PREVIEW.generations) {
      change({ ...setup, seed: (setup.seed + 1) % SEEDS });
      return;
    }
    const next = goOn(setup, brood, dt, preview ? PREVIEW.speed : speed);
    setBrood(next);
    if (!preview && isOver(setup, next.run)) setRunning(false);
  });

  // A check case's "Set it up": its bottles, stopped at the generation the case reads.
  useCheckSetting("drift", (setting) => {
    if (preview) return false;
    const next = setupFrom(setup, setting);
    setSetup(next);
    setBrood({ run: breed(next, fresh(next).run, settingNumber(setting, "generation", 0)), due: 0 });
    setRunning(false);
    return true;
  });

  const generation = run.history.length - 1;
  const span = SPANS.find((s) => s >= generation) ?? MOST_GENERATIONS;
  const { animals, share } = setup;
  const model = useMemo(() => outlook({ animals, share }, preview ? 0 : span), [animals, share, span, preview]);

  const shelf = <ShelfView p={setup} run={run} />;
  if (preview) return shelf;

  const p = (key: string) => t(`experiments.drift.play.${key}`);
  /** Run from generation 0 again where all is over. */
  const go = (on: boolean) => {
    if (on && over) setBrood(fresh(setup));
    setRunning(on);
  };
  const toEnd = () => {
    setRunning(false);
    setBrood({ run: breed(setup, run, MOST_GENERATIONS), due: 0 });
  };
  const figure = (view: ReactNode, caption: string) => (
    <figure className="space-y-1">
      {view}
      <figcaption className="text-center text-caption text-muted">{p(caption)}</figcaption>
    </figure>
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={generation > 0} />
          <RestartButton onClick={() => setBrood(fresh(setup))} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("again")}
            onClick={() => change({ ...setup, seed: (setup.seed + 1) % SEEDS })}
          />
          <Button variant="secondary" size="sm" onClick={() => change(buri)}>
            {p("as_buri")}
          </Button>
          <Button variant="secondary" size="sm" disabled={over} onClick={toEnd}>
            {p("to_end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            label={p("speed")}
            labelOf={(s) => String(s)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          {figure(shelf, "caption_shelf")}
          {figure(<FliesView p={setup} run={run} />, "caption_flies")}
          {figure(<PathsView p={setup} run={run} span={span} />, "caption_paths")}
          {figure(<BothView p={setup} run={run} span={span} model={model} />, "caption_both")}
        </div>
        <div className={SIDE.column}>
          <DriftControls setup={setup} onSetup={change} run={run} model={model} />
        </div>
      </div>
    </WidgetCard>
  );
}
