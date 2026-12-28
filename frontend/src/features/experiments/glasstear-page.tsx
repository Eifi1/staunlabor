import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Hammer, Scissors } from "lucide-react";
import { Button, prefersReducedMotion, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GlasstearRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/glasstear";
import { ExhibitFrame } from "./exhibit-frame";
import { GlasstearComputed, GlasstearModel, GlasstearTrick } from "./glasstear-sections";
import { DropView, StressChart, type Hit } from "./glasstear-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  COOLING,
  DEPTH,
  figures,
  FREEZE_C,
  HEAD,
  HOT_C,
  quench,
  SHELLS,
  TAIL,
  type DropFigures,
  type Moment,
  type Quench,
  type Setup,
} from "./simulate/glasstear";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The quench passes in so many seconds, and the break, some fifty millionths of a second long, in so many. */
const QUENCH_S = 10;
const BREAK_S = 1.6;
/** The preview, seconds: cold, struck, broken, and from the start again. */
const PREVIEW = { cold: 5, struck: 6, again: 9 } as const;
/** The widest numbers of the sentences that run with the clock. */
const ROOM: Room = {
  at: "experiments.glasstear.play.status",
  widest: {
    runny: { seconds: "00.0", outer: "0000", inner: "0000" },
    pulled: { seconds: "0.0", inner: "0000", skin_pull: "00" },
    shell: { seconds: "00.0", inner: "0000", squeeze: "000" },
    frozen: { seconds: "000.0", squeeze: "000" },
  },
};

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const momentAt = ({ moments }: Quench, clock: number) => moments[Math.round(clock * (moments.length - 1))];

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { head_mm: n("head_mm"), tail_mm: n("tail_mm"), cooling: n("cooling"), depth_mm: n("depth_mm") };
}

/**
 * The drop that defies the hammer (`experiments.glasstear`): a glass drop quenched in water, struck on the head or nicked at the tail, from the
 * browser port (`simulate/glasstear.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GlasstearPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glasstear as GlasstearRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="glasstear"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.glasstear.at.drop")}</p>
          <p>{t("experiments.glasstear.at.page")}</p>
        </>
      }
      whatHappens={<GlasstearModel />}
      computed={<GlasstearComputed />}
      sweetSpot={<GlasstearTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GlasstearPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The drop cools, is nicked at its tail and bursts, again and again, for the overview. */
export function GlasstearPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.glasstear as GlasstearRequest | undefined;
  return start ? <GlasstearLoop start={start} paused={paused} /> : <PreviewPending />;
}

function GlasstearLoop({ start, paused = false }: { start: GlasstearRequest; paused?: boolean }) {
  const [seconds, setSeconds] = useState(0);
  const course = useMemo(() => quench(start.head_mm, start.cooling), [start.head_mm, start.cooling]);
  useFrameLoop(!paused, (dt) => setSeconds((seconds + dt) % PREVIEW.again));
  const clock = Math.min(1, seconds / PREVIEW.cold);
  const share = Math.min(1, (seconds - PREVIEW.struck) / BREAK_S);
  const hit: Hit | null = share >= 0 ? { place: "tail", bursts: true, share } : null;
  return <DropView setup={start} moment={momentAt(course, clock)} cold={clock === 1} hit={hit} />;
}

/** Which of the page's sentences fits the drop just now. */
function phaseOf(clock: number, moment: Moment, hit: Hit | null): string {
  if (hit) return `${hit.place}_${hit.bursts ? "bursts" : "holds"}`;
  if (clock === 0) return "hot";
  if (clock === 1) return "cold";
  if (moment.temps_c[SHELLS - 1] > FREEZE_C) return "runny";
  // Cooled hard, the first skin wants to shrink over a hot, wide core, and is pulled for a moment.
  if (Math.round(moment.surface_mpa) > 0) return "pulled";
  return moment.temps_c[0] > FREEZE_C ? "shell" : "frozen";
}

/** What the drop is doing, or what the blow did. */
function useStatus(setup: Setup, shown: DropFigures, clock: number, moment: Moment, hit: Hit | null): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 0) => formatNumber(value, digits, locale);
  const tail = hit?.place === "tail";
  const skin = tail ? shown.tail_skin_mm : shown.head_skin_mm;
  // No crack is deeper than the tail is thick.
  const crack = tail ? Math.min(setup.depth_mm, setup.tail_mm) : setup.depth_mm;
  // A third digit where two would show the crack and the skin alike.
  const digits = Math.abs(crack - skin) < 0.01 ? 3 : 2;
  const words: Record<string, string> = {
    hot: n(HOT_C),
    seconds: n(moment.seconds, 1),
    outer: n(moment.temps_c[SHELLS - 1]),
    inner: n(moment.temps_c[0]),
    squeeze: n(Math.max(0, -moment.surface_mpa)),
    skin_pull: n(moment.surface_mpa),
    pull: n(shown.pull_mpa),
    depth: n(crack, digits),
    skin: n(skin, digits),
    micro: n(shown.burst_us),
  };
  return t(`experiments.glasstear.play.status.${phaseOf(clock, moment, hit)}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** How deep the crack goes, how thick the drop is, and how fast it cools. */
function Controls({ setup, onChange }: { setup: Setup; onChange: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.glasstear.play.${key}`);
  return (
    <>
      <SliderField
        label={p("depth")}
        unit="mm"
        value={setup.depth_mm}
        min={DEPTH[0]}
        max={DEPTH[1]}
        step={0.01}
        digits={2}
        log
        hint={p("depth_hint")}
        onChange={(v) => onChange({ depth_mm: clamp(Math.round(100 * v) / 100, DEPTH) })}
      />
      <SliderField
        label={p("head")}
        unit="mm"
        value={setup.head_mm}
        min={HEAD[0]}
        max={HEAD[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ head_mm: clamp(v, HEAD) })}
      />
      <SliderField
        label={p("tail")}
        unit="mm"
        value={setup.tail_mm}
        min={TAIL[0]}
        max={TAIL[1]}
        step={0.1}
        digits={1}
        hint={p("tail_hint")}
        onChange={(v) => onChange({ tail_mm: clamp(v, TAIL) })}
      />
      <SliderField
        label={p("cooling")}
        unit="W/(m²·K)"
        value={setup.cooling}
        min={COOLING[0]}
        max={COOLING[1]}
        step={10}
        digits={0}
        log
        hint={p("cooling_hint")}
        onChange={(v) => onChange({ cooling: clamp(Math.round(v / 10) * 10, COOLING) })}
      />
    </>
  );
}

/** What is left in the cold drop, whatever the clock shows. */
function GlasstearTiles({ shown }: { shown: DropFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string): Tile => ({
    key,
    label: t(`experiments.glasstear.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("squeeze", shown.squeeze_mpa, 0, "MPa"),
        tile("pull", shown.pull_mpa, 0, "MPa"),
        tile("head_skin", shown.head_skin_mm, 2, "mm"),
        tile("tail_skin", shown.tail_skin_mm, 2, "mm"),
        tile("bears", shown.bears_mpa, 0, "MPa"),
        tile("frozen", shown.frozen_s, 1, "s"),
      ]}
    />
  );
}

function GlasstearPlay({ start }: { start: GlasstearRequest }) {
  const { t } = useTranslation();
  // The cold drop lies ready to be struck; the quench waits for its button.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [clock, setClock] = useState(1);
  const [hit, setHit] = useState<Hit | null>(null);
  const course = useMemo(() => quench(setup.head_mm, setup.cooling), [setup.head_mm, setup.cooling]);
  const shown = figures(setup, course);
  const moment = momentAt(course, clock);
  const status = useStatus(setup, shown, clock, moment, hit);

  const breaking = hit !== null && hit.bursts && hit.share < 1;
  useFrameLoop(running || breaking, (dt) => {
    if (breaking) {
      setHit({ ...hit, share: Math.min(1, hit.share + dt / BREAK_S) });
      return;
    }
    const next = clock + dt / QUENCH_S;
    // A hair short of the end is the end.
    const over = next > 1 - 1e-9;
    setClock(over ? 1 : next);
    if (over) setRunning(false);
  });

  /** Starts or stops the quench; a cold or a broken drop gives way to a new, hot one. */
  const run = (on: boolean) => {
    if (on && clock >= 1) setClock(0);
    if (on) setHit(null);
    setRunning(on);
  };
  /** Every blow meets a whole, cold drop. */
  const strike = (place: Hit["place"]) => {
    const bursts = place === "head" ? shown.head_bursts : shown.tail_bursts;
    setRunning(false);
    setClock(1);
    setHit({ place, bursts, share: bursts && prefersReducedMotion(false) ? 1 : 0 });
  };
  const change: Change = (next) => {
    setHit(null);
    setSetup({ ...setup, ...next });
  };
  const restart = () => {
    setHit(null);
    setClock(0);
  };

  // A check case's "Set it up": its drop, cold and whole.
  useCheckSetting("glasstear", (setting) => {
    setRunning(false);
    setClock(1);
    setHit(null);
    setSetup(setupFrom(setup, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.glasstear.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && clock < 1} onRunningChange={run} />
          <RestartButton onClick={restart} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button size="sm" variant="secondary" onClick={() => strike("head")}>
            <Hammer className="size-4" aria-hidden />
            {p("strike_head")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => strike("tail")}>
            <Scissors className="size-4" aria-hidden />
            {p("nick_tail")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <DropView setup={setup} moment={moment} cold={clock === 1} hit={hit} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <StressChart setup={setup} moment={moment} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls setup={setup} onChange={change} />
          <GlasstearTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
