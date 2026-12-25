import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LithiumRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lithium";
import { ExhibitFrame } from "./exhibit-frame";
import { LithiumComputed, LithiumModel, LithiumTrick } from "./lithium-sections";
import { CourseChart, SceneView } from "./lithium-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  course,
  figures,
  LIMIT_V,
  LOW_V,
  MODES,
  moment,
  type Course,
  type Mode,
  type Moment,
  type Phone,
} from "./simulate/lithium";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the current in A, the resistance in mΩ. */
const AMPS = { lowest: 0.5, highest: 8 } as const;
const MILLIOHMS = { lowest: 20, highest: 120 } as const;
/** The clock: ten minutes a second, a little faster in the preview. */
const PACE = 600;
const PREVIEW_PACE = 900;
const PREVIEW_FROM_S = 1800;

const clamp = (v: number, lowest: number, highest: number) => Math.min(highest, Math.max(lowest, v));
const other = (mode: Mode): Mode => (mode === "charge" ? "use" : "charge");

/** The phone a check case asks for, over the reader's. */
function setupFrom(current: Phone, setting: CheckSetting): Phone {
  const n = (key: "current_a" | "resistance_ohm" | "start") => settingNumber(setting, key, current[key]);
  return {
    mode: MODES.find((mode) => mode === setting.mode) ?? current.mode,
    current_a: n("current_a"),
    resistance_ohm: n("resistance_ohm"),
    start: n("start"),
  };
}

/**
 * The battery as a rocking chair (`experiments.lithium`): a phone's cell charged
 * and used, its lithium going across and coming back, from the browser port
 * (`simulate/lithium.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function LithiumPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.lithium as LithiumRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="lithium"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lithium.at.charge")}</p>
          <p>{t("experiments.lithium.at.use")}</p>
          <p>{t("experiments.lithium.at.slow")}</p>
        </>
      }
      whatHappens={<LithiumModel />}
      computed={<LithiumComputed />}
      sweetSpot={<LithiumTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LithiumPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Charged and used in turn, for the overview: the lithium across and back. */
export function LithiumPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lithium as LithiumRequest | undefined;
  return start ? <LithiumRocking start={start} paused={paused} /> : <PreviewPending />;
}

function LithiumRocking({ start, paused = false }: { start: Phone; paused?: boolean }) {
  // Half across at first: the still a list's card shows while nobody looks at it.
  const [clock, setClock] = useState(PREVIEW_FROM_S);
  const [there, back] = useMemo(() => {
    const charge: Phone = { ...start, mode: "charge", start: 0 };
    const way = course(charge);
    const use: Phone = { ...start, mode: "use", start: way.end_level };
    return [
      { phone: charge, way },
      { phone: use, way: course(use) },
    ];
  }, [start]);
  useFrameLoop(!paused, (dt) => setClock((c) => (c + dt * PREVIEW_PACE) % (there.way.end_s + back.way.end_s)));
  const crossing = clock < there.way.end_s;
  const { phone, way } = crossing ? there : back;
  return <SceneView mode={phone.mode} now={moment(phone, way, crossing ? clock : clock - there.way.end_s)} />;
}

/** Which of the status lines holds now. */
function statusKey(phone: Phone, way: Course, clock: number): string {
  if (clock >= way.end_s) return way.ended;
  if (phone.mode === "use") return "use";
  return clock < (way.limit_s ?? 0) ? "steady" : "held";
}

/** Charged or used, the current and the resistance. */
function LithiumSliders({ phone, onChange }: { phone: Phone; onChange: (next: Partial<Phone>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lithium.play.${key}`);
  return (
    <>
      <SliderField
        label={p("current")}
        unit="A"
        value={phone.current_a}
        min={AMPS.lowest}
        max={AMPS.highest}
        step={0.5}
        digits={1}
        marks={[4]}
        hint={p("current_hint")}
        onChange={(v) => onChange({ current_a: clamp(v, AMPS.lowest, AMPS.highest) })}
      />
      <SliderField
        label={p("resistance")}
        unit="mΩ"
        value={phone.resistance_ohm * 1000}
        min={MILLIOHMS.lowest}
        max={MILLIOHMS.highest}
        step={5}
        digits={0}
        marks={[50]}
        hint={p("resistance_hint")}
        onChange={(v) => onChange({ resistance_ohm: clamp(v, MILLIOHMS.lowest, MILLIOHMS.highest) / 1000 })}
      />
    </>
  );
}

function LithiumTiles({ phone, way, now }: { phone: Phone; way: Course; now: Moment }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.lithium.play.${key}`);
  const shown = useMemo(() => figures(phone, way), [phone, way]);
  return (
    <Figures
      tiles={[
        { key: "level", label: p("level_tile"), value: 100 * now.level, digits: 0, unit: "%" },
        { key: "lithium", label: p("lithium_tile"), value: now.lithium_mg, digits: 0, unit: "mg" },
        { key: "ions", label: p("ions_tile"), value: now.ions_per_s / 1e18, digits: 1, unit: "10¹⁸/s" },
        { key: "volts", label: p("volts_tile"), value: now.volts, digits: 2, unit: "V" },
        { key: "rest", label: p("rest_tile"), value: now.rest_v, digits: 2, unit: "V" },
        {
          key: "eighty",
          label: p("eighty_tile"),
          value: shown.eighty_s === null ? null : shown.eighty_s / 60,
          digits: 0,
          unit: "min",
          note: shown.eighty_s === null ? p(phone.mode === "use" ? "eighty_use" : "eighty_above") : undefined,
        },
        { key: "end", label: p("end_tile"), value: shown.end_s / 60, digits: 0, unit: "min" },
        { key: "stored", label: p("stored_tile"), value: shown.stored_wh, digits: 1, unit: "Wh" },
      ]}
    />
  );
}

function LithiumPlay({ start }: { start: Phone }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [phone, setPhone] = useState<Phone>(start);
  // Seconds since this charge, or this use, began.
  const [clock, setClock] = useState(0);
  const way = useMemo(() => course(phone), [phone]);
  const now = moment(phone, way, clock);

  useFrameLoop(running, (dt) => {
    const next = clock + dt * PACE;
    setClock(Math.min(way.end_s, next));
    if (next >= way.end_s) setRunning(false);
  });

  /** Any change goes on from the level the battery has now. */
  const change = (next: Partial<Phone>) => {
    setPhone({ ...phone, ...next, start: now.level });
    setClock(0);
  };
  const turnTo = (mode: Mode) => {
    change({ mode });
    setRunning(true);
  };

  // A check case's "Set it up": its charge from its level, run at once.
  useCheckSetting("lithium", (setting) => {
    setPhone(setupFrom(phone, setting));
    setClock(0);
    setRunning(true);
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.lithium.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const status = p(`status.${statusKey(phone, way, clock)}`, {
    i: n(phone.current_a, 1),
    limit: n((way.limit_s ?? 0) / 60, 0),
    end: n(way.end_s / 60, 0),
    max: n(LIMIT_V, 1),
    low: n(LOW_V, 1),
    level: n(100 * way.end_level, 0),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={clock > 0 && clock < way.end_s}
            // At its end the button sends the lithium back.
            onRunningChange={(on: boolean) => (on && clock >= way.end_s ? turnTo(other(phone.mode)) : setRunning(on))}
          />
          <RestartButton
            onClick={() => {
              setPhone(start);
              setClock(0);
            }}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("mode")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={phone.mode}
            onChange={turnTo}
            options={MODES.map((mode) => ({ value: mode, label: p(`modes.${mode}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView mode={phone.mode} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CourseChart phone={phone} way={way} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.lithium.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LithiumSliders phone={phone} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <LithiumTiles phone={phone} way={way} now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
