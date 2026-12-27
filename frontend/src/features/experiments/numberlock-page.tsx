import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronUp, Dices } from "lucide-react";
import { IconButton, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NumberlockRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/numberlock";
import { ExhibitFrame } from "./exhibit-frame";
import { NumberlockComputed, NumberlockModel, NumberlockTrick } from "./numberlock-sections";
import { ChanceChart, ChanceLegend, LockView, TRUE_NOTCHES } from "./numberlock-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  dial,
  FEWEST_POSITIONS,
  FEWEST_WHEELS,
  figures,
  LONGEST_TRY_S,
  MOST_POSITIONS,
  MOST_WHEELS,
  SHORTEST_TRY_S,
  WAYS,
  type NumberlockFigures,
  type Setup,
  type Shown,
  type Way,
} from "./simulate/numberlock";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Say = (key: string, o?: Record<string, string>) => string;
type Housing = "glass" | "shut";

/** The machine makes this many tries a second, or as many as bring it to the end in so many seconds. */
const SLOWEST_PACE = 3;
const LONGEST_RUN_S = 12;
/** The preview: the lock that answers for each wheel, tried out, then a rest, s. */
const PREVIEW_REST_S = 4;
/** From here on a count is written in millions. */
const IN_MILLIONS = 1e7;

/**
 * The combination lock (`experiments.numberlock`): notched discs under a bolt, turned by hand or tried through by a machine, on a
 * lock that answers for all wheels at once and on one that answers for each. All from the browser port (`simulate/numberlock.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults; nothing is stored or sent.
 */
export function NumberlockPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.numberlock as NumberlockRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="numberlock"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.numberlock.at.lock")}</p>
          <p>{t("experiments.numberlock.at.here")}</p>
        </>
      }
      whatHappens={<NumberlockModel />}
      computed={<NumberlockComputed />}
      sweetSpot={<NumberlockTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NumberlockPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The lock that answers for each wheel, opened again and again, for the overview. */
export function NumberlockPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((before) => before + dt));
  const start = defaults.data?.numberlock as NumberlockRequest | undefined;
  if (!start) return <PreviewPending />;
  const setup: Setup = { ...start, way: "wheels" };
  const { wheels_needed } = figures(setup);
  const within = clock % (wheels_needed / SLOWEST_PACE + PREVIEW_REST_S);
  const tries = Math.min(wheels_needed, 1 + Math.floor(within * SLOWEST_PACE));
  return <LockView setup={setup} shown={dial(setup, tries)} open={tries === wheels_needed} />;
}

/** The lock's state: what the reader set, the wheels as his hand left them, and how far the machine is (0: it has not begun). */
function useLock(start: NumberlockRequest) {
  const [setup, setSetup] = useState<Setup>(start);
  const [hand, setHand] = useState<number[]>(() => new Array<number>(MOST_WHEELS).fill(0));
  const [progress, setProgress] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const worth = figures(setup);
  const needed = setup.way === "whole" ? worth.whole_needed : worth.wheels_needed;
  const pace = Math.max(SLOWEST_PACE, needed / LONGEST_RUN_S);
  const tries = Math.min(needed, Math.floor(progress));
  const shown: Shown[] = tries > 0 ? dial(setup, tries) : hand.slice(0, setup.wheels);
  const open = shown.every((at, wheel) => at === worth.code[wheel]);

  useFrameLoop(running, (dt) => {
    const next = progress + dt * pace;
    setProgress(Math.min(needed, next));
    if (next >= needed) setRunning(false);
  });

  /** The wheels back to naught, the machine to its start. */
  const reset = () => {
    setRunning(false);
    setProgress(0);
    setHand(new Array<number>(MOST_WHEELS).fill(0));
  };
  /** Another lock: from the start again; only the time a try takes changes nothing that stands. */
  const change = (next: Partial<Setup>) => {
    setSetup({ ...setup, ...next });
    if (Object.keys(next).some((key) => key !== "try_s")) reset();
  };
  /** One wheel a position on or back, from wherever the wheels stand; the machine lets go. */
  const turn = (wheel: number, by: 1 | -1) => {
    const from = hand.map((_, k) => shown[k] ?? 0);
    from[wheel] = (from[wheel] + by + setup.positions) % setup.positions;
    setRunning(false);
    setProgress(0);
    setHand(from);
  };
  const run = (go: boolean) => {
    // From the reader's own wheels, or a lock already open, the machine begins at its first try.
    if (go && (tries === 0 || tries === needed)) setProgress(1);
    setRunning(go);
  };
  return {
    setup,
    change,
    worth,
    needed,
    tries,
    shown,
    open,
    running,
    setRunning,
    run,
    turn,
    reset,
    rate: running ? pace : 0,
  };
}
type LockState = ReturnType<typeof useLock>;

/** A count as it is written: whole ones and halves, large ones in millions. */
function counted(value: number, million: string) {
  if (value < IN_MILLIONS) return { value, digits: Number.isInteger(value) ? 0 : 1, unit: undefined };
  return { value: value / 1e6, digits: value < 1e9 ? 1 : 0, unit: million };
}

/** A time in the largest unit of which it has at least two. */
function lasting(seconds: number): { value: number; digits: number; unit: string } {
  const units = [
    { unit: "years", s: 365.25 * 86_400 },
    { unit: "days", s: 86_400 },
    { unit: "h", s: 3600 },
    { unit: "min", s: 60 },
  ];
  const fits = units.find(({ s }) => seconds >= 2 * s) ?? { unit: "s", s: 1 };
  const value = seconds / fits.s;
  return { value, digits: value < 100 && fits.unit !== "s" ? 1 : 0, unit: fits.unit };
}

/** What the reader is told: what the lock says to the wheels as they stand, or how far the machine is. */
function statusOf(p: Say, state: LockState, count: (value: number) => string): string {
  const { setup, worth, needed, tries, shown, open } = state;
  if (tries > 0) {
    const whole = setup.way === "whole";
    const mean = count(whole ? worth.whole_mean : worth.wheels_mean);
    const most = count(whole ? worth.settings : worth.wheels_most);
    return p(tries === needed ? "status.found" : "status.trying", { tries: count(tries), mean, most });
  }
  const all = count(setup.wheels);
  if (open) return p("status.open", { all });
  if (setup.way === "whole") return p("status.no");
  return p("status.told", { right: count(shown.filter((at, k) => at === worth.code[k]).length), all });
}

/** A pair of buttons for each wheel, in the order of the drawing. */
function Wheels({ state }: { state: LockState }) {
  const { t } = useTranslation();
  const p: Say = (key, o) => t(`experiments.numberlock.play.${key}`, o);
  return (
    <div
      className="mx-auto grid max-w-sm gap-1"
      style={{ gridTemplateColumns: `repeat(${state.setup.wheels}, minmax(0, 1fr))` }}
    >
      {state.shown.map((_, wheel) => (
        <div key={wheel} className="flex flex-col items-center gap-1">
          <IconButton
            size="sm"
            variant="default"
            label={p("up", { wheel: String(wheel + 1) })}
            onClick={() => state.turn(wheel, 1)}
          >
            <ChevronUp aria-hidden />
          </IconButton>
          <IconButton
            size="sm"
            variant="default"
            label={p("down", { wheel: String(wheel + 1) })}
            onClick={() => state.turn(wheel, -1)}
          >
            <ChevronDown aria-hidden />
          </IconButton>
        </div>
      ))}
    </div>
  );
}

/** How many wheels and positions, how long a try takes. */
function Sliders({ setup, change }: { setup: Setup; change: LockState["change"] }) {
  const { t } = useTranslation();
  const p: Say = (key) => t(`experiments.numberlock.play.${key}`);
  const whole = (value: number, lowest: number, highest: number) =>
    Math.min(highest, Math.max(lowest, Math.round(value)));
  return (
    <>
      <SliderField
        label={p("wheels")}
        unit=""
        value={setup.wheels}
        min={FEWEST_WHEELS}
        max={MOST_WHEELS}
        step={1}
        digits={0}
        hint={p("wheels_hint")}
        onChange={(v) => change({ wheels: whole(v, FEWEST_WHEELS, MOST_WHEELS) })}
      />
      <SliderField
        label={p("positions")}
        unit=""
        value={setup.positions}
        min={FEWEST_POSITIONS}
        max={MOST_POSITIONS}
        step={1}
        digits={0}
        marks={[10, 40]}
        hint={p("positions_hint")}
        onChange={(v) => change({ positions: whole(v, FEWEST_POSITIONS, MOST_POSITIONS) })}
      />
      <SliderField
        label={p("try_s")}
        unit="s"
        value={setup.try_s}
        min={SHORTEST_TRY_S}
        max={LONGEST_TRY_S}
        step={0.5}
        digits={1}
        hint={p("try_hint")}
        onChange={(v) => change({ try_s: Math.min(LONGEST_TRY_S, Math.max(SHORTEST_TRY_S, v)) })}
      />
    </>
  );
}

/** What the lock is worth, for both ways of answering. */
function Worth({ worth }: { worth: NumberlockFigures }) {
  const { t } = useTranslation();
  const p: Say = (key) => t(`experiments.numberlock.play.${key}`);
  const time = (seconds: number) => {
    const { unit, ...rest } = lasting(seconds);
    return { ...rest, unit: p(`units.${unit}`) };
  };
  const million = p("units.million");
  return (
    <Figures
      tiles={[
        { key: "settings", label: p("settings"), ...counted(worth.settings, million) },
        { key: "bits", label: p("bits"), value: worth.bits, digits: 1, unit: "bit" },
        { key: "whole_mean", label: p("whole_mean"), ...counted(worth.whole_mean, million) },
        { key: "whole_time", label: p("whole_time"), ...time(worth.whole_s) },
        { key: "wheels_mean", label: p("wheels_mean"), ...counted(worth.wheels_mean, million) },
        { key: "wheels_time", label: p("wheels_time"), ...time(worth.wheels_s) },
        { key: "safe_most", label: p("safe_most"), ...counted(worth.safe_most, million) },
      ]}
    />
  );
}

function NumberlockPlay({ start }: { start: NumberlockRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const state = useLock(start);
  const [housing, setHousing] = useState<Housing>("glass");
  const { setup, change, worth, tries, shown, open, running, setRunning, run, reset, rate } = state;
  const p: Say = (key, o) => t(`experiments.numberlock.play.${key}`, o);
  const count = (value: number) => {
    const { value: written, digits, unit } = counted(value, p("units.million"));
    return `${formatNumber(written, digits, locale)}${unit ? `\u00a0${unit}` : ""}`;
  };

  // A check case's "Set it up": its wheels, their positions, and what the lock says.
  useCheckSetting("numberlock", (setting) => {
    change({
      wheels: settingNumber(setting, "wheels", setup.wheels),
      positions: settingNumber(setting, "positions", setup.positions),
      way: setting.way === "wheels" ? "wheels" : "whole",
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={tries > 0 && !open} onRunningChange={run} />
          <RestartButton
            onClick={reset}
            onRunningChange={setRunning}
            disabled={tries === 0 && shown.every((at) => at === 0)}
          />
          <IconAction
            icon={Dices}
            label={p("draw")}
            variant="secondary"
            onClick={() => change({ seed: Math.floor(Math.random() * 2 ** 32) })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Wheels state={state} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(p, state, count)}
          </p>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <LockView setup={setup} shown={shown} open={open} covered={housing === "shut"} rate={rate} />
            <figcaption className="text-center text-caption text-muted">
              {p(housing === "shut" ? "caption_shut" : "caption")}
              {housing === "glass" && setup.positions > TRUE_NOTCHES && ` ${p("caption_wide")}`}
            </figcaption>
          </figure>
          <figure className="space-y-2">
            <ChanceChart setup={setup} tries={tries} />
            <ChanceLegend />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.numberlock.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.way}
            onChange={(way: Way) => change({ way })}
            options={WAYS.map((way) => ({ value: way, label: p(`ways.${way}`) }))}
          />
          <p className="text-caption text-muted">{p(`way_hint.${setup.way}`)}</p>
          <ToggleGroup
            label={p("housing")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={housing}
            onChange={(next: Housing) => setHousing(next)}
            options={(["glass", "shut"] as const).map((one) => ({ value: one, label: p(`housings.${one}`) }))}
          />
          <Sliders setup={setup} change={change} />
          <Worth worth={worth} />
        </div>
      </div>
    </WidgetCard>
  );
}
