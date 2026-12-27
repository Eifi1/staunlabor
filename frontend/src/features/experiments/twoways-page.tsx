import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TwowaysRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/twoways";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  boxHolds,
  figures,
  LEAST_THROUGH_PCT,
  MOST_PHASE_DEG,
  MOST_THROUGH_PCT,
  photon,
  type End,
  type Setup,
  type Way,
} from "./simulate/twoways";
import { SIDE } from "./stage";
import { TwowaysComputed, TwowaysModel, TwowaysTrick } from "./twoways-sections";
import { PhaseChart, SceneView, type Counts } from "./twoways-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.twoways.play.status",
  widest: {
    all_one: { sent: "000" },
  },
};

/** What the reader sets: something in one way, in none, or a covered box in way 2 that may hold something. */
type Place = Way | "box";
const PLACES: readonly Place[] = ["none", "two", "one", "box"];
interface Choice {
  place: Place;
  through_pct: number;
  phase_deg: number;
}

/** The photons of a run, how many a second, how many the button sends, how many the overview shows. */
const MOST = 1000;
const RATE = 0.7;
const BURST = 100;
const PREVIEW = 24;
/** The part of a photon's turn it is on its way; for the rest its click stands. */
const FLY = 0.75;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The run's clock counts photons: whole ones gone by, and how far on its way the next is. */
const shareOf = (clock: number) => Math.min(1, (clock - Math.floor(clock)) / FLY);
const landedOf = (clock: number) => Math.floor(clock) + (shareOf(clock) >= 1 ? 1 : 0);
/** The clock at the moment photon number `count` has arrived. */
const clockAt = (count: number) => (count === 0 ? 0 : count - 1 + FLY);

/** What really stands in the ways: with the box, the ways are of one length and way 2 holds what the box holds. */
function setupOf(choice: Choice, seed: number): Setup {
  const { place, through_pct, phase_deg } = choice;
  if (place !== "box") return { through_pct, phase_deg, blocked: place };
  return { through_pct, phase_deg: 0, blocked: boxHolds(seed) ? "two" : "none" };
}

/** The setup a check case asks for, over the reader's. */
function choiceFrom(current: Choice, setting: CheckSetting): Choice {
  return {
    place: (setting.blocked as Way | undefined) ?? current.place,
    through_pct: settingNumber(setting, "through_pct", current.through_pct),
    phase_deg: settingNumber(setting, "phase_deg", current.phase_deg),
  };
}

/** How many photons ended where. */
function countsOf(ends: readonly End[]): Counts {
  const count = (end: End) => ends.filter((e) => e === end).length;
  return { exit_one: count("exit_one"), exit_two: count("exit_two"), hit: count("hit") };
}

/**
 * The click at the dark exit (`experiments.twoways`): single photons over two ways, something standing in one of
 * them, and a covered box to find out about, from the browser port (`simulate/twoways.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults. Nothing is held: a button blocks the way.
 */
export function TwowaysPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twoways as TwowaysRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="twoways"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.twoways.at.mirrors")}</p>
          <p>{t("experiments.twoways.at.exits")}</p>
          <p>{t("experiments.twoways.at.you")}</p>
        </>
      }
      whatHappens={<TwowaysModel />}
      computed={<TwowaysComputed />}
      sweetSpot={<TwowaysTrick />}
    >
      {start ? <TwowaysPlay start={start} /> : <BuildPending pending={defaults.isPending} error={defaults.error} />}
    </ExhibitFrame>
  );
}

/** Photon after photon with something in way 2, for the overview. */
export function TwowaysPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twoways as TwowaysRequest | undefined;
  return start ? <TwowaysPlay start={{ ...start, blocked: "two" }} preview paused={paused} /> : <PreviewPending />;
}

/** What the covered box has told: a click at exit 2, a photon gone, nothing yet, or its lid is off. */
function boxStatus(ends: readonly End[], opened: boolean, setup: Setup): string {
  const last = ends.at(-1);
  if (last === "exit_two") return "box_found";
  if (last === "hit") return "box_hit";
  if (opened) return setup.blocked === "none" ? "box_empty" : "box_full";
  return last ? "box_open" : "box_none";
}

/** With both ways free or one blocked: which line says what the counts mean. */
function waysStatus(counts: Counts, sent: number, setup: Setup, dark: boolean): string {
  if (sent === 0) return "none";
  if (setup.blocked === "none") return dark ? "all_one" : "free";
  if (!dark) return "bright";
  return counts.exit_two > 0 ? "found" : "blocked";
}

function useStatus(choice: Choice, setup: Setup, ends: readonly End[], opened: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const counts = countsOf(ends);
  const n = (v: number) => formatNumber(v, 0, locale);
  const box = choice.place === "box";
  const key = box
    ? boxStatus(ends, opened, setup)
    : waysStatus(counts, ends.length, setup, figures({ ...setup, blocked: "none" }).dark);
  // Something in the box, and yet every photon so far at exit 1: once in so many cases.
  const odds = (1 / figures({ ...setup, blocked: "two" }).exit_one) ** ends.length;
  const rounded = Number(odds.toPrecision(3));
  return t(`experiments.twoways.play.status.${key}`, {
    sent: n(ends.length),
    one: n(counts.exit_one),
    two: n(counts.exit_two),
    hit: n(counts.hit),
    odds: odds < 1e9 ? formatNumber(rounded, Number.isInteger(rounded) ? 0 : odds < 10 ? 1 : 0, locale) : `> ${n(1e9)}`,
  });
}

/** What stands in the ways, how much the first mirror lets through and how much later way 2 is. */
function TwowaysControls({ choice, onChoice }: { choice: Choice; onChoice: (next: Choice) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.twoways.play.${key}`);
  return (
    <>
      <SliderField
        label={p("through")}
        unit="%"
        value={choice.through_pct}
        min={LEAST_THROUGH_PCT}
        max={MOST_THROUGH_PCT}
        step={1}
        digits={0}
        hint={p("through_hint")}
        onChange={(v) => onChoice({ ...choice, through_pct: clamp(v, LEAST_THROUGH_PCT, MOST_THROUGH_PCT) })}
      />
      {choice.place !== "box" && (
        <SliderField
          label={p("phase")}
          unit="°"
          value={choice.phase_deg}
          min={0}
          max={MOST_PHASE_DEG}
          step={5}
          digits={0}
          marks={[60, 180]}
          hint={p("phase_hint")}
          onChange={(v) => onChoice({ ...choice, phase_deg: clamp(v, 0, MOST_PHASE_DEG) })}
        />
      )}
    </>
  );
}

/** The shares by the theory; for the covered box, as if something stood in it. */
function TwowaysTiles({ choice, setup }: { choice: Choice; setup: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.twoways.play.${key}`);
  const box = choice.place === "box";
  const shown = figures(box ? { ...setup, blocked: "two" } : setup);
  const found = shown.found !== null && shown.photons !== null;
  return (
    <Figures
      title={p(box ? "theory_box" : "theory")}
      tiles={[
        { key: "exit_one", label: p("exit_one"), value: 100 * shown.exit_one, digits: 1, unit: "%" },
        { key: "exit_two", label: p("exit_two"), value: 100 * shown.exit_two, digits: 1, unit: "%" },
        { key: "hit", label: p("hit"), value: 100 * shown.hit, digits: 1, unit: "%" },
        ...(found
          ? [
              { key: "found", label: p("found"), value: 100 * (shown.found ?? 0), digits: 1, unit: "%" },
              { key: "photons", label: p("photons"), value: shown.photons, digits: 1 },
            ]
          : []),
      ]}
    />
  );
}

function TwowaysPlay({ start, preview = false, paused = false }: { start: TwowaysRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [choice, setChoice] = useState<Choice>({
    place: start.blocked,
    through_pct: start.through_pct,
    phase_deg: start.phase_deg,
  });
  const [clock, setClock] = useState(0);
  const [run, setRun] = useState(0);
  const [opened, setOpened] = useState(false);

  const seed = start.seed + run;
  const box = choice.place === "box";
  const setup = useMemo(() => setupOf(choice, seed), [choice, seed]);
  // A covered box is decided by the first photon that is not at exit 1; the lid comes off then.
  const limit = useMemo(() => {
    if (!box || setup.blocked === "none") return MOST;
    const told = Array.from({ length: MOST }, (_, i) => i).findIndex((i) => photon(setup, seed, i) !== "exit_one");
    return told < 0 ? MOST : told + 1;
  }, [box, setup, seed]);
  const landed = landedOf(clock);
  const ends = useMemo(() => Array.from({ length: landed }, (_, i) => photon(setup, seed, i)), [setup, seed, landed]);
  const status = useStatus(choice, setup, ends, opened);
  const over = opened || landed >= limit;
  const share = shareOf(clock);
  const end = clock > 0 && share >= 1 ? (ends.at(-1) ?? null) : null;

  useFrameLoop(running && !over, (dt) => {
    const next = clock + dt * RATE;
    setClock(preview && next > PREVIEW ? 0 : Math.min(next, clockAt(limit)));
  });

  /** No photon sent yet; with `others`, other ones than before, and another box. */
  const clear = (others: boolean) => {
    setClock(0);
    setOpened(false);
    if (others) setRun(run + 1);
  };
  const change = (next: Choice) => {
    setChoice(next);
    clear(next.place === "box" && !box);
  };
  /** So many photons more have arrived. One still on its way is the first of them. */
  const send = (more: number) => {
    setRunning(false);
    setClock(clockAt(Math.min(limit, landed + more)));
  };

  // A check case's "Set it up": its mirrors, its ways and what stands in them.
  useCheckSetting("twoways", (setting) => {
    if (preview) return false;
    change(choiceFrom(choice, setting));
    return true;
  });

  const cover = box ? (opened || (over && landed > 0 && ends.at(-1) !== "exit_one") ? "off" : "on") : null;
  const scene = (
    <SceneView setup={setup} cover={cover} share={clock > 0 ? share : null} end={end} counts={countsOf(ends)} />
  );
  if (preview) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.twoways.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !over}
            onRunningChange={(on) => {
              if (on && over) clear(true);
              setRunning(on);
            }}
            started={clock > 0 && !over}
          />
          <RestartButton onClick={() => clear(true)} onRunningChange={setRunning} />
          {[1, BURST].map((count) => (
            <Button
              key={count}
              variant="secondary"
              size="sm"
              disabled={over}
              aria-label={p(count === 1 ? "send_one" : "send_many", { photons: formatNumber(count, 0, locale) })}
              onClick={() => send(count)}
            >
              +{formatNumber(count, 0, locale)}
            </Button>
          ))}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("place")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={choice.place}
            onChange={(place: Place) => change({ ...choice, place })}
            options={PLACES.map((value) => ({ value, label: p(`places.${value}`) }))}
          />
          {box && (
            <Button variant="secondary" size="sm" disabled={cover === "off"} onClick={() => setOpened(true)}>
              {p("open")}
            </Button>
          )}
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PhaseChart choice={{ through_pct: choice.through_pct, phase_deg: box ? 0 : choice.phase_deg }} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.twoways.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <TwowaysControls choice={choice} onChoice={change} />
          <TwowaysTiles choice={choice} setup={setup} />
        </div>
      </div>
    </WidgetCard>
  );
}
