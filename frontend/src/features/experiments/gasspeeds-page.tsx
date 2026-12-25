import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, Select, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { GasspeedsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gasspeeds";
import { ExhibitFrame } from "./exhibit-frame";
import { GasspeedsComputed, GasspeedsModel, GasspeedsTrick } from "./gasspeeds-sections";
import { BoxView, SpreadView } from "./gasspeeds-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  collisionsEach,
  figures,
  fresh,
  GASES,
  LIMIT,
  MOST_SEED,
  settle,
  SETTLED,
  STARTS,
  TEMPERATURE_C,
  type Gas,
  type GasName,
  type Setup,
  type SpeedFigures,
} from "./simulate/gasspeeds";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const GAS_NAMES = Object.keys(GASES) as GasName[];
/** Steps a second for a gas of `USUAL_MS`: slow enough to follow one ball, or some two collisions a ball in a second. */
const SPEEDS = [15, 60] as const;
type Speed = (typeof SPEEDS)[number];
/** The mean speed at which the film runs at that pace, about nitrogen's in a room; a faster gas runs faster. */
const USUAL_MS = 470;

/** What is set, the gas now, and the part of a step the last picture left over. */
interface Play {
  setup: Setup;
  gas: Gas;
  rest: number;
}

const startOf = (setup: Setup): Play => ({ setup, gas: fresh(setup), rest: 0 });

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
const gasOf = (name: unknown, otherwise: GasName) => GAS_NAMES.find((gas) => gas === name) ?? otherwise;

/**
 * How fast air is (`experiments.gasspeeds`): two hundred balls that collide until their speeds have Maxwell's spread, read as
 * one of six gases at the temperature set, from the browser port (`simulate/gasspeeds.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GasspeedsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gasspeeds as GasspeedsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="gasspeeds"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gasspeeds.at.box")}</p>
          <p>{t("experiments.gasspeeds.at.you")}</p>
        </>
      }
      whatHappens={<GasspeedsModel />}
      computed={<GasspeedsComputed />}
      sweetSpot={<GasspeedsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GasspeedsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The balls with their speeds spread, for the overview. */
export function GasspeedsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gasspeeds as GasspeedsRequest | undefined;
  return start ? <GasspeedsPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told; no figure that changes with every picture, since a screen reader reads it out. */
function Status({ gas, setup }: { gas: Gas; setup: Setup }) {
  const { t } = useTranslation();
  const kind = gas.steps === 0 ? setup.start : collisionsEach(gas) < SETTLED ? "mixing" : "settled";
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.gasspeeds.play.status.${kind}`)}
    </p>
  );
}

function Controls({ play, now, onPlay }: { play: Play; now: SpeedFigures; onPlay: (next: Play) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gasspeeds.play.${key}`);
  const { setup, gas } = play;
  // The gas, its warmth and the limit read the same film in other units: nothing begins again.
  const set = (change: Partial<Setup>) => onPlay({ ...play, setup: { ...setup, ...change } });
  return (
    <>
      <Select label={p("gas")} value={setup.gas} onChange={(e) => set({ gas: gasOf(e.target.value, setup.gas) })}>
        {GAS_NAMES.map((name) => (
          <option key={name} value={name}>
            {t(`experiments.gasspeeds.gases.${name}`)}
          </option>
        ))}
      </Select>
      <SliderField
        label={p("temperature")}
        unit="°C"
        value={setup.temperature_c}
        min={TEMPERATURE_C[0]}
        max={TEMPERATURE_C[1]}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("temperature_hint")}
        onChange={(v) => set({ temperature_c: clamp(v, TEMPERATURE_C) })}
      />
      <SliderField
        label={p("limit")}
        unit="×"
        value={setup.limit}
        min={LIMIT[0]}
        max={LIMIT[1]}
        step={0.1}
        digits={1}
        marks={[2, 3]}
        hint={p("limit_hint")}
        onChange={(v) => set({ limit: Math.round(10 * clamp(v, LIMIT)) / 10 })}
      />
      <Figures
        tiles={[
          { key: "mean", label: p("mean"), value: now.mean_ms, digits: 0, unit: "m/s" },
          { key: "box", label: p("box_mean"), value: gas.mean * now.rms_ms, digits: 0, unit: "m/s" },
          { key: "one_in", label: p("one_in"), value: 1 / now.faster, digits: 0 },
          { key: "each", label: p("each"), value: collisionsEach(gas), digits: 0 },
          { key: "path", label: p("path"), value: now.path_nm, digits: 0, unit: "nm" },
          { key: "hits", label: p("hits"), value: now.hits_ns, digits: 1 },
        ]}
      />
    </>
  );
}

function GasspeedsPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(SPEEDS[1]);
  const [play, setPlay] = useState<Play>(() => {
    const first = startOf(start);
    return preview ? { ...first, gas: settle(first.gas) } : first;
  });
  const { setup, gas } = play;
  const now = figures(setup);
  const pace = (speed * now.mean_ms) / USUAL_MS;

  useFrameLoop(running, (dt) =>
    setPlay((current) => {
      const due = current.rest + dt * pace;
      const steps = Math.floor(due);
      if (steps === 0) return { ...current, rest: due };
      return { ...current, gas: advance(current.gas, steps), rest: due - steps };
    }),
  );

  // A check case's "Set it up": the start it names, mixed if it asks for that.
  useCheckSetting("gasspeeds", (setting) => {
    if (preview) return false;
    const next = startOf({
      gas: gasOf(setting.gas, setup.gas),
      temperature_c: clamp(settingNumber(setting, "temperature_c", setup.temperature_c), TEMPERATURE_C),
      limit: clamp(settingNumber(setting, "limit", setup.limit), LIMIT),
      start: STARTS.find((name) => name === setting.start) ?? setup.start,
      seed: settingNumber(setting, "seed", setup.seed),
    });
    const settled = settingNumber(setting, "settled", 0) === 1;
    setPlay(settled ? { ...next, gas: settle(next.gas) } : next);
    // The case reads the mixed gas as it is then: the film waits.
    if (settled) setRunning(false);
    return true;
  });

  const scene = <BoxView gas={gas} setup={setup} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.gasspeeds.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={gas.steps > 0} />
          <RestartButton onClick={() => setPlay(startOf(setup))} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("new")}
            variant="secondary"
            onClick={() => setPlay(startOf({ ...setup, seed: Math.floor(Math.random() * (MOST_SEED + 1)) }))}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={collisionsEach(gas) >= SETTLED}
            onClick={() => setPlay({ ...play, gas: settle(gas) })}
          >
            {p("finish")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("start")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.start}
            onChange={(v: string) =>
              setPlay(startOf({ ...setup, start: STARTS.find((name) => name === v) ?? setup.start }))
            }
            options={STARTS.map((name) => ({ value: name, label: p(`starts.${name}`) }))}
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
            <SpreadView gas={gas} setup={setup} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("spread_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status gas={gas} setup={setup} />
          <Controls play={play} now={now} onPlay={setPlay} />
        </div>
      </div>
    </WidgetCard>
  );
}
