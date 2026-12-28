import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OneminuteRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/oneminute";
import { ExhibitFrame } from "./exhibit-frame";
import { OneminuteRun } from "./oneminute-run";
import { OneminuteComputed, OneminuteModel, OneminuteTrick } from "./oneminute-sections";
import { ClocksView } from "./oneminute-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, type OneminuteFigures, type Setup, type Way } from "./simulate/oneminute";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The model's clocks run ten times as fast as life; the preview rests this long at the end, s. */
const SPEED = 10;
const PREVIEW_REST_S = 2;

/** The sliders: their ends, the engine's, their steps, and a value worth finding. */
const SLIDERS = [
  { key: "inner_s", unit: "s", min: 45, max: 75, step: 0.5, digits: 1, marks: [55, 60, 66.5] },
  { key: "target_s", unit: "s", min: 10, max: 180, step: 5, digits: 0, marks: [60] },
  { key: "spread_pct", unit: "%", min: 2, max: 20, step: 1, digits: 0, marks: [10] },
] as const;
const WAYS: readonly Way[] = ["guess", "count"];

/** When both clocks have counted the time asked for, s outside. */
const endOf = (setup: Setup, shown: OneminuteFigures) => Math.max(setup.target_s, shown.press_s);

/** The setting a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    target_s: settingNumber(setting, "target_s", current.target_s),
    inner_s: settingNumber(setting, "inner_s", current.inner_s),
    spread_pct: settingNumber(setting, "spread_pct", current.spread_pct),
    way: setting.way === "count" ? "count" : "guess",
  };
}

/**
 * How long is a minute (`experiments.oneminute`): the visitor presses when he thinks a minute is over, waiting or with sums to do; a
 * model of an inner clock, from the browser port (`simulate/oneminute.ts`, held to the engine by `simulate.test.ts`), says why he
 * misses. No route: the model's start comes with the defaults; the visitor's presses stay on the page.
 */
export function OneminutePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.oneminute as OneminuteRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="oneminute"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.oneminute.at.press")}</p>
          <p>{t("experiments.oneminute.at.do")}</p>
          <p>{t("experiments.oneminute.at.private")}</p>
        </>
      }
      whatHappens={<OneminuteModel />}
      computed={<OneminuteComputed />}
      sweetSpot={<OneminuteTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <OneminuteRun />
          <ModelCard setup={setup} onSetup={setSetup} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The two clocks running, again and again, for the overview. */
export function OneminutePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.oneminute as OneminuteRequest | undefined;
  return start ? <PreviewClocks setup={start} paused={paused} /> : <PreviewPending />;
}

function PreviewClocks({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const shown = figures(setup);
  const end = endOf(setup, shown);
  useFrameLoop(running, (dt) => setClock((c) => (c >= end + SPEED * PREVIEW_REST_S ? 0 : c + SPEED * dt)));
  return <ClocksView setup={setup} shown={shown} clock={Math.min(clock, end)} />;
}

/** What the model says: when one presses, and how two presses in three scatter. */
function useModelStatus(setup: Setup, shown: OneminuteFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number) => formatNumber(value, 1, locale);
  // As the two are read, to a tenth.
  const off = Math.round(10 * shown.press_s) - Math.round(10 * setup.target_s);
  return t(`experiments.oneminute.play.status.${off === 0 ? "exact" : off < 0 ? "early" : "late"}`, {
    press: n(shown.press_s),
    target: formatNumber(setup.target_s, Number.isInteger(setup.target_s) ? 0 : 1, locale),
    low: n(shown.press_s - shown.scatter_s),
    high: n(shown.press_s + shown.scatter_s),
  });
}

/** The model's settings and its figures. */
function ModelControls({
  setup,
  shown,
  onSetup,
}: {
  setup: Setup;
  shown: OneminuteFigures;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oneminute.play.${key}`);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {useModelStatus(setup, shown)}
      </p>
      {SLIDERS.map(({ key, marks, ...slider }) => (
        <SliderField
          key={key}
          {...slider}
          label={p(key)}
          hint={p(`${key}_hint`)}
          value={setup[key]}
          marks={marks}
          onChange={(v) => onSetup({ ...setup, [key]: Math.min(slider.max, Math.max(slider.min, v)) })}
        />
      ))}
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        value={setup.way}
        onChange={(way: Way) => onSetup({ ...setup, way })}
        options={WAYS.map((way) => ({ value: way, label: p(`ways.${way}`) }))}
      />
      <Figures
        tiles={[
          { key: "press", label: p("press"), value: shown.press_s, digits: 1, unit: "s" },
          { key: "scatter", label: p("scatter"), value: shown.scatter_s, digits: 1, unit: "s" },
          { key: "judged", label: p("judged"), value: shown.judged_s, digits: 1, unit: "s", note: p("judged_note") },
          { key: "near", label: p("near"), value: 100 * shown.near, digits: 0, unit: "%", note: p("near_note") },
        ]}
      />
    </>
  );
}

/** The model: the clock outside and the inner one, and where its presses lie. */
function ModelCard({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oneminute.play.${key}`);
  const shown = figures(setup);
  const end = endOf(setup, shown);
  const { running, setRunning } = useRunning({ initially: false });
  /** Seconds outside; `null` before the first run and after any change: both clocks at their end. */
  const [clock, setClock] = useState<number | null>(null);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + SPEED * dt;
    if (next >= end) setRunning(false);
    setClock(next >= end ? null : next);
  });
  const change = (next: Setup) => {
    setRunning(false);
    setClock(null);
    onSetup(next);
  };

  // A check case's "Set it up": the model's four settings.
  useCheckSetting("oneminute", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} started={clock !== null} />}
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ClocksView setup={setup} shown={shown} clock={clock ?? end} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ModelControls setup={setup} shown={shown} onSetup={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
