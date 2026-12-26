import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CurvedtrackRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/curvedtrack";
import { CurvedtrackComputed, CurvedtrackModel, CurvedtrackTrick } from "./curvedtrack-sections";
import { ChamberView, DropsChart, PARTICLES, radiusText } from "./curvedtrack-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FIELD_T,
  MOMENTUM,
  PLATE_MM,
  figures,
  type CurvedtrackFigures,
  type Setup,
  type State,
} from "./simulate/curvedtrack";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NBSP = "\u00a0";
/** How long the flight is drawn, and how long the whole track then stands in the preview, seconds. */
const FLIGHT_S = 3;
const REST_S = 1.5;
/** What the preview shows after the page's start, one after the other. */
const TOUR: readonly Partial<Setup>[] = [
  {},
  { particle: "proton", plate_mm: 0 },
  { particle: "muon", charge: -1, plate_mm: 2 },
];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    particle: PARTICLES.find((name) => name === setting.particle) ?? current.particle,
    charge: n("charge", current.charge) < 0 ? -1 : 1,
    from_below: setting.way !== "above",
    momentum_mev: clamp(n("momentum_mev", current.momentum_mev), MOMENTUM),
    field_t: clamp(n("field_t", current.field_t), FIELD_T),
    plate_mm: clamp(n("plate_mm", current.plate_mm), PLATE_MM),
  };
}

/**
 * The track bends (`experiments.curvedtrack`): a charged particle in a magnetic field, with a plate of lead in its way, from the
 * browser port (`simulate/curvedtrack.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CurvedtrackPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.curvedtrack as CurvedtrackRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="curvedtrack"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.curvedtrack.at.chamber")}</p>
          <p>{t("experiments.curvedtrack.at.play")}</p>
        </>
      }
      whatHappens={<CurvedtrackModel />}
      computed={<CurvedtrackComputed />}
      sweetSpot={<CurvedtrackTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CurvedtrackPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A positron through the lead, a slow proton, a muon through thinner lead, again and again, for the overview. */
export function CurvedtrackPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.curvedtrack as CurvedtrackRequest | undefined;
  return start ? <CurvedtrackTour start={start} paused={paused} /> : <PreviewPending />;
}

function CurvedtrackTour({ start, paused }: { start: CurvedtrackRequest } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(FLIGHT_S);
  const each = FLIGHT_S + REST_S;
  const leg = Math.floor(clock / each) % TOUR.length;
  const setup = useMemo<Setup>(() => ({ ...start, ...TOUR[leg] }), [start, leg]);
  const shown = useMemo(() => figures(setup), [setup]);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (TOUR.length * each)));
  return <ChamberView setup={setup} shown={shown} share={Math.min(1, (clock % each) / FLIGHT_S)} />;
}

/** The particle's name with its charge: a positron is the plus of the electron. */
const nameKey = (setup: Pick<Setup, "particle" | "charge">) =>
  `experiments.curvedtrack.names.${setup.particle}_${setup.charge > 0 ? "plus" : "minus"}`;

/** What the track tells, and what it leaves open. */
function useStatus(setup: Setup, shown: CurvedtrackFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const reading = (charge: number, below: boolean) =>
    t(`experiments.curvedtrack.play.${below ? "from_below" : "from_above"}`, {
      name: t(nameKey({ particle: setup.particle, charge })),
    });
  return t(`experiments.curvedtrack.play.status.${shown.verdict}`, {
    one: reading(setup.charge, setup.from_below),
    two: reading(-setup.charge, !setup.from_below),
    before: radiusText(shown.before.radius_cm, locale),
    after: shown.after ? radiusText(shown.after.radius_cm, locale) : "",
  });
}

/** Which particle, which charge, from where. */
function CurvedtrackChoices({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.curvedtrack.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("particle")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.particle}
        onChange={(particle: Setup["particle"]) => onSetup({ ...setup, particle })}
        options={PARTICLES.map((particle) => ({ value: particle, label: t(nameKey({ ...setup, particle })) }))}
      />
      <ToggleGroup
        label={p("charge")}
        labelPlacement="above"
        size="sm"
        value={setup.charge > 0 ? "plus" : "minus"}
        onChange={(v: string) => onSetup({ ...setup, charge: v === "plus" ? 1 : -1 })}
        options={[
          { value: "plus", label: p("plus") },
          { value: "minus", label: p("minus") },
        ]}
      />
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        value={setup.from_below ? "below" : "above"}
        onChange={(v: string) => onSetup({ ...setup, from_below: v === "below" })}
        options={[
          { value: "below", label: p("below") },
          { value: "above", label: p("above") },
        ]}
      />
    </div>
  );
}

function CurvedtrackSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.curvedtrack.play.${key}`);
  return (
    <>
      <SliderField
        label={p("plate")}
        unit="mm"
        value={setup.plate_mm}
        min={PLATE_MM[0]}
        max={PLATE_MM[1]}
        step={1}
        digits={0}
        hint={p("plate_hint")}
        onChange={(v) => onSetup({ ...setup, plate_mm: Math.round(clamp(v, PLATE_MM)) })}
      />
      <SliderField
        label={p("momentum")}
        unit="MeV/c"
        value={setup.momentum_mev}
        min={MOMENTUM[0]}
        max={MOMENTUM[1]}
        step={1}
        digits={0}
        hint={p("momentum_hint")}
        onChange={(v) => onSetup({ ...setup, momentum_mev: Math.round(clamp(v, MOMENTUM)) })}
      />
      <SliderField
        label={p("field")}
        unit="T"
        value={setup.field_t}
        min={FIELD_T[0]}
        max={FIELD_T[1]}
        step={0.1}
        digits={1}
        hint={p("field_hint")}
        onChange={(v) => onSetup({ ...setup, field_t: clamp(Math.round(10 * v) / 10, FIELD_T) })}
      />
    </>
  );
}

/** A share of light's speed in per cent, cut off and not rounded: nothing here reaches a hundred. */
function speedOf(state: State): { value: number; digits: number } {
  const digits = state.beta > 0.99 ? 3 : 1;
  return { value: Math.floor(100 * state.beta * 10 ** digits) / 10 ** digits, digits };
}

/** Whole from a hundred on, one decimal from ten on, else two. */
const digitsOf = (value: number) => (value >= 100 ? 0 : value >= 10 ? 1 : 2);

/** The particle in front of the plate, behind it in the notes. */
function CurvedtrackTiles({ setup, shown }: { setup: Setup; shown: CurvedtrackFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { before, after } = shown;
  const p = (key: string, values?: Record<string, string>) => t(`experiments.curvedtrack.play.${key}`, values);
  const tile = (key: string, unit: string, of: (state: State) => { value: number; digits: number }) => {
    const behind = after && of(after);
    const text = behind && `${formatNumber(behind.value, behind.digits, locale)}${unit && NBSP}${unit}`;
    const note = setup.plate_mm === 0 ? undefined : text ? p("behind", { value: text }) : p("held_back");
    return { key, label: p(key), unit, ...of(before), note };
  };
  const plain = (value: number) => ({ value, digits: digitsOf(value) });
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        tile("radius", "cm", (s) => ({ value: s.radius_cm, digits: s.radius_cm < 1 ? 2 : 1 })),
        tile("impulse", "MeV/c", (s) => plain(s.momentum_mev)),
        tile("kinetic", "MeV", (s) => plain(s.kinetic_mev)),
        tile("speed", "%", speedOf),
        tile("drops", "", (s) => plain(s.drops)),
        {
          key: "lost",
          label: p("lost"),
          value: setup.plate_mm > 0 ? shown.lost_mev : null,
          digits: digitsOf(shown.lost_mev),
          unit: "MeV",
        },
        {
          key: "reach",
          label: p("reach"),
          value: shown.proton_range_cm,
          digits: digitsOf(shown.proton_range_cm),
          unit: "cm",
          note: after && setup.plate_mm > 0 ? p("reach_behind") : p("reach_before"),
        },
      ]}
    />
  );
}

function CurvedtrackPlay({ start }: { start: CurvedtrackRequest }) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  // Until the reader sends the particle off, and once it has flown, the whole track stands.
  const [clock, setClock] = useState<number | null>(null);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt;
    // A frame still under way when the flight ends finds no clock: it must not begin another flight.
    if (next < FLIGHT_S) setClock((now) => (now === null ? null : next));
    else {
      setClock(null);
      setRunning(false);
    }
  });
  const go = (on: boolean) => {
    if (on && clock === null) setClock(0);
    setRunning(on);
  };
  /** Another particle, field or plate: the flight ends, its whole track stands. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(null);
    setSetup(next);
  };

  useCheckSetting("curvedtrack", (setting) => {
    change(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.curvedtrack.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock !== null} onRunningChange={go} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => change({ ...setup, charge: -setup.charge, from_below: !setup.from_below })}
          >
            {p("play.swap")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <CurvedtrackChoices setup={setup} onSetup={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <ChamberView setup={setup} shown={shown} share={clock === null ? 1 : clock / FLIGHT_S} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2" data-no-dock>
            <DropsChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CurvedtrackSliders setup={setup} onSetup={change} />
          <CurvedtrackTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
