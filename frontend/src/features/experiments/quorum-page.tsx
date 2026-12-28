import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { QuorumRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/quorum";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { QuorumComputed, QuorumModel, QuorumTrick } from "./quorum-sections";
import { CubeView, SwitchChart } from "./quorum-views";
import {
  advance,
  begin,
  CELLS,
  FEEDBACK,
  figures,
  HOURS,
  LOSS_H,
  type QuorumFigures,
  type Setup,
  type State,
} from "./simulate/quorum";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Fast motion: so many hours a second. */
const HOURS_PER_S = 1;
/** The preview begins with a few and starts over once the full light has stood a while, h. */
const PREVIEW = { from_h: 5, until_h: 15 } as const;
/** Below this much of the full light, %, the page calls it dark; from this much on it glows. */
const DARK_PCT = 10;
const BRIGHT_PCT = 50;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * Bacteria that wait for company (`experiments.quorum`): glowing bacteria in a small cube of water, whose signal piles up until all of them light
 * up, from the browser port (`simulate/quorum.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function QuorumPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.quorum as QuorumRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="quorum"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.quorum.at.see")}</p>
          <p>{t("experiments.quorum.at.set")}</p>
        </>
      }
      whatHappens={<QuorumModel />}
      computed={<QuorumComputed />}
      sweetSpot={<QuorumTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <QuorumPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A few bacteria multiply until all of them light up, over and over, for the overview. */
export function QuorumPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.quorum as QuorumRequest | undefined;
  return start ? <QuorumLoop start={start} paused={paused} /> : <PreviewPending />;
}

function QuorumLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const first = () => advance(start, begin(start), PREVIEW.from_h);
  const [state, setState] = useState<State>(first);
  useFrameLoop(running, (dt) => {
    setState(state.hours >= PREVIEW.until_h ? first() : advance(start, state, dt * HOURS_PER_S));
  });
  return <CubeView state={state} shown={figures(start, state)} />;
}

/** The cube in time: Run lets the hours go by, up to the run's end; the reader changes water, number and amplification under way. */
function useCube(start: Setup) {
  const [setup, setSetup] = useState<Setup>(start);
  const [state, setState] = useState<State>(() => begin(start));
  const { running, setRunning } = useRunning({ initially: false });
  const over = state.hours >= HOURS[1] - 1e-9;
  useFrameLoop(running, (dt) => {
    const next = advance(setup, state, Math.min(dt * HOURS_PER_S, Math.max(0, HOURS[1] - state.hours)));
    setState(next);
    if (next.hours >= HOURS[1] - 1e-9) setRunning(false);
  });
  const restart = () => setState(begin({ ...setup, cells: start.cells }));
  return {
    setup,
    state,
    running,
    setRunning,
    restart,
    run: (on: boolean) => {
      if (on && over) restart();
      setRunning(on);
    },
    hold: () => setRunning(false),
    change: (next: Partial<Setup>) => setSetup({ ...setup, ...next }),
    count: (cells: number) => setState({ ...state, cells: clamp(cells, CELLS) }),
    /** The number stays as it is, and the signal has come to rest. */
    settle: (signal_nm: number) => {
      setRunning(false);
      setSetup({ ...setup, grows: false });
      setState({ hours: 0, cells: state.cells, signal_nm });
    },
    /** A whole setting, `hours` on. */
    place: (next: Setup, signal_nm: number, hours: number) => {
      setRunning(false);
      setSetup(next);
      setState(advance(next, { hours: 0, cells: next.cells, signal_nm }, clamp(hours, HOURS)));
    },
  };
}

type Cube = ReturnType<typeof useCube>;

function QuorumControls({ cube, shown }: { cube: Cube; shown: QuorumFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.quorum.play.${key}`);
  const { setup, state, change, count, hold, settle } = cube;
  const { rest_nm } = shown;
  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <ToggleGroup
          label={p("number")}
          labelPlacement="above"
          size="sm"
          value={setup.grows ? "grow" : "stay"}
          onChange={(value: "grow" | "stay") => change({ grows: value === "grow" })}
          options={[
            { value: "grow", label: p("grow") },
            { value: "stay", label: p("stay") },
          ]}
        />
        <Button
          size="sm"
          variant="secondary"
          disabled={rest_nm === null}
          onClick={() => {
            if (rest_nm !== null) settle(rest_nm);
          }}
        >
          {p("settle")}
        </Button>
      </div>
      {/* The run moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocusCapture={hold}>
        <SliderField
          label={p("cells")}
          unit=""
          value={state.cells}
          min={CELLS[0]}
          max={CELLS[1]}
          step={0.1}
          digits={1}
          log
          hint={p("cells_hint")}
          onChange={count}
        />
      </div>
      <SliderField
        label={p("loss")}
        unit="1/h"
        value={setup.loss_h}
        min={LOSS_H[0]}
        max={LOSS_H[1]}
        step={0.01}
        digits={2}
        hint={p("loss_hint")}
        onChange={(v) => change({ loss_h: clamp(v, LOSS_H) })}
      />
      <SliderField
        label={p("feedback")}
        unit=""
        value={setup.feedback}
        min={FEEDBACK[0]}
        max={FEEDBACK[1]}
        step={0.1}
        digits={1}
        hint={p("feedback_hint")}
        onChange={(v) => change({ feedback: clamp(v, FEEDBACK) })}
      />
    </>
  );
}

/** What will become of the light if the number stays, said while the cube stands: the sentence's key, or none where nothing will change. */
function outlook(setup: Setup, state: State, shown: QuorumFigures): string | null {
  const { light_pct, rest_pct, on_cells, off_cells } = shown;
  if (setup.loss_h === 0 || rest_pct === null) return "closed";
  if (rest_pct >= BRIGHT_PCT && light_pct < BRIGHT_PCT) return "will_light";
  if (rest_pct < BRIGHT_PCT && light_pct >= BRIGHT_PCT) return "will_dark";
  if (on_cells === null || off_cells === null) return null;
  return state.cells > off_cells && state.cells < on_cells ? "either" : null;
}

function QuorumStatus({ cube, shown }: { cube: Cube; shown: QuorumFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { setup, state, running } = cube;
  const n = (value: number) => formatNumber(value, 1, locale);
  const now = shown.light_pct < DARK_PCT ? "dark" : shown.light_pct < BRIGHT_PCT ? "dim" : "bright";
  const next = running ? null : outlook(setup, state, shown);
  const widest = { cells: n(CELLS[1]), signal: n(1777.8), light: n(100) };
  const says = (key: string, values?: Record<string, string>) => t(`experiments.quorum.play.status.${key}`, values);
  const values = { cells: n(state.cells), signal: n(state.signal_nm), light: n(shown.light_pct) };
  return (
    <StatusLine
      aria-live={running ? "off" : "polite"}
      room={{ at: "experiments.quorum.play.status", widest: { dark: widest, dim: widest, bright: widest } }}
    >
      {next ? `${says(now, values)} ${says(next)}` : says(now, values)}
    </StatusLine>
  );
}

function QuorumTiles({ shown }: { shown: QuorumFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number | null, digits: number, unit?: string) => ({
    key,
    label: t(`experiments.quorum.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("on", shown.on_cells, 1),
        tile("off", shown.off_cells, 1),
        tile("making", shown.making, 1),
        tile("rest", shown.rest_pct, 1, "%"),
        tile("room", shown.room_um, 1, "µm"),
        tile("alone", shown.alone_h, 3, "1/h"),
      ]}
    />
  );
}

function QuorumPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.quorum.play.${key}`);
  const cube = useCube(start);
  const { setup, state, running, setRunning, run, restart, count, place } = cube;
  const shown = figures(setup, state);

  // A check case's "Set it up": the cube, its signal at the start and the hours gone since.
  useCheckSetting("quorum", (setting) => {
    const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
    place(
      {
        cells: clamp(n("cells", start.cells), CELLS),
        loss_h: clamp(n("loss_h", start.loss_h), LOSS_H),
        feedback: clamp(n("feedback", start.feedback), FEEDBACK),
        grows: n("grows", 1) === 1,
      },
      n("signal_nm", 0),
      n("hours", 0),
    );
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={state.hours > 0} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
          <Button size="sm" variant="secondary" onClick={() => count(state.cells / 10)}>
            {p("out")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <CubeView state={state} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <SwitchChart setup={setup} state={state} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <QuorumStatus cube={cube} shown={shown} />
          <QuorumControls cube={cube} shown={shown} />
          <QuorumTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
