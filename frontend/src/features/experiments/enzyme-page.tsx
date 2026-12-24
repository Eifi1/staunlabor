import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EnzymeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { EnzymeComputed, EnzymeModel, EnzymeTrick } from "./enzyme-sections";
import { HelpersView, RateView } from "./enzyme-views";
import { CHECKS } from "./checks/enzyme";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  begin,
  figures,
  KF_MM,
  KM_MM,
  MOST_S,
  type Bench,
  type EnzymeFigures,
  type Shift,
} from "./simulate/enzyme";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the sugar and the fructose in mM, the helpers. */
const SUGAR = { lowest: 1, highest: 512 } as const;
const FRUCTOSE = { lowest: 0, highest: 300 } as const;
const HELPERS = { lowest: 1, highest: 24 } as const;
/** How fast the picture's clock runs. */
const SPEEDS = [1, 10] as const;
type Speed = (typeof SPEEDS)[number];
/** From twice the sugar less than this many times as fast, the status says it hardly helps. */
const HARDLY = 1.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The bench a check case asks for, over the reader's. */
function benchFrom(current: Bench, setting: CheckSetting): Bench {
  return {
    sugar_mm: settingNumber(setting, "sugar_mm", current.sugar_mm),
    helpers: Math.round(settingNumber(setting, "helpers", current.helpers)),
    fructose_mm: settingNumber(setting, "fructose_mm", current.fructose_mm),
  };
}

const benchOf = ({ sugar_mm, helpers, fructose_mm }: EnzymeRequest): Bench => ({ sugar_mm, helpers, fructose_mm });

/**
 * A helper with only two hands (`experiments.enzyme`): the places of an enzyme
 * that split sugar one piece at a time, faster with more sugar until their
 * hands are always full, and a fructose that gets in the way. From the browser
 * port (`simulate/enzyme.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function EnzymePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.enzyme as EnzymeRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="enzyme"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.enzyme.at.helper")}</p>
          <p>{t("experiments.enzyme.at.play")}</p>
          <p>{t("experiments.enzyme.at.real")}</p>
        </>
      }
      whatHappens={<EnzymeModel />}
      computed={<EnzymeComputed />}
      sweetSpot={<EnzymeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EnzymePlay start={benchOf(start)} seed={start.seed} />
      )}
    </ExhibitFrame>
  );
}

/** The helpers with sugar enough to be busy half their time, for the overview. */
export function EnzymePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.enzyme as EnzymeRequest | undefined;
  if (!start) return <PreviewPending />;
  return <EnzymePlay start={{ ...benchOf(start), sugar_mm: KM_MM }} seed={start.seed} preview paused={paused} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: how a helper spends its time, and what twice the sugar would bring. */
function statusOf(s: Say, bench: Bench, shown: EnzymeFigures, locale: string) {
  const percent = (share: number) => formatNumber(100 * share, 0, locale);
  const spent = s(bench.fructose_mm > 0 ? "rival" : "alone", {
    busy: percent(shown.busy),
    blocked: percent(shown.blocked),
    empty: percent(shown.empty),
  });
  const gain = s(shown.doubled < HARDLY ? "full" : "more", { gain: formatNumber(shown.doubled, 2, locale) });
  return `${spent} ${gain}`;
}

/** The sugar, the helpers and the fructose, what is seen and the figures, beside the views. */
function EnzymeControls({
  bench,
  onBench,
  shown,
  shift,
  counted,
}: {
  bench: Bench;
  onBench: (next: Bench) => void;
  shown: EnzymeFigures;
  shift: Shift;
  counted: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.enzyme.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("sugar")}
        unit="mM"
        value={bench.sugar_mm}
        min={SUGAR.lowest}
        max={SUGAR.highest}
        step={0.1}
        digits={1}
        log
        marks={[KM_MM]}
        hint={p("sugar_hint")}
        onChange={(v) => onBench({ ...bench, sugar_mm: clamp(v, SUGAR.lowest, SUGAR.highest) })}
      />
      <SliderField
        label={p("fructose")}
        unit="mM"
        value={bench.fructose_mm}
        min={FRUCTOSE.lowest}
        max={FRUCTOSE.highest}
        step={0.1}
        digits={1}
        marks={[KF_MM]}
        hint={p("fructose_hint")}
        onChange={(v) => onBench({ ...bench, fructose_mm: clamp(v, FRUCTOSE.lowest, FRUCTOSE.highest) })}
      />
      <SliderField
        label={p("helpers")}
        unit=""
        value={bench.helpers}
        min={HELPERS.lowest}
        max={HELPERS.highest}
        step={1}
        digits={0}
        hint={p("helpers_hint")}
        onChange={(v) => onBench({ ...bench, helpers: Math.round(clamp(v, HELPERS.lowest, HELPERS.highest)) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(`status.${key}`, o), bench, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "rate", label: p("rate_tile"), value: shown.all_per_s, digits: 2, unit: "/s" },
          {
            key: "counted",
            label: p("counted_tile"),
            value: counted === null ? null : counted * bench.helpers,
            digits: 2,
            unit: "/s",
            note: p("counted_note", {
              n: formatNumber(shift.split, 0, locale),
              s: formatNumber(shift.clock_s, 0, locale),
            }),
          },
          { key: "doubled", label: p("doubled_tile"), value: shown.doubled, digits: 2, unit: "×" },
          { key: "half", label: p("half_tile"), value: shown.half_mm, digits: 1, unit: "mM" },
          { key: "wait", label: p("wait_tile"), value: shown.wait_s, digits: 2, unit: "s" },
          { key: "work", label: p("work_tile"), value: shown.work_s, digits: 2, unit: "s" },
        ]}
      />
    </>
  );
}

function EnzymePlay({ start, seed, preview = false, paused = false }: { start: Bench; seed: number } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [bench, setBench] = useState(start);
  const [shift, setShift] = useState(() => begin(start, seed));
  const [speed, setSpeed] = useState<Speed>(1);
  const shown = figures(bench);

  useFrameLoop(running, (dt) => {
    const next = Math.min(MOST_S, shift.clock_s + dt * speed);
    setShift(advance(bench, shift, next));
    if (next >= MOST_S && !preview) setRunning(false);
  });

  /** Another bench: the helpers begin anew, as the count belongs to one bench only. */
  const change = (next: Bench) => {
    setBench(next);
    setShift(begin(next, seed));
  };

  // A check case's "Set it up": its bench, counted from the start.
  useCheckSetting("enzyme", (setting) => {
    if (preview) return false;
    change(benchFrom(bench, setting));
    return true;
  });

  const scene = <HelpersView bench={bench} shift={shift} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.enzyme.play.${key}`);
  const counted = shift.split > 0 ? shift.split / (shift.clock_s * bench.helpers) : null;
  const times = (factor: number) => change({ ...bench, sugar_mm: bench.sugar_mm * factor });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={shift.clock_s > 0} />
          <RestartButton onClick={() => change(bench)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={bench.sugar_mm / 2 < SUGAR.lowest}
            onClick={() => times(1 / 2)}
          >
            {p("halve")}
          </Button>
          <Button size="sm" disabled={bench.sugar_mm * 2 > SUGAR.highest} onClick={() => times(2)}>
            {p("double")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} labelOf={(s) => p(`speeds.${s}`)} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RateView bench={bench} shown={shown} counted={counted} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.enzyme.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EnzymeControls bench={bench} onBench={change} shown={shown} shift={shift} counted={counted} />
        </div>
      </div>
    </WidgetCard>
  );
}
