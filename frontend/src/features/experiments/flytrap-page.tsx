import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { FlytrapRequest } from "@/shared/types/experiments";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/flytrap";
import { ExhibitFrame } from "./exhibit-frame";
import { FlytrapComputed, FlytrapModel, FlytrapTrick } from "./flytrap-sections";
import { ChargeView, TrapView } from "./flytrap-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ALONE_UC,
  APART_S,
  BULGE_PER_M,
  CLOSING_S,
  GAP_S,
  THRESHOLD_UC,
  charge,
  closing,
  criticalAlpha,
  leftS,
  shutsS,
  signals,
  touchesNeeded,
  type Closing,
} from "./simulate/flytrap";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Who touches the hairs: the reader, or a clock. */
const TOUCHERS = ["hand", "clock"] as const;
type Toucher = (typeof TOUCHERS)[number];
const SPEEDS = [0.1, 1, 10] as const;
type Speed = (typeof SPEEDS)[number];
/** The clock gives up after so many touches: every spacing the slider reaches has shut the trap by then, or never does. */
const BEATS = 8;
/** After the reader's last touch the time runs on for this long, s: by then next to nothing is left. */
const LINGER_S = 120;
/** The preview: its two touches and when it starts again, s. */
const PREVIEW = { touches: [0.6, 3.6], round_s: 7.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const tenth = (v: number) => Math.round(10 * v) / 10;

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.flytrap.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The trap that counts to two (`experiments.flytrap`): touches leave charge in the leaf, the charge fades, and enough of it shuts the
 * trap, from the browser port (`simulate/flytrap.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults. The reader's touches stay in the page: nothing is stored or sent.
 */
export function FlytrapPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flytrap;
  return (
    <ExhibitFrame
      exhibit="flytrap"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.flytrap.at.plant")}</p>
          <p>{t("experiments.flytrap.at.you")}</p>
        </>
      }
      whatHappens={<FlytrapModel />}
      computed={<FlytrapComputed />}
      sweetSpot={<FlytrapTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FlytrapPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Two touches and the flip, again and again, for the overview. */
export function FlytrapPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.flytrap;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: FlytrapRequest } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const leaf = useMemo(() => closing(start), [start]);
  const [now, setNow] = useState(0);
  useFrameLoop(running, (dt) => setNow((was) => (was + dt) % PREVIEW.round_s));
  const touches = PREVIEW.touches.filter((at) => at <= now);
  return <TrapView touches={touches} t_s={now} shut={shutsS(touches)} leaf={leaf} />;
}

/** All that stands at one moment: who touches, the touches up to now, and when they shut the trap, if they did. */
interface Moment {
  by: Toucher;
  touches: readonly number[];
  shut: number | null;
  now: number;
  /** Whether the run has come to its end. */
  over: boolean;
  setup: FlytrapRequest;
  leaf: Closing;
}

/** Which sentence is true at this moment. */
function sayingOf({ by, touches, shut, now, over, leaf }: Moment): string {
  if (shut !== null) {
    // A leaf that sticks has gone its small way only at the end; the others once the quick part is done.
    const settled = leaf.way === "stuck" ? CLOSING_S / 2 : leaf.slow_s + leaf.quick_s;
    return now - shut < settled ? "moving" : leaf.way;
  }
  if (touches.length === 0) return by === "hand" ? "idle" : "ready";
  if (by === "clock" && over) return "never";
  const fired = signals(touches);
  const last = fired[fired.length - 1];
  if (touches[touches.length - 1] > last && now - last < APART_S) return "soon";
  return charge(touches, now) > ALONE_UC ? "holds" : "faded";
}

function StatusLine({ moment }: { moment: Moment }) {
  const { p, n } = useWords();
  const { touches, setup, leaf } = moment;
  const values = {
    signals: n(signals(touches).length, 0),
    quick: n(leaf.quick_s, 2),
    gap: n(setup.gap_s, 1),
    beats: n(BEATS, 0),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {p(`status.${sayingOf(moment)}`, values)}
    </p>
  );
}

function Tiles({ moment }: { moment: Moment }) {
  const { p, n } = useWords();
  const { by, touches, shut, now, setup, leaf } = moment;
  const critical = useMemo(() => criticalAlpha(), []);
  const held = charge(touches, now);
  const needed = touchesNeeded(setup.gap_s);
  const own: Tile =
    by === "hand"
      ? {
          key: "left",
          label: p("left_tile"),
          value: shut === null ? leftS(held) : null,
          digits: 1,
          unit: "s",
          note: shut === null ? undefined : p("left_done"),
        }
      : {
          key: "needed",
          label: p("needed_tile"),
          value: needed,
          digits: 0,
          unit: "",
          note: needed === null ? p("needed_never") : p("needed_note"),
        };
  return (
    <Figures
      tiles={[
        {
          key: "charge",
          label: p("charge_tile"),
          value: held,
          digits: 1,
          unit: "µC",
          note: p("charge_note", { threshold: n(THRESHOLD_UC, 0) }),
        },
        own,
        {
          key: "quick",
          label: p("quick_tile"),
          value: leaf.way === "stuck" ? null : leaf.quick_s,
          digits: 2,
          unit: "s",
          note: p(leaf.way === "stuck" ? "quick_stuck" : "quick_note"),
        },
        {
          key: "alpha",
          label: p("alpha_tile"),
          value: leaf.alpha,
          digits: 2,
          unit: "",
          note: p("alpha_note", { critical: n(critical, 1) }),
        },
      ]}
    />
  );
}

function Controls({
  by,
  setup,
  onChange,
}: {
  by: Toucher;
  setup: FlytrapRequest;
  onChange: (change: Partial<FlytrapRequest>) => void;
}) {
  const { p } = useWords();
  return (
    <>
      {by === "clock" && (
        <SliderField
          label={p("gap")}
          unit="s"
          value={setup.gap_s}
          min={GAP_S[0]}
          max={GAP_S[1]}
          step={0.5}
          digits={1}
          hint={p("gap_hint")}
          onChange={(v) => onChange({ gap_s: tenth(clamp(v, GAP_S)) })}
        />
      )}
      <SliderField
        label={p("bulge")}
        unit="1/m"
        value={setup.bulge_per_m}
        min={BULGE_PER_M[0]}
        max={BULGE_PER_M[1]}
        step={0.1}
        digits={1}
        hint={p("bulge_hint")}
        onChange={(v) => onChange({ bulge_per_m: tenth(clamp(v, BULGE_PER_M)) })}
      />
    </>
  );
}

/** When the run is over, s: the leaf has moved, or no further touch comes. */
function endOf(by: Toucher, gap: number, touches: readonly number[], shut: number | null): number {
  if (shut !== null) return shut + CLOSING_S;
  if (by === "clock") return BEATS * gap;
  return touches.length === 0 ? 0 : touches[touches.length - 1] + LINGER_S;
}

function FlytrapPlay({ start }: { start: FlytrapRequest }) {
  const { p } = useWords();
  // The trap waits for the first touch.
  const { running, setRunning } = useRunning({ initially: false });
  const [by, setBy] = useState<Toucher>("hand");
  const [setup, setSetup] = useState<FlytrapRequest>(start);
  const [speed, setSpeed] = useState<Speed>(1);
  /** The reader's touches, s, and the time since the first. */
  const [hand, setHand] = useState<readonly number[]>([]);
  const [now, setNow] = useState(0);
  const leaf = useMemo(() => closing(setup), [setup]);

  const all = by === "hand" ? hand : Array.from({ length: BEATS }, (_, k) => k * setup.gap_s);
  const shutAt = shutsS(all);
  const end = endOf(by, setup.gap_s, hand, shutAt);
  // The clock's first touch comes with the start, not before it.
  const begun = by === "hand" || running || now > 0;
  const shut = shutAt !== null && begun && now >= shutAt ? shutAt : null;
  const moment: Moment = {
    by,
    touches: begun ? all.filter((at) => at <= (shut ?? now)) : [],
    shut,
    now,
    over: now >= end,
    setup,
    leaf,
  };

  useFrameLoop(running, (dt) => {
    const next = Math.min(end, now + dt * speed);
    setNow(next);
    if (next >= end) setRunning(false);
  });

  /** Slow motion is for the flip: a new trap waits for its touches in real time. */
  const reset = () => {
    setHand([]);
    setNow(0);
    setSpeed((was) => (was < 1 ? 1 : was));
  };
  const touch = () => {
    setHand((was) => [...was, now]);
    setRunning(true);
  };
  /** Run and Pause; by hand the start is the first touch, and a run that is over begins anew. */
  const go = (on: boolean) => {
    if (on && now >= end) {
      reset();
      if (by === "hand") setHand([0]);
    }
    setRunning(on);
  };
  /** Another leaf, another beat, another hand: an open trap that waits. */
  const change = (next: Partial<FlytrapRequest>) => {
    setSetup((was) => ({ ...was, ...next }));
    reset();
    setRunning(false);
  };
  const replay = () => {
    if (shutAt === null) return;
    setNow(shutAt);
    setSpeed(0.1);
    setRunning(true);
  };

  useCheckSetting("flytrap", (setting) => {
    setBy(TOUCHERS.find((one) => one === setting.by) ?? by);
    change({
      gap_s: clamp(settingNumber(setting, "gap_s", setup.gap_s), GAP_S),
      bulge_per_m: clamp(settingNumber(setting, "bulge_per_m", setup.bulge_per_m), BULGE_PER_M),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={now > 0 && now < end} onRunningChange={go} />
          <RestartButton onClick={reset} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            {by === "hand" && (
              <Button disabled={shut !== null} onClick={touch}>
                {p("touch")}
              </Button>
            )}
            <Button variant="secondary" disabled={shut === null} onClick={replay}>
              {p("replay")}
            </Button>
          </div>
          <ToggleGroup
            label={p("by")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={by}
            onChange={(who: Toucher) => {
              setBy(who);
              change({});
            }}
            options={TOUCHERS.map((who) => ({ value: who, label: p(`touchers.${who}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <TrapView touches={moment.touches} t_s={now} shut={shut} leaf={leaf} />
            <figcaption className="text-center text-caption text-muted">{p("caption_trap")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <ChargeView touches={moment.touches} t_s={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption_charge")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine moment={moment} />
          <Controls by={by} setup={setup} onChange={change} />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <Tiles moment={moment} />
        </div>
      </div>
    </WidgetCard>
  );
}
