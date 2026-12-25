import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowDownToLine } from "lucide-react";
import { Button, LoadingState, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sinking";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SinkingComputed, SinkingModel, SinkingTrick } from "./sinking-sections";
import { CHART_NOW_STEP_S, PlatformView, SpeedChart, TAIL_S } from "./sinking-views";
import {
  ACCEL_M_S2,
  DROP_M,
  TOP_M_S,
  feltDirection,
  figures,
  direction,
  makePlatform,
  state,
  type Platform,
  type SinkingFigures,
  type State,
} from "./simulate/sinking";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { RestartButton, RunPauseButton } from "./play-controls";

/** The page's sliders: the drop, the start's acceleration and the top speed. */
const DROP = { min: DROP_M[0], max: DROP_M[1] };
const ACCEL = { min: 0.02, max: 1.0 };
const TOP = { min: 0.05, max: 0.5 };
/** The preview stands at the top this long before it sinks again, s. */
const PREVIEW_PAUSE_S = 1;

const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

/** The platform a check case's setting asks for, the rest as `p`. */
function platformOf(p: Platform, setting: CheckSetting): Platform {
  return makePlatform({
    drop_m: clamp(settingNumber(setting, "drop_m", p.drop_m), DROP),
    accel_m_s2: clamp(settingNumber(setting, "accel_m_s2", p.accel_m_s2), { min: ACCEL_M_S2[0], max: ACCEL.max }),
    top_m_s: clamp(settingNumber(setting, "top_m_s", p.top_m_s), { min: TOP_M_S[0], max: TOP.max }),
    eyes_open: settingNumber(setting, "eyes_open", p.eyes_open ? 1 : 0) !== 0,
  });
}

/**
 * Sinking with closed eyes (`experiments.sinking`): a platform sinking into a
 * shaft, the person on it and where the person feels to be, the true and the
 * felt speed against time, from the browser port (`simulate/sinking.ts`, held
 * to the engine by `simulate.test.ts`). No route: the platform comes with the
 * defaults.
 */
export function SinkingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuilt] = useState<Platform | null>(null);
  // Each check case taken is a new run, which starts the case's platform.
  const [session, setSession] = useState(0);
  const p = built ?? defaults.data?.sinking ?? null;
  useCheckSetting("sinking", (setting) => {
    if (!p) return false;
    setBuilt(platformOf(p, setting));
    setSession((n) => n + 1);
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="sinking"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sinking.at.stand")}</p>
          <p>{t("experiments.sinking.at.feel")}</p>
          <p>{t("experiments.sinking.at.here")}</p>
        </>
      }
      whatHappens={<SinkingModel />}
      computed={<SinkingComputed />}
      sweetSpot={p ? <SinkingTrick p={p} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !p ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SinkingPlay key={session} p={p} onBuild={setBuilt} started={session > 0} />
      )}
    </ExhibitFrame>
  );
}

/** The page's platform sinking, standing, and sinking again, for the overview. */
export function SinkingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.sinking;
  return data ? <SinkingPlay p={data} started preview paused={paused} /> : <PreviewPending />;
}

/** The run's clock: naught at the top until started, on to the end of the
 *  felt rising; the preview starts again after a pause. */
function useRun(stopS: number, running: boolean, startedFirst: boolean, preview: boolean) {
  const end = stopS + TAIL_S;
  const [run, setRun] = useState({ t: 0, started: startedFirst });
  useFrameLoop(running && run.started, (dt) =>
    setRun((r) => {
      const t = r.t + dt;
      if (preview && t > end + PREVIEW_PAUSE_S) return { t: 0, started: true };
      // At the end the page stands: the same state, so nothing is drawn again.
      if (!preview && r.t >= end) return r;
      return { ...r, t: preview ? t : Math.min(t, end) };
    }),
  );
  return {
    t: Math.min(run.t, end),
    started: run.started,
    start: () => setRun({ t: 0, started: true }),
    reset: () => setRun({ t: 0, started: false }),
  };
}

function SinkingPlay({
  p,
  onBuild,
  started = false,
  preview = false,
  paused = false,
}: {
  p: Platform;
  onBuild?: (next: Platform) => void;
  started?: boolean;
} & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const f = figures(p);
  const run = useRun(f.stop_s, running, started, preview);
  const s = state(p, run.t);
  const view = <PlatformView p={p} s={s} />;
  if (preview) return view;
  const start = () => {
    run.start();
    setRunning(true);
  };
  return (
    <WidgetCard
      title={t("experiments.sinking.play.title")}
      hint={t("experiments.sinking.play.hint")}
      actions={
        <>
          <Button variant="accent" size="sm" onClick={start}>
            <ArrowDownToLine className="size-4" aria-hidden />
            {t("experiments.sinking.play.start")}
          </Button>
          <RestartButton labels={{ restart: t("experiments.sinking.play.reset") }} onClick={run.reset} />
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.sinking.play.eyes")}
            labelPlacement="above"
            size="sm"
            value={p.eyes_open ? "open" : "closed"}
            onChange={(v: string) => onBuild?.({ ...p, eyes_open: v === "open" })}
            options={(["closed", "open"] as const).map((e) => ({
              value: e,
              label: t(`experiments.sinking.eyes.${e}`),
            }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.sinking.play.caption")}
            </figcaption>
          </figure>
          <SpeedChart p={p} stopS={f.stop_s} now={Math.floor(run.t / CHART_NOW_STEP_S) * CHART_NOW_STEP_S} />
          <p className="text-sm text-secondary">{t("experiments.sinking.chart.hint")}</p>
        </div>
        <div className={SIDE.column}>
          <SinkingControls p={p} onBuild={onBuild} />
          <SinkingStatus p={p} s={s} f={f} started={run.started} />
          <SinkingTiles s={s} f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The drop, the start's acceleration and the top speed. */
function SinkingControls({ p, onBuild }: { p: Platform; onBuild?: (next: Platform) => void }) {
  const { t } = useTranslation();
  const k = (key: string) => t(`experiments.sinking.play.${key}`);
  return (
    <>
      <SliderField
        label={k("drop")}
        unit="m"
        value={p.drop_m}
        min={DROP.min}
        max={DROP.max}
        step={0.05}
        digits={2}
        hint={k("drop_hint")}
        onChange={(v) => onBuild?.({ ...p, drop_m: clamp(v, DROP) })}
      />
      <SliderField
        label={k("accel")}
        unit="m/s²"
        value={p.accel_m_s2}
        min={ACCEL.min}
        max={ACCEL.max}
        step={0.01}
        digits={2}
        hint={k("accel_hint")}
        onChange={(v) => onBuild?.({ ...p, accel_m_s2: clamp(v, ACCEL) })}
      />
      <SliderField
        label={k("top")}
        unit="m/s"
        value={p.top_m_s}
        min={TOP.min}
        max={TOP.max}
        step={0.01}
        digits={2}
        hint={k("top_hint")}
        onChange={(v) => onBuild?.({ ...p, top_m_s: clamp(v, TOP) })}
      />
    </>
  );
}

/** Where it truly goes and where it feels to go now; and why nothing is felt,
 *  where the start is under the threshold or the eyes are open. */
function SinkingStatus({ p, s, f, started }: { p: Platform; s: State; f: SinkingFigures; started: boolean }) {
  const { t } = useTranslation();
  const d = (key: string) => t(`experiments.sinking.directions.${key}`);
  const note = p.eyes_open ? "seeing" : f.noticed ? null : "unnoticed";
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {started
          ? t("experiments.sinking.play.now", { true: d(direction(s.v_m_s, 0)), felt: d(feltDirection(p, s)) })
          : t("experiments.sinking.play.ready")}
      </p>
      {note && <p className="text-sm text-secondary">{t(`experiments.sinking.play.${note}`)}</p>}
    </>
  );
}

/** The time, the true and the felt speed and the specific force now; the
 *  felt speed at the stop and the lowest the person feels, for the platform as set. */
function SinkingTiles({ s, f }: { s: State; f: SinkingFigures }) {
  const { t } = useTranslation();
  const k = (key: string) => t(`experiments.sinking.figures.${key}`);
  const tiles: Tile[] = [
    { key: "time", label: k("time"), value: s.t_s, digits: 1, unit: "s" },
    { key: "speed", label: k("speed"), value: s.v_m_s * 100, digits: 1, unit: "cm/s" },
    { key: "felt", label: k("felt"), value: s.felt_v_m_s * 100, digits: 1, unit: "cm/s" },
    { key: "force", label: k("force"), value: s.specific_force_m_s2, digits: 2, unit: "m/s²" },
    { key: "felt_stop", label: k("felt_stop"), value: f.felt_stop_m_s * 100, digits: 1, unit: "cm/s" },
    { key: "lowest", label: k("lowest"), value: -f.lowest_felt_m * 100, digits: 0, unit: "cm" },
  ];
  return <Figures tiles={tiles} />;
}
