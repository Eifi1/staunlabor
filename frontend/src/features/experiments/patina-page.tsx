import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { PatinaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/patina";
import { ExhibitFrame } from "./exhibit-frame";
import { PatinaComputed, PatinaModel, PatinaTrick } from "./patina-sections";
import { LayerChart, RoofView } from "./patina-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COVER_UM,
  DARK_UM,
  figures,
  PLACES,
  RATIO,
  RUNOFF,
  YEARS,
  type PatinaFigures,
  type Place,
  type Setup,
} from "./simulate/patina";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The three hundred years pass in so many seconds, the first of them slowest: the age goes with the square of the time. */
const RUN_S = 20;
/** The preview's ages: from a brown roof to a green one. */
const PREVIEW = { from: 12, to: 120 } as const;
/** The widest numbers of the sentences that run with the clock. */
const ROOM: Room = {
  at: "experiments.patina.play.status",
  widest: {
    darkens: { years: "0.0", brown: "0.00" },
    brown: { years: "000", layer: "00.0" },
    brown_never: { years: "000", layer: "00.0" },
    green: { years: "000", coming: "0.00", washed: "0.00" },
    steady_green: { years: "000" },
    steady_bare: { years: "000", layer: "00.0" },
  },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const shareOf = (years: number) => Math.sqrt(years / YEARS[1]);
const yearsAt = (share: number) => YEARS[1] * share ** 2;

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "years" | "runoff" | "ratio") => settingNumber(setting, key, current[key]);
  return {
    place: PLACES.find((name) => name === setting.place) ?? current.place,
    years: n("years"),
    runoff: n("runoff"),
    ratio: n("ratio"),
  };
}

/**
 * The green copper roof (`experiments.patina`): what a town's, an industrial place's and a dry country's air makes of a copper roof in three
 * hundred years, from the browser port (`simulate/patina.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function PatinaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.patina as PatinaRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="patina"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.patina.at.roof")}</p>
          <p>{t("experiments.patina.at.page")}</p>
        </>
      }
      whatHappens={<PatinaModel />}
      computed={<PatinaComputed />}
      sweetSpot={<PatinaTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PatinaPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The roof turns green, again and again, for the overview. */
export function PatinaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.patina as PatinaRequest | undefined;
  return start ? <PatinaPlay start={{ ...start, years: PREVIEW.from }} preview paused={paused} /> : <PreviewPending />;
}

/** Which of the page's sentences fits the roof just now. */
function phaseOf(years: number, shown: PatinaFigures): string {
  const { now, green_years, steady_years } = shown;
  const green = green_years !== null && years >= green_years;
  if (years === 0) return "fresh";
  if (steady_years !== null && years >= steady_years) return green ? "steady_green" : "steady_bare";
  if (green) return "green";
  if (now.brown_um < DARK_UM) return "darkens";
  return green_years === null ? "brown_never" : "brown";
}

/** What the roof looks like and what comes next. */
function useStatus(setup: Setup, shown: PatinaFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  // Whole years that have passed, so that the sentence never runs ahead of the roof; tenths while it is young.
  const age = setup.years < 10 ? n(Math.floor(10 * setup.years) / 10, 1) : n(Math.floor(setup.years));
  const words: Record<string, string> = {
    years: age,
    brown: n(shown.now.brown_um, 2),
    dark: n(DARK_UM, 1),
    layer: n(shown.now.green_um, 1),
    cover: n(COVER_UM),
    green: n(shown.green_years ?? 0),
    coming: n(shown.coming_um, 2),
    washed: n(shown.washed_year_um, 2),
  };
  return t(`experiments.patina.play.status.${phaseOf(setup.years, shown)}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** The roof's age, what the rain takes, and how the layer is split. */
function Controls({
  setup,
  onHold,
  onAge,
  onChange,
}: {
  setup: Setup;
  onHold: () => void;
  onAge: (years: number) => void;
  onChange: Change;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.patina.play.${key}`);
  return (
    <>
      {/* The run moves this one: it stands once the reader is in the field, or it would type over him. */}
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("years")}
          unit={p("years_unit")}
          value={setup.years}
          min={YEARS[0]}
          max={YEARS[1]}
          step={1}
          digits={0}
          onChange={(v) => onAge(clamp(v, YEARS))}
        />
      </div>
      <SliderField
        label={p("runoff")}
        unit={p("runoff_unit")}
        value={setup.runoff}
        min={RUNOFF[0]}
        max={RUNOFF[1]}
        step={0.1}
        digits={1}
        readoutClassName="w-48"
        marks={[1, 1.5]}
        hint={p("runoff_hint")}
        onChange={(v) => onChange({ runoff: clamp(v, RUNOFF) })}
      />
      <SliderField
        label={p("ratio")}
        unit=""
        value={setup.ratio}
        min={RATIO[0]}
        max={RATIO[1]}
        step={0.1}
        digits={1}
        hint={p("ratio_hint")}
        onChange={(v) => onChange({ ratio: clamp(v, RATIO) })}
      />
    </>
  );
}

/** The layers now, the coming year, and the two ages to come. */
function PatinaTiles({ shown }: { shown: PatinaFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const w = (key: string) => t(`experiments.patina.play.${key}`);
  const tile = (key: string, value: number, digits: number): Tile => ({
    key,
    label: w(`tiles.${key}`),
    value,
    digits,
    unit: "µm",
  });
  // An age beyond the page's clock is no number the model can answer for: with little rain it comes to millions of years.
  const age = (key: string, value: number | null): Tile => {
    const label = w(`tiles.${key}`);
    if (value === null) return { key, label, value, digits: 0, note: w("never") };
    if (value > YEARS[1]) {
      const note = t("experiments.patina.play.beyond", { years: formatNumber(YEARS[1], 0, locale) });
      return { key, label, value: null, digits: 0, note };
    }
    return { key, label, value, digits: 0, unit: w("years_unit") };
  };
  return (
    <Figures
      tiles={[
        tile("green", shown.now.green_um, 1),
        tile("brown", shown.now.brown_um, 1),
        tile("loss", shown.now.loss_um, 1),
        tile("coming", shown.coming_um, 2),
        age("covered", shown.green_years),
        age("steady", shown.steady_years),
      ]}
    />
  );
}

function PatinaPlay({ start, preview = false, paused = false }: { start: PatinaRequest } & PreviewMode) {
  const { t } = useTranslation();
  // The new sheet waits until the reader starts it: what becomes of it is the question.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = figures(setup);
  const status = useStatus(setup, shown);

  useFrameLoop(running, (dt) => {
    const next = shareOf(setup.years) + dt / RUN_S;
    if (preview) {
      const years = yearsAt(next);
      setSetup({ ...setup, years: years > PREVIEW.to ? PREVIEW.from : years });
      return;
    }
    // A hair short of the end is the end.
    const over = next > 1 - 1e-9;
    setSetup({ ...setup, years: over ? YEARS[1] : yearsAt(next) });
    if (over) setRunning(false);
  });

  /** Starts or stops; from the end it begins anew. */
  const run = (on: boolean) => {
    if (on && setup.years >= YEARS[1]) setSetup({ ...setup, years: 0 });
    setRunning(on);
  };
  /** An age set by hand stops the clock, or the next frame would overwrite it. */
  const setAge = (years: number) => {
    setRunning(false);
    setSetup({ ...setup, years });
  };

  // A check case's "Set it up": its roof, at rest.
  useCheckSetting("patina", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const scene = <RoofView setup={setup} now={shown.now} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.patina.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.years > 0} onRunningChange={run} />
          <RestartButton onClick={() => setSetup({ ...setup, years: 0 })} onRunningChange={setRunning} />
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
            value={setup.place}
            onChange={(place: Place) => setSetup({ ...setup, place })}
            options={PLACES.map((name) => ({ value: name, label: p(`places.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <LayerChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls
            setup={setup}
            onHold={() => setRunning(false)}
            onAge={setAge}
            onChange={(next) => setSetup({ ...setup, ...next })}
          />
          <PatinaTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
