import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NerveRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/nerve";
import { ExhibitFrame } from "./exhibit-frame";
import { NerveComputed, NerveModel, NerveTrick } from "./nerve-sections";
import { FibreView, TraceView } from "./nerve-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  PAIN_UM,
  SQUID_UM,
  TOUCH_UM,
  figures,
  profileAt,
  run,
  type NerveFigures,
  type NerveRun,
} from "./simulate/nerve";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The diameter's ends, µm, without and with myelin; the stimulus, mV; the second's delay, ms. */
const BARE = { lowest: 0.2, highest: 1000 } as const;
const SHEATHED = { lowest: 1, highest: 20 } as const;
const STRENGTH = { lowest: 0, highest: 100 } as const;
const DELAY = { lowest: 0.5, highest: 15, first: 3 } as const;
/** How fast the run's milliseconds go: a quarter, one and four a second. */
const SPEEDS = [0.25, 1, 4] as const;
type Speed = (typeof SPEEDS)[number];
const SPEED_WORDS: Record<Speed, string> = { 0.25: "slow", 1: "medium", 4: "fast" };
/** The preview's loop: the touch fibre's pulse at a millisecond a second, again every 2.5 ms. */
const PREVIEW = { rate: 1, loop: 2.5 } as const;
/** The page's three fibres. */
const FIBRES = {
  squid: { diameter_um: SQUID_UM, myelin: false },
  pain: { diameter_um: PAIN_UM, myelin: false },
  touch: { diameter_um: TOUCH_UM, myelin: true },
} as const;
type FibreName = keyof typeof FIBRES;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const rangeOf = (myelin: boolean) => (myelin ? SHEATHED : BARE);

/** The setup a check case asks for, over the reader's: its fibre and stimulus, no second. */
function setupFrom(current: NerveRequest, setting: CheckSetting): NerveRequest {
  return {
    diameter_um: settingNumber(setting, "diameter_um", current.diameter_um),
    myelin: setting.myelin === undefined ? current.myelin : setting.myelin === "on",
    strength_mv: settingNumber(setting, "strength_mv", current.strength_mv),
    second_ms: null,
  };
}

/** Which of the page's fibres the setup is, if any. */
function fibreName(s: NerveRequest): FibreName | undefined {
  return (Object.keys(FIBRES) as FibreName[]).find(
    (name) => FIBRES[name].diameter_um === s.diameter_um && FIBRES[name].myelin === s.myelin,
  );
}

/**
 * The spark in the nerve (`experiments.nerve`): a stimulus at one end of a
 * fibre, Hodgkin and Huxley's membrane in a chain of compartments, the pulse
 * running all or nothing, faster with myelin. From the browser port
 * (`simulate/nerve.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function NervePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.nerve as NerveRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<NerveRequest | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="nerve"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.nerve.at.touch")}</p>
          <p>{t("experiments.nerve.at.play")}</p>
          <p>{t("experiments.nerve.at.life")}</p>
        </>
      }
      whatHappens={<NerveModel />}
      computed={<NerveComputed />}
      sweetSpot={<NerveTrick fibre={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NervePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The touch fibre's pulse, again and again, for the overview. */
export function NervePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.nerve as NerveRequest | undefined;
  return start ? <NervePlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: ready, nothing runs, the pulse on its way, arrived, the second's fate. */
function statusOf(s: Say, setup: NerveRequest, r: NerveRun, shown: NerveFigures, now: number, locale: string) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const strength = n(setup.strength_mv, 1);
  const threshold = n(shown.threshold_mv, 1);
  if (now === 0) return s("start", { s: strength, thr: threshold });
  if (r.far_ms.length === 0) return s("below", { s: strength, thr: threshold });
  const second = setup.second_ms;
  if (second !== null && now >= second) {
    return s(r.far_ms.length > 1 ? "second" : "refractory", { d: n(second, 1) });
  }
  const arrival = r.electrode_ms[0];
  if (now < arrival) return s("running", { t: n(now, 2) });
  const speed = n(shown.speed_m_s, shown.speed_m_s < 10 ? 2 : 1);
  return s("arrived", { t: n(arrival, 2), v: speed, path: n(shown.path_ms, shown.path_ms < 100 ? 1 : 0) });
}

/** The figures under the controls: the fibre's and the run's. */
function NerveFigureTiles({ shown, r, myelin }: { shown: NerveFigures; r: NerveRun; myelin: boolean }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.nerve.play.${key}`);
  const small = shown.speed_m_s < 10;
  const fibreTile = myelin
    ? { key: "node", label: p("node_tile"), value: shown.node_us ?? 0, digits: 1, unit: "µs" }
    : { key: "space", label: p("space_tile"), value: shown.space_mm ?? 0, digits: 2, unit: "mm" };
  return (
    <Figures
      tiles={[
        { key: "speed", label: p("speed_tile"), value: shown.speed_m_s, digits: small ? 2 : 1, unit: "m/s" },
        { key: "path", label: p("path_tile"), value: shown.path_ms, digits: shown.path_ms < 100 ? 1 : 0, unit: "ms" },
        { key: "threshold", label: p("threshold_tile"), value: shown.threshold_mv, digits: 1, unit: "mV" },
        { key: "spike", label: p("spike_tile"), value: r.peak_mv, digits: 1, unit: "mV" },
        fibreTile,
        {
          key: "length",
          label: p("length_tile"),
          value: shown.length_mm,
          digits: shown.length_mm < 10 ? 2 : 1,
          unit: "mm",
        },
      ]}
    />
  );
}

/** The fibre and the stimuli: the page's fibres, myelin, the diameter, the stimulus and a second one. */
function NerveControls({
  setup,
  onSetup,
  shown,
}: {
  setup: NerveRequest;
  onSetup: (next: NerveRequest) => void;
  shown: NerveFigures;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.nerve.play.${key}`);
  const range = rangeOf(setup.myelin);
  const sheathe = (myelin: boolean) => {
    const to = rangeOf(myelin);
    onSetup({ ...setup, myelin, diameter_um: clamp(setup.diameter_um, to.lowest, to.highest) });
  };
  return (
    <>
      <ToggleGroup
        label={p("myelin")}
        labelPlacement="above"
        size="sm"
        value={setup.myelin ? "on" : "off"}
        onChange={(v: string) => sheathe(v === "on")}
        options={[
          { value: "off", label: p("myelin_off") },
          { value: "on", label: p("myelin_on") },
        ]}
      />
      <SliderField
        label={p("diameter")}
        unit="µm"
        value={setup.diameter_um}
        min={range.lowest}
        max={range.highest}
        step={0.1}
        digits={1}
        log
        marks={setup.myelin ? [TOUCH_UM] : [PAIN_UM, SQUID_UM]}
        hint={p("diameter_hint")}
        onChange={(v) => onSetup({ ...setup, diameter_um: clamp(v, range.lowest, range.highest) })}
      />
      <SliderField
        label={p("strength")}
        unit="mV"
        value={setup.strength_mv}
        min={STRENGTH.lowest}
        max={STRENGTH.highest}
        step={0.5}
        digits={1}
        marks={[shown.threshold_mv]}
        hint={p("strength_hint")}
        onChange={(v) => onSetup({ ...setup, strength_mv: clamp(v, STRENGTH.lowest, STRENGTH.highest) })}
      />
      <ToggleGroup
        label={p("second")}
        labelPlacement="above"
        size="sm"
        value={setup.second_ms === null ? "off" : "on"}
        onChange={(v: string) => onSetup({ ...setup, second_ms: v === "on" ? DELAY.first : null })}
        options={[
          { value: "off", label: p("second_off") },
          { value: "on", label: p("second_on") },
        ]}
      />
      {setup.second_ms !== null && (
        <SliderField
          label={p("delay")}
          unit="ms"
          value={setup.second_ms}
          min={DELAY.lowest}
          max={DELAY.highest}
          step={0.1}
          digits={1}
          hint={p("delay_hint")}
          onChange={(v) => onSetup({ ...setup, second_ms: clamp(v, DELAY.lowest, DELAY.highest) })}
        />
      )}
    </>
  );
}

function NervePlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: NerveRequest; onSetup?: (next: NerveRequest) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [now, setNow] = useState(0);
  const [speed, setSpeed] = useState<Speed>(1);
  const fibre = { diameter_um: setup.diameter_um, myelin: setup.myelin };
  const r = useMemo(
    () => run(setup.myelin, { strength_mv: setup.strength_mv, second_ms: setup.second_ms }),
    [setup.myelin, setup.strength_mv, setup.second_ms],
  );
  const shown = figures(fibre);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setNow((ms) => (ms + dt * PREVIEW.rate) % PREVIEW.loop);
      return;
    }
    // The milliseconds stop at the run's end.
    const next = now + dt * speed;
    setNow(Math.min(next, r.end_ms));
    if (next >= r.end_ms) setRunning(false);
  });

  /** A new setup starts again at naught, waiting. */
  const change = (next: NerveRequest) => {
    onSetup?.(next);
    setNow(0);
    setRunning(false);
  };

  // A check case's "Set it up": its fibre and stimulus, from the start, running.
  useCheckSetting("nerve", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    setNow(0);
    setRunning(true);
    return true;
  });

  const view = <FibreView profile={profileAt(r, now)} myelin={setup.myelin} shown={shown} />;
  if (preview || !onSetup) return view;

  const p = (key: string) => t(`experiments.nerve.play.${key}`);
  const done = now >= r.end_ms;
  /** Run from the start again once the run is over. */
  const go = (on: boolean) => {
    if (on && done) setNow(0);
    setRunning(on);
  };
  const say: Say = (key, o) => t(`experiments.nerve.play.status.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={now > 0} />
          <RestartButton onClick={() => setNow(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={p("fibre")}>
            <span className="text-sm text-muted">{p("fibre")}</span>
            {(Object.keys(FIBRES) as FibreName[]).map((name) => (
              <Button
                key={name}
                variant={fibreName(setup) === name ? "accent" : "secondary"}
                size="sm"
                aria-pressed={fibreName(setup) === name}
                onClick={() => change({ ...setup, ...FIBRES[name] })}
              >
                {p(`fibres.${name}`)}
              </Button>
            ))}
          </div>
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            labelOf={(s) => t(`experiments.nerve.play.speeds.${SPEED_WORDS[s]}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-2xl space-y-1">
            <TraceView r={r} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.nerve.trace.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <NerveControls setup={setup} onSetup={change} shown={shown} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(say, setup, r, shown, now, locale)}
          </p>
          <NerveFigureTiles shown={shown} r={r} myelin={setup.myelin} />
        </div>
      </div>
    </WidgetCard>
  );
}
