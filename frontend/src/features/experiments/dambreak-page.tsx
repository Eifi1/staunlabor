import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DambreakRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/dambreak";
import { DambreakComputed, DambreakModel, DambreakTrick } from "./dambreak-sections";
import { GaugeChart, SceneView } from "./dambreak-views";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { DEPTH_M, DRAG, figures, moment, PLACE_M, type DamFigures, type Moment, type Setup } from "./simulate/dambreak";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The time slider's step, s; and how long the preview rests at the run's end, s. */
const TICK_S = 0.1;
const REST_S = 2.5;

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));

/**
 * The wall that is suddenly gone (`experiments.dambreak`): the water behind a dam that vanishes at once runs out over dry ground, from the
 * browser port (`simulate/dambreak.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function DambreakPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dambreak as DambreakRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="dambreak"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dambreak.at.lake")}</p>
          <p>{t("experiments.dambreak.at.page")}</p>
        </>
      }
      whatHappens={<DambreakModel />}
      computed={<DambreakComputed />}
      sweetSpot={<DambreakTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DambreakPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The wall gone and the water running out, again and again, for the overview. */
export function DambreakPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dambreak as DambreakRequest | undefined;
  return start ? <DambreakPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What is happening now, and the same sentences with the widest numbers of this run, so that its lines break where they broke before. */
function useStatus(setup: Setup, time: number, at: Moment, shown: DamFigures) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits = 1) => formatNumber(value, digits, locale);
  const say = (key: string, values: Record<string, string>) => t(`experiments.dambreak.play.status.${key}`, values);
  const arrival = n(shown.arrival_s);
  const wall = n(shown.wall_depth_m);
  const coming = (seconds: number, now: Moment) =>
    say("coming", { time: n(seconds), front: n(now.front_m, 0), dip: n(-now.dip_m, 0), arrival });
  const there = (seconds: number, now: Moment) =>
    say("there", { time: n(seconds), depth: n(now.place_depth_m), arrival, wall });
  const last = moment(setup, shown.end_s);
  return {
    status:
      time === 0
        ? say("ready", { depth: n(setup.depth_m, 0) })
        : time < shown.arrival_s
          ? coming(time, at)
          : there(time, at),
    widest: [coming(shown.end_s, last), there(shown.end_s, last)],
  };
}

/** The time since the break, the lake's depth, the ground's drag and the pole's place. */
function Controls({
  setup,
  time,
  end,
  onHold,
  onTime,
  onChange,
}: {
  setup: Setup;
  time: number;
  end: number;
  /** The time is about to be set by hand: the clock stops, or its next picture would overwrite the number being typed. */
  onHold: () => void;
  onTime: (next: number) => void;
  onChange: (next: Partial<Setup>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dambreak.play.${key}`);
  return (
    <>
      <div onFocusCapture={onHold}>
        <SliderField
          label={p("time")}
          unit="s"
          value={time}
          min={0}
          max={end}
          step={TICK_S}
          digits={1}
          hint={p("time_hint")}
          // The slider's last step falls short of the run's end by less than a step: it counts as the end.
          onChange={(v) => onTime(v > end - TICK_S ? end : Math.max(0, v))}
        />
      </div>
      <SliderField
        label={p("depth")}
        unit="m"
        value={setup.depth_m}
        min={DEPTH_M[0]}
        max={DEPTH_M[1]}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("depth_hint")}
        onChange={(v) => onChange({ depth_m: clamp(v, DEPTH_M) })}
      />
      <SliderField
        label={p("drag")}
        unit=""
        value={setup.drag}
        min={DRAG[0]}
        max={DRAG[1]}
        step={0.001}
        digits={3}
        marks={[0.005]}
        hint={p("drag_hint")}
        onChange={(v) => onChange({ drag: clamp(v, DRAG) })}
      />
      <SliderField
        label={p("place")}
        unit="m"
        value={setup.place_m}
        min={PLACE_M[0]}
        max={PLACE_M[1]}
        step={5}
        digits={0}
        marks={[150]}
        hint={p("place_hint")}
        onChange={(v) => onChange({ place_m: clamp(v, PLACE_M) })}
      />
    </>
  );
}

function Tiles({ at, shown }: { at: Moment; shown: DamFigures }) {
  const { t } = useTranslation();
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: t(`experiments.dambreak.play.tiles.${key}`),
    value,
    digits,
    unit,
  });
  return (
    <Figures
      tiles={[
        tile("front", at.front_m, 0, "m"),
        tile("arrival", shown.arrival_s, 1, "s"),
        tile("ideal_arrival", shown.ideal_arrival_s, 1, "s"),
        tile("ideal_front", shown.ideal_front_m_s, 1, "m/s"),
        tile("place_speed", at.place_m_s, 1, "m/s"),
        tile("wall_speed", shown.wall_m_s, 1, "m/s"),
        tile("flow", shown.flow_m2_s, 0, "m²/s"),
      ]}
    />
  );
}

function DambreakPlay({ start, preview = false, paused = false }: { start: DambreakRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>({ depth_m: start.depth_m, drag: start.drag, place_m: start.place_m });
  const [clock, setClock] = useState(0);
  const shown = figures(setup);
  // A deeper lake's run is shorter: the clock then stands at its end.
  const time = Math.min(clock, shown.end_s);
  const at = moment(setup, time);
  const { status, widest } = useStatus(setup, time, at, shown);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c + dt) % (shown.end_s + REST_S));
      return;
    }
    const next = time + dt;
    if (next >= shown.end_s) setRunning(false);
    setClock(Math.min(next, shown.end_s));
  });

  /** Starts or stops, from the break again once the run is over. For a reader who asked for reduced motion the water is at once where it ends. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) {
      setClock(shown.end_s);
      return;
    }
    if (on && time >= shown.end_s) setClock(0);
    setRunning(on);
  };
  const change = (next: Partial<Setup>) => setSetup({ ...setup, ...next });

  // A check case's "Set it up": its lake and its moment, at rest.
  useCheckSetting("dambreak", (setting) => {
    if (preview) return false;
    setRunning(false);
    setSetup({
      depth_m: settingNumber(setting, "depth_m", setup.depth_m),
      drag: settingNumber(setting, "drag", setup.drag),
      place_m: settingNumber(setting, "place_m", setup.place_m),
    });
    setClock(settingNumber(setting, "t_s", 0));
    return true;
  });

  const scene = <SceneView setup={setup} t={time} at={at} shown={shown} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.dambreak.play.${key}`);
  const smooth = setup.drag === 0;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={time > 0 && time < shown.end_s} onRunningChange={go} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={go} />
          <Button variant="secondary" size="sm" onClick={() => change({ drag: smooth ? start.drag : 0 })}>
            {p(smooth ? "with_drag" : "without_drag")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <GaugeChart setup={setup} t={time} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine widest={widest}>{status}</StatusLine>
          <Controls
            setup={setup}
            time={time}
            end={shown.end_s}
            onHold={() => setRunning(false)}
            onTime={(next) => {
              setRunning(false);
              setClock(next);
            }}
            onChange={change}
          />
          <Tiles at={at} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
