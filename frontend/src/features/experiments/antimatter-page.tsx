import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { AntimatterRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { energy, large, massText, time, written } from "./antimatter-format";
import { AntimatterComputed, AntimatterModel, AntimatterTrick } from "./antimatter-sections";
import { EnergyView, LadderView, MeetingView } from "./antimatter-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/antimatter";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, POWER, TURNED_PCT, type AntimatterFigures, type Kind, type Setup } from "./simulate/antimatter";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long one meeting takes on the page, and how long the whole picture then stands in the preview, seconds. */
const MEETING_S = 4;
const REST_S = 1.5;
const KINDS: readonly Kind[] = ["positrons", "antihydrogen"];
/** The powers of ten that have a unit of their own. */
const MARKS = ["1 pg", "1 ng", "1 µg", "1 mg", "1 g"].map((label, k) => ({ value: -12 + 3 * k, label }));
/** From an hour of the city on the sentence speaks of the city, below it of a lamp. */
const CITY_FROM_S = 3600;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    power: clamp(settingNumber(setting, "power", current.power), POWER),
    turned_pct: clamp(settingNumber(setting, "turned_pct", current.turned_pct), TURNED_PCT),
    kind: KINDS.find((name) => name === setting.kind) ?? current.kind,
  };
}

/**
 * One gram of antimatter (`experiments.antimatter`): a particle meets its opposite, both are gone, and what their mass was flies off as energy, from
 * the browser port (`simulate/antimatter.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function AntimatterPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.antimatter as AntimatterRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="antimatter"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.antimatter.at.meeting")}</p>
          <p>{t("experiments.antimatter.at.play")}</p>
        </>
      }
      whatHappens={<AntimatterModel />}
      computed={<AntimatterComputed />}
      sweetSpot={<AntimatterTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AntimatterPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** An electron with a positron, then a proton with an antiproton, again and again, for the overview. */
export function AntimatterPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.antimatter as AntimatterRequest | undefined;
  return start ? <AntimatterTour start={start} paused={paused} /> : <PreviewPending />;
}

function AntimatterTour({ start, paused }: { start: AntimatterRequest } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const each = MEETING_S + REST_S;
  const kind = KINDS[Math.floor(clock / each) % KINDS.length];
  const shown = useMemo(() => figures({ ...start, kind }), [start, kind]);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (KINDS.length * each)));
  return <MeetingView kind={kind} shown={shown} share={Math.min(1, (clock % each) / MEETING_S)} />;
}

/** A time with its unit in the reader's words. */
function useTimeText() {
  const { t } = useTranslation();
  const locale = useLocale();
  return (seconds: number) => {
    const shown = time(seconds);
    return written({ ...shown, unit: t(`experiments.antimatter.units.${shown.unit}`) }, locale);
  };
}

/** What comes out, and how long it would run the city or, below an hour of that, a lamp. */
function useStatus(shown: AntimatterFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const timeText = useTimeText();
  const city = shown.city_s >= CITY_FROM_S;
  return t(`experiments.antimatter.play.status.${city ? "city" : "lamp"}`, {
    mass: massText(shown.mass_g, locale),
    energy: written(energy(shown.energy_j), locale),
    electric: written(energy(shown.electric_j), locale),
    time: timeText(city ? shown.city_s : shown.lamp_s),
  });
}

function AntimatterSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.antimatter.play.${key}`);
  return (
    <>
      <SliderField
        label={p("power")}
        unit=""
        value={setup.power}
        min={POWER[0]}
        max={POWER[1]}
        step={0.01}
        digits={2}
        marks={MARKS}
        hint={p("power_hint")}
        onChange={(v) => onSetup({ ...setup, power: clamp(v, POWER) })}
      />
      <SliderField
        label={p("turned")}
        unit="%"
        value={setup.turned_pct}
        min={TURNED_PCT[0]}
        max={TURNED_PCT[1]}
        step={1}
        digits={0}
        marks={[33]}
        hint={p("turned_hint")}
        onChange={(v) => onSetup({ ...setup, turned_pct: clamp(v, TURNED_PCT) })}
      />
    </>
  );
}

/** What it would run, and what making it takes. */
function AntimatterTiles({ shown }: { shown: AntimatterFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.antimatter.play.${key}`);
  const lasting = (seconds: number) => {
    const of = time(seconds);
    return { ...of, unit: t(`experiments.antimatter.units.${of.unit}`) };
  };
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "city", label: p("city"), ...lasting(shown.city_s) },
        { key: "lamp", label: p("lamp"), ...lasting(shown.lamp_s) },
        {
          key: "meeting",
          label: p("meeting"),
          value: shown.meeting_mev,
          digits: shown.meeting_mev < 10 ? 3 : 0,
          unit: "MeV",
        },
        {
          key: "making",
          label: p("making"),
          ...large(shown.making_j / 3.6e6, "kWh"),
          note: p("making_note"),
        },
        {
          key: "factory",
          label: p("factory"),
          ...large(shown.factory_years, t("experiments.antimatter.units.years")),
          note: p("factory_note"),
        },
      ]}
    />
  );
}

function AntimatterPlay({ start }: { start: AntimatterRequest }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // Until the reader lets the two meet, and once they have, the whole picture stands.
  const [clock, setClock] = useState<number | null>(null);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(shown);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt;
    // A frame still under way when the meeting ends finds no clock: it must not begin another.
    if (next < MEETING_S) setClock((now) => (now === null ? null : next));
    else {
      setClock(null);
      setRunning(false);
    }
  });
  /** Starts or stops; a reader who asked for reduced motion keeps the whole picture. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) return;
    if (on && clock === null) setClock(0);
    setRunning(on);
  };
  /** Other particles: the meeting ends, its whole picture stands. The amounts leave it alone, it is one pair's. */
  const change = (next: Setup) => {
    if (next.kind !== setup.kind) {
      setRunning(false);
      setClock(null);
    }
    setSetup(next);
  };

  useCheckSetting("antimatter", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.antimatter.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock !== null} onRunningChange={go} />
          <RestartButton onClick={() => setClock(startsRunning() ? 0 : null)} onRunningChange={go} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("play.kind")}
            labelPlacement="above"
            size="sm"
            value={setup.kind}
            onChange={(kind: Kind) => change({ ...setup, kind })}
            options={KINDS.map((kind) => ({ value: kind, label: p(`kinds.${kind}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <MeetingView kind={setup.kind} shown={shown} share={clock === null ? 1 : clock / MEETING_S} />
            <figcaption className="text-center text-caption text-muted">{p(`scene.caption_${setup.kind}`)}</figcaption>
          </figure>
          <figure className="space-y-2">
            <EnergyView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("energy.caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <LadderView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("ladder.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <AntimatterSliders setup={setup} onSetup={change} />
          <AntimatterTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
