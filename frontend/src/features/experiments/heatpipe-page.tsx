import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HeatpipeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/heatpipe";
import { ExhibitFrame } from "./exhibit-frame";
import { HeatpipeComputed, HeatpipeModel, HeatpipeTrick } from "./heatpipe-sections";
import { dropDigits, DropView, LimitChart, PipeView } from "./heatpipe-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type PipeFigures, type PipeName, type Setup } from "./simulate/heatpipe";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the chip's heat in W, how far the hot end is raised in degrees, the pipe in °C. */
const HEAT = [1, 160] as const;
const TILT = [-90, 90] as const;
const TEMP = [20, 100] as const;
const PIPE_NAMES: PipeName[] = ["wide", "thin"];
/** The three positions to choose from: lying level, the chip on top, the chip below. */
const POSITIONS = [
  { key: "level", tilt_deg: 0 },
  { key: "above", tilt_deg: 90 },
  { key: "below", tilt_deg: -90 },
] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The pipe a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "heat_w" | "tilt_deg" | "temp_c") => settingNumber(setting, key, current[key]);
  const pipe = PIPE_NAMES.find((name) => name === setting.pipe) ?? current.pipe;
  return { pipe, heat_w: n("heat_w"), tilt_deg: n("tilt_deg"), temp_c: n("temp_c") };
}

/**
 * The pipe that beats copper (`experiments.heatpipe`): a closed tube with a sip of water between a
 * computer's chip and its fins, raised, heated and compared with a copper rod, from the browser port
 * (`simulate/heatpipe.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults.
 */
export function HeatpipePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.heatpipe as HeatpipeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="heatpipe"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.heatpipe.at.pipe")}</p>
          <p>{t("experiments.heatpipe.at.play")}</p>
        </>
      }
      whatHappens={<HeatpipeModel />}
      computed={<HeatpipeComputed />}
      sweetSpot={<HeatpipeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HeatpipePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The pipe at work, lying level, for the overview. */
export function HeatpipePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.heatpipe as HeatpipeRequest | undefined;
  return start ? <HeatpipePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The line the reader is told: what the pipe does with the heat, or that it has run dry. */
function useStatus(setup: Setup, shown: PipeFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  return t(`experiments.heatpipe.play.status.${shown.wet ? "wet" : "dry"}`, {
    heat: n(setup.heat_w),
    limit: n(shown.limit_w),
    pipe: n(shown.pipe_k ?? 0, dropDigits(shown.pipe_k)),
    rod: n(shown.rod_k),
  });
}

/** The pipe and its position, above the views' controls. */
function HeatpipeChoices({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const choice = (key: string, words: string, on: boolean, next: Partial<Setup>) => (
    <Button key={key} variant={on ? "default" : "secondary"} size="sm" aria-pressed={on} onClick={() => onChange(next)}>
      {t(`experiments.heatpipe.play.${words}.${key}`)}
    </Button>
  );
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {PIPE_NAMES.map((pipe) => choice(pipe, "pipes", setup.pipe === pipe, { pipe }))}
      </div>
      <div className="flex flex-wrap gap-2">
        {POSITIONS.map(({ key, tilt_deg }) => choice(key, "positions", setup.tilt_deg === tilt_deg, { tilt_deg }))}
      </div>
    </>
  );
}

/** The heat, the tilt and the temperature. */
function HeatpipeSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.heatpipe.play.${key}`);
  return (
    <>
      <SliderField
        label={p("heat")}
        unit="W"
        value={setup.heat_w}
        min={HEAT[0]}
        max={HEAT[1]}
        step={1}
        digits={0}
        marks={[40]}
        hint={p("heat_hint")}
        onChange={(v) => onChange({ heat_w: clamp(v, HEAT) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={setup.tilt_deg}
        min={TILT[0]}
        max={TILT[1]}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("tilt_hint")}
        onChange={(v) => onChange({ tilt_deg: clamp(v, TILT) })}
      />
      <SliderField
        label={p("temp")}
        unit="°C"
        value={setup.temp_c}
        min={TEMP[0]}
        max={TEMP[1]}
        step={0.1}
        digits={1}
        marks={[60]}
        hint={p("temp_hint")}
        onChange={(v) => onChange({ temp_c: clamp(v, TEMP) })}
      />
    </>
  );
}

function HeatpipeTiles({ shown }: { shown: PipeFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.heatpipe.play.${key}`);
  const never = shown.wet ? p("never_dry") : p("always_dry");
  return (
    <Figures
      tiles={[
        { key: "limit", label: p("limit_tile"), value: shown.limit_w, digits: 1, unit: "W" },
        {
          key: "pipe",
          label: p("pipe_tile"),
          value: shown.pipe_k,
          digits: dropDigits(shown.pipe_k),
          unit: "K",
          note: shown.pipe_k === null ? p("no_drop") : undefined,
        },
        { key: "rod", label: p("rod_tile"), value: shown.rod_k, digits: 0, unit: "K" },
        { key: "flow", label: p("flow_tile"), value: shown.flow_kg_s * 1e6, digits: 1, unit: "mg/s" },
        { key: "round", label: p("round_tile"), value: shown.round_s, digits: 0, unit: "s" },
        {
          key: "dry",
          label: p("dry_tile"),
          value: shown.dry_deg,
          digits: 0,
          unit: "°",
          note: shown.dry_deg === null ? never : undefined,
        },
      ]}
    />
  );
}

function HeatpipePlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState(start);
  const [clock, setClock] = useState(0);
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  // The dots run as fast as the water goes round, against the page's start (17 mg/s).
  useFrameLoop(running, (dt) => setClock((c) => c + (dt * shown.flow_kg_s) / 17e-6));

  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });

  // A check case's "Set it up": its pipe, heat, tilt and temperature.
  useCheckSetting("heatpipe", (setting) => {
    if (preview) return false;
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <PipeView setup={setup} shown={shown} clock={clock} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.heatpipe.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-2`}>
          <HeatpipeChoices setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <DropView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.heatpipe.drop.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <LimitChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.heatpipe.limit.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <HeatpipeSliders setup={setup} onChange={change} />
          <HeatpipeTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
