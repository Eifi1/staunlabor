import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { Shuffle } from "lucide-react";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PolymerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/polymer";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PolymerComputed, PolymerModel, PolymerTrick } from "./polymer-sections";
import { LengthsView, SceneView } from "./polymer-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEAST_BALANCE,
  MOST_PROGRESS,
  run,
  THREAD_LENGTH,
  type Batch,
  type PolymerFigures,
} from "./simulate/polymer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The film: the free red hands become ten times fewer in so many seconds. */
const TENTH_S = 4;
/** The preview's film goes once through, then rests on its thread. */
const PREVIEW_S = 14;
/** The mixtures the buttons set: the red hands for each blue one, and those on three-handed molecules. */
const MIXES = {
  even: { balance: 1, branched: 0 },
  few: { balance: 0.99, branched: 0 },
  three: { balance: 1, branched: 0.1 },
} as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The share joined after `seconds` more of the film. */
const later = (progress: number, seconds: number) =>
  Math.min(MOST_PROGRESS, 1 - (1 - progress) * 10 ** (-seconds / TENTH_S));

/** The beaker a check case asks for, over the reader's. */
function batchFrom(current: Batch, setting: CheckSetting): Batch {
  const n = (key: keyof Batch) => settingNumber(setting, key, current[key]);
  return { progress: n("progress"), balance: n("balance"), branched: n("branched"), seed: n("seed") };
}

/**
 * A thread out of a beaker (`experiments.polymer`): 1200 molecules that join hands at
 * random, whose chains get long only at the very end, from the browser port
 * (`simulate/polymer.ts`, held to the engine by `simulate.test.ts`). No route: the start
 * comes with the defaults.
 */
export function PolymerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.polymer as PolymerRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="polymer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.polymer.at.hands")}</p>
          <p>{t("experiments.polymer.at.rod")}</p>
          <p>{t("experiments.polymer.at.play")}</p>
        </>
      }
      whatHappens={<PolymerModel />}
      computed={<PolymerComputed />}
      sweetSpot={<PolymerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PolymerBench start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The reader's beaker. Held here and not by the page: the film changes it at every frame,
 * and the page's equations would all be set anew each time. */
function PolymerBench({ start }: { start: Batch }) {
  const [batch, setBatch] = useState<Batch>(start);
  return <PolymerPlay batch={batch} onBatch={setBatch} />;
}

/** The soup turning into chains and the rod drawing a thread, again and again, for the overview. */
export function PolymerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.polymer as PolymerRequest | undefined;
  return start ? <PolymerPlay batch={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: a net, a thread, chains too short, or a mixture that never makes one. */
function useStatus(shown: PolymerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.polymer.play.status.${key}`, values);
  if (shown.joins === 0) return s("none");
  if (shown.state === "net") {
    return s("net", { gel: n(100 * (shown.gel_at ?? 1), 1), share: n((100 * shown.largest) / shown.start) });
  }
  const now = { start: n(shown.start), left: n(shown.left), mean: n(shown.mean, 1) };
  if (shown.at_most !== null && shown.gel_at === null && shown.at_most < THREAD_LENGTH) {
    return s("stuck", { ...now, most: n(shown.at_most, shown.at_most < 10 ? 1 : 0) });
  }
  return s(shown.left === 1 ? "one" : shown.state, now);
}

/** The figures beside the beaker. */
function useTiles(shown: PolymerFigures): Tile[] {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.polymer.play.${key}`, values);
  const { at_most, gel_at } = shown;
  return [
    {
      key: "left",
      label: p("left_tile"),
      value: shown.left,
      digits: 0,
      note: p("left_note", { start: formatNumber(shown.start, 0, locale) }),
    },
    { key: "mean", label: p("mean_tile"), value: shown.mean, digits: 1 },
    { key: "largest", label: p("largest_tile"), value: shown.largest, digits: 0 },
    { key: "alone", label: p("alone_tile"), value: shown.alone, digits: 0 },
    { key: "mass", label: p("mass_tile"), value: shown.mass, digits: 0, unit: "g/mol", note: p("mass_note") },
    {
      key: "most",
      label: p("most_tile"),
      value: at_most,
      digits: 0,
      note: at_most === null ? p("most_note") : undefined,
    },
    {
      key: "net",
      label: p("net_tile"),
      value: gel_at === null ? null : 100 * gel_at,
      digits: 1,
      unit: "%",
      note: gel_at === null ? p("net_note") : undefined,
    },
  ];
}

/** How far the joining has gone, the mixture, what is seen and the figures, beside the views. */
function PolymerControls({
  batch,
  onBatch,
  shown,
}: {
  batch: Batch;
  onBatch: (next: Partial<Batch>) => void;
  shown: PolymerFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.polymer.play.${key}`);
  const tiles = useTiles(shown);
  return (
    <>
      <SliderField
        label={p("progress")}
        unit="%"
        value={100 * batch.progress}
        min={0}
        max={100 * MOST_PROGRESS}
        step={0.1}
        digits={1}
        marks={[50, 90]}
        hint={p("progress_hint")}
        onChange={(v) => onBatch({ progress: clamp(v / 100, 0, MOST_PROGRESS) })}
      />
      <SliderField
        label={p("balance")}
        unit=""
        value={100 * batch.balance}
        min={100 * LEAST_BALANCE}
        max={100}
        step={0.5}
        digits={1}
        hint={p("balance_hint")}
        onChange={(v) => onBatch({ balance: clamp(v / 100, LEAST_BALANCE, 1) })}
      />
      <SliderField
        label={p("branched")}
        unit="%"
        value={100 * batch.branched}
        min={0}
        max={100}
        step={1}
        digits={0}
        hint={p("branched_hint")}
        onChange={(v) => onBatch({ branched: clamp(v / 100, 0, 1) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {useStatus(shown)}
      </p>
      <Figures tiles={tiles} />
    </>
  );
}

/** The three mixtures as buttons, above the views. */
function PolymerMixes({ onBatch }: { onBatch: (next: Partial<Batch>) => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-secondary">{t("experiments.polymer.play.mix")}</span>
      {(Object.keys(MIXES) as (keyof typeof MIXES)[]).map((key) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onBatch(MIXES[key])}>
          {t(`experiments.polymer.play.${key}`)}
        </Button>
      ))}
    </div>
  );
}

function PolymerPlay({
  batch,
  onBatch,
  preview = false,
  paused = false,
}: { batch: Batch; onBatch?: (next: Batch) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const { balance, branched, seed } = batch;
  const progress = preview ? later(0, clock % PREVIEW_S) : batch.progress;
  const at = useMemo<Batch>(() => ({ progress, balance, branched, seed }), [progress, balance, branched, seed]);
  const beaker = useMemo(() => run(at), [at]);
  const shown = useMemo(() => figures(at, beaker), [at, beaker]);

  useFrameLoop(running, (dt) => {
    if (preview || !onBatch) {
      setClock((c) => c + dt);
      return;
    }
    const next = later(batch.progress, dt);
    onBatch({ ...batch, progress: next });
    if (next >= MOST_PROGRESS) setRunning(false);
  });

  /** A slider or a button: the reader's own setting, so the film stops where it is moved. */
  const change = (next: Partial<Batch>) => {
    if (next.progress !== undefined) setRunning(false);
    onBatch?.({ ...batch, ...next });
  };

  // A check case's "Set it up": its beaker, stopped.
  useCheckSetting("polymer", (setting) => {
    if (preview || !onBatch) return false;
    onBatch(batchFrom(batch, setting));
    setRunning(false);
    return true;
  });

  const scene = <SceneView beaker={beaker} shown={shown} />;
  if (preview || !onBatch) return scene;

  const p = (key: string) => t(`experiments.polymer.play.${key}`);
  /** From the start again where all hands are taken; without motion, straight to the end. */
  const toggle = (on: boolean) => {
    if (on && !startsRunning()) {
      onBatch({ ...batch, progress: MOST_PROGRESS });
      return;
    }
    if (on && batch.progress >= MOST_PROGRESS) onBatch({ ...batch, progress: 0 });
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={toggle} started={batch.progress > 0} />
          <RestartButton onClick={() => onBatch({ ...batch, progress: 0 })} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => change({ seed: (seed + 1) % 0xffffffff })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <PolymerMixes onBatch={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LengthsView beaker={beaker} batch={at} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.polymer.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PolymerControls batch={batch} onBatch={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
