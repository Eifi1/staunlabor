import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MobileRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mobile";
import { ExhibitFrame } from "./exhibit-frame";
import { MobileComputed, MobileModel, MobileTrick } from "./mobile-sections";
import { LEAF_NAMES, MobileView, type Pose } from "./mobile-views";
import { startsRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  BAILS_CM,
  figures,
  LEAVES_G,
  LENGTHS_CM,
  PUZZLES,
  RODS_G_PER_CM,
  type Mobile,
  type MobileFigures,
} from "./simulate/mobile";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long the drawing takes from one rest to the next, and how long the preview shows each, seconds. */
const MOVE_S = 0.8;
const PREVIEW_STEP_S = 2.4;
/** The rod and the leaf chosen as the page opens: rod 4 and leaf E, whose gram tilts three rods. */
const OPENS_WITH = { rod: 3, leaf: 4 } as const;
/** How near its rod's ends a thread can be shifted, cm. */
const MARGIN_CM = 1;
/** What a puzzle starts from: a gram everywhere. */
const PUZZLE_LEAVES = [1, 1, 1, 1, 1] as const;
/** A tilt this small has no lower end worth naming, degrees. */
const NO_TILT_DEG = 0.05;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));
const withAt = (values: readonly number[], at: number, value: number) => values.map((v, i) => (i === at ? value : v));

/** The mobile at rest. */
const restOf = (mobile: Mobile): Pose => ({
  threads: mobile.threads_cm,
  tilts: figures(mobile).rods.map((rod) => rod.tilt_deg),
});

/** The same mobile with every thread where its rod hangs level. */
const balanced = (mobile: Mobile): Mobile => ({
  ...mobile,
  threads_cm: figures(mobile).rods.map((rod) => rod.level_cm),
});

/** `share` of the way from one pose to the other, starting and ending gently. */
function between(from: Pose, to: Pose, share: number): Pose {
  const eased = share * share * (3 - 2 * share);
  const mix = (a: readonly number[], b: readonly number[]) => a.map((v, i) => v + (b[i] - v) * eased);
  return { threads: mix(from.threads, to.threads), tilts: mix(from.tilts, to.tilts) };
}

/** The mobile a check case asks for, over the reader's. */
function mobileFrom(current: Mobile, setting: CheckSetting): Mobile {
  return {
    leaves_g: current.leaves_g.map((g, i) => settingNumber(setting, `leaf_${LEAF_NAMES[i].toLowerCase()}`, g)),
    threads_cm: current.threads_cm.map((p, k) => settingNumber(setting, `thread_${k + 1}`, p)),
    bail_cm: settingNumber(setting, "bail_cm", current.bail_cm),
    rod_g_per_cm: settingNumber(setting, "rod_g_per_cm", current.rod_g_per_cm),
  };
}

/**
 * The drawing on its way to `mobile`'s rest: `leave` keeps the pose of the moment, from which it then goes over. Only
 * the way is drawn, not computed; a reader who asked for reduced motion sees the rest at once.
 */
function useSettling(mobile: Mobile, running: boolean) {
  const [way, setWay] = useState<{ from: Pose; share: number } | null>(null);
  const rest = restOf(mobile);
  const pose = way ? between(way.from, rest, way.share) : rest;
  useFrameLoop(running && way !== null, (dt) => {
    setWay((now) => {
      const share = (now?.share ?? 1) + dt / MOVE_S;
      return now && share < 1 ? { from: now.from, share } : null;
    });
  });
  const leave = () => setWay(startsRunning() ? { from: pose, share: 0 } : null);
  return { pose, leave };
}

/**
 * The mobile (`experiments.mobile`): four rods and five leaves, each rod tilted by what hangs on it, the threads to be
 * shifted until all hang level, from the browser port (`simulate/mobile.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MobilePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.mobile as MobileRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="mobile"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mobile.at.rods")}</p>
          <p>{t("experiments.mobile.at.you")}</p>
        </>
      }
      whatHappens={<MobileModel />}
      computed={<MobileComputed />}
      sweetSpot={<MobileTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MobilePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A gram more on E, the threads shifted after it, the gram gone again and the threads back, for the overview. */
export function MobilePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mobile as MobileRequest | undefined;
  return start ? <MobileDemo start={start} paused={paused} /> : <PreviewPending />;
}

function MobileDemo({ start, paused }: { start: Mobile; paused: boolean }) {
  const steps = useMemo(() => {
    const more = { ...start, leaves_g: withAt(start.leaves_g, OPENS_WITH.leaf, start.leaves_g[OPENS_WITH.leaf] + 1) };
    return [start, more, balanced(more), { ...balanced(more), leaves_g: start.leaves_g }];
  }, [start]);
  const [step, setStep] = useState(0);
  const [clock, setClock] = useState(0);
  const { pose, leave } = useSettling(steps[step], !paused);
  useFrameLoop(!paused, (dt) => {
    if (clock + dt < PREVIEW_STEP_S) {
      setClock(clock + dt);
      return;
    }
    leave();
    setClock(0);
    setStep((step + 1) % steps.length);
  });
  return <MobileView mobile={steps[step]} pose={pose} rod={null} leaf={OPENS_WITH.leaf} />;
}

/** The weight of the chosen leaf, the thread of the chosen rod, the bails and the rods' own weight. */
function MobileControls({
  mobile,
  onMobile,
  rod,
  onRod,
  leaf,
  onLeaf,
}: {
  mobile: Mobile;
  onMobile: (next: Partial<Mobile>) => void;
  rod: number;
  onRod: (rod: number) => void;
  leaf: number;
  onLeaf: (leaf: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.mobile.play.${key}`, o);
  const reach = [MARGIN_CM, LENGTHS_CM[rod] - MARGIN_CM] as const;
  return (
    <>
      <ToggleGroup
        label={p("which_leaf")}
        labelPlacement="above"
        size="sm"
        value={String(leaf)}
        onChange={(v: string) => onLeaf(Number(v))}
        options={LEAF_NAMES.map((name, i) => ({ value: String(i), label: name }))}
      />
      <SliderField
        label={p("leaf", { leaf: LEAF_NAMES[leaf] })}
        unit="g"
        value={mobile.leaves_g[leaf]}
        min={LEAVES_G[0]}
        max={LEAVES_G[1]}
        step={1}
        digits={0}
        onChange={(v) => onMobile({ leaves_g: withAt(mobile.leaves_g, leaf, Math.round(clamp(v, LEAVES_G))) })}
      />
      <ToggleGroup
        label={p("which_rod")}
        labelPlacement="above"
        size="sm"
        value={String(rod)}
        onChange={(v: string) => onRod(Number(v))}
        options={LENGTHS_CM.map((_, k) => ({ value: String(k), label: String(k + 1) }))}
      />
      <SliderField
        label={p("thread", { rod: String(rod + 1) })}
        unit="cm"
        value={mobile.threads_cm[rod]}
        min={reach[0]}
        max={reach[1]}
        step={0.1}
        digits={1}
        hint={p("thread_hint")}
        onChange={(v) => onMobile({ threads_cm: withAt(mobile.threads_cm, rod, clamp(v, reach)) })}
      />
      <SliderField
        label={p("bail")}
        unit="cm"
        value={mobile.bail_cm}
        min={BAILS_CM[0]}
        max={BAILS_CM[1]}
        step={0.5}
        digits={1}
        hint={p("bail_hint")}
        onChange={(v) => onMobile({ bail_cm: clamp(v, BAILS_CM) })}
      />
      <SliderField
        label={p("own")}
        unit="g/cm"
        value={mobile.rod_g_per_cm}
        min={RODS_G_PER_CM[0]}
        max={RODS_G_PER_CM[1]}
        step={0.01}
        digits={2}
        hint={p("own_hint")}
        onChange={(v) => onMobile({ rod_g_per_cm: clamp(v, RODS_G_PER_CM) })}
      />
    </>
  );
}

/** How many rods hang level, in words, and the chosen rod's numbers. */
function MobileReadout({ shown, rod, puzzle }: { shown: MobileFigures; rod: number; puzzle: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.mobile.play.${key}`, o);
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const { left_g, right_g, tilt_deg, level_cm } = shown.rods[rod];
  const all = shown.level === shown.rods.length;
  const status = puzzle === null ? (all ? "level" : "tilted") : all ? "solved" : "puzzle";
  const total = shown.rods[0].carried_g;
  const name = { rod: String(rod + 1) };
  /** Whole grams without a decimal; the rods' own weight adds a fraction. */
  const digits = (grams: number) => (Number.isInteger(grams) ? 0 : 1);
  const lower = tilt_deg < 0 ? "down_left" : "down_right";
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${status}`, {
          total: n(total, digits(total)),
          done: String(shown.level),
          rod: String(shown.steepest + 1),
          tilt: n(Math.abs(shown.rods[shown.steepest].tilt_deg), 1),
          n: String((puzzle ?? 0) + 1),
          of: String(PUZZLES.length),
        })}
      </p>
      <Figures
        tiles={[
          { key: "left", label: p("left", name), value: left_g, digits: digits(left_g), unit: "g" },
          { key: "right", label: p("right", name), value: right_g, digits: digits(right_g), unit: "g" },
          {
            key: "tilt",
            label: p("tilt", name),
            value: Math.abs(tilt_deg),
            digits: 1,
            unit: "°",
            note: Math.abs(tilt_deg) < NO_TILT_DEG ? undefined : p(lower),
          },
          { key: "level", label: p("level_at"), value: level_cm, digits: 1, unit: "cm", note: p("level_note") },
          { key: "total", label: p("total"), value: total, digits: digits(total), unit: "g" },
        ]}
      />
    </>
  );
}

function MobilePlay({ start }: { start: Mobile }) {
  const { t } = useTranslation();
  const [mobile, setMobile] = useState<Mobile>(start);
  const [rod, setRod] = useState<number>(OPENS_WITH.rod);
  const [leaf, setLeaf] = useState<number>(OPENS_WITH.leaf);
  /** Which puzzle is being solved; a thread shifted or rods with a weight end it. */
  const [puzzle, setPuzzle] = useState<number | null>(null);
  const [lastPuzzle, setLastPuzzle] = useState(-1);
  const { pose, leave } = useSettling(mobile, true);
  const p = (key: string, o?: Record<string, string>) => t(`experiments.mobile.play.${key}`, o);

  const show = (next: Mobile, solving: number | null) => {
    leave();
    setMobile(next);
    setPuzzle(solving);
  };
  const change = (next: Partial<Mobile>) =>
    show({ ...mobile, ...next }, next.threads_cm || next.rod_g_per_cm !== undefined ? null : puzzle);
  const nextPuzzle = () => {
    const next = (lastPuzzle + 1) % PUZZLES.length;
    setLastPuzzle(next);
    show({ leaves_g: PUZZLE_LEAVES, threads_cm: PUZZLES[next], bail_cm: start.bail_cm, rod_g_per_cm: 0 }, next);
  };

  // A check case's "Set it up": its mobile and the rod whose numbers it speaks of.
  useCheckSetting("mobile", (setting) => {
    show(mobileFrom(mobile, setting), null);
    setRod(settingNumber(setting, "rod", rod + 1) - 1);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={mobile.leaves_g[leaf] >= LEAVES_G[1]}
            aria-label={p("more", { leaf: LEAF_NAMES[leaf] })}
            onClick={() =>
              change({ leaves_g: withAt(mobile.leaves_g, leaf, clamp(mobile.leaves_g[leaf] + 1, LEAVES_G)) })
            }
          >
            +1 g
          </Button>
          <Button variant="secondary" size="sm" onClick={() => show(balanced(mobile), null)}>
            {p("balance")}
          </Button>
          <Button variant="secondary" size="sm" onClick={nextPuzzle}>
            {p("puzzle")}
          </Button>
          <RestartButton onClick={() => show(start, null)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <MobileView mobile={mobile} pose={pose} rod={rod} leaf={leaf} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MobileReadout shown={figures(mobile)} rod={rod} puzzle={puzzle} />
          <MobileControls mobile={mobile} onMobile={change} rod={rod} onRod={setRod} leaf={leaf} onLeaf={setLeaf} />
        </div>
      </div>
    </WidgetCard>
  );
}
