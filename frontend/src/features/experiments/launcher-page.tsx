import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/launcher";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { LauncherBuildCard, LauncherComputed, LauncherModel, LauncherTrick } from "./launcher-sections";
import { FlightView, PLAIN_HUE, SPIN_HUE, scaleOf, type Scale } from "./launcher-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DISTANCE_MAX_M,
  DISTANCE_MIN_M,
  RIM_MAX_M_S,
  figuresOf,
  fly,
  makeLauncher,
  type Flight,
  type Launcher,
  type LauncherFigures,
  type Layout,
} from "./simulate/launcher";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, and two slow motions: the ball is across in about a second. */
const SPEEDS = [1, 0.25, 0.1] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview throws the page's throw at half speed, again this long after it landed. */
const PREVIEW_SPEED = 0.5;
const PREVIEW_HOLD_S = 0.8;
/** The chart: points along the ground. */
const CHART_POINTS = 120;
const LAYOUTS: readonly Layout[] = ["side", "stacked"];

/** The throw a check case's setting asks for, its fields over the reader's. */
function launcherFrom(current: Launcher, setting: CheckSetting): Launcher {
  const pick = (key: Exclude<keyof Launcher, "layout">) => settingNumber(setting, key, current[key]);
  const layout = LAYOUTS.find((v) => v === setting.layout) ?? current.layout;
  return makeLauncher({
    wheel1_m_s: pick("wheel1_m_s"),
    wheel2_m_s: pick("wheel2_m_s"),
    layout,
    elevation_deg: pick("elevation_deg"),
    height_m: pick("height_m"),
    distance_m: pick("distance_m"),
    air_kg_m3: pick("air_kg_m3"),
  });
}

/**
 * The ball launcher (`experiments.launcher`): two wheels throw a ball, flown
 * by the browser port (`simulate/launcher.ts`, held to the engine by
 * `simulate.test.ts`) with the wheels' spin and without it, and drawn along
 * its path as the page's clock runs. No route: the throw comes with the defaults.
 */
export function LauncherPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuild] = useState<Launcher | null>(null);
  const l = built ?? defaults.data?.launcher ?? null;
  // A check case's "Set it up": the throw here; the play, which sees it, throws.
  useTakeCheckRequest("launcher", l, (setting, current) => {
    const next = launcherFrom(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  const held = useHeld();
  return (
    <ExhibitFrame
      exhibit="launcher"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.launcher.at.machine")}</p>
          <p>{t("experiments.launcher.at.throw")}</p>
          <p>{t("experiments.launcher.at.pitching")}</p>
        </>
      }
      whatHappens={<LauncherModel />}
      computed={<LauncherComputed />}
      sweetSpot={l ? <LauncherTrick l={l} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !l ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <LauncherPlay l={l} onBuild={setBuild} held={held} />
          <LauncherBuildCard l={l} onBuild={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's throw, again and again, for the overview. */
export function LauncherPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.launcher;
  return start ? <LauncherPlay l={start} preview paused={paused} /> : <PreviewPending />;
}

/** The two rims: their mean must carry the ball off the machine, so a rim set
 *  too slow beside a still one is raised to the least the engine takes. */
const rim = (v: number, other: number) => Math.min(RIM_MAX_M_S, Math.max(0, v, 2 - other));

function PlaySliders({ l, onBuild }: { l: Launcher; onBuild: (next: Launcher) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.launcher.play.${key}`);
  return (
    <>
      <SliderField
        label={p(`wheel1.${l.layout}`)}
        unit="m/s"
        value={l.wheel1_m_s}
        min={0}
        max={RIM_MAX_M_S}
        step={0.5}
        digits={1}
        hint={p("wheel_hint")}
        onChange={(v) => onBuild({ ...l, wheel1_m_s: rim(v, l.wheel2_m_s) })}
      />
      <SliderField
        label={p(`wheel2.${l.layout}`)}
        unit="m/s"
        value={l.wheel2_m_s}
        min={0}
        max={RIM_MAX_M_S}
        step={0.5}
        digits={1}
        onChange={(v) => onBuild({ ...l, wheel2_m_s: rim(v, l.wheel1_m_s) })}
      />
      <SliderField
        label={p("distance")}
        unit="m"
        value={l.distance_m}
        min={DISTANCE_MIN_M}
        max={DISTANCE_MAX_M}
        step={0.5}
        digits={1}
        hint={p("distance_hint")}
        onChange={(v) => onBuild({ ...l, distance_m: Math.min(DISTANCE_MAX_M, Math.max(DISTANCE_MIN_M, v)) })}
      />
    </>
  );
}

/** What the reader is told once the ball has flown. */
function verdictKey(l: Launcher, f: LauncherFigures): string {
  if (f.bend_m === null) return "short";
  if (l.wheel1_m_s === l.wheel2_m_s) return "straight";
  if (l.air_kg_m3 === 0) return "airless";
  if (l.layout === "side") return f.bend_m > 0 ? "right" : "left";
  return f.bend_m > 0 ? "floats" : "dives";
}

function playTiles(t: (key: string) => string, f: LauncherFigures, shown: boolean): Tile[] {
  const l = (key: string) => t(`experiments.launcher.figures.${key}`);
  return [
    { key: "launch", label: l("launch"), value: f.launch_m_s, digits: 1, unit: "m/s" },
    { key: "spin", label: l("spin"), value: f.turns_per_s, digits: 1, unit: "1/s" },
    { key: "spin_factor", label: l("spin_factor"), value: f.spin_factor, digits: 2 },
    { key: "lift", label: l("lift"), value: f.lift_share * 100, digits: 0, unit: "%" },
    { key: "landing", label: l("landing"), value: f.landing_m, digits: 1, unit: "m" },
    {
      key: "bend",
      label: l("bend"),
      value: f.bend_m === null ? null : Math.abs(f.bend_m) * 100,
      digits: 0,
      unit: "cm",
      note: f.bend_m === null ? l("short") : undefined,
      held: !shown,
    },
  ];
}

/** Where a flight is across (or up) when it has come `ahead` m along the ground; nothing past its landing. */
function acrossAt(f: Flight, ahead: number, layout: Layout): number | undefined {
  const pick = layout === "side" ? f.x_m : f.z_m;
  const k = f.y_m.findIndex((y) => y >= ahead);
  if (k < 0) return undefined;
  if (k === 0) return pick[0];
  const share = (ahead - f.y_m[k - 1]) / (f.y_m[k] - f.y_m[k - 1]);
  return pick[k - 1] + share * (pick[k] - pick[k - 1]);
}

function pathRows(l: Launcher, spun: Flight, plain: Flight, scale: Scale): Record<string, number>[] {
  return Array.from({ length: CHART_POINTS + 1 }, (_, k) => {
    const ahead = (k * scale.forward) / CHART_POINTS;
    const row: Record<string, number> = { ahead };
    const a = acrossAt(spun, ahead, l.layout);
    const b = acrossAt(plain, ahead, l.layout);
    if (a !== undefined) row.spin = a;
    if (b !== undefined) row.plain = b;
    return row;
  });
}

function PathChart({ l, spun, plain, scale }: { l: Launcher; spun: Flight; plain: Flight; scale: Scale }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => pathRows(l, spun, plain, scale), [l, spun, plain, scale]);
  const c = (key: string) => t(`experiments.launcher.chart.${key}`);
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm text-secondary">{c(`hint_${l.layout}`)}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "plain", label: c("plain"), color: hue(PLAIN_HUE), dashed: true, curve: "linear" },
          { key: "spin", label: c("spin"), color: hue(SPIN_HUE), curve: "linear" },
        ]}
        axes={[
          {
            id: "y",
            title: `${c(l.layout === "side" ? "across" : "height")} (m)`,
            format: (v) => formatNumber(v, 1, locale),
          },
        ]}
        x={{ key: "ahead", title: `${c("ahead")} (m)`, format: (v) => formatNumber(v, 0, locale) }}
        valueFormat={(v) => `${formatNumber(v, 2, locale)} m`}
        references={[{ axis: "x", value: l.distance_m, label: c("read") }]}
        animationMs={0}
      />
    </div>
  );
}

function LayoutToggle({ l, onBuild }: { l: Launcher; onBuild: (next: Launcher) => void }) {
  const { t } = useTranslation();
  return (
    <ToggleGroup
      label={t("experiments.launcher.play.layout")}
      labelPlacement="above"
      size="sm"
      overflow="wrap"
      value={l.layout}
      onChange={(v: Layout) => onBuild({ ...l, layout: v })}
      options={LAYOUTS.map((v) => ({ value: v, label: t(`experiments.launcher.play.layouts.${v}`) }))}
    />
  );
}

/** The throw's clock: thrown by its build, so a changed wheel or distance sets the ball back on the machine. */
function useThrow(key: string, end: number, preview: boolean, paused: boolean, held?: Held) {
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? PREVIEW_SPEED : speedHere;
  const [fired, setFired] = useState<string | null>(preview ? key : null);
  const [clock, setClock] = useState(0);
  const heldS = useRef(0);
  const live = fired === key;
  const shoot = () => {
    setFired(key);
    setClock(0);
    heldS.current = 0;
    setRunning(true);
  };
  useFrameLoop(running, (dt) => {
    if (!live) return;
    if (clock >= end) {
      if (!preview) {
        setRunning(false);
        return;
      }
      heldS.current += dt;
      if (heldS.current > PREVIEW_HOLD_S) shoot();
      return;
    }
    const next = Math.min(end, clock + dt * speed);
    setClock(next);
    if (next >= end && !held?.shown) held?.show();
  });
  return { running, setRunning, speedHere, setSpeed, live, now: live ? clock : 0, shoot };
}

function LauncherPlay({
  l,
  onBuild,
  held,
  preview = false,
  paused = false,
}: { l: Launcher; onBuild?: (next: Launcher) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const key = JSON.stringify(l);
  const [spun, plain] = useMemo(() => [fly(l), fly(l, false)], [l]);
  const shown = useMemo(() => figuresOf(l, spun, plain), [l, spun, plain]);
  const scale = useMemo(() => scaleOf(l, spun, plain), [l, spun, plain]);
  const end = Math.max(spun.end_s, plain.end_s);
  const play = useThrow(key, end, preview, paused, held);

  // The case's throw, thrown.
  useCheckSetting("launcher", (setting) => {
    if (preview || !sameBuild(launcherFrom(l, setting), l)) return false;
    play.shoot();
    return true;
  });

  const view = <FlightView l={l} spun={spun} plain={plain} scale={scale} t={play.now} />;
  if (preview || !onBuild) return view;

  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const phase = !play.live ? "ready" : play.now < end ? "flying" : "done";
  const verdict = t(`experiments.launcher.play.verdict.${verdictKey(l, shown)}`, {
    bend: n(Math.abs(shown.bend_m ?? 0) * 100, 0),
    distance: n(l.distance_m, 1),
  });
  return (
    <WidgetCard
      title={t("experiments.launcher.play.title")}
      hint={t("experiments.launcher.play.hint")}
      actions={
        <>
          <RunPauseButton
            running={play.running}
            started={play.live && play.now < end}
            onRunningChange={(on: boolean) => {
              // Before the first throw, or once the ball is down, Start throws again.
              if (on && (!play.live || play.now >= end)) play.shoot();
              else play.setRunning(on);
            }}
          />
          <RestartButton labels={{ restart: t("experiments.launcher.play.throw") }} onClick={play.shoot} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <LayoutToggle l={l} onBuild={onBuild} />
          <SpeedToggle speeds={SPEEDS} value={play.speedHere} onChange={play.setSpeed} />
        </div>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.launcher.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PlaySliders l={l} onBuild={onBuild} />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.launcher.play.phase.${phase}`, {
              t: n(play.now, 2),
              landing: n(shown.landing_m, 1),
            })}
          </p>
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary">{verdict}</p>
            </HeldAnswer>
          )}
          <Figures tiles={playTiles(t, shown, held?.shown ?? true)} />
        </div>
      </div>
      {held?.shown && <PathChart l={l} spun={spun} plain={plain} scale={scale} />}
    </WidgetCard>
  );
}
