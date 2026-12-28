import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BrazilnutRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BrazilnutComputed, BrazilnutModel, BrazilnutTrick } from "./brazilnut-sections";
import { JarView, RiseChart } from "./brazilnut-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/brazilnut";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  figures,
  GRAINS,
  LIFT,
  shake,
  SIZE,
  start,
  type Heap,
  type HeapFigures,
  type Setup,
} from "./simulate/brazilnut";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Slow, every fall is drawn; fast, only the heap at rest after each shake: eight pictures a second, not a blur. */
type Speed = 1 | 8;
const SPEEDS: readonly Speed[] = [1, 8];
/** Slow: rounds of tries a second, about one shake; a frame after a pause makes up for no more than so many seconds. */
const ROUNDS_S = 60;
const MOST_S = 0.1;
/** The longest run: the chart keeps a point for every shake. */
const MOST_SHAKES = 1000;
/** The preview: from the twelfth shake on, four a second. */
const PREVIEW = { from: 12, shakes_s: 4 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.brazilnut.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The Brazil nut in the shaken jar (`experiments.brazilnut`): one big disc under a hundred small ones, shaken in the browser
 * (`simulate/brazilnut.ts`, held to the engine bit for bit by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BrazilnutPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const first = defaults.data?.brazilnut as BrazilnutRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="brazilnut"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.brazilnut.at.jar")}</p>
          <p>{t("experiments.brazilnut.at.try")}</p>
        </>
      }
      whatHappens={<BrazilnutModel />}
      computed={<BrazilnutComputed />}
      sweetSpot={<BrazilnutTrick />}
    >
      {defaults.isPending || !first ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BrazilnutPlay first={first} />
      )}
    </ExhibitFrame>
  );
}

/** The nut on its way up, again and again, for the overview. */
export function BrazilnutPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const first = defaults.data?.brazilnut as BrazilnutRequest | undefined;
  return first ? <PreviewPlay first={first} paused={paused} /> : <PreviewPending />;
}

/** Counts seconds into whole ticks, `rate` a second, and keeps what is left over for the next frame. */
function useTicks(rate: number) {
  const owed = useRef(0);
  return (dt: number) => {
    owed.current += Math.min(MOST_S, dt) * rate;
    const whole = Math.floor(owed.current);
    owed.current -= whole;
    return whole;
  };
}

function PreviewPlay({ first, paused = false }: { first: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const begun = useMemo(() => {
    let heap = start(first);
    for (let k = 0; k < PREVIEW.from; k++) heap = shake(heap, first);
    return heap;
  }, [first]);
  const [heap, setHeap] = useState(begun);
  const ticks = useTicks(PREVIEW.shakes_s);
  useFrameLoop(running, (dt) => {
    if (ticks(dt) === 0) return;
    // A few more shakes once it is up, then from the beginning.
    setHeap(heap.top !== null && heap.shakes >= heap.top + 2 * PREVIEW.shakes_s ? begun : shake(heap, first));
  });
  return <JarView heap={heap} setup={first} />;
}

/** Where the nut is: at the bottom, on its way, on top, or gone down again. */
function useStatus(heap: Heap, now: HeapFigures): string {
  const { p, n } = useWords();
  if (heap.shakes === 0) return p("status.ready", { grains: n(GRAINS, 0) });
  const shakes = n(heap.shakes, 0);
  const says = [
    now.on_top
      ? p("status.top", { shakes })
      : p("status.going", { shakes, height: n(now.under, 1), below: n(now.below, 0) }),
  ];
  if (heap.top !== null && heap.top < heap.shakes) says.push(p("status.first", { first: n(heap.top, 0) }));
  if (heap.shakes >= MOST_SHAKES) says.push(p("status.end"));
  return says.join(" ");
}

/** The nut's width and the shake's height. */
function BrazilnutControls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("size")}
        hint={p("size_hint")}
        unit=""
        value={setup.size}
        min={SIZE[0]}
        max={SIZE[1]}
        step={0.25}
        digits={2}
        onChange={(v) => onChange({ size: clamp(v, SIZE) })}
      />
      <SliderField
        label={p("lift")}
        hint={p("lift_hint")}
        unit=""
        value={setup.lift}
        min={LIFT[0]}
        max={LIFT[1]}
        step={0.25}
        digits={2}
        onChange={(v) => onChange({ lift: clamp(v, LIFT) })}
      />
    </>
  );
}

/** So many rounds on, but no further than to the next rest: each heap at rest is seen, and a run stops on one. */
function fall(heap: Heap, setup: Setup, rounds: number): Heap {
  let next = advance(heap, setup, 1);
  for (let k = 1; k < rounds && !next.calm; k++) next = advance(next, setup, 1);
  return next;
}

function BrazilnutPlay({ first }: { first: Setup }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  const { running, setRunning } = useRunning({});
  const [speed, setSpeed] = useState<Speed>(1);
  const [setup, setSetup] = useState<Setup>(first);
  const [heap, setHeap] = useState<Heap>(() => start(first));
  /** The last nut that got to the top: its way is drawn faint behind the next. */
  const [before, setBefore] = useState<Heap | null>(null);
  const slow = speed === 1;
  const ticks = useTicks(slow ? ROUNDS_S : speed);
  const now = figures(heap, setup);
  const says = useStatus(heap, now);
  const ended = heap.shakes >= MOST_SHAKES && heap.calm;

  useFrameLoop(running, (dt) => {
    const due = ticks(dt);
    if (due === 0) return;
    const next = slow ? fall(heap, setup, due) : shake(heap, setup);
    setHeap(next);
    // On top for the first time: a stop to look at it. Run again, and it goes on.
    if ((heap.top === null && next.top !== null) || (next.shakes >= MOST_SHAKES && next.calm)) setRunning(false);
  });

  const restart = (next: Setup) => {
    if (heap.top !== null) setBefore(heap);
    setSetup(next);
    setHeap(start(next));
  };
  /** Another setting is a new jar; it is shaken by itself only if one was being shaken. */
  const change = (next: Partial<Setup>) => restart({ ...setup, ...next });

  // A check case's "Set it up": its nut, its shake, its draw.
  useCheckSetting("brazilnut", (setting) => {
    restart({
      size: settingNumber(setting, "size", setup.size),
      lift: settingNumber(setting, "lift", setup.lift),
      seed: settingNumber(setting, "seed", setup.seed),
    });
    return true;
  });

  const run = (on: boolean) => {
    if (on && ended) restart(setup);
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={heap.shakes > 0 && !ended} onRunningChange={run} />
          <RestartButton onClick={() => restart(setup)} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={p("again")}
            variant="secondary"
            onClick={() => change({ seed: Math.floor(Math.random() * 2 ** 32) })}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <SpeedToggle
            speeds={SPEEDS}
            value={speed}
            onChange={setSpeed}
            label={p("pace")}
            labelOf={(s) => p(s === 1 ? "paces.falls" : "paces.shakes")}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <JarView heap={heap} setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.brazilnut.jar.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <RiseChart heap={heap} before={before} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.brazilnut.rise.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* Three lines kept free: the sentence about the first time comes and goes. */}
          <StatusLine
            className="min-h-[3lh] text-sm font-medium text-primary"
            aria-live="off"
            room={{
              at: "experiments.brazilnut.play.status",
              widest: {
                going: { shakes: n(100, 0), height: n(10, 1), below: n(GRAINS, 0) },
                top: { shakes: n(100, 0) },
                first: { first: n(100, 0) },
              },
            }}
          >
            {says}
          </StatusLine>
          <BrazilnutControls setup={setup} onChange={change} />
          <Figures
            tiles={[
              { key: "shakes", label: p("shakes_tile"), value: heap.shakes, digits: 0 },
              { key: "below", label: p("below_tile"), value: now.below, digits: 0 },
              { key: "nut", label: p("nut_tile"), value: now.nut_of_100, digits: 1 },
              { key: "grain", label: p("grain_tile"), value: now.grain_of_100, digits: 1 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
