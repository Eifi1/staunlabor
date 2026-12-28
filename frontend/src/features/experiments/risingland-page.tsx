import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { RisinglandRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/risingland";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { RisinglandComputed, RisinglandModel, RisinglandTrick } from "./risingland-sections";
import { CoastView, RiseChart } from "./risingland-views";
import { DECAY, figures, RATE, YEARS, type ReboundFigures, type Setup } from "./simulate/risingland";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** So many years pass in a second: ten seconds from the ice's end to today. */
const YEARS_A_SECOND = 1050;
/** Today's rise at three of SMHI's stations, mm a year: Skagsudde, Stockholm, Kungsholmsfort. */
const PLACES = { coast: 8, stockholm: 3.8, south: 0.1 } as const;
type Place = keyof typeof PLACES;
const PLACE_NAMES: readonly Place[] = ["coast", "stockholm", "south"];
/** The widest numbers of the sentences that run with the clock. */
const ROOM: Room = {
  at: "experiments.risingland.play.status",
  widest: {
    past: { years: "00\u00a0000", rate: "00.0", height: "000" },
    flooding: { years: "00\u00a0000", rate: "00.0", sea: "00.0", height: "0.0" },
    flooding_over: { years: "00\u00a0000", rate: "00.0", sea: "00.0", height: "0.0" },
    future: { years: "00\u00a0000", height: "0.0", rate: "0.0", left: "00.0" },
  },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { years: n("years"), rate: n("rate"), decay: n("decay") };
}

/**
 * Sweden still rising (`experiments.risingland`): the land coming up out of the sea since the ice went, from the browser port
 * (`simulate/risingland.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function RisinglandPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.risingland as RisinglandRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="risingland"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.risingland.at.coast")}</p>
          <p>{t("experiments.risingland.at.page")}</p>
        </>
      }
      whatHappens={<RisinglandModel />}
      computed={<RisinglandComputed />}
      sweetSpot={<RisinglandTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RisinglandPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The hill comes up to where it is today, again and again, for the overview. */
export function RisinglandPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.risingland as RisinglandRequest | undefined;
  return start ? <RisinglandPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** The year as the page shows it: to ten years. */
const shownYears = (years: number) => Math.round(Math.abs(years) / 10) * 10;

/** Which of the page's sentences fits the year. */
function phaseOf(years: number, now: ReboundFigures): string {
  if (years === YEARS[0]) return "ice_gone";
  if (shownYears(years) === 0) return "today";
  if (years > 0) return "future";
  // Only where the sea rises faster than the land does an old shore lie under today's sea.
  if (now.sea_mm_a > now.rise_mm_a) return now.shore_m < 0 ? "flooding" : "flooding_over";
  return "past";
}

/** What the land does just now, and where this year's shore stands today. */
function useStatus(setup: Setup, now: ReboundFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  /** Metres, with a tenth where there are few. */
  const m = (value: number) => n(Math.abs(value), Math.abs(value) < 9.95 ? 1 : 0);
  const phase = phaseOf(setup.years, now);
  const words: Record<string, string> = {
    years: n(shownYears(setup.years), 0),
    rate: n(now.rise_mm_a, 1),
    sea: n(now.sea_mm_a, 1),
    height: m(phase === "future" || phase === "ice_gone" ? now.land_m : now.shore_m),
    left: n(now.left_m, 1),
  };
  return t(`experiments.risingland.play.status.${phase}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** The year, today's rise and the decay time. */
function Controls({
  setup,
  onYear,
  onHold,
  onChange,
}: {
  setup: Setup;
  onYear: (years: number) => void;
  onHold: () => void;
  onChange: Change;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.risingland.play.${key}`);
  return (
    <>
      {/* The clock stands as soon as the reader is in its field, or the next frame would overwrite what is typed. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("years")}
          unit={p("years_unit")}
          value={setup.years}
          min={YEARS[0]}
          max={YEARS[1]}
          step={100}
          digits={0}
          marks={[0]}
          hint={p("years_hint")}
          readoutClassName="w-44"
          onChange={(v) => onYear(clamp(v, YEARS))}
        />
      </div>
      <SliderField
        label={p("rate")}
        unit={p("rate_unit")}
        value={setup.rate}
        min={RATE[0]}
        max={RATE[1]}
        step={0.1}
        digits={1}
        hint={p("rate_hint")}
        readoutClassName="w-44"
        onChange={(v) => onChange({ rate: clamp(v, RATE) })}
      />
      <SliderField
        label={p("decay")}
        unit={p("years_unit")}
        value={setup.decay}
        min={DECAY[0]}
        max={DECAY[1]}
        step={50}
        digits={0}
        marks={[4200, 4900]}
        hint={p("decay_hint")}
        readoutClassName="w-44"
        onChange={(v) => onChange({ decay: clamp(v, DECAY) })}
      />
    </>
  );
}

/** The land's pace and what is left, the oldest shore and the sea, the halving and the mantle. */
function RisinglandTiles({ now }: { now: ReboundFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.risingland.play.${key}`);
  const tile = (key: string, value: number, digits: number, unit: string): Tile => ({
    key,
    label: p(`tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("rise", now.rise_mm_a, 1, p("rate_unit")),
        tile("left", now.left_m, 1, "m"),
        tile("oldest", now.oldest_m, 0, "m"),
        tile("sea", now.sea_m, 1, "m"),
        tile("half", now.half_years, 0, p("years_unit")),
        tile("viscosity", now.viscosity_pa_s / 1e21, 2, "10²¹\u00a0Pa·s"),
      ]}
    />
  );
}

function RisinglandPlay({ start, preview = false, paused = false }: { start: RisinglandRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The land waits, just freed of its ice, until the reader starts it: how it comes up is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const now = figures(setup);
  const status = useStatus(setup, now);

  useFrameLoop(running, (dt) => {
    const next = setup.years + dt * YEARS_A_SECOND;
    // The clock stops today, and again at its end; a hair short of either is there.
    const stop = setup.years < 0 ? 0 : YEARS[1];
    const there = next > stop - 1e-6;
    if (preview) {
      setSetup({ ...setup, years: there ? YEARS[0] : next });
      return;
    }
    setSetup({ ...setup, years: there ? stop : next });
    if (there) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. */
  const run = (on: boolean) => {
    if (on && setup.years >= YEARS[1]) setSetup({ ...setup, years: YEARS[0] });
    setRunning(on);
  };
  /** A year set by hand stops the clock, or the next frame would overwrite it. */
  const setYear = (years: number) => {
    setRunning(false);
    setSetup({ ...setup, years });
  };

  // A check case's "Set it up": its year and land, at rest.
  useCheckSetting("risingland", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <CoastView setup={setup} now={now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.risingland.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.years > YEARS[0]} onRunningChange={run} />
          <RestartButton onClick={() => setSetup({ ...setup, years: YEARS[0] })} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("place")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={PLACE_NAMES.find((name) => PLACES[name] === setup.rate) ?? ""}
            onChange={(name: string) =>
              setSetup({ ...setup, rate: PLACES[PLACE_NAMES.find((place) => place === name) ?? "coast"] })
            }
            options={PLACE_NAMES.map((name) => ({ value: name, label: p(`places.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <RiseChart setup={setup} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls
            setup={setup}
            onYear={setYear}
            onHold={() => setRunning(false)}
            onChange={(next) => setSetup({ ...setup, ...next })}
          />
          <RisinglandTiles now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
