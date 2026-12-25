import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FireflameRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fireflame";
import { ExhibitFrame } from "./exhibit-frame";
import { FireflameComputed, FireflameModel, FireflameTrick } from "./fireflame-sections";
import { FlameView } from "./fireflame-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HOLES_MM,
  LIMITS_PCT,
  LONGEST_S,
  METHANE_PCT,
  SPEEDS,
  figures,
  type FlameFigures,
  type Setup,
} from "./simulate/fireflame";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Slow motion: a real flame crosses the drawn lamp in a tenth of a second. */
const SLOWER = 20;
/** How long the preview shows a run's end, and the wide net it takes turns with. */
const PREVIEW_REST_S = 2;
const PREVIEW_WIDE_MM = 5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The flame behind the net (`experiments.fireflame`): a flame runs through methane and air towards a wire
 * net, which stops it or lets it through, from the browser port (`simulate/fireflame.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FireflamePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fireflame as FireflameRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="fireflame"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fireflame.at.mine")}</p>
          <p>{t("experiments.fireflame.at.page")}</p>
        </>
      }
      whatHappens={<FireflameModel />}
      computed={<FireflameComputed />}
      sweetSpot={<FireflameTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FireflamePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The flame at a narrow net and at a wide one, by turns, for the overview. */
export function FireflamePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fireflame as FireflameRequest | undefined;
  return start ? <FireflamePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What becomes of the flame at this net, in this mixture. */
function useStatus(setup: Setup, shown: FlameFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.fireflame.play.status.${key}`, values);
  if (shown.quench_mm === null) return s(setup.methane_pct < LIMITS_PCT[0] ? "lean" : "rich");
  return s(shown.passes ? "passes" : "holds", {
    hole: formatNumber(setup.hole_mm, 2, locale),
    quench: formatNumber(shown.quench_mm, 2, locale),
  });
}

function FireflameSliders({
  setup,
  shown,
  onChange,
}: {
  setup: Setup;
  shown: FlameFigures;
  onChange: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fireflame.play.${key}`);
  const quench = shown.quench_mm !== null && shown.quench_mm < HOLES_MM[1] ? [shown.quench_mm] : [];
  return (
    <>
      <SliderField
        label={p("methane")}
        unit="%"
        value={setup.methane_pct}
        min={METHANE_PCT[0]}
        max={METHANE_PCT[1]}
        step={0.1}
        digits={1}
        marks={[...LIMITS_PCT]}
        hint={p("methane_hint")}
        onChange={(v) => onChange({ methane_pct: clamp(v, METHANE_PCT[0], METHANE_PCT[1]) })}
      />
      <SliderField
        label={p("hole")}
        unit="mm"
        value={setup.hole_mm}
        min={HOLES_MM[0]}
        max={HOLES_MM[1]}
        step={0.01}
        digits={2}
        log
        marks={quench}
        hint={p("hole_hint")}
        // To the hundredth the field shows, so that the status line compares what the reader sees.
        onChange={(v) => onChange({ hole_mm: clamp(Math.round(v * 100) / 100, HOLES_MM[0], HOLES_MM[1]) })}
      />
    </>
  );
}

function FireflameTiles({ setup, shown }: { setup: Setup; shown: FlameFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fireflame.play.${key}`);
  const none = shown.quench_mm === null ? p("none") : undefined;
  const measured = shown.ratio >= SPEEDS[0][0] && shown.ratio <= SPEEDS[SPEEDS.length - 1][0];
  const times = shown.quench_mm === null ? null : shown.quench_mm / setup.hole_mm;
  return (
    <Figures
      tiles={[
        {
          key: "speed",
          label: p("speed"),
          value: shown.speed_cm_s,
          digits: 1,
          unit: "cm/s",
          note: none ?? (measured ? undefined : p("assumed")),
        },
        { key: "quench", label: p("quench"), value: shown.quench_mm, digits: 2, unit: "mm", note: none },
        { key: "times", label: p("times"), value: times, digits: 2, note: none },
        { key: "ratio", label: p("ratio"), value: shown.ratio, digits: 2 },
      ]}
    />
  );
}

function FireflamePlay({ start, preview = false, paused = false }: { start: FireflameRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  // Whoever wants no motion sees how it ends.
  const [setup, setSetup] = useState<Setup>(() =>
    preview || startsRunning() ? start : { ...start, passed_s: LONGEST_S },
  );
  const [rested, setRested] = useState(0);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const over = setup.passed_s >= shown.end_s;

  useFrameLoop(running, (dt) => {
    if (!over) setSetup({ ...setup, passed_s: Math.min(LONGEST_S, setup.passed_s + dt / SLOWER) });
    else if (!preview) setRunning(false);
    else if (rested < PREVIEW_REST_S) setRested(rested + dt);
    else {
      setRested(0);
      const hole_mm = setup.hole_mm === start.hole_mm ? PREVIEW_WIDE_MM : start.hole_mm;
      setSetup({ ...setup, hole_mm, passed_s: 0 });
    }
  });

  /** Another mixture or another net: the gas is lit anew, or shown at its end to whoever wants no motion. */
  const change = (next: Partial<Setup>) => {
    const moves = startsRunning();
    setSetup({ ...setup, ...next, passed_s: moves ? 0 : LONGEST_S });
    setRunning(moves);
  };
  const relight = () => setSetup({ ...setup, passed_s: 0 });
  /** Run at the end starts again. */
  const run = (on: boolean) => {
    if (on && over) relight();
    setRunning(on);
  };

  // A check case's "Set it up": its mixture and its net.
  useCheckSetting("fireflame", (setting) => {
    if (preview) return false;
    change({
      methane_pct: settingNumber(setting, "methane_pct", setup.methane_pct),
      hole_mm: settingNumber(setting, "hole_mm", setup.hole_mm),
    });
    return true;
  });

  const scene = <FlameView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.fireflame.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={setup.passed_s > 0 && !over} />
          <RestartButton onClick={relight} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <FireflameSliders setup={setup} shown={shown} onChange={change} />
          <FireflameTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
