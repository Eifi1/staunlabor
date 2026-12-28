import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Select, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BlackoutRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BlackoutComputed, BlackoutModel, BlackoutTrick } from "./blackout-sections";
import { GridKey, GridView, lineName, type Shown } from "./blackout-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/blackout";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  limits,
  LINES,
  RESERVE,
  run,
  RULES,
  USE,
  usedMw,
  type GridName,
  type Rule,
  type Setup,
} from "./simulate/blackout";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the grid stands between two rounds, s, and how long the preview rests on the end. */
const PACE = { round: 1.6, rest: 3 } as const;
/** The preview's lines, one after another, counted from 1: each takes a different part of the country along. */
const PREVIEW_CUTS = [1, 4, 3] as const;
const GRIDS: readonly GridName[] = ["country", "ring"];

const within = (value: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, value));
/** A share in per cent, rounded up: a little less would not do. */
const upTo = (share: number) => Math.ceil(share * 1000 - 1e-6) / 10;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.blackout.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** The whole course of a setting: its steps, its tiles and what each line may carry. */
function useCourse(setup: Setup) {
  return useMemo(() => {
    const steps = run(setup);
    return { steps, whole: figures(setup, steps), limit: limits(setup.grid, setup.rule, setup.reserve) };
  }, [setup]);
}

const asSetup = (start: BlackoutRequest): Setup => ({
  ...start,
  grid: start.grid === "ring" ? "ring" : "country",
  rule: start.rule === "rule" ? "rule" : "even",
});

/**
 * One line drops out and the country goes dark (`experiments.blackout`): a grid whose lines can be cut, round by round, from the
 * browser port (`simulate/blackout.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BlackoutPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.blackout as BlackoutRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="blackout"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.blackout.at.grid")}</p>
          <p>{t("experiments.blackout.at.try")}</p>
        </>
      }
      whatHappens={<BlackoutModel />}
      computed={<BlackoutComputed />}
      sweetSpot={<BlackoutTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BlackoutPlay start={asSetup(start)} />
      )}
    </ExhibitFrame>
  );
}

/** One line after another dropping out of the same grid, for the overview. */
export function BlackoutPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.blackout as BlackoutRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: BlackoutRequest } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [{ clock, turn }, setAt] = useState({ clock: 0, turn: 0 });
  const setup = useMemo(() => ({ ...asSetup(start), cut: PREVIEW_CUTS[turn] }), [start, turn]);
  const { steps, limit } = useCourse(setup);
  const last = steps.length - 1;
  useFrameLoop(running, (dt) =>
    setAt((was) =>
      was.clock + dt < last * PACE.round + PACE.rest
        ? { ...was, clock: was.clock + dt }
        : { clock: 0, turn: (was.turn + 1) % PREVIEW_CUTS.length },
    ),
  );
  const step = steps[Math.min(last, Math.floor(clock / PACE.round))];
  return <GridView grid={setup.grid} step={step} first={steps[0]} limit={limit} shown="load" />;
}

/** Which line drops out, how much is used, what the lines may carry and whether the control room acts. */
function BlackoutControls({ setup, change }: { setup: Setup; change: (next: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <Select label={p("cut")} value={String(setup.cut)} onChange={(e) => change({ cut: Number(e.target.value) })}>
        <option value="0">{p("cut_none")}</option>
        {LINES[setup.grid].map((_, k) => (
          <option key={k} value={String(k + 1)}>
            {lineName(setup.grid, k)}
          </option>
        ))}
      </Select>
      <SliderField
        label={p("use")}
        unit="%"
        value={Math.round(100 * setup.use)}
        min={100 * USE[0]}
        max={100 * USE[1]}
        step={1}
        digits={0}
        hint={p("use_hint")}
        onChange={(v) => change({ use: within(Math.round(v) / 100, USE) })}
      />
      <ToggleGroup
        label={p("rule")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.rule}
        onChange={(rule: Rule) => change({ rule })}
        options={RULES.map((value) => ({ value, label: p(`rules.${value}`) }))}
      />
      <SliderField
        label={p("reserve")}
        unit="%"
        value={Math.round(100 * setup.reserve)}
        min={100 * RESERVE[0]}
        max={100 * RESERVE[1]}
        step={1}
        digits={0}
        hint={p(`reserve_hint.${setup.rule}`)}
        onChange={(v) => change({ reserve: within(Math.round(v) / 100, RESERVE) })}
      />
      <Switch
        label={p("acts")}
        description={p("acts_hint")}
        checked={setup.acts}
        onCheckedChange={(acts: boolean) => change({ acts })}
      />
      <ToggleGroup
        label={p("which")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.grid}
        onChange={(grid: GridName) => change({ grid, cut: 0 })}
        options={GRIDS.map((value) => ({ value, label: p(`grids.${value}`) }))}
      />
    </>
  );
}

/** The sentence under the controls: what has just happened, or how it ended. */
function useStatus(setup: Setup, course: ReturnType<typeof useCourse>, at: number): string {
  const { p, n } = useWords();
  const { steps, whole } = course;
  if (setup.cut === 0) return p("status.whole", { full: n(100 * whole.fullest, 0) });
  const line = lineName(setup.grid, setup.cut - 1);
  if (at === 0) return p("status.about", { line });
  const step = steps[at];
  if (at < steps.length - 1) {
    const off = step.up.filter((on) => !on).length;
    return p("status.round", {
      off: n(off, 0),
      over: n(step.over.length, 0),
      share: n((100 * usedMw(step)) / usedMw(steps[0]), 1),
    });
  }
  if (setup.acts && whole.shed > 0) return p("status.shed", { line, shed: n(upTo(whole.shed), 1) });
  if (whole.more === 0) return p("status.held", { line });
  const counts = { line, more: n(whole.more, 0), rounds: n(whole.rounds, 0) };
  return whole.supplied > 0
    ? p("status.partly", { ...counts, share: n(100 * whole.supplied, 1) })
    : p("status.dark", counts);
}

function BlackoutPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [shown, setShown] = useState<Shown>("load");
  // In rounds; past the last the grid has come to rest.
  const [clock, setClock] = useState(Infinity);
  const course = useCourse(setup);
  const { steps, whole, limit } = course;
  const last = steps.length - 1;
  const at = Math.min(last, Math.floor(clock + 1e-9));
  const step = steps[at];
  const status = useStatus(setup, course, at);

  useFrameLoop(running, (dt) => {
    const next = Math.min(last, clock + dt / PACE.round);
    setClock(next);
    if (next >= last) setRunning(false);
  });

  /** From the whole grid on; for a reader who asked for reduced motion at once to the end. */
  const play = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : Infinity);
    setRunning(moves);
  };
  /** Another setting, shown as it ends. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setClock(Infinity);
    setSetup((was) => ({ ...was, ...next }));
  };
  /** A line taken out (counted from 1), and what follows, round by round. */
  const cut = (line: number) => {
    setSetup((was) => ({ ...was, cut: line }));
    play();
  };
  const onRunning = (on: boolean) => {
    if (on && at >= last) play();
    else setRunning(on);
  };

  // A check case's "Set it up": its grid as it ends.
  useCheckSetting("blackout", (setting) => {
    change({
      grid: setting.grid === "ring" ? "ring" : "country",
      rule: setting.rule === "rule" ? "rule" : "even",
      use: settingNumber(setting, "use", setup.use),
      reserve: settingNumber(setting, "reserve", setup.reserve),
      cut: settingNumber(setting, "cut", setup.cut),
      acts: setting.acts === "yes",
    });
    return true;
  });

  const count = LINES[setup.grid].length;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={clock > 0 && clock < last}
            disabled={setup.cut === 0}
            onRunningChange={onRunning}
          />
          <RestartButton disabled={setup.cut === 0} onClick={() => setClock(0)} onRunningChange={play} />
          <IconAction
            icon={Dices}
            label={p("draw")}
            variant="secondary"
            onClick={() => cut(1 + Math.floor(Math.random() * count))}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <GridView
              grid={setup.grid}
              step={step}
              first={steps[0]}
              limit={limit}
              shown={shown}
              onCut={(index) => cut(index + 1)}
            />
            <figcaption className="space-y-1 text-center text-caption text-muted">
              <GridKey />
              <p>{t(`experiments.blackout.key.caption_${shown}`)}</p>
            </figcaption>
          </figure>
          <ToggleGroup
            label={p("shown")}
            size="sm"
            overflow="wrap"
            value={shown}
            onChange={(value: Shown) => setShown(value)}
            options={(["load", "power"] as const).map((value) => ({ value, label: p(`shows.${value}`) }))}
          />
        </div>
        <div className={SIDE.column}>
          <StatusLine
            room={{
              at: "experiments.blackout.play.status",
              widest: { round: { off: n(count, 0), over: n(count, 0), share: n(100, 1) } },
            }}
          >
            {status}
          </StatusLine>
          <BlackoutControls setup={setup} change={(next) => (next.cut ? cut(next.cut) : change(next))} />
          <Figures
            tiles={[
              {
                key: "supplied",
                label: p("supplied_tile"),
                value: (100 * usedMw(step)) / usedMw(steps[0]),
                digits: 1,
                unit: "%",
              },
              { key: "shed", label: p("shed_tile"), value: upTo(whole.shed), digits: 1, unit: "%" },
              { key: "pulling", label: p("pulling_tile", { all: n(count, 0) }), value: whole.pulling, digits: 0 },
              { key: "built", label: p("built_tile"), value: 100 * whole.built, digits: 0, unit: "%" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
