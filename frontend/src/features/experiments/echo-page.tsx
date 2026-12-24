import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { EchoComputed, EchoModel, EchoTrick } from "./echo-sections";
import { FROM_S, SLOW, SpectrumChart, TraceChart, TubeView, UNTIL_S } from "./echo-views";
import { CHECKS } from "./checks/echo";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COLDEST_C,
  HIGHEST_HZ,
  LONGEST_M,
  LOWEST_HZ,
  NARROWEST_M,
  SHORTEST_M,
  SHOUT_S,
  WARMEST_C,
  WHISTLE_S,
  WIDEST_M,
  figures,
  lines,
  spectrum,
  sweep,
  trace,
  type Call,
  type EchoFigures,
  type Place,
  type Trace,
  type Tube,
} from "./simulate/echo";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { RunPauseButton } from "./play-controls";

/** Everything the reader sets: the tube and the air, the frequency the figures are for, the call and where it is made. */
interface Setup {
  tube: Tube;
  hz: number;
  call: Call;
  place: Place;
}

/** The page's start, as the defaults carry it. */
type EchoStart = Tube & { hz: number; call: Call; place: Place };

const CALL_BUTTONS: readonly Call[] = ["clap", "shout", "whistle"];
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const swellOf = (call: Call) => (call === "clap" ? 0 : call === "shout" ? SHOUT_S : WHISTLE_S);

function startOf(start: EchoStart): Setup {
  return {
    tube: { length_m: start.length_m, diameter_m: start.diameter_m, air_c: start.air_c },
    hz: start.hz,
    call: start.call,
    place: start.place,
  };
}

/** The setup a check case asks for, over the reader's: its tube, its air and its frequency. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    ...current,
    tube: {
      length_m: settingNumber(setting, "length_m", current.tube.length_m),
      diameter_m: settingNumber(setting, "diameter_m", current.tube.diameter_m),
      air_c: settingNumber(setting, "air_c", current.tube.air_c),
    },
    hz: settingNumber(setting, "hz", current.hz),
  };
}

/**
 * The echo tube (`experiments.echo`): a call into a long tube, open at its far
 * end, and what comes back, drawn and charted from the browser port
 * (`simulate/echo.ts`, held to the engine by `simulate.test.ts`). No route:
 * the tube comes with the defaults.
 */
export function EchoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.echo as EchoStart | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="echo"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.echo.at.tube")}</p>
          <p>{t("experiments.echo.at.echo")}</p>
          <p>{t("experiments.echo.at.question")}</p>
        </>
      }
      whatHappens={<EchoModel />}
      computed={<EchoComputed />}
      sweetSpot={<EchoTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EchoPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The tube as the page starts, the clap running down it and back, for the overview. */
export function EchoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.echo as EchoStart | undefined;
  return start ? <EchoPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: when the echo is back and how loud, and what the cross mode does. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: EchoFigures,
  heard: Trace,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, o?: Record<string, string>) => t(`experiments.echo.play.status.${key}`, o);
  const values = { delay: n(shown.delay_s, 3), db: n(-20 * Math.log10(Math.max(...heard.echo)), 0) };
  const first = s(setup.call === "clap" ? "clap" : "tone", values);
  const fc = n(shown.cutoff_hz, 0);
  if (shown.cutoff_hz > HIGHEST_HZ) return `${first} ${s("narrow", { fc })}`;
  return `${first} ${s(setup.place === "rim" ? "sweep" : "middle", { fc })}`;
}

/** The tube's length and width, the air, the figures' frequency, what is heard and the figures. */
function EchoControls({
  setup,
  onSetup,
  shown,
  heard,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: EchoFigures;
  heard: Trace;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.echo.play.${key}`);
  const { tube } = setup;
  const tubeWith = (change: Partial<Tube>) => onSetup({ ...setup, tube: { ...tube, ...change } });
  return (
    <>
      <SliderField
        label={p("length")}
        unit="m"
        value={tube.length_m}
        min={SHORTEST_M}
        max={LONGEST_M}
        step={1}
        digits={0}
        hint={p("length_hint")}
        onChange={(v) => tubeWith({ length_m: clamp(v, SHORTEST_M, LONGEST_M) })}
      />
      <SliderField
        label={p("diameter")}
        unit="cm"
        value={tube.diameter_m * 100}
        min={NARROWEST_M * 100}
        max={WIDEST_M * 100}
        step={1}
        digits={0}
        hint={p("diameter_hint")}
        onChange={(v) => tubeWith({ diameter_m: clamp(v, NARROWEST_M * 100, WIDEST_M * 100) / 100 })}
      />
      <SliderField
        label={p("air")}
        unit="°C"
        value={tube.air_c}
        min={COLDEST_C}
        max={WARMEST_C}
        step={1}
        digits={0}
        hint={p("air_hint")}
        onChange={(v) => tubeWith({ air_c: clamp(v, COLDEST_C, WARMEST_C) })}
      />
      <SliderField
        label={p("frequency")}
        unit="Hz"
        value={setup.hz}
        min={LOWEST_HZ}
        max={HIGHEST_HZ}
        step={1}
        digits={0}
        log
        marks={shown.cutoff_hz <= HIGHEST_HZ ? [shown.cutoff_hz] : []}
        hint={p("frequency_hint")}
        onChange={(v) => onSetup({ ...setup, hz: clamp(v, LOWEST_HZ, HIGHEST_HZ) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, setup, shown, heard, locale)}
      </p>
      <Figures
        tiles={[
          { key: "delay", label: p("delay"), value: shown.delay_s, digits: 3, unit: "s" },
          { key: "cutoff", label: p("cutoff"), value: shown.cutoff_hz, digits: 0, unit: "Hz" },
          { key: "walls", label: p("walls"), value: shown.wall_db, digits: 2, unit: "dB" },
          { key: "end", label: p("end"), value: shown.end_db, digits: 2, unit: "dB" },
          { key: "together", label: p("together"), value: shown.plane_db, digits: 2, unit: "dB" },
          { key: "cross", label: p("cross"), value: shown.cross_arrival_s, digits: 3, unit: "s" },
        ]}
      />
    </>
  );
}

/** The three calls, each a button that sends it and starts the drawing's clock. */
function CallButtons({ onCall }: { onCall: (call: Call) => void }) {
  const { t } = useTranslation();
  return (
    <>
      {CALL_BUTTONS.map((call) => (
        <Button key={call} variant="secondary" size="sm" onClick={() => onCall(call)}>
          {t(`experiments.echo.play.calls.${call}`)}
        </Button>
      ))}
    </>
  );
}

function EchoPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt / SLOW) % (UNTIL_S - FROM_S)));
  const { tube, call, place } = setup;
  const parts = useMemo(() => sweep(tube, call, place), [tube, call, place]);
  const view = <TubeView tube={tube} tS={FROM_S + clock} swellS={swellOf(call)} parts={parts} />;
  if (preview || !onSetup) return view;
  /** A call sent: the drawing's clock from the start, and running. */
  const send = (next: Call) => {
    onSetup({ ...setup, call: next });
    setClock(0);
    setRunning(true);
  };
  return (
    <EchoCard
      setup={setup}
      onSetup={onSetup}
      view={view}
      onCall={send}
      run={<RunPauseButton running={running} onRunningChange={setRunning} />}
    />
  );
}

/** The play's card: the calls and the place above, the tube, the echo against
 *  time and the spectra, the controls and figures beside them. */
function EchoCard({
  setup,
  onSetup,
  view,
  onCall,
  run,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  view: ReactNode;
  onCall: (call: Call) => void;
  run: ReactNode;
}) {
  const { t } = useTranslation();
  const { tube, call, place } = setup;
  const heard = useMemo(() => trace(tube, call, place), [tube, call, place]);
  const levels = useMemo(() => spectrum(tube, call, place), [tube, call, place]);
  const shown = figures(tube, setup.hz);

  // A check case's "Set it up": the case's tube, air and frequency.
  useCheckSetting("echo", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.echo.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <CallButtons onCall={onCall} />
          {run}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("place")}
            labelPlacement="above"
            size="sm"
            value={place}
            onChange={(v: Place) => onSetup({ ...setup, place: v })}
            options={[
              { value: "rim", label: p("places.rim") },
              { value: "middle", label: p("places.middle") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl space-y-4`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.echo.caption", { slow: String(SLOW), call: p(`calls.${call}`) })}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <TraceChart trace={heard} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.echo.trace.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <SpectrumChart levels={levels} lines={lines(call).length > 0} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.echo.spectrum.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EchoControls setup={setup} onSetup={onSetup} shown={shown} heard={heard} />
        </div>
      </div>
    </WidgetCard>
  );
}
