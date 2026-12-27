import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FastestslideRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fastestslide";
import { ExhibitFrame } from "./exhibit-frame";
import { FastestslideComputed, FastestslideModel, FastestslideTrick } from "./fastestslide-sections";
import { PriceChart, SlideView } from "./fastestslide-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  arcDepths,
  bestDepths,
  deepestM,
  DROP_M,
  figures,
  RUN_M,
  SHALLOWEST_M,
  SHARES,
  type Slide,
  type SlideFigures,
} from "./simulate/fastestslide";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The slides are shown at a quarter of their pace: the fastest takes about a second. */
const PACE = 0.25;
/** The preview rests this long at the finish before it starts anew, s of the slides' own time. */
const REST_S = 0.4;
/** With five corners the fastest track can be neared to about this, %. */
const NEAR_PCT = 1;
/** The time slider's step, s; the last one short of the end counts as the end. */
const CLOCK_STEP = 0.01;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** A corner's depth in whole centimetres, within what the run allows. */
const depthWithin = (depth: number, run: number) =>
  clamp(Math.round(100 * depth) / 100, SHALLOWEST_M, Math.floor(100 * deepestM(run) + 1e-6) / 100);
const lineDepths = () => SHARES.slice(1, -1).map((share) => share * DROP_M);

/** The tracks a button or a check case lays the corners on. */
type Shape = "line" | "arc" | "best";
const SHAPES: Record<Shape, (run: number) => number[]> = { line: lineDepths, arc: arcDepths, best: bestDepths };

/**
 * The fastest slide (`experiments.fastestslide`): five corners pulled up and down between a start and a finish, the block's time
 * on that track, and the fastest track of all to race against, from the browser port (`simulate/fastestslide.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults. The fastest track shows itself with the first
 * run, so that the reader has a try of his own before it.
 */
export function FastestslidePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fastestslide as FastestslideRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="fastestslide"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fastestslide.at.slide")}</p>
          <p>{t("experiments.fastestslide.at.you")}</p>
        </>
      }
      whatHappens={<FastestslideModel />}
      computed={<FastestslideComputed />}
      sweetSpot={<FastestslideTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FastestslidePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The straight slide against the fastest one, again and again, for the overview. */
export function FastestslidePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fastestslide as FastestslideRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Slide } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const { best_s, time_s } = useMemo(() => figures(start), [start]);
  useFrameLoop(running, (dt) => setClock((was) => (was > time_s + REST_S ? 0 : was + PACE * dt)));
  return <SlideView slide={start} shown={best_s} clock={clock} />;
}

/** The word for the slide against the fastest and the straight one, and its figures. */
function Status({ shown }: { shown: SlideFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const [time, line] = [n(shown.time_s, 3), n(shown.line_s, 3)];
  const values: Record<string, string> = { time, line, best: n(shown.best_s, 3), more: n(shown.excess_pct, 1) };
  let key = "slower";
  if (time === line) key = "straight";
  else if (shown.time_s > shown.line_s) key = "worse";
  else if (shown.excess_pct < NEAR_PCT) key = "near";
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.fastestslide.play.status.${key}`, values)}
    </p>
  );
}

/** The five corners and the run, for the keyboard and for exact values. */
function SlideSliders({
  slide,
  onDepth,
  onRun,
}: {
  slide: Slide;
  onDepth: (corner: number, depth: number) => void;
  onRun: (run: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      {slide.depths_m.map((depth, i) => (
        <SliderField
          key={SHARES[i + 1]}
          label={t("experiments.fastestslide.play.corner", { number: String(i + 1) })}
          unit="m"
          value={depth}
          min={SHALLOWEST_M}
          max={deepestM(slide.run_m)}
          step={0.01}
          digits={2}
          hint={i === 0 ? t("experiments.fastestslide.play.corner_hint") : undefined}
          onChange={(v) => onDepth(i, v)}
        />
      ))}
      <SliderField
        label={t("experiments.fastestslide.play.run")}
        unit="m"
        value={slide.run_m}
        min={RUN_M[0]}
        max={RUN_M[1]}
        step={0.1}
        digits={1}
        hint={t("experiments.fastestslide.play.run_hint")}
        onChange={(v) => onRun(clamp(v, ...RUN_M))}
      />
    </>
  );
}

function SlideTiles({ shown }: { shown: SlideFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fastestslide.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "time", label: p("time"), value: shown.time_s, digits: 3, unit: "s" },
        { key: "best", label: p("best_time"), value: shown.best_s, digits: 3, unit: "s" },
        { key: "line", label: p("line_time"), value: shown.line_s, digits: 3, unit: "s" },
        { key: "way", label: p("way"), value: shown.length_m, digits: 2, unit: "m" },
        { key: "best_way", label: p("best_way"), value: shown.best_m, digits: 2, unit: "m" },
        { key: "finish", label: p("speed"), value: shown.finish_m_s, digits: 2, unit: "m/s", note: p("speed_note") },
      ]}
    />
  );
}

function FastestslidePlay({ start }: { start: Slide }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fastestslide.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [slide, setSlide] = useState<Slide>(start);
  const [clock, setClock] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const shown = useMemo(() => figures(slide), [slide]);
  const end = Math.max(shown.time_s, shown.best_s);

  useFrameLoop(running, (dt) => {
    const next = clock + PACE * dt;
    setClock(Math.min(end, next));
    if (next >= end) setRunning(false);
  });

  /** Another slide: both blocks back at the start. */
  const change = (next: Slide) => {
    setSlide(next);
    setClock(0);
    setRunning(false);
  };
  const lay = (shape: Shape, run: number) => {
    change({ run_m: run, depths_m: SHAPES[shape](run) });
    if (shape === "best") setRevealed(true);
  };
  const pull = (corner: number, depth: number) =>
    change({ ...slide, depths_m: slide.depths_m.map((d, i) => (i === corner ? depthWithin(depth, slide.run_m) : d)) });
  const stretch = (run: number) =>
    change({ run_m: run, depths_m: slide.depths_m.map((d) => Math.min(d, deepestM(run))) });
  const go = (on: boolean) => {
    if (on) {
      setRevealed(true);
      if (clock >= end) setClock(0);
    }
    setRunning(on);
  };

  // A check case's "Set it up": its finish, and the corners laid on its track.
  useCheckSetting("fastestslide", (setting) => {
    const shape = (Object.keys(SHAPES) as Shape[]).find((name) => name === setting.shape) ?? "line";
    lay(shape, clamp(settingNumber(setting, "run_m", slide.run_m), ...RUN_M));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={clock > 0 && clock < end} />
          <RestartButton
            onClick={() => {
              setClock(0);
              setRevealed(true);
            }}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            {(["line", "arc", "best"] as const).map((shape) => (
              <Button key={shape} variant="secondary" size="sm" onClick={() => lay(shape, slide.run_m)}>
                {p(`lay_${shape}`)}
              </Button>
            ))}
          </div>
          <Switch label={p("reveal")} checked={revealed} onCheckedChange={setRevealed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SlideView slide={slide} shown={revealed ? shown.best_s : null} clock={clock} onDepth={pull} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <PriceChart shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fastestslide.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status shown={shown} />
          <SlideSliders slide={slide} onDepth={pull} onRun={stretch} />
          {/* The clock moves with the frames: it stands as soon as the reader is in its field, or his number would be lost. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("clock")}
              unit="s"
              value={clock}
              min={0}
              max={end}
              step={CLOCK_STEP}
              digits={2}
              onChange={(v) => {
                setRunning(false);
                setClock(v > end - CLOCK_STEP ? end : Math.max(0, v));
              }}
            />
          </div>
          <SlideTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
