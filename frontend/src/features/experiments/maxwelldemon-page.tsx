import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { MaxwelldemonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/maxwelldemon";
import { ExhibitFrame } from "./exhibit-frame";
import { MaxwelldemonComputed, MaxwelldemonModel, MaxwelldemonTrick } from "./maxwelldemon-sections";
import { AccountView, DemonView } from "./maxwelldemon-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  figures,
  fresh,
  MOST_SEED,
  TEMPERATURE_K,
  THRESHOLD,
  toEnd,
  type DemonFigures,
  type Gas,
  type Keeper,
  type Setup,
} from "./simulate/maxwelldemon";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const KEEPERS: Keeper[] = ["demon", "you", "open"];
/** Steps a second: slow enough for a hand at the door, or some forty seconds for the demon's whole work at the start. */
const SPEEDS = [25, 200] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview begins so many steps on, with most of the molecules sorted. */
const PREVIEW_STEPS = 3000;

/** What is set, the gas now, and the part of a step the last picture left over. */
interface Play {
  setup: Setup;
  gas: Gas;
  rest: number;
}

const startOf = (setup: Setup): Play => ({ setup, gas: fresh(setup), rest: 0 });

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * The molecules' doorman (`experiments.maxwelldemon`): Maxwell's demon sorts sixty molecules, or the visitor does, and the
 * notes are paid for, from the browser port (`simulate/maxwelldemon.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function MaxwelldemonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.maxwelldemon as MaxwelldemonRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="maxwelldemon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.maxwelldemon.at.box")}</p>
          <p>{t("experiments.maxwelldemon.at.story")}</p>
          <p>{t("experiments.maxwelldemon.at.you")}</p>
        </>
      }
      whatHappens={<MaxwelldemonModel />}
      computed={<MaxwelldemonComputed />}
      sweetSpot={<MaxwelldemonTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MaxwelldemonPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The demon with most of his work done, for the overview. */
export function MaxwelldemonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.maxwelldemon as MaxwelldemonRequest | undefined;
  return start ? <MaxwelldemonPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told; no figure that changes with every picture, since a screen reader reads it out. */
function Status({ keeper, now }: { keeper: Keeper; now: DemonFigures }) {
  const { t } = useTranslation();
  const kind = keeper === "open" ? "open" : now.astray === 0 ? "sorted" : keeper;
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.maxwelldemon.play.status.${kind}`, { n: String(now.astray) })}
    </p>
  );
}

function Controls({ play, now, onPlay }: { play: Play; now: DemonFigures; onPlay: (next: Play) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.maxwelldemon.play.${key}`);
  const { setup, gas } = play;
  const zepto = "10⁻²¹ J";
  return (
    <>
      <SliderField
        label={p("threshold")}
        unit="×"
        value={setup.threshold}
        min={THRESHOLD[0]}
        max={THRESHOLD[1]}
        step={0.1}
        digits={1}
        marks={[1]}
        hint={p("threshold_hint")}
        // Fast and slow are others then: the demon begins again with an empty notebook.
        onChange={(v) => onPlay(startOf({ ...setup, threshold: Math.round(10 * clamp(v, THRESHOLD)) / 10 }))}
      />
      <SliderField
        label={p("temperature")}
        unit="K"
        value={setup.temperature_k}
        min={TEMPERATURE_K[0]}
        max={TEMPERATURE_K[1]}
        step={10}
        digits={0}
        marks={[300]}
        hint={p("temperature_hint")}
        // The same motion in other units: nothing begins again.
        onChange={(v) => onPlay({ ...play, setup: { ...setup, temperature_k: clamp(v, TEMPERATURE_K) } })}
      />
      <Figures
        tiles={[
          { key: "left", label: p("left"), value: now.left, digits: 0 },
          { key: "right", label: p("right"), value: now.right, digits: 0 },
          { key: "looks", label: p("looks"), value: gas.looks, digits: 0 },
          { key: "bit", label: p("bit"), value: now.bit_zj, digits: 2, unit: zepto },
          { key: "worth", label: p("worth"), value: now.worth_zj, digits: 0, unit: zepto },
          { key: "price", label: p("price"), value: now.price_zj, digits: 0, unit: zepto },
        ]}
      />
    </>
  );
}

function MaxwelldemonPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [keeper, setKeeper] = useState<Keeper>("demon");
  const [held, setHeld] = useState(false);
  const [speed, setSpeed] = useState<Speed>(SPEEDS[1]);
  const [play, setPlay] = useState<Play>(() => {
    const first = startOf(start);
    return preview ? { ...first, gas: advance(first.gas, start, "demon", false, PREVIEW_STEPS) } : first;
  });
  const { setup, gas } = play;
  const now = figures(gas, setup);

  useFrameLoop(running, (dt) =>
    setPlay((current) => {
      const due = current.rest + dt * speed;
      const steps = Math.floor(due);
      if (steps === 0) return { ...current, rest: due };
      return { ...current, gas: advance(current.gas, current.setup, keeper, held, steps), rest: due - steps };
    }),
  );

  const finish = (from: Play): Play => ({ ...from, gas: toEnd(from.gas, from.setup) });

  // A check case's "Set it up": the start it names, sorted by the demon if it asks for that.
  useCheckSetting("maxwelldemon", (setting) => {
    if (preview) return false;
    const next = startOf({
      threshold: clamp(settingNumber(setting, "threshold", setup.threshold), THRESHOLD),
      temperature_k: clamp(settingNumber(setting, "temperature_k", setup.temperature_k), TEMPERATURE_K),
      seed: settingNumber(setting, "seed", setup.seed),
    });
    setKeeper("demon");
    setPlay(settingNumber(setting, "sorted", 0) === 1 ? finish(next) : next);
    return true;
  });

  const scene = <DemonView gas={gas} setup={setup} now={now} keeper={keeper} held={held} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.maxwelldemon.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={gas.time > 0} />
          <RestartButton onClick={() => setPlay(startOf(setup))} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("new")}
            variant="secondary"
            onClick={() => setPlay(startOf({ ...setup, seed: Math.floor(Math.random() * (MOST_SEED + 1)) }))}
          />
          {keeper === "demon" && (
            <Button variant="secondary" size="sm" disabled={now.astray === 0} onClick={() => setPlay(finish(play))}>
              {p("finish")}
            </Button>
          )}
          {keeper === "you" && (
            <Button size="sm" onClick={() => setHeld(!held)}>
              {p(held ? "shut_door" : "open_door")}
            </Button>
          )}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("keeper")}
            labelPlacement="above"
            size="sm"
            value={keeper}
            onChange={(v: string) => setKeeper(KEEPERS.find((k) => k === v) ?? keeper)}
            options={KEEPERS.map((k) => ({ value: k, label: p(`keepers.${k}`) }))}
          />
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            labelOf={(s) => p(s === SPEEDS[0] ? "slow" : "fast")}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <AccountView now={now} />
            <figcaption className="text-center text-caption text-muted">{p("account_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status keeper={keeper} now={now} />
          <Controls play={play} now={now} onPlay={setPlay} />
        </div>
      </div>
    </WidgetCard>
  );
}
