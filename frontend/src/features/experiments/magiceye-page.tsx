import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices, Eraser } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MagiceyeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/magiceye";
import { ExhibitFrame } from "./exhibit-frame";
import { MagiceyeComputed, MagiceyeModel, MagiceyeTrick } from "./magiceye-sections";
import { DrawingView, GazeKeys, GazeView, PatternView } from "./magiceye-views";
import { useRunning } from "./play";
import { IconAction, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COLUMNS,
  comparison,
  DISTANCES_MM,
  EYES_MM,
  figures,
  picture,
  RAISES,
  REPEATS_MM,
  ROWS,
  SHAPES,
  STRIP,
  type Comparison,
  type Gaze,
  type MagiceyeFigures,
  type Setup,
  type Shape,
} from "./simulate/magiceye";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page of dots alone, or where it agrees with its own copy. */
type Mode = "pattern" | "copy";

/** How far the copy slides, and how fast by itself: there and back in twenty seconds. */
const FARTHEST = RAISES[1];
const DOTS_PER_S = 2;
/** The preview: the slid copy, on which the figure shows, and the bare pattern, in turn, seconds each. */
const PREVIEW_S = 3;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The copy's slide at a moment of its way from 80 dots down to 60 and back. */
const slideAt = (way: number) => STRIP - Math.round(FARTHEST - Math.abs(FARTHEST - (way % (2 * FARTHEST))));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.magiceye.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The picture in the pattern (`experiments.magiceye`): a page of dots that hides a figure in depth, made here from
 * a ready figure or the visitor's own drawing; the lines of sight from above; and a copy of the pattern that slides
 * over it and shows the figure to a single eye too. From the browser port (`simulate/magiceye.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults. Nothing drawn is stored or sent.
 */
export function MagiceyePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.magiceye as MagiceyeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="magiceye"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.magiceye.at.page")}</p>
          <p>{t("experiments.magiceye.at.look")}</p>
          <p>{t("experiments.magiceye.at.copy")}</p>
        </>
      }
      whatHappens={<MagiceyeModel />}
      computed={<MagiceyeComputed />}
      sweetSpot={<MagiceyeTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MagiceyePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The slid copy and the bare pattern in turn, for the overview. */
export function MagiceyePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.magiceye as MagiceyeRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const rows = useMemo(() => picture(start), [start]);
  return <PatternView rows={rows} slid={clock % (2 * PREVIEW_S) < PREVIEW_S ? STRIP - start.raise_dots : null} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: "repeat_mm" | "distance_mm" | "eye_mm") => settingNumber(setting, key, was[key]);
  return {
    ...was,
    shape: SHAPES.find((s) => s === setting.shape) ?? was.shape,
    raise_dots: Math.round(settingNumber(setting, "raise_dots", was.raise_dots)),
    repeat_mm: n("repeat_mm"),
    distance_mm: n("distance_mm"),
    eye_mm: n("eye_mm"),
    gaze: setting.gaze === "crossed" ? "crossed" : "behind",
  };
}

/** Where the lines of sight put the background and the figure, in a sentence. */
function gazeStatus({ p, n }: ReturnType<typeof useWords>, setup: Setup, shown: MagiceyeFigures): string {
  const { back_mm: back, figure_mm: figure, rise_mm: rise } = shown;
  if (back === null) return p("status.wide");
  const cm = (mm: number) => n(mm / 10, 1);
  if (shown.flat || figure === null || rise === null) return p(`status.flat_${setup.gaze}`, { back: cm(back) });
  return p(`status.${setup.gaze}`, { back: cm(back), figure: cm(figure), rise: cm(rise) });
}

/** How well the pattern agrees with its copy, in a sentence. */
function copyStatus({ p, n }: ReturnType<typeof useWords>, dots: number, agree: Comparison): string {
  const pct = (part: number) => n(100 * part, 0);
  if (agree.same === null) return p("status.copy_none", { dots: String(dots), other: pct(agree.other ?? 0) });
  if (agree.other === null) return p("status.copy_all", { dots: String(dots) });
  return p("status.copy", { dots: String(dots), same: pct(agree.same), other: pct(agree.other) });
}

/** What is shown, what is hidden, and where the eyes look. */
function MagiceyeChoices({
  setup,
  mode,
  onChange,
  onMode,
}: {
  setup: Setup;
  mode: Mode;
  onChange: (change: Partial<Setup>) => void;
  onMode: (mode: Mode) => void;
}) {
  const { p } = useWords();
  return (
    <>
      <ToggleGroup
        label={p("mode")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={mode}
        onChange={(v: Mode) => onMode(v)}
        options={(["pattern", "copy"] as const).map((m) => ({ value: m, label: p(`mode_${m}`) }))}
      />
      <ToggleGroup
        label={p("shape")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.shape}
        onChange={(v: Shape) => onChange({ shape: v })}
        options={SHAPES.map((s) => ({ value: s, label: p(`shape_${s}`) }))}
      />
      <ToggleGroup
        label={p("gaze")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.gaze}
        onChange={(v: Gaze) => onChange({ gaze: v })}
        options={(["behind", "crossed"] as const).map((g) => ({ value: g, label: p(`gaze_${g}`) }))}
      />
    </>
  );
}

/** The figure's height, the marks' distance, the page's and the eyes'. */
function MagiceyeSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("raise")}
        unit={p("dots")}
        value={setup.raise_dots}
        min={RAISES[0]}
        max={RAISES[1]}
        step={1}
        digits={0}
        hint={p("raise_hint")}
        onChange={(v) => onChange({ raise_dots: Math.round(clamp(v, RAISES)) })}
      />
      <SliderField
        label={p("repeat")}
        unit="mm"
        value={setup.repeat_mm}
        min={REPEATS_MM[0]}
        max={REPEATS_MM[1]}
        step={0.5}
        digits={1}
        hint={p("repeat_hint")}
        onChange={(v) => onChange({ repeat_mm: clamp(v, REPEATS_MM) })}
      />
      <SliderField
        label={p("distance")}
        unit="cm"
        value={setup.distance_mm / 10}
        min={DISTANCES_MM[0] / 10}
        max={DISTANCES_MM[1] / 10}
        step={1}
        digits={0}
        onChange={(v) => onChange({ distance_mm: clamp(v * 10, DISTANCES_MM) })}
      />
      <SliderField
        label={p("eyes")}
        unit="mm"
        value={setup.eye_mm}
        min={EYES_MM[0]}
        max={EYES_MM[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ eye_mm: clamp(v, EYES_MM) })}
      />
    </>
  );
}

/** The two repeats' depths, the finest step and the planes. */
function MagiceyeTiles({ setup, shown }: { setup: Setup; shown: MagiceyeFigures }) {
  const { p } = useWords();
  const cm = (mm: number | null) => (mm === null ? null : mm / 10);
  const none = shown.back_mm === null ? p("no_depth") : undefined;
  return (
    <Figures
      tiles={[
        { key: "back", label: p(`back_${setup.gaze}`), value: cm(shown.back_mm), digits: 1, unit: "cm", note: none },
        {
          key: "figure",
          label: p(`figure_${setup.gaze}`),
          value: cm(shown.flat ? null : shown.figure_mm),
          digits: 1,
          unit: "cm",
        },
        { key: "near", label: p("near"), value: shown.near_mm, digits: 1, unit: "mm" },
        { key: "step", label: p("step"), value: shown.step_mm, digits: 1, unit: "mm" },
        { key: "planes", label: p("planes"), value: shown.planes, digits: 0 },
      ]}
    />
  );
}

function MagiceyePlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const words = useWords();
  const { p } = words;
  const [setup, setSetup] = useState<Setup>(start);
  const [mode, setMode] = useState<Mode>("pattern");
  // How far the copy has come on its way there and back: from the start it lies on the figure.
  const [way, setWay] = useState<number>(start.raise_dots);
  // The copy waits: the pattern comes first, and with it the visitor's own eyes.
  const { running, setRunning } = useRunning({ initially: false });
  useFrameLoop(running, (dt) => setWay((was) => (was + dt * DOTS_PER_S) % (2 * FARTHEST)));

  const { shape, raise_dots, cells, seed } = setup;
  // The dots hang on the figure and the draw alone: the start's other values stand in, so that a slider that
  // only moves the eyes draws nothing anew.
  const drawn = useMemo(() => ({ ...start, shape, raise_dots, cells, seed }), [start, shape, raise_dots, cells, seed]);
  const rows = useMemo(() => picture(drawn), [drawn]);
  const dots = slideAt(way);
  const agree = useMemo(() => (mode === "copy" ? comparison(drawn, rows, dots) : null), [mode, drawn, rows, dots]);
  const shown = figures(setup);

  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));
  const look = (next: Mode) => {
    setMode(next);
    if (next === "pattern") setRunning(false);
  };
  const slide = (to: number) => {
    setWay(STRIP - to);
    setRunning(false);
  };

  // A check case's "Set it up": its figure and its eyes, and the copy where it asks for one.
  useCheckSetting("magiceye", (setting) => {
    setSetup(setupFrom(setup, setting));
    look(setting.mode === "copy" ? "copy" : "pattern");
    slide(clamp(Math.round(settingNumber(setting, "dots", dots)), [STRIP - FARTHEST, STRIP]));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={mode === "copy"}
            onRunningChange={(on) => {
              if (on) setMode("copy");
              setRunning(on);
            }}
          />
          <IconAction icon={Dices} label={p("dice")} onClick={() => change({ seed: (seed + 1) % 1_000_000 })} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <MagiceyeChoices setup={setup} mode={mode} onChange={change} onMode={look} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <PatternView rows={rows} slid={agree ? dots : null} />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${mode}`)}</figcaption>
          </figure>
          {setup.shape === "own" && (
            <figure className="mx-auto w-full max-w-xl space-y-2" data-no-dock>
              <DrawingView cells={cells} onChange={(next) => change({ cells: next })} />
              <figcaption className="flex flex-wrap items-center justify-center gap-3 text-caption text-muted">
                {p("drawing_caption")}
                <IconAction
                  icon={Eraser}
                  label={p("clear")}
                  variant="secondary"
                  disabled={shown.flat}
                  onClick={() => change({ cells: "0".repeat(COLUMNS * ROWS) })}
                />
              </figcaption>
            </figure>
          )}
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <GazeView setup={setup} shown={shown} />
            <figcaption className="space-y-1 text-center text-caption text-muted">
              <GazeKeys flat={shown.flat} />
              <span className="block">{t("experiments.magiceye.gaze.caption")}</span>
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("slide")}
            unit={p("dots")}
            value={dots}
            min={STRIP - FARTHEST}
            max={STRIP}
            step={1}
            digits={0}
            disabled={mode === "pattern"}
            hint={p("slide_hint")}
            onChange={(v) => slide(Math.round(clamp(v, [STRIP - FARTHEST, STRIP])))}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {agree ? copyStatus(words, dots, agree) : gazeStatus(words, setup, shown)}
          </p>
          <MagiceyeSliders setup={setup} onChange={change} />
          <MagiceyeTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
