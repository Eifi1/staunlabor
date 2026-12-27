import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WavepowerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/wavepower";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BRAKE,
  DRAFT_M,
  figures,
  HEIGHT_M,
  MOST_SWING_M,
  PERIOD_S,
  type Buoy,
  type BuoyFigures,
} from "./simulate/wavepower";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WavepowerComputed, WavepowerModel, WavepowerTrick } from "./wavepower-sections";
import { SceneView, SHOWN, TraceView } from "./wavepower-views";

/** How near the buoy's own period must come to the wave's to be called in step. */
const IN_STEP = 0.02;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The draught that brings the buoy in step with the wave, to 10 cm as the slider has it. */
const inStep = (buoy: Buoy): Buoy => ({ ...buoy, draft_m: Math.round(10 * figures(buoy).tuned_m) / 10 });

const bestBraked = (buoy: Buoy): Buoy => ({ ...buoy, brake: clamp(figures(buoy).best_brake, BRAKE) });

/**
 * Power from the swell (`experiments.wavepower`): a buoy going up and down in a wave, from the browser port
 * (`simulate/wavepower.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WavepowerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.wavepower as WavepowerRequest | undefined) ?? null;
  const [chosen, setBuoy] = useState<Buoy | null>(null);
  const buoy = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="wavepower"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.wavepower.at.sea")}</p>
          <p>{t("experiments.wavepower.at.you")}</p>
        </>
      }
      whatHappens={<WavepowerModel />}
      computed={<WavepowerComputed />}
      sweetSpot={<WavepowerTrick />}
    >
      {defaults.isPending || !buoy ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WavepowerPlay buoy={buoy} onBuoy={setBuoy} />
      )}
    </ExhibitFrame>
  );
}

/** The buoy in step with the wave, for the overview: there it moves most. */
export function WavepowerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.wavepower as WavepowerRequest | undefined;
  const buoy = useMemo(() => (start ? bestBraked(inStep(start)) : null), [start]);
  return buoy ? <WavepowerPlay buoy={buoy} preview paused={paused} /> : <PreviewPending />;
}

/** The wave, the buoy's draught and the generator's brake, and the two settings worth finding. */
function WavepowerSliders({ buoy, onBuoy }: { buoy: Buoy; onBuoy: (next: Buoy) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.wavepower.play.${key}`);
  return (
    <>
      <SliderField
        label={p("height")}
        unit="m"
        value={buoy.height_m}
        min={HEIGHT_M[0]}
        max={HEIGHT_M[1]}
        step={0.05}
        digits={2}
        hint={p("height_hint")}
        onChange={(v) => onBuoy({ ...buoy, height_m: clamp(v, HEIGHT_M) })}
      />
      <SliderField
        label={p("period")}
        unit="s"
        value={buoy.period_s}
        min={PERIOD_S[0]}
        max={PERIOD_S[1]}
        step={0.1}
        digits={1}
        hint={p("period_hint")}
        onChange={(v) => onBuoy({ ...buoy, period_s: clamp(v, PERIOD_S) })}
      />
      <SliderField
        label={p("draft")}
        unit="m"
        value={buoy.draft_m}
        min={DRAFT_M[0]}
        max={DRAFT_M[1]}
        step={0.1}
        digits={1}
        hint={p("draft_hint")}
        onChange={(v) => onBuoy({ ...buoy, draft_m: clamp(v, DRAFT_M) })}
      />
      <SliderField
        label={p("brake")}
        unit="kN·s/m"
        value={buoy.brake}
        min={BRAKE[0]}
        max={BRAKE[1]}
        step={1}
        digits={1}
        log
        readoutClassName="w-40"
        hint={p("brake_hint")}
        onChange={(v) => onBuoy({ ...buoy, brake: clamp(v, BRAKE) })}
      />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => onBuoy(inStep(buoy))}>
          {p("tune")}
        </Button>
        <Button size="sm" onClick={() => onBuoy(bestBraked(buoy))}>
          {p("best")}
        </Button>
      </div>
    </>
  );
}

/** Which of the page's four sentences holds. */
function stateOf(buoy: Buoy, shown: BuoyFigures): "stops" | "step" | "quick" | "slow" {
  if (!shown.within) return "stops";
  const off = shown.own_s / buoy.period_s - 1;
  if (Math.abs(off) < IN_STEP) return "step";
  return off < 0 ? "quick" : "slow";
}

/** What the wave brings and the buoy takes, in words and in numbers. */
function WavepowerReadout({ buoy, shown }: { buoy: Buoy; shown: BuoyFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.wavepower.play.${key}`, o);
  const number = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const { within } = shown;
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${stateOf(buoy, shown)}`, {
          own: number(shown.own_s),
          period: number(buoy.period_s),
          wide: number(shown.capture_m),
          swing: number(shown.swing_m, 2),
        })}
      </p>
      <Figures
        tiles={[
          { key: "flux", label: p("flux"), value: shown.flux_kw, digits: 1, unit: "kW" },
          { key: "power", label: p("power"), value: within ? shown.power_kw : null, digits: 1, unit: "kW" },
          {
            key: "capture",
            label: p("capture"),
            value: within ? shown.capture_m : null,
            digits: 1,
            unit: "m",
            note: p("capture_note", { most: number(shown.most_m) }),
          },
          {
            key: "own",
            label: p("own"),
            value: shown.own_s,
            digits: 1,
            unit: "s",
            note: p("own_note", { period: number(buoy.period_s) }),
          },
          {
            key: "swing",
            label: p("swing"),
            value: shown.swing_m,
            digits: 2,
            unit: "m",
            tone: within ? "neutral" : "warning",
            note: p("swing_note", { most: number(MOST_SWING_M, 0) }),
          },
          { key: "late", label: p("late"), value: shown.late, digits: 2, note: p("late_note") },
        ]}
      />
    </>
  );
}

function WavepowerPlay({
  buoy,
  onBuoy,
  preview = false,
  paused = false,
}: { buoy: Buoy; onBuoy?: (next: Buoy) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(buoy), [buoy]);
  // The clock may stand past the end of a shorter wave's two periods.
  const seconds = clock % (SHOWN * buoy.period_s);

  useFrameLoop(running, (dt) => setClock((now) => (now + dt) % (SHOWN * buoy.period_s)));

  // A check case's "Set it up": its wave and its buoy.
  useCheckSetting("wavepower", (setting) => {
    if (preview || !onBuoy) return false;
    onBuoy({
      height_m: settingNumber(setting, "height_m", buoy.height_m),
      period_s: settingNumber(setting, "period_s", buoy.period_s),
      draft_m: settingNumber(setting, "draft_m", buoy.draft_m),
      brake: settingNumber(setting, "brake", buoy.brake),
    });
    if (startsRunning()) setRunning(true);
    return true;
  });

  const scene = <SceneView buoy={buoy} shown={shown} t={seconds} />;
  if (preview || !onBuoy) return scene;

  const p = (key: string) => t(`experiments.wavepower.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setClock(0)} />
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
            <TraceView buoy={buoy} t={seconds} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.wavepower.chart.trace_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WavepowerSliders buoy={buoy} onBuoy={onBuoy} />
          <WavepowerReadout buoy={buoy} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
