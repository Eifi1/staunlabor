import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SamplingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sampling";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SamplingComputed, SamplingModel, SamplingTrick } from "./sampling-sections";
import { useSampler } from "./sampling-sound";
import { FoldChart, SceneView } from "./sampling-views";
import {
  BITS,
  CD_HZ,
  figures,
  PHONE_HZ,
  RATES_HZ,
  TONES_HZ,
  type SamplingFigures,
  type Setup,
} from "./simulate/sampling";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.sampling.play.status",
  widest: {
    alias: { tone: "00'000", back: "0'000" },
    same: { tone: "0'000", back: "0'000" },
  },
};

/** How fast the tone climbs while the page runs, Hz a second, and the steps it climbs in, which leave whole hertz. */
const CLIMB_HZ_S = 1000;
const CLIMB_STEP_HZ = 10;
/** Where the preview's climb begins, so that its first seconds show a tone coming back lower. */
const PREVIEW_HZ = 6000;

/** A whole number inside a slider's track, whatever was typed. */
const within = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, Math.round(v)));

/** The tone after a climb of `far` Hz, from the lowest again once it is past the highest. */
function climbed(from: number, far: number): number {
  const [low, high] = TONES_HZ;
  const steps = Math.round((low + ((from - low + far) % (high - low))) / CLIMB_STEP_HZ);
  return within(steps * CLIMB_STEP_HZ, TONES_HZ);
}

/**
 * How often must one listen? (`experiments.sampling`): a tone listened to at even
 * intervals, written as numbers and made again from them, from the browser
 * port (`simulate/sampling.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function SamplingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.sampling as SamplingRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="sampling"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sampling.at.numbers")}</p>
          <p>{t("experiments.sampling.at.page")}</p>
        </>
      }
      whatHappens={<SamplingModel />}
      computed={<SamplingComputed />}
      sweetSpot={<SamplingTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SamplingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A climbing tone that comes back falling, for the overview. */
export function SamplingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sampling as SamplingRequest | undefined;
  return start ? (
    <SamplingPlay start={{ ...start, tone_hz: PREVIEW_HZ }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: what comes back and why, then how far the rounding lies below it. */
function useStatus(setup: Setup, shown: SamplingFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.sampling.play.status.${key}`, values);
  const heard = s(shown.kind, {
    tone: formatNumber(setup.tone_hz, 0, locale),
    back: formatNumber(shown.returned_hz, 0, locale),
  });
  if (shown.error_db === null) return heard;
  // An odd multiple of half the rate comes back only because its samples meet the crests, as at the edge itself.
  const quarter = shown.kind === "alias" && shown.returned_hz === shown.limit_hz ? ` ${s("quarter")}` : "";
  return `${heard}${quarter} ${s("rounding", { db: formatNumber(shown.error_db, 0, locale) })}`;
}

interface Controls {
  setup: Setup;
  onChange: (next: Setup) => void;
  shown: SamplingFigures;
}

/** The tone, how often it is listened to and how finely it is written, what comes back and the figures. */
function SamplingControls({ setup, onChange, shown }: Controls) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sampling.play.${key}`);
  const status = useStatus(setup, shown);
  return (
    <>
      <SliderField
        label={p("tone")}
        unit="Hz"
        value={setup.tone_hz}
        min={TONES_HZ[0]}
        max={TONES_HZ[1]}
        step={50}
        digits={0}
        marks={[shown.limit_hz].filter((hz) => hz <= TONES_HZ[1])}
        hint={p("tone_hint")}
        onChange={(v) => onChange({ ...setup, tone_hz: within(v, TONES_HZ) })}
      />
      <SliderField
        label={p("rate")}
        unit="/s"
        value={setup.rate_hz}
        min={RATES_HZ[0]}
        max={RATES_HZ[1]}
        step={100}
        digits={0}
        marks={[PHONE_HZ, CD_HZ]}
        hint={p("rate_hint")}
        onChange={(v) => onChange({ ...setup, rate_hz: within(v, RATES_HZ) })}
      />
      <SliderField
        label={p("bits")}
        unit="bit"
        value={setup.bits}
        min={BITS[0]}
        max={BITS[1]}
        step={1}
        digits={0}
        marks={[8]}
        hint={p("bits_hint")}
        onChange={(v) => onChange({ ...setup, bits: within(v, BITS) })}
      />
      <Switch
        label={p("filter")}
        description={p("filter_hint")}
        checked={setup.filtered}
        onCheckedChange={(filtered: boolean) => onChange({ ...setup, filtered })}
      />
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures
        tiles={[
          {
            key: "back",
            label: p("back"),
            value: shown.error_db === null ? null : shown.returned_hz,
            digits: 0,
            unit: "Hz",
          },
          { key: "limit", label: p("limit"), value: shown.limit_hz, digits: 0, unit: "Hz" },
          { key: "per_cycle", label: p("per_cycle"), value: shown.per_cycle, digits: 2 },
          { key: "levels", label: p("levels"), value: shown.levels, digits: 0 },
          { key: "error", label: p("error"), value: shown.error_db, digits: 1, unit: "dB" },
          { key: "bits_s", label: p("bits_s"), value: shown.bits_s, digits: 0, unit: "bit/s" },
        ]}
      />
    </>
  );
}

function SamplingPlay({ start, preview = false, paused = false }: { start: SamplingRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [chosen, setChosen] = useState<Setup>(start);
  // How far the tone has climbed since it was last set, Hz: kept apart, so that short frames are not rounded away.
  const [climb, setClimb] = useState(0);
  const [on, setOn] = useState(false);
  const { available, play, follow, stop } = useSampler(on);
  const setup = useMemo(
    () => (climb === 0 ? chosen : { ...chosen, tone_hz: climbed(chosen.tone_hz, climb) }),
    [chosen, climb],
  );
  const shown = useMemo(() => figures(setup), [setup]);

  useFrameLoop(running, (dt) => setClimb((far) => far + dt * CLIMB_HZ_S));

  // While the tone climbs, what comes back is heard climbing and falling; naught hertz is silence.
  const heard = running && on && !preview ? shown.returned_hz : null;
  useEffect(() => {
    if (heard !== null) follow(heard);
  }, [heard, follow]);

  const halt = () => {
    setRunning(false);
    stop();
  };
  const change = (next: Setup) => {
    halt();
    setClimb(0);
    setChosen(next);
  };
  const run = (next: boolean) => {
    stop();
    setRunning(next);
  };
  const listen = (from: "tone" | "numbers") => {
    halt();
    play(setup, from);
  };

  // A check case's "Set it up": its tone, how often and how finely; the filter off.
  useCheckSetting("sampling", (setting) => {
    if (preview) return false;
    change({
      tone_hz: within(settingNumber(setting, "tone_hz", setup.tone_hz), TONES_HZ),
      rate_hz: within(settingNumber(setting, "rate_hz", setup.rate_hz), RATES_HZ),
      bits: within(settingNumber(setting, "bits", setup.bits), BITS),
      filtered: false,
    });
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.sampling.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={climb > 0} />
          <Button variant="secondary" size="sm" disabled={!on} onClick={() => listen("tone")}>
            {p("hear_tone")}
          </Button>
          <Button variant="secondary" size="sm" disabled={!on} onClick={() => listen("numbers")}>
            {p("hear_back")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <SoundSwitch checked={on} onChange={setOn} available={available} hint={p("sound_hint")} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <FoldChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.sampling.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SamplingControls setup={setup} onChange={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
