import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BubblesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BubblesComputed, BubblesModel, BubblesTrick } from "./bubbles-sections";
import { ENLARGED, SceneView } from "./bubbles-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bubbles";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, moment, type BubbleFigures, type Bubbles, type Surface } from "./simulate/bubbles";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the oil in mm²/s, the bubbles across in mm, the delay in s. */
const VISCOSITY = { lowest: 1000, highest: 100_000 } as const;
const SIZE_MM = { lowest: 1, highest: 6 } as const;
const DELAY = { lowest: 0, highest: 60 } as const;
/** How fast the twin's clock runs: real time, five and twenty times. */
const SPEEDS = [1, 5, 20] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's clock, times real time, and its loop, in the exhibit's seconds. */
const PREVIEW = { rate: 5, loop: 45 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The bubbles a check case asks for, over the reader's. */
function setupFrom(current: Bubbles, setting: CheckSetting): Bubbles {
  const n = (key: keyof Bubbles) => settingNumber(setting, key, current[key] as number);
  const surface = setting.surface === "rigid" ? "rigid" : setting.surface === "mobile" ? "mobile" : current.surface;
  return {
    viscosity_mm2_s: n("viscosity_mm2_s"),
    first_m: n("first_m"),
    second_m: n("second_m"),
    delay_s: n("delay_s"),
    surface,
  };
}

/**
 * Bubbles in thick oil (`experiments.bubbles`): two bubbles sent up a column of
 * silicone oil, the second catching the first if it is larger, from the browser
 * port (`simulate/bubbles.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function BubblesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.bubbles as BubblesRequest | undefined) ?? null;
  const [chosen, setBubbles] = useState<Bubbles | null>(null);
  const bubbles = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="bubbles"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bubbles.at.column")}</p>
          <p>{t("experiments.bubbles.at.slow")}</p>
          <p>{t("experiments.bubbles.at.second")}</p>
        </>
      }
      whatHappens={<BubblesModel />}
      computed={<BubblesComputed />}
      sweetSpot={<BubblesTrick bubbles={start} />}
    >
      {defaults.isPending || !bubbles ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BubblesPlay bubbles={bubbles} onBubbles={setBubbles} />
      )}
    </ExhibitFrame>
  );
}

/** The page's two bubbles rising and merging, again and again, for the overview. */
export function BubblesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bubbles as BubblesRequest | undefined;
  return start ? <BubblesPlay bubbles={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: when and where the second catches the first, or why it does not. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  b: Bubbles,
  shown: BubbleFigures,
  locale: string,
) {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.bubbles.play.status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const ratio = n(shown.ratio, 2);
  if (shown.catch_s !== null && shown.catch_m !== null) {
    const merged = { d: n(1000 * shown.merged_m, 1), v: n(1000 * shown.merged_m_s, 1) };
    if (shown.gap_m <= 0) return s("at_once", merged);
    return s("caught", { t: n(shown.catch_s, 1), h: n(100 * shown.catch_m, 1), ratio, ...merged });
  }
  const gap = n(100 * (shown.gap_top_m ?? 0), 1);
  if (b.second_m === b.first_m) return s("equal", { v: n(1000 * shown.first_m_s, 1), gap });
  if (b.second_m > b.first_m) return s("too_late", { ratio, gap });
  return s("behind", { ratio, gap });
}

/** The larger bubble's figures, for the tiles that tell how well the model holds. */
function larger(b: Bubbles, shown: BubbleFigures) {
  const second = b.second_m >= b.first_m;
  const speed = second ? shown.second_m_s : shown.first_m_s;
  const inertia = second ? shown.second_inertia_m_s : shown.first_inertia_m_s;
  const aspect = second ? shown.second_aspect : shown.first_aspect;
  return {
    re: second ? shown.second_re : shown.first_re,
    flat: aspect === null ? null : 100 * (aspect - 1),
    slower: inertia === null ? null : 100 * (1 - inertia / speed),
    tau: 1000 * (second ? shown.second_tau_s : shown.first_tau_s),
  };
}

/** The oil, the two bubbles and the delay, what is seen and the figures, in the column beside the views. */
function BubblesControls({
  bubbles,
  onBubbles,
  shown,
}: {
  bubbles: Bubbles;
  onBubbles: (next: Bubbles) => void;
  shown: BubbleFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.bubbles.play.${key}`);
  const big = larger(bubbles, shown);
  const size = (key: "first_m" | "second_m") => (v: number) =>
    onBubbles({ ...bubbles, [key]: clamp(v, SIZE_MM.lowest, SIZE_MM.highest) / 1000 });
  const clean = bubbles.surface === "mobile";
  return (
    <>
      <SliderField
        label={p("viscosity")}
        unit="mm²/s"
        value={bubbles.viscosity_mm2_s}
        min={VISCOSITY.lowest}
        max={VISCOSITY.highest}
        step={1}
        digits={0}
        log
        marks={[1000, 10_000]}
        readoutClassName="w-36"
        hint={p("viscosity_hint")}
        onChange={(v) => onBubbles({ ...bubbles, viscosity_mm2_s: clamp(v, VISCOSITY.lowest, VISCOSITY.highest) })}
      />
      <SliderField
        label={p("first")}
        unit="mm"
        value={bubbles.first_m * 1000}
        min={SIZE_MM.lowest}
        max={SIZE_MM.highest}
        step={0.1}
        digits={1}
        marks={[4]}
        hint={p("first_hint")}
        onChange={size("first_m")}
      />
      <SliderField
        label={p("second")}
        unit="mm"
        value={bubbles.second_m * 1000}
        min={SIZE_MM.lowest}
        max={SIZE_MM.highest}
        step={0.1}
        digits={1}
        marks={[4, 6]}
        hint={p("second_hint")}
        onChange={size("second_m")}
      />
      <SliderField
        label={p("delay")}
        unit="s"
        value={bubbles.delay_s}
        min={DELAY.lowest}
        max={DELAY.highest}
        step={0.5}
        digits={1}
        marks={[10]}
        hint={p("delay_hint")}
        onChange={(v) => onBubbles({ ...bubbles, delay_s: clamp(v, DELAY.lowest, DELAY.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, bubbles, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "first", label: p("first_tile"), value: 1000 * shown.first_m_s, digits: 1, unit: "mm/s" },
          { key: "second", label: p("second_tile"), value: 1000 * shown.second_m_s, digits: 1, unit: "mm/s" },
          { key: "ratio", label: p("ratio"), value: shown.ratio, digits: 2, unit: "×" },
          {
            key: "catch",
            label: p("catch_tile"),
            value: shown.catch_s,
            digits: 1,
            unit: "s",
            note: shown.catch_s === null ? p("never") : undefined,
          },
          {
            key: "height",
            label: p("height_tile"),
            value: shown.catch_m === null ? null : 100 * shown.catch_m,
            digits: 1,
            unit: "cm",
          },
          { key: "re", label: p("re"), value: big.re, digits: 3 },
          {
            key: "flat",
            label: p("flat"),
            value: big.flat,
            digits: 1,
            unit: "%",
            note: clean ? undefined : p("clean_only"),
          },
          {
            key: "slower",
            label: p("slower"),
            value: big.slower,
            digits: 1,
            unit: "%",
            note: clean ? undefined : p("clean_only"),
          },
          { key: "tau", label: p("tau"), value: big.tau, digits: 2, unit: "ms" },
        ]}
      />
    </>
  );
}

/** The oil's surface and the clock's speed, above the views. */
function BubblesChoices({
  bubbles,
  onBubbles,
  speed,
  onSpeed,
}: {
  bubbles: Bubbles;
  onBubbles: (next: Bubbles) => void;
  speed: Speed;
  onSpeed: (s: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bubbles.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("surface")}
        labelPlacement="above"
        size="sm"
        value={bubbles.surface}
        onChange={(v: Surface) => onBubbles({ ...bubbles, surface: v })}
        options={[
          { value: "mobile", label: p("surface_clean") },
          { value: "rigid", label: p("surface_rigid") },
        ]}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </div>
  );
}

function BubblesPlay({
  bubbles,
  onBubbles,
  preview = false,
  paused = false,
}: { bubbles: Bubbles; onBubbles?: (next: Bubbles) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(5);
  const shown = figures(bubbles);
  const end = shown.end_s;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt * PREVIEW.rate) % PREVIEW.loop);
      return;
    }
    // The page's clock stops where the last bubble reaches the surface.
    const next = clock + dt * speed;
    setClock(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  // A check case's "Set it up": its oil and bubbles, both sent up afresh.
  useCheckSetting("bubbles", (setting) => {
    if (preview || !onBubbles) return false;
    onBubbles(setupFrom(bubbles, setting));
    setClock(0);
    setRunning(true);
    return true;
  });

  const scene = <SceneView bubbles={bubbles} shown={shown} now={moment(bubbles, clock)} clock={clock} />;
  if (preview || !onBubbles) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.bubbles.play.${key}`, o);
  /** Run from the start again where the last bubble has already reached the surface. */
  const run = (on: boolean) => {
    if (on && clock >= end) setClock(0);
    setRunning(on);
  };
  /** New sizes, both bubbles sent up afresh. */
  const resize = (first: number, second: number) => {
    onBubbles({ ...bubbles, first_m: first, second_m: second });
    setClock(0);
    setRunning(true);
  };
  // Twice the first, or, where that is past the slider's end, the first half the second.
  const doubled = (): [number, number] =>
    2000 * bubbles.first_m <= SIZE_MM.highest
      ? [bubbles.first_m, 2 * bubbles.first_m]
      : [Math.max(SIZE_MM.lowest / 1000, bubbles.second_m / 2), bubbles.second_m];
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("equal")}
            onClick={() => resize(bubbles.first_m, bubbles.first_m)}
          >
            =
          </Button>
          <Button variant="secondary" size="sm" aria-label={p("double")} onClick={() => resize(...doubled())}>
            ×2
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <BubblesChoices bubbles={bubbles} onBubbles={onBubbles} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { times: String(ENLARGED) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BubblesControls bubbles={bubbles} onBubbles={onBubbles} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
