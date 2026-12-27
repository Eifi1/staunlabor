import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CablereelRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CablereelComputed, CablereelModel, CablereelTrick } from "./cablereel-sections";
import { celsiusText, ReelView, tensOfWatts, WarmChart } from "./cablereel-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cablereel";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  course,
  figures,
  LASTING_C,
  MOST_LAYERS,
  ROOM_C,
  SHORT_C,
  WATTS,
  type CablereelFigures,
  type Course,
  type Setup,
} from "./simulate/cablereel";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.cablereel.status",
  widest: {
    warm: { min: "000", hot: "000.0" },
    warm_hot: { min: "000", hot: "000.0" },
  },
};

/** So many of the reel's minutes pass in one of the reader's seconds. */
const MINUTES_A_SECOND = 12;
/** The preview starts at this minute, the middle layers already hot. */
const PREVIEW_FROM_MIN = 40;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/** The temperatures and the voltage lost between two kept minutes, on the line between them. */
function momentOf(run: Course, minute: number): { row: number[]; lost: number } {
  const before = Math.min(Math.floor(minute), run.rows.length - 1);
  const next = Math.min(before + 1, run.rows.length - 1);
  const between = (from: number, to: number) => from + (to - from) * (minute - before);
  return {
    row: run.rows[before].map((c, k) => between(c, run.rows[next][k])),
    lost: between(run.lost_v[before], run.lost_v[next]),
  };
}

/**
 * A cable wrapped in itself (`experiments.cablereel`): how warm 50 m of extension cable get on their reel and off it, from the browser
 * port (`simulate/cablereel.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CablereelPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cablereel as CablereelRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cablereel"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cablereel.at.reel")}</p>
          <p>{t("experiments.cablereel.at.page")}</p>
        </>
      }
      whatHappens={<CablereelModel />}
      computed={<CablereelComputed />}
      sweetSpot={<CablereelTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CablereelPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wound reel warming up again and again, for the overview. */
export function CablereelPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cablereel as CablereelRequest | undefined;
  return start ? <CablereelLoop start={start} paused={paused} /> : <PreviewPending />;
}

function CablereelLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [minute, setMinute] = useState(PREVIEW_FROM_MIN);
  const run = useMemo(() => course(start), [start]);
  const offM = useMemo(() => figures(start).off_m, [start]);
  const end = run.rows.length - 1;
  useFrameLoop(running, (dt) => setMinute((was) => (was >= end ? 0 : Math.min(end, was + dt * MINUTES_A_SECOND))));
  return <ReelView setup={start} row={momentOf(run, minute).row} offM={offM} />;
}

/** What the device draws, the layers left on the reel, the air. */
function CablereelSliders({ setup, onChange }: { setup: Setup; onChange: (part: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cablereel.play.${key}`);
  const sliders = [
    { key: "watts", ends: WATTS, unit: "W", step: 50 },
    { key: "layers", ends: [0, MOST_LAYERS], unit: "", step: 1 },
    { key: "room_c", ends: ROOM_C, unit: "°C", step: 1 },
  ] as const;
  return sliders.map(({ key, ends, unit, step }) => (
    <SliderField
      key={key}
      label={p(key)}
      unit={unit}
      value={setup[key]}
      min={ends[0]}
      max={ends[1]}
      step={step}
      digits={0}
      hint={p(`${key}_hint`)}
      onChange={(v) => onChange({ [key]: clamp(Math.round(v), ends) })}
    />
  ));
}

/** Where the hottest metre comes to rest, if it does so below the model's end; else null. */
const restBelowEnd = (shown: CablereelFigures) =>
  shown.rest_c !== null && shown.rest_c < SHORT_C ? shown.rest_c : null;

function CablereelTiles({ shown, run, lost }: { shown: CablereelFigures; run: Course; lost: number }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cablereel.play.${key}`);
  const lasting = run.lasting_s === null ? null : run.lasting_s / 60;
  return (
    <Figures
      tiles={[
        { key: "bears", label: p("bears"), value: shown.bears_w, digits: 0, unit: "W" },
        { key: "rest", label: p("rest"), value: restBelowEnd(shown), digits: 0, unit: "°C" },
        { key: "lasting", label: p("lasting"), value: lasting, digits: 0, unit: "min" },
        { key: "amps", label: p("amps"), value: shown.amps, digits: 1, unit: "A" },
        { key: "heat", label: p("heat"), value: shown.amps * lost, digits: 0, unit: "W" },
        { key: "lost", label: p("lost"), value: lost, digits: 1, unit: "V" },
      ]}
    />
  );
}

/** What the cable bears for good as it is, and whether this device's current ever lets it come to rest. */
function Verdict({ setup, shown }: { setup: Setup; shown: CablereelFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values: Record<string, string>) => t(`experiments.cablereel.verdict.${key}`, values);
  const values = { now: tensOfWatts(shown.bears_w, locale), free: tensOfWatts(shown.bears_unrolled_w, locale) };
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium text-primary">{p(setup.layers > 0 ? "wound" : "unrolled", values)}</p>
      {restBelowEnd(shown) === null && <p>{p("no_rest", { watts: formatNumber(setup.watts, 0, locale) })}</p>}
    </div>
  );
}

/** The line under the drawing: before switching on, on the way, above 60 °C, at rest, or at 160 °C, where the model stops. */
function useStatus(setup: Setup, shown: CablereelFigures, run: Course, minute: number, row: readonly number[]): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values: Record<string, string>) => t(`experiments.cablereel.status.${key}`, values);
  if (minute <= 0) return p("start", { room: formatNumber(setup.room_c, 0, locale) });
  const ended = minute >= run.rows.length - 1;
  if (ended && run.short_s !== null) return p("short", { min: formatNumber(run.short_s / 60, 0, locale) });
  const hottest = Math.max(...row);
  const tooHot = hottest > LASTING_C;
  // Rounded up above the mark, so that "more than 60 °C" never stands beside 60.0.
  const hot = celsiusText(tooHot ? Math.ceil(hottest * 10) / 10 : hottest, locale);
  const min = formatNumber(Math.max(1, minute), 0, locale);
  const still = ended && shown.rest_c !== null && Math.abs(shown.rest_c - hottest) < 0.5;
  return p(`${still ? "rest" : "warm"}${tooHot ? "_hot" : ""}`, { min, hot });
}

function CablereelPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cablereel.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const [minute, setMinute] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = useMemo(() => figures(setup), [setup]);
  const run = useMemo(() => course(setup), [setup]);
  const end = run.rows.length - 1;

  useFrameLoop(running, (dt) => {
    const next = Math.min(end, minute + dt * MINUTES_A_SECOND);
    setMinute(next);
    if (next >= end) setRunning(false);
  });

  /** A new setting begins with a cable as cold as the air. */
  const set = (next: Setup) => {
    setRunning(false);
    setMinute(0);
    setSetup(next);
  };
  const go = (on: boolean) => {
    if (on && minute >= end) setMinute(0);
    setRunning(on);
  };

  // A check case's "Set it up": its device, its layers and its air, before switching on.
  useCheckSetting("cablereel", (setting) => {
    const at = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    set({ watts: at("watts"), layers: at("layers"), room_c: at("room_c") });
    return true;
  });

  const { row, lost } = momentOf(run, minute);
  const status = useStatus(setup, shown, run, minute, row);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={go} started={minute > 0 && minute < end} />
          <RestartButton onClick={() => setMinute(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl space-y-4`}>
          <figure className="space-y-2">
            <ReelView setup={setup} row={row} offM={shown.off_m} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <WarmChart run={run} minute={minute} row={row} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Verdict setup={setup} shown={shown} />
          <div className="space-y-4">
            <CablereelSliders setup={setup} onChange={(part) => set({ ...setup, ...part })} />
          </div>
          <CablereelTiles shown={shown} run={run} lost={lost} />
        </div>
      </div>
    </WidgetCard>
  );
}
