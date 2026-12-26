import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { FleajumpRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fleajump";
import { ExhibitFrame } from "./exhibit-frame";
import { FleajumpComputed, FleajumpModel, FleajumpTrick } from "./fleajump-sections";
import { FlightView, momentOf, PushChart, PushView, RUN_S } from "./fleajump-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  figures,
  LOAD_MS,
  MASS_MG,
  MUSCLE_W_KG,
  PUSH_MM,
  SHARE,
  SPEED_M_S,
  type FleaFigures,
  type Setup,
} from "./simulate/fleajump";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview runs again and again, with a rest at the end, s. */
const PREVIEW_REST_S = 1.5;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.fleajump.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The flea that draws a spring (`experiments.fleajump`): two fleas with the same legs push off, one with a spring its muscles have
 * loaded slowly, one with muscles alone, from the browser port (`simulate/fleajump.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FleajumpPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fleajump as FleajumpRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="fleajump"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fleajump.at.two")}</p>
          <p>{t("experiments.fleajump.at.guess")}</p>
        </>
      }
      whatHappens={<FleajumpModel />}
      computed={<FleajumpComputed />}
      sweetSpot={<FleajumpTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FleajumpPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both jumps, again and again, for the overview. */
export function FleajumpPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fleajump as FleajumpRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(start), [start]);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  return <FlightView shown={shown} moment={momentOf(shown, Math.min(RUN_S, clock % (RUN_S + PREVIEW_REST_S)))} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "air">) => settingNumber(setting, key, was[key]);
  return {
    speed_m_s: n("speed_m_s"),
    push_mm: n("push_mm"),
    load_ms: n("load_ms"),
    muscle_w_kg: n("muscle_w_kg"),
    share: n("share"),
    angle_deg: n("angle_deg"),
    mass_mg: n("mass_mg"),
    air: setting.air !== "off",
  };
}

interface Controls {
  setup: Setup;
  onChange: (change: Partial<Setup>) => void;
}

/** The push: its length and speed, and how long the spring is loaded. */
function PushSliders({ setup, onChange }: Controls) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("push")}
        unit="mm"
        value={setup.push_mm}
        min={PUSH_MM[0]}
        max={PUSH_MM[1]}
        step={0.01}
        digits={2}
        hint={p("push_hint")}
        onChange={(v) => onChange({ push_mm: clamp(v, PUSH_MM) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={setup.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={0.05}
        digits={2}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_m_s: clamp(v, SPEED_M_S) })}
      />
      <SliderField
        label={p("load")}
        unit="ms"
        value={setup.load_ms}
        min={LOAD_MS[0]}
        max={LOAD_MS[1]}
        step={5}
        digits={0}
        hint={p("load_hint")}
        onChange={(v) => onChange({ load_ms: clamp(v, LOAD_MS) })}
      />
    </>
  );
}

/** The muscles: their power and their share of the body. */
function MuscleSliders({ setup, onChange }: Controls) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("muscle")}
        unit="W/kg"
        value={setup.muscle_w_kg}
        min={MUSCLE_W_KG[0]}
        max={MUSCLE_W_KG[1]}
        step={5}
        digits={0}
        hint={p("muscle_hint")}
        onChange={(v) => onChange({ muscle_w_kg: clamp(v, MUSCLE_W_KG) })}
      />
      <SliderField
        label={p("share")}
        unit="%"
        value={setup.share * 100}
        min={SHARE[0] * 100}
        max={SHARE[1] * 100}
        step={1}
        digits={0}
        hint={p("share_hint")}
        onChange={(v) => onChange({ share: clamp(v / 100, SHARE) })}
      />
    </>
  );
}

/** The flight: the angle, the flea's mass, and the air. */
function FlightControls({ setup, onChange }: Controls) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={1}
        digits={0}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
      <SliderField
        label={p("mass")}
        unit="mg"
        value={setup.mass_mg}
        min={MASS_MG[0]}
        max={MASS_MG[1]}
        step={0.1}
        digits={1}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_mg: clamp(v, MASS_MG) })}
      />
      <Switch
        label={p("air")}
        description={p("air_hint")}
        checked={setup.air}
        onCheckedChange={(air) => onChange({ air })}
      />
    </>
  );
}

/** The push's time and what it asks of the muscles, then both jumps. */
function FleajumpTiles({ shown }: { shown: FleaFigures }) {
  const { p, n } = useWords();
  const cm = (key: string, metres: number, note?: string) => ({
    key,
    label: p(key),
    value: metres * 100,
    digits: 1,
    unit: "cm",
    note,
  });
  return (
    <Figures
      tiles={[
        { key: "push_tile", label: p("push_tile"), value: shown.push_ms, digits: 1, unit: "ms" },
        { key: "direct_tile", label: p("direct_tile"), value: shown.direct_w_kg, digits: 0, unit: "W/kg" },
        { key: "load_tile", label: p("load_tile"), value: shown.load_w_kg, digits: 0, unit: "W/kg" },
        { key: "alone_tile", label: p("alone_tile"), value: shown.muscle_m_s, digits: 2, unit: "m/s" },
        cm("range_tile", shown.spring.range_m, p("lengths_note", { lengths: n(shown.lengths, 0) })),
        cm("range_alone_tile", shown.muscle.range_m),
        cm("height_tile", shown.spring.height_m, p("left_note", { share: n(100 * shown.height_left, 0) })),
        cm("height_alone_tile", shown.muscle.height_m),
      ]}
    />
  );
}

/** What the line says: before the run a question, then the part shown, at the end the outcome. */
function useStatus(setup: Setup, shown: FleaFigures, part: ReturnType<typeof momentOf>["part"]): string {
  const { p, n } = useWords();
  if (part !== "done") return p(`status.${part}`);
  if (!shown.loads) {
    return p("status.short", {
      load: n(setup.load_ms, 0),
      need: n(shown.load_w_kg, 0),
      most: n(setup.muscle_w_kg, 0),
    });
  }
  const speeds = { spring: n(setup.speed_m_s, 2), muscle: n(shown.muscle_m_s, 2) };
  // Speeds that read alike count as alike, or the line would contradict itself.
  const without = Math.round(100 * shown.muscle_m_s) >= Math.round(100 * setup.speed_m_s);
  return p(without ? "status.without" : "status.with", speeds);
}

function FleajumpPlay({ start }: { start: Setup }) {
  const { p } = useWords();
  // Nobody jumps before the reader starts them, so that he can guess.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  /** Into the run, s; null before it. */
  const [clock, setClock] = useState<number | null>(null);
  const moment = momentOf(shown, clock);
  const says = useStatus(setup, shown, moment.part);

  useFrameLoop(running, (dt) => {
    const next = Math.min(RUN_S, (clock ?? 0) + dt);
    setClock(next);
    if (next >= RUN_S) setRunning(false);
  });

  /** Another setup: the run stops and waits for a new start. */
  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setClock(null);
    setRunning(false);
  };

  /** Jumps; for a reader who asked for reduced motion the outcome stands at once. */
  const go = () => {
    const moves = startsRunning();
    setClock(moves ? 0 : RUN_S);
    setRunning(moves);
  };

  // A check case's "Set it up": its flea, and off it goes.
  useCheckSetting("fleajump", (setting) => {
    setSetup(setupFrom(setup, setting));
    go();
    return true;
  });

  const run = (on: boolean) => {
    if (on && (clock === null || moment.part === "done" || !startsRunning())) go();
    else setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock !== null && moment.part !== "done"} onRunningChange={run} />
          <RestartButton onClick={go} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <FlightView shown={shown} moment={moment} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <PushView setup={setup} shown={shown} moment={moment} />
            <figcaption className="text-center text-caption text-muted">{p("push_caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PushChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <PushSliders setup={setup} onChange={change} />
          <MuscleSliders setup={setup} onChange={change} />
          <FlightControls setup={setup} onChange={change} />
          <FleajumpTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
