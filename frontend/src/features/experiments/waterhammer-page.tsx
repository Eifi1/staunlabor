import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { WaterhammerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/waterhammer";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BOUNDS,
  figures,
  MATERIALS,
  REACHES,
  simulate,
  type HammerFigures,
  type Pipe,
  type PipeMaterial,
  type Run,
} from "./simulate/waterhammer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WaterhammerComputed, WaterhammerModel, WaterhammerTrick } from "./waterhammer-sections";
import { PipeView } from "./waterhammer-views";

/** The run takes at least this long on the page, s; a slow tap's longer, so that the pipe's colours change no faster than
 *  this many times a second (WCAG 2.3.1 allows three flashes). */
const PLAY_S = 10;
const PER_SECOND = 2.5;
/** The preview's run rests this long once it is drawn, as a share of the run. */
const PREVIEW_REST = 0.2;

type Setting = Exclude<keyof Pipe, "material">;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

/** How long the run is played, s: a wave there and back twice, 4 · REACHES steps, is one change of colour and back. */
const playSeconds = (run: Run) => Math.max(PLAY_S, (run.bar.length - 1) / (4 * REACHES) / PER_SECOND);

/**
 * The blow in the water pipe (`experiments.waterhammer`): a tap shut on running water, the pressure wave in the pipe and the
 * gap it tears, from the browser port (`simulate/waterhammer.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function WaterhammerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.waterhammer as WaterhammerRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="waterhammer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.waterhammer.at.wall")}</p>
          <p>{t("experiments.waterhammer.at.you")}</p>
        </>
      }
      whatHappens={<WaterhammerModel />}
      computed={<WaterhammerComputed />}
      sweetSpot={<WaterhammerTrick pipe={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HammerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wave running again and again, for the overview. */
export function WaterhammerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.waterhammer as WaterhammerRequest | undefined;
  return start ? <HammerPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function Status({ pipe, f }: { pipe: Pipe; f: HammerFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const values: Record<string, string> = {
    close: n(pipe.close_ms),
    round: n(f.round_ms, 1),
    surge: n(f.surge_bar, 1),
  };
  const s = (key: string) => t(`experiments.waterhammer.play.status.${key}`, values);
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {s(pipe.close_ms <= f.round_ms ? "full" : "part")}
      {f.gap_mm > 0 && ` ${s("torn")}`}
    </p>
  );
}

/** A slider's setting: its key, unit, step, digits and marks. */
interface SliderRow {
  key: Setting;
  unit: string;
  step: number;
  digits: number;
  marks: number[];
  log?: boolean;
}

const SLIDERS: SliderRow[] = [
  { key: "close_ms", unit: "ms", step: 1, digits: 0, marks: [5, 100], log: true },
  { key: "speed_m_s", unit: "m/s", step: 0.1, digits: 1, marks: [1.5] },
  { key: "length_m", unit: "m", step: 0.5, digits: 1, marks: [10] },
  { key: "bore_mm", unit: "mm", step: 1, digits: 0, marks: [13] },
  { key: "wall_mm", unit: "mm", step: 0.1, digits: 1, marks: [1] },
  { key: "main_bar", unit: "bar", step: 0.1, digits: 1, marks: [3] },
];

function Sliders({ pipe, onChange }: { pipe: Pipe; onChange: (next: Pipe) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {SLIDERS.map(({ key, unit, step, digits, marks, log }) => (
        <SliderField
          key={key}
          label={t(`experiments.waterhammer.play.${key}`)}
          unit={unit}
          value={pipe[key]}
          min={BOUNDS[key][0]}
          max={BOUNDS[key][1]}
          step={step}
          digits={digits}
          marks={marks}
          log={log}
          hint={t(`experiments.waterhammer.play.${key}_hint`)}
          onChange={(v) => onChange({ ...pipe, [key]: clamp(v, ...BOUNDS[key]) })}
        />
      ))}
    </>
  );
}

function Tiles({ f }: { f: HammerFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.waterhammer.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "surge", label: p("surge"), value: f.surge_bar, digits: 1, unit: "bar" },
        { key: "force", label: p("force"), value: f.force_n, digits: 0, unit: "N", note: p("force_note") },
        { key: "wave", label: p("wave"), value: f.wave_m_s, digits: 0, unit: "m/s" },
        { key: "round", label: p("round"), value: f.round_ms, digits: 1, unit: "ms" },
        { key: "highest", label: p("highest"), value: f.highest_bar, digits: 1, unit: "bar", note: p("highest_note") },
        { key: "gap", label: p("gap"), value: f.gap_mm, digits: 1, unit: "mm", note: p("gap_note") },
      ]}
    />
  );
}

function HammerPlay({ start, preview = false, paused = false }: { start: Pipe } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The whole run stands there at first, so that a slider shows its effect at once; the run button shuts the tap.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [pipe, setPipe] = useState<Pipe>(start);
  /** How much of the run is drawn, naught to one; the preview counts on a little, to rest. */
  const [share, setShare] = useState<number>(preview ? 0 : 1);
  const run = useMemo(() => simulate(pipe), [pipe]);
  const f = useMemo(() => figures(pipe, run), [pipe, run]);
  const seconds = playSeconds(run);
  const over = share >= 1;

  useFrameLoop(running && (preview || !over), (dt) =>
    setShare((was) => {
      if (preview) return was > 1 + PREVIEW_REST ? 0 : was + dt / seconds;
      return Math.min(1, was + dt / seconds);
    }),
  );

  const show = (next: Pipe) => {
    setPipe(next);
    setShare(1);
    setRunning(false);
  };
  /** Run: on from here, or the tap shut anew where the run is complete. */
  const play = (on: boolean) => {
    if (on && over) setShare(0);
    setRunning(on);
  };

  // A check case's "Set it up": its pipe, the whole run drawn.
  useCheckSetting("waterhammer", (setting) => {
    if (preview) return false;
    const next: Pipe = { ...pipe, material: MATERIALS.find((of) => of === setting.material) ?? pipe.material };
    for (const { key } of SLIDERS) next[key] = clamp(settingNumber(setting, key, pipe[key]), ...BOUNDS[key]);
    show(next);
    return true;
  });

  const steps = run.bar.length - 1;
  const scene = <PipeView pipe={pipe} run={run} f={f} at={Math.round(Math.min(1, share) * steps)} />;
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.waterhammer.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={play} started={share > 0 && !over} />
          <RestartButton onClick={() => setShare(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("material")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={pipe.material}
            onChange={(material: PipeMaterial) => show({ ...pipe, material })}
            options={MATERIALS.map((of) => ({ value: of, label: p(`materials.${of}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { ms: formatNumber(steps * run.step_ms, 0, locale), s: formatNumber(seconds, 0, locale) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status pipe={pipe} f={f} />
          <Sliders pipe={pipe} onChange={show} />
          <Tiles f={f} />
        </div>
      </div>
    </WidgetCard>
  );
}
