import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BlinkersRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BlinkersComputed, BlinkersModel, BlinkersTrick } from "./blinkers-sections";
import { SceneView, TimeChart } from "./blinkers-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/blinkers";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CLOCK_S,
  figures,
  LATE_S,
  moment,
  PERIOD_S,
  type BlinkersFigures,
  type Moment,
  type Pair,
} from "./simulate/blinkers";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Up to a tenth of a round apart the page calls the two together, from four tenths on by turns. */
const TOGETHER = 0.1;
const OPPOSITE = 0.4;
/** With less than this from one meeting to the next, s, the words would change faster than they are read while the clock runs. */
const QUICK_S = 3;
/** The preview goes round after five meetings of the page's pair. */
const PREVIEW_S = 36;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/**
 * Two indicators in step (`experiments.blinkers`): two cars wait side by side, their indicators flashing at slightly different
 * rates, from the browser port (`simulate/blinkers.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults. Nothing flashes until the reader starts it, and neither lamp more than twice a second, by turns four times together.
 */
export function BlinkersPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.blinkers as BlinkersRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="blinkers"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.blinkers.at.cars")}</p>
          <p>{t("experiments.blinkers.at.you")}</p>
          <p>{t("experiments.blinkers.at.flashing")}</p>
        </>
      }
      whatHappens={<BlinkersModel />}
      computed={<BlinkersComputed />}
      sweetSpot={<BlinkersTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BlinkersPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two cars, flashing on and on, for the overview. */
export function BlinkersPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.blinkers as BlinkersRequest | undefined;
  return start ? <BlinkersPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how the two flash now, and how often they come together. */
function useStatus(shown: BlinkersFigures, now: Moment, running: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.blinkers.play.status.${key}`, values);
  const between = shown.meet_s === null ? "shifted" : now.parting ? "parting" : "closing";
  const still = now.apart <= TOGETHER ? "together" : now.apart >= OPPOSITE ? "opposite" : between;
  const state = running && shown.meet_s !== null && shown.meet_s < QUICK_S ? "quick" : still;
  const every = shown.meet_s === null ? s("equal") : s("every", { seconds: formatNumber(shown.meet_s, 1, locale) });
  return `${s(state)} ${every}`;
}

function BlinkersSliders({ pair, onPair }: { pair: Pair; onPair: (next: Pair) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.blinkers.play.${key}`);
  return (
    <>
      <SliderField
        label={p("first")}
        unit="s"
        value={pair.first_s}
        min={PERIOD_S[0]}
        max={PERIOD_S[1]}
        step={0.01}
        digits={2}
        hint={p("first_hint")}
        onChange={(v) => onPair({ ...pair, first_s: clamp(v, PERIOD_S) })}
      />
      <SliderField
        label={p("second")}
        unit="s"
        value={pair.second_s}
        min={PERIOD_S[0]}
        max={PERIOD_S[1]}
        step={0.01}
        digits={2}
        hint={p("second_hint")}
        onChange={(v) => onPair({ ...pair, second_s: clamp(v, PERIOD_S) })}
      />
      <SliderField
        label={p("late")}
        unit="s"
        value={pair.late_s}
        min={LATE_S[0]}
        max={LATE_S[1]}
        step={0.01}
        digits={2}
        hint={p("late_hint")}
        onChange={(v) => onPair({ ...pair, late_s: clamp(v, LATE_S) })}
      />
    </>
  );
}

function BlinkersTiles({ shown }: { shown: BlinkersFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.blinkers.play.${key}`);
  const never = shown.meet_s === null ? p("never_note") : undefined;
  return (
    <Figures
      title={p("tiles")}
      tiles={[
        { key: "meet", label: p("meet_tile"), value: shown.meet_s, digits: 1, unit: "s", note: never },
        { key: "gain", label: p("gain_tile"), value: shown.gain_ms, digits: 0, unit: "ms", note: p("gain_note") },
        {
          key: "first_flashes",
          label: p("first_flashes_tile"),
          value: shown.first_flashes,
          digits: 1,
          note: never ?? p("flashes_note"),
        },
        {
          key: "second_flashes",
          label: p("second_flashes_tile"),
          value: shown.second_flashes,
          digits: 1,
          note: never ?? p("flashes_note"),
        },
        { key: "first_rate", label: p("first_rate_tile"), value: shown.first_per_min, digits: 0, unit: "1/min" },
        { key: "second_rate", label: p("second_rate_tile"), value: shown.second_per_min, digits: 0, unit: "1/min" },
      ]}
    />
  );
}

function BlinkersPlay({ start, preview = false, paused = false }: { start: BlinkersRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [pair, setPair] = useState<Pair>(start);
  const [at, setAt] = useState(0);
  const shown = useMemo(() => figures(pair), [pair]);
  const now = moment(pair, at);
  const status = useStatus(shown, now, running);
  const done = at >= CLOCK_S[1];

  useFrameLoop(running, (dt) => {
    const next = at + dt;
    if (preview) setAt(next % PREVIEW_S);
    else if (next < CLOCK_S[1]) setAt(next);
    else {
      setAt(CLOCK_S[1]);
      setRunning(false);
    }
  });
  const go = (on: boolean) => {
    if (on && done) setAt(0);
    setRunning(on);
  };

  useCheckSetting("blinkers", (setting) => {
    if (preview) return false;
    const n = (key: keyof Pair) => settingNumber(setting, key, pair[key]);
    setRunning(false);
    setPair({ first_s: n("first_s"), second_s: n("second_s"), late_s: n("late_s") });
    setAt(settingNumber(setting, "at_s", 0));
    return true;
  });

  const scene = <SceneView shown={now} at={at} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.blinkers.${key}`);
  const next = shown.meetings_s.find((meeting) => meeting > at + 1e-6);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={at > 0 && !done} onRunningChange={go} />
          <RestartButton onClick={() => setAt(0)} onRunningChange={setRunning} />
          <Button
            size="sm"
            disabled={next === undefined}
            onClick={() => {
              setRunning(false);
              if (next !== undefined) setAt(clamp(next, CLOCK_S));
            }}
          >
            {p("play.next")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TimeChart pair={pair} meetings={shown.meetings_s} at={at} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* A reader who types a moment is not overtaken by the clock. */}
          <div onFocus={() => setRunning(false)}>
            <SliderField
              label={p("play.at")}
              unit="s"
              value={at}
              min={CLOCK_S[0]}
              max={CLOCK_S[1]}
              step={0.01}
              digits={2}
              hint={p("play.at_hint")}
              onChange={(v) => {
                setRunning(false);
                setAt(clamp(v, CLOCK_S));
              }}
            />
          </div>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <BlinkersSliders pair={pair} onPair={setPair} />
          <BlinkersTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
