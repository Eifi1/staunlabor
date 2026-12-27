import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HawaiiRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hawaii";
import { ExhibitFrame } from "./exhibit-frame";
import { HawaiiComputed, HawaiiModel, HawaiiTrick } from "./hawaii-sections";
import { AgesChart, PlateView } from "./hawaii-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  best,
  FASTEST,
  figures,
  inside,
  LEAST_AZIMUTH,
  MOST_AZIMUTH,
  MOST_TURN,
  oldestMa,
  SLOWEST,
  verdict,
  VIEWS,
  type Slide,
} from "./simulate/hawaii";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.hawaii.play.status",
  widest: {
    past: { t: "00.0", n: "00" },
  },
};

/** Whatever the stretch, its whole past takes this long, s. */
const RUN_S = 10;
/** The preview's pace, million years a second, and how long it stands at today, in million years. */
const PREVIEW_PACE = 4;
const PREVIEW_REST = 10;

/**
 * The island drifts away (`experiments.hawaii`): a plate slides over a hot spot
 * that stays and makes one volcano after the other; the reader sets how fast
 * it goes and where, and compares the row with the real islands. From the
 * browser port (`simulate/hawaii.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function HawaiiPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.hawaii as HawaiiRequest | undefined) ?? null;
  const [chosen, setSlide] = useState<Slide | null>(null);
  const slide = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="hawaii"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hawaii.at.row")}</p>
          <p>{t("experiments.hawaii.at.fire")}</p>
          <p>{t("experiments.hawaii.at.try")}</p>
        </>
      }
      whatHappens={<HawaiiModel />}
      computed={<HawaiiComputed />}
      sweetSpot={<HawaiiTrick slide={slide} />}
    >
      {defaults.isPending || !slide ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HawaiiPlay slide={slide} onSlide={setSlide} />
      )}
    </ExhibitFrame>
  );
}

/** The best row made again and again, for the overview. */
export function HawaiiPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data ? <HawaiiPlay slide={best("hawaiian")} preview paused={paused} /> : <PreviewPending />;
}

const p = (key: string) => `experiments.hawaii.play.${key}`;

/** What the reader is told: how many volcanoes there are yet, or, at today, what to change first. */
function useStatus(slide: Slide, now: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  if (now > 0) {
    const all = inside(slide.reach);
    const made = all.filter(([, , age]) => age >= now).length;
    return t(p("status.past"), { t: n(now, 1), n: n(made), all: n(all.length) });
  }
  const f = figures(slide);
  return t(p(`status.${verdict(slide)}`), { miss: n(f.miss_km), least: n(f.least_km) });
}

/** The sliders: the plate's speed and direction, its turn where the bend is in sight, and the clock. */
function Sliders({
  slide,
  onSlide,
  clock,
}: {
  slide: Slide;
  onSlide: (next: Slide) => void;
  clock: { now: number; set: (now: number) => void };
}) {
  const { t } = useTranslation();
  const oldest = oldestMa(slide.reach);
  return (
    <>
      <SliderField
        label={t(p("speed"))}
        unit="mm/a"
        value={slide.speed_mm_yr}
        min={SLOWEST}
        max={FASTEST}
        step={1}
        digits={0}
        hint={t(p("speed_hint"))}
        onChange={(v) => onSlide({ ...slide, speed_mm_yr: v })}
      />
      <SliderField
        label={t(p("azimuth"))}
        unit="°"
        value={slide.azimuth_deg}
        min={LEAST_AZIMUTH}
        max={MOST_AZIMUTH}
        step={1}
        digits={0}
        marks={[270, 315, 360]}
        hint={t(p("azimuth_hint"))}
        onChange={(v) => onSlide({ ...slide, azimuth_deg: v })}
      />
      {slide.reach === "whole" && (
        <SliderField
          label={t(p("turn"))}
          unit="°"
          value={slide.turn_deg}
          min={0}
          max={MOST_TURN}
          step={1}
          digits={0}
          hint={t(p("turn_hint"))}
          onChange={(v) => onSlide({ ...slide, turn_deg: v })}
        />
      )}
      <SliderField
        label={t(p("clock"))}
        unit={t(p("clock_unit"))}
        value={clock.now}
        min={0}
        max={oldest}
        step={0.1}
        digits={1}
        hint={t(p("clock_hint"))}
        onChange={(v) => clock.set(v)}
      />
    </>
  );
}

/** The figures under the sliders. */
function Tiles({ slide }: { slide: Slide }) {
  const { t } = useTranslation();
  const f = figures(slide);
  return (
    <Figures
      tiles={[
        { key: "miss", label: t(p("miss_tile")), value: f.miss_km, digits: 0, unit: "km" },
        { key: "least", label: t(p("least_tile")), value: f.least_km, digits: 0, unit: "km" },
        { key: "life", label: t(p("life_tile")), value: f.life_m, digits: 1, unit: "m" },
        { key: "nails", label: t(p("nails_tile")), value: f.nails, digits: 1, unit: "×" },
      ]}
    />
  );
}

/** The clock: from the oldest volcano down to today, and in the preview over again after a rest. */
function useClock(oldest: number, { preview = false, paused = false }: PreviewMode) {
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(preview ? oldest : 0);
  // Another stretch may not go back so far: the clock stands at its beginning then.
  const now = Math.min(Math.max(clock, 0), oldest);
  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((ma) => (ma < -PREVIEW_REST ? oldest : ma - PREVIEW_PACE * dt));
      return;
    }
    const next = Math.max(0, now - (oldest / RUN_S) * dt);
    setClock(next);
    if (next <= 0) setRunning(false);
  });
  return { now, setClock, running, setRunning };
}

function HawaiiPlay({
  slide,
  onSlide,
  preview = false,
  paused = false,
}: { slide: Slide; onSlide?: (next: Slide) => void } & PreviewMode) {
  const { t } = useTranslation();
  const oldest = oldestMa(slide.reach);
  const { now, setClock, running, setRunning } = useClock(oldest, { preview, paused });
  const status = useStatus(slide, now);

  /** The clock stopped at a moment: by hand, or at today. */
  const stopAt = (ma: number) => {
    setRunning(false);
    setClock(ma);
  };
  const today = (next: Slide) => {
    onSlide?.(next);
    stopAt(0);
  };
  // A check case's "Set it up": its plate and its stretch of the chain, today.
  useCheckSetting("hawaii", (setting) => {
    if (preview || !onSlide) return false;
    today({
      reach: VIEWS.find((reach) => reach === setting.reach) ?? slide.reach,
      speed_mm_yr: settingNumber(setting, "speed_mm_yr", slide.speed_mm_yr),
      azimuth_deg: settingNumber(setting, "azimuth_deg", slide.azimuth_deg),
      turn_deg: settingNumber(setting, "turn_deg", slide.turn_deg),
    });
    return true;
  });

  if (preview || !onSlide) return <PlateView slide={slide} now={now} />;

  /** From today it starts over with the oldest volcano. */
  const go = (on: boolean) => {
    if (on && now <= 0) setClock(oldest);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={t(p("title"))}
      hint={t(p("hint"))}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={now > 0 && now < oldest} />
          <RestartButton onClick={() => setClock(oldest)} onRunningChange={setRunning} />
          <Button size="sm" onClick={() => today(best(slide.reach))}>
            {t(p("fit"))}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t(p("reach"))}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={slide.reach}
            onChange={(reach) => today({ ...slide, reach })}
            options={VIEWS.map((reach) => ({ value: reach, label: t(p(`reaches.${reach}`)) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <PlateView slide={slide} now={now} onSlide={today} />
            <figcaption className="text-center text-caption text-muted">{t(p("caption"))}</figcaption>
          </figure>
          <figure className="space-y-1">
            <AgesChart slide={slide} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hawaii.ages.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Sliders slide={slide} onSlide={onSlide} clock={{ now, set: stopAt }} />
          <Tiles slide={slide} />
        </div>
      </div>
    </WidgetCard>
  );
}
