import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Eraser } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { TwostreamsRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/twostreams";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { GAP_MS, INTERVAL_ST, figures, fits, type Heard, type Tune, type TuneFigures } from "./simulate/twostreams";
import { SIDE } from "./stage";
import { TwostreamsComputed, TwostreamsModel, TwostreamsTrick } from "./twostreams-sections";
import { useTwoTones } from "./twostreams-sound";
import { ChartView, StripView, type Report } from "./twostreams-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The three buttons' tempos and intervals: a gallop, the middle where one may choose, two voices whatever one does. */
const SCENES = [
  ["slow", { gap_ms: 300, interval_st: 7 }],
  ["middle", { gap_ms: 180, interval_st: 7 }],
  ["fast", { gap_ms: 110, interval_st: 7 }],
] as const;
/** The most reports kept on the chart: the oldest goes first. */
const MOST_REPORTS = 40;
/** The preview's two tempos, ms, and how long each lasts, s; it begins with the quick one. */
const PREVIEW = { gaps: [110, 250], each_s: 6 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.twostreams.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * One tune becomes two (`experiments.twostreams`): a high and a low tone in turn, heard as a gallop or as two voices by their
 * tempo and interval, from the browser port (`simulate/twostreams.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults. What the reader reports to hear stays in the page's state, neither stored nor sent.
 */
export function TwostreamsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twostreams as TwostreamsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="twostreams"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.twostreams.at.tones")}</p>
          <p>{t("experiments.twostreams.at.you")}</p>
        </>
      }
      whatHappens={<TwostreamsModel />}
      computed={<TwostreamsComputed />}
      sweetSpot={<TwostreamsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TwostreamsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Quick and slow in turn, silent, for the overview. */
export function TwostreamsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twostreams as TwostreamsRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Tune } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (2 * PREVIEW.each_s)));
  const gap = PREVIEW.gaps[clock < PREVIEW.each_s ? 0 : 1];
  return <StripView tune={{ ...start, gap_ms: gap }} slot={((clock % PREVIEW.each_s) * 1000) / gap} />;
}

/** Which of the status lines holds: no choice, one way or the other, or the listener's own. */
function statusKind(shown: TuneFigures): "gallop" | "voices" | "whole" | "voice" {
  if (shown.region !== "either") return shown.region;
  return shown.heard === "gallop" ? "whole" : "voice";
}

function Controls({ tune, onChange }: { tune: Tune; onChange: (change: Partial<Tune>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("gap")}
        unit="ms"
        value={tune.gap_ms}
        min={GAP_MS[0]}
        max={GAP_MS[1]}
        step={1}
        digits={0}
        marks={[100, 200]}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_ms: clamp(v, GAP_MS) })}
      />
      <SliderField
        label={p("interval")}
        unit=""
        value={tune.interval_st}
        min={INTERVAL_ST[0]}
        max={INTERVAL_ST[1]}
        step={0.5}
        digits={1}
        marks={[7, 12]}
        hint={p("interval_hint")}
        onChange={(v) => onChange({ interval_st: clamp(v, INTERVAL_ST) })}
      />
      <ToggleGroup
        label={p("listen")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={tune.listen}
        onChange={(listen: Tune["listen"]) => onChange({ listen })}
        options={(["whole", "voice"] as const).map((way) => ({ value: way, label: p(`ways.${way}`) }))}
      />
    </>
  );
}

function Tiles({ shown }: { shown: TuneFigures }) {
  const { p } = useWords();
  return (
    <Figures
      tiles={[
        { key: "pace", label: p("pace_tile"), value: shown.per_s, digits: 1, unit: "/s", note: p("pace_note") },
        { key: "low", label: p("low_tile"), value: shown.low_per_s, digits: 1, unit: "/s", note: p("low_note") },
        {
          key: "splits",
          label: p("splits_tile"),
          value: shown.splits_ms,
          digits: 0,
          unit: "ms",
          note: p(shown.splits_ms === null ? "splits_never" : "splits_note"),
        },
        {
          key: "holds",
          label: p("holds_tile"),
          value: shown.holds_st,
          digits: 1,
          unit: "",
          note: p(shown.holds_st === null ? "holds_beyond" : "holds_note"),
        },
      ]}
    />
  );
}

/** What the reader hears himself: two buttons, live only while the tones sound, and how his reports sit on the chart. */
function Reports({
  live,
  reports,
  onReport,
  onClear,
}: {
  live: boolean;
  reports: Report[];
  onReport: (heard: Heard) => void;
  onClear: () => void;
}) {
  const { p, n } = useWords();
  const fitting = reports.filter((report) => fits({ ...report, listen: "whole" }, report.heard)).length;
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{p("report")}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" disabled={!live} onClick={() => onReport("gallop")}>
          {p("heard_gallop")}
        </Button>
        <Button size="sm" variant="secondary" disabled={!live} onClick={() => onReport("voices")}>
          {p("heard_voices")}
        </Button>
        {reports.length > 0 && <IconAction icon={Eraser} label={p("clear")} onClick={onClear} variant="secondary" />}
      </div>
      <p className="text-sm text-muted">
        {reports.length === 0
          ? p("report_none")
          : p("reported", { marks: n(reports.length, 0), fitting: n(fitting, 0) })}
      </p>
    </div>
  );
}

function Scenes({ onChange }: { onChange: (change: Partial<Tune>) => void }) {
  const { p } = useWords();
  return (
    <div className="flex flex-wrap gap-2">
      {SCENES.map(([key, change]) => (
        <Button key={key} variant="secondary" size="sm" onClick={() => onChange(change)}>
          {p(`scenes.${key}`)}
        </Button>
      ))}
    </div>
  );
}

function TwostreamsPlay({ start }: { start: Tune }) {
  const { p, n } = useWords();
  const { running, setRunning } = useRunning({});
  const [tune, setTune] = useState<Tune>(start);
  const [slot, setSlot] = useState(0);
  const [sound, setSound] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  const shown = figures(tune);
  const { available } = useTwoTones(sound, running, slot, tune.gap_ms, shown.high_hz);
  useFrameLoop(running, (dt) => setSlot((was) => was + (dt * 1000) / tune.gap_ms));

  const change = (next: Partial<Tune>) => setTune((was) => ({ ...was, ...next }));
  /** The sound switched on starts the tones too: a switch that stayed silent would look broken. */
  const switchSound = (on: boolean) => {
    setSound(on);
    if (on) setRunning(true);
  };
  const report = (heard: Heard) =>
    setReports((was) => [...was, { gap_ms: tune.gap_ms, interval_st: tune.interval_st, heard }].slice(-MOST_REPORTS));

  // A check case's "Set it up": its tempo, its interval and what one follows.
  useCheckSetting("twostreams", (setting) => {
    setTune({
      gap_ms: clamp(settingNumber(setting, "gap_ms", tune.gap_ms), GAP_MS),
      interval_st: clamp(settingNumber(setting, "interval_st", tune.interval_st), INTERVAL_ST),
      listen: setting.listen === "voice" ? "voice" : "whole",
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RunPauseButton running={running} started={slot > 0} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <SoundSwitch checked={sound} onChange={switchSound} available={available} hint={p("sound_hint")} />
          <Scenes onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <StripView tune={tune} slot={slot} />
            <figcaption className="text-center text-caption text-muted">{p("strip_caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <ChartView tune={tune} reports={reports} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${statusKind(shown)}`, { pace: n(shown.per_s, 1) })}
          </p>
          <Controls tune={tune} onChange={change} />
          <Reports live={sound && running} reports={reports} onReport={report} onClear={() => setReports([])} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
