import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useClicks } from "@/shared/lib/use-clicks";
import type { GeigerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/geiger";
import { ExhibitFrame } from "./exhibit-frame";
import { GeigerComputed, GeigerModel, GeigerTrick } from "./geiger-sections";
import { GapChart, TapeView } from "./geiger-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CLASS,
  FASTEST_S,
  LONGEST_DEAD_MS,
  MINUTE_S,
  SLOWEST_S,
  evenly,
  figures,
  minute,
  soFar,
  type Counter,
  type GeigerFigures,
  type SoFar,
} from "./simulate/geiger";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Whether the clicks come as the counter gives them, or as many at equal gaps. */
type Order = "chance" | "even";

/** The preview: a loop starts so long into the minute, s, and rests so long at its end. */
const PREVIEW = { from: 40, rest: 3 } as const;
/** A click's pitch, Hz: a dry tick. */
const CLICK_HZ = 1800;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/**
 * The clicks of a Geiger counter (`experiments.geiger`): a minute of particles that know nothing of each
 * other, from the browser port (`simulate/geiger.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function GeigerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.geiger as GeigerRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="geiger"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.geiger.at.counter")}</p>
          <p>{t("experiments.geiger.at.page")}</p>
        </>
      }
      whatHappens={<GeigerModel />}
      computed={<GeigerComputed />}
      sweetSpot={<GeigerTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GeigerPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The minute filling with clicks, again and again, for the overview. */
export function GeigerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.geiger as GeigerRequest | undefined;
  return start ? <GeigerPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function GeigerSliders({ counter, onChange }: { counter: Counter; onChange: (next: Partial<Counter>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.geiger.play.${key}`);
  return (
    <>
      <SliderField
        label={p("rate")}
        unit="1/s"
        value={counter.rate_s}
        min={SLOWEST_S}
        max={FASTEST_S}
        step={0.1}
        digits={counter.rate_s < 1 ? 2 : 1}
        log
        hint={p("rate_hint")}
        onChange={(v) => onChange({ rate_s: clamp(v, SLOWEST_S, FASTEST_S) })}
      />
      <SliderField
        label={p("dead")}
        unit="ms"
        value={counter.dead_ms}
        min={0}
        max={LONGEST_DEAD_MS}
        step={5}
        digits={0}
        hint={p("dead_hint")}
        onChange={(v) => onChange({ dead_ms: clamp(v, 0, LONGEST_DEAD_MS) })}
      />
    </>
  );
}

function GeigerTiles({ shown, seen }: { shown: GeigerFigures; seen: SoFar }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.geiger.play.${key}`, o);
  const { counts } = seen;
  const gaps = sum(counts);
  const percent = (part: number[]) => (gaps === 0 ? null : (100 * sum(part)) / gaps);
  const chance = (share: number) => p("chance_note", { percent: formatNumber(100 * share, 0, locale) });
  return (
    <Figures
      tiles={[
        {
          key: "short",
          label: p("short"),
          value: percent(counts.slice(0, 0.5 / CLASS)),
          digits: 0,
          unit: "%",
          note: chance(shown.short_share),
        },
        {
          key: "long",
          label: p("long"),
          value: percent(counts.slice(2 / CLASS)),
          digits: 0,
          unit: "%",
          note: chance(shown.long_share),
        },
        { key: "longest", label: p("longest"), value: seen.longest_s, digits: 1, unit: "s" },
        {
          key: "shortest",
          label: p("shortest"),
          value: seen.shortest_s === null ? null : 1000 * seen.shortest_s,
          digits: 1,
          unit: "ms",
        },
        { key: "lost", label: p("lost"), value: 100 * shown.lost_share, digits: 0, unit: "%" },
        { key: "percent", label: p("percent"), value: shown.one_per_cent_s / 60, digits: 0, unit: "min" },
      ]}
    />
  );
}

/** What the reader is told about the minute so far. */
function useStatus(order: Order, clock: number, seen: SoFar, shown: GeigerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o: Record<string, string>) => t(`experiments.geiger.play.status.${key}`, o);
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const time = n(clock);
  if (seen.longest_s === null) return s("wait", { time });
  if (order === "even") return s("even", { n: n(seen.clicks), time, gap: n(shown.mean_gap_s, 2) });
  const values = { n: n(seen.clicks), time, longest: n(seen.longest_s, 1), gap: n(shown.mean_gap_s, 2) };
  const told =
    clock < MINUTE_S
      ? s("running", values)
      : s("minute", { ...values, mean: n(shown.a_minute), scatter: n(shown.scatter) });
  return seen.lost === 0 ? told : `${told} ${s("blind", { lost: n(seen.lost) })}`;
}

function GeigerPlay({ start, preview = false, paused = false }: { start: GeigerRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [counter, setCounter] = useState<Counter>({ rate_s: start.rate_s, dead_ms: start.dead_ms });
  const [seed, setSeed] = useState(start.seed);
  const [order, setOrder] = useState<Order>("chance");
  const [clock, setClock] = useState<number>(preview ? PREVIEW.from : 0);
  const [soundOn, setSound] = useState(false);
  const { available, click } = useClicks(soundOn);
  const run = useMemo(() => (order === "even" ? evenly(counter) : minute(counter, seed)), [order, counter, seed]);
  const now = Math.min(clock, MINUTE_S);
  const done = clock >= MINUTE_S;

  useFrameLoop(running && (preview || !done), (dt) => {
    const next = clock + dt;
    if (preview) return setClock(next > MINUTE_S + PREVIEW.rest ? PREVIEW.from : next);
    if (run.clicks.some((at) => at > clock && at <= next)) click(1, CLICK_HZ);
    setClock(Math.min(MINUTE_S, next));
  });

  // A check case's "Set it up": the rate and the dead time, the whole minute counted.
  useCheckSetting("geiger", (setting) => {
    if (preview) return false;
    setCounter({
      rate_s: settingNumber(setting, "rate_s", counter.rate_s),
      dead_ms: settingNumber(setting, "dead_ms", counter.dead_ms),
    });
    setOrder("chance");
    setRunning(false);
    setClock(MINUTE_S);
    return true;
  });

  const shown = figures(counter);
  const seen = soFar(run, now, counter);
  const status = useStatus(order, now, seen, shown);
  const scene = <TapeView run={run} counter={counter} seen={seen} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.geiger.play.${key}`);
  /** Run at the minute's end starts it anew. */
  const runOn = (on: boolean) => {
    if (on && done) setClock(0);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} onRunningChange={runOn} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" onClick={() => setClock(MINUTE_S)}>
            {p("whole")}
          </Button>
          <IconAction
            icon={Dices}
            label={p("again")}
            variant="secondary"
            onClick={() => {
              setSeed((s) => (s + 1) % 2 ** 32);
              setOrder("chance");
            }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("order")}
            labelPlacement="above"
            size="sm"
            value={order}
            onChange={(v: Order) => setOrder(v)}
            options={[
              { value: "chance", label: p("order_chance") },
              { value: "even", label: p("order_even") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <GapChart counts={seen.counts} counter={counter} meanGapS={shown.mean_gap_s} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.geiger.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <GeigerSliders counter={counter} onChange={(next) => setCounter({ ...counter, ...next })} />
          <SoundSwitch checked={soundOn} onChange={setSound} available={available} hint={p("sound_hint")} />
          <GeigerTiles shown={shown} seen={seen} />
        </div>
      </div>
    </WidgetCard>
  );
}
