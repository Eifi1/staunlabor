import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TickingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ticking";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  HEART_PER_MIN,
  INDICATOR_PER_MIN,
  paced,
  type Paced,
  type Setup,
  type TickingFigures,
} from "./simulate/ticking";
import { SIDE } from "./stage";
import { EMPTY, filmOf, filmOn } from "./ticking-film";
import { TickingComputed, TickingModel, TickingTrick } from "./ticking-sections";
import { TickingSwing, type Release } from "./ticking-swing";
import { FAST_PER_MIN, FlasherView } from "./ticking-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the battery in V, the resistor in kΩ, the store in µF, the thresholds in V, the pulses a
 *  minute; the least gap between the thresholds the page leaves. */
const SUPPLY_V = { lowest: 5, highest: 16 } as const;
const FILL_KOHM = { lowest: 20, highest: 300 } as const;
const STORE_UF = { lowest: 5, highest: 50 } as const;
const UPPER_V = { lowest: 3, highest: 15 } as const;
const LOWER_V = { lowest: 1, highest: 14 } as const;
const GAP_V = 1;
const PULSES = { lowest: 30, highest: 150, first: 90 } as const;

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The flasher out of what the server sent, van der Pol's part left out. */
const setupOf = (sent: TickingRequest): Setup => ({
  supply_v: sent.supply_v,
  fill_kohm: sent.fill_kohm,
  store_uf: sent.store_uf,
  upper_v: sent.upper_v,
  lower_v: sent.lower_v,
  drain_kohm: sent.drain_kohm,
  pulses_per_min: sent.pulses_per_min,
});

/** The flasher a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return {
    supply_v: n("supply_v"),
    fill_kohm: n("fill_kohm"),
    store_uf: n("store_uf"),
    upper_v: n("upper_v"),
    lower_v: n("lower_v"),
    drain_kohm: n("drain_kohm"),
    pulses_per_min: n("pulses_per_min"),
  };
}

/**
 * What makes something tick by itself (`experiments.ticking`): an indicator's flasher, a
 * store between two thresholds that pulses from outside may lead, and van der Pol's equation
 * from round to jerky, both from the browser port (`simulate/ticking.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TickingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.ticking as TickingRequest | undefined;
  const start = useMemo(() => (sent ? setupOf(sent) : null), [sent]);
  return (
    <ExhibitFrame
      exhibit="ticking"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ticking.at.flasher")}</p>
          <p>{t("experiments.ticking.at.play")}</p>
        </>
      }
      whatHappens={<TickingModel />}
      computed={<TickingComputed />}
      sweetSpot={<TickingTrick start={start} />}
    >
      {defaults.isPending || !start || !sent ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <Flasher start={start} />
          <Pol start={{ mu: sent.mu, start_x: sent.start_x }} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The flasher at work, for the overview. */
export function TickingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.ticking as TickingRequest | undefined;
  const setup = useMemo(() => (sent ? setupOf(sent) : null), [sent]);
  return setup ? <FlasherPreview setup={setup} paused={paused} /> : <PreviewPending />;
}

function FlasherPreview({ setup, paused }: { setup: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [film, setFilm] = useState(() => filmOf(setup));
  useFrameLoop(running, (dt) => setFilm((now) => filmOn(setup, now, dt)));
  const shown = figures(setup);
  return <FlasherView setup={setup} film={film} shown={shown} perMin={shown.per_min} />;
}

/** Van der Pol's card, with the check cases that set it. */
function Pol({ start }: { start: Release }) {
  const [release, setRelease] = useState(start);
  useCheckSetting("ticking", (setting) => {
    if (!("mu" in setting)) return false;
    setRelease({
      mu: settingNumber(setting, "mu", start.mu),
      start_x: settingNumber(setting, "start_x", start.start_x),
    });
    return true;
  });
  return <TickingSwing release={release} onRelease={setRelease} />;
}

/** What the flasher does by itself, or why it does not. */
function aloneOf(say: Say, setup: Setup, shown: TickingFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (shown.per_min === null || shown.dark_s === null || shown.lit_s === null) {
    if (shown.mode === "dark") return say("dark", { v: n(setup.supply_v, 1) });
    if (shown.mode === "lit") return say("lit", { v: n(shown.lit_goal_v, 1) });
    return say(setup.pulses_per_min > 0 ? "both_pulses" : "both");
  }
  const rate = n(shown.per_min, shown.per_min < 10 ? 1 : 0);
  if (shown.per_min > FAST_PER_MIN) return say("fast", { n: rate });
  return say("ticks", { n: rate, dark: n(shown.dark_s, 2), lit: n(shown.lit_s, 2) });
}

/** What the reader is told; under pulses, whether they lead. */
function statusOf(say: Say, setup: Setup, shown: TickingFigures, led: Paced | null, locale: string): string {
  if (!led || shown.mode === "lit" || shown.mode === "both") return aloneOf(say, setup, shown, locale);
  const n = (v: number) => formatNumber(v, 0, locale);
  if (led.led) return say("led", { n: n(led.per_min) });
  if (led.own_per_min > 0) return say("mixed", { n: n(led.per_min), own: n(led.own_per_min) });
  return say("missed", { n: n(led.per_min), all: n(setup.pulses_per_min) });
}

/** The parts and the thresholds, one slider each; a threshold pushes the other before it. */
function FlasherSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ticking.play.${key}`);
  return (
    <>
      <SliderField
        label={p("supply")}
        unit="V"
        value={setup.supply_v}
        min={SUPPLY_V.lowest}
        max={SUPPLY_V.highest}
        step={0.1}
        digits={1}
        marks={[setup.upper_v]}
        hint={p("supply_hint")}
        onChange={(v) => onSetup({ ...setup, supply_v: clamp(v, SUPPLY_V.lowest, SUPPLY_V.highest) })}
      />
      <SliderField
        label={p("fill")}
        unit="kΩ"
        value={setup.fill_kohm}
        min={FILL_KOHM.lowest}
        max={FILL_KOHM.highest}
        step={1}
        digits={0}
        log
        hint={p("fill_hint")}
        onChange={(v) => onSetup({ ...setup, fill_kohm: clamp(v, FILL_KOHM.lowest, FILL_KOHM.highest) })}
      />
      <SliderField
        label={p("store")}
        unit="µF"
        value={setup.store_uf}
        min={STORE_UF.lowest}
        max={STORE_UF.highest}
        step={1}
        digits={0}
        hint={p("store_hint")}
        onChange={(v) => onSetup({ ...setup, store_uf: clamp(v, STORE_UF.lowest, STORE_UF.highest) })}
      />
      <SliderField
        label={p("upper")}
        unit="V"
        value={setup.upper_v}
        min={UPPER_V.lowest}
        max={UPPER_V.highest}
        step={0.1}
        digits={1}
        hint={p("upper_hint")}
        onChange={(v) => {
          const upper_v = clamp(v, UPPER_V.lowest, UPPER_V.highest);
          onSetup({ ...setup, upper_v, lower_v: Math.min(setup.lower_v, upper_v - GAP_V) });
        }}
      />
      <SliderField
        label={p("lower")}
        unit="V"
        value={setup.lower_v}
        min={LOWER_V.lowest}
        max={LOWER_V.highest}
        step={0.1}
        digits={1}
        hint={p("lower_hint")}
        onChange={(v) => {
          const lower_v = clamp(v, LOWER_V.lowest, LOWER_V.highest);
          onSetup({ ...setup, lower_v, upper_v: Math.max(setup.upper_v, lower_v + GAP_V) });
        }}
      />
    </>
  );
}

/** The pulses from outside: whether there are any, and how many a minute. */
function PulseControls({
  setup,
  shown,
  onSetup,
}: {
  setup: Setup;
  shown: TickingFigures;
  onSetup: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ticking.play.${key}`);
  // The rate waits here while the pulses are off.
  const [kept, setKept] = useState<number>(PULSES.first);
  const on = setup.pulses_per_min > 0;
  const own = shown.per_min;
  return (
    <>
      <Switch
        label={p("pulses")}
        description={p("pulses_hint")}
        checked={on}
        onCheckedChange={(next: boolean) => onSetup({ ...setup, pulses_per_min: next ? kept : 0 })}
      />
      {on && (
        <SliderField
          label={p("pulse_rate")}
          unit=""
          value={setup.pulses_per_min}
          min={PULSES.lowest}
          max={PULSES.highest}
          step={1}
          digits={0}
          marks={own !== null && own >= PULSES.lowest && own <= PULSES.highest ? [own] : undefined}
          hint={p("pulse_rate_hint")}
          onChange={(v) => {
            const next = clamp(v, PULSES.lowest, PULSES.highest);
            setKept(next);
            onSetup({ ...setup, pulses_per_min: next });
          }}
        />
      )}
    </>
  );
}

/** The flasher's own times, its goal while lit, and what the pulses make of it. */
function FlasherFigures({ setup, shown, led }: { setup: Setup; shown: TickingFigures; led: Paced | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.ticking.play.${key}`, o);
  const whole = (v: number) => formatNumber(v, 0, locale);
  const [a, b] = INDICATOR_PER_MIN.map(whole);
  const [c, d] = HEART_PER_MIN.map(whole);
  return (
    <Figures
      tiles={[
        {
          key: "rate",
          label: p("tile_rate"),
          value: shown.per_min,
          digits: 1,
          unit: "1/min",
          note: p("tile_rate_note", { a, b, c, d }),
        },
        ...(led ? [{ key: "paced", label: p("tile_paced"), value: led.per_min, digits: 0, unit: "1/min" }] : []),
        {
          key: "dark",
          label: p("tile_dark"),
          value: shown.dark_s,
          digits: 2,
          unit: "s",
          note: shown.dark_s === null ? p("never") : undefined,
        },
        {
          key: "lit",
          label: p("tile_lit"),
          value: shown.lit_s,
          digits: 2,
          unit: "s",
          note: shown.lit_s === null ? p("never") : undefined,
        },
        {
          key: "goal",
          label: p("tile_goal"),
          value: shown.lit_goal_v,
          digits: 1,
          unit: "V",
          note: p("tile_goal_note", { v: formatNumber(setup.lower_v, 1, locale) }),
        },
        {
          key: "least",
          label: p("tile_least"),
          value: shown.least_kohm,
          digits: 0,
          unit: "kΩ",
          note: p("tile_least_note"),
        },
      ]}
    />
  );
}

function Flasher({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState(start);
  const [film, setFilm] = useState(() => filmOf(start));
  const { running, setRunning } = useRunning({});
  const shown = useMemo(() => figures(setup), [setup]);
  const led = useMemo(() => (setup.pulses_per_min > 0 ? paced(setup) : null), [setup]);
  useFrameLoop(running, (dt) => setFilm((now) => filmOn(setup, now, dt)));

  /** Other parts: a running flasher goes on with them, a still one shows what they would have done. */
  const change = (next: Setup) => {
    setSetup(next);
    if (!running) setFilm(filmOf(next));
  };
  // A check case's "Set it up": its parts, from an empty store.
  useCheckSetting("ticking", (setting) => {
    if (!("supply_v" in setting)) return false;
    const next = setupFrom(setup, setting);
    setSetup(next);
    setFilm(filmOf(next));
    return true;
  });

  const p: Say = (key, o) => t(`experiments.ticking.play.${key}`, o);
  const said: Say = (key, o) => p(`status.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onClick={() => setFilm(EMPTY)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <FlasherView setup={setup} film={film} shown={shown} perMin={led ? led.per_min : shown.per_min} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FlasherSliders setup={setup} onSetup={change} />
          <PulseControls setup={setup} shown={shown} onSetup={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(said, setup, shown, led, locale)}
          </p>
          <FlasherFigures setup={setup} shown={shown} led={led} />
        </div>
      </div>
    </WidgetCard>
  );
}
