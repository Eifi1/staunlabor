import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TrampolineRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/trampoline";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, type Jump, type Jumper, type TrampolineFigures } from "./simulate/trampoline";
import { SIDE } from "./stage";
import { TrampolineComputed, TrampolineModel, TrampolineTrick } from "./trampoline-sections";
import { HeightsChart, SceneView } from "./trampoline-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the stretch, cm; its moment and the loss, percent; the mass, kg; the first fall, m. */
const STRETCH_CM = [0, 15] as const;
const MOMENT_PCT = [0, 100] as const;
const LOSS_PCT = [0, 30] as const;
const MASS_KG = [40, 110] as const;
const FIRST_M = [0.1, 4.5] as const;
const SPEEDS = [1, 0.25] as const;
/** The preview plays the last jumps of the page's row, over and over. */
const PREVIEW_FROM = 17;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

const lasts = (jump: Jump) => jump.fall_s + jump.before_s + jump.after_s + jump.rise_s;

/** The share of a jump's time that is over when the mat is deepest. */
const deepest = (jump: Jump) => (jump.fall_s + jump.lowest_s) / lasts(jump);

/** How many jumps `jumper`'s row has: twenty, or fewer where the mat would touch the floor. */
const jumpsOf = (jumper: Jumper) => figures(jumper, 0).heights_m.length - 1;

/** Where the page opens: the last jump, the mat at its deepest. */
function opening(jumper: Jumper): number {
  const last = jumpsOf(jumper) - 1;
  return last + deepest(figures(jumper, last).jump);
}

/** The jumper a check case asks for, over the reader's. */
function jumperFrom(current: Jumper, setting: CheckSetting): Jumper {
  const n = (key: keyof Jumper) => settingNumber(setting, key, current[key]);
  return {
    mass_kg: n("mass_kg"),
    stretch_m: n("stretch_m"),
    moment: n("moment"),
    loss: n("loss"),
    first_m: n("first_m"),
  };
}

/**
 * Higher with every jump (`experiments.trampoline`): a body on a trampoline whose legs stretch once in every contact, from the browser
 * port (`simulate/trampoline.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TrampolinePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.trampoline as TrampolineRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="trampoline"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.trampoline.at.mat")}</p>
          <p>{t("experiments.trampoline.at.you")}</p>
          <p>{t("experiments.trampoline.at.real")}</p>
        </>
      }
      whatHappens={<TrampolineModel />}
      computed={<TrampolineComputed />}
      sweetSpot={<TrampolineTrick jumper={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TrampolinePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The highest jumps, over and over, for the overview. */
export function TrampolinePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.trampoline as TrampolineRequest | undefined;
  return start ? <TrampolinePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the first highest point, a jump's gain and loss, the row's end or the floor. */
function useStatus(shown: TrampolineFigures, at: number): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const { jump } = shown;
  const last = shown.heights_m.length - 1;
  const key = at === 0 ? "start" : shown.floor ? "floor" : at >= last ? "end" : "jump";
  return t(`experiments.trampoline.play.status.${key}`, {
    number: n(shown.number, 0),
    from: n(jump.from_m, 2),
    peak: n(jump.peak, 1),
    lift: n(100 * jump.lift_m, 0),
    lost: n(100 * jump.lost_m, 0),
    next: n(jump.next_m, 2),
    deep: n(jump.lowest_m, 2),
  });
}

function TrampolineSliders({ jumper, onJumper }: { jumper: Jumper; onJumper: (next: Jumper) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.trampoline.play.${key}`);
  return (
    <>
      <SliderField
        label={p("stretch")}
        unit="cm"
        value={100 * jumper.stretch_m}
        min={STRETCH_CM[0]}
        max={STRETCH_CM[1]}
        step={1}
        digits={0}
        hint={p("stretch_hint")}
        onChange={(v) => onJumper({ ...jumper, stretch_m: clamp(v, STRETCH_CM) / 100 })}
      />
      <SliderField
        label={p("moment")}
        unit="%"
        value={100 * jumper.moment}
        min={MOMENT_PCT[0]}
        max={MOMENT_PCT[1]}
        step={5}
        digits={0}
        hint={p("moment_hint")}
        onChange={(v) => onJumper({ ...jumper, moment: clamp(v, MOMENT_PCT) / 100 })}
      />
      <SliderField
        label={p("loss")}
        unit="%"
        value={100 * jumper.loss}
        min={LOSS_PCT[0]}
        max={LOSS_PCT[1]}
        step={1}
        digits={0}
        hint={p("loss_hint")}
        onChange={(v) => onJumper({ ...jumper, loss: clamp(v, LOSS_PCT) / 100 })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={jumper.mass_kg}
        min={MASS_KG[0]}
        max={MASS_KG[1]}
        step={1}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onJumper({ ...jumper, mass_kg: clamp(v, MASS_KG) })}
      />
      <SliderField
        label={p("first")}
        unit="m"
        value={jumper.first_m}
        min={FIRST_M[0]}
        max={FIRST_M[1]}
        step={0.1}
        digits={1}
        hint={p("first_hint")}
        onChange={(v) => onJumper({ ...jumper, first_m: clamp(v, FIRST_M) })}
      />
    </>
  );
}

function TrampolineTiles({ shown }: { shown: TrampolineFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.trampoline.play.${key}`, o);
  const { jump } = shown;
  return (
    <Figures
      title={p("tiles", { number: formatNumber(shown.number, 0, locale) })}
      tiles={[
        { key: "peak", label: p("peak_tile"), value: jump.peak, digits: 1, unit: "×", note: p("peak_note") },
        {
          key: "deep",
          label: p("deep_tile"),
          value: jump.lowest_m,
          digits: 2,
          unit: "m",
          note: p("deep_note", { time: formatNumber(jump.lowest_s, 2, locale) }),
        },
        { key: "work", label: p("work_tile"), value: jump.work_j, digits: 0, unit: "J" },
        { key: "lift", label: p("lift_tile"), value: 100 * jump.lift_m, digits: 0, unit: "cm" },
        { key: "lost", label: p("lost_tile"), value: 100 * jump.lost_m, digits: 0, unit: "cm" },
        { key: "contact", label: p("contact_tile"), value: jump.before_s + jump.after_s, digits: 2, unit: "s" },
        { key: "flight", label: p("flight_tile"), value: jump.fall_s + jump.rise_s, digits: 2, unit: "s" },
        {
          key: "level",
          label: p("level_tile"),
          value: shown.level_m,
          digits: 1,
          unit: "m",
          note: p(shown.level_m === null ? "level_none" : "level_note"),
        },
      ]}
    />
  );
}

function TrampolinePlay({ start, preview = false, paused = false }: { start: TrampolineRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [jumper, setJumper] = useState<Jumper>(start);
  // The page opens on the last jump's deepest point; Run starts from the first fall, unless the reader has chosen a moment.
  const [at, setAt] = useState(() => (preview ? PREVIEW_FROM : opening(start)));
  const [chosen, setChosen] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const shown = useMemo(() => figures(jumper, at), [jumper, at]);
  const status = useStatus(shown, at);
  const last = shown.heights_m.length - 1;
  const done = at >= last;

  useFrameLoop(running, (dt) => {
    const next = at + (dt * (preview ? 1 : speed)) / lasts(shown.jump);
    if (next < last) setAt(next);
    else if (preview) setAt(PREVIEW_FROM);
    else {
      setAt(last);
      setRunning(false);
    }
  });
  /** Another jumper: at the same moment of the same jump, as far as the new row has it. */
  const change = (next: Jumper) => {
    const count = jumpsOf(next);
    setJumper(next);
    if (chosen || running) setAt(Math.min(at, count));
    else setAt(opening(next));
  };
  const go = (on: boolean) => {
    if (on && (done || !chosen)) setAt(0);
    setChosen(true);
    setRunning(on);
  };

  // A check case's "Set it up": its jumper, in the first jump, the mat at its deepest.
  useCheckSetting("trampoline", (setting) => {
    if (preview) return false;
    const next = jumperFrom(jumper, setting);
    setJumper(next);
    setAt(deepest(figures(next, 0).jump));
    setChosen(true);
    setRunning(false);
    return true;
  });

  const scene = <SceneView shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.trampoline.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} started={chosen && at > 0 && !done} onRunningChange={go} />
          <RestartButton
            onClick={() => {
              setAt(0);
              setChosen(true);
            }}
            onRunningChange={setRunning}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <HeightsChart shown={shown} at={at} />
            <figcaption className="text-center text-caption text-muted">{p("chart.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("play.at")}
            unit=""
            value={at}
            min={0}
            max={last}
            step={0.02}
            digits={2}
            hint={p("play.at_hint")}
            onChange={(v) => {
              setRunning(false);
              setChosen(true);
              // The track's last step counts as the end, however the browser rounds it.
              setAt(v > last - 0.005 ? last : Math.max(0, v));
            }}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <TrampolineSliders jumper={jumper} onJumper={change} />
          <TrampolineTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
