import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dices } from "lucide-react";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { ImpactoddsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/impactodds";
import { ExhibitFrame } from "./exhibit-frame";
import { ImpactoddsComputed, ImpactoddsModel, ImpactoddsTrick } from "./impactodds-sections";
import { HistoryView, HundredView, chanceText, sizeText, yearsText } from "./impactodds-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { MOST_SEED, SIZE_M, YEARS, figures, history, type Hit, type Odds, type Watch } from "./simulate/impactodds";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many seconds the hundred million years take, every power of ten as long; and in the preview, with the rest at its end. */
const RUN_S = 16;
const PREVIEW = { run: 8, rest: 3 } as const;

/** The years after `share` of the run, 0 to 1: the last step is the end itself, whatever the rounding. */
const yearsAt = (share: number) => (share >= 1 ? YEARS[1] : YEARS[1] ** share);
const shareOf = (years: number) => Math.log(years) / Math.log(YEARS[1]);
const next = (seed: number) => (seed >= MOST_SEED ? 0 : seed + 1);
const clamp = (value: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, value));

/**
 * How often a body from space strikes the earth (`experiments.impactodds`): the largest hit so far over the years, from the browser port
 * (`simulate/impactodds.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ImpactoddsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.impactodds as ImpactoddsRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="impactodds"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.impactodds.at.rain")}</p>
          <p>{t("experiments.impactodds.at.page")}</p>
        </>
      }
      whatHappens={<ImpactoddsModel />}
      computed={<ImpactoddsComputed />}
      sweetSpot={<ImpactoddsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ImpactoddsPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One history after another, for the overview. */
export function ImpactoddsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.impactodds as ImpactoddsRequest | undefined;
  return start ? <ImpactoddsLoop start={start} paused={paused} /> : <PreviewPending />;
}

function ImpactoddsLoop({ start, paused = false }: { start: Watch } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState({ at: 0, seed: start.seed });
  useFrameLoop(running, (dt) =>
    setClock(({ at, seed }) =>
      at + dt < PREVIEW.run + PREVIEW.rest ? { at: at + dt, seed } : { at: 0, seed: next(seed) },
    ),
  );
  const hits = useMemo(() => history(clock.seed), [clock.seed]);
  const watch = { ...start, seed: clock.seed, years: yearsAt(clock.at / PREVIEW.run) };
  return <HistoryView watch={watch} hits={hits} />;
}

/** The line beside the drawing: the largest hit so far, whether one like the chosen body was among them, and how likely that was. */
function Status({ watch, hits, odds }: { watch: Watch; hits: readonly Hit[]; odds: Odds }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const largest = hits.reduce((most, hit) => (hit.year <= watch.years ? Math.max(most, hit.size_m) : most), 0);
  const [size, body] = [sizeText(largest, locale), sizeText(watch.size_m, locale)];
  // Two sizes that are written alike count as alike, or the line would deny what it says.
  const seen = largest >= watch.size_m || size === body;
  const say = (key: "seen" | "unseen", years: string, most: string, chance: string) =>
    t(`experiments.impactodds.play.status.${key}`, { years, size: most, chance, body });
  // The widest a number gets on the way: a size and a chance of two digits and a decimal. The years stand last in the sentence
  // and grow to nine digits: room for them would be a gap in the middle of a line, and nothing behind them can jump.
  const wide = [yearsText(watch.years, locale), sizeText(1.2, locale), chanceText(0.012, locale)] as const;
  return (
    <StatusLine widest={[say("seen", ...wide), say("unseen", ...wide)]}>
      {say(seen ? "seen" : "unseen", yearsText(watch.years, locale), size, chanceText(odds.chance, locale))}
    </StatusLine>
  );
}

function Tiles({ odds }: { odds: Odds }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.impactodds.play.tiles.${key}`);
  // As many decimals as two digits need: from a ninth of a year to a hundred million.
  const digits = (value: number) => (value < 0.01 ? 5 : value < 1 ? 2 : value < 10 ? 1 : 0);
  /** Three digits are kept, the rest is naught: the laws are not known better. */
  const rounded = (value: number) => Number(value.toPrecision(3));
  return (
    <Figures
      tiles={[
        {
          key: "mean",
          label: p("mean"),
          value: rounded(odds.mean_years),
          digits: digits(odds.mean_years),
          unit: p("a"),
        },
        {
          key: "energy",
          label: p("energy"),
          value: rounded(odds.energy_mt),
          digits: digits(odds.energy_mt),
          unit: "Mt",
        },
      ]}
    />
  );
}

function ImpactoddsPlay({ start }: { start: Watch }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.impactodds.play.${key}`);
  const { running, setRunning } = useRunning({ initially: false });
  const [watch, setWatch] = useState<Watch>(start);
  const hits = useMemo(() => history(watch.seed), [watch.seed]);
  const odds = figures(watch);
  const at = (years: number) => setWatch((now) => ({ ...now, years }));

  useFrameLoop(running, (dt) => {
    const share = shareOf(watch.years) + dt / RUN_S;
    at(yearsAt(share));
    if (share >= 1) setRunning(false);
  });

  /** Runs on or stops; from the end it begins anew. For a reader who asked for reduced motion it goes straight to the end. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) {
      at(YEARS[1]);
      return;
    }
    if (on && watch.years >= YEARS[1]) at(YEARS[0]);
    setRunning(on);
  };

  // A check case's "Set it up": its body and its years, in the draw that is on.
  useCheckSetting("impactodds", (setting) => {
    setRunning(false);
    setWatch((now) => ({
      ...now,
      size_m: settingNumber(setting, "size_m", now.size_m),
      years: settingNumber(setting, "years", now.years),
    }));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={watch.years > YEARS[0] && watch.years < YEARS[1]}
            onRunningChange={go}
          />
          <RestartButton onClick={() => at(YEARS[0])} onRunningChange={go} />
          <IconAction
            icon={Dices}
            label={p("next")}
            onClick={() => setWatch((now) => ({ ...now, seed: next(now.seed) }))}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <HistoryView watch={watch} hits={hits} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <HundredView odds={odds} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.impactodds.play.hundred_caption", { body: sizeText(watch.size_m, locale) })}
            </figcaption>
          </figure>
        </div>
        {/* A run would overwrite a number being typed. */}
        <div className={SIDE.column} onFocusCapture={() => setRunning(false)}>
          <Status watch={watch} hits={hits} odds={odds} />
          <SliderField
            label={p("size")}
            hint={p("size_hint")}
            unit="m"
            value={watch.size_m}
            min={SIZE_M[0]}
            max={SIZE_M[1]}
            step={1}
            digits={watch.size_m < 10 ? 1 : 0}
            log
            onChange={(size) => setWatch((now) => ({ ...now, size_m: clamp(size, SIZE_M) }))}
          />
          <SliderField
            label={p("years")}
            hint={p("years_hint")}
            unit={p("tiles.a")}
            value={watch.years}
            min={YEARS[0]}
            max={YEARS[1]}
            step={1}
            digits={0}
            log
            readoutClassName="w-44"
            onChange={(years) => at(clamp(years, YEARS))}
          />
          <Tiles odds={odds} />
        </div>
      </div>
    </WidgetCard>
  );
}
