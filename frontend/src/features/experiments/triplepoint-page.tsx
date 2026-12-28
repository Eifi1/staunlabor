import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TriplepointRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/triplepoint";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  begin,
  figures,
  LEAKS_W_K,
  MBAR_PA,
  ownPa,
  settled,
  STARTS_C,
  STEP_S,
  WATERS_G,
  ZERO_K,
  type Run,
  type Setup,
  type TriplepointFigures,
} from "./simulate/triplepoint";
import { SIDE } from "./stage";
import { TriplepointComputed, TriplepointModel, TriplepointTrick } from "./triplepoint-sections";
import { mbarDigits, SceneView } from "./triplepoint-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Seconds of the model a second, and the most steps one frame may take. */
const PACE = 30;
const MOST_STEPS = 12;
/** The preview starts again once the ice is this cold: a few seconds after the last water froze. */
const PREVIEW_END_C = -3;

type Ends = readonly [number, number];
const clamp = (v: number, [low, high]: Ends) => Math.min(high, Math.max(low, v));

/** What the page holds: the sliders and the valve, and how far the water has come. */
interface Play {
  setup: Setup;
  run: Run;
}
const fresh = (setup: Setup): Play => ({ setup, run: begin(setup) });

/** The start pumped on until half of the water left is ice; only where the room lets it freeze. */
function halfway(from: Setup): Play {
  const setup = { ...from, pump: true };
  let run = begin(setup);
  for (;;) {
    const shown = figures(run, setup);
    if (shown.ice >= shown.liquid || settled(run, setup)) return { setup, run };
    run = advance(run, setup, 4);
  }
}

/**
 * Water that boils while it freezes (`experiments.triplepoint`): a dish under a bell jar being pumped out, from the browser port
 * (`simulate/triplepoint.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TriplepointPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.triplepoint as TriplepointRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="triplepoint"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.triplepoint.at.jar")}</p>
          <p>{t("experiments.triplepoint.at.ice")}</p>
          <p>{t("experiments.triplepoint.at.model")}</p>
        </>
      }
      whatHappens={<TriplepointModel />}
      computed={<TriplepointComputed />}
      sweetSpot={<TriplepointTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TriplepointPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The water boiling, freezing while it boils, and starting again, for the overview. */
export function TriplepointPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.triplepoint as TriplepointRequest | undefined;
  return start ? <TriplepointPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which sentence tells the reader what is happening. */
function statusOf({ setup, run }: Play, shown: TriplepointFigures): string {
  const { stage } = shown;
  if (stage === "air") return setup.pump ? "air_open" : "air_closed";
  if (setup.pump && stage !== "three" && settled(run, setup)) return shown.celsius < -29 ? "ice_cold" : "gone";
  if (stage === "liquid") return !setup.pump ? "liquid_closed" : shown.freezes ? "boils" : "boils_warm";
  if (stage === "ice") return setup.pump ? "ice_open" : "ice_closed";
  if (setup.pump) return shown.freezes ? "three_freezes" : "three_melts";
  return setup.leak_w_k > 0 ? "three_closed" : "three_rest";
}

function tilesOf(p: (key: string) => string, shown: TriplepointFigures): Tile[] {
  const { pressure_mbar: mbar, celsius, boils_c, pump_w, room_w, gone } = shown;
  return [
    { key: "pressure", label: p("pressure_tile"), value: mbar, digits: mbarDigits(mbar), unit: "mbar" },
    { key: "celsius", label: p("celsius_tile"), value: celsius, digits: 2, unit: "°C" },
    { key: "boils", label: p("boils_tile"), value: boils_c, digits: 1, unit: "°C" },
    { key: "pump", label: p("pump_tile"), value: pump_w, digits: 1, unit: "W" },
    { key: "room", label: p("room_tile"), value: room_w, digits: 1, unit: "W" },
    { key: "gone", label: p("gone_tile"), value: 100 * gone, digits: 1, unit: "%" },
  ];
}

/** The water, its temperature, the heat from the room, what is happening and the figures, beside the view. */
function TriplepointControls({
  play,
  shown,
  onStart,
  onLeak,
}: {
  play: Play;
  shown: TriplepointFigures;
  onStart: (change: Partial<Setup>) => void;
  onLeak: (leak: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.triplepoint.play.${key}`, o);
  const { setup } = play;
  const boilsAt = ownPa(shown.celsius + ZERO_K) / MBAR_PA;
  const at: Record<string, string> = { at: formatNumber(boilsAt, mbarDigits(boilsAt), locale) };
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusOf(play, shown)}`, at)}
      </p>
      <SliderField
        label={p("leak")}
        hint={p("leak_hint")}
        unit="W/K"
        value={setup.leak_w_k}
        min={LEAKS_W_K[0]}
        max={LEAKS_W_K[1]}
        step={0.05}
        digits={2}
        marks={[0.6]}
        onChange={(v) => onLeak(clamp(v, LEAKS_W_K))}
      />
      <SliderField
        label={p("water")}
        hint={p("water_hint")}
        unit="g"
        value={setup.water_g}
        min={WATERS_G[0]}
        max={WATERS_G[1]}
        step={1}
        digits={0}
        onChange={(v) => onStart({ water_g: clamp(v, WATERS_G) })}
      />
      <SliderField
        label={p("start")}
        hint={p("start_hint")}
        unit="°C"
        value={setup.celsius}
        min={STARTS_C[0]}
        max={STARTS_C[1]}
        step={1}
        digits={0}
        marks={[20]}
        onChange={(v) => onStart({ celsius: clamp(v, STARTS_C) })}
      />
      <Figures tiles={tilesOf(p, shown)} />
    </>
  );
}

function TriplepointPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [play, setPlay] = useState<Play>(() => fresh(start));
  const { setup, run } = play;
  const shown = figures(run, setup);
  const ended = settled(run, setup);
  const going = running && !ended;

  useFrameLoop(going, (dt) =>
    setPlay((now) => {
      if (preview && figures(now.run, now.setup).celsius < PREVIEW_END_C) return fresh(start);
      const steps = Math.min(MOST_STEPS, Math.max(1, Math.round((dt * PACE) / STEP_S)));
      return { ...now, run: advance(now.run, now.setup, steps) };
    }),
  );

  // Other water is poured in anew, the jar full of air again; the heat from the room and the valve act on the run as it stands.
  const pour = (change: Partial<Setup>) => setPlay((now) => fresh({ ...now.setup, ...change, pump: true }));
  const turn = (change: Partial<Setup>) => setPlay((now) => ({ ...now, setup: { ...now.setup, ...change } }));

  // A check case's "Set it up": its water, its heat from the room, pumped for as long as the case says, standing still.
  useCheckSetting("triplepoint", (setting) => {
    if (preview) return false;
    const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
    setRunning(false);
    const asked: Setup = {
      water_g: clamp(n("water_g", start.water_g), WATERS_G),
      celsius: clamp(n("celsius", start.celsius), STARTS_C),
      leak_w_k: clamp(n("leak_w_k", start.leak_w_k), LEAKS_W_K),
      pump: true,
    };
    setPlay({ setup: asked, run: advance(begin(asked), asked, Math.round(n("seconds", 0) / STEP_S)) });
    return true;
  });

  const scene = <SceneView run={run} setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.triplepoint.play.${key}`);
  /** Run where nothing more happens pours the water in anew. */
  const go = (on: boolean) => {
    if (on && ended) pour({});
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={going} onRunningChange={go} started={run.seconds > 0} />
          <RestartButton onClick={() => pour({})} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              turn({ pump: !setup.pump });
              setRunning(true);
            }}
          >
            {p(setup.pump ? "close" : "open")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button
            variant="secondary"
            size="sm"
            disabled={!shown.freezes}
            onClick={() => {
              setRunning(false);
              setPlay((now) => halfway(now.setup));
            }}
          >
            {p("halfway")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TriplepointControls play={play} shown={shown} onStart={pour} onLeak={(v) => turn({ leak_w_k: v })} />
        </div>
      </div>
    </WidgetCard>
  );
}
