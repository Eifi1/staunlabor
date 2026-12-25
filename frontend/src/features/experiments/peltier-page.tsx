import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PeltierRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/peltier";
import { ExhibitFrame } from "./exhibit-frame";
import { PeltierComputed, PeltierModel, PeltierTrick } from "./peltier-sections";
import { CurrentChart, HeatView, SceneView, wholeC } from "./peltier-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  MOST_A,
  MOST_LOAD_W,
  ROOM_C,
  SHEET_A,
  SOLDER_C,
  WORST_SINK,
  type PeltierFigures,
  type Setup,
} from "./simulate/peltier";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How far the carriers wander on the screen for every ampere and second: slow enough to follow one at 10 A. */
const DRIFT = 5;
/** The preview turns the current up to the end and down again in this time, s. */
const SWEEP_S = 14;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;
/** Half a step of the current's slider: as near the best current as it can be set, A. */
const NEAR_A = 0.0501;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    current_a: settingNumber(setting, "current_a", current.current_a),
    load_w: settingNumber(setting, "load_w", current.load_w),
    sink_k_w: settingNumber(setting, "sink_k_w", current.sink_k_w),
  };
}

/**
 * Cold from nothing but a current (`experiments.peltier`): a Peltier module cools its plate the more current it gets, up
 * to a point, from the browser port (`simulate/peltier.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function PeltierPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.peltier as PeltierRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="peltier"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.peltier.at.module")}</p>
          <p>{t("experiments.peltier.at.sink")}</p>
          <p>{t("experiments.peltier.at.you")}</p>
        </>
      }
      whatHappens={<PeltierModel />}
      computed={<PeltierComputed />}
      sweetSpot={<PeltierTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PeltierPlay setup={setup} onSetup={setSetup} onRestart={() => setSetup(null)} />
      )}
    </ExhibitFrame>
  );
}

/** The current turned up and down again, the plate colder and then warmer, for the overview. */
export function PeltierPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.peltier as PeltierRequest | undefined;
  return start ? <PeltierPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which line says how it stands. */
function statusKey(setup: Setup, shown: PeltierFigures): string {
  if (shown.hot_c >= SOLDER_C) return "solder";
  if (setup.current_a === 0) return "off";
  // The load alone holds the plate so much warmer than the hot side that the module gives electricity.
  if (shown.drawn_w < 0) return "generates";
  const warm = shown.cold_c >= ROOM_C;
  if (Math.abs(setup.current_a - shown.best_a) <= NEAR_A) return warm ? "best_warm" : "best";
  if (setup.current_a < shown.best_a) return warm ? "helps_warm" : "helps";
  // "No longer colder than the room" only where it was colder at the best current.
  return warm && shown.best_c < ROOM_C ? "warm" : "over";
}

/** The current, the load on the cold plate and the heat sink behind the module. */
function PeltierSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.peltier.play.${key}`);
  return (
    <>
      <SliderField
        label={p("current")}
        unit="A"
        value={setup.current_a}
        min={0}
        max={MOST_A}
        step={0.1}
        digits={1}
        marks={[SHEET_A]}
        hint={p("current_hint")}
        onChange={(v) => onSetup({ current_a: clamp(v, 0, MOST_A) })}
      />
      <SliderField
        label={p("load")}
        unit="W"
        value={setup.load_w}
        min={0}
        max={MOST_LOAD_W}
        step={0.5}
        digits={1}
        marks={[10]}
        hint={p("load_hint")}
        onChange={(v) => onSetup({ load_w: clamp(v, 0, MOST_LOAD_W) })}
      />
      <SliderField
        label={p("sink")}
        unit="K/W"
        value={setup.sink_k_w}
        min={0}
        max={WORST_SINK}
        step={0.01}
        digits={2}
        marks={[0.3]}
        hint={p("sink_hint")}
        onChange={(v) => onSetup({ sink_k_w: clamp(v, 0, WORST_SINK) })}
      />
    </>
  );
}

/** What stands under the cold for a watt: how it is reckoned, or why there is none. */
function copNote(setup: Setup, shown: PeltierFigures): string {
  if (shown.cop !== null) return "cop_note";
  return setup.current_a === 0 ? "cop_none" : "cop_generates";
}

/** How it stands, in words, and what it costs, in numbers. */
function PeltierReadout({ setup, shown }: { setup: Setup; shown: PeltierFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.peltier.play.${key}`, o);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(setup, shown)}`, {
          cold: wholeC(shown.cold_c, locale),
          hot: wholeC(shown.hot_c, locale),
          amps: formatNumber(shown.best_a, 1, locale),
        })}
      </p>
      <Figures
        tiles={[
          { key: "best_a", label: p("best_a"), value: shown.best_a, digits: 1, unit: "A" },
          { key: "best_c", label: p("best_c"), value: shown.best_c, digits: 1, unit: "°C" },
          {
            key: "drawn",
            label: p("drawn"),
            value: shown.drawn_w,
            digits: 1,
            unit: "W",
            note: shown.drawn_w < 0 ? p("drawn_generates") : undefined,
          },
          { key: "given", label: p("given"), value: shown.given_w, digits: 1, unit: "W", note: p("given_note") },
          { key: "apart", label: p("apart"), value: shown.hot_c - shown.cold_c, digits: 1, unit: "K" },
          {
            key: "cop",
            label: p("cop"),
            value: shown.cop,
            digits: 2,
            unit: "W",
            note: p(copNote(setup, shown)),
          },
        ]}
      />
    </>
  );
}

function PeltierPlay({
  setup: chosen,
  onSetup,
  onRestart,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void; onRestart?: () => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  /** How far the carriers have wandered, and in the preview for how long it has run, s. */
  const [phase, setPhase] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const swept = (MOST_A / 2) * (1 - Math.cos((2 * Math.PI * seconds) / SWEEP_S));
  const { current_a, load_w, sink_k_w } = chosen;
  const amps = preview ? swept : current_a;
  const setup = useMemo(() => ({ current_a: amps, load_w, sink_k_w }), [amps, load_w, sink_k_w]);
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running && (preview || amps > 0), (dt) => {
    const step = Math.min(dt, MOST_FRAME_S);
    setPhase((before) => before + DRIFT * amps * step);
    if (preview) setSeconds((before) => before + step);
  });

  useCheckSetting("peltier", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(chosen, setting));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} phase={phase} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.peltier.play.${key}`);
  const change = (part: Partial<Setup>) => onSetup({ ...chosen, ...part });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && amps > 0} disabled={amps === 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => onRestart?.()} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CurrentChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.peltier.chart.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <HeatView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.peltier.heat.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PeltierSliders setup={chosen} onSetup={change} />
          <PeltierReadout setup={chosen} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
