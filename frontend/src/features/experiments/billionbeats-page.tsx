import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BillionbeatsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BillionbeatsComputed, BillionbeatsModel, BillionbeatsTrick } from "./billionbeats-sections";
import { HerdChart, RaceView } from "./billionbeats-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/billionbeats";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type AnimalName, type Race, type RaceFigures } from "./simulate/billionbeats";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The animals that have a name here, from the lightest to the heaviest, and the fowl. */
const RACERS: readonly AnimalName[] = [
  "shrew",
  "mouse",
  "guineapig",
  "cat",
  "sloth",
  "human",
  "dog",
  "donkey",
  "dromedary",
  "orca",
  "elephant",
  "bluewhale",
  "fowl",
];

/** How many seconds the longer of the two lives takes, and in the preview, with the rest at its end. */
const RUN_S = 14;
const PREVIEW = { run: 7, rest: 3 } as const;

const horizonOf = (shown: RaceFigures) => Math.max(shown.one.years, shown.other.years);

/**
 * How often a heart beats in a life (`experiments.billionbeats`): two animals born together, from the browser port
 * (`simulate/billionbeats.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BillionbeatsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.billionbeats as BillionbeatsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="billionbeats"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.billionbeats.at.lives")}</p>
          <p>{t("experiments.billionbeats.at.page")}</p>
        </>
      }
      whatHappens={<BillionbeatsModel />}
      computed={<BillionbeatsComputed />}
      sweetSpot={<BillionbeatsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BillionbeatsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both lives again and again, for the overview. */
export function BillionbeatsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.billionbeats as BillionbeatsRequest | undefined;
  return start ? <BillionbeatsLoop start={start} paused={paused} /> : <PreviewPending />;
}

function BillionbeatsLoop({ start, paused = false }: { start: Race } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % (PREVIEW.run + PREVIEW.rest)));
  const years = horizonOf(figures(start)) * Math.min(1, clock / PREVIEW.run);
  const race = { ...start, years };
  return <RaceView race={race} shown={figures(race)} />;
}

/** What the clock shows: both alive, one life over, or both; and the sentences on the way with their widest numbers. */
function useStatus(race: Race, shown: RaceFigures): { status: string; widest: string[] } {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.billionbeats.play.status.${key}`, values);
  const lives = [
    { who: t(`experiments.billionbeats.who.${race.one}`), life: shown.one },
    { who: t(`experiments.billionbeats.who.${race.other}`), life: shown.other },
  ].sort((a, b) => a.life.years - b.life.years);
  const [early, late] = lives;
  const pair = { one: early.who, other: late.who };
  const alive = (years: number, first: number, second: number) =>
    say("alive", { ...pair, years: n(years, 1), beats_one: n(first, 2), beats_other: n(second, 2) });
  const over = (years: number, second: number) =>
    say("one_over", { ...pair, years: n(years, 1), beats_one: n(early.life.total, 2), beats_other: n(second, 2) });
  const widest = [alive(early.life.years, early.life.total, late.life.total), over(late.life.years, late.life.total)];
  if (race.years === 0)
    return {
      status: say("ready", { ...pair, rate_one: n(early.life.rate, 0), rate_other: n(late.life.rate, 0) }),
      widest,
    };
  if (race.years >= late.life.years) {
    const done = {
      beats_one: n(early.life.total, 2),
      beats_other: n(late.life.total, 2),
      rates: n(shown.rates_apart, shown.rates_apart < 10 ? 1 : 0),
      totals: n(shown.totals_apart, 1),
    };
    return { status: say("done", { ...pair, ...done }), widest };
  }
  if (race.years >= early.life.years) return { status: over(race.years, late.life.beats), widest };
  return { status: alive(race.years, early.life.beats, late.life.beats), widest };
}

function Tiles({ race, shown }: { race: Race; shown: RaceFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.billionbeats.play.tiles.${key}`);
  const row = (key: "rate" | "years" | "total", digits: number, unit: string) =>
    (["one", "other"] as const).map((side) => ({
      key: `${key} ${side}`,
      label: `${p(key)}: ${t(`experiments.billionbeats.who.${race[side]}`)}`,
      value: shown[side][key],
      digits,
      unit,
    }));
  return (
    <Figures
      tiles={[...row("rate", 0, p("per_minute")), ...row("years", 1, p("a")), ...row("total", 2, p("billions"))]}
    />
  );
}

function Animals({ race, onChange }: { race: Race; onChange: (next: Partial<Race>) => void }) {
  const { t } = useTranslation();
  const choice = (side: "one" | "other", taken: AnimalName) => (
    <Select
      label={t(`experiments.billionbeats.play.${side}`)}
      value={race[side]}
      onChange={(e) => {
        const name = RACERS.find((racer) => racer === e.target.value);
        if (name) onChange({ [side]: name });
      }}
    >
      {RACERS.filter((name) => name !== taken).map((name) => (
        <option key={name} value={name}>
          {t(`experiments.billionbeats.who.${name}`)}
        </option>
      ))}
    </Select>
  );
  return (
    <>
      {choice("one", race.other)}
      {choice("other", race.one)}
    </>
  );
}

function BillionbeatsPlay({ start }: { start: Race }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.billionbeats.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [race, setRace] = useState<Race>(start);
  const shown = figures(race);
  const horizon = horizonOf(shown);
  const { status, widest } = useStatus(race, shown);
  const at = (years: number) => setRace((now) => ({ ...now, years }));

  useFrameLoop(running, (dt) => {
    const next = Math.min(horizon, race.years + (dt * horizon) / RUN_S);
    at(next);
    if (next >= horizon) setRunning(false);
  });

  /** Runs on or stops; from the end it begins anew. For a reader who asked for reduced motion it goes straight to the end. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) {
      at(horizon);
      return;
    }
    if (on && race.years >= horizon) at(0);
    setRunning(on);
  };
  /** Another pair: born anew. */
  const change = (next: Partial<Race>) => {
    setRunning(false);
    setRace({ ...race, ...next, years: 0 });
  };

  // A check case's "Set it up": its two animals, at the end of both lives.
  useCheckSetting("billionbeats", (setting) => {
    const named = (key: "one" | "other") => RACERS.find((name) => name === setting[key]) ?? race[key];
    setRunning(false);
    setRace({ one: named("one"), other: named("other"), years: settingNumber(setting, "years", race.years) });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={race.years > 0 && race.years < horizon} onRunningChange={go} />
          <RestartButton onClick={() => at(0)} onRunningChange={go} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <RaceView race={race} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <HerdChart race={race} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.billionbeats.chart.herd_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine widest={widest}>{status}</StatusLine>
          <Animals race={race} onChange={change} />
          {/* Held while the hand is in it: the clock would write over a number half typed. */}
          <div onFocusCapture={() => setRunning(false)}>
            <SliderField
              label={p("years")}
              hint={p("years_hint")}
              unit={p("tiles.a")}
              value={race.years}
              min={0}
              max={horizon}
              step={0.1}
              digits={1}
              onChange={(v) => {
                setRunning(false);
                at(Math.min(horizon, Math.max(0, v)));
              }}
            />
          </div>
          <Tiles race={race} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
