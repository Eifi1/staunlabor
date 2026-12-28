import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { FourweightsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fourweights";
import { ExhibitFrame } from "./exhibit-frame";
import { FourweightsComputed, FourweightsModel, FourweightsTrick } from "./fourweights-sections";
import { BalanceView, LoadsKey, MOST_LOAD_KG } from "./fourweights-views";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  reach,
  SETS,
  solve,
  type Reach,
  type SetName,
  type Weighing,
  type WeighingFigures,
} from "./simulate/fourweights";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SET_NAMES: readonly SetName[] = ["threes", "twos", "coins"];
/** Where a weight can stand, as the drawing has it from left to right. */
const SPOTS = [
  { key: "left", place: -1 },
  { key: "aside", place: 0 },
  { key: "right", place: 1 },
] as const;
type Spot = (typeof SPOTS)[number]["key"];
/** Each load of the animation and of the preview stands for this long, seconds. */
const EACH_S = 1.5;
/** The preview begins with the load that takes all four weights. */
const PREVIEW_FIRST_KG = 14;

/** `load` weighed with `weights`, all of them aside if they cannot. */
const laid = (load_kg: number, weights: readonly number[]): Weighing => ({
  load_kg,
  weights,
  places: solve(load_kg, weights) ?? weights.map(() => 0),
});

const setOf = (weights: readonly number[]): SetName =>
  SET_NAMES.find((name) => SETS[name].join() === weights.join()) ?? "threes";

/** The page's play: what lies on the balance, whether the loads run through, and how long this one has stood. */
interface Play {
  weighing: Weighing;
  run: "off" | "on" | "paused";
  stood_s: number;
}

/** `play` after `dt` seconds of the animation: the next load once this one has stood long enough, up to `end`. */
function advance(play: Play, dt: number, end: number): Play {
  const stood_s = play.stood_s + dt;
  if (stood_s < EACH_S) return { ...play, stood_s };
  const { load_kg, weights } = play.weighing;
  if (load_kg >= end) return { ...play, run: "off", stood_s: 0 };
  return { ...play, weighing: laid(load_kg + 1, weights), stood_s: 0 };
}

/**
 * Four weights for forty loads (`experiments.fourweights`): the reader puts a load on a balance and moves four weights between its pans, from
 * the browser port (`simulate/fourweights.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FourweightsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fourweights as FourweightsRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="fourweights"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fourweights.at.balance")}</p>
          <p>{t("experiments.fourweights.at.places")}</p>
        </>
      }
      whatHappens={<FourweightsModel />}
      computed={<FourweightsComputed />}
      sweetSpot={<FourweightsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FourweightsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One load after another, each weighed, for the overview. */
export function FourweightsPreview({ paused = false }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fourweights as FourweightsRequest | undefined;
  const [time, setTime] = useState(0);
  useFrameLoop(!paused, (dt) => setTime((now) => (now + dt) % (EACH_S * MOST_LOAD_KG)));
  if (!start) return <PreviewPending />;
  const load = ((PREVIEW_FIRST_KG - 1 + Math.floor(time / EACH_S)) % MOST_LOAD_KG) + 1;
  const weighing = laid(load, start.weights);
  return <BalanceView weighing={weighing} shown={figures(weighing)} reached={reach(start.weights)} />;
}

/** What the balance says, and whether these weights can weigh the load at all. */
function useStatus(weighing: Weighing, shown: WeighingFigures, reached: Reach): string {
  const { t } = useTranslation();
  const say = (key: string, o?: Record<string, string>) => t(`experiments.fourweights.play.status.${key}`, o);
  const { load_kg, weights, places } = weighing;
  const on = (side: number) => weights.filter((_, i) => places[i] === side);
  const withBoth = reached.both.includes(load_kg) ? "can_both" : "cannot";
  const can = reached.right_only.includes(load_kg) ? "can_right" : withBoth;
  const over = String(Math.abs(shown.over_kg));
  const pans = { left: String(shown.left_kg), right: String(shown.right_kg) };
  const now =
    shown.over_kg === 0
      ? say("level", { left: [load_kg, ...on(-1)].join(" + "), right: on(1).join(" + ") })
      : say(shown.over_kg > 0 ? "left_heavy" : "right_heavy", { over, ...pans });
  return `${now} ${say(can)}`;
}

/** The load, the place of each weight, what the balance says and the figures, beside the view. */
function FourweightsControls({
  weighing,
  shown,
  reached,
  running,
  onField,
  onLoad,
  onPlace,
}: {
  weighing: Weighing;
  shown: WeighingFigures;
  reached: Reach;
  running: boolean;
  /** The reader is in the load's field. */
  onField: () => void;
  onLoad: (kg: number) => void;
  onPlace: (index: number, place: number) => void;
}) {
  const { t } = useTranslation();
  const status = useStatus(weighing, shown, reached);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.fourweights.play.${key}`, o);
  const spotOf = (place: number): Spot => SPOTS.find((spot) => spot.place === place)?.key ?? "aside";
  return (
    <>
      {/* A number typed while the loads run through would be overwritten by the next: the field stops them. */}
      <div onFocusCapture={onField}>
        <SliderField
          label={p("load")}
          hint={p("load_hint")}
          unit="kg"
          min={1}
          max={MOST_LOAD_KG}
          step={1}
          digits={0}
          value={weighing.load_kg}
          onChange={onLoad}
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-1">
        {weighing.weights.map((kg, index) => (
          <ToggleGroup
            key={index}
            label={p("weight", { kg: String(kg) })}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={spotOf(weighing.places[index])}
            onChange={(next: Spot) => onPlace(index, SPOTS.find((spot) => spot.key === next)?.place ?? 0)}
            options={SPOTS.map((spot) => ({ value: spot.key, label: p(`place.${spot.key}`) }))}
          />
        ))}
      </div>
      {/* Room for both sentences, or the figures below would jump; not read out load by load while the animation runs. */}
      <p
        role="status"
        aria-live={running ? "off" : "polite"}
        className="min-h-[5lh] text-sm font-medium text-primary md:min-h-[2lh] 2xl:min-h-[5lh]"
      >
        {status}
      </p>
      <Figures
        tiles={[
          { key: "left", label: p("left"), value: shown.left_kg, digits: 0, unit: "kg" },
          { key: "right", label: p("right"), value: shown.right_kg, digits: 0, unit: "kg" },
          { key: "right_only_to", label: p("right_only_to"), value: reached.right_only_to_kg, digits: 0, unit: "kg" },
          { key: "both_to", label: p("both_to"), value: reached.both_to_kg, digits: 0, unit: "kg" },
        ]}
      />
    </>
  );
}

function FourweightsPlay({ start }: { start: Weighing }) {
  const { t } = useTranslation();
  const [play, setPlay] = useState<Play>({ weighing: start, run: "off", stood_s: 0 });
  const { weighing, run } = play;
  const { load_kg, weights, places } = weighing;
  const shown = figures(weighing);
  const reached = useMemo(() => reach(weights), [weights]);
  const end = reached.both_to_kg;
  const running = run === "on";
  useFrameLoop(running, (dt) => setPlay((now) => advance(now, dt, end)));

  /** The reader's hand: it stops the animation. */
  const set = (next: Weighing) => setPlay({ weighing: next, run: "off", stood_s: 0 });
  const chooseLoad = (kg: number) => {
    const next = Math.min(MOST_LOAD_KG, Math.max(1, Math.round(kg)));
    if (next !== load_kg) set({ ...weighing, load_kg: next });
  };
  const place = (index: number, to: number) =>
    set({ ...weighing, places: places.map((old, i) => (i === index ? to : old)) });
  const toggleRun = (on: boolean) => {
    if (!on) setPlay({ ...play, run: "paused" });
    else if (run === "paused") setPlay({ ...play, run: "on" });
    // From the end, or from a load beyond these weights, it begins again with 1 kg.
    else setPlay({ weighing: laid(load_kg < end ? load_kg : 1, weights), run: "on", stood_s: 0 });
  };

  // A check case's "Set it up": its weights and its load, weighed.
  useCheckSetting("fourweights", (setting) => {
    const name = SET_NAMES.find((one) => one === setting.set) ?? setOf(weights);
    set(laid(settingNumber(setting, "load_kg", load_kg), SETS[name]));
    return true;
  });

  const p = (key: string) => t(`experiments.fourweights.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={toggleRun} started={run !== "off"} />
          <Button size="sm" disabled={!reached.both.includes(load_kg)} onClick={() => set(laid(load_kg, weights))}>
            {p("lay")}
          </Button>
          <RestartButton onClick={() => set(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("set")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setOf(weights)}
            onChange={(name: SetName) => set({ load_kg, weights: SETS[name], places: SETS[name].map(() => 0) })}
            options={SET_NAMES.map((name) => ({ value: name, label: SETS[name].join(", ") }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <BalanceView
              weighing={weighing}
              shown={shown}
              reached={reached}
              // From aside to the right, then beside the load, then aside again.
              onWeight={(index) => place(index, places[index] === 1 ? -1 : places[index] + 1)}
              onLoad={chooseLoad}
            />
            <LoadsKey />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FourweightsControls
            weighing={weighing}
            shown={shown}
            reached={reached}
            running={running}
            onField={() => running && toggleRun(false)}
            onLoad={chooseLoad}
            onPlace={place}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
