import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ReactorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/reactor";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ReactorComputed, ReactorModel, ReactorTrick } from "./reactor-sections";
import { A_LITTLE, opened, played, PowerChart, SceneView, seconds, times, type Run } from "./reactor-views";
import {
  AWAY,
  BETA,
  ended,
  figures,
  HIGHEST,
  LOWEST,
  waitingAll,
  type Chain,
  type Mode,
  type ReactorFigures,
} from "./simulate/reactor";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const MODES: readonly Mode[] = ["late", "none", "warm"];
const EVEN = 1000;
const SPEEDS = [1, 10] as const;
type Speed = (typeof SPEEDS)[number];
/** A tab that slept, or a slow frame, moves the chain by this much at most, s. */
const LONGEST_S = 0.1;
/** The preview's rods: in and out, half of its loop each, s, with the brake of warmth on. */
const PREVIEW = { loop: 7, out: 1005, in: 996 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The chain reaction on a leash (`experiments.reactor`): the rods decide how many neutrons
 * follow on a thousand, the lamp shows the power; with the few latecomers, without them,
 * or with a core that slows itself as it warms. From the browser port
 * (`simulate/reactor.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function ReactorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.reactor as ReactorRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="reactor"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.reactor.at.core")}</p>
          <p>{t("experiments.reactor.at.play")}</p>
          <p>{t("experiments.reactor.at.oklo")}</p>
        </>
      }
      whatHappens={<ReactorModel />}
      computed={<ReactorComputed />}
      sweetSpot={<ReactorTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ReactorPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The rods going in and out and the lamp after them, for the overview. */
export function ReactorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.reactor as ReactorRequest | undefined;
  return start ? <ReactorPlay start={{ ...start, mode: "warm" }} preview paused={paused} /> : <PreviewPending />;
}

/** Digits for the neutrons that come at once: two where one would round them up to the thousand they miss. */
const nowDigits = (atOnce: number) => (atOnce !== EVEN && Math.abs(atOnce - EVEN) < 0.05 ? 2 : 1);

/** Which sentence says how the chain runs, as the rods stand. */
function statusKey({ mode, next_per_1000: next }: Chain, shown: ReactorFigures): string {
  if (mode === "warm") return shown.settles > 0 ? "warm" : "cold";
  const way = next === EVEN ? "even" : next > EVEN ? "up" : "down";
  if (mode === "none") return `none_${way}`;
  return way === "up" && !shown.waits ? "snapped" : `late_${way}`;
}

/** What the reader is told: how the chain runs, or that the model has stopped, and why. */
function useStatus(chain: Chain, shown: ReactorFigures, { state, moved }: Run): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.reactor.play.status.${key}`, o);
  if (ended(state)) {
    return s(state.power >= AWAY ? "away" : "out", { t: seconds(state.t_s - moved, locale) });
  }
  const twofold = chain.mode === "none" ? shown.bare_twofold_s : shown.twofold_s;
  return s(statusKey(chain, shown), {
    next: formatNumber(chain.next_per_1000, 1, locale),
    now: formatNumber(shown.at_once, nowDigits(shown.at_once), locale),
    t: twofold === null ? "" : seconds(twofold, locale),
    power: times(shown.settles, locale),
  });
}

/** What is seen in words, and the figures: the power, what comes at once and late, how fast it goes. */
function ReactorReadings({ chain, run }: { chain: Chain; run: Run }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.reactor.play.${key}`);
  const shown = figures(chain);
  const said = useStatus(chain, shown, run);
  const all = chain.mode === "none";
  const way = chain.next_per_1000 < EVEN ? "halves" : "doubles";
  const fine = (s: number | null) => (s === null || s >= 10 ? 0 : s >= 1 ? 1 : s >= 0.1 ? 2 : 3);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {said}
      </p>
      <Figures
        tiles={[
          { key: "power", label: p("power_tile"), value: run.state.power, digits: run.state.power < 0.1 ? 3 : 2 },
          {
            key: "waiting",
            label: p("waiting_tile"),
            value: all ? null : waitingAll(run.state),
            digits: 2,
            note: all ? p("no_waiting") : undefined,
          },
          {
            key: "now",
            label: p("now_tile"),
            value: all ? chain.next_per_1000 : shown.at_once,
            digits: all ? 1 : nowDigits(shown.at_once),
          },
          { key: "late", label: p("late_tile"), value: all ? 0 : shown.late, digits: 1 },
          {
            key: "with",
            label: p(`${way}_late`),
            value: shown.twofold_s,
            digits: fine(shown.twofold_s),
            unit: "s",
            note: shown.twofold_s === null ? p("never") : undefined,
          },
          {
            key: "without",
            label: p(`${way}_none`),
            value: shown.bare_twofold_s,
            digits: fine(shown.bare_twofold_s),
            unit: "s",
            note: shown.bare_twofold_s === null ? p("never") : undefined,
          },
        ]}
      />
    </>
  );
}

function ReactorPlay({ start, preview = false, paused = false }: { start: ReactorRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [set, setChain] = useState<Chain>({ next_per_1000: start.next_per_1000, mode: start.mode });
  const [run, setRun] = useState(opened);
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(10);
  const out = clock % PREVIEW.loop < PREVIEW.loop / 2;
  const chain: Chain = preview ? { ...set, next_per_1000: out ? PREVIEW.out : PREVIEW.in } : set;
  const moving = running && !ended(run.state);

  useFrameLoop(moving, (dt) => {
    const passed = Math.min(dt, LONGEST_S);
    setClock((now) => now + passed);
    setRun((now) => played(now, chain, passed * speed));
  });

  /** The rods or the choice changed: another choice, or a chain that has ended, starts even again. */
  const change = (next: Chain) => {
    const anew = next.mode !== chain.mode || ended(run.state);
    setRun(anew ? opened() : { ...run, moved: run.state.t_s });
    setChain(next);
  };
  const rodsAt = (next: number) => {
    change({ ...chain, next_per_1000: next });
    setRunning(true);
  };

  // A check case's "Set it up": its rods and its choice, from an even chain.
  useCheckSetting("reactor", (setting) => {
    if (preview) return false;
    const mode = MODES.find((name) => name === setting.mode) ?? chain.mode;
    setChain({ next_per_1000: settingNumber(setting, "next_per_1000", chain.next_per_1000), mode });
    setRun(opened());
    setRunning(true);
    return true;
  });

  const scene = <SceneView chain={chain} state={run.state} clock={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.reactor.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={moving}
            onRunningChange={(on) => {
              if (on && ended(run.state)) setRun(opened());
              setRunning(on);
            }}
            started
          />
          <RestartButton
            onClick={() => {
              setChain({ ...chain, next_per_1000: EVEN });
              setRun(opened());
            }}
            onRunningChange={setRunning}
          />
          <Button variant="secondary" size="sm" onClick={() => rodsAt(LOWEST)}>
            {p("rods_in")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => rodsAt(A_LITTLE)}>
            {p("rods_out")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("mode")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={chain.mode}
            onChange={(mode: Mode) => change({ ...chain, mode })}
            options={MODES.map((mode) => ({ value: mode, label: p(`modes.${mode}`) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PowerChart run={run} mode={chain.mode} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.reactor.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("rods")}
            unit=""
            value={chain.next_per_1000}
            min={LOWEST}
            max={HIGHEST}
            step={0.1}
            digits={1}
            marks={[EVEN, EVEN / (1 - BETA)]}
            hint={p("rods_hint")}
            onChange={(v) => change({ ...chain, next_per_1000: clamp(Math.round(10 * v) / 10, LOWEST, HIGHEST) })}
          />
          <ReactorReadings chain={chain} run={run} />
        </div>
      </div>
    </WidgetCard>
  );
}
