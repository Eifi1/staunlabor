import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { KeysRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/keys";
import { ExhibitFrame } from "./exhibit-frame";
import { DuelCard } from "./keys-duel";
import { KeysComputed, KeysModel, KeysTrick } from "./keys-sections";
import { ClockView, EXCHANGE_S, raised, RoomView, type Middle } from "./keys-views";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { cycle, figures, primes, secrets, type Exchange, type KeyFigures } from "./simulate/keys";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Everything the reader sets: the numbers, who stands in the middle, the
 *  listener's try, the seed of the secrets drawn, and the contest's length and seed. */
interface Setup {
  exchange: Exchange;
  middle: Middle;
  tried: number;
  drawn: number;
  bits: number;
  seed: number;
}

const MIDDLES: readonly Middle[] = ["listens", "you", "forges"];
/** Once the keys are out, the listener's tries one after another, s each. */
const TRY_S = 0.45;
/** The preview holds the end this long before it starts over, s. */
const PREVIEW_HOLD_S = 3;
const SEEDS = 2 ** 32;
/** A base that reaches at most this part of the numbers is called weak, as the text says (`model.order`). */
const WEAK_PART = 1 / 4;

function startOf(start: KeysRequest): Setup {
  const { bits, seed, ...exchange } = start;
  return { exchange, middle: "listens", tried: 1, drawn: seed, bits, seed };
}

const within = (value: number, least: number, most: number) => Math.min(most, Math.max(least, Math.round(value)));

/** The next prime the play offers from `from` towards `to`: a slider's step lands on a prime. */
function primeTowards(from: number, to: number): number {
  const all = primes();
  if (to > from) return all.find((q) => q >= to) ?? all[all.length - 1];
  return [...all].reverse().find((q) => q <= to) ?? all[0];
}

/** The exchange with its base and secrets brought under the prime. */
function under(e: Exchange): Exchange {
  const most = e.p - 1;
  return {
    p: e.p,
    g: within(e.g, 2, most),
    a: within(e.a, 1, most),
    b: within(e.b, 1, most),
    m: within(e.m, 1, most),
  };
}

/** The secrets drawn anew, for the reader to find or for a change. */
function redrawn(setup: Setup, drawn: number, middle = setup.middle): Setup {
  const [a, b] = secrets(setup.exchange.p, drawn);
  return { ...setup, middle, drawn, tried: 1, exchange: { ...setup.exchange, a, b } };
}

/** The setup a check case asks for, over the reader's: the numbers, or the contest's length. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const e = current.exchange;
  const n = (key: string, fallback: number) => Math.round(settingNumber(setting, key, fallback));
  const exchange = under({ p: n("p", e.p), g: n("g", e.g), a: n("a", e.a), b: n("b", e.b), m: e.m });
  const middle = "p" in setting ? "listens" : current.middle;
  // The listener's try at the case's own exponent, so her way round is the case's.
  const tried = "p" in setting ? exchange.a : current.tried;
  return { ...current, exchange, middle, tried, bits: n("bits", current.bits) };
}

/**
 * A secret agreed in public (`experiments.keys`): two people call numbers
 * across a room, a third writes them down, tries exponents round the clock of
 * remainders or swaps what is called; and the same with primes of up to 26
 * binary digits, from the browser port (`simulate/keys.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults. Nothing
 * is held back: the page's question is answered by the play itself, and the
 * reader's own secrets are only hidden while the reader is the listener.
 */
export function KeysPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.keys as KeysRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? (start ? startOf(start) : null);
  return (
    <ExhibitFrame
      exhibit="keys"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.keys.at.room")}</p>
          <p>{t("experiments.keys.at.listener")}</p>
          <p>{t("experiments.keys.at.small")}</p>
        </>
      }
      whatHappens={<KeysModel />}
      computed={<KeysComputed />}
      sweetSpot={<KeysTrick p={setup?.exchange.p ?? 23} g={setup?.exchange.g ?? 5} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <KeysPlay setup={setup} onSetup={setSetup} />
          <DuelCard
            bits={setup.bits}
            seed={setup.seed}
            onBits={(bits) => setSetup({ ...setup, bits })}
            onAgain={() => setSetup({ ...setup, seed: (setup.seed + 1) % SEEDS })}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The exchange over and over, for the overview. */
export function KeysPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.keys as KeysRequest | undefined;
  return start ? <KeysPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** The moment's line while the exchange runs. */
function momentOf(clock: number): string {
  if (clock < 1.6) return "open";
  if (clock < 2.6) return "secrets";
  if (clock < 4.8) return "calls_a";
  return clock < 7.2 ? "calls_b" : "keys";
}

function KeysPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(preview ? 0 : EXCHANGE_S);
  // Set by Run, until the reader takes the tries over: the clock drives them.
  const [auto, setAuto] = useState(false);
  const { exchange, middle } = setup;
  const shown = figures(exchange);
  const end = EXCHANGE_S + (auto && middle === "listens" ? shown.tries * TRY_S : 0);
  const active = running && (preview || clock < end);
  useFrameLoop(active, (dt) =>
    setClock((c) => (preview ? (c + dt) % (EXCHANGE_S + PREVIEW_HOLD_S) : Math.min(end, c + dt))),
  );
  const tried =
    auto && middle === "listens"
      ? within(1 + Math.floor((clock - EXCHANGE_S) / TRY_S), 1, shown.tries)
      : Math.min(setup.tried, exchange.p - 1);
  const found = clock >= EXCHANGE_S && cycle(exchange.p, exchange.g)[(tried - 1) % shown.order] === shown.call_a;
  const hidden = middle === "you" && !found;

  /** The reader's change: the exchange stands complete, the tries are the reader's. */
  const change = (next: Setup) => {
    setAuto(false);
    setRunning(false);
    setClock(EXCHANGE_S);
    onSetup?.(next);
  };
  useCheckSetting("keys", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const room = (
    <RoomView
      exchange={exchange}
      shown={shown}
      clock={Math.min(clock, EXCHANGE_S)}
      middle={middle}
      known={found && !preview}
      hidden={hidden}
    />
  );
  if (preview) return room;

  const p = (key: string) => t(`experiments.keys.play.${key}`);
  const run = (on: boolean) => {
    if (on && !active) {
      if (clock >= end || !auto) setAuto(true);
      if (clock >= end) setClock(0);
    }
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={active} onRunningChange={run} started={clock > 0 && clock < end} />
          <RestartButton
            onClick={() => {
              setAuto(true);
              setClock(0);
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            aria-label={p("step")}
            disabled={tried >= exchange.p - 1 || middle === "forges"}
            onClick={() => change({ ...setup, tried: tried + 1 })}
          >
            +1
          </Button>
          <IconAction
            icon={Shuffle}
            variant="secondary"
            label={p("redraw")}
            onClick={() => change(redrawn(setup, (setup.drawn + 1) % SEEDS))}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("middle")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={middle}
            onChange={(next: Middle) =>
              change(next === "you" ? redrawn(setup, (setup.drawn + 1) % SEEDS, next) : { ...setup, middle: next })
            }
            options={MIDDLES.map((m) => ({ value: m, label: p(`middles.${m}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            {room}
            <figcaption className="text-center text-caption text-muted">{p(`captions.${middle}`)}</figcaption>
          </figure>
          <figure className="space-y-1">
            <ClockView exchange={exchange} shown={shown} tried={tried} middle={middle} known={found} />
            <figcaption className="text-center text-caption text-muted">
              {p(middle === "forges" ? "clock_caption_forges" : "clock_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <KeysControls
            setup={{ ...setup, tried }}
            shown={shown}
            found={found}
            hidden={hidden}
            moment={clock < EXCHANGE_S ? momentOf(clock) : null}
            onChange={change}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

type Say = (key: string, values?: Record<string, string>) => string;

/** What the reader is told once the exchange is over: tried, found, or two keys, which may be alike by chance. */
function statusOf(s: Say, setup: Setup, shown: KeyFigures, found: boolean): string {
  const { p, g } = setup.exchange;
  const values = {
    power: `${g}${raised(setup.tried)} mod ${p}`,
    value: String(cycle(p, g)[(setup.tried - 1) % shown.order]),
    tried: String(setup.tried),
    call: String(shown.call_a),
    key: String(shown.key),
    a: String(shown.key_a),
    b: String(shown.key_b),
    sum: `${shown.call_b}${raised(setup.tried)} mod ${p}`,
  };
  if (setup.middle === "forges") return s(shown.key_a === shown.key_b ? "forged_same" : "forged", values);
  if (setup.middle === "you") return s(found ? "you_found" : "you_not", values);
  return s(found ? "found" : "not", values);
}

/** The numbers as sliders, what happened, and the figures. */
function KeysControls({
  setup,
  shown,
  found,
  hidden,
  moment,
  onChange,
}: {
  setup: Setup;
  shown: KeyFigures;
  found: boolean;
  hidden: boolean;
  /** The exchange's moment while it runs, null once it is over. */
  moment: string | null;
  onChange: (next: Setup) => void;
}) {
  const { t } = useTranslation();
  const p: Say = (key, values) => t(`experiments.keys.play.${key}`, values);
  const { exchange, middle } = setup;
  const most = exchange.p - 1;
  const set = (patch: Partial<Exchange>) => {
    const next = { ...setup, exchange: under({ ...exchange, ...patch }) };
    onChange({ ...next, tried: Math.min(next.tried, next.exchange.p - 1) });
  };
  const slider = (key: "g" | "a" | "b" | "m", least: number) => (
    <SliderField
      label={p(key)}
      unit=""
      value={exchange[key]}
      min={least}
      max={most}
      step={1}
      digits={0}
      hint={p(`${key}_hint`)}
      onChange={(v) => set({ [key]: within(v, least, most) })}
    />
  );
  return (
    <>
      <SliderField
        label={p("p")}
        unit=""
        value={exchange.p}
        min={5}
        max={101}
        step={1}
        digits={0}
        hint={p("p_hint")}
        onChange={(v) => {
          const next = primeTowards(exchange.p, v);
          // As the listener: new secrets, or the old ones cut to the new prime would tell.
          if (middle === "you") onChange(redrawn({ ...setup, exchange: under({ ...exchange, p: next }) }, setup.drawn));
          else set({ p: next });
        }}
      />
      {slider("g", 2)}
      {middle !== "you" && (
        <>
          {slider("a", 1)}
          {slider("b", 1)}
        </>
      )}
      {middle === "forges" ? (
        slider("m", 1)
      ) : (
        <SliderField
          label={p(middle === "you" ? "your_try" : "tried")}
          unit=""
          value={setup.tried}
          min={1}
          max={most}
          step={1}
          digits={0}
          hint={p("tried_hint")}
          onChange={(v) => onChange({ ...setup, tried: within(v, 1, most) })}
        />
      )}
      <p className="text-sm font-medium text-primary" role="status">
        {moment ? p(`moments.${moment}`) : statusOf((key, values) => p(`status.${key}`, values), setup, shown, found)}
      </p>
      <KeysFigures setup={setup} shown={shown} hidden={hidden} />
    </>
  );
}

/** The numbers called, the key, how far the base reaches and the work of both sides. */
function KeysFigures({ setup, shown, hidden }: { setup: Setup; shown: KeyFigures; hidden: boolean }) {
  const { t } = useTranslation();
  const f: Say = (key, values) => t(`experiments.keys.figures.${key}`, values);
  const most = setup.exchange.p - 1;
  const weak = shown.order <= most * WEAK_PART;
  const reach = weak ? "order_weak" : shown.order < most ? "order_some" : "order_full";
  const { table, leaps } = shown.leaps;
  // With a forger there is a common key only where hers with both happen to be the same number.
  const forges = setup.middle === "forges";
  const alike = shown.key_a === shown.key_b;
  const key = forges ? (alike ? shown.key_a : null) : shown.key;
  return (
    <Figures
      tiles={[
        { key: "call_a", label: f("call_a"), value: shown.call_a, digits: 0 },
        { key: "call_b", label: f("call_b"), value: shown.call_b, digits: 0 },
        {
          key: "key",
          label: f("key"),
          value: hidden ? null : key,
          digits: 0,
          note: forges ? f(alike ? "same_key" : "no_key") : undefined,
        },
        {
          key: "order",
          label: f("order"),
          value: shown.order,
          digits: 0,
          note: f(reach, { most: String(most), roots: String(shown.roots) }),
          tone: weak ? "warning" : "neutral",
        },
        { key: "steps", label: f("steps"), value: hidden ? null : shown.steps, digits: 0, note: f("steps_note") },
        {
          key: "tries",
          label: f("tries"),
          value: hidden ? null : shown.tries,
          digits: 0,
          note: hidden ? undefined : f("tries_note", { table: String(table), leaps: String(leaps) }),
        },
      ]}
    />
  );
}
