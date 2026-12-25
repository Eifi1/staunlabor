import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CoastlineRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/coastline";
import { CoastlineComputed, CoastlineModel, CoastlineTrick } from "./coastline-sections";
import { WalkView } from "./coastline-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { RULER_KM, SHAPES, START, figures, type CoastlineFigures, type Setup } from "./simulate/coastline";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The dividers' way round takes this many seconds, however many strides it has. */
const WALK_S = 5;
/** The preview's strides, km, one after the other: each walk a second, and as long on show as `EACH_S` leaves. */
const PREVIEW_KM = [320, 160, 80, 40, 20] as const;
const PREVIEW_WALK_S = 1;
const EACH_S = 1.6;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));
type Say = (key: string, o?: Record<string, string>) => string;

/**
 * The coast that keeps growing (`experiments.coastline`): dividers walk round Great Britain, and the shorter their stride, the
 * longer the coast; from the browser port (`simulate/coastline.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function CoastlinePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.coastline as CoastlineRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="coastline"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.coastline.at.map")}</p>
          <p>{t("experiments.coastline.at.try")}</p>
        </>
      }
      whatHappens={<CoastlineModel />}
      computed={<CoastlineComputed />}
      sweetSpot={<CoastlineTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WalkCard start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The walk at shorter and shorter strides, for the overview; it stands still with the page's own walk done. */
export function CoastlinePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.coastline as CoastlineRequest | undefined;
  return start ? <PreviewWalk start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewWalk({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  // Null until the first frame, so a preview that never runs shows a whole walk.
  const [clock, setClock] = useState<number | null>(null);
  useFrameLoop(running, (dt) => setClock((c) => ((c ?? 0) + dt) % (EACH_S * PREVIEW_KM.length)));
  const turn = Math.min(PREVIEW_KM.length - 1, Math.floor((clock ?? 0) / EACH_S));
  const ruler = clock === null ? start.ruler_km : PREVIEW_KM[turn];
  const setup = useMemo<Setup>(() => ({ ...start, ruler_km: ruler }), [start, ruler]);
  const shown = useMemo(() => figures(setup), [setup]);
  const progress = clock === null ? 1 : Math.min(1, (clock - turn * EACH_S) / PREVIEW_WALK_S);
  return <WalkView setup={setup} shown={shown} progress={progress} />;
}

/** What the reader is told: the strides and the rest, and what they add up to. */
function statusOf(s: Say, setup: Setup, shown: CoastlineFigures, walking: boolean, locale: string): string {
  const n = (value: number) => formatNumber(value, 0, locale);
  if (walking) return s("walking", { coast: s(`coasts.${setup.shape}`) });
  const values = {
    coast: s(`coasts.${setup.shape}`),
    steps: n(shown.steps),
    ruler: n(setup.ruler_km),
    rest: n(shown.rest_km),
    length: n(shown.length_km),
  };
  return s(shown.rest_km < 0.5 ? "whole" : "done", values);
}

/** The stride and where the walk begins, and what it finds. */
function Controls({
  setup,
  onSetup,
  shown,
  status,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: CoastlineFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.coastline.play.${key}`);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <SliderField
        label={p("ruler")}
        unit="km"
        value={setup.ruler_km}
        min={RULER_KM[0]}
        max={RULER_KM[1]}
        step={1}
        digits={0}
        log
        hint={p("ruler_hint")}
        onChange={(v) => onSetup({ ...setup, ruler_km: Math.round(clamp(v, RULER_KM)) })}
      />
      <SliderField
        label={p("start")}
        unit="%"
        value={setup.start}
        min={START[0]}
        max={START[1]}
        step={5}
        digits={0}
        disabled={setup.shape === "west"}
        hint={p("start_hint")}
        onChange={(v) => onSetup({ ...setup, start: Math.round(clamp(v, START)) })}
      />
      <Figures
        tiles={[
          { key: "length", label: p("length_tile"), value: shown.length_km, digits: 0, unit: "km" },
          { key: "steps", label: p("steps_tile"), value: shown.steps, digits: 0 },
          { key: "rest", label: p("rest_tile"), value: shown.rest_km, digits: 0, unit: "km" },
          { key: "dimension", label: p("dimension_tile"), value: shown.dimension, digits: 2 },
          { key: "halving", label: p("halving_tile"), value: shown.halving_pct, digits: 0, unit: "%" },
        ]}
      />
    </>
  );
}

function WalkCard({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.coastline.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  // How far the dividers have come, 0 to 1; the page opens with the walk done.
  const [progress, setProgress] = useState(1);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => {
    const next = progress + dt / WALK_S;
    setProgress(Math.min(1, next));
    if (next >= 1) setRunning(false);
  });

  /** Another coast, stride or start: its walk stands done at once. */
  const change = (next: Setup) => {
    setSetup(next);
    setProgress(1);
    setRunning(false);
  };

  // A check case's "Set it up": its coast and stride, the walk done.
  useCheckSetting("coastline", (setting) => {
    change({
      shape: SHAPES.find((shape) => shape === setting.shape) ?? setup.shape,
      ruler_km: settingNumber(setting, "ruler_km", setup.ruler_km),
      start: settingNumber(setting, "start", setup.start),
    });
    return true;
  });

  /** On with the walk, or from its start once it has come round. */
  const go = (on: boolean) => {
    if (on && progress >= 1) setProgress(0);
    setRunning(on);
  };
  const status = statusOf(
    (key, o) => t(`experiments.coastline.play.status.${key}`, o ?? {}),
    setup,
    shown,
    progress < 1,
    locale,
  );
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={progress < 1} labels={{ start: p("walk") }} />
          <Button
            variant="secondary"
            size="sm"
            disabled={setup.ruler_km <= RULER_KM[0]}
            onClick={() => change({ ...setup, ruler_km: Math.round(clamp(setup.ruler_km / 2, RULER_KM)) })}
          >
            {p("halve")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("shape")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.shape}
            onChange={(v: string) => change({ ...setup, shape: SHAPES.find((shape) => shape === v) ?? setup.shape })}
            options={SHAPES.map((shape) => ({ value: shape, label: p(`shapes.${shape}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <WalkView setup={setup} shown={shown} progress={progress} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Controls setup={setup} onSetup={change} shown={shown} status={status} />
        </div>
      </div>
    </WidgetCard>
  );
}
