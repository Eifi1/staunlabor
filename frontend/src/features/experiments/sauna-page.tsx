import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SaunaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sauna";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SaunaComputed, SaunaModel, SaunaTrick } from "./sauna-sections";
import { SkinChart, SkinView } from "./sauna-views";
import {
  AIR_C,
  course,
  END_S,
  figures,
  HARM_C,
  HUMIDITY_PCT,
  LADLES,
  POUR_S,
  SECONDS,
  START_C,
  WATER_C,
  type SaunaFigures,
  type Setup,
} from "./simulate/sauna";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The nine minutes pass in so many seconds, the first of them slowest: the time goes with the square of the clock. */
const RUN_S = 14;
/** The widest numbers of the sentences that run with the clock. */
const WIDEST = { time: "0.0 min", air: "00.0", water: "00.0" };
const ROOM: Room = {
  at: "experiments.sauna.play.status",
  widest: { wet: WIDEST, sweat: WIDEST, cools: WIDEST, hot: WIDEST },
};
const LADLE_CHOICES = ["0", "1", "2", "3"] as const;
type LadleChoice = (typeof LADLE_CHOICES)[number];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const shareOf = (seconds: number) => Math.sqrt(seconds / END_S);
const secondsAt = (share: number) => END_S * share ** 2;

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    air_c: n("air_c"),
    humidity_pct: n("humidity_pct"),
    ladles: n("ladles"),
    water_c: n("water_c"),
    seconds: n("seconds"),
  };
}

/**
 * Ninety degrees, and no burn (`experiments.sauna`): bare skin in a sauna's air, in hot water, on wood and on steel over nine minutes, from
 * the browser port (`simulate/sauna.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SaunaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sauna as SaunaRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="sauna"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sauna.at.room")}</p>
          <p>{t("experiments.sauna.at.page")}</p>
        </>
      }
      whatHappens={<SaunaModel />}
      computed={<SaunaComputed />}
      sweetSpot={<SaunaTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SaunaPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The nine minutes with one ladle, again and again, for the overview. */
export function SaunaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sauna as SaunaRequest | undefined;
  return start ? <SaunaPlay start={{ ...start, ladles: 1 }} preview paused={paused} /> : <PreviewPending />;
}

const total = ({ flow }: SaunaFigures) => flow.air + flow.walls + flow.water;

/** Which of the page's sentences fits the skin in the air just now. */
function phaseOf(seconds: number, shown: SaunaFigures): string {
  if (seconds === 0) return "start";
  if (shown.skin_c[0] >= HARM_C) return "hot";
  if (total(shown) < 0) return "cools";
  return shown.flow.water > 0 ? "wet" : "sweat";
}

/** How warm the skin is by now, in the air and in the water, and what water does to it in the air. */
function useStatus(setup: Setup, shown: SaunaFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const { seconds } = setup;
  const minutes = seconds >= 60;
  // Tenths in the first ten seconds, in which the water does most of its work.
  const digits = seconds < 10 ? 1 : 0;
  const words: Record<string, string> = {
    time: minutes
      ? t("experiments.sauna.play.time_min", { n: n(seconds / 60) })
      : t("experiments.sauna.play.time_s", { n: n(seconds, digits) }),
    air: n(shown.skin_c[0]),
    water: n(shown.skin_c[1]),
    skin: n(START_C, 0),
    harm: n(HARM_C, 0),
  };
  return t(`experiments.sauna.play.status.${phaseOf(seconds, shown)}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** The time, the sauna's air and the water in the tub. */
function Controls({
  setup,
  onHold,
  onTime,
  onChange,
}: {
  setup: Setup;
  /** The reader is at the time: the clock stands, or the next frame would type over him. */
  onHold: () => void;
  onTime: (s: number) => void;
  onChange: Change;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sauna.play.${key}`);
  return (
    <>
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("seconds")}
          unit="s"
          value={setup.seconds}
          min={SECONDS[0]}
          max={SECONDS[1]}
          step={1}
          digits={0}
          marks={[60, POUR_S]}
          onChange={(v) => onTime(clamp(v, SECONDS))}
        />
      </div>
      <SliderField
        label={p("air_c")}
        unit="°C"
        value={setup.air_c}
        min={AIR_C[0]}
        max={AIR_C[1]}
        step={1}
        digits={0}
        hint={p("air_hint")}
        onChange={(v) => onChange({ air_c: clamp(v, AIR_C) })}
      />
      <SliderField
        label={p("humidity_pct")}
        unit="%"
        value={setup.humidity_pct}
        min={HUMIDITY_PCT[0]}
        max={HUMIDITY_PCT[1]}
        step={1}
        digits={0}
        hint={p("humidity_hint")}
        onChange={(v) => onChange({ humidity_pct: clamp(v, HUMIDITY_PCT) })}
      />
      <SliderField
        label={p("water_c")}
        unit="°C"
        value={setup.water_c}
        min={WATER_C[0]}
        max={WATER_C[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onChange({ water_c: clamp(v, WATER_C) })}
      />
    </>
  );
}

/** What the air brings the skin just now, way by way; the dew point; and when the skin in the air reaches the mark. */
function SaunaTiles({ shown }: { shown: SaunaFigures }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.sauna.play.${key}`);
  const flow = (key: string, value: number): Tile => ({
    key,
    label: w(`tiles.${key}`),
    value,
    digits: 0,
    unit: "W/m²",
  });
  const { harm_s } = shown;
  return (
    <Figures
      tiles={[
        flow("air", shown.flow.air),
        flow("walls", shown.flow.walls),
        flow("water", shown.flow.water),
        flow("total", total(shown)),
        { key: "dew", label: w("tiles.dew"), value: shown.dew_c, digits: 1, unit: "°C" },
        {
          key: "harm",
          label: w("tiles.harm"),
          value: harm_s === null ? null : harm_s / 60,
          digits: 1,
          unit: harm_s === null ? undefined : "min",
          note: harm_s === null ? w("not_reached") : undefined,
        },
      ]}
    />
  );
}

function SaunaPlay({ start, preview = false, paused = false }: { start: SaunaRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The four patches of skin wait until the reader starts the clock: which one gets too hot first is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const { air_c, humidity_pct, ladles, water_c } = setup;
  // The nine minutes do not depend on the clock: worked out anew only when a slider moves.
  const run = useMemo(
    () => course({ air_c, humidity_pct, ladles, water_c, seconds: 0 }),
    [air_c, humidity_pct, ladles, water_c],
  );
  const shown = figures(setup, run);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = shareOf(setup.seconds) + dt / RUN_S;
    // A hair short of the end is the end.
    const over = next > 1 - 1e-9;
    if (preview) {
      setSetup({ ...setup, seconds: over ? 0 : secondsAt(next) });
      return;
    }
    setSetup({ ...setup, seconds: over ? END_S : secondsAt(next) });
    if (over) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. */
  const go = (on: boolean) => {
    if (on && setup.seconds >= END_S) setSetup({ ...setup, seconds: 0 });
    setRunning(on);
  };
  /** A time set by hand stops the clock, or the next frame would overwrite it. */
  const setTime = (seconds: number) => {
    setRunning(false);
    setSetup({ ...setup, seconds });
  };

  // A check case's "Set it up": its sauna and its time, at rest.
  useCheckSetting("sauna", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <SkinView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.sauna.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.seconds > 0} onRunningChange={go} />
          <RestartButton onClick={() => setSetup({ ...setup, seconds: 0 })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("ladles")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={LADLE_CHOICES[clamp(ladles, LADLES)]}
            onChange={(choice: LadleChoice) => setSetup({ ...setup, ladles: Number(choice) })}
            options={LADLE_CHOICES.map((choice) => ({ value: choice, label: choice }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <SkinChart setup={setup} shown={shown} run={run} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls
            setup={setup}
            onHold={() => setRunning(false)}
            onTime={setTime}
            onChange={(next) => setSetup({ ...setup, ...next })}
          />
          <SaunaTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
