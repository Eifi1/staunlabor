import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ElectronsRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { ElectronsComputed, ElectronsModel, ElectronsTrick } from "./electrons-sections";
import { BARS, ChanceChart, FilmView, SetupView, type Batches } from "./electrons-views";
import { CHECKS } from "./checks/electrons";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  chances,
  EXPOSURES,
  figures,
  HALF_MM,
  isBright,
  land,
  LEAST_NM,
  LEAST_V,
  MOST_NM,
  MOST_V,
  type ElectronFigures,
  type Setup,
} from "./simulate/electrons";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.electrons.play.status",
  widest: {
    many: { n: "00'000" },
  },
};

/** The film is full with the last of the pictures of 1989. */
const FULL = EXPOSURES[EXPOSURES.length - 1];
/** A check case is shown on a film with as many. */
const SHOWN = 20_000;
/** Electrons a second: a few at first, each seen to land, then more by so much a second for each
 *  one there, up to a most, so the pictures of 1989 pass in half a minute. */
const RATE = { first: 2.5, growth: 0.55, most: 6000 } as const;
/** The preview starts with so many, enough for its still to show the stripes, stops at so many
 *  and rests on them, in seconds. */
const PREVIEW = { from: 600, upTo: SHOWN, rest: 2.5 } as const;
/** Stripes closer than this, in mm, cannot be parted in the picture. */
const FINE_MM = 0.04;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** One film: from which chance number on, its dots, and what is counted of them. */
interface Run {
  first: number;
  count: number;
  batches: Batches;
  hits: readonly number[];
  bright: number;
  /** The part of an electron still to come, and how long the preview has rested. */
  due: number;
  rested: number;
}

const blank = (first: number): Run => ({
  ...{ first, count: 0, batches: [], hits: Array.from({ length: BARS }, () => 0) },
  ...{ bright: 0, due: 0, rested: 0 },
});

/** `more` electrons on the film. */
function add(run: Run, setup: Setup, found: Float64Array, seed: number, more: number): Run {
  if (more <= 0) return run;
  const dots = land(found, seed, run.first + run.count, more);
  const hits = [...run.hits];
  let bright = run.bright;
  for (let i = 0; i < dots.length; i += 2) {
    hits[Math.min(BARS - 1, Math.floor(((dots[i] + HALF_MM) / (2 * HALF_MM)) * BARS))] += 1;
    if (isBright(setup, dots[i])) bright += 1;
  }
  return { ...run, count: run.count + more, batches: [...run.batches, dots], hits, bright };
}

const expose = (setup: Setup, seed: number, first: number, count: number): Run =>
  add(blank(first), setup, chances(setup), seed, count);

const setupOf = ({ volts, spacing_nm, known, slits }: ElectronsRequest): Setup => ({ volts, spacing_nm, known, slits });

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    volts: settingNumber(setting, "volts", current.volts),
    spacing_nm: settingNumber(setting, "spacing_nm", current.spacing_nm),
    known: settingNumber(setting, "known", current.known),
    slits: setting.slits === "one" ? "one" : "both",
  };
}

/**
 * One electron after another (`experiments.electrons`): electrons sent singly at two
 * slits, each a dot on a film, and the stripes they add up to, from the browser port
 * (`simulate/electrons.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function ElectronsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.electrons as ElectronsRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="electrons"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.electrons.at.dot")}</p>
          <p>{t("experiments.electrons.at.play")}</p>
          <p>{t("experiments.electrons.at.real")}</p>
        </>
      }
      whatHappens={<ElectronsModel />}
      computed={<ElectronsComputed />}
      sweetSpot={<ElectronsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ElectronsPlay start={setupOf(start)} seed={start.seed} />
      )}
    </ExhibitFrame>
  );
}

/** The film filling up with dots, again and again, for the overview. */
export function ElectronsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.electrons as ElectronsRequest | undefined;
  if (!start) return <PreviewPending />;
  return <ElectronsPlay start={setupOf(start)} seed={start.seed} preview paused={paused} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: how many electrons are on the film, and what the theory expects there. */
function statusOf(s: Say, setup: Setup, shown: ElectronFigures, count: number, locale: string) {
  const many = count === 0 ? s("none") : count === 1 ? s("single") : s("many", { n: formatNumber(count, 0, locale) });
  if (setup.slits === "one") return `${many} ${s("one_slit")}`;
  if (setup.known === 1) return `${many} ${s("known")}`;
  const values = {
    mm: formatNumber(shown.stripe_mm, 2, locale),
    v: formatNumber(100 * shown.contrast, 0, locale),
  };
  const stripes = s(setup.known === 0 ? "stripes" : "partly", values);
  return `${many} ${stripes}${shown.stripe_mm < FINE_MM ? ` ${s("fine")}` : ""}`;
}

/** Which slits are open, and the five pictures of 1989 to go to, above the views. */
function ElectronsChoices({
  setup,
  onSetup,
  onCount,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  onCount: (count: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.electrons.play.${key}`, o);
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("slits")}
        labelPlacement="above"
        size="sm"
        value={setup.slits}
        onChange={(slits: Setup["slits"]) => onSetup({ ...setup, slits })}
        options={[
          { value: "both", label: p("both") },
          { value: "one", label: p("one_open") },
        ]}
      />
      <div role="group" aria-label={p("pictures")} className="space-y-1">
        <p className="text-sm text-muted">{p("pictures")}</p>
        <div className="flex flex-wrap gap-2">
          {EXPOSURES.map((count) => {
            const n = formatNumber(count, 0, locale);
            return (
              <Button
                key={count}
                variant="secondary"
                size="sm"
                aria-label={p("picture", { n })}
                onClick={() => onCount(count)}
              >
                {n}
              </Button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** The electrons' voltage, the slits' distance and the watcher, what is seen and the figures. */
function ElectronsControls({
  setup,
  onSetup,
  shown,
  run,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: ElectronFigures;
  run: Run;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.electrons.play.${key}`, o);
  const percent = (value: number) => formatNumber(100 * value, 0, locale);
  return (
    <>
      <SliderField
        label={p("volts")}
        unit="V"
        value={setup.volts}
        min={LEAST_V}
        max={MOST_V}
        step={1}
        digits={0}
        log
        marks={[600, MOST_V]}
        hint={p("volts_hint")}
        onChange={(v) => onSetup({ ...setup, volts: Number(clamp(v, LEAST_V, MOST_V).toPrecision(2)) })}
      />
      <SliderField
        label={p("spacing")}
        unit="nm"
        value={setup.spacing_nm}
        min={LEAST_NM}
        max={MOST_NM}
        step={2}
        digits={0}
        marks={[272]}
        hint={p("spacing_hint")}
        onChange={(v) => onSetup({ ...setup, spacing_nm: Math.round(clamp(v, LEAST_NM, MOST_NM)) })}
      />
      <SliderField
        label={p("known")}
        unit="%"
        value={100 * setup.known}
        min={0}
        max={100}
        step={10}
        digits={0}
        disabled={setup.slits === "one"}
        hint={p("known_hint")}
        // Tens: at 5 % the contrast, 99.9 %, would be told as all of it.
        onChange={(v) => onSetup({ ...setup, known: Math.round(clamp(v, 0, 100) / 10) / 10 })}
      />
      <StatusLine room={ROOM}>
        {statusOf((key, o) => p(`status.${key}`, o), setup, shown, run.count, locale)}
      </StatusLine>
      <Figures
        tiles={[
          {
            key: "bright",
            label: p("bright_tile"),
            value: run.count === 0 ? null : (100 * run.bright) / run.count,
            digits: 0,
            unit: "%",
            note: p("bright_note", { n: percent(shown.bright) }),
          },
          {
            key: "stripe",
            label: p("stripe_tile"),
            value: shown.contrast === 0 ? null : shown.stripe_mm,
            digits: 2,
            unit: "mm",
          },
          { key: "contrast", label: p("contrast_tile"), value: 100 * shown.contrast, digits: 0, unit: "%" },
          { key: "guess", label: p("guess_tile"), value: 100 * shown.guess, digits: 0, note: p("guess_note") },
          { key: "wave", label: p("wave_tile"), value: shown.wavelength_pm, digits: 1, unit: "pm" },
          { key: "speed", label: p("speed_tile"), value: shown.speed_km_s, digits: 0, unit: "km/s" },
        ]}
      />
    </>
  );
}

function ElectronsPlay({ start, seed, preview = false, paused = false }: { start: Setup; seed: number } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState(start);
  const [run, setRun] = useState(() => (preview ? expose(start, seed, 0, PREVIEW.from) : blank(0)));
  const found = useMemo(() => chances(setup), [setup]);
  const shown = useMemo(() => figures(setup), [setup]);
  const most = preview ? PREVIEW.upTo : FULL;
  const full = run.count >= most;

  useFrameLoop(running && (preview || !full), (dt) => {
    if (full) {
      const rested = run.rested + dt;
      setRun(rested > PREVIEW.rest ? expose(setup, seed, run.first, PREVIEW.from) : { ...run, rested });
      return;
    }
    const due = run.due + dt * clamp(RATE.growth * run.count, RATE.first, RATE.most);
    const more = Math.min(Math.floor(due), most - run.count);
    setRun({ ...add(run, setup, found, seed, more), due: due - Math.floor(due) });
  });

  /** Another setup: a new film with as many electrons as the old one had. */
  const change = (next: Setup, count = run.count) => {
    setSetup(next);
    setRun(expose(next, seed, run.first, count));
  };

  // A check case's "Set it up": its setup, on a film with electrons enough to see it.
  useCheckSetting("electrons", (setting) => {
    if (preview) return false;
    setRunning(false);
    change(setupFrom(setup, setting), SHOWN);
    return true;
  });

  const film = <FilmView batches={run.batches} count={run.count} />;
  if (preview) return film;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.electrons.play.${key}`, o);
  /** A film with nothing on it, for electrons not yet sent. */
  const again = () => setRun(blank(run.first + run.count));
  const send = (more: number) => setRun(add(run, setup, found, seed, Math.min(more, FULL - run.count)));
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint", { full: formatNumber(FULL, 0, locale) })}
      actions={
        <>
          <RunPauseButton
            running={running && !full}
            onRunningChange={(next) => {
              if (next && full) again();
              setRunning(next);
            }}
            started={run.count > 0 && !full}
          />
          <RestartButton onClick={again} onRunningChange={setRunning} />
          <Button size="sm" aria-label={p("one")} disabled={full} onClick={() => send(1)}>
            +{formatNumber(1, 0, locale)}
          </Button>
          <Button size="sm" aria-label={p("hundred")} disabled={full} onClick={() => send(100)}>
            +{formatNumber(100, 0, locale)}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ElectronsChoices
            setup={setup}
            onSetup={change}
            onCount={(count) => {
              setRunning(false);
              change(setup, count);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {film}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <ChanceChart found={found} hits={run.hits} count={run.count} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <SetupView setup={setup} found={found} />
            <figcaption className="text-center text-caption text-muted">{p("setup_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ElectronsControls setup={setup} onSetup={change} shown={shown} run={run} />
        </div>
      </div>
    </WidgetCard>
  );
}
