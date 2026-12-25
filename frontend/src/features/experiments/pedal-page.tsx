import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PedalRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/pedal";
import { ExhibitFrame } from "./exhibit-frame";
import { PedalComputed, PedalModel, PedalTrick } from "./pedal-sections";
import { durationText, PowerChart, SceneView } from "./pedal-views";
import { useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BOIL_C,
  MOST_RPM,
  RIDERS,
  boilS,
  cadenceFor,
  crankRadS,
  figures,
  temperatureC,
  type Cup,
  type Load,
  type Loads,
  type PedalFigures,
  type Rider,
} from "./simulate/pedal";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the cup, what is switched on, the cadence, and the rider whose power set it. */
interface Setup {
  cup: Cup;
  loads: Loads;
  cadence_rpm: number;
  rider: Rider | null;
}

/** The clock's run: the time since the cup was poured, its water, when it boiled, the crank's angle. */
interface Run {
  t_s: number;
  temp_c: number;
  boiled_s: number | null;
  angle: number;
  /** Real seconds since it boiled: the preview pours a new cup after a rest. */
  rest: number;
}

/** The water's slider, decilitres; the clock's speeds; the preview's rest after the boil, s. */
const WATER_DL = { lowest: 0.5, highest: 10 } as const;
const SPEEDS = [1, 10, 60] as const;
type Speed = (typeof SPEEDS)[number];
const PREVIEW_REST_S = 2;
const LOADS: readonly Load[] = ["heater", "bulb", "led"];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const fresh = (cup: Cup): Run => ({ t_s: 0, temp_c: cup.start_c, boiled_s: null, angle: 0, rest: 0 });

function startOf(start: PedalRequest): Setup {
  const loads = { heater: start.heater, bulb: start.bulb, led: start.led };
  const cadence_rpm = cadenceFor(loads, RIDERS[start.rider][0]);
  return { cup: { water_kg: start.water_kg, start_c: start.start_c }, loads, cadence_rpm, rider: start.rider };
}

/** The setup a check case asks for: its cup, its loads ("heater+bulb"), and a rider's power or a cadence. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const named = typeof setting.loads === "string" ? setting.loads.split("+") : null;
  const loads = named
    ? { heater: named.includes("heater"), bulb: named.includes("bulb"), led: named.includes("led") }
    : current.loads;
  const cup = {
    water_kg: settingNumber(setting, "water_kg", current.cup.water_kg),
    start_c: settingNumber(setting, "start_c", current.cup.start_c),
  };
  const rider = typeof setting.rider === "string" && setting.rider in RIDERS ? (setting.rider as Rider) : null;
  const cadence_rpm = rider
    ? cadenceFor(loads, RIDERS[rider][0])
    : settingNumber(setting, "cadence_rpm", current.cadence_rpm);
  return { cup, loads, cadence_rpm, rider };
}

/** One frame of the clock: the crank turns in real time, the water in the clock's. */
function advance(run: Run, cup: Cup, shown: PedalFigures, dt: number, speed: number): Run {
  const angle = (run.angle + crankRadS(shown.point.cadence_rpm) * dt) % (2 * Math.PI);
  if (run.boiled_s !== null) return { ...run, angle, rest: run.rest + dt };
  const step = dt * speed;
  const heat = shown.point.heater_w;
  const left = boilS(cup, run.temp_c, heat);
  if (left !== null && left <= step)
    return { t_s: run.t_s + left, temp_c: BOIL_C, boiled_s: run.t_s + left, angle, rest: 0 };
  return { ...run, t_s: run.t_s + step, temp_c: temperatureC(cup, run.temp_c, heat, step), angle };
}

/**
 * Power from the legs (`experiments.pedal`): a rider turns a generator, whose
 * current heats a cup of water and lights two lamps, from the browser port
 * (`simulate/pedal.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function PedalPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.pedal as PedalRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="pedal"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pedal.at.bike")}</p>
          <p>{t("experiments.pedal.at.heavy")}</p>
          <p>{t("experiments.pedal.at.question")}</p>
        </>
      }
      whatHappens={<PedalModel />}
      computed={<PedalComputed />}
      sweetSpot={<PedalTrick cup={start ? startOf(start).cup : null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PedalPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The fit adult boiling the cup a minute a second, again and again, for the overview. */
export function PedalPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pedal as PedalRequest | undefined;
  return start ? <PedalPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the pace and who keeps it up, then the cup and the lamps. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: PedalFigures,
  run: Run,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.pedal.play.status.${key}`, values);
  const p = shown.point;
  const { heater, bulb, led } = setup.loads;
  const parts: string[] = [];
  if (p.cadence_rpm === 0) parts.push(s("still"));
  else
    parts.push(
      s("pace", { rpm: n(p.cadence_rpm, 0), force: n(p.pedal_n, 0), power: n(p.crank_w, 0) }),
      s(`who.${shown.keeps_up}`),
    );
  const wanted = setup.rider ? RIDERS[setup.rider][0] : 0;
  if (p.cadence_rpm >= MOST_RPM && p.crank_w < wanted * (1 - 1e-9))
    parts.push(s("capped", { rpm: n(MOST_RPM, 0), power: n(p.crank_w, 0) }));
  if (!heater && !bulb && !led) parts.push(s("free"));
  if (heater && run.boiled_s !== null) parts.push(s("boiled", { time: durationText(t, run.boiled_s) }));
  else if (heater && shown.boil_s !== null && shown.food_kcal !== null)
    parts.push(
      s("boils", { heat: n(p.heater_w, 0), time: durationText(t, shown.boil_s), kcal: n(shown.food_kcal, 0) }),
    );
  else if (heater && p.cadence_rpm > 0 && shown.hottest_c !== null)
    parts.push(s("never", { heat: n(p.heater_w, 0), hottest: n(shown.hottest_c, 0) }));
  if (bulb || led) parts.push(s("lamps", { share: n(100 * p.lamp_share, 0) }));
  return parts.join(" ");
}

/** Who pedals (each button sets the cadence their power takes) and the clock's speed, above the views. */
function PedalChoices({
  setup,
  onSetup,
  speed,
  onSpeed,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  speed: Speed;
  onSpeed: (next: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.pedal.play.${key}`);
  const ride = (rider: Rider) => onSetup({ ...setup, rider, cadence_rpm: cadenceFor(setup.loads, RIDERS[rider][0]) });
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <p className="text-sm font-medium">{p("riders")}</p>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(RIDERS) as Rider[]).map((rider) => (
            <Button
              key={rider}
              size="sm"
              variant={setup.rider === rider ? "default" : "secondary"}
              onClick={() => ride(rider)}
            >
              {p(`rider.${rider}`)}
            </Button>
          ))}
        </div>
        <p className="text-caption text-muted">{p("riders_hint")}</p>
      </div>
      <SpeedToggle
        speeds={SPEEDS}
        value={speed}
        onChange={onSpeed}
        labelOf={(s) => (s === 60 ? p("minute") : t(`experiments.play.speeds.${s}`))}
      />
    </div>
  );
}

/** The loads' switches, the cadence and the water, the lamps' 12 V, the status and the figures, beside the views. */
function PedalControls({
  setup,
  onSetup,
  shown,
  run,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: PedalFigures;
  run: Run;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.pedal.play.${key}`);
  const pt = shown.point;
  const rated = shown.rated_rpm;
  const rappen = p("rappen");
  return (
    <>
      {LOADS.map((load) => (
        <Switch
          key={load}
          label={p(load)}
          description={p(`${load}_hint`)}
          checked={setup.loads[load]}
          onCheckedChange={(on: boolean) => onSetup({ ...setup, rider: null, loads: { ...setup.loads, [load]: on } })}
        />
      ))}
      <SliderField
        label={p("cadence")}
        unit={p("rpm_unit")}
        value={setup.cadence_rpm}
        min={0}
        max={MOST_RPM}
        step={1}
        digits={0}
        marks={[60, 90]}
        hint={p("cadence_hint")}
        onChange={(v) => onSetup({ ...setup, rider: null, cadence_rpm: clamp(v, 0, MOST_RPM) })}
      />
      <SliderField
        label={p("water")}
        unit="dl"
        value={setup.cup.water_kg * 10}
        min={WATER_DL.lowest}
        max={WATER_DL.highest}
        step={0.5}
        digits={1}
        marks={[2.5]}
        hint={p("water_hint")}
        onChange={(v) =>
          onSetup({ ...setup, cup: { ...setup.cup, water_kg: clamp(v, WATER_DL.lowest, WATER_DL.highest) / 10 } })
        }
      />
      <Button
        variant="secondary"
        size="sm"
        disabled={!(setup.loads.bulb || setup.loads.led) || rated === null}
        onClick={() => rated !== null && onSetup({ ...setup, rider: null, cadence_rpm: rated })}
      >
        {p("rated")}
      </Button>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, run, locale)}
      </p>
      <Figures
        tiles={[
          { key: "force", label: p("force"), value: pt.pedal_n, digits: 0, unit: "N" },
          { key: "power", label: p("power"), value: pt.crank_w, digits: 0, unit: "W" },
          { key: "volts", label: p("volts"), value: pt.volts, digits: 1, unit: "V" },
          { key: "efficiency", label: p("efficiency"), value: 100 * pt.efficiency, digits: 0, unit: "%" },
          { key: "water", label: p("water_now"), value: run.temp_c, digits: 1, unit: "°C" },
          { key: "clock", label: p("clock"), value: run.t_s / 60, digits: 1, unit: "min" },
          {
            key: "boil",
            label: p("boil"),
            value: shown.boil_s === null ? null : shown.boil_s / 60,
            digits: 1,
            unit: "min",
            note: setup.loads.heater && shown.boil_s === null ? p("boil_never") : undefined,
          },
          { key: "socket", label: p("socket"), value: shown.socket_rp, digits: 2, unit: rappen },
          { key: "hour_kcal", label: p("hour_kcal"), value: shown.hour_kcal, digits: 0, unit: "kcal" },
          { key: "hour_rp", label: p("hour_rp"), value: shown.hour_rp, digits: 1, unit: rappen },
        ]}
      />
    </>
  );
}

function PedalPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speedHere, setSpeed] = useState<Speed>(60);
  const speed = preview ? 60 : speedHere;
  const [run, setRun] = useState<Run>(() => fresh(setup.cup));
  const shown = figures(setup.cup, setup.loads, setup.cadence_rpm);

  useFrameLoop(running, (dt) => {
    const next = advance(run, setup.cup, shown, dt, speed);
    if (preview && next.boiled_s !== null && next.rest > PREVIEW_REST_S) setRun(fresh(setup.cup));
    else setRun(next);
    if (!preview && next.boiled_s !== null && run.boiled_s === null) setRunning(false);
  });

  // A check case's "Set it up": its cup, its loads and its pace, the cup poured anew.
  useCheckSetting("pedal", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    onSetup(next);
    setRun(fresh(next.cup));
    return true;
  });

  const scene = <SceneView cup={setup.cup} loads={setup.loads} at={shown.point} temp={run.temp_c} angle={run.angle} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.pedal.play.${key}`);
  const pour = () => {
    setRun(fresh(setup.cup));
    setRunning(true);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={pour}>
            {p("new_cup")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <PedalChoices setup={setup} onSetup={onSetup} speed={speedHere} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PowerChart loads={setup.loads} at={shown.point} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pedal.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PedalControls setup={setup} onSetup={onSetup} shown={shown} run={run} />
        </div>
      </div>
    </WidgetCard>
  );
}
