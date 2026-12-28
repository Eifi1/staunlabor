import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CandlepowerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CandlepowerComputed, CandlepowerModel, CandlepowerTrick } from "./candlepower-sections";
import { DayView, HallView, clockText } from "./candlepower-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/candlepower";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  HOUR,
  HOUSE_H,
  MASS_KG,
  PEOPLE,
  RUN_H,
  WALK_H,
  blocks,
  figures,
  type CandlepowerFigures,
  type Setup,
} from "./simulate/candlepower";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SEXES = ["female", "male"] as const;
const AGES = [18, 30, 60] as const;
/** The day runs at so many hours a second; the preview begins in the afternoon and rests so many hours' time at midnight. */
const HOURS_A_SECOND = 1;
const PREVIEW = { from: 14, rest: 2 } as const;
/** A quiet hour of the evening. */
const QUIET_H = 22;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * A person on a light bulb's power (`experiments.candlepower`): what an adult uses hour by hour, as bulbs, food and a hall's heating,
 * from the browser port (`simulate/candlepower.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CandlepowerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.candlepower as CandlepowerRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="candlepower"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.candlepower.at.see")}</p>
          <p>{t("experiments.candlepower.at.set")}</p>
        </>
      }
      whatHappens={<CandlepowerModel />}
      computed={<CandlepowerComputed />}
      sweetSpot={<CandlepowerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CandlepowerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The day running from the afternoon to midnight, for the overview. */
export function CandlepowerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.candlepower as CandlepowerRequest | undefined;
  return start ? <CandlepowerLoop start={start} paused={paused} /> : <PreviewPending />;
}

function CandlepowerLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt * HOURS_A_SECOND) % (HOUR[1] - PREVIEW.from + PREVIEW.rest)));
  return <DayView setup={{ ...start, hour: Math.min(HOUR[1], PREVIEW.from + clock) }} />;
}

type Change = (next: Partial<Setup>) => void;

/** Who it is: sex, age and mass. */
function PersonControls({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.candlepower.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("sex")}
        labelPlacement="above"
        size="sm"
        value={setup.sex}
        onChange={(v: string) => onChange({ sex: v })}
        options={SEXES.map((sex) => ({ value: sex, label: p(`sexes.${sex}`) }))}
      />
      <ToggleGroup
        label={p("age")}
        labelPlacement="above"
        size="sm"
        value={String(setup.age_from)}
        onChange={(v: string) => onChange({ age_from: Number(v) })}
        options={AGES.map((age) => ({ value: String(age), label: p(`ages.${age}`) }))}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={setup.mass_kg}
        min={MASS_KG[0]}
        max={MASS_KG[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ mass_kg: clamp(v, MASS_KG) })}
      />
    </>
  );
}

/** The day: its hour, what is done in it for how long, and the hall. */
function DayControls({
  setup,
  onChange,
  onHour,
  onHold,
}: {
  setup: Setup;
  onChange: Change;
  onHour: (hour: number) => void;
  onHold: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.candlepower.play.${key}`);
  const hours = (key: "house_h" | "walk_h" | "run_h", ends: readonly [number, number]) => ({
    label: p(key),
    unit: "h",
    value: setup[key],
    min: ends[0],
    max: ends[1],
    step: 0.25,
    digits: 2,
    onChange: (v: number) => onChange({ [key]: clamp(v, ends) }),
  });
  return (
    <>
      {/* Whoever is in this field stops the clock, or the next frame would write over what he types. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("hour")}
          unit="h"
          value={setup.hour}
          min={HOUR[0]}
          max={HOUR[1]}
          step={0.25}
          digits={2}
          hint={p("hour_hint")}
          onChange={(v) => onHour(clamp(v, HOUR))}
        />
      </div>
      <SliderField {...hours("house_h", HOUSE_H)} />
      <SliderField {...hours("walk_h", WALK_H)} />
      <SliderField {...hours("run_h", RUN_H)} hint={p("run_hint")} />
      <SliderField
        label={p("people")}
        unit=""
        value={setup.people}
        min={PEOPLE[0]}
        max={PEOPLE[1]}
        step={1}
        digits={0}
        hint={p("people_hint")}
        onChange={(v) => onChange({ people: Math.round(clamp(v, PEOPLE)) })}
      />
    </>
  );
}

function CandlepowerTiles({ shown }: { shown: CandlepowerFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.candlepower.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("rest", shown.rest_w, 0, "W"),
        tile("mean", shown.mean_w, 0, "W"),
        tile("so_far", shown.so_far_mj, 1, "MJ"),
        tile("day", shown.day_mj, 1, "MJ"),
        tile("kcal", shown.day_kcal, 0, "kcal"),
        tile("bread", shown.bread_g, 0, "g"),
      ]}
    />
  );
}

/** The day's clock: Run goes on from where it stands, from midnight if the day is over. */
function useDay(start: Setup) {
  const [setup, setSetup] = useState<Setup>(start);
  const { running, setRunning } = useRunning({ initially: false });
  useFrameLoop(running, (dt) => {
    const next = setup.hour + dt * HOURS_A_SECOND;
    if (next >= HOUR[1]) setRunning(false);
    setSetup({ ...setup, hour: Math.min(HOUR[1], next) });
  });
  return {
    setup,
    running,
    run: (on: boolean) => {
      if (on && setup.hour >= HOUR[1]) setSetup({ ...setup, hour: HOUR[0] });
      setRunning(on);
    },
    change: (next: Partial<Setup>) => setSetup({ ...setup, ...next }),
    /** An hour set by hand holds: the clock stops. */
    setHour: (hour: number) => {
      setRunning(false);
      setSetup({ ...setup, hour });
    },
    /** A whole setting, by a check case. */
    replace: (next: Setup) => {
      setRunning(false);
      setSetup(next);
    },
  };
}

function CandlepowerPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.candlepower.play.${key}`, values);
  const { setup, running, run, change, setHour, replace } = useDay(start);
  const shown = figures(setup);
  const jog = blocks(setup).find((b) => b.what === "run");

  // A check case's "Set it up": the person, the day and the hall.
  useCheckSetting("candlepower", (setting) => {
    const n = (key: keyof Setup & string) => settingNumber(setting, key, Number(setup[key]));
    replace({
      sex: setting.sex === "female" ? "female" : "male",
      age_from: n("age_from"),
      mass_kg: n("mass_kg"),
      hour: n("hour"),
      house_h: n("house_h"),
      walk_h: n("walk_h"),
      run_h: n("run_h"),
      people: n("people"),
    });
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
            onRunningChange={run}
            started={setup.hour > HOUR[0] && setup.hour < HOUR[1]}
          />
          <Button size="sm" variant="secondary" onClick={() => setHour(QUIET_H)}>
            {p("sit")}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={!jog}
            onClick={() => jog && setHour((jog.from_h + jog.to_h) / 2)}
          >
            {p("jog")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <DayView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <HallView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("hall_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine className="min-h-[2lh] text-sm font-medium text-primary" aria-live={running ? "off" : "polite"}>
            {p("status", {
              time: clockText(setup.hour),
              what: t(`experiments.candlepower.activities.${shown.now}`),
              watts: formatNumber(shown.now_w, 0, locale),
              bulbs: formatNumber(shown.bulbs, 1, locale),
            })}
          </StatusLine>
          <PersonControls setup={setup} onChange={change} />
          <DayControls setup={setup} onChange={change} onHour={setHour} onHold={() => run(false)} />
          <CandlepowerTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
