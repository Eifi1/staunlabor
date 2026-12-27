import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OrbitalsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/orbitals";
import { ExhibitFrame } from "./exhibit-frame";
import { OrbitalsComputed, OrbitalsModel, OrbitalsTrick } from "./orbitals-sections";
import { BARS, CloudView, countSliced, DistanceChart, halfPm, type Batches } from "./orbitals-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, look, MOST_LOOKS, MOST_N, type OrbitalFigures, type State } from "./simulate/orbitals";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.orbitals.play.status",
  widest: {
    many: { n: "00'000" },
  },
};

/** The page opens with so many looks: that they lie anywhere is the first thing to see. */
const FEW = 10;
const COUNTS = [10, 100, 1000, MOST_LOOKS];
/** From so many looks on the page says which shape they make. */
const SHAPE_FROM = 300;
/** Looks a second: a few at first, each seen to come, then more by so much a second for
 *  each one there, up to a most, so ten thousand stand there in some fifteen seconds. */
const RATE = { first: 2.5, growth: 0.55, most: 3000 } as const;
/** The preview's state has lobes and a ring; it starts with so many looks and rests on the last, in seconds. */
const PREVIEW = { state: { n: 3, l: 2, m: 0 }, from: 600, rest: 2.5 } as const;
/** From the side, a little from above: a ring is seen to be one. */
const TILT = 20;
/** From so many degrees on one looks along the axis rather than across it. */
const ABOVE = 60;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const upTo = (most: number, from = 0) => Array.from({ length: most - from + 1 }, (_, i) => from + i);

/** One cloud: from which chance number on, its looks, and what is counted of them. */
interface Run {
  first: number;
  count: number;
  batches: Batches;
  /** The looks by their distance, those nearer than Bohr's circle, and all distances added up, pm. */
  hits: readonly number[];
  inside: number;
  sum: number;
  /** The part of a look still to come, and how long the preview has rested. */
  due: number;
  rested: number;
}

const blank = (first: number): Run => ({
  ...{ first, count: 0, batches: [], hits: Array.from({ length: BARS }, () => 0) },
  ...{ inside: 0, sum: 0, due: 0, rested: 0 },
});

/** `more` looks added to the cloud. */
function add(run: Run, state: State, bohrPm: number, seed: number, more: number): Run {
  if (more <= 0) return run;
  const found = look(state, seed, run.first + run.count, more);
  const hits = [...run.hits];
  let { inside, sum } = run;
  for (let i = 0; i < found.length; i += 3) {
    const r = Math.hypot(found[i], found[i + 1], found[i + 2]);
    const bar = Math.floor((r / halfPm(state.n)) * BARS);
    if (bar < BARS) hits[bar] += 1;
    if (r < bohrPm) inside += 1;
    sum += r;
  }
  return { ...run, count: run.count + more, batches: [...run.batches, found], hits, inside, sum };
}

const expose = (state: State, seed: number, first: number, count: number): Run =>
  add(blank(first), state, figures(state).bohr_pm, seed, count);

const stateOf = ({ n, l, m }: OrbitalsRequest): State => ({ n, l, m });

/** The state as asked for, its shape and turning kept as far as the step allows them. */
function allowed(n: number, l: number, m: number): State {
  const shape = Math.min(l, n - 1);
  return { n, l: shape, m: Math.min(m, shape) };
}

const stateFrom = (state: State, setting: CheckSetting): State =>
  allowed(settingNumber(setting, "n", state.n), settingNumber(setting, "l", state.l), settingNumber(setting, "m", 0));

/**
 * Where is the electron? (`experiments.orbitals`): hydrogen's electron looked for again
 * and again, each look a dot, and the clouds they make, from the browser port
 * (`simulate/orbitals.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults. The cloud never turns by itself: dots that move would look like
 * an electron on its way, and there is no way in the theory.
 */
export function OrbitalsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.orbitals as OrbitalsRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="orbitals"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.orbitals.at.look")}</p>
          <p>{t("experiments.orbitals.at.play")}</p>
          <p>{t("experiments.orbitals.at.real")}</p>
        </>
      }
      whatHappens={<OrbitalsModel />}
      computed={<OrbitalsComputed />}
      sweetSpot={<OrbitalsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OrbitalsPlay start={stateOf(start)} seed={start.seed} />
      )}
    </ExhibitFrame>
  );
}

/** The cloud with its lobes and its ring growing, again and again, for the overview. */
export function OrbitalsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.orbitals as OrbitalsRequest | undefined;
  if (!start) return <PreviewPending />;
  return <OrbitalsPlay start={PREVIEW.state} seed={start.seed} preview paused={paused} />;
}

/** How the cloud is looked at: from how far above, degrees, and whether cut open. */
interface View {
  tilt: number;
  slice: boolean;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** Which words name the state's shape. */
function shapeOf({ l, m }: State): string {
  if (l === 0) return "ball";
  if (m === 0) return ["dumbbell", "lobes_ring", "lobes_rings"][l - 1];
  return ["ring", "two_rings", "three_rings"][l - m];
}

/** What the picture does to the shape: from above its parts lie on each other, a slice cuts each ring twice. */
function seenAs({ l, m }: State, { tilt, slice }: View): string | null {
  if (slice) return m > 0 || l > 1 ? "cut" : null;
  return l > m && tilt >= ABOVE ? "above" : null;
}

/** What the reader is told: how often was looked, the shape once it is there, the shells left empty. */
function statusOf(s: Say, state: State, shown: OrbitalFigures, count: number, view: View, locale: string) {
  if (count === 0) return s("none");
  const many = count === 1 ? s("single") : s("many", { n: formatNumber(count, 0, locale) });
  if (count < SHAPE_FROM) return `${many} ${s("few")}`;
  const said = [many, s(shapeOf(state))];
  const seen = seenAs(state, view);
  if (seen) said.push(s(seen));
  if (shown.empty_pm.length === 0) return said.join(" ");
  const pm = shown.empty_pm.map((r) => formatNumber(r, 0, locale));
  const all = new Intl.ListFormat(locale).format(pm);
  said.push(pm.length === 1 ? s("shell", { pm: all }) : s("shells", { n: String(pm.length), pm: all }));
  if (!view.slice) said.push(s("see_slice"));
  return said.join(" ");
}

/** The three whole numbers of the state, and how often to look, above the views. */
function OrbitalsChoices({
  state,
  onState,
  onCount,
}: {
  state: State;
  onState: (next: State) => void;
  onCount: (count: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.orbitals.play.${key}`, o);
  const letters = ["s", "p", "d", "f"];
  const choices = [
    {
      ...{ key: "step", value: state.n, options: upTo(MOST_N, 1), label: String },
      set: (n: number) => allowed(n, state.l, state.m),
    },
    {
      ...{ key: "shape", value: state.l, options: upTo(state.n - 1), label: (l: number) => `${l} (${letters[l]})` },
      set: (l: number) => allowed(state.n, l, state.m),
    },
    {
      ...{ key: "turning", value: state.m, options: upTo(state.l), label: String },
      set: (m: number) => allowed(state.n, state.l, m),
    },
  ];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {choices.map(({ key, value, options, label, set }) => (
          <ToggleGroup
            key={key}
            label={p(key)}
            labelPlacement="above"
            size="sm"
            value={String(value)}
            onChange={(next: string) => onState(set(Number(next)))}
            options={options.map((option) => ({ value: String(option), label: label(option) }))}
          />
        ))}
      </div>
      <p className="text-caption text-muted">{p("state_note")}</p>
      <div role="group" aria-label={p("counts")} className="space-y-1">
        <p className="text-sm text-muted">{p("counts")}</p>
        <div className="flex flex-wrap gap-2">
          {COUNTS.map((count) => {
            const n = formatNumber(count, 0, locale);
            return (
              <Button
                key={count}
                variant="secondary"
                size="sm"
                aria-label={p("count", { n })}
                onClick={() => onCount(count)}
              >
                {n}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** The whole cloud or a slice, from where one looks, what is seen and the figures. */
function OrbitalsControls({
  state,
  view,
  onView,
  shown,
  run,
}: {
  state: State;
  view: View;
  onView: (next: View) => void;
  shown: OrbitalFigures;
  run: Run;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.orbitals.play.${key}`, o);
  const pm = (value: number) => formatNumber(value, 1, locale);
  const seen = run.count > 0;
  return (
    <>
      <ToggleGroup
        label={p("view")}
        labelPlacement="above"
        size="sm"
        value={view.slice ? "slice" : "whole"}
        onChange={(next: "whole" | "slice") => onView({ ...view, slice: next === "slice" })}
        options={[
          { value: "whole", label: p("whole") },
          { value: "slice", label: p("slice") },
        ]}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={view.slice ? 0 : view.tilt}
        min={0}
        max={90}
        step={5}
        digits={0}
        disabled={view.slice}
        hint={p("tilt_hint")}
        onChange={(v) => onView({ ...view, tilt: Math.round(clamp(v, 0, 90)) })}
      />
      <StatusLine room={ROOM}>
        {statusOf((key, o) => p(`status.${key}`, o), state, shown, run.count, view, locale)}
      </StatusLine>
      <Figures
        tiles={[
          {
            ...{ key: "inside", label: p("inside_tile"), value: seen ? (100 * run.inside) / run.count : null },
            ...{ digits: 0, unit: "%", note: p("inside_note", { n: formatNumber(100 * shown.inside, 0, locale) }) },
          },
          {
            ...{ key: "mean", label: p("mean_tile"), value: seen ? run.sum / run.count : null },
            ...{ digits: 1, unit: "pm", note: p("mean_note", { n: pm(shown.mean_pm) }) },
          },
          {
            ...{ key: "likeliest", label: p("likeliest_tile"), value: shown.likeliest_pm },
            ...{ digits: 1, unit: "pm", note: p("theory") },
          },
          {
            ...{ key: "ninety", label: p("ninety_tile"), value: shown.ninety_pm },
            ...{ digits: 0, unit: "pm", note: p("theory") },
          },
          { key: "bohr", label: p("bohr_tile"), value: shown.bohr_pm, digits: 1, unit: "pm" },
          { key: "energy", label: p("energy_tile"), value: -shown.energy_ev, digits: 2, unit: "eV" },
        ]}
      />
    </>
  );
}

/** The state, its looks, and the clock that adds more of them. */
function useCloud(start: State, seed: number, { preview = false, paused = false }: PreviewMode) {
  const { running, setRunning } = useRunning({ preview, paused });
  const [state, setState] = useState(start);
  const [run, setRun] = useState(() => expose(start, seed, 0, preview ? PREVIEW.from : FEW));
  const shown = useMemo(() => figures(state), [state]);
  const full = run.count >= MOST_LOOKS;

  useFrameLoop(running && (preview || !full), (dt) => {
    if (full) {
      const rested = run.rested + dt;
      setRun(rested > PREVIEW.rest ? expose(state, seed, 0, PREVIEW.from) : { ...run, rested });
      return;
    }
    const due = run.due + dt * clamp(RATE.growth * run.count, RATE.first, RATE.most);
    const more = Math.min(Math.floor(due), MOST_LOOKS - run.count);
    setRun({ ...add(run, state, shown.bohr_pm, seed, more), due: due - Math.floor(due) });
  });

  return {
    ...{ running, setRunning, state, run, shown, full },
    /** Another state: as many looks at it as there were. */
    change: (next: State, count = run.count, first = run.first) => {
      setState(next);
      setRun(expose(next, seed, first, count));
    },
    /** No look yet, the next ones new. */
    again: () => setRun(blank(run.first + run.count)),
    more: (count: number) => setRun(add(run, state, shown.bohr_pm, seed, Math.min(count, MOST_LOOKS - run.count))),
  };
}

function OrbitalsPlay({ start, seed, preview, paused }: { start: State; seed: number } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const cloud = useCloud(start, seed, { preview, paused });
  const { running, setRunning, state, run, shown, full } = cloud;
  const [view, setView] = useState<View>({ tilt: TILT, slice: false });

  // A check case's "Set it up": its state, with the ten thousand looks its numbers are counted from.
  useCheckSetting("orbitals", (setting) => {
    if (preview) return false;
    setRunning(false);
    cloud.change(stateFrom(state, setting), MOST_LOOKS, 0);
    return true;
  });

  const picture = <CloudView state={state} batches={run.batches} tilt={view.tilt} slice={view.slice} />;
  if (preview) return picture;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.orbitals.play.${key}`, o);
  const n = (value: number) => formatNumber(value, 0, locale);
  const sliced = view.slice ? p("caption_slice", { n: n(countSliced(run.batches, state.n)), all: n(run.count) }) : "";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint", { full: n(MOST_LOOKS) })}
      actions={
        <>
          <RunPauseButton
            running={running && !full}
            onRunningChange={(next) => {
              if (next && full) cloud.again();
              setRunning(next);
            }}
            started={run.count > 0 && !full}
          />
          <RestartButton onClick={cloud.again} onRunningChange={setRunning} />
          <Button size="sm" aria-label={p("one")} disabled={full} onClick={() => cloud.more(1)}>
            +{n(1)}
          </Button>
          <Button size="sm" aria-label={p("hundred")} disabled={full} onClick={() => cloud.more(100)}>
            +{n(100)}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <OrbitalsChoices
            state={state}
            onState={(next) => cloud.change(next)}
            onCount={(count) => {
              setRunning(false);
              cloud.change(state, count);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {picture}
            <figcaption className="text-center text-caption text-muted">
              {`${sliced} ${p("caption")}`.trim()}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <DistanceChart state={state} hits={run.hits} count={run.count} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <OrbitalsControls state={state} view={view} onView={setView} shown={shown} run={run} />
        </div>
      </div>
    </WidgetCard>
  );
}
