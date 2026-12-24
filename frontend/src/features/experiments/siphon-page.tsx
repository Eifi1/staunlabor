import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SiphonRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/siphon";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { ALTITUDE_M, CREST_M, FALL_M, figures, INLET_M, later, STEP_S, type Hose } from "./simulate/siphon";
import { SiphonComputed, SiphonModel, SiphonTrick } from "./siphon-sections";
import { PressureChart, SceneView, type Shown } from "./siphon-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The hose as the reader has it: never filled, full, or run empty back into the tank. */
type Filling = "empty" | "full" | "back";

/** A run: the hose's filling, how far the tank's surface has fallen, a step's rest, and how far the water
 *  in the hose has moved, in metres, for the drawing. */
interface Run {
  filling: Filling;
  drop: number;
  rest: number;
  moved: number;
}

const UNFILLED: Run = { filling: "empty", drop: 0, rest: 0, moved: 0 };
const FILLED: Run = { ...UNFILLED, filling: "full" };
/** How long the preview shows the emptied tank before it is full again, in seconds. */
const PREVIEW_REST_S = 3;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/** What the hose is seen to do: a full one what the model says, any other that it is not full. One that ran back
 *  says so only while its outlet is over the water: lowered again, it is an empty hose like any other. */
function shownOf(hose: Hose, run: Run): Shown {
  const now = figures(hose, run.drop);
  if (run.filling === "full") return now.regime;
  return run.filling === "back" && now.head_m < 0 ? "back" : "empty";
}

/** The run in a hose just filled or moved: with its outlet over the water a full one runs back and is empty. */
function settled(hose: Hose, run: Run): Run {
  return shownOf(hose, run) === "back" ? { ...run, filling: "back" } : run;
}

/** The run `dt` seconds on: whole steps, the rest kept for the next frame. */
function advance(hose: Hose, run: Run, dt: number): Run {
  if (run.filling !== "full") return run;
  const due = run.rest + dt;
  const steps = Math.floor(due / STEP_S);
  return {
    ...run,
    drop: steps > 0 ? later(hose, run.drop, steps) : run.drop,
    rest: due - steps * STEP_S,
    moved: run.moved + figures(hose, run.drop).speed_m_s * dt,
  };
}

/**
 * The siphon (`experiments.siphon`): a tank, a hose over its rim, and the water
 * that climbs out by itself once the hose is full, from the browser port
 * (`simulate/siphon.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function SiphonPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.siphon as SiphonRequest | undefined) ?? null;
  const [chosen, setHose] = useState<Hose | null>(null);
  const hose = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="siphon"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.siphon.at.hose")}</p>
          <p>{t("experiments.siphon.at.full")}</p>
          <p>{t("experiments.siphon.at.here")}</p>
        </>
      }
      whatHappens={<SiphonModel />}
      computed={<SiphonComputed />}
      sweetSpot={<SiphonTrick hose={start} />}
    >
      {defaults.isPending || !hose ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SiphonPlay hose={hose} onHose={setHose} />
      )}
    </ExhibitFrame>
  );
}

/** The tank running empty over its rim, again and again, for the overview. */
export function SiphonPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const hose = defaults.data?.siphon as SiphonRequest | undefined;
  const [run, setRun] = useState<Run>(FILLED);
  useFrameLoop(!paused && hose !== undefined, (dt) => {
    if (!hose) return;
    setRun((r) => {
      if (r.drop < INLET_M) return advance(hose, r, dt);
      // Emptied: the rest counts the pause until the tank is full again.
      return r.rest < PREVIEW_REST_S ? { ...r, rest: r.rest + dt } : FILLED;
    });
  });
  if (!hose) return <PreviewPending />;
  return <SceneView hose={hose} drop={run.drop} shown={shownOf(hose, run)} moved={run.moved} />;
}

/** The crest, the outlet and the air. */
function SiphonSliders({ hose, onChange }: { hose: Hose; onChange: (next: Partial<Hose>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.siphon.play.${key}`);
  return (
    <>
      <SliderField
        label={p("crest")}
        unit="m"
        value={hose.crest_m}
        min={CREST_M[0]}
        max={CREST_M[1]}
        step={0.01}
        digits={2}
        log
        marks={[1.52, 10]}
        hint={p("crest_hint")}
        onChange={(v) => onChange({ crest_m: clamp(v, CREST_M) })}
      />
      <SliderField
        label={p("fall")}
        unit="m"
        value={hose.fall_m}
        min={FALL_M[0]}
        max={FALL_M[1]}
        step={0.01}
        digits={2}
        marks={[0]}
        hint={p("fall_hint")}
        onChange={(v) => onChange({ fall_m: clamp(v, FALL_M) })}
      />
      <SliderField
        label={p("altitude")}
        unit="m"
        value={hose.altitude_m}
        min={ALTITUDE_M[0]}
        max={ALTITUDE_M[1]}
        step={10}
        digits={0}
        marks={[2502, 11_887]}
        hint={p("altitude_hint")}
        onChange={(v) => onChange({ altitude_m: clamp(v, ALTITUDE_M) })}
      />
    </>
  );
}

/** The figures: what flows only while the hose is full, the air's always. */
function SiphonTiles({ hose, run }: { hose: Hose; run: Run }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.siphon.play.${key}`);
  const now = figures(hose, run.drop);
  const shown = shownOf(hose, run);
  const full = shown === "runs" || shown === "boils" || shown === "parts" || shown === "level";
  return (
    <Figures
      tiles={[
        { key: "flow", label: p("flow_tile"), value: full ? now.flow_l_min : 0, digits: 1, unit: "l/min" },
        { key: "speed", label: p("speed_tile"), value: full ? now.speed_m_s : 0, digits: 2, unit: "m/s" },
        { key: "ideal", label: p("ideal_tile"), value: now.ideal_m_s, digits: 2, unit: "m/s" },
        { key: "crest", label: p("crest_tile"), value: full ? now.crest_pa / 1000 : null, digits: 1, unit: "kPa" },
        { key: "air", label: p("air_tile"), value: now.air_pa / 1000, digits: 1, unit: "kPa" },
        { key: "limit", label: p("limit_tile"), value: now.limit_m, digits: 2, unit: "m" },
      ]}
    />
  );
}

function SiphonPlay({ hose, onHose }: { hose: Hose; onHose: (next: Hose) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [run, setRun] = useState<Run>(UNFILLED);
  const shown = shownOf(hose, run);
  const flows = shown === "runs" || shown === "boils";

  useFrameLoop(running && flows, (dt) => setRun((r) => advance(hose, r, dt)));

  /** The hose moved by hand: the tank keeps its water, and a full hose stays full unless it runs back. */
  const change = (next: Partial<Hose>) => {
    const moved = { ...hose, ...next };
    onHose(moved);
    setRun((r) => settled(moved, r));
  };
  const fill = () => {
    setRun((r) => settled(hose, { ...r, filling: "full" }));
    setRunning(true);
  };

  // A check case's "Set it up": its hose, filled, over a full tank.
  useCheckSetting("siphon", (setting) => {
    const next: Hose = {
      crest_m: settingNumber(setting, "crest_m", hose.crest_m),
      fall_m: settingNumber(setting, "fall_m", hose.fall_m),
      altitude_m: settingNumber(setting, "altitude_m", hose.altitude_m),
    };
    onHose(next);
    setRun(settled(next, FILLED));
    return true;
  });

  const p = (key: string, o?: Record<string, string>) => t(`experiments.siphon.play.${key}`, o);
  const now = figures(hose, run.drop);
  const status = p(`status.${shown}`, {
    flow: formatNumber(now.flow_l_min, 1, locale),
    crest: formatNumber(now.crest_pa / 1000, 1, locale),
    limit: formatNumber(now.limit_m, 2, locale),
    rise: formatNumber(now.rise_m, 2, locale),
  });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={run.moved > 0} />
          <RestartButton onClick={() => setRun(UNFILLED)} />
          <Button size="sm" disabled={run.filling === "full"} onClick={fill}>
            {p("fill")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView hose={hose} drop={run.drop} shown={shown} moved={run.moved} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PressureChart hose={hose} drop={run.drop} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.siphon.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SiphonSliders hose={hose} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SiphonTiles hose={hose} run={run} />
        </div>
      </div>
    </WidgetCard>
  );
}
