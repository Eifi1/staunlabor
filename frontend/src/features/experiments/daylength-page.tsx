import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DaylengthRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { DaylengthComputed, DaylengthModel, DaylengthTrick } from "./daylength-sections";
import { SceneView, YearChart, dateText } from "./daylength-views";
import { CHECKS } from "./checks/daylength";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  NINO_DAY,
  NINO_STRENGTH,
  STRENGTH,
  YEAR_D,
  figures,
  type DaylengthFigures,
  type Setup,
} from "./simulate/daylength";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many days pass a second; where the preview starts, the shortest day of the year. */
const DAYS_A_SECOND = 15;
const PREVIEW_DAY = 219;
const FIRST_DAY = 1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * The wind that makes the day longer (`experiments.daylength`): the earth with
 * its air, the spin the two share, and the day's length over a year, from the
 * browser port (`simulate/daylength.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DaylengthPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.daylength as DaylengthRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="daylength"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.daylength.at.clocks")}</p>
          <p>{t("experiments.daylength.at.page")}</p>
        </>
      }
      whatHappens={<DaylengthModel />}
      computed={<DaylengthComputed />}
      sweetSpot={<DaylengthTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DaylengthPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The year running from August on, again and again, for the overview. */
export function DaylengthPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.daylength as DaylengthRequest | undefined;
  return start ? <DaylengthPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how much longer or shorter the day is, and how far a place on the equator is behind, on `day`. */
function useStatus(setup: Setup, shown: DaylengthFigures, day = setup.day): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string) =>
    t(`experiments.daylength.play.status.${key}`, {
      date: dateText(day, locale),
      ms: formatNumber(Math.abs(shown.longer_ms), 2, locale),
      cm: formatNumber(100 * Math.abs(shown.behind_m), 0, locale),
    });
  if (setup.strength === 0) return s("calm");
  if (Math.abs(shown.longer_ms) < 0.005) return s("same");
  return shown.longer_ms > 0 ? s("longer") : s("shorter");
}

function DaylengthSliders({ now, onChange }: { now: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.daylength.play.${key}`);
  return (
    <>
      <SliderField
        label={p("strength")}
        unit="%"
        value={100 * now.strength}
        min={100 * STRENGTH[0]}
        max={100 * STRENGTH[1]}
        step={1}
        digits={0}
        marks={[100, 100 * NINO_STRENGTH]}
        hint={p("strength_hint")}
        onChange={(v) => onChange({ ...now, strength: clamp(Math.round(v) / 100, STRENGTH[0], STRENGTH[1]) })}
      />
      <SliderField
        label={p("day")}
        unit=""
        value={Math.floor(now.day)}
        min={FIRST_DAY}
        max={YEAR_D}
        step={1}
        digits={0}
        marks={[PREVIEW_DAY]}
        hint={p("day_hint")}
        onChange={(v) => onChange({ ...now, day: clamp(Math.round(v), FIRST_DAY, YEAR_D) })}
      />
    </>
  );
}

function DaylengthTiles({ shown }: { shown: DaylengthFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.daylength.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "wind", label: p("wind_tile"), value: shown.wind_m_s, digits: 1, unit: "m/s", note: p("wind_note") },
        { key: "longer", label: p("longer_tile"), value: shown.longer_ms, digits: 2, unit: "ms" },
        { key: "calm", label: p("calm_tile"), value: shown.day_ms, digits: 2, unit: "ms" },
        { key: "clock", label: p("clock_tile"), value: shown.clock_ms, digits: 0, unit: "ms", note: p("clock_note") },
      ]}
    />
  );
}

function DaylengthPlay({ start, preview = false, paused = false }: { start: DaylengthRequest } & PreviewMode) {
  const { t } = useTranslation();
  // Waits for Run: the first thing a reader sees is one day, standing still.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [now, setNow] = useState<Setup>(() => ({
    day: preview ? PREVIEW_DAY : start.day,
    strength: start.strength,
  }));
  const shown = useMemo(() => figures(now), [now]);
  const status = useStatus(now, shown);
  // Each month is a sentence of its own: room from its 1st for a day of two digits.
  const later = useStatus(now, shown, now.day + 9);

  useFrameLoop(running, (dt) => {
    const day = now.day + DAYS_A_SECOND * dt;
    if (day < YEAR_D) setNow({ ...now, day });
    else if (preview) setNow({ ...now, day: FIRST_DAY });
    else {
      setNow({ ...now, day: YEAR_D });
      setRunning(false);
    }
  });

  /** Another day or wind: the year stands. */
  const set = (next: Setup) => {
    setRunning(false);
    setNow(next);
  };
  /** Run at the year's end begins the year again. */
  const run = (on: boolean) => {
    if (on && now.day >= YEAR_D) setNow({ ...now, day: FIRST_DAY });
    setRunning(on);
  };

  // A check case's "Set it up": its day and winds.
  useCheckSetting("daylength", (setting) => {
    if (preview) return false;
    set({
      day: settingNumber(setting, "day", now.day),
      strength: settingNumber(setting, "strength", now.strength),
    });
    return true;
  });

  const scene = <SceneView setup={now} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.daylength.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} />
          <RestartButton onClick={() => setNow({ ...now, day: FIRST_DAY })} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => setNow({ ...now, strength: 0 })}>
            {p("calm")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => set({ day: NINO_DAY, strength: NINO_STRENGTH })}>
            {p("nino")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <YearChart setup={now} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.daylength.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DaylengthSliders now={now} onChange={set} />
          <StatusLine widest={[later]}>{status}</StatusLine>
          <DaylengthTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
