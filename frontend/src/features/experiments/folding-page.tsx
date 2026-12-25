import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FoldingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/folding";
import { ExhibitFrame } from "./exhibit-frame";
import { FoldingComputed, FoldingModel, FoldingTrick } from "./folding-sections";
import { FoldView, FunnelChart, YearsChart, power } from "./folding-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEST,
  COLDEST,
  FEWEST,
  HOTTEST,
  MOST,
  THREADS,
  UNIVERSE_YEARS,
  begin,
  figures,
  flipped,
  isBeads,
  laid,
  placed,
  turned,
  walk,
  type Beads,
  type Cells,
  type FoldingFigures,
  type Setup,
  type Thread,
} from "./simulate/folding";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Steps a second: each one seen, a blur, and fast enough to find a best fold of the long thread in seconds. */
const SPEEDS = [4, 1000, 20_000] as const;
type Speed = (typeof SPEEDS)[number];
/** When it is fast, the drawing shows only every so often how the thread lies, s: every frame another shape would flicker. */
const GLANCE_S = 0.35;
const SEEDS = 2 ** 32;
const THREAD_CHOICES = Object.keys(THREADS).map(Number).filter(isBeads);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  const beads = n("beads");
  return {
    beads: isBeads(beads) ? beads : current.beads,
    temperature: n("temperature"),
    seed: n("seed"),
    residues: n("residues"),
  };
}

/**
 * How a protein finds its shape (`experiments.folding`): a thread of beads that the reader folds by hand or lets fold
 * itself, and how long a real protein would take to try every shape, from the browser port (`simulate/folding.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults. Nothing is held back: a button lays
 * the best fold.
 */
export function FoldingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.folding as FoldingRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="folding"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.folding.at.thread")}</p>
          <p>{t("experiments.folding.at.protein")}</p>
        </>
      }
      whatHappens={<FoldingModel />}
      computed={<FoldingComputed />}
      sweetSpot={<FoldingTrick temperature={setup?.temperature ?? COLDEST} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <FoldingPlay setup={setup} onSetup={setSetup} />
          <TryAll residues={setup.residues} onResidues={(residues) => setSetup({ ...setup, residues })} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The thread folding itself again and again, for the overview. */
export function FoldingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.folding as FoldingRequest | undefined;
  return start ? <FoldingFilm start={start} paused={paused} /> : <PreviewPending />;
}

/** The film's rests, s: on the fold it opens with, and on every one it finds. */
const REST_S = { first: 1.5, found: 4 } as const;

function FoldingFilm({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [run, setRun] = useState(() => {
    const thread = begin(start);
    return { setup: start, thread, seen: laid(start.beads, BEST[start.beads]), age: 0, rest: REST_S.first as number };
  });
  useFrameLoop(running, (dt) => {
    const past = Math.min(dt, 0.05);
    if (run.rest > past) return setRun({ ...run, rest: run.rest - past });
    if (run.thread.first !== null) {
      const setup = { ...run.setup, seed: (run.setup.seed + 1) % SEEDS };
      const thread = begin(setup);
      return setRun({ setup, thread, seen: thread.cells, age: 0, rest: 0 });
    }
    const thread = walk(run.setup, run.thread, Math.round(past * SPEEDS[2]), true);
    const found = thread.first !== null;
    const look = found || run.age + past >= GLANCE_S;
    setRun({
      ...run,
      thread,
      seen: look ? thread.cells : run.seen,
      age: look ? 0 : run.age + past,
      rest: found ? REST_S.found : 0,
    });
  });
  return <FoldView beads={start.beads} cells={run.seen} goal={figures(start).goal} />;
}

/** The play's state: the thread, how the drawing last saw it, and what the reader's last change was. */
interface Play {
  thread: Thread;
  seen: Thread;
  /** Since when the drawing has shown `seen`, s, and what a frame left over of a step. */
  age: number;
  part: number;
  by: "walk" | "hand" | "refused";
}

const fresh = (setup: Setup): Play => {
  const thread = begin(setup);
  return { thread, seen: thread, age: 0, part: 0, by: "walk" };
};

/** The play a frame of `dt` seconds later. */
function onward(setup: Setup, play: Play, dt: number, speed: Speed): Play {
  const due = play.part + Math.min(dt, 0.05) * speed;
  const thread = walk(setup, play.thread, Math.floor(due), play.thread.first === null);
  const age = play.age + dt;
  const look = speed === SPEEDS[0] || age >= GLANCE_S || (play.thread.first === null && thread.first !== null);
  return { thread, seen: look ? thread : play.seen, age: look ? 0 : age, part: due % 1, by: "walk" };
}

/** What the reader is told: how many contacts there are, and whether that is a best fold. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  play: Play,
  shown: FoldingFigures,
  locale: string,
) {
  const n = (v: number) => formatNumber(v, 0, locale);
  const { contacts, first } = play.seen;
  const s = (key: string, o?: Record<string, string>) =>
    t(`experiments.folding.play.status.${key}`, { now: n(contacts), goal: n(shown.goal), ...o });
  if (play.by === "refused") return s("refused");
  if (contacts === shown.goal) return first && play.by === "walk" ? s("found", { steps: n(first) }) : s("best");
  if (first !== null) return s("lost");
  return s(contacts === 0 ? "none" : "some");
}

/** The thread, the speed, and the reader's hand: which bead, and what to do with it. */
function HandControls({
  setup,
  onBeads,
  speed,
  onSpeed,
  bead,
  onBead,
  onHand,
}: {
  setup: Setup;
  onBeads: (beads: Beads) => void;
  speed: Speed;
  onSpeed: (speed: Speed) => void;
  bead: number;
  onBead: (bead: number) => void;
  onHand: (change: (cells: Cells, bead: number) => Cells | null) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.folding.play.${key}`);
  const hands = [
    ["left", (cells: Cells, at: number) => turned(cells, at, 1)],
    ["right", (cells: Cells, at: number) => turned(cells, at, -1)],
    ["flip", flipped],
  ] as const;
  return (
    <div className={`${SIDE.top} space-y-3`}>
      <div className="flex flex-wrap items-end gap-3">
        <ToggleGroup
          label={p("beads")}
          labelPlacement="above"
          size="sm"
          value={String(setup.beads)}
          onChange={(v: string) => onBeads(THREAD_CHOICES.find((n) => String(n) === v) ?? setup.beads)}
          options={THREAD_CHOICES.map((n) => ({ value: String(n), label: formatNumber(n, 0, locale) }))}
        />
        <SpeedToggle
          speeds={SPEEDS}
          value={speed}
          onChange={onSpeed}
          label={p("speed")}
          labelOf={(v) => formatNumber(v, 0, locale)}
        />
      </div>
      <SliderField
        label={p("bead")}
        unit=""
        value={bead + 1}
        min={2}
        max={setup.beads - 1}
        step={1}
        digits={0}
        hint={p("bead_hint")}
        onChange={(v) => onBead(clamp(Math.round(v), 2, setup.beads - 1) - 1)}
      />
      <div className="flex flex-wrap gap-2">
        {hands.map(([key, change]) => (
          <Button key={key} variant="secondary" size="sm" onClick={() => onHand(change)}>
            {p(key)}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** The figures under the controls. */
function FoldingTiles({ thread, shown }: { thread: Thread; shown: FoldingFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.folding.play.${key}`);
  const soFar = thread.steps ? (100 * thread.folded) / thread.steps : null;
  return (
    <Figures
      tiles={[
        { key: "steps", label: p("steps"), value: thread.steps, digits: 0 },
        { key: "blind", label: p("blind"), value: shown.blind, digits: 0 },
        { key: "total", label: p("total"), value: shown.total, digits: 0 },
        { key: "most", label: p("most"), value: shown.best, digits: 0 },
        { key: "so_far", label: p("so_far"), value: soFar, digits: 2, unit: "%" },
        { key: "share", label: p("share"), value: 100 * shown.share, digits: 2, unit: "%" },
      ]}
    />
  );
}

function FoldingPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  const [play, setPlay] = useState<Play>(() => fresh(setup));
  const [speed, setSpeed] = useState<Speed>(SPEEDS[2]);
  const [bead, setBead] = useState(1);
  const shown = figures(setup);

  useFrameLoop(running, (dt) => {
    const next = onward(setup, play, dt, speed);
    if (play.thread.first === null && next.thread.first !== null) setRunning(false);
    setPlay(next);
  });

  const run = (on: boolean) => {
    setPlay({ ...play, seen: play.thread });
    setRunning(on);
  };
  const anew = (next: Setup) => {
    setRunning(false);
    onSetup(next);
    setPlay(fresh(next));
    setBead(clamp(bead, 1, next.beads - 2));
  };
  /** The thread as the reader laid it, or as it was where that cannot be. */
  const lay = (cells: Cells | null) => {
    setRunning(false);
    const thread = cells ? placed(setup, play.thread, cells) : play.thread;
    setPlay({ ...play, thread, seen: thread, by: cells ? "hand" : "refused" });
  };

  // A check case's "Set it up": its thread and temperature, walked as far as the case was.
  useCheckSetting("folding", (setting) => {
    const next = setupFrom(setup, setting);
    anew(next);
    const thread = walk(next, begin(next), settingNumber(setting, "steps", 0), setting.until === "best");
    setPlay({ ...fresh(next), thread, seen: thread });
    return true;
  });

  const p = (key: string) => t(`experiments.folding.play.${key}`);
  const { seen } = play;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={play.thread.steps > 0} />
          <RestartButton labels={{ restart: p("straight") }} onClick={() => anew(setup)} />
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("again")}
            onClick={() => anew({ ...setup, seed: (setup.seed + 1) % SEEDS })}
          />
          <Button variant="secondary" size="sm" onClick={() => lay(laid(setup.beads, BEST[setup.beads]))}>
            {p("best")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <HandControls
          setup={setup}
          onBeads={(beads) => anew({ ...setup, beads })}
          speed={speed}
          onSpeed={setSpeed}
          bead={bead}
          onBead={setBead}
          onHand={(change) => lay(change(play.thread.cells, bead))}
        />
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <FoldView
              beads={setup.beads}
              cells={seen.cells}
              goal={shown.goal}
              chosen={running ? null : bead}
              onPress={(at) => setBead(clamp(at, 1, setup.beads - 2))}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <FunnelChart counts={shown.counts} now={seen.contacts} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.folding.funnel.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("temperature")}
            unit=""
            value={setup.temperature}
            min={COLDEST}
            max={HOTTEST}
            step={0.01}
            digits={2}
            marks={[0.45]}
            hint={p("temperature_hint")}
            onChange={(v) => onSetup({ ...setup, temperature: clamp(v, COLDEST, HOTTEST) })}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, play, shown, locale)}
          </p>
          <FoldingTiles thread={play.thread} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** A real protein's shapes, tried one after the other: how long that would take. */
function TryAll({ residues, onResidues }: { residues: number; onResidues: (residues: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const a = (key: string, o?: Record<string, string>) => t(`experiments.folding.all.${key}`, o);
  const shown = figures({ beads: 4, temperature: 1, seed: 0, residues });
  const age = Math.log10(UNIVERSE_YEARS);
  return (
    <WidgetCard title={a("title")} hint={a("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <YearsChart residues={residues} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.folding.years.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={a("residues")}
            unit=""
            value={residues}
            min={FEWEST}
            max={MOST}
            step={1}
            digits={0}
            marks={[shown.outlasts, 100]}
            hint={a("residues_hint")}
            onChange={(v) => onResidues(clamp(Math.round(v), FEWEST, MOST))}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {a(residues >= shown.outlasts ? "longer" : "shorter", {
              n: formatNumber(residues, 0, locale),
              shapes: power(shown.log_shapes, locale),
              years: power(shown.log_years, locale),
              age: power(age, locale),
            })}
          </p>
        </div>
      </div>
    </WidgetCard>
  );
}
