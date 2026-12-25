import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TeslacoilRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/teslacoil";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COUPLINGS,
  FIRST_NF,
  LOSSES_PCT,
  SECOND_KHZ,
  SPAN_US,
  TUNINGS_PCT,
  VOLTS_KV,
  figures,
  run as runOf,
  type Build,
  type CoilFigures,
  type CoilRun,
} from "./simulate/teslacoil";
import { SIDE } from "./stage";
import { TeslacoilComputed, TeslacoilModel, TeslacoilTrick } from "./teslacoil-sections";
import { CoilView, VoltCharts } from "./teslacoil-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Microseconds of the coil in one second of the drawing: a swing takes three quarters of a second. */
const US_PER_S = 6;
/** Where the preview starts: the first sparks are on the ball. */
const PREVIEW_START_US = 13;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The build a check case asks for, over the reader's. */
function buildFrom(current: Build, setting: CheckSetting): Build {
  const n = (key: keyof Build) => settingNumber(setting, key, current[key]);
  return {
    volts_kv: n("volts_kv"),
    first_nf: n("first_nf"),
    coupling: n("coupling"),
    tuning_pct: n("tuning_pct"),
    loss_pct: n("loss_pct"),
  };
}

/**
 * The coil that throws sparks (`experiments.teslacoil`): two circuits in tune that hand their energy over, from the
 * browser port (`simulate/teslacoil.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function TeslacoilPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.teslacoil as TeslacoilRequest | undefined) ?? null;
  const [chosen, setBuild] = useState<Build | null>(null);
  const build = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="teslacoil"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.teslacoil.at.coil")}</p>
          <p>{t("experiments.teslacoil.at.page")}</p>
        </>
      }
      whatHappens={<TeslacoilModel />}
      computed={<TeslacoilComputed />}
      sweetSpot={<TeslacoilTrick build={start} />}
    >
      {defaults.isPending || !build ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TeslacoilPlay build={build} onBuild={setBuild} />
      )}
    </ExhibitFrame>
  );
}

/** The coil's run again and again, for the overview. */
export function TeslacoilPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.teslacoil as TeslacoilRequest | undefined;
  return start ? <TeslacoilPlay build={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how high it gets and when, whether the circuits are in tune, whether the ball would spark. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  build: Build,
  shown: CoilFigures,
  run: CoilRun,
  locale: string,
): string {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.teslacoil.play.status.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const peak = s("peak", {
    u: n(run.peak_kv, 0),
    us: n(run.peak_us, 1),
    pct: n(100 * run.peak_share, 0),
  });
  const tuned = build.tuning_pct === 0 ? s("tuned") : s("detuned", { pct: n(100 * shown.tuned_share, 0) });
  const air = s(run.peak_kv > shown.breaks_kv ? "sparks" : "dark", { breaks: n(shown.breaks_kv, 0) });
  return `${peak} ${tuned} ${air}`;
}

/** The first circuit's tuning, both circuits' coupling, the charge, the loss. */
function BuildSliders({ build, onBuild }: { build: Build; onBuild: (next: Build) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.teslacoil.play.${key}`);
  return (
    <>
      <SliderField
        label={p("tuning")}
        unit="%"
        value={build.tuning_pct}
        min={TUNINGS_PCT[0]}
        max={TUNINGS_PCT[1]}
        step={0.5}
        digits={1}
        marks={[0]}
        hint={p("tuning_hint")}
        onChange={(v) => onBuild({ ...build, tuning_pct: clamp(v, TUNINGS_PCT) })}
      />
      <SliderField
        label={p("coupling")}
        unit=""
        value={build.coupling}
        min={COUPLINGS[0]}
        max={COUPLINGS[1]}
        step={0.01}
        digits={2}
        marks={[0.05, 0.2, 0.6]}
        hint={p("coupling_hint")}
        onChange={(v) => onBuild({ ...build, coupling: clamp(v, COUPLINGS) })}
      />
      <SliderField
        label={p("capacitor")}
        unit="nF"
        value={build.first_nf}
        min={FIRST_NF[0]}
        max={FIRST_NF[1]}
        step={1}
        digits={0}
        hint={p("capacitor_hint")}
        onChange={(v) => onBuild({ ...build, first_nf: clamp(v, FIRST_NF) })}
      />
      <SliderField
        label={p("volts")}
        unit="kV"
        value={build.volts_kv}
        min={VOLTS_KV[0]}
        max={VOLTS_KV[1]}
        step={0.5}
        digits={1}
        hint={p("volts_hint")}
        onChange={(v) => onBuild({ ...build, volts_kv: clamp(v, VOLTS_KV) })}
      />
      <SliderField
        label={p("loss")}
        unit="%"
        value={build.loss_pct}
        min={LOSSES_PCT[0]}
        max={LOSSES_PCT[1]}
        step={0.5}
        digits={1}
        hint={p("loss_hint")}
        onChange={(v) => onBuild({ ...build, loss_pct: clamp(v, LOSSES_PCT) })}
      />
    </>
  );
}

/** What the build comes to. */
function BuildFigures({ shown, run }: { shown: CoilFigures; run: CoilRun }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.teslacoil.play.${key}`, o);
  const swings = formatNumber((shown.handover_us * SECOND_KHZ) / 1000, 1, locale);
  return (
    <Figures
      tiles={[
        { key: "peak", label: p("peak_tile"), value: run.peak_kv, digits: 0, unit: "kV" },
        { key: "ideal", label: p("ideal_tile"), value: shown.ideal_kv, digits: 0, unit: "kV" },
        { key: "gain", label: p("gain_tile"), value: shown.gain, digits: 1 },
        { key: "joules", label: p("joules_tile"), value: shown.joules, digits: shown.joules < 1 ? 2 : 1, unit: "J" },
        {
          key: "handover",
          label: p("handover_tile"),
          value: shown.handover_us,
          digits: 1,
          unit: "µs",
          note: p("handover_note", { n: swings }),
        },
        { key: "low", label: p("low_tile"), value: shown.low_khz, digits: 1, unit: "kHz" },
        { key: "high", label: p("high_tile"), value: shown.high_khz, digits: 1, unit: "kHz" },
        { key: "first", label: p("first_tile"), value: shown.first_uh, digits: 1, unit: "µH" },
        { key: "second", label: p("second_tile"), value: shown.second_mh, digits: 1, unit: "mH" },
      ]}
    />
  );
}

function TeslacoilPlay({
  build,
  onBuild,
  preview = false,
  paused = false,
}: { build: Build; onBuild?: (next: Build) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(preview ? PREVIEW_START_US : 0);
  const shown = useMemo(() => figures(build), [build]);
  const run = useMemo(() => runOf(build), [build]);

  // At the end of the run the gap breaks down anew.
  useFrameLoop(running, (dt) => setClock((c) => (c + dt * US_PER_S) % SPAN_US));

  // A check case's "Set it up": its build, stopped at the highest voltage.
  useCheckSetting("teslacoil", (setting) => {
    if (preview || !onBuild) return false;
    const next = buildFrom(build, setting);
    onBuild(next);
    setRunning(false);
    setClock(runOf(next).peak_us);
    return true;
  });

  const p = (key: string) => t(`experiments.teslacoil.play.${key}`);
  const scene = <CoilView build={build} shown={shown} run={run} clock={clock} />;
  if (preview || !onBuild) return scene;

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <VoltCharts build={build} shown={shown} run={run} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.teslacoil.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* The clock moves this one: it stands once the reader is in the field, or it would type over him. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("time")}
              unit="µs"
              value={clock}
              min={0}
              max={SPAN_US}
              step={0.1}
              digits={1}
              hint={p("time_hint")}
              onChange={(v) => {
                setRunning(false);
                setClock(clamp(v, [0, SPAN_US]));
              }}
            />
          </div>
          <BuildSliders build={build} onBuild={onBuild} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, build, shown, run, locale)}
          </p>
          <BuildFigures shown={shown} run={run} />
        </div>
      </div>
    </WidgetCard>
  );
}
