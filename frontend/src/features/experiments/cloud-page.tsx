import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FastForward, Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CloudComputed, CloudModel, CloudTrick } from "./cloud-sections";
import { FADE_S, SideView, TopView, scientific } from "./cloud-views";
import { CHECKS } from "./checks/cloud";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  MOST_EVENTS,
  alphaRatePerS,
  alphas,
  chamberOk,
  descentOk,
  figures,
  layer,
  muonRatePerS,
  muons,
  track,
  type Chamber,
  type CloudFigures,
  type Descent,
  type Event,
  type Track,
} from "./simulate/cloud";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { IconAction, RunPauseButton } from "./play-controls";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.cloud.play.status",
  widest: {
    counting: { n: "000", seconds: "00" },
  },
};

/** Everything the reader sets: the chamber (its plate), the muon's way down, time dilation on or off, the run's seed. */
interface Setup {
  chamber: Chamber;
  descent: Descent;
  dilated: boolean;
  seed: number;
}

/** The sliders' ranges: the plate, °C; where the muon is made, km; its energy at the ground, GeV; its loss, MeV/km. */
const PLATE = { lowest: -45, highest: -10 } as const;
const MADE_KM = { lowest: 1, highest: 20 } as const;
const ENERGY_GEV = { lowest: 0.2, highest: 20 } as const;
const LOSS = { lowest: 0, highest: 300 } as const;
/** Wikipedia's "generally colder than −26 °C", marked on the plate's slider. */
const WIKIPEDIA_PLATE_C = -26;
const MINUTE_S = 60;
/** The longest run: half an hour, so its draws stay within the engine's most events. */
const LONGEST_S = 1800;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** A slider's number as its field shows it: a case's 0.711 12… GeV ran past the field. */
const rounded = (v: number, digits: number) => Number(v.toFixed(digits));

/** How many events to draw so the run reaches `until`: a power of two above
 *  what the rate makes likely, kept while the clock runs. */
function drawn(rate: number, until: number): number {
  const likely = rate * (until + FADE_S) * 1.25 + 64;
  return Math.min(MOST_EVENTS, 2 ** Math.ceil(Math.log2(likely)));
}

/** How many of the sorted `events` have come by `t`. */
function countBy(events: readonly Event[], t: number): number {
  let lo = 0;
  let hi = events.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (events[mid].t_s <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** The run's muons and alphas, drawn again only when the setup changes or the clock needs more. */
function useStream(setup: Setup, clock: number) {
  const { chamber, descent, seed, dilated } = setup;
  const muonCount = drawn(muonRatePerS(chamber, descent, dilated), clock);
  const alphaCount = drawn(alphaRatePerS(chamber), clock);
  const muonList = useMemo(
    () => muons(chamber, descent, seed, muonCount, dilated),
    [chamber, descent, seed, muonCount, dilated],
  );
  const alphaList = useMemo(() => alphas(chamber, seed, alphaCount), [chamber, seed, alphaCount]);
  return { muonList, alphaList };
}

/** The tracks of the last moments, alphas first so the muons' thin lines lie on top. */
function shownTracks(setup: Setup, bounds: [number, number] | null, lists: Event[][], now: number): Track[] {
  return lists.flatMap((list) =>
    list
      .slice(countBy(list, now - FADE_S), countBy(list, now))
      .map((e) => track(setup.chamber, e, bounds))
      .filter((tr): tr is Track => tr !== null),
  );
}

function startOf(start: { chamber: Chamber; descent: Descent; seed: number }): Setup {
  return { chamber: start.chamber, descent: start.descent, dilated: true, seed: start.seed };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    chamber: chamberOk({
      ...current.chamber,
      plate_c: settingNumber(setting, "plate_c", current.chamber.plate_c),
      top_c: settingNumber(setting, "top_c", current.chamber.top_c),
    }),
    descent: descentOk({
      production_m: settingNumber(setting, "production_m", current.descent.production_m),
      ground_mev: settingNumber(setting, "ground_mev", current.descent.ground_mev),
      loss_mev_m: settingNumber(setting, "loss_mev_m", current.descent.loss_mev_m),
    }),
    dilated: true,
    seed: settingNumber(setting, "seed", current.seed),
  };
}

/**
 * The cloud chamber (`experiments.cloud`): muons and alphas drawn as they come
 * on the cold plate, the vapour's saturation beside it, the muon's descent
 * with and without time dilation, every number from the browser port
 * (`simulate/cloud.ts`, held to the engine by `simulate.test.ts`). No route:
 * the chamber comes with the defaults.
 */
export function CloudPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cloud ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="cloud"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cloud.at.chamber")}</p>
          <p>{t("experiments.cloud.at.tracks")}</p>
          <p>{t("experiments.cloud.at.muons")}</p>
        </>
      }
      whatHappens={<CloudModel />}
      computed={<CloudComputed />}
      sweetSpot={setup ? <CloudTrick descent={setup.descent} /> : null}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CloudPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The plate from above as the page starts, tracks coming and going, for the overview. */
export function CloudPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cloud;
  return start ? <CloudPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the count, against the expected; or why the chamber shows no muons. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: CloudFigures,
  count: { now: number; minuteAgo: number; clock: number },
  locale: string,
) {
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const s = (key: string, o: Record<string, string>) => t(`experiments.cloud.play.status.${key}`, o);
  if (shown.layer_high_m === 0) return s("blind", { threshold: n(setup.chamber.threshold, 1) });
  if (!setup.dilated) return s("without", { years: n(shown.years_between_without) });
  const expected = { mean: n(shown.per_minute), spread: n(shown.spread) };
  if (count.clock < MINUTE_S) return s("counting", { n: n(count.now), seconds: n(count.clock), ...expected });
  return s("minute", { n: n(count.now - count.minuteAgo), ...expected });
}

function CloudPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (preview && c > MINUTE_S ? 0 : Math.min(LONGEST_S, c + dt))));
  const bounds = useMemo(() => layer(setup.chamber), [setup.chamber]);
  const { muonList, alphaList } = useStream(setup, clock);
  const tracks = shownTracks(setup, bounds, [alphaList, muonList], clock);

  /** A new run, or time dilation switched: the run starts again from its first draw. The plate
   *  and the muon's way down change only what is seen and said, not when the muons come. */
  const restart = (next: Setup) => {
    onSetup?.(next);
    setClock(0);
  };

  // A check case's "Set it up": its chamber, its muon and its seed; the flux's a minute on.
  useCheckSetting("cloud", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    setClock(settingNumber(setting, "t_s", 0));
    return true;
  });

  const top = <TopView chamber={setup.chamber} tracks={tracks} now={clock} />;
  if (preview || !onSetup) return top;

  const shown = figures(setup.chamber, setup.descent);
  const count = { now: countBy(muonList, clock), minuteAgo: countBy(muonList, clock - MINUTE_S), clock };
  const p = (key: string) => t(`experiments.cloud.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => setClock((c) => Math.min(LONGEST_S, c + MINUTE_S))}>
            <FastForward className="size-4" aria-hidden />
            {p("minute")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("new_run")}
            variant="secondary"
            onClick={() => restart({ ...setup, seed: (setup.seed + 1) % 2 ** 32 })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("dilation")}
            labelPlacement="above"
            size="sm"
            value={setup.dilated ? "on" : "off"}
            onChange={(v: "on" | "off") => restart({ ...setup, dilated: v === "on" })}
            options={[
              { value: "on", label: p("dilation_on") },
              { value: "off", label: p("dilation_off") },
            ]}
          />
        </div>
        <div className={SIDE.views}>
          <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-start">
            <figure className="space-y-1">
              {top}
              <figcaption className="text-center text-caption text-muted">{p("top_caption")}</figcaption>
            </figure>
            <figure className="space-y-1">
              <SideView chamber={setup.chamber} bounds={bounds} tracks={tracks} now={clock} />
              <figcaption className="text-center text-caption text-muted">{p("side_caption")}</figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <CloudControls setup={setup} onSetup={onSetup} />
          <StatusLine room={ROOM}>{statusOf(t, setup, shown, count, locale)}</StatusLine>
          <CloudFiguresTiles shown={shown} count={count.now} clock={clock} locale={locale} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The plate's temperature and the muon's way down. */
function CloudControls({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.cloud.play.${key}`);
  const { chamber, descent } = setup;
  const withDescent = (change: Partial<Descent>) =>
    onSetup({ ...setup, descent: descentOk({ ...descent, ...change }) });
  return (
    <>
      <SliderField
        label={p("plate")}
        unit="°C"
        value={chamber.plate_c}
        min={PLATE.lowest}
        max={PLATE.highest}
        step={0.5}
        digits={1}
        marks={[WIKIPEDIA_PLATE_C]}
        hint={p("plate_hint")}
        onChange={(v) =>
          onSetup({ ...setup, chamber: chamberOk({ ...chamber, plate_c: clamp(v, PLATE.lowest, PLATE.highest) }) })
        }
      />
      <SliderField
        label={p("made")}
        unit="km"
        value={rounded(descent.production_m / 1000, 1)}
        min={MADE_KM.lowest}
        max={MADE_KM.highest}
        step={0.1}
        digits={1}
        marks={[15]}
        hint={p("made_hint")}
        onChange={(v) => withDescent({ production_m: clamp(v, MADE_KM.lowest, MADE_KM.highest) * 1000 })}
      />
      <SliderField
        label={p("energy")}
        unit="GeV"
        value={rounded(descent.ground_mev / 1000, 2)}
        min={ENERGY_GEV.lowest}
        max={ENERGY_GEV.highest}
        step={0.01}
        digits={2}
        log
        marks={[4]}
        hint={p("energy_hint")}
        onChange={(v) => withDescent({ ground_mev: clamp(v, ENERGY_GEV.lowest, ENERGY_GEV.highest) * 1000 })}
      />
      <SliderField
        label={p("loss")}
        unit="MeV/km"
        value={rounded(descent.loss_mev_m * 1000, 1)}
        min={LOSS.lowest}
        max={LOSS.highest}
        step={0.1}
        digits={1}
        hint={p("loss_hint")}
        onChange={(v) => withDescent({ loss_mev_m: clamp(v, LOSS.lowest, LOSS.highest) / 1000 })}
      />
    </>
  );
}

function CloudFiguresTiles({
  shown,
  count,
  clock,
  locale,
}: {
  shown: CloudFigures;
  count: number;
  clock: number;
  locale: string;
}) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.cloud.figures.${key}`);
  const layerCm = shown.layer_high_m > 0 ? (shown.layer_high_m - shown.layer_low_m) * 100 : null;
  return (
    <Figures
      tiles={[
        { key: "counted", label: f("counted"), value: count, digits: 0 },
        { key: "clock", label: f("clock"), value: clock, digits: 0, unit: "s" },
        {
          key: "expected",
          label: f("expected"),
          value: shown.per_minute,
          digits: 0,
          note: `± ${formatNumber(shown.spread, 0, locale)}`,
        },
        { key: "alphas", label: f("alphas"), value: shown.alphas_per_minute, digits: 1 },
        { key: "layer", label: f("layer"), value: layerCm, digits: 1, unit: "cm" },
        { key: "peak", label: f("peak"), value: shown.peak_saturation, digits: 2 },
        { key: "survival", label: f("survival"), value: shown.flight.survival * 100, digits: 0, unit: "%" },
        { key: "dilation", label: f("dilation"), value: shown.flight.dilation, digits: 1, unit: "×" },
        {
          key: "years",
          label: f("years"),
          value: shown.years_between_without,
          digits: 0,
          unit: f("years_unit"),
          note: t("experiments.cloud.figures.without_note", {
            share: scientific(shown.flight.survival_without, locale),
          }),
        },
        { key: "decay", label: f("decay"), value: shown.decay_length_m / 1000, digits: 1, unit: "km" },
      ]}
    />
  );
}
