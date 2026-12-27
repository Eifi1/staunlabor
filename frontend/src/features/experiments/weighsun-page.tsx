import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, splitPowerOfTen, superscriptNumber, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { WeighsunRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/weighsun";
import { ExhibitFrame } from "./exhibit-frame";
import { RestartButton, RunPauseButton } from "./play-controls";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { EVEN, figures, SPAN, SYSTEMS, type Setup, type SystemName, type WeighsunFigures } from "./simulate/weighsun";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WeighsunComputed, WeighsunModel, WeighsunTrick } from "./weighsun-sections";
import { ScalesView, type Laps } from "./weighsun-views";

const NAMES: readonly SystemName[] = ["sun", "earth", "jupiter", "double", "hole"];
const isSystem = (name: unknown): name is SystemName => NAMES.some((known) => known === name);

/** How each system's figures are told: the units' words, the sliders' decimals and steps. */
const TOLD: Record<
  SystemName,
  {
    far: "million_km" | "thousand_km" | "au";
    farDigits: number;
    time: "days" | "years";
    timeDigits: number;
    mass: "earths" | "suns";
    massDigits: number;
  }
> = {
  sun: { far: "million_km", farDigits: 1, time: "days", timeDigits: 1, mass: "earths", massDigits: 0 },
  earth: { far: "thousand_km", farDigits: 1, time: "days", timeDigits: 2, mass: "earths", massDigits: 3 },
  jupiter: { far: "thousand_km", farDigits: 1, time: "days", timeDigits: 3, mass: "earths", massDigits: 1 },
  double: { far: "au", farDigits: 2, time: "years", timeDigits: 2, mass: "suns", massDigits: 3 },
  hole: { far: "au", farDigits: 0, time: "years", timeDigits: 2, mass: "suns", massDigits: 0 },
};

/** The Sun as heavy as Newton had it in 1687, 28 700 Earths: at the true year that takes a distance of 66.1 million km. */
const NEWTON = { distance: 66.1, trial: 28_700 };

/** A measured lap is drawn in 6 s, slower where the trial's companion would otherwise need less than 2 s. */
const LAP_S = 6;
const QUICKEST_S = 2;
const START: Laps = { seen: 0, trial: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const isEven = ({ ratio }: WeighsunFigures) => Math.abs(ratio - 1) <= EVEN;
const lapSeconds = (laps: number) => Math.max(LAP_S, QUICKEST_S * laps);

/** The system as it is measured, with its first guess on the other pan. */
function asMeasured(system: SystemName): Setup {
  const { distance, lap, guess } = SYSTEMS[system];
  return { system, distance, lap, trial: guess };
}

/** The page's words, and the reader's language. */
function useWords() {
  const { t } = useTranslation();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.weighsun.play.${key}`, o),
    locale: useLocale(),
  };
}

/**
 * The Sun on the scales (`experiments.weighsun`): a distance and the time of a lap weigh what is circled, from the browser port
 * (`simulate/weighsun.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function WeighsunPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.weighsun as WeighsunRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="weighsun"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.weighsun.at.scales")}</p>
          <p>{t("experiments.weighsun.at.trial")}</p>
        </>
      }
      whatHappens={<WeighsunModel />}
      computed={<WeighsunComputed />}
      sweetSpot={<WeighsunTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WeighsunPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The preview's weight grows from a tenth to the right one, then both Earths go round together: so long each, s. */
const PREVIEW = { grow: 6, stay: 5, first: 0.1 };

/** The trial weight, as a share of the right one, and both companions' laps `seconds` into the preview. */
function previewAt(seconds: number): { share: number; laps: Laps } {
  const at = seconds % (PREVIEW.grow + PREVIEW.stay);
  const seen = at / LAP_S;
  if (at >= PREVIEW.grow) return { share: 1, laps: { seen, trial: seen } };
  const rate = -Math.log(PREVIEW.first) / PREVIEW.grow;
  const root = (time: number) => Math.sqrt(PREVIEW.first * Math.exp(rate * time));
  // The trial's laps a second are the root of its share over the measured lap: summed over the time gone by.
  return { share: root(at) ** 2, laps: { seen, trial: (2 * (root(at) - root(0))) / (rate * LAP_S) } };
}

/** The scales finding the Sun's weight, for the overview. */
export function WeighsunPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.weighsun as WeighsunRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((was) => was + dt));
  const { share, laps } = previewAt(seconds);
  return <ScalesView system={start.system} stretch={1} ratio={share} laps={laps} />;
}

/** A mass in kilograms as "1.99 · 10³⁰ kg". */
function kilograms(kg: number, locale: string): string {
  const { mantissa, exponent } = splitPowerOfTen(kg, { digits: 2 });
  return `${formatNumber(mantissa, 2, locale)}\u00a0·\u00a010${superscriptNumber(exponent)}\u00a0kg`;
}

/** The line that says which way the beam hangs, and once it is level what the body weighs. */
function useStatus({ system, distance, lap }: Setup, shown: WeighsunFigures): string {
  const { p, locale } = useWords();
  const its = TOLD[system];
  if (isEven(shown)) {
    const measured =
      Math.abs(distance / SYSTEMS[system].distance - 1) < 1e-6 && Math.abs(lap / SYSTEMS[system].lap - 1) < 1e-6;
    return p(measured ? `even.${system}` : "even.other", {
      weight: formatSig(Number(shown.weighed.toPrecision(3)), locale),
      unit: p(`units.${its.mass}`),
      kg: kilograms(shown.weighed_kg, locale),
    });
  }
  return p(shown.ratio < 1 ? "light" : "heavy", {
    trial: formatNumber(shown.trial_lap, its.timeDigits, locale),
    lap: formatNumber(lap, its.timeDigits, locale),
    unit: p(`units.${its.time}`),
  });
}

/** The trial weight, the distance and the lap, in the system's own units. */
function WeighsunSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  const its = SYSTEMS[setup.system];
  const told = TOLD[setup.system];
  const ends = (measured: number) => [SPAN[0] * measured, SPAN[1] * measured] as const;
  const [nearest, farthest] = ends(its.distance);
  const [shortest, longest] = ends(its.lap);
  return (
    <>
      <SliderField
        label={p("trial")}
        unit={p(`units.${told.mass}`)}
        value={setup.trial}
        min={its.least}
        max={its.most}
        step={1}
        digits={told.massDigits}
        log
        hint={p("trial_hint")}
        readoutClassName="w-48"
        onChange={(v) => onChange({ trial: clamp(v, its.least, its.most) })}
      />
      <SliderField
        label={p("distance")}
        unit={p(`units.${told.far}`)}
        value={setup.distance}
        min={nearest}
        max={farthest}
        step={10 ** -told.farDigits}
        digits={told.farDigits}
        marks={[its.distance]}
        hint={p("distance_hint")}
        readoutClassName="w-40"
        onChange={(v) => onChange({ distance: clamp(v, nearest, farthest) })}
      />
      <SliderField
        label={p("lap")}
        unit={p(`units.${told.time}`)}
        value={setup.lap}
        min={shortest}
        max={longest}
        step={10 ** -told.timeDigits}
        digits={told.timeDigits}
        marks={[its.lap]}
        hint={p("lap_hint")}
        readoutClassName="w-40"
        onChange={(v) => onChange({ lap: clamp(v, shortest, longest) })}
      />
    </>
  );
}

function WeighsunTiles({ setup, shown }: { setup: Setup; shown: WeighsunFigures }) {
  const { p } = useWords();
  const told = TOLD[setup.system];
  const even = isEven(shown);
  const mass = { digits: told.massDigits, unit: p(`units.${told.mass}`) };
  const waits = even ? undefined : p("not_yet");
  return (
    <Figures
      tiles={[
        { key: "weighed", label: p("weighed_tile"), value: even ? shown.weighed : null, ...mass, note: waits },
        ...(setup.system === "double"
          ? [{ key: "lighter", label: p("lighter_tile"), value: even ? shown.lighter : null, ...mass, note: waits }]
          : []),
        {
          key: "trial_lap",
          label: p("trial_lap_tile"),
          value: shown.trial_lap,
          digits: told.timeDigits,
          unit: p(`units.${told.time}`),
        },
        { key: "speed", label: p("speed_tile"), value: shown.speed_km_s, digits: 1, unit: "km/s" },
        { key: "fall", label: p("fall_tile"), value: shown.fall_mm, digits: shown.fall_mm < 1 ? 3 : 1, unit: "mm" },
      ]}
    />
  );
}

function WeighsunPlay({ start }: { start: Setup }) {
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  // Nothing: at rest, both drawn as they stand after one measured lap.
  const [laps, setLaps] = useState<Laps | null>(null);
  const shown = useMemo(() => figures(setup), [setup]);
  const says = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const gone = dt / lapSeconds(shown.laps);
    setLaps((was) => ({ seen: (was ?? START).seen + gone, trial: (was ?? START).trial + gone * shown.laps }));
  });

  /** Anything new on the pans or the path: both companions start together again. */
  const take = (next: Setup) => {
    setSetup(next);
    setLaps(running ? START : null);
  };

  // A check case's "Set it up": its system, distance, lap and trial weight.
  useCheckSetting("weighsun", (setting) => {
    const system = isSystem(setting.system) ? setting.system : setup.system;
    const measured = asMeasured(system);
    take({
      system,
      distance: settingNumber(setting, "distance", measured.distance),
      lap: settingNumber(setting, "lap", measured.lap),
      trial: settingNumber(setting, "trial", measured.trial),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={laps !== null} />
          <RestartButton onClick={() => setLaps(START)} onRunningChange={setRunning} />
          <Button size="sm" onClick={() => take({ ...setup, trial: shown.weighed })}>
            {p("weigh")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => take({ ...asMeasured("sun"), ...NEWTON })}>
            {p("newton")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("system")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.system}
            onChange={(system: SystemName) => take(asMeasured(system))}
            options={NAMES.map((name) => ({ value: name, label: p(`systems.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <ScalesView
              system={setup.system}
              stretch={setup.distance / SYSTEMS[setup.system].distance}
              ratio={shown.ratio}
              laps={laps ?? { seen: 1, trial: shown.laps }}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <WeighsunSliders setup={setup} onChange={(change) => take({ ...setup, ...change })} />
          <WeighsunTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
