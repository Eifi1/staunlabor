import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { CircleStop, Leaf, RotateCcw, Shuffle } from "lucide-react";
import { Button, LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/teacup";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  DEEPEST_M,
  FASTEST_RPM,
  SHALLOWEST_M,
  SLOWEST_RPM,
  advance,
  brake,
  figures,
  makeCup,
  press,
  scatter,
  spinTimeS,
  turn,
  waterRate,
  type Cup,
  type Press,
  type Spin,
  type Tea,
  type TeaFigures,
} from "./simulate/teacup";
import { SIDE, STAGE } from "./stage";
import { TeacupComputed, TeacupModel, TeacupTrick } from "./teacup-sections";
import { LAYER_DRAWN, SideView, TopView } from "./teacup-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, five and twenty times as fast: the flakes gather in seconds, the water slows in minutes. */
const SPEEDS = [1, 5, 20] as const;
type Speed = (typeof SPEEDS)[number];
/** The preview stirs, lets the flakes gather this long, and stirs anew. */
const PREVIEW_S = 12;
/** The chart: this many points, out to three spin-down times or past the moment shown. */
const CHART_POINTS = 160;
const WATER_HUE = 4;
const CUP_HUE = 0;
/** Within this share of the cup's turn the water counts as turning with it. */
const TOGETHER = 0.01;

/** The run since the flakes were scattered: the last press and the flakes. */
interface Run {
  spin: Spin;
  tea: Tea;
}

const still = (): Run => ({ spin: brake(0.0), tea: scatter() });

/** The flakes scattered anew, and `button` pressed: what a case's "Set it up" and the preview start with. */
function freshly(cup: Cup, button: Press): Run {
  const [spin, tea] = press(cup, button, brake(0.0), scatter());
  return { spin, tea };
}

/** The cup a check case asks for, its fields over the reader's. */
function cupFrom(current: Cup, setting: CheckSetting): Cup {
  return makeCup(
    settingNumber(setting, "speed_rpm", current.speed_rpm),
    settingNumber(setting, "depth_m", current.depth_m),
  );
}

const pressOf = (setting: CheckSetting): Press => (setting.press === "turn" ? "turn" : "stir");

/**
 * The tea leaves in the cup (`experiments.teacup`): the cup from above and
 * cut from the side, the water stirred or the cup spun, the flakes stepped by
 * the browser port (`simulate/teacup.ts`, held to the engine by
 * `simulate.test.ts`). No route: the cup comes with the defaults.
 */
export function TeacupPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.teacup;
  const [chosen, setCup] = useState<Cup | null>(null);
  const cup = chosen ?? (start ? makeCup(start.speed_rpm, start.depth_m) : null);
  // A check case's "Set it up": the cup here; the play, which sees it, presses the case's button.
  useTakeCheckRequest("teacup", cup, (setting, current) => {
    const next = cupFrom(current, setting);
    if (!sameBuild(next, current)) setCup(next);
  });
  return (
    <ExhibitFrame
      exhibit="teacup"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.teacup.at.cylinder")}</p>
          <p>{t("experiments.teacup.at.stir")}</p>
          <p>{t("experiments.teacup.at.einstein")}</p>
        </>
      }
      whatHappens={<TeacupModel />}
      computed={<TeacupComputed />}
      sweetSpot={cup ? <TeacupTrick cup={cup} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !cup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TeacupPlay cup={cup} onCup={setCup} />
      )}
    </ExhibitFrame>
  );
}

/** Stirred, the flakes gathering, again and again, for the overview. */
export function TeacupPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.teacup;
  return start ? (
    <TeacupPlay cup={makeCup(start.speed_rpm, start.depth_m)} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** What the reader is told: which way the floor's water runs, and so the flakes. */
function statusKey(spin: Spin, f: TeaFigures): string {
  if (spin.cup_rad_s === 0) return f.water_rpm > TOGETHER ? "stirred" : "still";
  if (Math.abs(f.water_rpm - f.cup_rpm) <= TOGETHER * f.cup_rpm) return "together";
  return f.water_rpm < f.cup_rpm ? "spun" : "stirred";
}

function TeacupPlay({
  cup,
  onCup,
  preview = false,
  paused = false,
}: { cup: Cup; onCup?: (next: Cup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [run, setRun] = useState<Run>(() => (preview ? freshly(cup, "stir") : still()));
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? 1 : speedHere;

  useFrameLoop(running, (dt) => {
    if (preview && run.tea.t_s > PREVIEW_S) {
      setRun(freshly(cup, "stir"));
      return;
    }
    setRun((r) => ({ ...r, tea: advance(cup, r.spin, r.tea, dt * speed) }));
  });

  const pressNow = (button: Press) => {
    const [spin, tea] = press(cup, button, run.spin, run.tea);
    setRun({ spin, tea });
    if (startsRunning()) setRunning(true);
  };

  // The cup changed: the water goes on from where it is, the cup at its new speed if it turns.
  const changeCup = (next: Cup) => {
    const water = waterRate(cup, run.spin, run.tea.t_s);
    setRun({ spin: run.spin.cup_rad_s > 0 ? turn(next, water) : brake(water), tea: { ...run.tea, t_s: 0.0 } });
    onCup?.(next);
  };

  // The case's cup, its flakes scattered anew and its button pressed.
  useCheckSetting("teacup", (setting) => {
    if (preview || !sameBuild(cupFrom(cup, setting), cup)) return false;
    setRun(freshly(cup, pressOf(setting)));
    setRunning(true);
    return true;
  });

  if (preview || !onCup) return <TopView cup={cup} spin={run.spin} tea={run.tea} />;
  const shown = figures(cup, run.spin, run.tea.t_s);
  const turning = run.spin.cup_rad_s > 0;
  return (
    <WidgetCard
      title={t("experiments.teacup.play.title")}
      hint={t("experiments.teacup.play.hint")}
      actions={
        <>
          <Button size="sm" onClick={() => pressNow("stir")}>
            <RotateCcw className="size-4" aria-hidden />
            {t("experiments.teacup.play.stir")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => pressNow(turning ? "brake" : "turn")}>
            {turning ? <CircleStop className="size-4" aria-hidden /> : <Leaf className="size-4" aria-hidden />}
            {t(turning ? "experiments.teacup.play.brake" : "experiments.teacup.play.turn")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <IconAction
            icon={Shuffle}
            label={t("experiments.teacup.play.scatter")}
            variant="secondary"
            onClick={() => setRun(still())}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={SIDE.views}>
          <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
            <figure className="space-y-1">
              <TopView cup={cup} spin={run.spin} tea={run.tea} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.teacup.play.top")}
              </figcaption>
            </figure>
            <figure className="space-y-1">
              <SideView cup={cup} spin={run.spin} tea={run.tea} />
              <figcaption className="text-center text-caption text-muted">
                {t("experiments.teacup.play.side", { times: LAYER_DRAWN })}
              </figcaption>
            </figure>
          </div>
        </div>
        <div className={SIDE.column}>
          <CupSliders cup={cup} onCup={changeCup} />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.teacup.play.status.${statusKey(run.spin, shown)}`)}
          </p>
          <TeacupFigures shown={shown} t_s={run.tea.t_s} />
        </div>
      </div>
      <RotationChart cup={cup} spin={run.spin} now={run.tea.t_s} />
    </WidgetCard>
  );
}

function CupSliders({ cup, onCup }: { cup: Cup; onCup: (next: Cup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.teacup.play.${key}`);
  return (
    <>
      <SliderField
        label={p("speed")}
        unit={p("rpm_unit")}
        value={cup.speed_rpm}
        min={SLOWEST_RPM}
        max={FASTEST_RPM}
        step={5}
        digits={0}
        hint={p("speed_hint")}
        onChange={(v) => onCup(makeCup(Math.min(FASTEST_RPM, Math.max(SLOWEST_RPM, Math.round(v))), cup.depth_m))}
      />
      <SliderField
        label={p("depth")}
        unit="cm"
        value={cup.depth_m * 100}
        min={SHALLOWEST_M * 100}
        max={DEEPEST_M * 100}
        step={0.5}
        digits={1}
        hint={p("depth_hint")}
        onChange={(v) => onCup(makeCup(cup.speed_rpm, Math.min(DEEPEST_M, Math.max(SHALLOWEST_M, v / 100))))}
      />
    </>
  );
}

function TeacupFigures({ shown, t_s }: { shown: TeaFigures; t_s: number }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.teacup.figures.${key}`);
  const rpm = t("experiments.teacup.play.rpm_unit");
  return (
    <Figures
      tiles={[
        { key: "water", label: f("water"), value: shown.water_rpm, digits: 1, unit: rpm },
        { key: "cup", label: f("cup"), value: shown.cup_rpm, digits: 1, unit: rpm },
        { key: "layer", label: f("layer"), value: shown.layer_m * 1000, digits: 2, unit: "mm" },
        { key: "spin", label: f("spin"), value: shown.spin_s, digits: 0, unit: "s" },
        { key: "inflow", label: f("inflow"), value: shown.inflow_m_s * 100, digits: 1, unit: "cm/s" },
        { key: "upflow", label: f("upflow"), value: shown.upflow_m_s * 1000, digits: 2, unit: "mm/s" },
        { key: "since", label: f("since"), value: t_s, digits: 0, unit: "s" },
      ]}
    />
  );
}

/** The time the run's press sets: the spin-down time of the water or the cup, or a minute while nothing turns. */
function segmentTimeS(cup: Cup, spin: Spin): number {
  if (spin.cup_rad_s > 0) return spinTimeS(cup.depth_m, spin.cup_rad_s);
  return spin.water_rad_s > 0 ? spinTimeS(cup.depth_m, spin.water_rad_s) : 60;
}

/** The water's and the cup's turns a minute from the press on, the closed forms the flakes are stepped in. */
function RotationChart({ cup, spin, now }: { cup: Cup; spin: Spin; now: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const tau = segmentTimeS(cup, spin);
  const end = Math.max(3 * tau, 1.2 * now);
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_POINTS + 1 }, (_, k) => {
        const s = (end * k) / CHART_POINTS;
        const f = figures(cup, spin, s);
        return { t: s, water: f.water_rpm, cup: f.cup_rpm };
      }),
    [cup, spin, end],
  );
  // From naught, up to the next five turns a minute above the fastest: a water that has
  // nearly caught up stands next to the cylinder, not across the whole height.
  const top = Math.max(5, Math.ceil(Math.max(...rows.map((r) => Math.max(r.water, r.cup))) / 5) * 5);
  const c = (key: string) => t(`experiments.teacup.chart.${key}`);
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm text-secondary">{c("rotation_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "water", label: c("water"), color: hue(WATER_HUE), curve: "linear" },
          { key: "cup", label: c("cup"), color: hue(CUP_HUE), dashed: true, curve: "linear" },
        ]}
        axes={[
          {
            id: "y",
            title: `${c("rate")} (${t("experiments.teacup.play.rpm_unit")})`,
            domain: [0, top],
            format: (v) => formatNumber(v, 0, locale),
          },
        ]}
        x={{ key: "t", title: `${c("time")} (s)`, format: (v) => formatNumber(v, 0, locale) }}
        valueFormat={(v) => formatNumber(v, 1, locale)}
        references={[
          { axis: "x", value: now, label: c("now") },
          { axis: "x", value: tau, label: "τ" },
        ]}
        animationMs={0}
      />
    </div>
  );
}
