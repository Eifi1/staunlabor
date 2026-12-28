import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LiftsafetyRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures as FigureTiles, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/liftsafety";
import { ExhibitFrame } from "./exhibit-frame";
import { LiftsafetyComputed, LiftsafetyModel, LiftsafetyTrick } from "./liftsafety-sections";
import { SceneView, SpeedChart } from "./liftsafety-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, moment, type Figures, type Setup } from "./simulate/liftsafety";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.05 | 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.05, 0.25, 1];

/** The sliders, in the order they stand in: the engine's bounds. */
const SLIDERS = [
  { key: "angle_deg", unit: "°", lowest: 3, highest: 20, step: 0.1, digits: 1 },
  { key: "mu", unit: "", lowest: 0.05, highest: 0.4, step: 0.01, digits: 2 },
  { key: "spring_kn", unit: "kN", lowest: 10, highest: 80, step: 1, digits: 0 },
  { key: "load_kg", unit: "kg", lowest: 0, highest: 800, step: 10, digits: 0 },
  { key: "trip_m_s", unit: "m/s", lowest: 0.9, highest: 3.2, step: 0.01, digits: 2 },
] as const;
/** The buttons: what each changes on the page's start. */
const PLACES = [
  ["start", {}],
  ["steep", { angle_deg: 15 }],
  ["oily", { mu: 0.1 }],
  ["empty", { load_kg: 0 }],
] as const;
/** The preview: the fall at a tenth of real time, then the car hangs there for this long, s of the fall's time. */
const PREVIEW = { speed: 0.1, rest: 0.15 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The lift a check case asks for, over the reader's. */
function setupFrom(s: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, s[key]);
  return {
    trip_m_s: n("trip_m_s"),
    angle_deg: n("angle_deg"),
    mu: n("mu"),
    spring_kn: n("spring_kn"),
    load_kg: n("load_kg"),
  };
}

/** Which sentence fits the moment: the rope whole, the fall's pieces, and how it ended. */
function sentenceOf(s: Setup, shown: Figures, clock: number | null): string {
  if (clock === null) return "ready";
  if (clock >= shown.end_s) {
    if (shown.stops) return shown.grips ? "stopped" : "stopped_helped";
    return shown.press_kn < s.spring_kn ? "bottom_slip" : "bottom_weak";
  }
  if (clock < shown.trip_s) return "falling";
  const now = moment(s, clock);
  if (now.closed < 1) return "tripped";
  if (now.depth_m < shown.full_m) return "biting";
  return shown.stops ? "braking" : "failing";
}

function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  s: Setup,
  shown: Figures,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const now = moment(s, clock ?? 0);
  return t(`experiments.liftsafety.play.status.${sentenceOf(s, shown, clock)}`, {
    drop: n(100 * shown.drop_m, 1),
    cm: n(100 * now.depth_m, 1),
    v: n(now.speed_m_s, 2),
    s: n(shown.end_s, 2),
    felt: n(shown.felt, 1),
  });
}

/**
 * The wedge that holds the lift (`experiments.liftsafety`): the rope cut, the car falls until its governor trips and two wedges clamp the
 * rails; from the browser port (`simulate/liftsafety.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function LiftsafetyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.liftsafety as LiftsafetyRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="liftsafety"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.liftsafety.at.rope")}</p>
          <p>{t("experiments.liftsafety.at.wedge")}</p>
          <p>{t("experiments.liftsafety.at.real")}</p>
        </>
      }
      whatHappens={<LiftsafetyModel />}
      computed={<LiftsafetyComputed />}
      sweetSpot={<LiftsafetyTrick setup={start} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LiftsafetyPlay start={start} setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The rope cut again and again, in slow motion, for the overview. */
export function LiftsafetyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.liftsafety as LiftsafetyRequest | undefined;
  return start ? <LiftsafetyPlay start={start} setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** What is happening, the wedge, the brake and the lift, and the figures, in the column beside the views. */
function LiftsafetyControls({
  setup,
  onSetup,
  shown,
  clock,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: Figures;
  clock: number | null;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.liftsafety.play.${key}`);
  const cm = (key: string, metres: number) => ({ key, label: p(key), value: 100 * metres, digits: 1, unit: "cm" });
  const kn = (key: string, value: number) => ({ key, label: p(key), value, digits: 1, unit: "kN" });
  return (
    <>
      {/* Three lines kept free: the sentences on the way are shorter, and the sliders below would jump. */}
      <StatusLine
        className="min-h-[3lh] text-sm font-medium text-primary"
        widest={[
          statusOf(t, setup, shown, 0.9999 * shown.trip_s, locale),
          statusOf(t, setup, shown, 0.9999 * shown.end_s, locale),
        ]}
      >
        {statusOf(t, setup, shown, clock, locale)}
      </StatusLine>
      {SLIDERS.map(({ key, unit, lowest, highest, step, digits }) => (
        <SliderField
          key={key}
          label={p(key)}
          hint={p(`${key}_hint`)}
          unit={unit}
          min={lowest}
          max={highest}
          step={step}
          digits={digits}
          value={setup[key]}
          onChange={(v) => onSetup({ ...setup, [key]: clamp(v, lowest, highest) })}
        />
      ))}
      <FigureTiles
        tiles={[
          { key: "grip", label: p("grip"), value: shown.grip_deg, digits: 1, unit: "°" },
          kn("press", shown.press_kn),
          kn("brake", shown.brake_kn),
          kn("weight", shown.weight_kn),
          { key: "felt", label: p("felt"), value: shown.felt, digits: 1, unit: "" },
          cm("drop", shown.drop_m),
          cm("slide", shown.slide_m),
          cm("least", shown.least_m),
          cm("most", shown.most_m),
        ]}
      />
    </>
  );
}

function LiftsafetyPlay({
  start,
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { start: Setup; setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? 0 : null);
  const [speed, setSpeed] = useState<Speed>(0.05);
  const shown = figures(setup);
  const end = shown.end_s;

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => ((c ?? 0) + dt * PREVIEW.speed) % (end + PREVIEW.rest));
      return;
    }
    const next = (clock ?? 0) + dt * speed;
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** The rope cut; for a reader who asked for reduced motion, the end of it at once. */
  const cut = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : end);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) cut();
    else setRunning(next);
  };
  /** Another lift: its rope is whole again. */
  const change = (next: Setup) => {
    setRunning(false);
    setClock(null);
    onSetup?.(next);
  };

  // A check case's "Set it up": its wedge, its brake and its lift.
  useCheckSetting("liftsafety", (setting) => {
    if (preview || !onSetup) return false;
    change(setupFrom(setup, setting));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} clock={clock} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.liftsafety.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={cut}>
            {p("cut")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="flex flex-wrap gap-2">
            {PLACES.map(([key, place]) => (
              <Button key={key} size="sm" variant="secondary" onClick={() => change({ ...start, ...place })}>
                {p(`places.${key}`)}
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
            <SpeedChart setup={setup} shown={shown} clock={clock} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.liftsafety.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LiftsafetyControls setup={setup} onSetup={change} shown={shown} clock={clock} />
        </div>
      </div>
    </WidgetCard>
  );
}
