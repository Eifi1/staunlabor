import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ketchup";
import { ExhibitFrame } from "./exhibit-frame";
import { KetchupComputed, KetchupModel, KetchupTrick } from "./ketchup-sections";
import { SceneView, WidthChart, type Doing } from "./ketchup-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, type KetchupFigures, type Tube } from "./simulate/ketchup";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends. The widest tube is where the flow curve's measurement ends. */
const DIAMETER_MM = [8, 28] as const;
const TILT_DEG = [0, 90] as const;
const REST_PA = [25, 65] as const;
const WAIT_MIN = [0, 10] as const;
const JOLT_G = [0, 5] as const;

/** The film lasts at most so long, s: what takes longer is shown that much faster. */
const FILM_S = 12;
/** The preview: the tube open and holding, jolted, the ketchup out faster, and the empty tube a while. */
const PREVIEW = { holds: 1.5, flows: 5, rests: 1.5 } as const;
/** Slower than this the ketchup only creeps, s. */
const DAY_S = 86_400;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader did with the tube: nothing yet, its mouth opened, or jolted as well. */
type Act = "closed" | "open" | "jolted";

/** Whether the ketchup runs after `act`: by itself, or loosened by the jolt and heavy enough to go on. */
const flows = (act: Act, shown: KetchupFigures) =>
  act !== "closed" && (shown.comes || (act === "jolted" && shown.freed && shown.runs));

/** A time as one reads it: seconds, minutes or hours. */
function timeText(seconds: number, locale: string): string {
  if (seconds < 100) return `${formatSig(seconds, locale, 2)} s`;
  if (seconds < 6000) return `${formatNumber(seconds / 60, 0, locale)} min`;
  return `${formatNumber(seconds / 3600, 0, locale)} h`;
}

/**
 * First nothing, then all of it (`experiments.ketchup`): a tube of ketchup turned over holds, and once jolted it runs
 * out under the same weight. From the browser port (`simulate/ketchup.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function KetchupPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ketchup ?? null;
  return (
    <ExhibitFrame
      exhibit="ketchup"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ketchup.at.tube")}</p>
          <p>{t("experiments.ketchup.at.bottle")}</p>
        </>
      }
      whatHappens={<KetchupModel />}
      computed={<KetchupComputed />}
      sweetSpot={<KetchupTrick tube={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <KetchupPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The tube holding, jolted and running out, again and again, for the overview. */
export function KetchupPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((s) => s + dt));
  if (!defaults.data) return <PreviewPending />;
  const tube = defaults.data.ketchup;
  const at = clock % (PREVIEW.holds + PREVIEW.flows + PREVIEW.rests);
  const jolted = at >= PREVIEW.holds;
  const out = clamp((at - PREVIEW.holds) / PREVIEW.flows, [0, 1]);
  return <SceneView tube={tube} shown={figures(tube)} doing={{ open: true, jolted, flowing: jolted, out }} clock="" />;
}

/** What the reader is told: what holds the ketchup or how fast it comes, for every act and setting. */
function statusOf(p: Say, act: Act, shown: KetchupFigures, locale: string): string {
  const pa = (v: number) => formatNumber(v, 1, locale);
  const pulls = { weight: pa(shown.weight_pa), start: pa(shown.start_pa), jolted: pa(shown.jolted_pa) };
  if (act === "closed") return p("status.closed", pulls);
  if (flows(act, shown) && shown.empty_s !== null) {
    const how = p(shown.comes ? "status.comes" : "status.loose", pulls);
    if (shown.empty_s > DAY_S) return `${how} ${p("status.creeps")}`;
    const speed = formatSig(1000 * shown.speed_m_s, locale, 2);
    return `${how} ${p("status.speed", { speed, time: timeText(shown.empty_s, locale) })}`;
  }
  if (act === "open") return p("status.holds", pulls);
  return p(shown.freed ? "status.stops" : "status.weak", pulls);
}

function KetchupReadings({ shown }: { shown: KetchupFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ketchup.play.${key}`);
  const speed = 1000 * shown.speed_m_s;
  return (
    <Figures
      tiles={[
        { key: "weight", label: p("weight"), value: shown.weight_pa, digits: 1, unit: "Pa" },
        { key: "needs", label: p("needs"), value: shown.start_pa, digits: 1, unit: "Pa" },
        { key: "least", label: p("least"), value: shown.least_jolt_g, digits: 2, unit: "g" },
        { key: "speed", label: p("speed"), value: speed, digits: speed < 10 ? 2 : 0, unit: "mm/s" },
        { key: "wall", label: p("wall"), value: shown.wall_per_s, digits: 1, unit: "1/s" },
        { key: "core", label: p("core"), value: 100 * shown.core, digits: 1, unit: "%" },
        {
          key: "widest",
          label: p("widest"),
          value: shown.widest_mm,
          digits: 1,
          unit: "mm",
          note: shown.widest_mm === null ? p("every_width") : undefined,
        },
        {
          key: "steepest",
          label: p("steepest"),
          value: shown.steepest_deg,
          digits: 1,
          unit: "°",
          note: shown.steepest_deg === null ? p("every_tilt") : undefined,
        },
        {
          key: "lasts",
          label: p("lasts"),
          value: shown.comes_for_min,
          digits: 1,
          unit: "min",
          note: shown.comes_for_min === null ? p("always") : undefined,
        },
      ]}
    />
  );
}

function KetchupSliders({ tube, onTube }: { tube: Tube; onTube: (next: Tube) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ketchup.play.${key}`);
  const field = (key: keyof Tube, word: string, unit: string, ends: readonly [number, number], step: number) => (
    <SliderField
      label={p(word)}
      unit={unit}
      value={tube[key]}
      min={ends[0]}
      max={ends[1]}
      step={step}
      digits={step < 1 ? 1 : 0}
      hint={p(`${word}_hint`)}
      onChange={(v) => onTube({ ...tube, [key]: clamp(v, ends) })}
    />
  );
  return (
    <>
      {field("diameter_mm", "diameter", "mm", DIAMETER_MM, 0.5)}
      {field("tilt_deg", "tilt", "°", TILT_DEG, 1)}
      {field("jolt_g", "jolt_size", "g", JOLT_G, 0.1)}
      {field("wait_min", "wait", "min", WAIT_MIN, 0.1)}
      {field("rest_pa", "rest", "Pa", REST_PA, 1)}
    </>
  );
}

function KetchupPlay({ start }: { start: Tube }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ initially: false });
  const [tube, setTube] = useState(start);
  const [act, setAct] = useState<Act>("closed");
  /** How long the ketchup has run, in its own time, s. */
  const [ran, setRan] = useState(0);
  const shown = figures(tube);
  const empty = shown.empty_s ?? Infinity;
  const flowing = flows(act, shown);
  const moving = running && flowing && ran < empty;
  const faster = Math.max(1, empty / FILM_S);

  useFrameLoop(moving, (dt) => setRan((s) => Math.min(empty, s + dt * faster)));

  /** The tube filled again, its mouth closed. */
  const refill = () => {
    setRunning(false);
    setAct("closed");
    setRan(0);
  };
  const set = (next: Tube) => {
    refill();
    setTube(next);
  };
  /** Opens the mouth, or jolts as well; an empty tube is filled first. */
  const play = (next: Act) => {
    if (ran >= empty) setRan(0);
    setAct(next);
    setRunning(true);
  };

  // A check case's "Set it up": its tube, its ketchup and its jolt.
  useCheckSetting("ketchup", (setting) => {
    set({
      diameter_mm: settingNumber(setting, "diameter_mm", tube.diameter_mm),
      tilt_deg: settingNumber(setting, "tilt_deg", tube.tilt_deg),
      rest_pa: settingNumber(setting, "rest_pa", tube.rest_pa),
      wait_min: settingNumber(setting, "wait_min", tube.wait_min),
      jolt_g: settingNumber(setting, "jolt_g", tube.jolt_g),
    });
    return true;
  });

  const p: Say = (key, o) => t(`experiments.ketchup.play.${key}`, o);
  const doing: Doing = {
    open: act !== "closed",
    jolted: act === "jolted",
    flowing,
    out: flowing ? Math.min(1, ran / empty) : 0,
  };
  const rate = faster > 1 ? ` (${formatSig(faster, locale, 2)}×)` : "";
  const clock = flowing ? `${p("after", { time: timeText(ran, locale) })}${rate}` : "";
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={moving}
            onRunningChange={(on) => (on ? play(act === "closed" ? "open" : act) : setRunning(false))}
            started={act !== "closed"}
            disabled={act !== "closed" && !flowing}
            labels={{ start: p("open") }}
          />
          <RestartButton onClick={refill} labels={{ restart: p("refill") }} />
          <Button size="sm" disabled={moving} onClick={() => play("jolted")}>
            {p("jolt")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView tube={tube} shown={shown} doing={doing} clock={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <WidthChart tube={tube} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ketchup.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="min-h-16 text-sm font-medium text-primary" role="status">
            {statusOf(p, act, shown, locale)}
          </p>
          <KetchupSliders tube={tube} onTube={set} />
          <KetchupReadings shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
