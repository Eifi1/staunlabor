import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ApplauseRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { ApplauseComputed, ApplauseModel, ApplauseTrick } from "./applause-sections";
import { useApplause } from "./applause-sound";
import { HallView, NoiseChart } from "./applause-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/applause";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  begin,
  figures,
  HEED_HZ,
  RATE_HZ,
  SPREAD_PCT,
  STEP_S,
  type ApplauseFigures,
  type Hall,
  type Mode,
  type Run,
} from "./simulate/applause";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to, so that its line breaks stay. */
const NUMBERS = { order: "00", pace: "0.0", settles: "00" } as const;
const ROOM: Room = {
  at: "experiments.applause.play.status",
  widest: { beat: NUMBERS, some: NUMBERS, soon: NUMBERS, fading: NUMBERS, scattered: NUMBERS },
};

/** How many clappers the reader can choose. */
const COUNTS = [70, 300, 1000] as const;
/** From this agreement on the hall claps in time; under the other nothing of a beat is heard. */
const BEAT = 0.5;
const NOTHING = 0.2;
/** The preview starts here, in steps: six seconds in, as all go over to half the pace. */
const PREVIEW_FROM = 300;
const SEEDS = 2 ** 32;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const hallOf = ({ count, rate_hz, spread_pct, heed_hz, mode }: ApplauseRequest): Hall => ({
  count,
  rate_hz,
  spread_pct,
  heed_hz,
  mode,
});

/**
 * Applause that finds one beat (`experiments.applause`): a thousand clappers, each at a pace of her own, heed one
 * another; at half the pace a beat comes about by itself, and is lost as they hurry. From the browser port
 * (`simulate/applause.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ApplausePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.applause as ApplauseRequest | undefined) ?? null;
  const [chosen, setHall] = useState<Hall | null>(null);
  const hall = chosen ?? (start && hallOf(start));
  return (
    <ExhibitFrame
      exhibit="applause"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.applause.at.hall")}</p>
          <p>{t("experiments.applause.at.play")}</p>
        </>
      }
      whatHappens={<ApplauseModel />}
      computed={<ApplauseComputed />}
      sweetSpot={hall && <ApplauseTrick hall={hall} />}
    >
      {defaults.isPending || !start || !hall ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ApplausePlay hall={hall} onHall={setHall} firstSeed={start.seed} />
      )}
    </ExhibitFrame>
  );
}

/** The page's thousand as they find their beat, for the overview. */
export function ApplausePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.applause as ApplauseRequest | undefined;
  return start ? (
    <ApplausePlay hall={hallOf(start)} firstSeed={start.seed} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** Which sentence says what is heard: whether there is a beat, and whether one can last at this pace. */
function statusKey(hall: Hall, run: Run, shown: ApplauseFigures): string {
  if (hall.heed_hz === 0) return "alone";
  if (run.steps * STEP_S < 1) return "start";
  if (shown.order >= BEAT) return "beat";
  const lasts = shown.settles > 0;
  if (shown.order >= NOTHING) return lasts ? "some" : "fading";
  return lasts ? "soon" : "scattered";
}

/** The pace, its spread and the heed, what is heard and the figures, in the column beside the views. */
function ApplauseControls({
  hall,
  onHall,
  run,
  running,
}: {
  hall: Hall;
  onHall: (next: Hall) => void;
  run: Run;
  running: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [sound, setSound] = useState(false);
  const clapping = run.claps.slice(-2).reduce((many, now) => many + now, 0) / hall.count;
  const { available } = useApplause(sound, running ? Math.min(1, clapping) : 0);
  const p = (key: string) => t(`experiments.applause.play.${key}`);
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const shown = figures(run, hall);
  return (
    <>
      <SliderField
        label={p("heed")}
        unit="1/s"
        value={hall.heed_hz}
        min={HEED_HZ[0]}
        max={HEED_HZ[1]}
        step={0.01}
        digits={2}
        hint={p("heed_hint")}
        onChange={(v) => onHall({ ...hall, heed_hz: Math.round(100 * clamp(v, ...HEED_HZ)) / 100 })}
      />
      <SliderField
        label={p("spread")}
        unit="%"
        value={hall.spread_pct}
        min={SPREAD_PCT[0]}
        max={SPREAD_PCT[1]}
        step={0.5}
        digits={1}
        hint={p("spread_hint")}
        onChange={(v) => onHall({ ...hall, spread_pct: Math.round(10 * clamp(v, ...SPREAD_PCT)) / 10 })}
      />
      <SliderField
        label={p("rate")}
        unit="1/s"
        value={hall.rate_hz}
        min={RATE_HZ[0]}
        max={RATE_HZ[1]}
        step={0.1}
        digits={1}
        hint={p("rate_hint")}
        onChange={(v) => onHall({ ...hall, rate_hz: Math.round(10 * clamp(v, ...RATE_HZ)) / 10 })}
      />
      <SoundSwitch checked={sound} onChange={setSound} available={available} hint={p("sound_hint")} />
      <StatusLine room={ROOM}>
        {t(`experiments.applause.play.status.${statusKey(hall, run, shown)}`, {
          order: n(100 * shown.order),
          pace: n(shown.pace_hz, 1),
          settles: n(100 * shown.settles),
        })}
      </StatusLine>
      <Figures
        tiles={[
          { key: "order", label: p("order_tile"), value: 100 * shown.order, digits: 0, unit: "%" },
          { key: "claps", label: p("claps_tile"), value: shown.claps_hz, digits: 1 },
          { key: "spread", label: p("spread_tile"), value: shown.spread_hz, digits: 2, unit: "1/s" },
          { key: "limit", label: p("limit_tile"), value: shown.limit_hz, digits: 2, unit: "1/s" },
        ]}
      />
    </>
  );
}

/** The run and the part of a step that the last frame left over. */
interface Clock {
  run: Run;
  left: number;
}

function ApplausePlay({
  hall,
  onHall,
  firstSeed,
  preview = false,
  paused = false,
}: { hall: Hall; onHall?: (next: Hall) => void; firstSeed: number } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [seed, setSeed] = useState(firstSeed);
  const [kept, setClock] = useState<Clock>(() => {
    const first = begin(hall.count, firstSeed);
    return { run: preview ? advance(first, hall, PREVIEW_FROM) : first, left: 0 };
  });
  // Another number of clappers is another hall: it starts anew, whatever a frame on its way still sets.
  const clockOf = (clock: Clock) =>
    clock.run.angles.length === hall.count ? clock : { run: begin(hall.count, seed), left: 0 };
  const { run } = clockOf(kept);

  useFrameLoop(running, (dt) =>
    setClock((before) => {
      const clock = clockOf(before);
      const due = clock.left + dt;
      const steps = Math.floor(due / STEP_S);
      return { run: advance(clock.run, hall, steps), left: due - steps * STEP_S };
    }),
  );

  const restart = (count: number, from: number) => {
    setSeed(from);
    setClock({ run: begin(count, from), left: 0 });
  };

  // A check case's "Set it up": its hall from its own draw's start.
  useCheckSetting("applause", (setting) => {
    if (preview || !onHall) return false;
    const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
    const count = n("count", hall.count);
    onHall({
      count,
      rate_hz: n("rate_hz", hall.rate_hz),
      spread_pct: n("spread_pct", hall.spread_pct),
      heed_hz: n("heed_hz", hall.heed_hz),
      mode: setting.mode === "fast" ? "fast" : "half",
    });
    restart(count, n("seed", firstSeed));
    return true;
  });

  const scene = <HallView run={run} />;
  if (preview || !onHall) return scene;

  const p = (key: string) => t(`experiments.applause.play.${key}`);
  const choose = (count: number) => {
    onHall({ ...hall, count });
    restart(count, seed);
  };
  const pace = (mode: Mode) => {
    onHall({ ...hall, mode });
    // The evening is a course of its own: it begins with the fast clapping.
    if (mode === "evening") restart(hall.count, seed);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={run.steps > 0} />
          <RestartButton onClick={() => restart(hall.count, seed)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("again")}
            onClick={() => restart(hall.count, (seed + 1) % SEEDS)}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <ToggleGroup
            label={p("mode")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={hall.mode}
            onChange={pace}
            options={(["evening", "fast", "half"] as const).map((mode) => ({ value: mode, label: p(`modes.${mode}`) }))}
          />
          <ToggleGroup
            label={p("count")}
            labelPlacement="above"
            size="sm"
            value={String(hall.count)}
            onChange={(v: string) => choose(Number(v))}
            options={COUNTS.map((many) => ({ value: String(many), label: formatNumber(many, 0, locale) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <NoiseChart run={run} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.applause.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ApplauseControls hall={hall} onHall={onHall} run={run} running={running} />
        </div>
      </div>
    </WidgetCard>
  );
}
