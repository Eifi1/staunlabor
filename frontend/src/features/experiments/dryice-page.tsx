import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DryiceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/dryice";
import { DryiceComputed, DryiceModel, DryiceTrick } from "./dryice-sections";
import { barDigits, SceneView } from "./dryice-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  changes,
  figures,
  MASSES_KG,
  PRESSURES_BAR,
  ROOMS_M3,
  TEMPERATURES_C,
  warmed,
  type DryiceFigures,
  type Setup,
} from "./simulate/dryice";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Degrees a second as it warms, and the most one frame may take. */
const PACE = 12;
const MOST_A_FRAME = 1.2;
/** The two pressures the buttons set, bar: the air's, and one under which there is a liquid. */
const AIR = 1.01325;
const PRESSED = 10;
/** The preview starts again from the cold once it is this warm: all gas for two seconds. */
const PREVIEW_END_C = -54;

type Ends = readonly [number, number];
const clamp = (v: number, [low, high]: Ends) => Math.min(high, Math.max(low, v));

/** `setup` in the middle of the next change of state on its way up, or of the first where none is left. */
function midway(setup: Setup): Setup {
  const way = changes(setup.pressure_bar);
  const next = way.find((c) => c.celsius > setup.celsius || (c.celsius === setup.celsius && setup.turned < 0.5));
  return { ...setup, celsius: (next ?? way[0]).celsius, turned: 0.5 };
}

/**
 * The ice without a puddle (`experiments.dryice`): frozen carbon dioxide under a held pressure warms, from the browser port
 * (`simulate/dryice.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DryicePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.dryice as DryiceRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="dryice"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dryice.at.vessel")}</p>
          <p>{t("experiments.dryice.at.press")}</p>
          <p>{t("experiments.dryice.at.model")}</p>
        </>
      }
      whatHappens={<DryiceModel />}
      computed={<DryiceComputed />}
      sweetSpot={<DryiceTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DryicePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The ice turning to gas under the air's pressure, again and again, for the overview. */
export function DryicePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dryice as DryiceRequest | undefined;
  return start ? <DryicePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which sentence tells the reader what is happening, and the temperature it names. */
function statusOf(shown: DryiceFigures): { key: string; at: number } {
  const [first, second] = shown.changes;
  if (shown.gas === 1) return { key: second ? "gas_high" : "gas_low", at: first.celsius };
  if (!second) return { key: shown.gas > 0 ? "subliming" : "solid_low", at: first.celsius };
  if (shown.solid === 1) return { key: "solid_high", at: first.celsius };
  if (shown.gas > 0) return { key: "boiling", at: second.celsius };
  return shown.solid > 0 ? { key: "melting", at: first.celsius } : { key: "liquid", at: second.celsius };
}

function tilesOf(p: (key: string, o?: Record<string, string>) => string, shown: DryiceFigures, locale: string): Tile[] {
  const [first, second] = shown.changes;
  const places: Tile[] = second
    ? [
        { key: "melts", label: p("melts_tile"), value: first.celsius, digits: 1, unit: "°C" },
        { key: "boils", label: p("boils_tile"), value: second.celsius, digits: 1, unit: "°C" },
      ]
    : [{ key: "sublimes", label: p("sublimes_tile"), value: first.celsius, digits: 1, unit: "°C" }];
  return [
    ...places,
    { key: "own", label: p("own_tile"), value: shown.own_bar, digits: barDigits(shown.own_bar), unit: "bar" },
    {
      key: "gas",
      label: p("gas_tile"),
      value: shown.gas_l,
      digits: 0,
      unit: "L",
      note: p("gas_note", { times: formatNumber(shown.growth, 0, locale) }),
    },
    { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 1, unit: "%" },
  ];
}

/** The pressure, the temperature, the ice and the room, what is happening and the figures, beside the views. */
function DryiceControls({
  setup,
  shown,
  onSetup,
}: {
  setup: Setup;
  shown: DryiceFigures;
  onSetup: (change: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.dryice.play.${key}`, o);
  const { key, at } = statusOf(shown);
  const slider = (name: string, unit: string, value: number, [min, max]: Ends, digits: number, marks: number[]) => ({
    label: p(name),
    hint: p(`${name}_hint`),
    unit,
    value,
    min,
    max,
    step: 0.5,
    digits,
    marks,
  });
  return (
    <>
      <SliderField
        {...slider("pressure", "bar", setup.pressure_bar, PRESSURES_BAR, 2, [AIR, PRESSED])}
        log
        onChange={(v) => onSetup({ pressure_bar: clamp(v, PRESSURES_BAR) })}
      />
      <SliderField
        {...slider("celsius", "°C", setup.celsius, TEMPERATURES_C, 1, [0])}
        onChange={(v) => onSetup({ celsius: clamp(v, TEMPERATURES_C) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${key}`, { at: formatNumber(at, 1, locale) })}
      </p>
      <SliderField
        {...slider("ice", "kg", setup.ice_kg, MASSES_KG, 1, [1])}
        log
        onChange={(v) => onSetup({ ice_kg: clamp(v, MASSES_KG) })}
      />
      <SliderField
        {...slider("room", "m³", setup.room_m3, ROOMS_M3, 0, [10, 30])}
        log
        onChange={(v) => onSetup({ room_m3: clamp(v, ROOMS_M3) })}
      />
      <Figures tiles={tilesOf(p, shown, locale)} />
    </>
  );
}

function DryicePlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);
  const warm = setup.celsius >= TEMPERATURES_C[1];
  const going = running && !warm;

  useFrameLoop(going, (dt) =>
    setSetup((now) =>
      preview && now.celsius >= PREVIEW_END_C ? start : warmed(now, Math.min(MOST_A_FRAME, dt * PACE)),
    ),
  );

  // A new pressure or temperature is no longer the middle of a change; the ice and the room leave the vessel alone.
  const change = (next: Partial<Setup>) =>
    setSetup((now) => {
      const moved = next.pressure_bar !== undefined || next.celsius !== undefined;
      return { ...now, turned: moved ? 0 : now.turned, ...next };
    });
  const cold = () => setSetup((now) => ({ ...now, celsius: start.celsius, turned: 0 }));

  // A check case's "Set it up": its pressure, temperature, ice and room, standing still.
  useCheckSetting("dryice", (setting) => {
    if (preview) return false;
    const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
    setRunning(false);
    change({
      pressure_bar: clamp(n("pressure_bar", setup.pressure_bar), PRESSURES_BAR),
      celsius: clamp(n("celsius", setup.celsius), TEMPERATURES_C),
      ice_kg: clamp(n("ice_kg", setup.ice_kg), MASSES_KG),
      room_m3: clamp(n("room_m3", setup.room_m3), ROOMS_M3),
    });
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.dryice.play.${key}`, o);
  /** Run at the warm end warms the ice from the cold again. */
  const run = (on: boolean) => {
    if (on && warm) cold();
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={going} onRunningChange={run} started={setup.celsius > start.celsius} />
          <RestartButton onClick={cold} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setRunning(false);
              setSetup(midway);
            }}
          >
            {p("midway")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          {[AIR, PRESSED].map((bar) => (
            <Button
              key={bar}
              variant="secondary"
              size="sm"
              aria-pressed={setup.pressure_bar === bar}
              onClick={() => change({ pressure_bar: bar, celsius: start.celsius })}
            >
              {p(bar === AIR ? "in_air" : "pressed", { bar: formatNumber(bar, barDigits(bar) === 2 ? 2 : 0, locale) })}
            </Button>
          ))}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DryiceControls setup={setup} shown={shown} onSetup={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
