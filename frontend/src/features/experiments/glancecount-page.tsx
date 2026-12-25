import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GlancecountRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/glancecount";
import { ExhibitFrame } from "./exhibit-frame";
import { GlancecountRun } from "./glancecount-run";
import { GlancecountComputed, GlancecountModel, GlancecountTrick } from "./glancecount-sections";
import { AnswersView, SharesView } from "./glancecount-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { MOST_SHOWN, figures, type Setup } from "./simulate/glancecount";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, the engine's bounds. */
const SHOWN = { lowest: 1, highest: MOST_SHOWN, step: 1 } as const;
const TIME_MS = { lowest: 20, highest: 640, step: 20 } as const;
const BITS = { lowest: 2, highest: 6, step: 0.1 } as const;
/** From this share of exact answers on, the status says "mostly". */
const MOSTLY = 0.5;
/** The preview's number goes up by one every so many seconds, to `PREVIEW_MOST` and back to one. */
const PREVIEW_S = 1.5;
const PREVIEW_MOST = 12;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * At a glance (`experiments.glancecount`): dots flash up and the visitor says how many; beside it a model in which a
 * glance yields only so many bits and a rare number costs more of them, from the browser port
 * (`simulate/glancecount.ts`, held to the engine by `simulate.test.ts`). No route: the model's start comes with the
 * defaults; the visitor's answers stay on the page.
 */
export function GlancecountPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.glancecount as GlancecountRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="glancecount"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.glancecount.at.card")}</p>
          <p>{t("experiments.glancecount.at.private")}</p>
          <p>{t("experiments.glancecount.at.flash")}</p>
        </>
      }
      whatHappens={<GlancecountModel />}
      computed={<GlancecountComputed />}
      sweetSpot={start && <GlancecountTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <GlancecountRun />
          <ModelCard start={start} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The model's answers for the overview, dot after dot: one bar at first, then more and more of them. */
export function GlancecountPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glancecount as GlancecountRequest | undefined;
  return start ? <PreviewAnswers start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewAnswers({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((s) => (s + dt) % (PREVIEW_S * PREVIEW_MOST)));
  const shown = 1 + Math.min(PREVIEW_MOST - 1, Math.floor(seconds / PREVIEW_S));
  return <AnswersView setup={{ ...start, shown }} />;
}

/** What the reader is told of the model at this setting. */
function useModelStatus(setup: Setup): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const { bits, need, exact } = figures(setup);
  const key = bits >= need ? "sure" : exact >= MOSTLY ? "mostly" : "estimate";
  return t(`experiments.glancecount.play.status.${key}`, {
    bits: formatNumber(bits, 2, locale),
    need: formatNumber(need, 2, locale),
    exact: formatNumber(100 * exact, 0, locale),
  });
}

/** How many dots, for how long, how much a glance yields, and what follows. */
function ModelControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.glancecount.play.${key}`);
  const shown = figures(setup);
  return (
    <>
      <p className="text-sm font-medium text-primary" data-testid="model-says">
        {useModelStatus(setup)}
      </p>
      <SliderField
        label={p("shown")}
        unit=""
        value={setup.shown}
        min={SHOWN.lowest}
        max={SHOWN.highest}
        step={SHOWN.step}
        digits={0}
        onChange={(v) => onSetup({ ...setup, shown: Math.round(clamp(v, SHOWN)) })}
      />
      <SliderField
        label={p("time")}
        unit="ms"
        value={setup.time_ms}
        min={TIME_MS.lowest}
        max={TIME_MS.highest}
        step={TIME_MS.step}
        digits={0}
        marks={[200]}
        hint={p("time_hint")}
        onChange={(v) => onSetup({ ...setup, time_ms: clamp(v, TIME_MS) })}
      />
      <SliderField
        label={p("most_bits")}
        unit="bit"
        value={setup.most_bits}
        min={BITS.lowest}
        max={BITS.highest}
        step={BITS.step}
        digits={1}
        marks={[2.8, 4.2, 5.7]}
        hint={p("most_bits_hint")}
        onChange={(v) => onSetup({ ...setup, most_bits: clamp(v, BITS) })}
      />
      <Figures
        tiles={[
          { key: "exact", label: p("exact_tile"), value: 100 * shown.exact, digits: 0, unit: "%" },
          { key: "mean", label: p("mean_tile"), value: shown.mean, digits: 1, unit: "" },
          { key: "spread", label: p("spread_tile"), value: 100 * shown.spread, digits: 0, unit: "%" },
          { key: "glance", label: p("glance_tile"), value: shown.glance, digits: 0, unit: "" },
        ]}
      />
    </>
  );
}

/** The model: its answers to one number of dots, and the share of exact ones over all numbers. */
function ModelCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.glancecount.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);

  // A check case's "Set it up": the model's three settings.
  useCheckSetting("glancecount", (setting) => {
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    setSetup({ shown: n("shown"), time_ms: n("time_ms"), most_bits: n("most_bits") });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <AnswersView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption_answers")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <SharesView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption_shares")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls setup={setup} onSetup={setSetup} />
        </div>
      </div>
    </WidgetCard>
  );
}
