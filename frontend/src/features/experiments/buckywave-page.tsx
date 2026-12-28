import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BuckywaveRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuckywaveComputed, BuckywaveModel, BuckywaveTrick } from "./buckywave-sections";
import { BARS, ChanceChart, FilmView, SetupView, type Batches } from "./buckywave-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/buckywave";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  chances,
  FASTEST,
  figures,
  HALF_UM,
  land,
  MASS_DA,
  SLOWEST,
  WIDEST,
  type BuckywaveFigures,
  type Setup,
  type Thing,
} from "./simulate/buckywave";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const THINGS = Object.keys(MASS_DA) as Thing[];
/** The widest number the status line comes to from the start, so that its line breaks stay. */
const ROOM: Room = { at: "experiments.buckywave.play.status", widest: { many: { n: "0'000" } } };
/** The chance's seed: the year of the first experiment with C₆₀. */
const SEED = 1999;
/** The film is full with so many; a check case is shown on one. */
const FULL = 5000;
/** Balls a second: a few at first, each seen to land, then more by so much a second for each one there, up to a most. */
const RATE = { first: 2.5, growth: 0.5, most: 500 } as const;
/** The preview starts with so many, enough for its still to show the stripes, stops at so many and rests on them, in seconds. */
const PREVIEW = { from: 600, upTo: 3000, rest: 2.5 } as const;
/** From this contrast on a stripe is said to stand out. */
const SEEN = 0.1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** One film: from which chance number on, its dots, and how many fell into each bar. */
interface Run {
  first: number;
  count: number;
  batches: Batches;
  hits: readonly number[];
  /** The part of a ball still to come, and how long the preview has rested. */
  due: number;
  rested: number;
}

const blank = (first: number): Run => ({
  ...{ first, count: 0, batches: [], hits: Array.from({ length: BARS }, () => 0) },
  ...{ due: 0, rested: 0 },
});

/** `more` balls on the film. */
function add(run: Run, found: Float64Array, more: number): Run {
  if (more <= 0) return run;
  const dots = land(found, SEED, run.first + run.count, more);
  const hits = [...run.hits];
  for (let i = 0; i < dots.length; i += 2)
    hits[Math.min(BARS - 1, Math.floor(((dots[i] + HALF_UM) / (2 * HALF_UM)) * BARS))] += 1;
  return { ...run, count: run.count + more, batches: [...run.batches, dots], hits };
}

const setupOf = ({ thing, speed_m_s, spread }: BuckywaveRequest): Setup => ({ thing, speed_m_s, spread });

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    thing: THINGS.find((thing) => thing === setting.thing) ?? current.thing,
    speed_m_s: settingNumber(setting, "speed_m_s", current.speed_m_s),
    spread: settingNumber(setting, "spread", current.spread),
  };
}

/**
 * A football that is a wave (`experiments.buckywave`): balls of sixty carbon atoms, and heavier things, sent one at a time through a
 * grating, each a dot on a film, and the stripes they add up to, from the browser port (`simulate/buckywave.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BuckywavePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.buckywave as BuckywaveRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="buckywave"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.buckywave.at.ball")}</p>
          <p>{t("experiments.buckywave.at.play")}</p>
          <p>{t("experiments.buckywave.at.real")}</p>
        </>
      }
      whatHappens={<BuckywaveModel />}
      computed={<BuckywaveComputed />}
      sweetSpot={<BuckywaveTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BuckywavePlay start={setupOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The film filling up with dots, again and again, for the overview. */
export function BuckywavePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.buckywave as BuckywaveRequest | undefined;
  if (!start) return <PreviewPending />;
  return <BuckywavePlay start={setupOf(start)} preview paused={paused} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: how many are on the film, and what the model expects there. */
function statusOf(s: Say, shown: BuckywaveFigures, count: number, locale: string) {
  const many = count === 0 ? s("none") : count === 1 ? s("single") : s("many", { n: formatNumber(count, 0, locale) });
  const um = formatNumber(shown.stripe_um, shown.stripe_um < 10 ? 1 : 0, locale);
  // Stripes further apart than the beam is wide merge only because the speeds differ as well: the line says so.
  if (shown.first < SEEN) {
    const blot = shown.stripe_um > shown.beam_um ? "smeared" : "blot";
    return `${many} ${s(blot, { um, beam: formatNumber(shown.beam_um, 1, locale) })}`;
  }
  return `${many} ${s(shown.second < SEEN ? "one" : "more", { um })}`;
}

/** What flies, how fast and how evenly, what is seen and the figures. */
function BuckywaveControls({
  setup,
  onSetup,
  shown,
  count,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: BuckywaveFigures;
  count: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.buckywave.play.${key}`, o);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={setup.speed_m_s}
        min={SLOWEST}
        max={FASTEST}
        step={5}
        digits={0}
        marks={[120, 200]}
        hint={p("speed_hint")}
        onChange={(v) => onSetup({ ...setup, speed_m_s: Math.round(clamp(v, SLOWEST, FASTEST)) })}
      />
      <SliderField
        label={p("spread")}
        unit="%"
        value={Math.round(100 * setup.spread)}
        min={0}
        max={100 * WIDEST}
        step={1}
        digits={0}
        marks={[17, 60]}
        hint={p("spread_hint")}
        onChange={(v) => onSetup({ ...setup, spread: Math.round(clamp(v, 0, 100 * WIDEST)) / 100 })}
      />
      <StatusLine room={ROOM}>{statusOf((key, o) => p(`status.${key}`, o), shown, count, locale)}</StatusLine>
      <Figures
        tiles={[
          {
            key: "wave",
            label: p("wave_tile"),
            value: shown.wavelength_pm,
            digits: shown.wavelength_pm < 1 ? 3 : 1,
            unit: "pm",
            note: p("wave_note"),
          },
          {
            key: "stripe",
            label: p("stripe_tile"),
            value: shown.stripe_um,
            digits: shown.stripe_um < 10 ? 1 : 0,
            unit: "µm",
          },
          { key: "beam", label: p("beam_tile"), value: shown.beam_um, digits: 1, unit: "µm" },
          {
            key: "reach",
            label: p("reach_tile"),
            value: setup.spread === 0 ? null : shown.coherence_pm,
            digits: shown.coherence_pm < 1 ? 2 : 0,
            unit: "pm",
            note: setup.spread === 0 ? p("reach_endless") : p("reach_note"),
          },
          { key: "first", label: p("first_tile"), value: 100 * shown.first, digits: 0, unit: "%" },
          { key: "second", label: p("second_tile"), value: 100 * shown.second, digits: 0, unit: "%" },
        ]}
      />
    </>
  );
}

/** What flies, and what it is in a sentence. */
function ThingChoice({ thing, onThing }: { thing: Thing; onThing: (next: Thing) => void }) {
  const { t } = useTranslation();
  const b = (key: string) => t(`experiments.buckywave.${key}`);
  return (
    <div className="space-y-2">
      <ToggleGroup
        label={b("play.thing")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={thing}
        onChange={onThing}
        options={THINGS.map((value) => ({ value, label: b(`things.${value}`) }))}
      />
      <p className="text-sm text-muted">{b(`about.${thing}`)}</p>
    </div>
  );
}

function BuckywavePlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState(start);
  const [run, setRun] = useState(() => (preview ? add(blank(0), chances(start), PREVIEW.from) : blank(0)));
  const found = useMemo(() => chances(setup), [setup]);
  const shown = useMemo(() => figures(setup, found), [setup, found]);
  const most = preview ? PREVIEW.upTo : FULL;
  const full = run.count >= most;

  useFrameLoop(running && (preview || !full), (dt) => {
    if (full) {
      const rested = run.rested + dt;
      setRun(rested > PREVIEW.rest ? add(blank(run.first), found, PREVIEW.from) : { ...run, rested });
      return;
    }
    const due = run.due + dt * clamp(RATE.growth * run.count, RATE.first, RATE.most);
    const more = Math.min(Math.floor(due), most - run.count);
    setRun({ ...add(run, found, more), due: due - Math.floor(due) });
  });

  /** Another setup: a new film with as many on it as the old one had. */
  const change = (next: Setup, count = run.count) => {
    setSetup(next);
    setRun(add(blank(run.first), chances(next), count));
  };

  // A check case's "Set it up": its setup, on a full film.
  useCheckSetting("buckywave", (setting) => {
    if (preview) return false;
    setRunning(false);
    change(setupFrom(setup, setting), FULL);
    return true;
  });

  const film = <FilmView batches={run.batches} count={run.count} />;
  if (preview) return film;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.buckywave.play.${key}`, o);
  /** A film with nothing on it, for balls not yet sent. */
  const again = () => setRun(blank(run.first + run.count));
  const send = (more: number) => setRun(add(run, found, Math.min(more, FULL - run.count)));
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
          <ThingChoice thing={setup.thing} onThing={(thing) => change({ ...setup, thing })} />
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
            <SetupView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("setup_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BuckywaveControls setup={setup} onSetup={change} shown={shown} count={run.count} />
        </div>
      </div>
    </WidgetCard>
  );
}
