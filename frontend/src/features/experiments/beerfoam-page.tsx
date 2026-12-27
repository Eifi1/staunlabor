import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BeerfoamRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BeerfoamComputed, BeerfoamModel, BeerfoamTrick } from "./beerfoam-sections";
import { FoamView } from "./beerfoam-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/beerfoam";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEERS,
  figures,
  HALF_S,
  LAWS,
  TIME_S,
  type Beer,
  type BeerfoamFigures,
  type Law,
  type Setup,
} from "./simulate/beerfoam";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The six minutes pass thirty times as fast; the preview then rests, s. */
const PACE = 30;
const REST_S = 3;

const BEER_NAMES = Object.keys(BEERS) as Beer[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    beer: BEER_NAMES.find((beer) => beer === setting.beer) ?? current.beer,
    law: LAWS.find((law) => law === setting.law) ?? current.law,
    half_s: settingNumber(setting, "half_s", current.half_s),
    time_s: settingNumber(setting, "time_s", current.time_s),
  };
}

/**
 * Foam that falls by the clock (`experiments.beerfoam`): three beers' foam as it was measured, and a law laid through the
 * readings, half of the rest at every beat or the same amount every second. From the browser port (`simulate/beerfoam.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BeerfoamPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.beerfoam as BeerfoamRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="beerfoam"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.beerfoam.at.mug")}</p>
          <p>{t("experiments.beerfoam.at.guess")}</p>
        </>
      }
      whatHappens={<BeerfoamModel />}
      computed={<BeerfoamComputed />}
      sweetSpot={<BeerfoamTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BeerfoamPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The foam falling through its six minutes, over and over, for the overview. */
export function BeerfoamPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.beerfoam as BeerfoamRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % (TIME_S[1] / PACE + REST_S)));
  return <FoamView setup={{ ...start, time_s: Math.min(TIME_S[1], clock * PACE) }} />;
}

/** How the curve lies to the readings: as near as this law can, fitting or not, or away from there, fitting or not. */
function fitKey(setup: Setup, shown: BeerfoamFigures): string {
  // The slider goes in whole seconds: the nearest one is the best there is.
  const best = Math.abs(setup.half_s - shown.best_half_s) <= 0.5;
  if (best) return shown.fits ? "best" : "best_poor";
  return shown.fits ? "good" : "poor";
}

/** What is seen in words, and the figures. */
function BeerfoamReadout({ setup, shown }: { setup: Setup; shown: BeerfoamFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.beerfoam.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const halves = setup.law === "halves";
  return (
    <>
      <StatusLine>
        {p("status.now", {
          time: n(setup.time_s, 0),
          height: n(shown.height_cm, 1),
          start: n(shown.start_cm, 0),
        })}{" "}
        {p(`status.${fitKey(setup, shown)}`, { misfit: n(shown.misfit, 1) })}
      </StatusLine>
      <Figures
        tiles={[
          { key: "height", label: p("height_tile"), value: shown.height_cm, digits: 1, unit: "cm" },
          { key: "left", label: p("left_tile"), value: 100 * shown.left, digits: 0, unit: "%" },
          { key: "misfit", label: p("misfit_tile"), value: shown.misfit, digits: 1, note: p("misfit_note") },
          halves
            ? { key: "tau", label: p("tau_tile"), value: shown.lifetime_s, digits: 0, unit: "s" }
            : { key: "gone", label: p("gone_tile"), value: 2 * setup.half_s, digits: 0, unit: "s" },
        ]}
      />
    </>
  );
}

/** The time until half is gone, and the moment looked at. */
function BeerfoamSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.beerfoam.play.${key}`);
  return (
    <>
      <SliderField
        label={p("half")}
        unit="s"
        value={setup.half_s}
        min={HALF_S[0]}
        max={HALF_S[1]}
        step={1}
        digits={0}
        hint={p("half_hint")}
        onChange={(v) => onChange({ half_s: Math.round(clamp(v, HALF_S)) })}
      />
      <SliderField
        label={p("time")}
        unit="s"
        value={setup.time_s}
        min={TIME_S[0]}
        max={TIME_S[1]}
        step={1}
        digits={0}
        hint={p("time_hint")}
        onChange={(v) => onChange({ time_s: Math.round(clamp(v, TIME_S)) })}
      />
    </>
  );
}

/** Which beer was poured, and which law is laid through its readings. */
function BeerfoamChoices({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.beerfoam.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("beer")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.beer}
        onChange={(beer: Beer) => onChange({ beer })}
        options={BEER_NAMES.map((beer) => ({ value: beer, label: p(`beer_${beer}`) }))}
      />
      <ToggleGroup
        label={p("law")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.law}
        onChange={(law: Law) => onChange({ law })}
        options={LAWS.map((law) => ({ value: law, label: p(`law_${law}`) }))}
      />
    </>
  );
}

function BeerfoamPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(start);
  const { running, setRunning } = useRunning({ initially: false });
  const shown = figures(setup);
  const best = Math.round(shown.best_half_s);
  const over = setup.time_s >= TIME_S[1];

  useFrameLoop(running, (dt) => {
    const next = Math.min(TIME_S[1], setup.time_s + dt * PACE);
    setSetup({ ...setup, time_s: next });
    if (next >= TIME_S[1]) setRunning(false);
  });

  // A check case's "Set it up": its beer, law, half time and moment.
  useCheckSetting("beerfoam", (setting) => {
    setSetup(setupFrom(setup, setting));
    setRunning(false);
    return true;
  });

  const change = (next: Partial<Setup>) => setSetup((was) => ({ ...was, ...next }));
  /** Lets the foam fall; for a reader who asked for reduced motion the six minutes are over at once. */
  const run = (on: boolean) => {
    const moves = on && startsRunning();
    if (on && !moves) change({ time_s: TIME_S[1] });
    if (moves && over) change({ time_s: 0 });
    setRunning(moves);
  };

  const p = (key: string) => t(`experiments.beerfoam.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={setup.time_s > 0 && !over} onRunningChange={run} />
          <RestartButton onClick={() => change({ time_s: 0 })} onRunningChange={setRunning} />
          <Button size="sm" disabled={setup.half_s === best} onClick={() => change({ half_s: best })}>
            {p("best")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <BeerfoamChoices setup={setup} onChange={change} />
        </div>
        <figure className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <FoamView setup={setup} />
          <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
        </figure>
        <div className={SIDE.column}>
          <BeerfoamSliders setup={setup} onChange={change} />
          <BeerfoamReadout setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
