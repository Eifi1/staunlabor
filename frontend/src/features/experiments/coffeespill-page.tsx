import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CoffeespillRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/coffeespill";
import { CoffeespillComputed, CoffeespillModel, CoffeespillTrick } from "./coffeespill-sections";
import { PaceChart, SceneView, WaveChart } from "./coffeespill-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ACROSS_CM,
  DEPTH_CM,
  DYING,
  SECOND_MM,
  STEPS_HZ,
  SWAY_MM,
  figures,
  type SpillFigures,
  type Walk,
} from "./simulate/coffeespill";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a walk that does not spill is shown, s. */
const SHOWN_S = 12;
const SPEEDS = [0.25, 1] as const;
/** What each button changes about the page's start: one thing each, the first nothing. */
const CHANGES = {
  mug: {},
  narrow: { across_cm: 5 },
  bowl: { across_cm: 25 },
  // Han's value from a flat vessel, which damped at 1.025 or 2.23 without foam: `play.dying_hint` says so.
  foam: { dying: 2.93 },
  smooth: { second_mm: 0 },
} as const;
type Change = keyof typeof CHANGES;
/** The preview: where in the walk it begins, s, its pace, and how long the spill is looked at, s of the walk. */
const PREVIEW = { start: 1, pace: 0.25, rest: 0.6 } as const;

type Translate = (key: string, values?: Record<string, string>) => string;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The walk a check case asks for, over the reader's. */
function walkFrom(now: Walk, setting: CheckSetting): Walk {
  const n = (key: keyof Walk, ends: readonly [number, number]) => clamp(settingNumber(setting, key, now[key]), ends);
  return {
    across_cm: n("across_cm", ACROSS_CM),
    depth_cm: n("depth_cm", DEPTH_CM),
    steps_hz: n("steps_hz", STEPS_HZ),
    sway_mm: n("sway_mm", SWAY_MM),
    second_mm: n("second_mm", SECOND_MM),
    dying: n("dying", DYING),
  };
}

/**
 * Why coffee spills (`experiments.coffeespill`): the coffee in a carried cup swings nearly twice with every step, and the
 * small second beat of the hand meets it. From the browser port (`simulate/coffeespill.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CoffeespillPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.coffeespill as CoffeespillRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="coffeespill"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.coffeespill.at.corridor")}</p>
          <p>{t("experiments.coffeespill.at.page")}</p>
        </>
      }
      whatHappens={<CoffeespillModel />}
      computed={<CoffeespillComputed />}
      sweetSpot={<CoffeespillTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CoffeespillPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The mug carried until it spills, slowed down, again and again, for the overview. */
export function CoffeespillPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.coffeespill as CoffeespillRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused }: { start: Walk } & PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.start);
  const shown = useMemo(() => figures(start), [start]);
  const round = (shown.spill_s ?? SHOWN_S) + PREVIEW.rest;
  useFrameLoop(running, (dt) => setClock((c) => (c + dt * PREVIEW.pace) % round));
  return <SceneView walk={start} shown={shown} t={Math.min(clock, round - PREVIEW.rest)} />;
}

/** What the reader is told: with which step it spills and which beat does it, or how far the wave stays under the rim. */
function statusOf(t: Translate, walk: Walk, shown: SpillFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values?: Record<string, string>) => t(`experiments.coffeespill.play.status.${key}`, values);
  const most = n(shown.most_mm, 1);
  if (shown.spill_s === null || shown.spill_step === null) {
    return s(shown.most_mm < shown.rim_mm ? "dry" : "late", { most, rim: n(shown.rim_mm, 0) });
  }
  const spills = s("spills", { step: String(shown.spill_step), s: n(shown.spill_s, 1) });
  if (shown.most_mm < shown.rim_mm) return `${spills} ${s("start", { most })}`;
  const second = shown.second_mm > shown.steps_mm;
  const beat = n(second ? shown.second_hz : walk.steps_hz, 1);
  return `${spills} ${s(second ? "second" : "steps", { beat, own: n(shown.slosh_hz, 1) })}`;
}

/** The cup, the coffee, the walk, the hand's two ways and how fast a wave dies away. */
function SpillSliders({ walk, shown, onWalk }: { walk: Walk; shown: SpillFigures; onWalk: (next: Walk) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.coffeespill.play.${key}`);
  /** What the sliders share: their words, their ends and a typed number held to them. */
  const slider = (key: string, field: keyof Walk, ends: readonly [number, number]) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    value: walk[field],
    min: ends[0],
    max: ends[1],
    onChange: (v: number) => onWalk({ ...walk, [field]: clamp(v, ends) }),
  });
  const worst = shown.worst_hz >= STEPS_HZ[0] && shown.worst_hz <= STEPS_HZ[1] ? [shown.worst_hz] : [];
  return (
    <>
      <SliderField {...slider("pace", "steps_hz", STEPS_HZ)} unit="1/s" step={0.01} digits={2} marks={worst} />
      <SliderField {...slider("across", "across_cm", ACROSS_CM)} unit="cm" step={0.1} digits={1} />
      <SliderField {...slider("depth", "depth_cm", DEPTH_CM)} unit="cm" step={0.1} digits={1} />
      <SliderField {...slider("sway", "sway_mm", SWAY_MM)} unit="mm" step={0.1} digits={1} />
      <SliderField {...slider("second", "second_mm", SECOND_MM)} unit="mm" step={0.05} digits={2} />
      <SliderField {...slider("dying", "dying", DYING)} unit="1/s" step={0.01} digits={2} marks={[0.67, 2.93]} />
    </>
  );
}

/** The two beats beside the coffee's own, and the wave each keeps up. */
function SpillTiles({ shown }: { shown: SpillFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.coffeespill.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "own", label: p("own"), value: shown.slosh_hz, digits: 2, unit: "Hz" },
        { key: "beat", label: p("beat"), value: shown.second_hz, digits: 2, unit: "Hz" },
        { key: "swings", label: p("swings"), value: shown.swings, digits: 2, unit: "×" },
        { key: "worst", label: p("worst"), value: shown.worst_hz, digits: 2, unit: "1/s" },
        { key: "wave_steps", label: p("wave_steps"), value: shown.steps_mm, digits: 1, unit: "mm" },
        { key: "wave_second", label: p("wave_second"), value: shown.second_mm, digits: 1, unit: "mm" },
        { key: "most", label: p("most"), value: shown.most_mm, digits: 1, unit: "mm" },
        { key: "rim", label: p("rim"), value: shown.rim_mm, digits: 0, unit: "mm" },
      ]}
    />
  );
}

function CoffeespillPlay({ start }: { start: Walk }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.coffeespill.${key}`);
  const { running, setRunning } = useRunning({});
  const [walk, setWalk] = useState<Walk>(start);
  const [pace, setPace] = useState<number>(SPEEDS[0]);
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(walk), [walk]);
  const stop = shown.spill_s ?? SHOWN_S;
  const done = clock >= stop;
  useFrameLoop(running && !done, (dt) => setClock((c) => Math.min(stop, c + dt * pace)));

  /** Every change starts the walk anew. */
  const change = (next: Walk) => {
    setWalk(next);
    setClock(0);
  };
  /** Run at the end of a walk starts it anew. */
  const go = (on: boolean) => {
    if (on && done) setClock(0);
    setRunning(on);
  };
  // A check case's "Set it up": the case's cup and walk, from the first step.
  useCheckSetting("coffeespill", (setting) => {
    change(walkFrom(walk, setting));
    return true;
  });
  // The clock may be past a shorter walk for the moment of a change.
  const now = Math.min(clock, stop);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} onRunningChange={go} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(CHANGES) as Change[]).map((key) => (
              <Button key={key} variant="secondary" size="sm" onClick={() => change({ ...start, ...CHANGES[key] })}>
                {p(`play.set_${key}`)}
              </Button>
            ))}
          </div>
          <SpeedToggle speeds={SPEEDS} value={pace} onChange={setPace} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView walk={walk} shown={shown} t={now} />
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <WaveChart walk={walk} shown={shown} t={now} until={stop} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption_wave")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <PaceChart walk={walk} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption_pace")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, walk, shown, locale)}
          </p>
          <SpillSliders walk={walk} shown={shown} onWalk={change} />
          <SpillTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
