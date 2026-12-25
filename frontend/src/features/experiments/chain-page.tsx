import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ChainFountainRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { ChainComputed, ChainModel, ChainTrick } from "./chain-sections";
import { GrowthChart, SceneView, type Shown } from "./chain-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/chain";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FIT_ALPHA,
  FIT_BETA,
  SAMPLES_PER_S,
  THREE_BEADS,
  figures,
  linkAlpha,
  pickedM,
  run,
  type ChainFigures,
  type Fountain,
  type FountainRun,
  type Moment,
} from "./simulate/chain";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The chains to choose: Biggins' fitted ball chain, Biggins and Warner's three-bead link, beads on threads. */
type Kind = "ball" | "beads" | "threads";
const KINDS: Record<Kind, { alpha: number; beta: number }> = {
  ball: { alpha: FIT_ALPHA, beta: FIT_BETA },
  beads: { alpha: linkAlpha(THREE_BEADS), beta: 0 },
  threads: { alpha: 0, beta: 0 },
};
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];

/** The sliders' ends: the drop in m, the push and the pull, the chain's length in m. */
const DROP_M = { lowest: 0.25, highest: 10 } as const;
const ALPHA = { lowest: 0, highest: 0.4 } as const;
const BETA = { lowest: 0, highest: 0.3 } as const;
const CHAIN_M = { lowest: 10, highest: 200 } as const;
/** The preview's loop: the chain let go, then again after this long, s. */
const PREVIEW_S = 6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Every setting a chain can take: the push naught or from a hundredth, push and pull at most ½,
 *  the chain a metre longer than the drop. */
function settled(f: Fountain): Fountain {
  const drop = clamp(f.drop_m, DROP_M.lowest, DROP_M.highest);
  const beta = clamp(f.beta, 0, 0.5);
  const raw = clamp(f.alpha, 0, 0.5 - beta);
  const alpha = raw < 0.005 ? 0 : Math.max(raw, 0.01);
  return { drop_m: drop, alpha, beta, chain_m: clamp(Math.max(f.chain_m, drop + 1), CHAIN_M.lowest, CHAIN_M.highest) };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Fountain, setting: CheckSetting): Fountain {
  const n = (key: keyof Fountain) => settingNumber(setting, key, current[key]);
  return settled({ drop_m: n("drop_m"), alpha: n("alpha"), beta: n("beta"), chain_m: n("chain_m") });
}

const kindOf = (f: Fountain): Kind | "own" =>
  (Object.keys(KINDS) as Kind[]).find(
    (k) => Math.abs(KINDS[k].alpha - f.alpha) < 1e-9 && Math.abs(KINDS[k].beta - f.beta) < 1e-9,
  ) ?? "own";

/** The run's sample at or before `clock`, the engine's own numbers, and the drawing's moment
 *  between two samples, so the chain's dots move smoothly. */
function momentAt(r: FountainRun, clock: number): { now: Moment; shown: Shown } {
  const last = r.t_s.length - 1;
  // The last sample is the run's end, mostly off the samples' beat: from there on, it.
  const i = clock >= r.end.t_s ? last : Math.min(last, Math.floor(clock * SAMPLES_PER_S + 1e-9));
  const now: Moment =
    i === last
      ? r.end
      : {
          t_s: r.t_s[i],
          height_m: r.height_m[i],
          rise_m_s: r.rise_m_s[i],
          fall_m_s: r.fall_m_s[i],
          fallen_m: r.fallen_m[i],
        };
  const j = Math.min(last, i + 1);
  const span = r.t_s[j] - r.t_s[i];
  const w = span > 0 ? clamp((clock - r.t_s[i]) / span, 0, 1) : 0;
  const between = (values: number[]) => values[i] + w * (values[j] - values[i]);
  const height = between(r.height_m);
  const fallen = between(r.fallen_m);
  return {
    now,
    shown: { height_m: height, fallen_m: fallen, picked_m: pickedM({ ...now, height_m: height, fallen_m: fallen }) },
  };
}

/**
 * The chain fountain (`experiments.chain`): a beaker full of ball chain, its end
 * let go to the floor; the chain siphons out and rises over the beaker, pushed
 * by the pile, from the browser port (`simulate/chain.ts`, held to the engine by
 * `simulate.test.ts`). No route: the chain comes with the defaults.
 */
export function ChainPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.chain as ChainFountainRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Fountain | null>(null);
  const held = useHeld();
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="chain"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.chain.at.beaker")}</p>
          <p>{t("experiments.chain.at.rise")}</p>
          <p>{t("experiments.chain.at.mould")}</p>
        </>
      }
      whatHappens={<ChainModel />}
      computed={<ChainComputed />}
      sweetSpot={<ChainTrick fountain={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ChainPlay setup={setup} onSetup={setSetup} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** The page's chain let go again and again, for the overview. */
export function ChainPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.chain as ChainFountainRequest | undefined;
  return start ? <ChainPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the chain at rest, rising, sliding over the rim, or the beaker empty. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Fountain,
  r: FountainRun,
  now: Moment,
  clock: number,
  locale: string,
) {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.chain.play.status.${key}`, values);
  if (clock === 0) return s("ready", { drop: n(setup.drop_m, 2) });
  const values = { t: n(now.t_s, 1), h: n(now.height_m * 100, 1), up: n(now.rise_m_s, 2), down: n(now.fall_m_s, 2) };
  if (r.empty_s !== null && clock >= r.end.t_s) return s("empty", { ...values, t: n(r.empty_s, 1) });
  return s(setup.alpha === 0 ? "flat" : "running", values);
}

/** The chain to choose and the clock's speed, above the views. */
function ChainChoices({
  setup,
  onSetup,
  speed,
  onSpeed,
}: {
  setup: Fountain;
  onSetup: (next: Fountain) => void;
  speed: Speed;
  onSpeed: (s: Speed) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chain.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("chains")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={kindOf(setup)}
        onChange={(v: Kind | "own") => v !== "own" && onSetup(settled({ ...setup, ...KINDS[v] }))}
        options={[
          { value: "ball", label: p("chain_ball") },
          { value: "beads", label: p("chain_beads") },
          { value: "threads", label: p("chain_threads") },
        ]}
      />
      <SpeedToggle speeds={SPEEDS} value={speed} onChange={onSpeed} />
    </div>
  );
}

/** The drop, the push, the pull and the chain's length, what is seen and the figures, in the column beside the views. */
function ChainControls({
  setup,
  onSetup,
  shown,
  status,
  r,
  now,
  held,
}: {
  setup: Fountain;
  onSetup: (next: Fountain) => void;
  shown: ChainFigures;
  status: string;
  r: FountainRun;
  now: Moment;
  held: Held;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.chain.play.${key}`);
  const set = (next: Partial<Fountain>) => onSetup(settled({ ...setup, ...next }));
  return (
    <>
      <SliderField
        label={p("drop")}
        unit="m"
        value={setup.drop_m}
        min={DROP_M.lowest}
        max={DROP_M.highest}
        step={0.01}
        digits={2}
        log
        marks={[1, 1.8]}
        hint={p("drop_hint")}
        onChange={(v) => set({ drop_m: v })}
      />
      <SliderField
        label={p("alpha")}
        unit=""
        value={setup.alpha}
        min={ALPHA.lowest}
        max={ALPHA.highest}
        step={0.01}
        digits={2}
        marks={[FIT_ALPHA, linkAlpha(THREE_BEADS)]}
        hint={p("alpha_hint")}
        onChange={(v) => set({ alpha: v })}
      />
      <SliderField
        label={p("beta")}
        unit=""
        value={setup.beta}
        min={BETA.lowest}
        max={BETA.highest}
        step={0.01}
        digits={2}
        marks={[FIT_BETA]}
        hint={p("beta_hint")}
        onChange={(v) => set({ beta: v })}
      />
      <SliderField
        label={p("length")}
        unit="m"
        value={setup.chain_m}
        min={CHAIN_M.lowest}
        max={CHAIN_M.highest}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("length_hint")}
        onChange={(v) => set({ chain_m: v })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          { key: "height_now", label: p("height_now"), value: now.height_m * 100, digits: 1, unit: "cm" },
          {
            key: "height_end",
            label: p("height_end"),
            value: shown.height_m * 100,
            digits: 1,
            unit: "cm",
            held: !held.shown,
          },
          { key: "rise_now", label: p("rise_now"), value: now.rise_m_s, digits: 2, unit: "m/s" },
          { key: "fall_now", label: p("fall_now"), value: now.fall_m_s, digits: 2, unit: "m/s" },
          { key: "speed_end", label: p("speed_end"), value: shown.speed_m_s, digits: 2, unit: "m/s" },
          { key: "kept", label: p("kept"), value: shown.energy_share * 100, digits: 1, unit: "%" },
          { key: "push", label: p("push"), value: shown.push_n * 1000, digits: 0, unit: "mN" },
          { key: "empty", label: p("empty"), value: r.empty_s, digits: 1, unit: "s" },
        ]}
      />
    </>
  );
}

function ChainPlay({
  setup,
  onSetup,
  held,
  preview = false,
  paused = false,
}: { setup: Fountain; onSetup?: (next: Fountain) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(1);
  // A whole run, a few thousand steps: once per chain, not per frame.
  const r = useMemo(() => run(setup), [setup]);
  const shown = figures(setup);
  const end = r.end.t_s;
  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt > PREVIEW_S ? 0 : c + dt));
      return;
    }
    if (clock + dt * speed >= end) setRunning(false);
    setClock((c) => Math.min(end, c + dt * speed));
  });
  const { now, shown: drawn } = momentAt(r, clock);

  /** Back to the chain at rest in the beaker, its end on the floor. */
  const change = (next: Fountain) => {
    setClock(0);
    onSetup?.(next);
  };
  const runOrPause = (on: boolean) => {
    if (on && clock >= end) setClock(0);
    if (on) held?.show();
    setRunning(on);
  };

  // A check case's "Set it up": its chain, let go at once.
  useCheckSetting("chain", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    runOrPause(true);
    return true;
  });

  const topM = Math.max(shown.height_m, now.height_m) * 1.15 + 0.1 * setup.drop_m;
  const scene = <SceneView dropM={setup.drop_m} topM={topM} shown={drawn} />;
  if (preview || !onSetup || !held) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.chain.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={runOrPause} started={clock > 0} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={runOrPause} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ChainChoices setup={setup} onSetup={change} speed={speed} onSpeed={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {/* The scene sticks on a phone, the chart docks beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              {scene}
              <GrowthChart run={r} steady={shown} clock={clock} />
            </div>
            <figcaption className="text-center text-caption text-muted">
              {`${p("caption")} ${t("experiments.chain.chart.caption")}`}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ChainControls
            setup={setup}
            onSetup={change}
            shown={shown}
            status={statusOf(t, setup, r, now, clock, locale)}
            r={r}
            now={now}
            held={held}
          />
        </div>
      </div>
      <HeldAnswer held={held}>
        <p className="text-sm text-secondary">
          {p("answer", {
            drop: formatNumber(setup.drop_m, 2, locale),
            h: formatNumber(shown.height_m * 100, 1, locale),
          })}
        </p>
      </HeldAnswer>
    </WidgetCard>
  );
}
