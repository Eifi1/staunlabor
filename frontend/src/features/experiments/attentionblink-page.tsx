import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AttentionblinkRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AttentionblinkRun } from "./attentionblink-run";
import { AttentionblinkComputed, AttentionblinkModel, AttentionblinkTrick } from "./attentionblink-sections";
import { CurveView, ROW_MS, RowView } from "./attentionblink-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/attentionblink";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { ALONE, MOST_GAP, figures, type Setup } from "./simulate/attentionblink";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, the engine's bounds. */
const PACE_MS = { lowest: 60, highest: 120, step: 10 } as const;
const BUSY_MS = { lowest: 0, highest: 1000, step: 50 } as const;
const FADE_MS = { lowest: 100, highest: 2000, step: 20 } as const;
/** From this share on, a second digit that slips in with the first is what the status speaks of. */
const MANY_SLIP = 0.3;
/** The preview runs this many times slower than the row. */
const SLOWER = 10;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * The blind moment (`experiments.attentionblink`): rows of letters run past, two digits in each, and the visitor often
 * misses the second; beside it a model whose second stage takes one thing at a time, from the browser port
 * (`simulate/attentionblink.ts`, held to the engine by `simulate.test.ts`). No route: the model's start comes with the
 * defaults; the visitor's answers stay on the page.
 */
export function AttentionblinkPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.attentionblink as AttentionblinkRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="attentionblink"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.attentionblink.at.row")}</p>
          <p>{t("experiments.attentionblink.at.private")}</p>
          <p>{t("experiments.attentionblink.at.flicker")}</p>
        </>
      }
      whatHappens={<AttentionblinkModel />}
      computed={<AttentionblinkComputed />}
      sweetSpot={start && <AttentionblinkTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <AttentionblinkRun />
          <ModelCard start={start} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The model's row, slowed down, for the overview: no sign changes in place there. */
export function AttentionblinkPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.attentionblink as AttentionblinkRequest | undefined;
  return start ? <PreviewRow setup={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRow({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [now, setNow] = useState<number>(ROW_MS.from);
  useFrameLoop(running, (dt) => {
    const next = now + (dt * 1000) / SLOWER;
    setNow(next > ROW_MS.to ? ROW_MS.from : next);
  });
  return <RowView setup={setup} now={now} />;
}

/** What the reader is told of the model at this setting. */
function useModelStatus(setup: Setup): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const { wait_ms, slip, seen } = figures(setup);
  const n = (v: number) => formatNumber(v, 0, locale);
  const key = setup.busy_ms === 0 ? "never" : wait_ms === 0 ? "free" : slip > MANY_SLIP ? "slips" : "waits";
  return t(`experiments.attentionblink.play.status.${key}`, {
    seen: n(100 * seen),
    alone: n(100 * ALONE),
    wait: n(wait_ms),
    slip: n(100 * slip),
  });
}

/** When the second digit comes, how long the first keeps the second stage, how fast a trace fades, and what follows. */
function ModelControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.attentionblink.play.${key}`);
  const shown = figures(setup);
  return (
    <>
      <p className="text-sm font-medium text-primary" data-testid="model-says">
        {useModelStatus(setup)}
      </p>
      <SliderField
        label={p("gap")}
        unit=""
        value={setup.gap}
        min={1}
        max={MOST_GAP}
        step={1}
        digits={0}
        marks={[3]}
        hint={p("gap_hint")}
        onChange={(v) => onSetup({ ...setup, gap: Math.round(clamp(v, { lowest: 1, highest: MOST_GAP })) })}
      />
      <SliderField
        label={p("pace")}
        unit="ms"
        value={setup.pace_ms}
        min={PACE_MS.lowest}
        max={PACE_MS.highest}
        step={PACE_MS.step}
        digits={0}
        marks={[100]}
        onChange={(v) => onSetup({ ...setup, pace_ms: clamp(v, PACE_MS) })}
      />
      <SliderField
        label={p("busy")}
        unit="ms"
        value={setup.busy_ms}
        min={BUSY_MS.lowest}
        max={BUSY_MS.highest}
        step={BUSY_MS.step}
        digits={0}
        marks={[600]}
        hint={p("busy_hint")}
        onChange={(v) => onSetup({ ...setup, busy_ms: clamp(v, BUSY_MS) })}
      />
      <SliderField
        label={p("fade")}
        unit="ms"
        value={setup.fade_ms}
        min={FADE_MS.lowest}
        max={FADE_MS.highest}
        step={FADE_MS.step}
        digits={0}
        marks={[420]}
        hint={p("fade_hint")}
        onChange={(v) => onSetup({ ...setup, fade_ms: clamp(v, FADE_MS) })}
      />
      <Figures
        tiles={[
          { key: "after", label: p("after_tile"), value: shown.after_ms, digits: 0, unit: "ms" },
          { key: "slip", label: p("slip_tile"), value: 100 * shown.slip, digits: 0, unit: "%" },
          { key: "left", label: p("left_tile"), value: 100 * shown.left, digits: 0, unit: "%" },
          { key: "seen", label: p("seen_tile"), value: 100 * shown.seen, digits: 0, unit: "%" },
        ]}
      />
    </>
  );
}

/** The model: its row in time, and the share kept over the time between the digits. */
function ModelCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.attentionblink.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);

  // A check case's "Set it up": the model's four settings.
  useCheckSetting("attentionblink", (setting) => {
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    setSetup({ pace_ms: n("pace_ms"), gap: n("gap"), busy_ms: n("busy_ms"), fade_ms: n("fade_ms") });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RowView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption_row")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <CurveView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption_curve")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls setup={setup} onSetup={setSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
