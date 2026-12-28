import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { GlowstickRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/glowstick";
import { ExhibitFrame } from "./exhibit-frame";
import { GlowstickComputed, GlowstickModel, GlowstickTrick } from "./glowstick-sections";
import { FIRST_MIN, LAST_MIN, percentOf, SticksView, timeParts, TimeView } from "./glowstick-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FAINT,
  figures,
  GLOW_KJ,
  LEAST_C,
  LEAST_KJ,
  MILK_KJ,
  MOST_C,
  MOST_KJ,
  type GlowstickFigures,
  type Sticks,
} from "./simulate/glowstick";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The picture's pace: seconds from the first minute to the last, and for the look at the end. */
const RUN_S = 20;
const END_S = 2.5;
/** So close, as a ratio, two brightnesses are called equal. */
const ALIKE = 1.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The minute the picture shows after `run` seconds: every second as many times later as the one before. */
const minutesAt = (run: number) => FIRST_MIN * (LAST_MIN / FIRST_MIN) ** Math.min(1, run / RUN_S);
const runAt = (minutes: number) => (RUN_S * Math.log(minutes / FIRST_MIN)) / Math.log(LAST_MIN / FIRST_MIN);

/** The sticks a check case asks for, over the reader's. */
const sticksFrom = (current: Sticks, setting: CheckSetting): Sticks => ({
  left_c: settingNumber(setting, "left_c", current.left_c),
  right_c: settingNumber(setting, "right_c", current.right_c),
  energy_kj: settingNumber(setting, "energy_kj", current.energy_kj),
});

const sticksOf = ({ left_c, right_c, energy_kj }: GlowstickRequest): Sticks => ({ left_c, right_c, energy_kj });

/**
 * Cold slows the glow (`experiments.glowstick`): two glow sticks snapped at the same
 * moment, each in water as warm as the reader likes; the warm one is bright and soon
 * dark, the cold one faint for hours. From the browser port (`simulate/glowstick.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GlowstickPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.glowstick as GlowstickRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="glowstick"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.glowstick.at.stick")}</p>
          <p>{t("experiments.glowstick.at.play")}</p>
          <p>{t("experiments.glowstick.at.milk")}</p>
        </>
      }
      whatHappens={<GlowstickModel />}
      computed={<GlowstickComputed />}
      sweetSpot={<GlowstickTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GlowstickPlay start={sticksOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The two sticks fading, for the overview. */
export function GlowstickPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glowstick as GlowstickRequest | undefined;
  if (!start) return <PreviewPending />;
  return <GlowstickPlay start={sticksOf(start)} preview paused={paused} />;
}

/** What the status says: which stick is brighter now, how many times, and what the cooler one still gives. */
function statusOf(sticks: Sticks, now: GlowstickFigures) {
  if (sticks.left_c === sticks.right_c) return { key: "same", ratio: 1, light: now.left.brightness };
  const rightWarmer = sticks.right_c > sticks.left_c;
  const warm = (rightWarmer ? now.right : now.left).brightness;
  const cool = (rightWarmer ? now.left : now.right).brightness;
  if (Math.max(warm, cool) < FAINT) return { key: "dark", ratio: 1, light: cool };
  if (warm < FAINT) return { key: "burnt", ratio: 1, light: cool };
  if (warm > ALIKE * cool) return { key: "warm", ratio: warm / cool, light: cool };
  if (cool > ALIKE * warm) return { key: "cool", ratio: cool / warm, light: cool };
  return { key: "level", ratio: 1, light: cool };
}

/** The two temperatures, the time and the energy, what is seen and the figures, beside the views. */
function GlowstickControls({
  sticks,
  onSticks,
  minutes,
  onMinutes,
  now,
}: {
  sticks: Sticks;
  onSticks: (next: Sticks) => void;
  minutes: number;
  onMinutes: (next: number) => void;
  now: GlowstickFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.glowstick.play.${key}`, o);
  const { key, ratio, light } = statusOf(sticks, now);
  const time = (key: string, label: string, minutes: number | null, note?: string) => {
    if (minutes === null) return { key, label, value: null, digits: 0, unit: "", note };
    const { value, digits, unit } = timeParts(minutes);
    return { key, label, value, digits, unit: p(`unit.${unit}`), note };
  };
  const paces = [now.left.pace, now.right.pace];
  const fresh = Math.max(...paces) / Math.min(...paces);
  return (
    <>
      {(["left_c", "right_c"] as const).map((side) => (
        <SliderField
          key={side}
          label={p(side)}
          unit="°C"
          value={sticks[side]}
          min={LEAST_C}
          max={MOST_C}
          step={1}
          digits={0}
          hint={p(`${side}_hint`)}
          onChange={(v) => onSticks({ ...sticks, [side]: Math.round(clamp(v, LEAST_C, MOST_C)) })}
        />
      ))}
      <SliderField
        label={p("minutes")}
        unit="min"
        value={minutes}
        min={FIRST_MIN}
        max={LAST_MIN}
        step={1}
        digits={0}
        log
        marks={[60, 1440]}
        hint={p("minutes_hint")}
        onChange={(v) => onMinutes(clamp(v, FIRST_MIN, LAST_MIN))}
      />
      <SliderField
        label={p("energy_kj")}
        unit="kJ/mol"
        value={sticks.energy_kj}
        min={LEAST_KJ}
        max={MOST_KJ}
        step={0.1}
        digits={1}
        marks={[GLOW_KJ, MILK_KJ]}
        hint={p("energy_kj_hint")}
        onChange={(v) => onSticks({ ...sticks, energy_kj: Math.round(10 * clamp(v, LEAST_KJ, MOST_KJ)) / 10 })}
      />
      <StatusLine>
        {p(`status.${key}`, { times: formatSig(ratio, locale, 2), light: percentOf(light, locale) })}
      </StatusLine>
      <Figures
        tiles={[
          { key: "fresh", label: p("fresh_tile"), value: fresh, digits: fresh < 10 ? 1 : 0, note: p("fresh_note") },
          time("level", p("level_tile"), now.level_min),
          time("left", p("left_tile"), now.left.faint_min, p("faint_note")),
          time("right", p("right_tile"), now.right.faint_min, p("faint_note")),
        ]}
      />
    </>
  );
}

function GlowstickPlay({ start, preview = false, paused = false }: { start: Sticks } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [sticks, setSticks] = useState(start);
  const [run, setRun] = useState(0);
  const minutes = minutesAt(run);
  const now = useMemo(() => figures(sticks, minutes), [sticks, minutes]);

  useFrameLoop(running, (dt) => setRun(run + dt > RUN_S + END_S ? 0 : run + dt));

  /** The time is the reader's: the picture stands there. */
  const goTo = (next: number) => {
    setRunning(false);
    setRun(runAt(next));
  };

  // A check case's "Set it up": two fresh sticks.
  useCheckSetting("glowstick", (setting) => {
    if (preview) return false;
    setSticks(sticksFrom(sticks, setting));
    setRun(0);
    return true;
  });

  const scene = <SticksView sticks={sticks} minutes={minutes} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.glowstick.play.${key}`);
  const level = now.level_min;
  const shown = level !== null && level >= FIRST_MIN && level <= LAST_MIN;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={run > 0} />
          <RestartButton onClick={() => setRun(0)} onRunningChange={setRunning} />
          <Button size="sm" disabled={!shown} onClick={() => shown && goTo(level)}>
            {p("level")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TimeView sticks={sticks} minutes={minutes} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.glowstick.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <GlowstickControls sticks={sticks} onSticks={setSticks} minutes={minutes} onMinutes={goTo} now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
