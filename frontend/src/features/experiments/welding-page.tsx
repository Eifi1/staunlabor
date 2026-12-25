import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WeldingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/welding";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FASTEST_MM_S,
  figures,
  LEAST_A,
  MOST_A,
  SLOWEST_MM_S,
  THICKEST_MM,
  THINNEST_MM,
  type Setup,
  type WeldingFigures,
} from "./simulate/welding";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WeldingComputed, WeldingModel, WeldingTrick } from "./welding-sections";
import { PaceChart, SceneView, SEAM_MM } from "./welding-views";

/** The arc travels so many times faster on the screen than at the joint. */
const TIMES = 3;
/** How long the preview shows the finished seam before it begins again, s. */
const HOLD_S = 2;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** A slider's value on its step, free of the rounding a sum leaves. */
const onStep = (v: number, step: number) => Math.round(v / step) / Math.round(1 / step);

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    plate_mm: settingNumber(setting, "plate_mm", current.plate_mm),
    current_a: settingNumber(setting, "current_a", current.current_a),
    speed_mm_s: settingNumber(setting, "speed_mm_s", current.speed_mm_s),
  };
}

/**
 * The seam of liquid steel (`experiments.welding`): an arc travels along the joint between two plates, and its pool
 * reaches the underside, stops short of it or falls out, from the browser port (`simulate/welding.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WeldingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.welding as WeldingRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="welding"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.welding.at.arc")}</p>
          <p>{t("experiments.welding.at.joint")}</p>
          <p>{t("experiments.welding.at.you")}</p>
        </>
      }
      whatHappens={<WeldingModel />}
      computed={<WeldingComputed />}
      sweetSpot={<WeldingTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WeldingPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The arc welding the joint, over and over, for the overview. */
export function WeldingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.welding as WeldingRequest | undefined;
  return start ? <WeldingPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The arc's pace, the current and the plates. */
function WeldingSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.welding.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="mm/s"
        value={setup.speed_mm_s}
        min={SLOWEST_MM_S}
        max={FASTEST_MM_S}
        step={0.05}
        digits={2}
        log
        marks={[3, 10]}
        hint={p("speed_hint")}
        onChange={(v) => onSetup({ speed_mm_s: clamp(onStep(v, 0.05), SLOWEST_MM_S, FASTEST_MM_S) })}
      />
      <SliderField
        label={p("current")}
        unit="A"
        value={setup.current_a}
        min={LEAST_A}
        max={MOST_A}
        step={10}
        digits={0}
        marks={[200, 300]}
        hint={p("current_hint")}
        onChange={(v) => onSetup({ current_a: clamp(Math.round(v), LEAST_A, MOST_A) })}
      />
      <SliderField
        label={p("plate")}
        unit="mm"
        value={setup.plate_mm}
        min={THINNEST_MM}
        max={THICKEST_MM}
        step={0.5}
        digits={1}
        marks={[5, 8]}
        hint={p("plate_hint")}
        onChange={(v) => onSetup({ plate_mm: clamp(onStep(v, 0.5), THINNEST_MM, THICKEST_MM) })}
      />
    </>
  );
}

/** How it stands, in words, and the seam in numbers. */
function WeldingReadout({
  setup,
  shown,
  stands,
}: {
  setup: Setup;
  shown: WeldingFigures;
  stands: "off" | "runs" | WeldingFigures["outcome"];
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.welding.play.${key}`, o);
  const two = (v: number) => formatNumber(v, 2, locale);
  const tile = (key: string, value: number, unit: string, note?: string) => ({
    key,
    label: p(key),
    value,
    digits: 2,
    unit,
    note,
  });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${stands}`, {
          depth: two(shown.depth_mm),
          plate: formatNumber(setup.plate_mm, 1, locale),
          root: two(shown.root_mm),
          bears: two(shown.bears_mm),
        })}
      </p>
      <Figures
        tiles={[
          tile("depth", shown.depth_mm, "mm"),
          tile("energy", shown.energy_kj_mm, "kJ/mm", p("energy_note")),
          tile("top", shown.top_mm, "mm"),
          tile("root", shown.root_mm, "mm"),
          tile("least", shown.least_mm_s, "mm/s", p("least_note")),
          tile("most", shown.most_mm_s, "mm/s", p("most_note")),
        ]}
      />
    </>
  );
}

function WeldingPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  /** How far the arc has come along the joint, mm; `null` before it is struck. */
  const [mm, setMm] = useState<number | null>(preview ? 0 : null);
  const shown = useMemo(() => figures(setup), [setup]);
  const on = mm !== null;
  const done = on && mm >= SEAM_MM;
  const pace = TIMES * setup.speed_mm_s;

  useFrameLoop(running && on && (preview || !done), (dt) => {
    const next = (mm ?? 0) + pace * Math.min(dt, MOST_FRAME_S);
    setMm(preview && next > SEAM_MM + HOLD_S * pace ? 0 : next);
  });

  /** Strikes the arc: in motion, or for reduced motion straight to the finished seam. */
  const weld = () => {
    const moves = startsRunning();
    setMm(moves ? 0 : SEAM_MM);
    if (moves) setRunning(true);
  };
  /** Another pace, current or plate is a new trial: two plates side by side again. */
  const change = (part: Partial<Setup>) => {
    setMm(null);
    onSetup?.({ ...setup, ...part });
  };

  useCheckSetting("welding", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    weld();
    return true;
  });

  const scene = <SceneView setup={setup} mm={mm === null ? null : Math.min(mm, SEAM_MM)} done={done} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.welding.play.${key}`);
  const underWay = on ? "runs" : "off";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={on && !done} onClick={weld}>
            {p("weld")}
          </Button>
          <RunPauseButton running={running && on && !done} disabled={!on || done} onRunningChange={setRunning} />
          <RestartButton onClick={() => setMm(null)} />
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
            <PaceChart setup={setup} along="current_a" label={t("experiments.welding.view_current")} marked />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.welding.chart.current_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <WeldingSliders setup={setup} onSetup={change} />
          <WeldingReadout setup={setup} shown={shown} stands={done ? shown.outcome : underWay} />
        </div>
      </div>
    </WidgetCard>
  );
}
