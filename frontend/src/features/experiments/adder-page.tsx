import { useState } from "react";
import { useTranslation } from "react-i18next";
import { StepForward } from "lucide-react";
import { Button, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { AdderRequest } from "@/shared/types/experiments";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { PlaceView } from "./adder-place";
import { AdderComputed, AdderModel, AdderTrick } from "./adder-sections";
import { RowView } from "./adder-views";
import { WideCard } from "./adder-wide";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/adder";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BUILDS,
  carriesOf,
  checkSwitches,
  digits,
  figures,
  number,
  PLACES,
  sameState,
  settled,
  signed as signedOf,
  step,
  sumsOf,
  type AdderFigures,
  type BuildName,
  type State,
  type Switches,
} from "./simulate/adder";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the nine switches as they stand and as they
 *  stood before the last change, how the lamps are read, what a place is built
 *  of, which place is open, and the wider row. */
interface Setup {
  now: Switches;
  before: Switches;
  signed: boolean;
  build: BuildName;
  place: number;
  width: number;
  seed: number;
}

/** The row on its way: every gate as it stands, the steps since the change, the time towards the next. */
interface Way {
  state: State;
  steps: number;
  wait: number;
}

/** One gate's step, slowed down to s. */
const STEP_S = 0.6;
/** The preview holds the rest this long before it starts over, s. */
const PREVIEW_HOLD_S = 3;
const SEEDS = 2 ** 32;
const ALL = 2 ** PLACES - 1;
/** The change whose carry runs through every place: 1111 + 0000, and then the ones of B. */
const LONGEST: Pick<Setup, "before" | "now"> = { before: { a: ALL, b: 0, one: 0 }, now: { a: ALL, b: 1, one: 0 } };

function startOf(start: AdderRequest): Setup {
  const { width, seed, ...now } = start;
  checkSwitches(now);
  return { now, before: now, signed: false, build: "five", place: 0, width, seed };
}

const rest = (build: BuildName, s: Switches) => settled(build, digits(s.a), digits(s.b), s.one);
const next = (build: BuildName, state: State, s: Switches) => step(build, state, digits(s.a), digits(s.b), s.one);

/** The setup a check case asks for, over the reader's: the switches, the
 *  reading and the build, or the wider row's places. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => Math.round(settingNumber(setting, key, fallback));
  const now = { a: n("a", current.now.a), b: n("b", current.now.b), one: n("one", current.now.one) };
  return {
    ...current,
    now,
    before: now,
    signed: n("signed", current.signed ? 1 : 0) === 1,
    build: setting.build === "nand" || setting.build === "five" ? setting.build : current.build,
    width: n("width", current.width),
  };
}

/**
 * Reckoning with switches (`experiments.adder`): eight switches set two numbers
 * of four binary places, a row of gates adds them, one gate's step after
 * another, the carry running from place to place; one place opened, of five
 * gates or nine NAND; and wider rows, from the browser port
 * (`simulate/adder.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults. Nothing is held back: the play itself is
 * the answer to the page's question.
 */
export function AdderPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.adder as AdderRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  const { now, place } = setup ?? { now: { a: 0, b: 0, one: 0 }, place: 0 };
  return (
    <ExhibitFrame
      exhibit="adder"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.adder.at.switches")}</p>
          <p>{t("experiments.adder.at.carry")}</p>
          <p>{t("experiments.adder.at.real")}</p>
        </>
      }
      whatHappens={<AdderModel />}
      computed={<AdderComputed />}
      sweetSpot={
        <AdderTrick
          a={digits(now.a)[place]}
          b={digits(now.b)[place]}
          c={[now.one, ...figures(now).carries][place]}
          value={2 ** place}
        />
      }
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <AdderPlay setup={setup} onSetup={setSetup} />
          <WideCard
            width={setup.width}
            seed={setup.seed}
            onWidth={(width) => setSetup({ ...setup, width })}
            onAgain={() => setSetup({ ...setup, seed: (setup.seed + 1) % SEEDS })}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The longest way over and over, for the overview. */
export function AdderPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.adder as AdderRequest | undefined;
  return start ? <AdderPlay setup={{ ...startOf(start), ...LONGEST }} preview paused={paused} /> : <PreviewPending />;
}

const minus = (value: number) => String(value).replace("-", "−");
const term = (value: number) => (value < 0 ? `(${minus(value)})` : String(value));

/** A + B and the ninth switch's one, as the reader would write it. */
function sumText(s: Switches, f: AdderFigures, signed: boolean): string {
  const [a, b] = signed ? [f.signed_a, f.signed_b] : [s.a, s.b];
  return `${minus(a)} + ${term(b)}${s.one ? " + 1" : ""}`;
}

/** What the lamps show just now, in the reading chosen. */
function lampsRead(build: BuildName, state: State, signed: boolean): number {
  const sums = sumsOf(build, state);
  return signed ? signedOf(sums) : number([...sums, carriesOf(build, state)[PLACES - 1]]);
}

function AdderPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { now, before, signed, build, place } = setup;
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [way, setWay] = useState<Way>(() => ({ state: rest(build, before), steps: 0, wait: 0 }));
  const atRest = sameState(next(build, way.state, now), way.state);
  const active = running && (preview || !atRest);

  const advance = (w: Way): Way => {
    const then = next(build, w.state, now);
    return sameState(then, w.state) ? w : { state: then, steps: w.steps + 1, wait: 0 };
  };
  useFrameLoop(active, (dt) =>
    setWay((w) => {
      const wait = w.wait + dt;
      if (preview && atRest)
        return wait < PREVIEW_HOLD_S ? { ...w, wait } : { state: rest(build, before), steps: 0, wait: 0 };
      return wait < STEP_S ? { ...w, wait } : advance(w);
    }),
  );

  /** Other switches: the gates start from where they are, or from `from` at rest. */
  const change = (patch: Partial<Setup>, from?: Switches) => {
    const then = { ...setup, ...patch, before: from ?? now };
    onSetup?.(then);
    setWay((w) => ({ state: from ? rest(then.build, from) : w.state, steps: 0, wait: 0 }));
    setRunning(true);
  };
  /** Another reading, build or place: the row stands at rest with the switches as they are. */
  const look = (then: Setup) => {
    onSetup?.(then);
    if (then.build !== build || then.now !== now) setWay({ state: rest(then.build, then.now), steps: 0, wait: 0 });
  };
  useCheckSetting("adder", (setting) => {
    if (preview || !onSetup) return false;
    look(setupFrom(setup, setting));
    return true;
  });

  const f = figures(now);
  const read = minus(lampsRead(build, way.state, signed));
  const [a, b] = [digits(now.a), digits(now.b)];
  const row = (
    <RowView
      a={a}
      b={b}
      one={now.one}
      build={build}
      state={way.state}
      signed={signed}
      said={{
        a: `A = ${minus(signed ? f.signed_a : now.a)}`,
        b: `B = ${minus(signed ? f.signed_b : now.b)}`,
        lamps: `= ${read}`,
      }}
      chosen={preview ? undefined : place}
      onSwitch={
        preview
          ? undefined
          : (which, j) => change({ now: { ...now, [which]: which === "one" ? 1 - now.one : now[which] ^ (1 << j) } })
      }
      onPlace={preview ? undefined : (j) => look({ ...setup, place: j })}
    />
  );
  if (preview) return row;

  const p = (key: string, values?: Record<string, string>) => t(`experiments.adder.play.${key}`, values);
  const back = () => setWay({ state: rest(build, before), steps: 0, wait: 0 });
  const moved = !sameState(rest(build, before), rest(build, now));
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={active}
            onRunningChange={(on: boolean) => {
              if (on && atRest) back();
              setRunning(on);
            }}
            disabled={atRest && !moved}
            started={way.steps > 0 && !atRest}
          />
          <RestartButton labels={{ restart: p("again") }} disabled={!moved} onClick={back} />
          <IconAction
            icon={StepForward}
            variant="secondary"
            label={p("step")}
            disabled={atRest}
            onClick={() => {
              setRunning(false);
              setWay(advance);
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {row}
            <figcaption className="text-center text-caption text-muted">
              {p(signed ? "caption_signed" : "caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <PlaceView
              build={build}
              gates={way.state[place]}
              a={a[place]}
              b={b[place]}
              c={place === 0 ? now.one : carriesOf(build, way.state)[place - 1]}
            />
            <figcaption className="text-center text-caption text-muted">
              {p(`place_caption.${build}`, { value: String(2 ** place) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <AdderControls setup={setup} way={way} shown={f} atRest={atRest} onChange={change} onLook={look} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** What the reader is told: the step the row is at, or the sum and whether the lamps can say it. */
function useStatus(setup: Setup, way: Way, shown: AdderFigures, atRest: boolean): string {
  const { t } = useTranslation();
  const { signed, build, now } = setup;
  const s = (key: string, values: Record<string, string>) => t(`experiments.adder.play.status.${key}`, values);
  if (!atRest) return s("running", { step: String(way.steps), value: minus(lampsRead(build, way.state, signed)) });
  const sum = sumText(now, shown, signed);
  if (signed) {
    const fits = shown.signed_total === shown.signed_shown;
    const values = { sum, total: minus(shown.signed_total), shown: minus(shown.signed_shown) };
    return s(fits ? "signed" : "signed_over", values);
  }
  const values = { sum, total: String(shown.total), shown: String(shown.shown) };
  return s(shown.total > ALL ? "over" : "sum", values);
}

/** What to try, the reading and the build as choices, what happened, and the figures. */
function AdderControls({
  setup,
  way,
  shown,
  atRest,
  onChange,
  onLook,
}: {
  setup: Setup;
  way: Way;
  shown: AdderFigures;
  atRest: boolean;
  onChange: (patch: Partial<Setup>, from?: Switches) => void;
  onLook: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.adder.play.${key}`);
  const status = useStatus(setup, way, shown, atRest);
  const { now, signed, build, place } = setup;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => onChange({ now: LONGEST.now }, LONGEST.before)}>
          {p("longest")}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onChange({ now: { ...now, b: ALL - now.b, one: 1 - now.one }, signed: true })}
        >
          {p("negate")}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onChange({ now: { a: 0, b: 0, one: 0 } })}>
          {p("clear")}
        </Button>
      </div>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Switch
        label={p("signed")}
        description={p("signed_hint")}
        checked={signed}
        onCheckedChange={(on: boolean) => onLook({ ...setup, signed: on })}
      />
      <ToggleGroup
        label={p("place")}
        labelPlacement="above"
        size="sm"
        value={String(place)}
        onChange={(j: string) => onLook({ ...setup, place: Number(j) })}
        options={[3, 2, 1, 0].map((j) => ({ value: String(j), label: String(2 ** j) }))}
      />
      <ToggleGroup
        label={p("build")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={build}
        onChange={(name: BuildName) => onLook({ ...setup, build: name })}
        options={(["five", "nand"] as const).map((name) => ({ value: name, label: p(`builds.${name}`) }))}
      />
      <Figures
        tiles={[
          { key: "steps", label: p("steps"), value: way.steps, digits: 0, note: p("steps_note") },
          {
            key: "carries",
            label: p("carries"),
            value: carriesOf(build, way.state).reduce((sum, c) => sum + c, 0),
            digits: 0,
            note: p("carries_note"),
          },
          {
            key: "gates",
            label: p("gates"),
            value: PLACES * Object.keys(BUILDS[build].gates).length,
            digits: 0,
            note: p(`gates_note.${build}`),
          },
        ]}
      />
    </>
  );
}
