import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BoatwalkRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BoatwalkComputed, BoatwalkModel, BoatwalkTrick } from "./boatwalk-sections";
import { PlaceView, SceneView } from "./boatwalk-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/boatwalk";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BOAT_KG,
  DRAG_N,
  GAP_M,
  PACE_MS,
  WALKER_KG,
  WATCH_S,
  WAY_M,
  figures,
  run,
  type Moment,
  type Setup,
  type WalkFigures,
} from "./simulate/boatwalk";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const WATERS = ["none", "linear", "towed"] as const;
/** How many times faster than real the play can run. */
const SPEEDS = [1, 5] as const;
/** Without drag the boat lies still after the walk: the play ends this long after it, s. */
const STILL_S = 2;
/** The preview: how many times faster than real, and the rest before it starts anew, s. */
const PREVIEW = { pace: 4, rest: 2 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The run at `clock`, between its two nearest steps. */
function momentAt(moments: readonly Moment[], clock: number): Moment {
  const next = moments.findIndex((m) => m.t_s >= clock);
  if (next === 0) return moments[0];
  if (next < 0) return moments[moments.length - 1];
  const [a, b] = [moments[next - 1], moments[next]];
  const share = (clock - a.t_s) / (b.t_s - a.t_s);
  const mix = (key: keyof Moment) => a[key] + share * (b[key] - a[key]);
  return { t_s: clock, along_m: mix("along_m"), boat_m: mix("boat_m"), speed_ms: mix("speed_ms") };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "walker_kg" | "boat_kg" | "way_m" | "pace_ms" | "drag_n") =>
    settingNumber(setting, key, current[key]);
  return {
    walker_kg: n("walker_kg"),
    boat_kg: n("boat_kg"),
    way_m: n("way_m"),
    pace_ms: n("pace_ms"),
    water: WATERS.find((w) => w === setting.water) ?? current.water,
    drag_n: n("drag_n"),
  };
}

/**
 * Walking in a boat (`experiments.boatwalk`): the boat slides back under the walker, and with the water's drag it comes
 * back afterwards. From the browser port (`simulate/boatwalk.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function BoatwalkPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.boatwalk as BoatwalkRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="boatwalk"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.boatwalk.at.jetty")}</p>
          <p>{t("experiments.boatwalk.at.page")}</p>
        </>
      }
      whatHappens={<BoatwalkModel />}
      computed={<BoatwalkComputed />}
      sweetSpot={<BoatwalkTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BoatwalkPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The walk and the boat's return as a towed hull's, again and again, for the overview. */
export function BoatwalkPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.boatwalk as BoatwalkRequest | undefined;
  return start ? <PreviewPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const setup = useMemo<Setup>(() => ({ ...start, water: "towed" }), [start]);
  const moments = useMemo(() => run(setup), [setup]);
  const loop = moments[moments.length - 1].t_s / PREVIEW.pace + PREVIEW.rest;
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % loop));
  return <SceneView setup={setup} now={momentAt(moments, clock * PREVIEW.pace)} />;
}

/** Who walks in what, how far and how fast, and how strongly the water brakes. */
function BoatwalkSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.boatwalk.play.${key}`);
  return (
    <>
      <SliderField
        label={p("walker")}
        unit="kg"
        value={setup.walker_kg}
        min={WALKER_KG[0]}
        max={WALKER_KG[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ walker_kg: clamp(v, WALKER_KG) })}
      />
      <SliderField
        label={p("boat")}
        unit="kg"
        value={setup.boat_kg}
        min={BOAT_KG[0]}
        max={BOAT_KG[1]}
        step={5}
        digits={0}
        onChange={(v) => onChange({ boat_kg: clamp(v, BOAT_KG) })}
      />
      <SliderField
        label={p("way")}
        unit="m"
        value={setup.way_m}
        min={WAY_M[0]}
        max={WAY_M[1]}
        step={0.1}
        digits={1}
        marks={[2.1]}
        hint={p("way_hint")}
        onChange={(v) => onChange({ way_m: clamp(v, WAY_M) })}
      />
      <SliderField
        label={p("pace")}
        unit="m/s"
        value={setup.pace_ms}
        min={PACE_MS[0]}
        max={PACE_MS[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onChange({ pace_ms: clamp(v, PACE_MS) })}
      />
      <SliderField
        label={p("drag")}
        unit="N"
        value={setup.drag_n}
        min={DRAG_N[0]}
        max={DRAG_N[1]}
        step={0.2}
        digits={1}
        marks={[2]}
        disabled={setup.water === "none"}
        hint={p("drag_hint")}
        onChange={(v) => onChange({ drag_n: clamp(v, DRAG_N) })}
      />
    </>
  );
}

/** What the reader is told: how far the boat has slid when the walk ends, and what becomes of it. */
function useStatus(): (setup: Setup, shown: WalkFigures) => string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.boatwalk.play.status.${key}`, o);
  const cm = (m: number) => formatNumber(100 * Math.abs(m), 0, locale);
  return (setup, shown) => {
    const slid = s("slid", { cm: cm(shown.boat_m), way: formatNumber(setup.way_m, 1, locale) });
    const rest = cm(shown.last_m);
    const seconds = formatNumber(shown.last_s, 0, locale);
    const after = () => {
      if (setup.water === "none") return s("none");
      if (setup.water === "linear") return Math.abs(shown.last_m) < 0.005 ? s("linear_there") : s("linear", { rest });
      if (shown.back_s === null) return s("coming", { rest });
      const back = formatNumber(shown.back_s - shown.walk_s, 0, locale);
      return shown.touched ? s("touched", { back, seconds }) : s("past", { back, rest });
    };
    return `${slid} ${after()}`;
  };
}

function BoatwalkTiles({ shown }: { shown: WalkFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.boatwalk.play.${key}`, o);
  const lies = Math.abs(shown.last_m) < 0.0005 ? undefined : p(shown.last_m < 0 ? "farther" : "nearer");
  return (
    <Figures
      tiles={[
        { key: "slip", label: p("slip"), value: 100 * Math.abs(shown.boat_m), digits: 1, unit: "cm" },
        { key: "ground", label: p("ground"), value: shown.ground_m, digits: 2, unit: "m" },
        { key: "gap", label: p("gap"), value: GAP_M - shown.boat_m, digits: 2, unit: "m" },
        { key: "centre", label: p("centre"), value: 100 * Math.abs(shown.centre_m), digits: 1, unit: "cm" },
        { key: "push", label: p("push"), value: Math.abs(shown.momentum), digits: 1, unit: "kg m/s" },
        {
          key: "last",
          label: p("last", { s: formatNumber(shown.last_s, 0, locale) }),
          value: 100 * Math.abs(shown.last_m),
          digits: 1,
          unit: "cm",
          note: lies,
        },
      ]}
    />
  );
}

/** The water's law and how fast time goes. */
function BoatwalkChoices({
  water,
  onWater,
  pace,
  onPace,
}: {
  water: Setup["water"];
  onWater: (water: Setup["water"]) => void;
  pace: number;
  onPace: (pace: number) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={t("experiments.boatwalk.play.water")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={water}
        onChange={onWater}
        options={WATERS.map((value) => ({ value, label: t(`experiments.boatwalk.play.waters.${value}`) }))}
      />
      <SpeedToggle speeds={SPEEDS} value={pace} onChange={onPace} />
    </div>
  );
}

function BoatwalkPlay({ start }: { start: BoatwalkRequest }) {
  const { t } = useTranslation();
  const statusOf = useStatus();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [pace, setPace] = useState<number>(SPEEDS[0]);
  const [clock, setClock] = useState(0);
  const moments = useMemo(() => run(setup), [setup]);
  const shown = useMemo(() => figures(setup, moments), [setup, moments]);
  const stop = shown.walk_s + (setup.water === "none" ? STILL_S : shown.last_s);
  const done = clock >= stop;
  const now = momentAt(moments, clock);

  useFrameLoop(running && !done, (dt) => setClock((c) => Math.min(stop, c + dt * pace)));

  /** Every change starts the walk anew. */
  const change = (next: Setup) => {
    setSetup(next);
    setClock(0);
  };
  /** Run at the end of a run starts it anew. */
  const go = (on: boolean) => {
    if (on && done) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": the case's boat, held before the first step.
  useCheckSetting("boatwalk", (setting) => {
    change(setupFrom(setup, setting));
    setRunning(false);
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.boatwalk.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} onRunningChange={go} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <BoatwalkChoices
            water={setup.water}
            onWater={(water) => change({ ...setup, water })}
            pace={pace}
            onPace={setPace}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} now={now} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1" data-no-dock>
            <PlaceView moments={moments} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.boatwalk.chart.caption_place", { minutes: String(WATCH_S / 60) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(setup, shown)}
          </p>
          <BoatwalkSliders setup={setup} onChange={(next) => change({ ...setup, ...next })} />
          <BoatwalkTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
