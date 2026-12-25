import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Merge, Scissors } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/penrose";
import { ExhibitFrame } from "./exhibit-frame";
import { PenroseComputed, PenroseModel, PenroseTrick } from "./penrose-sections";
import { PatchView, TileLegend, type Marks } from "./penrose-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { FIGURES, MOST_STEPS, PHI, STARTS, figures, type Figure, type Start } from "./simulate/penrose";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the start, the cuts, what the tiles carry, the
 *  figure ringed (none: `"none"`) and the zoom. */
interface Setup {
  start: Start;
  steps: number;
  marks: Marks;
  figure: Figure | "none";
  zoom: number;
}

const MARKS: readonly Marks[] = ["none", "arcs", "halves"];
const RINGED: readonly (Figure | "none")[] = ["none", ...FIGURES];
/** The zoom's ends: the whole patch, and an eighth of it across. */
const ZOOM_MOST = 8;
/** The preview: a cut every so many seconds up to this many, held, then again. */
const PREVIEW_EVERY_S = 1.2;
const PREVIEW_STEPS = 5;

type Translate = (key: string, values?: Record<string, unknown>) => string;

/** What the line under the patch says. */
function statusOf(t: Translate, locale: string, setup: Setup): string {
  const f = figures(setup.start, setup.steps);
  const s = (key: string, values?: Record<string, unknown>) => t(`experiments.penrose.play.status.${key}`, values);
  if (setup.steps === 0) return s(setup.start);
  return s("cut", {
    steps: formatNumber(setup.steps, 0, locale),
    kites: formatNumber(f.kites, 0, locale),
    darts: formatNumber(f.darts, 0, locale),
    ratio: formatNumber(f.kites_per_dart ?? 0, 4, locale),
    phi: formatNumber(PHI, 4, locale),
  });
}

/**
 * Kites and darts (`experiments.penrose`): the sun or the star cut again and
 * again into smaller kites and darts by the browser port (`simulate/penrose.ts`,
 * held to the engine by `simulate.test.ts`), the tiles counted at every cut and
 * the vertices of one figure ringed. No route. Nothing is held back: "Cut"
 * reaches the page's question, five cuts, and the figures show its answer
 * (the rule of 2026-12-15).
 */
export function PenrosePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const first = defaults.data?.penrose;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup: Setup | null =
    chosen ?? (first ? { start: first.start, steps: first.steps, marks: "none", figure: "none", zoom: 1 } : null);
  // A check case's "Set it up": the start and the cuts.
  useCheckSetting("penrose", (asked: CheckSetting) => {
    if (!setup) return false;
    const start = STARTS.find((s) => s === asked.start) ?? setup.start;
    const steps = Math.min(MOST_STEPS, Math.max(0, Math.round(settingNumber(asked, "steps", setup.steps))));
    setSetup({ ...setup, start, steps });
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="penrose"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.penrose.at.pieces")}</p>
          <p>{t("experiments.penrose.at.lay")}</p>
          <p>{t("experiments.penrose.at.count")}</p>
        </>
      }
      whatHappens={<PenroseModel />}
      computed={<PenroseComputed />}
      sweetSpot={<PenroseTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PatchCard setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The start, above the patch. */
function Choices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.penrose.play.${key}`);
  return (
    <ToggleGroup
      label={p("start")}
      labelPlacement="above"
      size="sm"
      value={setup.start}
      onChange={(s: Start) => onSetup({ ...setup, start: s })}
      options={STARTS.map((s) => ({ value: s, label: p(`starts.${s}`) }))}
    />
  );
}

/** The card's buttons: cut once more, or put the last cut's pieces together again. */
function PatchActions({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.penrose.play.${key}`);
  return (
    <>
      <Button
        size="sm"
        disabled={setup.steps >= MOST_STEPS}
        onClick={() => onSetup({ ...setup, steps: setup.steps + 1 })}
      >
        <Scissors className="size-4" aria-hidden />
        {p("cut")}
      </Button>
      <Button
        size="sm"
        variant="secondary"
        disabled={setup.steps <= 0}
        onClick={() => onSetup({ ...setup, steps: setup.steps - 1 })}
      >
        <Merge className="size-4" aria-hidden />
        {p("join")}
      </Button>
    </>
  );
}

/** What the tiles carry, the figure ringed and the zoom. */
function Looks({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.penrose.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("marks")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.marks}
        onChange={(m: Marks) => onSetup({ ...setup, marks: m })}
        options={MARKS.map((m) => ({ value: m, label: p(`marks_of.${m}`) }))}
      />
      <ToggleGroup
        label={p("figure")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.figure}
        onChange={(f: Figure | "none") => onSetup({ ...setup, figure: f })}
        options={RINGED.map((f) => ({ value: f, label: p(`figures.${f}`) }))}
      />
      <SliderField
        label={p("zoom")}
        unit="×"
        value={setup.zoom}
        min={1}
        max={ZOOM_MOST}
        step={0.01}
        digits={1}
        log
        hint={p("zoom_hint")}
        onChange={(v) => onSetup({ ...setup, zoom: Math.min(ZOOM_MOST, Math.max(1, v)) })}
      />
    </>
  );
}

/** The patch: the start, the drawing, the status, the cuts, the looks and the figures. */
function PatchCard({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { start, steps } = setup;
  const f = figures(start, steps);
  const p = (key: string) => t(`experiments.penrose.play.${key}`);
  const ringed = setup.figure === "none" ? null : setup.figure;
  return (
    <WidgetCard title={p("title")} hint={p("hint")} actions={<PatchActions setup={setup} onSetup={onSetup} />}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Choices setup={setup} onSetup={onSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <PatchView start={start} steps={steps} marks={setup.marks} figure={ringed} zoom={setup.zoom} />
            <TileLegend />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${setup.marks}`)}</figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, locale, setup)}
          </p>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("steps")}
            unit=""
            value={steps}
            min={0}
            max={MOST_STEPS}
            step={1}
            digits={0}
            hint={p("steps_hint")}
            onChange={(v) => onSetup({ ...setup, steps: Math.min(MOST_STEPS, Math.max(0, Math.round(v))) })}
          />
          <Looks setup={setup} onSetup={onSetup} />
          <Figures
            tiles={[
              { key: "kites", label: p("kites"), value: f.kites, digits: 0 },
              { key: "darts", label: p("darts"), value: f.darts, digits: 0 },
              { key: "ratio", label: p("ratio"), value: f.kites_per_dart, digits: 6 },
              { key: "phi", label: "φ", value: PHI, digits: 6 },
              { key: "rim", label: p("rim"), value: f.rim_kites + f.rim_darts, digits: 0 },
              { key: "side", label: p("side"), value: 100 * f.long_side, digits: 1, unit: "%" },
              { key: "share", label: p("share"), value: 100 * f.kite_area_share, digits: 1, unit: "%" },
              { key: "vertices", label: p("vertices"), value: f.inner_vertices, digits: 0 },
              ...(ringed
                ? [
                    {
                      key: "ringed",
                      label: t("experiments.penrose.play.ringed", { name: p(`figures.${ringed}`) }),
                      value: f.figure_counts[FIGURES.indexOf(ringed)],
                      digits: 0,
                    },
                  ]
                : []),
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The sun cut again and again, a cut every 1.2 s to five, held, then from the start. */
export function PenrosePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data?.penrose ? <PenrosePreviewPlay paused={paused} /> : <PreviewPending />;
}

function PenrosePreviewPlay({ paused }: { paused: boolean }) {
  const clock = useRef(0);
  const [time, setTime] = useState(0);
  const { running } = useRunning({ preview: true, paused });
  useFrameLoop(running, (dt) => {
    clock.current += dt;
    setTime(clock.current);
  });
  const steps = Math.floor(time / PREVIEW_EVERY_S) % (PREVIEW_STEPS + 2);
  return <PatchView start="sun" steps={Math.min(PREVIEW_STEPS, steps)} />;
}
