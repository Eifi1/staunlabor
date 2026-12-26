import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MpembaRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/mpemba";
import { ExhibitFrame } from "./exhibit-frame";
import { MpembaComputed, MpembaModel, MpembaTrick } from "./mpemba-sections";
import { BeakerScene, CoursesChart, SeriesBoard, WaterKey } from "./mpemba-views";
import { startsRunning, useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ABOVE_AIR_K,
  AIR_C,
  COLD_C,
  figures,
  HOT_C,
  MOST_BELOW_K,
  MOST_SEED,
  RUNS,
  WALL_W_M2K,
  type MpembaFigures,
  type Setup,
} from "./simulate/mpemba";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** One experiment, whatever its hours, takes this long to watch, s; a frame counts for this much at most. */
const PLAY_S = 12;
const LONGEST_FRAME_S = 0.1;
/** The preview's experiment of the series, how long it takes, s, where it starts and when it begins again, in shares of an experiment:
 *  4.5 s in, when its picture is taken, the hot water has its first ice and the cold one is still liquid. */
const PREVIEW = { run: 1, play_s: 17, from: 0.05, round: 1.15 } as const;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));
/** The deepest supercooling a freezer allows: half a kelvin above its air. */
const deepest = (air: number) => Math.min(MOST_BELOW_K, -air - ABOVE_AIR_K);
const longest = (shown: MpembaFigures) => Math.max(shown.hot.solid_min, shown.cold.solid_min);

/**
 * Does hot water freeze before cold? (`experiments.mpemba`): two beakers in a freezer, three stopwatches and a series of twenty
 * experiments, from the browser port (`simulate/mpemba.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function MpembaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mpemba as MpembaRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="mpemba"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.mpemba.at.freezer")}</p>
          <p>{t("experiments.mpemba.at.clocks")}</p>
          <p>{t("experiments.mpemba.at.model")}</p>
        </>
      }
      whatHappens={<MpembaModel />}
      computed={<MpembaComputed />}
      sweetSpot={<MpembaTrick setup={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MpembaPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** One experiment again and again, for the overview. */
export function MpembaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.mpemba as MpembaRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [time, setTime] = useState(0);
  useFrameLoop(running, (dt) => setTime((before) => before + dt));
  const shown = useMemo(() => (start ? figures(start, PREVIEW.run) : null), [start]);
  if (!start || !shown) return <PreviewPending />;
  const share = Math.min(1, (PREVIEW.from + time / PREVIEW.play_s) % PREVIEW.round);
  return <BeakerScene shown={shown} setup={start} minute={share * longest(shown)} />;
}

/** The three stopwatches of both waters: each runs until its moment, then its row says who was first. */
function Stopwatches({ shown, minute }: { shown: MpembaFigures; minute: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.mpemba.clocks.${key}`);
  return (
    <table className="w-full text-sm">
      <caption className="pb-1 text-left text-caption text-muted">{c("caption")}</caption>
      <thead>
        <tr className="border-b border-subtle text-left">
          <td />
          {["hot", "cold", "winner"].map((key) => (
            <th key={key} scope="col" className="py-1 pl-2 text-right font-medium">
              {c(key)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {(["zero", "first", "solid"] as const).map((clock) => {
          const stop = `${clock}_min` as const;
          const [hot, cold] = [shown.hot[stop], shown.cold[stop]];
          // Two that round to the same minute get decimals, or the winner would have no lead to show.
          const digits = Math.abs(hot - cold) < 1 ? 2 : 0;
          const over = minute >= Math.min(hot, cold);
          return (
            <tr key={clock} data-testid={`clock-${clock}`} className="border-b border-subtle">
              <th scope="row" className="py-1 text-left font-normal">
                {c(clock)}
              </th>
              {[hot, cold].map((stops, k) => (
                <td key={k} className={`py-1 pl-2 text-right tabular-nums ${minute < stops ? "text-muted" : ""}`}>
                  {formatNumber(Math.min(minute, stops), digits, locale)}
                </td>
              ))}
              <td className="py-1 pl-2 text-right font-medium">{over ? c(hot < cold ? "hot" : "cold") : "–"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function MpembaSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mpemba.play.${key}`);
  const below = [0, deepest(setup.air_c)] as const;
  return (
    <>
      <ToggleGroup
        label={p("lid")}
        labelPlacement="above"
        size="sm"
        value={setup.lid ? "lid" : "open"}
        onChange={(v: "lid" | "open") => onChange({ lid: v === "lid" })}
        options={[
          { value: "open", label: p("lid_open") },
          { value: "lid", label: p("lid_on") },
        ]}
      />
      <SliderField
        label={p("wall")}
        unit="W/(m²·K)"
        value={setup.wall_w_m2k}
        min={WALL_W_M2K[0]}
        max={WALL_W_M2K[1]}
        step={0.5}
        digits={1}
        marks={[4.5]}
        hint={p("wall_hint")}
        onChange={(v) => onChange({ wall_w_m2k: clamp(v, WALL_W_M2K) })}
      />
      <SliderField
        label={p("hot")}
        unit="°C"
        value={setup.hot_c}
        min={HOT_C[0]}
        max={HOT_C[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ hot_c: clamp(v, HOT_C) })}
      />
      <SliderField
        label={p("cold")}
        unit="°C"
        value={setup.cold_c}
        min={COLD_C[0]}
        max={COLD_C[1]}
        step={1}
        digits={0}
        onChange={(v) => onChange({ cold_c: clamp(v, COLD_C) })}
      />
      <SliderField
        label={p("air")}
        unit="°C"
        value={setup.air_c}
        min={AIR_C[0]}
        max={AIR_C[1]}
        step={1}
        digits={0}
        onChange={(v) => {
          const air = clamp(v, AIR_C);
          onChange({ air_c: air, below_k: Math.min(setup.below_k, deepest(air)) });
        }}
      />
      <SliderField
        label={p("below")}
        unit="K"
        value={setup.below_k}
        min={0}
        max={below[1]}
        step={0.5}
        digits={1}
        hint={p("below_hint")}
        onChange={(v) => onChange({ below_k: clamp(v, below) })}
      />
    </>
  );
}

function MpembaTiles({ shown }: { shown: MpembaFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.mpemba.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "first", label: p("chance_first"), value: 100 * shown.chance_first, digits: 0, unit: "%" },
        { key: "solid", label: p("chance_solid"), value: 100 * shown.chance_solid, digits: 0, unit: "%" },
        { key: "lost_hot", label: p("lost_hot"), value: 100 * shown.hot.lost_zero, digits: 1, unit: "%" },
        { key: "lost_cold", label: p("lost_cold"), value: 100 * shown.cold.lost_zero, digits: 1, unit: "%" },
      ]}
    />
  );
}

/** Which line tells how the experiment stands; its words are `experiments.mpemba.play.status.<key>`. */
function statusKey(shown: MpembaFigures, share: number): string {
  if (share < 1) return "running";
  const who = (clock: "first_min" | "solid_min") => (shown.hot[clock] < shown.cold[clock] ? "hot" : "cold");
  return `${who("first_min")}_${who("solid_min")}`;
}

function MpembaPlay({ start }: { start: MpembaRequest }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(start);
  const [run, setRun] = useState(0);
  // How much of the experiment is over. A reader who asked for reduced motion finds it at its end.
  const [share, setShare] = useState(() => (startsRunning() ? 0 : 1));
  const { running, setRunning } = useRunning({});
  const over = share >= 1;
  const shown = useMemo(() => figures(setup, run), [setup, run]);
  const minute = share * longest(shown);
  const played = over ? run + 1 : run;

  useFrameLoop(running && !over, (dt) =>
    setShare((before) => Math.min(1, before + Math.min(LONGEST_FRAME_S, dt) / PLAY_S)),
  );

  /** Another beaker or freezer: the experiments so far are worked out anew, this one to its end. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setShare(1);
    setSetup((before) => ({ ...before, ...next }));
  };
  const next = () => {
    if (run + 1 < RUNS) setRun(run + 1);
    else {
      setRun(0);
      setSetup({ ...setup, seed: setup.seed < MOST_SEED ? setup.seed + 1 : 0 });
    }
    setShare(startsRunning() ? 0 : 1);
    setRunning(startsRunning());
  };
  const all = () => {
    setRunning(false);
    setRun(RUNS - 1);
    setShare(1);
  };

  // A check case's "Set it up": its two waters, its freezer, lid and wall, at the end of the experiment.
  useCheckSetting("mpemba", (setting) => {
    const n = (key: keyof Omit<Setup, "lid">) => settingNumber(setting, key, start[key]);
    setRun(settingNumber(setting, "run", 0));
    change({
      hot_c: n("hot_c"),
      cold_c: n("cold_c"),
      air_c: n("air_c"),
      wall_w_m2k: n("wall_w_m2k"),
      lid: setting.lid === "lid",
      below_k: n("below_k"),
      seed: n("seed"),
    });
    return true;
  });

  const p = (key: string, values?: Record<string, string>) => t(`experiments.mpemba.play.${key}`, values);
  const wins = (row: 0 | 1) => String(shown.series.slice(0, played).filter((won) => won[row]).length);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !over} onRunningChange={setRunning} started={share > 0} disabled={over} />
          <RestartButton onClick={() => setShare(0)} onRunningChange={setRunning} />
          <IconAction icon={Shuffle} label={p("next")} variant="secondary" onClick={next} />
          <Button size="sm" variant="secondary" disabled={over && run === RUNS - 1} onClick={all}>
            {p("all")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <BeakerScene shown={shown} setup={setup} minute={minute} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.mpemba.scene.caption")}
            </figcaption>
          </figure>
          <Stopwatches shown={shown} minute={minute} />
          <figure className="space-y-1" data-no-dock>
            <CoursesChart shown={shown} setup={setup} minute={minute} />
            <figcaption className="space-y-1 text-center text-caption text-muted">
              <WaterKey />
              <span className="block">{t("experiments.mpemba.chart.caption")}</span>
            </figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <SeriesBoard series={shown.series} played={played} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.mpemba.board.caption", { played: String(played), first: wins(0), solid: wins(1) })}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {p(`status.${statusKey(shown, share)}`, { run: String(run + 1), runs: String(RUNS) })}
          </p>
          <MpembaSliders setup={setup} onChange={change} />
          <MpembaTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
