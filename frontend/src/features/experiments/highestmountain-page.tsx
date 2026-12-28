import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HighestmountainRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/highestmountain";
import { ExhibitFrame } from "./exhibit-frame";
import { HighestmountainComputed, HighestmountainModel, HighestmountainTrick } from "./highestmountain-sections";
import { LimitChart, MountainView } from "./highestmountain-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  EARTH_M_S2,
  figures,
  GRAVITY,
  HEIGHT,
  STRENGTH,
  type MountainFigures,
  type Setup,
} from "./simulate/highestmountain";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The rock is piled up to its limit in so many seconds, and on to twice the limit. */
const SECONDS_TO_LIMIT = 4;
/** Gravity on three worlds, m/s² (NASA's fact sheets). */
const WORLDS = { earth: EARTH_M_S2, mars: 3.73, moon: 1.62 } as const;
const WORLD_NAMES: readonly (keyof typeof WORLDS)[] = ["earth", "mars", "moon"];
/** The widest numbers of the sentences that run with the clock. */
const WIDEST = { height: "00.0", stress: "000", strength: "000", limit: "00.0" };
const ROOM: Room = {
  at: "experiments.highestmountain.play.status",
  widest: { holds: WIDEST, edge: WIDEST, gives: WIDEST },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { height: n("height"), gravity: n("gravity"), strength: n("strength") };
}

/**
 * The highest possible mountain (`experiments.highestmountain`): rock piled up until its own weight breaks what is below it, from the browser
 * port (`simulate/highestmountain.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HighestmountainPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.highestmountain as HighestmountainRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="highestmountain"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.highestmountain.at.mountains")}</p>
          <p>{t("experiments.highestmountain.at.page")}</p>
        </>
      }
      whatHappens={<HighestmountainModel />}
      computed={<HighestmountainComputed />}
      sweetSpot={<HighestmountainTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HighestmountainPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The mountain grows on Earth and gives way, again and again, for the overview. */
export function HighestmountainPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.highestmountain as HighestmountainRequest | undefined;
  return start ? <HighestmountainPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Whether the rock holds, stands just at its limit as far as the rounded numbers tell, or gives way. */
function useStatus(setup: Setup, now: MountainFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const same = Math.round(now.stress_mpa) === Math.round(setup.strength);
  const phase = same ? "edge" : now.stress_mpa < setup.strength ? "holds" : "gives";
  const words: Record<string, string> = {
    height: n(setup.height, 1),
    stress: n(now.stress_mpa, 0),
    strength: n(setup.strength, 0),
    limit: n(now.limit_km, 1),
  };
  return t(`experiments.highestmountain.play.status.${phase}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** The height piled up, gravity and the rock's strength. */
function Controls({
  setup,
  onHold,
  onHeight,
  onChange,
}: {
  setup: Setup;
  onHold: () => void;
  onHeight: (height: number) => void;
  onChange: Change;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.highestmountain.play.${key}`);
  return (
    <>
      {/* The run moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("height")}
          unit="km"
          value={setup.height}
          min={HEIGHT[0]}
          max={HEIGHT[1]}
          step={0.1}
          digits={1}
          hint={p("height_hint")}
          onChange={(v) => onHeight(clamp(v, HEIGHT))}
        />
      </div>
      <SliderField
        label={p("gravity")}
        unit="m/s²"
        value={setup.gravity}
        min={GRAVITY[0]}
        max={GRAVITY[1]}
        step={0.01}
        digits={2}
        marks={Object.values(WORLDS)}
        hint={p("gravity_hint")}
        onChange={(v) => onChange({ gravity: clamp(v, GRAVITY) })}
      />
      <SliderField
        label={p("strength")}
        unit="MPa"
        value={setup.strength}
        min={STRENGTH[0]}
        max={STRENGTH[1]}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("strength_hint")}
        onChange={(v) => onChange({ strength: clamp(v, STRENGTH) })}
      />
    </>
  );
}

/** The limit, the stress, the limit against the Earth's, and from which size on a body of this rock is round. */
function MountainTiles({ now }: { now: MountainFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string): Tile => ({
    key,
    label: t(`experiments.highestmountain.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("limit", now.limit_km, 1, "km"),
        tile("stress", now.stress_mpa, 0, "MPa"),
        tile("times", now.times_earth, 1, "×"),
        tile("round", now.round_km, 0, "km"),
      ]}
    />
  );
}

function HighestmountainPlay({
  start,
  preview = false,
  paused = false,
}: { start: HighestmountainRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The mountain waits until the reader piles it up: where it stops is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const now = figures(setup);
  const status = useStatus(setup, now);
  const top = Math.min(HEIGHT[1], 2 * now.limit_km);
  const done = setup.height >= top - 1e-9;

  useFrameLoop(running, (dt) => {
    const next = setup.height + (dt * Math.min(now.limit_km, HEIGHT[1])) / SECONDS_TO_LIMIT;
    if (next < top) {
      setSetup({ ...setup, height: next });
      return;
    }
    // A world changed on the way may put the end below what is piled up already: that stays.
    setSetup({ ...setup, height: preview ? HEIGHT[0] : Math.max(top, setup.height) });
    if (!preview) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. */
  const run = (on: boolean) => {
    if (on && done) setSetup({ ...setup, height: HEIGHT[0] });
    setRunning(on);
  };
  /** A height set by hand stops the piling, or the next frame would overwrite it. */
  const setHeight = (height: number) => {
    setRunning(false);
    setSetup({ ...setup, height });
  };

  // A check case's "Set it up": its mountain, at rest.
  useCheckSetting("highestmountain", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <MountainView setup={setup} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.highestmountain.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.height > HEIGHT[0]} onRunningChange={run} />
          <RestartButton onClick={() => setSetup({ ...setup, height: HEIGHT[0] })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("world")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={WORLD_NAMES.find((name) => WORLDS[name] === setup.gravity) ?? ""}
            onChange={(name: string) =>
              setSetup({ ...setup, gravity: WORLDS[WORLD_NAMES.find((world) => world === name) ?? "earth"] })
            }
            options={WORLD_NAMES.map((name) => ({ value: name, label: p(`worlds.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <LimitChart setup={setup} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls
            setup={setup}
            onHold={() => setRunning(false)}
            onHeight={setHeight}
            onChange={(next) => setSetup({ ...setup, ...next })}
          />
          <MountainTiles now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
