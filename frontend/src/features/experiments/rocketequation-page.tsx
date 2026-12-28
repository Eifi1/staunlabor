import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RocketequationRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rocketequation";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RocketequationComputed, RocketequationModel, RocketequationTrick } from "./rocketequation-sections";
import { RocketView, massDigits, speedDigits } from "./rocketequation-views";
import {
  EXHAUST_KM_S,
  GOALS,
  LEAST_LEFT_PCT,
  SPEED_KM_S,
  figures,
  moment,
  type RocketequationFigures,
  type Setup,
} from "./simulate/rocketequation";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** All of the fuel is gone after so many seconds, at an even flow; the preview then rests so many before it starts again. */
const BURN_S = 12;
const REST_S = 2;
type Goal = keyof typeof GOALS;
const GOAL_NAMES = Object.keys(GOALS) as Goal[];

/** A typed number is kept by the field even beyond the slider's ends; the page takes the nearest it can be. */
const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/** What the page asks of a rocket is less than can be built: by the number as it is written, or "4.0" would be less than 4. */
const tooLight = (leftT: number) => Number(leftT.toFixed(massDigits(leftT))) < LEAST_LEFT_PCT;

/**
 * The fuel that carries the fuel (`experiments.rocketequation`): a rocket as a candle, each slice the fuel for one more km/s, from the
 * browser port (`simulate/rocketequation.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RocketequationPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rocketequation as RocketequationRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="rocketequation"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rocketequation.at.fuel")}</p>
          <p>{t("experiments.rocketequation.at.candle")}</p>
        </>
      }
      whatHappens={<RocketequationModel />}
      computed={<RocketequationComputed />}
      sweetSpot={<RocketequationTrick exhaust={setup?.exhaust_km_s ?? null} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RocketequationPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The candle burning down, again and again, for the overview. */
export function RocketequationPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rocketequation as RocketequationRequest | undefined;
  return start ? <RocketequationLoop start={start} paused={paused} /> : <PreviewPending />;
}

function RocketequationLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (BURN_S + REST_S)));
  return <RocketView setup={start} used={Math.min(1, clock / BURN_S)} />;
}

/** What is happening, and the widest numbers of the one sentence whose numbers run. */
function useStatus(setup: Setup, shown: RocketequationFigures, used: number): { text: string; room: Room } {
  const { t } = useTranslation();
  const locale = useLocale();
  const at = "experiments.rocketequation.play.status";
  const mass = (tonnes: number, digits = 1) => formatNumber(tonnes, digits, locale);
  const goal = formatNumber(setup.speed_km_s, speedDigits(setup.speed_km_s), locale);
  const digits = massDigits(shown.left_t);
  const ends: Record<string, string> = {
    goal,
    fuel: mass(shown.fuel_t, digits),
    left: mass(shown.left_t, digits),
    least: mass(LEAST_LEFT_PCT, 0),
  };
  const room: Room = { at, widest: { burning: { burnt: mass(shown.fuel_t), speed: mass(setup.speed_km_s) } } };
  if (used > 0 && used < 1) {
    const now = moment(setup, used);
    const values = { ...ends, burnt: mass(100 - now.left_t), speed: mass(now.speed_km_s) };
    return { text: t(`${at}.burning`, values), room };
  }
  const when = used > 0 ? "done" : "ready";
  return { text: t(`${at}.${when}${tooLight(shown.left_t) ? "_light" : ""}`, ends), room };
}

/** Where to, how fast the exhaust, what is happening and the figures, in the column beside the view. */
function RocketequationControls({
  setup,
  onChange,
  used,
}: {
  setup: Setup;
  onChange: (next: Setup) => void;
  used: number;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rocketequation.play.${key}`);
  const shown = figures(setup);
  const { text, room } = useStatus(setup, shown, used);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="km/s"
        value={setup.speed_km_s}
        min={SPEED_KM_S[0]}
        max={SPEED_KM_S[1]}
        step={0.1}
        digits={speedDigits(setup.speed_km_s)}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ ...setup, speed_km_s: clamp(v, SPEED_KM_S) })}
      />
      <SliderField
        label={p("exhaust")}
        unit="km/s"
        value={setup.exhaust_km_s}
        min={EXHAUST_KM_S[0]}
        max={EXHAUST_KM_S[1]}
        step={0.1}
        digits={speedDigits(setup.exhaust_km_s)}
        hint={p("exhaust_hint")}
        onChange={(v) => onChange({ ...setup, exhaust_km_s: clamp(v, EXHAUST_KM_S) })}
      />
      {/* Three lines kept free: the sentences differ in length, and the figures below would jump. */}
      <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" room={room}>
        {text}
      </StatusLine>
      <Figures
        tiles={[
          { key: "launch", label: p("launch"), value: shown.launch_t, digits: shown.launch_t < 100 ? 1 : 0, unit: "t" },
          { key: "more", label: p("more"), value: shown.more_pct, digits: 0, unit: "%" },
          { key: "half", label: p("half"), value: shown.half_km_s, digits: 1, unit: "km/s" },
          { key: "jet", label: p("jet"), value: shown.jet_mj_kg, digits: 1, unit: "MJ" },
          { key: "fastest", label: p("fastest"), value: shown.fastest_km_s, digits: 1, unit: "km/s" },
          { key: "widest", label: p("widest"), value: shown.widest_radii, digits: 1, unit: "" },
        ]}
      />
    </>
  );
}

function RocketequationPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rocketequation.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [used, setUsed] = useState(0);

  useFrameLoop(running, (dt) => {
    const next = Math.min(1, used + dt / BURN_S);
    if (next >= 1) setRunning(false);
    setUsed(next);
  });

  /** Lit, with all its fuel; for a reader who asked for reduced motion, straight to the end. */
  const light = () => {
    const moves = startsRunning();
    setUsed(moves ? 0 : 1);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (used === 0 || used >= 1)) light();
    else setRunning(next);
  };
  /** Another rocket: full again, and waiting. */
  const change = (next: Setup) => {
    setRunning(false);
    setUsed(0);
    onSetup(next);
  };

  // A check case's "Set it up": its rocket.
  useCheckSetting("rocketequation", (setting) => {
    change({
      speed_km_s: settingNumber(setting, "speed_km_s", setup.speed_km_s),
      exhaust_km_s: settingNumber(setting, "exhaust_km_s", setup.exhaust_km_s),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={used > 0 && used < 1} />
          <RestartButton onClick={light} disabled={used === 0} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("goal")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={GOAL_NAMES.find((name) => GOALS[name] === setup.speed_km_s) ?? ""}
            onChange={(chosen: string) => {
              const name = GOAL_NAMES.find((goal) => goal === chosen);
              if (name) change({ ...setup, speed_km_s: GOALS[name] });
            }}
            options={GOAL_NAMES.map((name) => ({ value: name, label: p(`goals.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <RocketView setup={setup} used={used} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <RocketequationControls setup={setup} onChange={change} used={used} />
        </div>
      </div>
    </WidgetCard>
  );
}
