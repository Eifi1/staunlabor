import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MoonresonanceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/moonresonance";
import { ExhibitFrame } from "./exhibit-frame";
import { MoonresonanceComputed, MoonresonanceModel, MoonresonanceTrick } from "./moonresonance-sections";
import { AngleChart, MoonsView, type Pace } from "./moonresonance-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  MOST_AHEAD_DEG,
  MOST_LONGER_PERCENT,
  run,
  RUN_DAYS,
  sky,
  type MoonFigures,
  type Setup,
  type Track,
} from "./simulate/moonresonance";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Days that go by in a second of the drawing. */
const DAYS_S: Record<Pace, number> = { laps: 1, years: 90 };
const DAYS_YEAR = 365;

const within = (value: number, most: number) => Math.min(most, Math.max(-most, value));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.moonresonance.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Three moons in step (`experiments.moonresonance`): Io, Europa and Ganymede, the two places where they overtake one another,
 * and what becomes of the angle between these when Io is put out of step, from the browser port (`simulate/moonresonance.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MoonresonancePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.moonresonance as MoonresonanceRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="moonresonance"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.moonresonance.at.moons")}</p>
          <p>{t("experiments.moonresonance.at.task")}</p>
        </>
      }
      whatHappens={<MoonresonanceModel />}
      computed={<MoonresonanceComputed />}
      sweetSpot={<MoonresonanceTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MoonresonancePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The three moons at their laps, for the overview. */
export function MoonresonancePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.moonresonance as MoonresonanceRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [day, setDay] = useState(0);
  const track = useMemo(() => run(start), [start]);
  useFrameLoop(running, (dt) => setDay((was) => (was + dt * DAYS_S.laps) % RUN_DAYS));
  return <MoonsView now={sky(track, day)} day={day} pace="laps" />;
}

/** What the line above the controls says of the whole run. */
function useStatus(shown: MoonFigures, track: Track): string {
  const { p, n } = useWords();
  const swing = { low: n(shown.lowest, 0), high: n(shown.highest, 0) };
  if (shown.outcome === "alone") {
    return p("status.alone", { turn: n(Math.abs(sky(track, RUN_DAYS).angle - sky(track, 0).angle), 0) });
  }
  if (shown.outcome === "lost") return p("status.lost", { day: n(shown.lost_day ?? 0, 0) });
  if (shown.outcome === "kept") {
    return p("status.kept", { off: n(Math.max(shown.highest - 180, 180 - shown.lowest), 1) });
  }
  if (shown.swing_days === null) return p("status.swings_long", swing);
  return p("status.swings", { ...swing, years: n(shown.swing_days / DAYS_YEAR, 1) });
}

function MoonresonanceTiles({ shown }: { shown: MoonFigures }) {
  const { p } = useWords();
  const lap = (key: string, value: number) => ({ key, label: p(`${key}_tile`), value, digits: 3, unit: p("days") });
  return (
    <Figures
      tiles={[
        lap("io", shown.io_days),
        lap("europa", shown.europa_days),
        lap("ganymede", shown.ganymede_days),
        {
          key: "swing",
          label: p("swing_tile"),
          value: shown.swing_days === null ? null : shown.swing_days / DAYS_YEAR,
          digits: 1,
          unit: p("years"),
        },
      ]}
    />
  );
}

/** Io's two disturbances, and the moons' pull on one another. */
function MoonresonanceControls({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("ahead")}
        unit="°"
        value={setup.ahead_deg}
        min={-MOST_AHEAD_DEG}
        max={MOST_AHEAD_DEG}
        step={5}
        digits={0}
        marks={[0]}
        hint={p("ahead_hint")}
        onChange={(v) => onChange({ ...setup, ahead_deg: within(v, MOST_AHEAD_DEG) })}
      />
      <SliderField
        label={p("longer")}
        unit="%"
        value={setup.longer_percent}
        min={-MOST_LONGER_PERCENT}
        max={MOST_LONGER_PERCENT}
        step={0.01}
        digits={2}
        marks={[0]}
        hint={p("longer_hint")}
        onChange={(v) => onChange({ ...setup, longer_percent: within(v, MOST_LONGER_PERCENT) })}
      />
      <Switch
        label={p("pull")}
        description={p("pull_hint")}
        checked={setup.pull}
        onCheckedChange={(on: boolean) => onChange({ ...setup, pull: on })}
      />
    </>
  );
}

function MoonresonancePlay({ start }: { start: Setup }) {
  const { p } = useWords();
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [pace, setPace] = useState<Pace>("laps");
  const [day, setDay] = useState(0);
  // Twelve years take some hundredths of a second, on a phone more: the slider goes first.
  const settled = useDeferredValue(setup);
  const track = useMemo(() => run(settled), [settled]);
  const shown = useMemo(() => figures(track), [track]);
  const says = useStatus(shown, track);
  useFrameLoop(running, (dt) => {
    const next = Math.min(RUN_DAYS, day + dt * DAYS_S[pace]);
    setDay(next);
    if (next === RUN_DAYS) setRunning(false);
  });

  // A check case's "Set it up": Io's start and the pull, on the case's day.
  useCheckSetting("moonresonance", (setting) => {
    setSetup({
      ahead_deg: settingNumber(setting, "ahead_deg", setup.ahead_deg),
      longer_percent: settingNumber(setting, "longer_percent", setup.longer_percent),
      pull: settingNumber(setting, "pull", setup.pull ? 1 : 0) === 1,
    });
    const on = settingNumber(setting, "day", 0);
    setDay(on);
    if (on > 0) {
      // A moment is asked for: the picture stands, at a meeting of Io and Europa.
      setPace("years");
      setRunning(false);
    }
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
            started={day > 0}
            onRunningChange={(on: boolean) => {
              // At the end of the twelve years, "Run" begins them anew.
              if (on && day >= RUN_DAYS) setDay(0);
              setRunning(on);
            }}
          />
          <RestartButton onClick={() => setDay(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("pace")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={pace}
            onChange={(v: string) => setPace(v === "years" ? "years" : "laps")}
            options={(["laps", "years"] as const).map((key) => ({ value: key, label: p(`pace_${key}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <MoonsView now={sky(track, day)} day={day} pace={pace} />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${pace}`)}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <AngleChart track={track} day={day} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.moonresonance.angle.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <MoonresonanceControls setup={setup} onChange={setSetup} />
          <MoonresonanceTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
