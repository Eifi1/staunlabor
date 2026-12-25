import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NeckercubeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/neckercube";
import { ExhibitFrame } from "./exhibit-frame";
import { NeckercubeRun } from "./neckercube-run";
import { NeckercubeComputed, NeckercubeModel, NeckercubeTrick } from "./neckercube-sections";
import { ModelView, WaitsView } from "./neckercube-views";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { EARLY_S, RUN_S, figures, run, waits, type NeckerFigures, type Rivalry } from "./simulate/neckercube";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The model's first run: this draw's, whose waits are near the middle of what eight draws gave. */
const FIRST_SEED = 2;
/** Where in the run the page opens, s: the numbers begin after the first minute, the curves show half a minute. */
const OPEN_S = EARLY_S + 30;
/** How long the preview's run is, s. */
const PREVIEW_S = 180;

/** The sliders: their ends are the engine's, and a value worth finding. */
const SLIDERS = [
  { key: "fatigue", unit: "", min: 0, max: 1, step: 0.05, digits: 2, marks: [0.25, 0.9] },
  { key: "noise", unit: "", min: 0, max: 0.35, step: 0.01, digits: 2, marks: [0.15] },
  { key: "grip", unit: "", min: 1, max: 2, step: 0.05, digits: 2, marks: [1.75] },
  { key: "recover_s", unit: "s", min: 1, max: 8, step: 0.5, digits: 1, marks: [3] },
] as const;

/**
 * The cube that flips by itself (`experiments.neckercube`): the visitor looks at twelve lines for a minute and presses
 * at every flip; a model of two readings, from the browser port (`simulate/neckercube.ts`, held to the engine by
 * `simulate.test.ts`), says why they flip. No route: the model's start comes with the defaults; the visitor's presses
 * stay on the page.
 */
export function NeckercubePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.neckercube as NeckercubeRequest | undefined) ?? null;
  const [chosen, setRivalry] = useState<Rivalry | null>(null);
  const rivalry = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="neckercube"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.neckercube.at.lines")}</p>
          <p>{t("experiments.neckercube.at.do")}</p>
          <p>{t("experiments.neckercube.at.private")}</p>
        </>
      }
      whatHappens={<NeckercubeModel />}
      computed={<NeckercubeComputed />}
      sweetSpot={start && <NeckercubeTrick start={start} seed={FIRST_SEED} />}
    >
      {defaults.isPending || !rivalry ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <NeckercubeRun />
          <ModelCard rivalry={rivalry} onRivalry={setRivalry} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The model reading the drawing, for the overview. */
export function NeckercubePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.neckercube as NeckercubeRequest | undefined;
  return start ? <PreviewRun rivalry={start} paused={paused} /> : <PreviewPending />;
}

function PreviewRun({ rivalry, paused }: { rivalry: Rivalry; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(OPEN_S);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt < PREVIEW_S ? c + dt : OPEN_S)));
  const done = useMemo(() => run(rivalry, FIRST_SEED, PREVIEW_S), [rivalry]);
  return <ModelView run={done} time={clock} />;
}

/** What the reader is told of the model: whether it flips at all, how evenly, and what it would do without jolts. */
function useModelStatus(shown: NeckerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.neckercube.play.status.${key}`, values);
  const n = (value: number | null) => formatNumber(value ?? 0, 1, locale);
  const { reading, own_s } = shown;
  if (reading.mean_s === null) return s(shown.per_minute === 0 ? "still" : "seldom");
  const values = { mean: n(reading.mean_s), shape: n(reading.shape), own: n(own_s) };
  if (reading.shape === null) return s("clock", values);
  return s(own_s === null ? "needs" : "both", values);
}

/** The model's four settings and its figures. */
function ModelControls({
  rivalry,
  shown,
  onRivalry,
}: {
  rivalry: Rivalry;
  shown: NeckerFigures;
  onRivalry: (next: Rivalry) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.neckercube.play.${key}`);
  const { reading, per_minute, own_s } = shown;
  const seconds = { digits: 1, unit: "s" };
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {useModelStatus(shown)}
      </p>
      {SLIDERS.map(({ key, marks, ...slider }) => (
        <SliderField
          key={key}
          {...slider}
          label={p(key)}
          hint={p(`${key}_hint`)}
          value={rivalry[key]}
          marks={marks}
          onChange={(v) => onRivalry({ ...rivalry, [key]: Math.min(slider.max, Math.max(slider.min, v)) })}
        />
      ))}
      <Figures
        tiles={[
          { key: "mean", label: p("mean_tile"), value: reading.mean_s, ...seconds },
          { key: "scatter", label: p("scatter_tile"), value: reading.scatter_s, ...seconds },
          { key: "shape", label: p("shape_tile"), value: reading.shape, digits: 1, note: p("shape_note") },
          { key: "likely", label: p("likely_tile"), value: reading.likely_s, ...seconds },
          { key: "often", label: p("often_tile"), value: per_minute, digits: 1 },
          {
            key: "own",
            label: p("own_tile"),
            value: own_s,
            ...seconds,
            note: own_s === null ? p("own_never") : undefined,
          },
        ]}
      />
    </>
  );
}

/** The model at the same drawing: its run, its waits and its settings. */
function ModelCard({ rivalry, onRivalry }: { rivalry: Rivalry; onRivalry: (next: Rivalry) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.neckercube.play.${key}`);
  const [seed, setSeed] = useState(FIRST_SEED);
  const [clock, setClock] = useState<number>(OPEN_S);
  // It waits for its button: the cube above is to be looked at in peace.
  const { running, setRunning } = useRunning({ initially: false });
  useFrameLoop(running, (dt) => setClock((c) => (c + dt < RUN_S ? c + dt : OPEN_S)));
  // Ten minutes of the model take a phone a moment: the sliders do not wait for them.
  const settled = useDeferredValue(rivalry);
  const done = useMemo(() => run(settled, seed, RUN_S), [settled, seed]);
  const shown = useMemo(() => figures(settled, done.flips), [settled, done]);
  const row = useMemo(() => waits(done.flips.filter((at) => at > EARLY_S)), [done]);

  // A check case's "Set it up": the model's four settings, over the draw the case was computed with.
  useCheckSetting("neckercube", (setting) => {
    setSeed(FIRST_SEED);
    onRivalry({
      fatigue: settingNumber(setting, "fatigue", rivalry.fatigue),
      noise: settingNumber(setting, "noise", rivalry.noise),
      grip: settingNumber(setting, "grip", rivalry.grip),
      recover_s: settingNumber(setting, "recover_s", rivalry.recover_s),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock !== OPEN_S} />
          <IconAction icon={Shuffle} label={p("again")} variant="secondary" onClick={() => setSeed((s) => s + 1)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ModelView run={done} time={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <WaitsView waits={row} reading={shown.reading} label={t("experiments.neckercube.view_waits")} />
            <figcaption className="text-center text-caption text-muted">{p("waits_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls rivalry={rivalry} shown={shown} onRivalry={onRivalry} />
        </div>
      </div>
    </WidgetCard>
  );
}
