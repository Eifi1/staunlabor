import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { SupercapacitorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/supercapacitor";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, LEAST_W, moment, MOST_W, type Setup, type SupercapacitorFigures } from "./simulate/supercapacitor";
import { SIDE } from "./stage";
import { SupercapacitorComputed, SupercapacitorModel, SupercapacitorTrick } from "./supercapacitor-sections";
import { EnergyChart, SceneView, timeParts, timeText } from "./supercapacitor-views";
import { useExperimentsDefaults } from "./use-experiments";

/** What each half takes on the screen, s: first the capacitor's (never slower than it is), then the battery's rest. */
const FIRST_S = 4;
const THEN_S = 4;
/** How long the preview shows the end before it begins again, s. */
const HOLD_S = 2;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;

/** A time tile before its store is done: the reader is asked to guess first. */
const UNKNOWN = { value: null, unit: "s", digits: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The screen's seconds for the capacitor's part and for the whole run. */
function lengths(shown: SupercapacitorFigures): { first: number; whole: number } {
  const first = Math.min(FIRST_S, shown.cap_s);
  return { first, whole: first + (shown.battery_s === null ? 0 : THEN_S) };
}

/** The real seconds after so many on the screen. */
function clock(shown: SupercapacitorFigures, played: number): number {
  const { first, whole } = lengths(shown);
  if (played < first) return (shown.cap_s * played) / first;
  if (shown.battery_s === null) return shown.cap_s;
  // The last step is the end itself, not one a rounding short of it.
  if (played >= whole) return shown.battery_s;
  return shown.cap_s + ((shown.battery_s - shown.cap_s) * (played - first)) / THEN_S;
}

/**
 * Full in seconds, empty in minutes (`experiments.supercapacitor`): a supercapacitor and a battery of nearly its weight,
 * filled or emptied at one power, from the browser port (`simulate/supercapacitor.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SupercapacitorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (defaults.data?.supercapacitor as SupercapacitorRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="supercapacitor"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.supercapacitor.at.two")}</p>
          <p>{t("experiments.supercapacitor.at.bus")}</p>
          <p>{t("experiments.supercapacitor.at.you")}</p>
        </>
      }
      whatHappens={<SupercapacitorModel />}
      computed={<SupercapacitorComputed />}
      sweetSpot={<SupercapacitorTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SupercapacitorPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** Both filling up, over and over, for the overview. */
export function SupercapacitorPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.supercapacitor as SupercapacitorRequest | undefined;
  return start ? <SupercapacitorPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which line says how it stands. */
function statusKey(setup: Setup, shown: SupercapacitorFigures, played: number): string {
  const { first, whole } = lengths(shown);
  if (played <= 0) return `${setup.task}_ready`;
  if (shown.battery_s === null) return "drain_refused";
  if (played < first) return `${setup.task}_first`;
  return `${setup.task}_${played < whole ? "waiting" : "done"}`;
}

/** How it stands, in words, and how long and how much each takes, in numbers. */
function Readout({ setup, shown, played }: { setup: Setup; shown: SupercapacitorFigures; played: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.supercapacitor.play.${key}`, o);
  const fill = setup.task === "fill";
  const { first, whole } = lengths(shown);
  const level = moment(setup, shown.cap_s).battery_level;
  const round = (v: number) => formatNumber(v, 0, locale);
  const energy = p(fill ? "in_note" : "out_note");
  const refused = shown.battery_s === null;
  const none = refused ? p("refused") : undefined;
  const battery = shown.battery_s === null ? UNKNOWN : timeParts(shown.battery_s);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(setup, shown, played)}`, {
          cap: timeText(shown.cap_s, locale),
          battery: timeText(shown.battery_s ?? 0, locale),
          percent: formatSig(100 * (fill ? level : 1 - level), locale, 2),
          times: round(shown.battery_wh / shown.cap_wh),
          power: round(setup.power_w),
          // Rounded down: the least whole power that is refused must not be the most allowed.
          most: round(Math.floor(shown.battery_most_w)),
        })}
      </p>
      <Figures
        tiles={[
          { key: "cap_s", label: p("cap_s"), ...(played >= first ? timeParts(shown.cap_s) : UNKNOWN) },
          { key: "battery_s", label: p("battery_s"), ...(played >= whole ? battery : UNKNOWN), note: none },
          { key: "cap_wh", label: p("cap_wh"), value: shown.cap_wh, digits: 1, unit: "Wh", note: energy },
          {
            key: "battery_wh",
            label: p("battery_wh"),
            value: refused ? null : shown.battery_wh,
            digits: 0,
            unit: "Wh",
            note: none ?? energy,
          },
          { key: "battery_w", label: p("battery_w"), value: shown.battery_w, digits: 0, unit: "W" },
          { key: "battery_most", label: p("battery_most"), value: shown.battery_most_w, digits: 1, unit: "W" },
        ]}
      />
    </>
  );
}

/** How the screen's time stands to the real one, in each half. */
function Pace({ shown }: { shown: SupercapacitorFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, n: number) => t(`experiments.supercapacitor.play.${key}`, { n: formatSig(n, locale, 2) });
  const quick = shown.cap_s / lengths(shown).first;
  return (
    <>
      {quick > 1 ? p("pace_quick", quick) : p("pace_real", 1)}{" "}
      {shown.battery_s !== null && p("pace_then", (shown.battery_s - shown.cap_s) / THEN_S)}
    </>
  );
}

function SupercapacitorPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  /** The screen's seconds since the start. */
  const [played, setPlayed] = useState(0);
  const shown = useMemo(() => figures(setup), [setup]);
  const { whole } = lengths(shown);
  const done = played >= whole;

  useFrameLoop(running && (preview || !done), (dt) => {
    const next = played + Math.min(dt, MOST_FRAME_S);
    setPlayed(preview && next > whole + HOLD_S ? 0 : next);
  });

  /** Starts from the beginning: in motion, or for reduced motion straight at the end. */
  const begin = (of: SupercapacitorFigures) => {
    const moves = startsRunning();
    setPlayed(moves ? 0 : lengths(of).whole);
    setRunning(moves);
  };
  const run = (on: boolean) => {
    if (!on) setRunning(false);
    else if (played > 0 && !done) setRunning(true);
    else begin(shown);
  };
  const restart = () => {
    setPlayed(0);
    setRunning(false);
  };
  /** Another task or power is a new trial, from the beginning. */
  const change = (part: Partial<Setup>) => {
    restart();
    onSetup?.({ ...setup, ...part });
  };

  useCheckSetting("supercapacitor", (setting) => {
    if (preview || !onSetup) return false;
    const next: Setup = {
      task: setting.task === "fill" ? "fill" : "drain",
      power_w: settingNumber(setting, "power_w", setup.power_w),
    };
    onSetup(next);
    begin(figures(next));
    return true;
  });

  const scene = <SceneView setup={setup} seconds={clock(shown, played)} on={played > 0} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.supercapacitor.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} started={played > 0 && !done} onRunningChange={run} />
          <RestartButton onClick={restart} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("task")}
            labelPlacement="above"
            size="sm"
            value={setup.task}
            onChange={(v: string) => change({ task: v === "fill" ? "fill" : "drain" })}
            options={(["fill", "drain"] as const).map((task) => ({ value: task, label: p(`task_${task}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption")} <Pace shown={shown} />
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <EnergyChart power={setup.power_w} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.supercapacitor.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("power")}
            unit="W"
            value={setup.power_w}
            min={LEAST_W}
            max={MOST_W}
            step={1}
            digits={0}
            log
            marks={[100, 1000]}
            hint={p("power_hint")}
            onChange={(v) => change({ power_w: clamp(v, LEAST_W, MOST_W) })}
          />
          <Readout setup={setup} shown={shown} played={played} />
        </div>
      </div>
    </WidgetCard>
  );
}
