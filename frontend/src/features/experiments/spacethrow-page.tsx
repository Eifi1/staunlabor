import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SpacethrowRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spacethrow";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  AIR_S,
  ASTRONAUT_KG,
  DRIFT_M_S,
  figures,
  GAP_M,
  STILL_M_S,
  THROW_M_S,
  TOOL_KG,
  TOOLS,
  type Setup,
  type SpaceThrowFigures,
} from "./simulate/spacethrow";
import { SpacethrowComputed, SpacethrowModel, SpacethrowTrick } from "./spacethrow-sections";
import { GapChart, momentOf, SceneView } from "./spacethrow-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** As fast as in space, ten and sixty times: the way home takes a minute, or half an hour. */
const SPEEDS = [1, 10, 60] as const;
/** The preview: again and again, ten times as fast, with a wait before the first throw and a rest at the end, s of hers. */
const PREVIEW = { speed: 10, wait: 10, rest: 15 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.spacethrow.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * Throwing to get about in space (`experiments.spacethrow`): an astronaut adrift throws her tools away one by one, and each
 * throw sends her the other way, from the browser port (`simulate/spacethrow.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function SpacethrowPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spacethrow as SpacethrowRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="spacethrow"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spacethrow.at.adrift")}</p>
          <p>{t("experiments.spacethrow.at.guess")}</p>
        </>
      }
      whatHappens={<SpacethrowModel />}
      computed={<SpacethrowComputed />}
      sweetSpot={<SpacethrowTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpacethrowPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The throws and the way home, again and again, for the overview. */
export function SpacethrowPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spacethrow as SpacethrowRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(start), [start]);
  useFrameLoop(running, (dt) => setClock((was) => was + dt * PREVIEW.speed));
  const now = (clock % (PREVIEW.wait + shown.run_s + PREVIEW.rest)) - PREVIEW.wait;
  return <SceneView setup={start} shown={shown} seconds={now < 0 ? null : Math.min(shown.run_s, now)} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: Exclude<keyof Setup, "way">) => settingNumber(setting, key, was[key]);
  return {
    astronaut_kg: n("astronaut_kg"),
    tool_kg: n("tool_kg"),
    tools: n("tools"),
    throw_m_s: n("throw_m_s"),
    drift_m_s: n("drift_m_s"),
    gap_m: n("gap_m"),
    way: setting.way === "towards" ? "towards" : "away",
  };
}

interface Controls {
  setup: Setup;
  onChange: (change: Partial<Setup>) => void;
}

/** What she throws: the throw, how many tools, and how heavy one is. */
function ThrowSliders({ setup, onChange }: Controls) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("tools")}
        unit=""
        value={setup.tools}
        min={TOOLS[0]}
        max={TOOLS[1]}
        step={1}
        digits={0}
        hint={p("tools_hint")}
        onChange={(v) => onChange({ tools: Math.round(clamp(v, TOOLS)) })}
      />
      <SliderField
        label={p("tool")}
        unit="kg"
        value={setup.tool_kg}
        min={TOOL_KG[0]}
        max={TOOL_KG[1]}
        step={0.5}
        digits={1}
        hint={p("tool_hint")}
        onChange={(v) => onChange({ tool_kg: clamp(v, TOOL_KG) })}
      />
      <SliderField
        label={p("throw")}
        unit="m/s"
        value={setup.throw_m_s}
        min={THROW_M_S[0]}
        max={THROW_M_S[1]}
        step={0.5}
        digits={1}
        hint={p("throw_hint")}
        onChange={(v) => onChange({ throw_m_s: clamp(v, THROW_M_S) })}
      />
    </>
  );
}

/** Where she starts: the drift, the distance, and her own mass. */
function StartSliders({ setup, onChange }: Controls) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("drift")}
        unit="m/s"
        value={setup.drift_m_s}
        min={DRIFT_M_S[0]}
        max={DRIFT_M_S[1]}
        step={0.02}
        digits={2}
        hint={p("drift_hint")}
        onChange={(v) => onChange({ drift_m_s: clamp(v, DRIFT_M_S) })}
      />
      <SliderField
        label={p("gap")}
        unit="m"
        value={setup.gap_m}
        min={GAP_M[0]}
        max={GAP_M[1]}
        step={5}
        digits={0}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_m: clamp(v, GAP_M) })}
      />
      <SliderField
        label={p("astronaut")}
        unit="kg"
        value={setup.astronaut_kg}
        min={ASTRONAUT_KG[0]}
        max={ASTRONAUT_KG[1]}
        step={5}
        digits={0}
        hint={p("astronaut_hint")}
        onChange={(v) => onChange({ astronaut_kg: clamp(v, ASTRONAUT_KG) })}
      />
    </>
  );
}

/** What the throws give, one by one and in one bundle, and when she is home. */
function SpacethrowTiles({ shown }: { shown: SpaceThrowFigures }) {
  const { p } = useWords();
  const speeds = [
    ["first_tile", shown.first_m_s],
    ["gain_tile", shown.gain_m_s],
    ["bundle_tile", shown.bundle_m_s],
    ["same_work_tile", shown.same_work_m_s],
    ["limit_tile", shown.limit_m_s],
    ["home_speed_tile", shown.home_m_s],
  ] as const;
  return (
    <Figures
      tiles={[
        ...speeds.map(([key, value]) => ({ key, label: p(key), value, digits: 3, unit: "m/s" })),
        { key: "home_tile", label: p("home_tile"), value: shown.home_s, digits: 0, unit: "s" },
      ]}
    />
  );
}

/** What the line under the drawing says: before the first throw a question, then her motion, at the end the outcome. */
function useStatus(setup: Setup, shown: SpaceThrowFigures, seconds: number | null, done: boolean): string {
  const { p, n } = useWords();
  if (seconds === null) return p(setup.drift_m_s > 0 ? "status.guess" : "status.guess_still");
  if (done) {
    if (shown.home_s === null) return p(shown.home_m_s < -STILL_M_S ? "status.lost" : "status.stands");
    if (shown.home_s > AIR_S) return p("status.late", { minutes: n(AIR_S / 60, 0) });
    const home = p("status.home", { seconds: n(shown.home_s, 0) });
    if (setup.drift_m_s === 0 || shown.turned_by === null) return home;
    return `${home} ${p("status.turned", { number: String(shown.turned_by) })}`;
  }
  const at = momentOf(setup, seconds);
  const moves = Math.abs(at.home_m_s) <= STILL_M_S ? "standing" : at.home_m_s > 0 ? "coming" : "leaving";
  return `${p("status.thrown", { thrown: String(at.thrown), tools: String(setup.tools) })} ${p(`status.${moves}`)}`;
}

function SpacethrowPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  // She waits before the first throw, so that the reader can guess.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  /** Since the first throw, s; null before it. */
  const [clock, setClock] = useState<number | null>(null);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(10);
  const done = clock !== null && clock >= shown.run_s;
  const seconds = done ? shown.run_s : clock;
  const says = useStatus(setup, shown, seconds, done);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? 0) + dt * speed;
    setClock(Math.min(next, shown.run_s));
    if (next >= shown.run_s) setRunning(false);
  });

  /** Another setup begins before the first throw; a running one starts over. */
  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setClock(null);
  };

  /** Throws; for a reader who asked for reduced motion the outcome stands at once. */
  const go = (next: Setup) => {
    const moves = startsRunning();
    setSetup(next);
    setClock(moves ? 0 : figures(next).run_s);
    setRunning(moves);
  };

  // A check case's "Set it up": its astronaut and tools, and off they go.
  useCheckSetting("spacethrow", (setting) => {
    go(setupFrom(setup, setting));
    return true;
  });

  const run = (on: boolean) => {
    if (on && (done || !startsRunning())) go(setup);
    else setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock !== null && !done} onRunningChange={run} />
          <RestartButton onClick={() => setClock(null)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <ToggleGroup
            label={p("way")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={setup.way}
            onChange={(way: Setup["way"]) => change({ way })}
            options={[
              { value: "away", label: p("way_away") },
              { value: "towards", label: p("way_towards") },
            ]}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} labelOf={(factor) => `${factor}×`} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <GapChart setup={setup} shown={shown} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spacethrow.gap.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <ThrowSliders setup={setup} onChange={change} />
          <StartSliders setup={setup} onChange={change} />
          <SpacethrowTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
