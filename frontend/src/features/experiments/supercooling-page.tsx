import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, prefersReducedMotion, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SupercoolingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/supercooling";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BELOW_K,
  figures,
  HOUR_S,
  MOST_SEED,
  TAP_K,
  TUBES,
  type CoolFigures,
  type Setup,
  type Water,
} from "./simulate/supercooling";
import { SIDE } from "./stage";
import { SupercoolingComputed, SupercoolingModel, SupercoolingTrick } from "./supercooling-sections";
import { ChanceChart, RackView } from "./supercooling-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The film's pace: the hour in fifteen seconds, and how long ice takes down a tube, seconds of the film. */
const PACE = HOUR_S / 15;
const SPREAD_S = 0.8;
/** The preview taps after this many seconds, and shows the ice for so many. */
const PREVIEW_TAP_S = 2;
const PREVIEW_REST_S = 3;

/** What the reader did: tapped, tapped where it is too warm, or dropped ice in. */
type Touch = "none" | "tap" | "weak" | "ice";

interface Play {
  setup: Setup;
  touch: Touch;
  /** How far down the ice of a touch has come, 0 to 1, and how long the preview has shown it, s. */
  front: number;
  rested: number;
}

const startOf = (setup: Setup): Play => ({ setup, touch: "none", front: 0, rested: 0 });
const within = ([low, high]: readonly [number, number], v: number) => Math.min(high, Math.max(low, v));
/** Whether the reader's touch made ice. */
const iced = ({ touch }: Play) => touch === "tap" || touch === "ice";
const nextSeed = (seed: number) => (seed % MOST_SEED) + 1;

/** `play` after `dt` seconds of the film: the ice of a touch goes on down, or the bath's clock runs. */
function onward(play: Play, dt: number): Play {
  if (play.front >= 1) return { ...play, rested: play.rested + dt };
  if (iced(play)) return { ...play, front: Math.min(1, play.front + dt / SPREAD_S) };
  const elapsed_s = Math.min(HOUR_S, play.setup.elapsed_s + dt * PACE);
  return { ...play, setup: { ...play.setup, elapsed_s } };
}

/** The preview's next frame: still water, a tap, ice, and again from the start. */
function filmed(play: Play, dt: number): Play {
  if (play.rested >= PREVIEW_REST_S) return startOf({ ...play.setup, elapsed_s: 0 });
  if (!iced(play) && play.setup.elapsed_s >= PREVIEW_TAP_S * PACE) return { ...play, touch: "tap" };
  return onward(play, dt);
}

/** How far down its tube each tube's ice has come, 0 to 1: by itself, or by the reader's touch. */
function grownOf({ setup, front }: Play, shown: CoolFigures): number[] {
  const over = setup.elapsed_s >= HOUR_S;
  return shown.patience.map((patience) => {
    const since = setup.elapsed_s - patience / shown.rate_s;
    if (since < 0) return front;
    return Math.max(front, over ? 1 : since / (SPREAD_S * PACE));
  });
}

/**
 * Water that waits (`experiments.supercooling`): ten tubes of water below zero that stay liquid until chance, a tap or a
 * grain of ice freezes them, from the browser port (`simulate/supercooling.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function SupercoolingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.supercooling as SupercoolingRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="supercooling"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.supercooling.at.tubes")}</p>
          <p>{t("experiments.supercooling.at.page")}</p>
        </>
      }
      whatHappens={<SupercoolingModel />}
      computed={<SupercoolingComputed />}
      sweetSpot={<SupercoolingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SupercoolingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Ten still tubes, a tap, ice, again and again, for the overview. */
export function SupercoolingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.supercooling as SupercoolingRequest | undefined;
  return start ? <SupercoolingPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how many are frozen, by what, and what the ice did to them. */
function useStatus(play: Play, shown: CoolFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const { setup, touch } = play;
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const say = (key: string) =>
    t(`experiments.supercooling.play.status.${key}`, {
      below: n(setup.below_k, 1),
      minutes: n(Math.floor(setup.elapsed_s / 60), 0),
      frozen: n(shown.frozen, 0),
      ice: n(100 * shown.ice_share, 0),
      limit: n(TAP_K, 2),
    });
  if (iced(play)) return say(touch);
  const weak = touch === "weak" ? `${say("weak")} ` : "";
  if (shown.frozen === TUBES) return weak + say("all");
  if (setup.elapsed_s === 0) return weak || say("start");
  return weak + say(shown.frozen === 0 ? "liquid" : "some");
}

/** The cold, what the tubes do and the figures, in the column beside the views. */
function SupercoolingControls({
  setup,
  shown,
  status,
  onBelow,
}: {
  setup: Setup;
  shown: CoolFigures;
  status: string;
  onBelow: (below_k: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.supercooling.play.${key}`);
  return (
    <>
      <SliderField
        label={p("below")}
        unit="°C"
        value={setup.below_k}
        min={BELOW_K[0]}
        max={BELOW_K[1]}
        step={0.1}
        digits={1}
        hint={p("below_hint")}
        onChange={(v) => onBelow(within(BELOW_K, v))}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "chance", label: p("chance"), value: 100 * shown.chance_hour, digits: 1, unit: "%" },
          { key: "seed", label: p("seed"), value: shown.seed_nm, digits: 1, unit: "nm" },
          // Two figures: the surface's cost is not known to more.
          { key: "molecules", label: p("molecules"), value: Number(shown.seed_molecules.toPrecision(2)), digits: 0 },
          { key: "ice", label: p("ice_tile"), value: 100 * shown.ice_share, digits: 1, unit: "%" },
        ]}
      />
    </>
  );
}

function SupercoolingPlay({ start, preview = false, paused = false }: { start: SupercoolingRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [play, setPlay] = useState<Play>(() => startOf(start));
  const { setup } = play;
  const shown = figures(setup);
  const status = useStatus(play, shown);
  const over = iced(play) || setup.elapsed_s >= HOUR_S;
  // The ice of a touch goes down its tubes whether the clock runs or not.
  const spreading = !preview && iced(play) && play.front < 1;

  useFrameLoop(running || spreading, (dt) => {
    setPlay(preview ? filmed(play, dt) : onward(play, dt));
    if (!preview && over && running) setRunning(false);
  });

  /** Other water or another bath: ten liquid tubes, just come to its temperature. */
  const change = (part: Partial<Setup>) => setPlay(startOf({ ...setup, elapsed_s: 0, ...part }));
  const again = () => change({ seed: nextSeed(setup.seed) });
  const touch = (kind: "tap" | "ice") => {
    if (kind === "tap" && !shown.tap_works) return setPlay({ ...play, touch: "weak" });
    setRunning(false);
    setPlay({ ...play, touch: kind, front: prefersReducedMotion(false) ? 1 : 0 });
  };

  // A check case's "Set it up": its water and its cold, all ten tubes liquid, the clock at naught.
  useCheckSetting("supercooling", (setting) => {
    if (preview) return false;
    setRunning(false);
    change({
      water: setting.water === "iodide" ? "iodide" : "glass",
      below_k: within(BELOW_K, settingNumber(setting, "below_k", setup.below_k)),
    });
    return true;
  });

  const scene = <RackView setup={setup} shown={shown} grown={grownOf(play, shown)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.supercooling.play.${key}`);
  const done = iced(play) || shown.frozen === TUBES;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={done} onClick={() => touch("tap")}>
            {p("tap")}
          </Button>
          <Button variant="secondary" size="sm" disabled={done} onClick={() => touch("ice")}>
            {p("ice")}
          </Button>
          <RunPauseButton
            running={running}
            started={setup.elapsed_s > 0 && !over}
            onRunningChange={(on) => {
              if (on && over) again();
              setRunning(on);
            }}
          />
          <RestartButton onClick={again} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("water")}
            labelPlacement="above"
            size="sm"
            value={setup.water}
            onChange={(water: Water) => change({ water })}
            options={[
              { value: "glass", label: p("glass") },
              { value: "iodide", label: p("iodide") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ChanceChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.supercooling.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SupercoolingControls
            setup={setup}
            shown={shown}
            status={status}
            onBelow={(below_k) => change({ below_k })}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
