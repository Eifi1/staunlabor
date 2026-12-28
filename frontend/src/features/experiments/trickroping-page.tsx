import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TrickropingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/trickroping";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { advance, balance, loop, SHUT_SHARE, type Balance, type Lasso } from "./simulate/trickroping";
import { SIDE } from "./stage";
import { TrickropingComputed, TrickropingModel, TrickropingTrick } from "./trickroping-sections";
import { LassoView, SpeedMap } from "./trickroping-views";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.1 | 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.1, 0.25, 1];
const HAND_HZ = { lowest: 1, highest: 3.5 } as const;
const ROPE_M = { lowest: 3, highest: 8 } as const;
const START_PERCENT = { lowest: 20, highest: 86 } as const;
const GRAM_PER_M = { lowest: 30, highest: 150 } as const;
/** The buttons: a loop with much and one with little of the rope. */
const STARTS = [
  ["large", 0.75],
  ["small", 0.45],
] as const;
/** This near its resting share the loop counts as open. */
const SETTLED = 0.003;
/** The preview: at half of real time the loop grows for 6.5 s, stands open and begins again after these seconds of the lasso's. */
const PREVIEW = { speed: 0.5, again: 8 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The least speed upwards, so that the hand that turns as fast as the text says does hold the loop. */
const upwards = (hz: number) => Math.ceil(100 * hz) / 100;

/** The loop on its way: its share of the rope, its turns so far, and for how long, s. */
interface Spin {
  share: number;
  turns: number;
  time: number;
}

const beginning = (lasso: Lasso): Spin => ({ share: lasso.start_share, turns: 0, time: 0 });

/** The loop when all has come to rest: open, or shut. */
function endOf(lasso: Lasso, share: number): number {
  const { open_share: open, tipping_share: tipping } = balance(lasso);
  return open > 0 && share >= tipping ? open : SHUT_SHARE;
}

/** The lasso a check case asks for, over the reader's. */
function setupFrom(current: Lasso, setting: CheckSetting): Lasso {
  const n = (key: keyof Lasso) => settingNumber(setting, key, current[key]);
  return {
    rope_m: n("rope_m"),
    gram_per_m: n("gram_per_m"),
    hand_hz: n("hand_hz"),
    start_share: n("start_share"),
  };
}

/** What is happening: not yet spinning, growing, getting smaller, open, or fallen shut and why. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  lasso: Lasso,
  shown: Balance,
  spin: Spin | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.trickroping.play.status.${key}`, values);
  if (!spin) return say("ready", { share: n(100 * lasso.start_share, 0) });
  const { share } = spin;
  if (share <= SHUT_SHARE) {
    return shown.open_share > 0
      ? say("shut_small", { edge: n(100 * shown.tipping_share, 1) })
      : say("shut_slow", { least: n(upwards(shown.least_hz), 2) });
  }
  const now = loop(lasso, share);
  if (shown.open_share > 0 && Math.abs(share - shown.open_share) < SETTLED) {
    return say("open", { share: n(100 * share, 0), across: n(2 * now.radius_m, 2), angle: n(now.angle_deg, 0) });
  }
  return say(now.spin_n > now.carry_n ? "grows" : "shrinks", { share: n(100 * share, 0) });
}

/**
 * The lasso that lies flat in the air (`experiments.trickroping`): a loop of rope spun level under the hand, from the browser port
 * (`simulate/trickroping.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TrickropingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.trickroping as TrickropingRequest | undefined) ?? null;
  const [chosen, setLasso] = useState<Lasso | null>(null);
  const lasso = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="trickroping"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.trickroping.at.rope")}</p>
          <p>{t("experiments.trickroping.at.spin")}</p>
        </>
      }
      whatHappens={<TrickropingModel />}
      computed={<TrickropingComputed />}
      sweetSpot={<TrickropingTrick lasso={start} />}
    >
      {defaults.isPending || !lasso ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TrickropingPlay lasso={lasso} onLasso={setLasso} />
      )}
    </ExhibitFrame>
  );
}

/** The loop growing to its size, again and again, for the overview. */
export function TrickropingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.trickroping as TrickropingRequest | undefined;
  return start ? <TrickropingPlay lasso={start} preview paused={paused} /> : <PreviewPending />;
}

/** The lasso's sliders, what is happening and the figures, in the column beside the views. */
function TrickropingControls({
  lasso,
  onLasso,
  share,
  shown,
  status,
}: {
  lasso: Lasso;
  onLasso: (next: Lasso) => void;
  share: number;
  shown: Balance;
  status: string;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.trickroping.play.${key}`);
  const now = loop(lasso, share);
  const holds = shown.open_share > 0;
  const slider = (key: keyof Lasso, unit: string, range: { lowest: number; highest: number }, by = 1) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: lasso[key] * by,
    onChange: (v: number) => onLasso({ ...lasso, [key]: clamp(v, range.lowest, range.highest) / by }),
  });
  return (
    <>
      <SliderField {...slider("hand_hz", p("per_second"), HAND_HZ)} step={0.05} digits={2} marks={[2]} />
      <SliderField {...slider("start_share", "%", START_PERCENT, 100)} step={1} digits={0} marks={[60]} />
      <SliderField {...slider("rope_m", "m", ROPE_M)} step={0.1} digits={1} marks={[4.6]} />
      <SliderField {...slider("gram_per_m", "g/m", GRAM_PER_M)} step={5} digits={0} marks={[60]} />
      {/* Three lines kept free: the sentences differ in length, and the figures below would jump. */}
      <StatusLine className="min-h-[3lh] text-sm font-medium text-primary">{status}</StatusLine>
      <Figures
        tiles={[
          { key: "least", label: p("least"), value: upwards(shown.least_hz), digits: 2, unit: p("per_second") },
          { key: "open", label: p("open"), value: holds ? 100 * shown.open_share : null, digits: 0, unit: "%" },
          { key: "edge", label: p("edge"), value: holds ? 100 * shown.tipping_share : null, digits: 0, unit: "%" },
          { key: "angle", label: p("angle"), value: now.angle_deg, digits: 0, unit: "°" },
          { key: "spin", label: p("spin_n"), value: now.spin_n, digits: 1, unit: "N" },
          { key: "carry", label: p("carry_n"), value: now.carry_n, digits: 1, unit: "N" },
          { key: "speed", label: p("rope_speed"), value: now.speed_m_s, digits: 1, unit: "m/s" },
        ]}
      />
    </>
  );
}

function TrickropingPlay({
  lasso,
  onLasso,
  preview = false,
  paused = false,
}: { lasso: Lasso; onLasso?: (next: Lasso) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [spin, setSpin] = useState<Spin | null>(null);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const shown = balance(lasso);
  const share = spin?.share ?? lasso.start_share;

  useFrameLoop(running, (dt) => {
    const by = dt * (preview ? PREVIEW.speed : speed);
    const from = spin ?? beginning(lasso);
    if (preview && from.time >= PREVIEW.again) {
      setSpin(beginning(lasso));
      return;
    }
    const next = advance(lasso, from.share, by);
    if (next <= SHUT_SHARE && !preview) setRunning(false);
    setSpin({ share: next, turns: from.turns + lasso.hand_hz * by, time: from.time + by });
  });

  /** From the start's loop on; for a reader who asked for reduced motion, straight to where it ends. */
  const begin = () => {
    const moves = startsRunning();
    const from = beginning(lasso);
    setSpin(moves ? from : { ...from, share: endOf(lasso, from.share) });
    setRunning(moves);
  };
  const shut = share <= SHUT_SHARE;
  const run = (next: boolean) => {
    if (next && (!spin || shut)) begin();
    else setRunning(next);
  };
  /** Another lasso: laid out afresh. */
  const change = (next: Lasso) => {
    setRunning(false);
    setSpin(null);
    onLasso?.(next);
  };
  /** A slider: the hand's speed and the rope's mass act on the spinning loop, all else lays the lasso out afresh. */
  const adjust = (next: Lasso) => {
    if (!spin || shut || next.rope_m !== lasso.rope_m || next.start_share !== lasso.start_share) {
      change(next);
      return;
    }
    onLasso?.(next);
    if (!startsRunning()) setSpin({ ...spin, share: endOf(next, spin.share) });
  };

  // A check case's "Set it up": its lasso.
  useCheckSetting("trickroping", (setting) => {
    if (preview || !onLasso) return false;
    change(setupFrom(lasso, setting));
    return true;
  });

  const scene = <LassoView lasso={lasso} share={share} turns={spin?.turns ?? 0} />;
  if (preview || !onLasso) return scene;

  const p = (key: string) => t(`experiments.trickroping.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={begin}>
            {p("begin")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={spin !== null && !shut} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="flex flex-wrap gap-2">
            {STARTS.map(([key, start]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => change({ ...lasso, start_share: start })}>
                {p(`starts.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <SpeedMap lasso={lasso} share={share} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.trickroping.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TrickropingControls
            lasso={lasso}
            onLasso={adjust}
            share={share}
            shown={shown}
            status={statusOf(t, lasso, shown, spin, locale)}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
