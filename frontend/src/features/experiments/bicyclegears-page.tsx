import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BicyclegearsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BicyclegearsComputed, BicyclegearsModel, BicyclegearsTrick } from "./bicyclegears-sections";
import { DriveView, GearChart, gearName } from "./bicyclegears-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bicyclegears";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, RINGS, SPROCKETS, type GearFigures, type Setup } from "./simulate/bicyclegears";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends. */
const SLOPE = { lowest: 0, highest: 20 } as const;
const OXYGEN = { lowest: 1.5, highest: 4 } as const;
const MASS = { lowest: 50, highest: 130 } as const;
/** The pedals are drawn at a quarter of their pace: at full pace the wheel's spokes would only flicker. */
const PACE = 0.25;
/** A gear with this share of the fastest one's speed is as good; the lowest is still too high under this share of the best cadence. */
const NEAR = 0.99;
/** Fewer turns a minute than this are called standing still. */
const STILL = 1;
const STILL_HEAVY = 0.95;
/** The preview's slopes, each in its right gear, and how long each stays, s. */
const PREVIEW = { slopes: [0, 3, 6, 9], rest: 3 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** `setup` in the gear at a place in the list of rides. */
const inGear = (setup: Setup, at: number): Setup => ({
  ...setup,
  ring: RINGS[Math.floor(at / SPROCKETS.length)],
  sprocket: SPROCKETS[at % SPROCKETS.length],
});

/** The slope, the effort, the mass and the gear a check case asks for, over the reader's. */
function setupFrom(now: Setup, setting: CheckSetting): Setup {
  return {
    slope_pct: settingNumber(setting, "slope_pct", now.slope_pct),
    oxygen_l: settingNumber(setting, "oxygen_l", now.oxygen_l),
    mass_kg: settingNumber(setting, "mass_kg", now.mass_kg),
    ring: settingNumber(setting, "ring", now.ring),
    sprocket: settingNumber(setting, "sprocket", now.sprocket),
  };
}

/**
 * The right gear (`experiments.bicyclegears`): a road bicycle's drive with two chain rings and ten sprockets on a slope,
 * and the speed one effort gives in each of the twenty gears, from the browser port (`simulate/bicyclegears.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BicyclegearsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bicyclegears as BicyclegearsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="bicyclegears"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bicyclegears.at.bicycle")}</p>
          <p>{t("experiments.bicyclegears.at.here")}</p>
        </>
      }
      whatHappens={<BicyclegearsModel />}
      computed={<BicyclegearsComputed />}
      sweetSpot={<BicyclegearsTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BicyclegearsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The bicycle on one slope after another, each in its right gear, for the overview. */
export function BicyclegearsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bicyclegears as BicyclegearsRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const [turns, setTurns] = useState(0);
  const slope = PREVIEW.slopes[Math.floor(clock / PREVIEW.rest) % PREVIEW.slopes.length];
  const setup = useMemo(() => {
    const there = { ...start, slope_pct: slope };
    return inGear(there, figures(there).best);
  }, [start, slope]);
  const shown = useMemo(() => figures(setup), [setup]);
  useFrameLoop(running, (dt) => {
    setClock((was) => was + dt);
    setTurns((was) => was + (dt * PACE * shown.rides[shown.chosen].cadence_rpm) / 60);
  });
  return <DriveView setup={setup} shown={shown} turns={turns} />;
}

/** Which of the page's sentences holds for the chosen gear. */
function verdict(shown: GearFigures): string {
  const { rides, chosen, best, legs } = shown;
  const [mine, right] = [rides[chosen], rides[best]];
  if (right.cadence_rpm < STILL) return "none";
  if (mine.cadence_rpm < STILL) return "stuck";
  if (mine.speed_kmh === right.speed_kmh) {
    return best === 0 && mine.cadence_rpm < STILL_HEAVY * legs.best_rpm ? "lowest" : "right";
  }
  if (mine.speed_kmh >= NEAR * right.speed_kmh) return "near";
  return mine.cadence_rpm < right.cadence_rpm ? "heavy" : "light";
}

function Status({ shown }: { shown: GearFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { rides, chosen, best, legs } = shown;
  const n = (value: number) => formatNumber(value, 0, locale);
  const values: Record<string, string> = {
    gear: gearName(chosen),
    right: gearName(best),
    rpm: n(rides[chosen].cadence_rpm),
    top: n(legs.best_rpm),
    kmh: formatNumber(rides[chosen].speed_kmh, 1, locale),
    most: formatNumber(rides[best].speed_kmh, 1, locale),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.bicyclegears.play.status.${verdict(shown)}`, values)}
    </p>
  );
}

/** The chain ring in front and the sprocket behind. */
function GearChoice({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bicyclegears.play.${key}`);
  const options = (teeth: readonly number[]) => teeth.map((z) => ({ value: String(z), label: String(z) }));
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("ring")}
        labelPlacement="above"
        size="sm"
        value={String(setup.ring)}
        onChange={(z: string) => onChange({ ring: Number(z) })}
        options={options(RINGS)}
      />
      <ToggleGroup
        label={p("sprocket")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={String(setup.sprocket)}
        onChange={(z: string) => onChange({ sprocket: Number(z) })}
        options={options(SPROCKETS)}
      />
    </div>
  );
}

function RideSliders({ setup, onChange }: { setup: Setup; onChange: (some: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bicyclegears.play.${key}`);
  return (
    <>
      <SliderField
        label={p("slope")}
        unit="%"
        value={setup.slope_pct}
        min={SLOPE.lowest}
        max={SLOPE.highest}
        step={0.5}
        digits={1}
        marks={[5, 10]}
        hint={p("slope_hint")}
        onChange={(v) => onChange({ slope_pct: clamp(v, SLOPE.lowest, SLOPE.highest) })}
      />
      <SliderField
        label={p("effort")}
        unit="L/min"
        value={setup.oxygen_l}
        min={OXYGEN.lowest}
        max={OXYGEN.highest}
        step={0.05}
        digits={2}
        marks={[2.5]}
        hint={p("effort_hint")}
        onChange={(v) => onChange({ oxygen_l: clamp(v, OXYGEN.lowest, OXYGEN.highest) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={setup.mass_kg}
        min={MASS.lowest}
        max={MASS.highest}
        step={1}
        digits={0}
        marks={[80]}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_kg: clamp(v, MASS.lowest, MASS.highest) })}
      />
    </>
  );
}

function GearTiles({ shown }: { shown: GearFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bicyclegears.play.${key}`);
  const mine = shown.rides[shown.chosen];
  return (
    <Figures
      tiles={[
        { key: "speed", label: p("speed"), value: mine.speed_kmh, digits: 1, unit: "km/h" },
        { key: "cadence", label: p("cadence"), value: mine.cadence_rpm, digits: 0, unit: "1/min" },
        { key: "pedal", label: p("pedal"), value: mine.pedal_n, digits: 0, unit: "N", note: p("pedal_note") },
        { key: "power", label: p("power"), value: mine.crank_w, digits: 0, unit: "W" },
        { key: "best", label: p("best"), value: shown.legs.best_rpm, digits: 0, unit: "1/min" },
        { key: "turn", label: p("turn"), value: mine.development_m, digits: 2, unit: "m" },
        { key: "gain", label: p("gain"), value: shown.gain, digits: 1 },
      ]}
    />
  );
}

function BicyclegearsPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bicyclegears.play.${key}`);
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [turns, setTurns] = useState(0);
  const shown = useMemo(() => figures(setup), [setup]);
  const change = (some: Partial<Setup>) => setSetup((was) => ({ ...was, ...some }));

  // Only the pedals' place moves with the frames: a number being typed stays as it is.
  useFrameLoop(running, (dt) => {
    setTurns((was) => was + (dt * PACE * shown.rides[shown.chosen].cadence_rpm) / 60);
  });

  // A check case's "Set it up": its slope, effort, mass and gear.
  useCheckSetting("bicyclegears", (setting) => {
    setSetup((was) => setupFrom(was, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={turns > 0} />
          <Button
            variant="secondary"
            size="sm"
            disabled={shown.chosen === shown.best}
            onClick={() => setSetup(inGear(setup, shown.best))}
          >
            {p("shift")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <GearChoice setup={setup} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <DriveView setup={setup} shown={shown} turns={turns} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <GearChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bicyclegears.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status shown={shown} />
          <RideSliders setup={setup} onChange={change} />
          <GearTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
