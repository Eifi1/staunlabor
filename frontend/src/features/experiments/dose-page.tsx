import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DoseRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { DoseComputed, DoseModel, DoseTrick } from "./dose-sections";
import { BodyView, DayView, clockOf } from "./dose-views";
import { CHECKS } from "./checks/dose";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { WAKEFUL_MG, bodyMg, cupHours, figures, waterL, type Day, type DoseFigures } from "./simulate/dose";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the cups, their caffeine, the first one's hour and the
 *  hours between them; the body's mass, the half-life and bedtime. */
const CUPS = { lowest: 0, highest: 8 } as const;
const MG = { lowest: 0, highest: 300 } as const;
const FIRST = { lowest: 4, highest: 22 } as const;
const EVERY = { lowest: 0.5, highest: 12 } as const;
const MASS = { lowest: 35, highest: 120 } as const;
const HALF = { lowest: 1.5, highest: 16 } as const;
const BED = { lowest: 19, highest: 28 } as const;
/** How fast the hours run: one, three and ten a second. */
const SPEEDS = [1, 3, 10] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview's loop: the day from 06:00 at four hours a second. */
const PREVIEW = { from: 6, rate: 4, loop: 20 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The day a check case asks for, over the reader's. */
function setupFrom(current: Day, setting: CheckSetting): Day {
  const n = (key: keyof Day) => settingNumber(setting, key, current[key]);
  return {
    mass_kg: n("mass_kg"),
    half_life_h: n("half_life_h"),
    volume_l_per_kg: n("volume_l_per_kg"),
    absorb_per_h: n("absorb_per_h"),
    cups: Math.round(n("cups")),
    first_h: n("first_h"),
    every_h: n("every_h"),
    mg: n("mg"),
    bed_h: n("bed_h"),
  };
}

/** The hours the day is drawn over: an hour before the first cup, three past
 *  bedtime or the last cup, in whole hours. */
function rangeOf(d: Day): [number, number] {
  const cups = cupHours(d);
  const last = cups.length > 0 ? cups[cups.length - 1] : d.first_h;
  const from = Math.max(0, Math.floor(Math.min(d.first_h, last) - 1));
  return [from, Math.min(72, Math.ceil(Math.max(d.bed_h + 3, last + 8, from + 6)))];
}

/**
 * How long the coffee lasts (`experiments.dose`): a day's cups of coffee in the
 * blood, from the browser port (`simulate/dose.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DosePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.dose as DoseRequest | undefined) ?? null;
  const [chosen, setDay] = useState<Day | null>(null);
  const day = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="dose"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dose.at.stand")}</p>
          <p>{t("experiments.dose.at.play")}</p>
          <p>{t("experiments.dose.at.end")}</p>
        </>
      }
      whatHappens={<DoseModel />}
      computed={<DoseComputed />}
      sweetSpot={<DoseTrick d={day} />}
    >
      {defaults.isPending || !start || !day ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DosePlay day={day} usual={start} onDay={setDay} />
      )}
    </ExhibitFrame>
  );
}

/** The day running by, again and again, for the overview. */
export function DosePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dose as DoseRequest | undefined;
  return start ? <DosePlay day={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: how much is in the body now and what it means for
 *  the night. */
function statusOf(s: Say, d: Day, shown: DoseFigures, hour: number, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const inside = bodyMg(d, hour);
  const cups = cupHours(d);
  const values = { clock: clockOf(hour), mg: n(inside, 0), bed: clockOf(d.bed_h) };
  if (cups.length === 0 || d.mg === 0) return s("dry", { clock: clockOf(hour) });
  if (hour < cups[0]) return s("before", { ...values, first: clockOf(cups[0]) });
  if (hour >= d.bed_h) {
    const share = shown.last_share === null ? "" : n(100 * shown.last_share, 0);
    return s("bed", { ...values, level: n(shown.bed_mg_per_l, 2), share });
  }
  if (inside >= WAKEFUL_MG) return s("over", { ...values, wakeful: n(WAKEFUL_MG, 0) });
  return s("under", { ...values, wakeful: n(WAKEFUL_MG, 0) });
}

/** The day's four sliders: the cups, their caffeine, the first one and the gap. */
function DaySliders({ day, onDay }: { day: Day; onDay: (next: Day) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dose.play.${key}`);
  return (
    <>
      <SliderField
        label={p("cups")}
        unit=""
        value={day.cups}
        min={CUPS.lowest}
        max={CUPS.highest}
        step={1}
        digits={0}
        hint={p("cups_hint")}
        onChange={(v) => onDay({ ...day, cups: Math.round(clamp(v, CUPS.lowest, CUPS.highest)) })}
      />
      <SliderField
        label={p("mg")}
        unit="mg"
        value={day.mg}
        min={MG.lowest}
        max={MG.highest}
        step={5}
        digits={0}
        marks={[90]}
        hint={p("mg_hint")}
        onChange={(v) => onDay({ ...day, mg: clamp(v, MG.lowest, MG.highest) })}
      />
      <SliderField
        label={p("first")}
        unit="h"
        value={day.first_h}
        min={FIRST.lowest}
        max={FIRST.highest}
        step={0.5}
        digits={1}
        hint={p("first_hint")}
        onChange={(v) => onDay({ ...day, first_h: clamp(v, FIRST.lowest, FIRST.highest) })}
      />
      <SliderField
        label={p("every")}
        unit="h"
        value={day.every_h}
        min={EVERY.lowest}
        max={EVERY.highest}
        step={0.5}
        digits={1}
        disabled={day.cups < 2}
        hint={p("every_hint")}
        onChange={(v) => onDay({ ...day, every_h: clamp(v, EVERY.lowest, EVERY.highest) })}
      />
    </>
  );
}

/** The drinker's three sliders: the mass, the half-life and bedtime. */
function BodySliders({ day, onDay }: { day: Day; onDay: (next: Day) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dose.play.${key}`);
  return (
    <>
      <SliderField
        label={p("mass")}
        unit="kg"
        value={day.mass_kg}
        min={MASS.lowest}
        max={MASS.highest}
        step={1}
        digits={0}
        marks={[70]}
        hint={p("mass_hint")}
        onChange={(v) => onDay({ ...day, mass_kg: clamp(v, MASS.lowest, MASS.highest) })}
      />
      <SliderField
        label={p("half")}
        unit="h"
        value={day.half_life_h}
        min={HALF.lowest}
        max={HALF.highest}
        step={0.1}
        digits={1}
        marks={[3.5, 4, 6, 11.5]}
        hint={p("half_hint")}
        onChange={(v) => onDay({ ...day, half_life_h: clamp(v, HALF.lowest, HALF.highest) })}
      />
      <SliderField
        label={p("bed")}
        unit="h"
        value={day.bed_h}
        min={BED.lowest}
        max={BED.highest}
        step={0.5}
        digits={1}
        marks={[23]}
        hint={p("bed_hint")}
        onChange={(v) => onDay({ ...day, bed_h: clamp(v, BED.lowest, BED.highest) })}
      />
    </>
  );
}

/** The sliders, the status and the figures, beside the views. */
function DoseControls({
  day,
  onDay,
  shown,
  status,
}: {
  day: Day;
  onDay: (next: Day) => void;
  shown: DoseFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dose.play.${key}`);
  const piles = shown.bed_mg_per_l > 0 ? 100 * (shown.settled_bed_mg_per_l / shown.bed_mg_per_l - 1) : null;
  const cups = cupHours(day);
  // How long the body stays over a cup of 100 mg, after the last cup.
  const awake = shown.quiet_h === null || cups.length === 0 ? null : shown.quiet_h - cups[cups.length - 1];
  return (
    <>
      <DaySliders day={day} onDay={onDay} />
      <BodySliders day={day} onDay={onDay} />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "peak", label: p("peak_tile"), value: 60 * shown.peak_h, digits: 0, unit: "min" },
          { key: "high", label: p("high_tile"), value: shown.peak_mg_per_l || null, digits: 2, unit: "mg/L" },
          { key: "bed_level", label: p("bed_level_tile"), value: shown.bed_mg_per_l, digits: 2, unit: "mg/L" },
          { key: "bed", label: p("bed_tile"), value: shown.bed_mg, digits: 0, unit: "mg" },
          {
            key: "share",
            label: p("share_tile"),
            value: shown.last_share === null ? null : 100 * shown.last_share,
            digits: 0,
            unit: "%",
          },
          { key: "awake", label: p("awake_tile"), value: awake, digits: 1, unit: "h" },
          { key: "piles", label: p("piles_tile"), value: piles, digits: 1, unit: "%" },
          { key: "water", label: p("water_tile"), value: waterL(day), digits: 1, unit: "L" },
        ]}
      />
    </>
  );
}

function DosePlay({
  day,
  usual,
  onDay,
  preview = false,
  paused = false,
}: { day: Day; usual?: Day; onDay?: (next: Day) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [from, to] = rangeOf(day);
  const [clock, setHour] = useState(from);
  const [speed, setSpeed] = useState<Speed>(3);
  const shown = figures(day);
  const hour = Math.min(Math.max(clock, from), to);

  // From the clock as it stands, not as this render saw it: frames that come
  // before the next render would each start again from the same hour.
  useFrameLoop(running, (dt) => {
    setHour((h) =>
      preview
        ? PREVIEW.from + ((h - PREVIEW.from + dt * PREVIEW.rate) % PREVIEW.loop)
        : Math.min(Math.max(h, from) + dt * speed, to),
    );
  });

  // The day ends at bedtime, or two hours after the last cup: the clock stops there.
  useEffect(() => {
    if (!preview && running && clock >= to) setRunning(false);
  }, [preview, running, clock, to, setRunning]);

  // A check case's "Set it up": its day, stopped at the hour the case reads.
  useCheckSetting("dose", (setting) => {
    if (preview || !onDay) return false;
    const next = setupFrom(day, setting);
    onDay(next);
    setHour(settingNumber(setting, "hour", rangeOf(next)[0]));
    setRunning(false);
    return true;
  });

  const scene = <BodyView d={day} shown={shown} hour={hour} />;
  if (preview || !onDay) return scene;

  const p = (key: string) => t(`experiments.dose.play.${key}`);
  const done = hour >= to;
  /** Run from the morning again where the day is over. */
  const go = (on: boolean) => {
    if (on && done) setHour(from);
    setRunning(on);
  };
  const toBed = () => {
    setRunning(false);
    setHour(Math.min(day.bed_h, to));
  };
  /** The usual day again, from its first hour. */
  const asUsual = () => {
    if (usual) onDay(usual);
    setHour(rangeOf(usual ?? day)[0]);
    setRunning(false);
  };
  const say: Say = (key, o) => t(`experiments.dose.play.status.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={hour > from} />
          <RestartButton onClick={() => setHour(from)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={toBed}>
            {p("to_bed")}
          </Button>
          <Button variant="secondary" size="sm" onClick={asUsual}>
            {p("as_usual")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            labelOf={(s) => t(`experiments.dose.play.speeds.${s}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-md space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <DayView d={day} shown={shown} hour={hour} from={from} to={to} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.dose.course.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DoseControls day={day} onDay={onDay} shown={shown} status={statusOf(say, day, shown, hour, locale)} />
        </div>
      </div>
    </WidgetCard>
  );
}
