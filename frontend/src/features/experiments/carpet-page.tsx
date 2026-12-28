import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CarpetRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CarpetComputed, CarpetModel, CarpetTrick } from "./carpet-sections";
import { CarpetView, SpeedChart } from "./carpet-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/carpet";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, moment, timeAt, type Figures as CarpetFigures, type Setup } from "./simulate/carpet";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 1 | 0.25;
const SPEEDS: readonly Speed[] = [1, 0.25];
const LENGTH_M = { lowest: 2, highest: 10 } as const;
const THICK_MM = { lowest: 4, highest: 20 } as const;
const NUDGE_M_S = { lowest: 0, highest: 2.5 } as const;
const RESIST = { lowest: 0, highest: 0.1 } as const;
/** The buttons: nothing brakes; a resistance the page's nudge does not overcome; the same, nudged harder. */
const TRIES = [
  ["free", { resist: 0, nudge_m_s: 0.3 }],
  ["braked", { resist: 0.05, nudge_m_s: 0.3 }],
  ["harder", { resist: 0.05, nudge_m_s: 0.5 }],
] as const;
/** The preview: at half of real time, and so long it stands at the end, s of its own clock. */
const PREVIEW_SPEED = 0.5;
const PREVIEW_REST_S = 1;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clean = (v: number, digits: number) => Number(v.toFixed(digits));

/** The carpet a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { length_m: n("length_m"), thick_mm: n("thick_mm"), nudge_m_s: n("nudge_m_s"), resist: n("resist") };
}

/** The least nudge, rounded up: with the number shown, the roll does get through. */
const leastShown = (shown: CarpetFigures) => Math.ceil(100 * shown.least_m_s) / 100;

/** What is happening: still rolled up, not to be moved, running, stopped on the way, or at the model's end. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  setup: Setup,
  shown: CarpetFigures,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.carpet.play.status.${key}`, values);
  const least = n(leastShown(shown), 2);
  if (clock === null) return say("ready", { r: n(100 * shown.radius_m, 1), length: n(setup.length_m, 1) });
  if (shown.time_s === 0) return say("stays", { least });
  if (clock < shown.time_s) {
    const now = moment(setup, clock);
    return say("running", { laid: n(now.laid_m, 1), r: n(100 * now.radius_m, 1), v: n(now.speed_m_s, 1) });
  }
  const time = n(shown.time_s, 1);
  if (!shown.through)
    return say("stopped", { time, laid: n(shown.last.laid_m, shown.last.laid_m < 0.1 ? 2 : 1), least });
  return say("done", { time, v: n(shown.last.speed_m_s, 1) });
}

/** The widest numbers of the sentence that runs with the clock. */
function roomOf(setup: Setup, shown: CarpetFigures, locale: string): Room {
  const n = (v: number) => formatNumber(v, 1, locale);
  const v = n(Math.max(setup.nudge_m_s, shown.last.speed_m_s));
  return {
    at: "experiments.carpet.play.status",
    widest: { running: { laid: n(setup.length_m), r: n(100 * shown.radius_m), v } },
  };
}

/**
 * The carpet that gets faster and faster (`experiments.carpet`): a rolled carpet, nudged, unrolls over the floor, from the browser port
 * (`simulate/carpet.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CarpetPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.carpet as CarpetRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="carpet"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.carpet.at.nudge")}</p>
          <p>{t("experiments.carpet.at.look")}</p>
        </>
      }
      whatHappens={<CarpetModel />}
      computed={<CarpetComputed />}
      sweetSpot={<CarpetTrick setup={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CarpetPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The carpet unrolling, again and again, at half its pace, for the overview. */
export function CarpetPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.carpet as CarpetRequest | undefined;
  return start ? <CarpetPlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** The carpet's sliders, what is happening and the figures, in the column beside the views. */
function CarpetControls({
  setup,
  onSetup,
  status,
  shown,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  status: string;
  shown: CarpetFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.carpet.play.${key}`);
  const slider = (key: keyof Setup, unit: string, range: { lowest: number; highest: number }, digits: number) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: setup[key],
    digits,
    onChange: (v: number) => onSetup({ ...setup, [key]: clean(clamp(v, range.lowest, range.highest), digits) }),
  });
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  return (
    <>
      <SliderField {...slider("nudge_m_s", "m/s", NUDGE_M_S, 2)} step={0.01} />
      <SliderField {...slider("resist", "", RESIST, 3)} step={0.005} />
      <SliderField {...slider("length_m", "m", LENGTH_M, 1)} step={0.5} />
      <SliderField {...slider("thick_mm", "mm", THICK_MM, 1)} step={1} />
      {/* Four lines kept free: the sentences differ in length, and the figures below would jump. */}
      <StatusLine className="min-h-[4lh] text-sm font-medium text-primary" room={roomOf(setup, shown, locale)}>
        {status}
      </StatusLine>
      <Figures
        tiles={[
          tile("radius", 100 * shown.radius_m, 1, "cm"),
          tile("layers", shown.layers, 1, ""),
          ...(shown.half_m_s === null ? [] : [tile("half", shown.half_m_s, 2, "m/s")]),
          ...(shown.through ? [tile("end", shown.last.speed_m_s, 1, "m/s")] : []),
          tile("time", shown.time_s, 1, "s"),
          tile("least", leastShown(shown), 2, "m/s"),
        ]}
      />
    </>
  );
}

function CarpetPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(setup);
  const end = shown.time_s;
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(1);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * (preview ? PREVIEW_SPEED : speed);
    if (preview) {
      setClock(next >= end + PREVIEW_REST_S ? 0 : next);
      return;
    }
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** Nudged, from the whole roll; for a reader who asked for reduced motion, straight to the end. */
  const nudge = () => {
    const moves = startsRunning() && end > 0;
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) nudge();
    else setRunning(next);
  };
  /** Any change to the carpet: rolled up again. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(null);
    onSetup?.(next);
  };

  // A check case's "Set it up": its carpet, unrolled as far as the case has it.
  useCheckSetting("carpet", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    const share = settingNumber(setting, "share", 1);
    change(next);
    if (share < 1) setClock(timeAt(next, share));
    return true;
  });

  const now = moment(setup, clock ?? 0);
  const still = clock === null || (clock >= end && !shown.through);
  const drawn = { setup, shown, now, speed: still ? 0 : now.speed_m_s };
  const scene = <CarpetView {...drawn} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.carpet.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={nudge}>
            {p("nudge")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="flex flex-wrap gap-2">
            {TRIES.map(([key, values]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => change({ ...setup, ...values })}>
                {p(`tries.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpeedChart {...drawn} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.carpet.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CarpetControls
            setup={setup}
            onSetup={change}
            status={statusOf(t, setup, shown, clock, locale)}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
