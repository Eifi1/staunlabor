import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RollingtyreRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rollingtyre";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RollingtyreComputed, RollingtyreModel, RollingtyreTrick } from "./rollingtyre-sections";
import { SceneView, SpeedChart, wayText } from "./rollingtyre-views";
import { at, figures, type Moment, type RollingtyreFigures, type Setup, type Wheels } from "./simulate/rollingtyre";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock's pace against real time: the train needs half an hour. */
type Lapse = 10 | 60;
const LAPSES: readonly Lapse[] = [10, 60];
/** The sliders' ends: the speed, km/h, and what the two kinds of wheels cost, in thousandths of the weight. */
const SPEED = { lowest: 10, highest: 160 } as const;
const TYRES = { lowest: 6, highest: 15 } as const;
const STEEL = { lowest: 0.4, highest: 2.5 } as const;
/** The preview: its clock against real time, and how long it rests at the end, s. */
const PREVIEW = { lapse: 170, rest: 2.5 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  const wheels = (key: string, fallback: Wheels): Wheels =>
    setting[key] === "tyres" || setting[key] === "steel" ? setting[key] : fallback;
  return {
    speed_km_h: n("speed_km_h", current.speed_km_h),
    tyres_permille: n("tyres_permille", current.tyres_permille),
    steel_permille: n("steel_permille", current.steel_permille),
    car_wheels: wheels("car_wheels", current.car_wheels),
    train_wheels: wheels("train_wheels", current.train_wheels),
  };
}

/** How the roll goes: not let go yet, both rolling, one of them standing, or both. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: RollingtyreFigures,
  now: Moment | null,
  clock: number,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.rollingtyre.play.status.${key}`, values);
  if (!now) return say("ready", { speed: n(setup.speed_km_h, 0) });
  const min = n(clock / 60, 1);
  const [car, train] = [n(now.car_km_h, 1), n(now.train_km_h, 1)];
  if (now.car_km_h > 0 && now.train_km_h > 0) return say("both", { min, car, train });
  if (now.train_km_h > 0) {
    return say("car_stands", { min, car: wayText(now.car_m, locale), train, way: wayText(now.train_m, locale) });
  }
  if (now.car_km_h > 0) {
    return say("train_stands", { min, train: wayText(now.train_m, locale), car, way: wayText(now.car_m, locale) });
  }
  return say("done", {
    car: wayText(now.car_m, locale),
    car_min: n(shown.car.seconds / 60, 1),
    train: wayText(now.train_m, locale),
    train_min: n(shown.train.seconds / 60, 1),
  });
}

/** The widest numbers of this roll in its two or three sentences, so that their lines break where they broke before. */
function roomOf(setup: Setup, shown: RollingtyreFigures, locale: string) {
  const speed = formatNumber(setup.speed_km_h, 1, locale);
  const min = formatNumber(Math.max(shown.car.seconds, shown.train.seconds) / 60, 1, locale);
  return {
    at: "experiments.rollingtyre.play.status",
    widest: {
      both: { min, car: speed, train: speed },
      car_stands: { min, train: speed, way: wayText(shown.train.metres, locale) },
      train_stands: { min, car: speed, way: wayText(shown.car.metres, locale) },
    },
  };
}

/**
 * Steel on steel rolls on (`experiments.rollingtyre`): a car and a train let go at the same speed roll until they stand, each on its own
 * wheels or on the other's, from the browser port (`simulate/rollingtyre.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function RollingtyrePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rollingtyre as RollingtyreRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="rollingtyre"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rollingtyre.at.let_go")}</p>
          <p>{t("experiments.rollingtyre.at.roll")}</p>
          <p>{t("experiments.rollingtyre.at.swap")}</p>
        </>
      }
      whatHappens={<RollingtyreModel />}
      computed={<RollingtyreComputed />}
      sweetSpot={<RollingtyreTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RollingtyrePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The two let go again and again, in quick motion, for the overview. */
export function RollingtyrePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rollingtyre as RollingtyreRequest | undefined;
  return start ? <RollingtyrePlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which wheels each stands on, and the clock's pace, above the views. */
function RollingtyreChoices({
  setup,
  onSetup,
  lapse,
  onLapse,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  lapse: Lapse;
  onLapse: (next: Lapse) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rollingtyre.play.${key}`);
  const wheels = (key: "car_wheels" | "train_wheels") => (
    <ToggleGroup
      label={p(key)}
      labelPlacement="above"
      size="sm"
      value={setup[key]}
      onChange={(v: Wheels) => onSetup({ ...setup, [key]: v })}
      options={[
        { value: "tyres", label: p("wheels.tyres") },
        { value: "steel", label: p("wheels.steel") },
      ]}
    />
  );
  return (
    <div className="flex flex-wrap items-end gap-3">
      {wheels("car_wheels")}
      {wheels("train_wheels")}
      <SpeedToggle speeds={LAPSES} value={lapse} onChange={onLapse} label={p("lapse")} labelOf={(s) => `${s}×`} />
    </div>
  );
}

/** The speed and what the wheels cost, what is happening and the figures, in the column beside the views. */
function RollingtyreControls({
  setup,
  onSetup,
  shown,
  status,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: RollingtyreFigures;
  status: string;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.rollingtyre.play.${key}`);
  const slider = (
    key: "speed_km_h" | "tyres_permille" | "steel_permille",
    unit: string,
    range: typeof SPEED | typeof TYRES | typeof STEEL,
  ) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: setup[key],
    onChange: (v: number) => onSetup({ ...setup, [key]: clamp(v, range) }),
  });
  const way = (metres: number) =>
    Math.round(metres) < 1000
      ? { value: metres, digits: 0, unit: "m" }
      : { value: metres / 1000, digits: 2, unit: "km" };
  return (
    <>
      <SliderField {...slider("speed_km_h", "km/h", SPEED)} step={1} digits={0} marks={[50, 100]} />
      <SliderField {...slider("tyres_permille", "‰", TYRES)} step={0.1} digits={1} marks={[10]} />
      <SliderField {...slider("steel_permille", "‰", STEEL)} step={0.05} digits={2} marks={[0.65, 2]} />
      <StatusLine room={roomOf(setup, shown, locale)}>{status}</StatusLine>
      <Figures
        tiles={[
          { key: "car_way", label: p("car_way"), ...way(shown.car.metres) },
          { key: "train_way", label: p("train_way"), ...way(shown.train.metres) },
          { key: "car_energy", label: p("car_energy"), value: shown.car.wh_per_tkm, digits: 1, unit: "Wh" },
          { key: "train_energy", label: p("train_energy"), value: shown.train.wh_per_tkm, digits: 1, unit: "Wh" },
          { key: "car_slope", label: p("car_slope"), value: shown.car.slope_permille, digits: 1, unit: "‰" },
          { key: "train_slope", label: p("train_slope"), value: shown.train.slope_permille, digits: 1, unit: "‰" },
        ]}
      />
    </>
  );
}

function RollingtyrePlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [lapse, setLapse] = useState<Lapse>(60);
  const shown = figures(setup);
  const end = Math.max(shown.car.seconds, shown.train.seconds);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => ((c ?? 0) + dt * PREVIEW.lapse) % (end + PREVIEW.rest * PREVIEW.lapse));
      return;
    }
    const next = (clock ?? 0) + dt * lapse;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** Lets both go; for a reader who asked for reduced motion, straight to where they stand. */
  const letGo = () => {
    const moving = startsRunning();
    setClock(moving ? 0 : end);
    setRunning(moving);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) letGo();
    else setRunning(next);
  };
  /** Any change: both at the start again, not yet let go. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(null);
    onSetup?.(next);
  };

  // A check case's "Set it up": its speed and wheels.
  useCheckSetting("rollingtyre", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const now = clock === null ? null : at(setup, clock);
  const scene = <SceneView setup={setup} now={now} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.rollingtyre.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={letGo}>
            {p("let_go")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <RollingtyreChoices setup={setup} onSetup={change} lapse={lapse} onLapse={setLapse} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpeedChart setup={setup} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rollingtyre.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RollingtyreControls
            setup={setup}
            onSetup={change}
            shown={shown}
            status={statusOf(t, setup, shown, now, clock ?? 0, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
