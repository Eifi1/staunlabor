import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Hand } from "lucide-react";
import { Button, LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hose";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { HoseBuild, HoseComputed, HoseModel, HoseTrick } from "./hose-sections";
import { ArgandLegend, ArgandView, HoseView } from "./hose-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  advance,
  atRest,
  criticalSpeed,
  FLOW_MAX_L_MIN,
  flowLMinOf,
  flowU,
  flutterRate,
  gravityParameter,
  loci,
  massRatio,
  nudged,
  refusal,
  rhs,
  slopeRms,
  speedMS,
  STEP_TAU,
  thrustN,
  timeScalePerS,
  verdict,
  type Hose,
  type Pair,
  type Verdict,
} from "./simulate/hose";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { RestartButton, RunPauseButton } from "./play-controls";

/** The flows the page computes the roots at, L/min: the slider's every stop. */
const FLOWS = Array.from({ length: FLOW_MAX_L_MIN + 1 }, (_, q) => q);
/** The hose has whipped this long, s, before the answer to the page's question comes out. */
const TRIED_AFTER_S = 1.5;
/** Below this slope, rad, the hose hangs still. */
const STILL_RAD = 1e-4;
/** The most steps one frame takes: after a hidden tab, the hose goes on, not catches up. */
const MOST_STEPS = 2000;
/** The preview's flow, L/min: past the crossing, so the overview's hose whips. */
const PREVIEW_FLOW_L_MIN = 120;
/** The Argand diagram's flows: a third past the crossing, as far as the reader has turned the water. */
const ARGAND_PAST = 1.3;

/** The last flow the Argand diagram follows, L/min: a third past where the hose
 *  starts to whip (far past it, the paths run off into growth and the
 *  crossing is lost in the frame), or the reader's flow if further. */
const argandReach = (flow: number, critical: number | null) =>
  Math.min(FLOW_MAX_L_MIN, Math.max(flow, Math.ceil(ARGAND_PAST * (critical ?? FLOW_MAX_L_MIN))));

/** What the reader has set: the flow, the hose's length and gravity. */
interface Setup {
  flow: number;
  length: number;
  gravity: boolean;
}

/** The hose the setup asks for, from the one the defaults bring; one the
 *  engine would refuse, as a setting from outside the page might ask, is the
 *  defaults'. */
function built(base: Hose, s: Setup): Hose {
  const h = { ...base, length_m: s.length, gravity_m_s2: s.gravity ? base.gravity_m_s2 : 0 };
  return refusal(h) === null ? h : base;
}

/** What the page computes once per hose: its numbers, the roots at every flow,
 *  the crossing. */
export interface HoseNumbers {
  beta: number;
  gamma: number;
  rows: Pair[][];
  uCr: number | null;
  /** The flow where it starts to whip, L/min, and how often it then swings, Hz. */
  criticalFlow: number | null;
  flutterHz: number | null;
  /** `Re ω` of the motion that starts to grow there. */
  crossing: number | null;
}

function numbersOf(h: Hose): HoseNumbers {
  const [beta, gamma] = [massRatio(h), gravityParameter(h)];
  const uCr = criticalSpeed(beta, gamma);
  const crossing = uCr === null ? null : flutterRate(beta, gamma, uCr);
  return {
    beta,
    gamma,
    rows: loci(
      beta,
      gamma,
      FLOWS.map((q) => flowU(h, q)),
    ),
    uCr,
    criticalFlow: uCr === null ? null : flowLMinOf(h, uCr),
    flutterHz: crossing === null ? null : (crossing * timeScalePerS(h)) / (2 * Math.PI),
    crossing,
  };
}

/** Whether the play is the check case's: its flow, length and gravity. */
function isSetUp(setting: CheckSetting, s: Setup): boolean {
  return (
    settingNumber(setting, "flow_l_min", s.flow) === s.flow &&
    settingNumber(setting, "length_m", s.length) === s.length &&
    settingNumber(setting, "gravity", s.gravity ? 1 : 0) === (s.gravity ? 1 : 0)
  );
}

/**
 * The dancing hose (`experiments.hose`): a hanging garden hose, its swing
 * stepped frame by frame by the browser port (`simulate/hose.ts`, held to the
 * engine by `simulate.test.ts`); the roots at every flow, the crossing and the
 * Argand diagram from the same port. No route: the hose comes with the defaults.
 */
export function HosePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.hose ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  // Each check case taken is a new play, which nudges the case's hose.
  const [session, setSession] = useState(0);
  const held = useHeld();
  const setup = chosen ?? (data ? { flow: data.flow_l_min, length: data.hose.length_m, gravity: true } : null);
  const h = data && setup ? built(data.hose, setup) : null;
  // The roots at every flow and the crossing: once per hose, not per flow.
  const [length, gravity] = [setup?.length, setup?.gravity];
  const numbers = useMemo(
    () =>
      data && length !== undefined && gravity !== undefined
        ? numbersOf(built(data.hose, { flow: 0, length, gravity }))
        : null,
    [data, length, gravity],
  );
  useTakeCheckRequest("hose", setup, (setting, current) => {
    setSetup({
      flow: Math.round(settingNumber(setting, "flow_l_min", current.flow)),
      length: settingNumber(setting, "length_m", current.length),
      gravity: settingNumber(setting, "gravity", current.gravity ? 1 : 0) !== 0,
    });
    setSession((n) => n + 1);
  });
  const ready = !defaults.isPending && h && setup && numbers;
  return (
    <ExhibitFrame
      exhibit="hose"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hose.at.hangs")}</p>
          <p>{t("experiments.hose.at.flow")}</p>
          <p>{t("experiments.hose.at.here")}</p>
        </>
      }
      whatHappens={<HoseModel />}
      computed={<HoseComputed />}
      sweetSpot={
        ready ? (
          <HoseTrick
            hose={h}
            flows={FLOWS}
            rows={numbers.rows}
            flow={setup.flow}
            critical={
              numbers.criticalFlow !== null && numbers.criticalFlow <= FLOW_MAX_L_MIN ? numbers.criticalFlow : null
            }
          />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {!ready ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <HosePlay key={session} h={h} setup={setup} onSetup={setSetup} numbers={numbers} held={held} />
          <HoseBuild
            hose={h}
            gravity={setup.gravity}
            critical={numbers.criticalFlow}
            onLength={(length) => setSetup({ ...setup, length })}
            onGravity={(gravity) => setSetup({ ...setup, gravity })}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The page's hose past its crossing, nudged once and whipping, for the overview. */
export function HosePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.hose;
  return data ? <PreviewRide h={data.hose} paused={paused} /> : <PreviewPending />;
}

function PreviewRide({ h, paused }: { h: Hose; paused: boolean }) {
  const ride = useHoseRide(h, PREVIEW_FLOW_L_MIN, !paused, false);
  return <Drawn h={h} flow={PREVIEW_FLOW_L_MIN} state={ride.y} />;
}

function Drawn({ h, flow, state }: { h: Hose; flow: number; state: readonly number[] }) {
  return (
    <HoseView
      state={state}
      lengthM={h.length_m}
      speedMS={speedMS(h, flow)}
      gravity={h.gravity_m_s2}
      boreM={h.inner_m}
    />
  );
}

/** The time loop's state, stepped by the frame loop at the hose's own time. */
interface Ride {
  y: number[];
  owed: number;
  side: 1 | -1;
  /** How long the hose has whipped, s. */
  whipped: number;
}

/** The ride and its clock: stepped by the frame loop, nudged by the reader,
 *  the answer let out once the hose has whipped a while. It starts nudged. */
function useHoseRide(h: Hose, flow: number, running: boolean, whips: boolean, onWhipped?: () => void) {
  const [first] = useState<Ride>(() => ({ y: nudged(h, atRest()), owed: 0, side: -1, whipped: 0 }));
  const ride = useRef<Ride>(first);
  const [y, setY] = useState<number[]>(first.y);
  const f = useMemo(() => rhs(massRatio(h), gravityParameter(h), flowU(h, flow)), [h, flow]);
  const scale = timeScalePerS(h);
  useFrameLoop(running, (dt) => {
    const r = ride.current;
    const owed = r.owed + (dt * scale) / STEP_TAU;
    const next = advance(f, r.y, Math.min(MOST_STEPS, Math.floor(owed)));
    const whipped = whips && slopeRms(next) > STILL_RAD ? r.whipped + dt : r.whipped;
    if (whipped > TRIED_AFTER_S) onWhipped?.();
    ride.current = { ...r, y: next, owed: owed - Math.floor(owed), whipped };
    setY(next);
  });
  const set = (next: Ride) => {
    ride.current = next;
    setY(next.y);
  };
  return {
    y,
    nudge: () => {
      const r = ride.current;
      set({ ...r, y: nudged(h, r.y, r.side), side: r.side === 1 ? -1 : 1 });
    },
    restart: () => set({ ...ride.current, y: atRest(), owed: 0 }),
  };
}

function HosePlay({
  h,
  setup,
  onSetup,
  numbers,
  held,
}: {
  h: Hose;
  setup: Setup;
  onSetup: (next: Setup) => void;
  numbers: HoseNumbers;
  held: Held;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({});
  const [still, setStill] = useState(false);
  const now = verdict(flowU(h, setup.flow), numbers.rows[setup.flow]);
  const ride = useHoseRide(h, setup.flow, running, now === "whips", held.show);
  // Only once the page has set the case's hose: the page takes the request first.
  useCheckSetting("hose", (setting) => {
    if (!isSetUp(setting, setup)) return false;
    ride.nudge();
    setRunning(true);
    return true;
  });
  const nudge = () => {
    ride.nudge();
    setStill(false);
    setRunning(true);
  };
  return (
    <WidgetCard
      title={t("experiments.hose.play.title")}
      hint={t("experiments.hose.play.hint")}
      actions={
        <>
          <Button variant="accent" size="sm" onClick={nudge}>
            <Hand className="size-4" aria-hidden />
            {t("experiments.hose.play.nudge")}
          </Button>
          <RestartButton
            labels={{ restart: t("experiments.hose.play.still") }}
            onClick={() => {
              ride.restart();
              setStill(true);
            }}
          />
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.withSide}`}>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            <Drawn h={h} flow={setup.flow} state={ride.y} />
            <figcaption className="text-center text-caption text-muted">
              {t(setup.gravity ? "experiments.hose.play.caption" : "experiments.hose.play.caption_flat")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.hose.play.flow")}
            unit="L/min"
            value={setup.flow}
            min={0}
            max={FLOW_MAX_L_MIN}
            step={1}
            digits={0}
            hint={t("experiments.hose.play.flow_hint", { speed: formatNumber(speedMS(h, setup.flow), 2, locale) })}
            onChange={(v) => onSetup({ ...setup, flow: Math.round(Math.min(FLOW_MAX_L_MIN, Math.max(0, v))) })}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.hose.play.${still ? "hangs" : now}`)}
          </p>
          <PlayFigures h={h} flow={setup.flow} verdictNow={now} numbers={numbers} held={held} />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <p className="text-sm text-secondary">{t("experiments.hose.argand.hint")}</p>
        {held.shown && (
          <figure className="mx-auto max-w-xl space-y-2">
            <ArgandView
              rows={numbers.rows.slice(0, argandReach(setup.flow, numbers.criticalFlow) + 1)}
              at={setup.flow}
              crossing={numbers.crossing}
            />
            <ArgandLegend />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.hose.argand.caption")}
            </figcaption>
          </figure>
        )}
      </div>
    </WidgetCard>
  );
}

/** Beside the hose: the water's speed, `u` and the push at the end; once
 *  tried, where it starts to whip and the verdict at this flow. */
function PlayFigures({
  h,
  flow,
  verdictNow,
  numbers,
  held,
}: {
  h: Hose;
  flow: number;
  verdictNow: Verdict;
  numbers: HoseNumbers;
  held: Held;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const f = (key: string) => t(`experiments.hose.figures.${key}`);
  const answer = !held.shown;
  const tiles: Tile[] = [
    { key: "speed", label: f("speed"), value: speedMS(h, flow), digits: 2, unit: "m/s" },
    { key: "u", label: "u", value: flowU(h, flow), digits: 2 },
    { key: "push", label: f("push"), value: thrustN(h, flow), digits: 1, unit: "N" },
    { key: "u_cr", label: "u_cr", value: numbers.uCr, digits: 2, held: answer },
    { key: "critical", label: f("critical"), value: numbers.criticalFlow, digits: 0, unit: "L/min", held: answer },
    { key: "hz", label: f("hz"), value: numbers.flutterHz, digits: 2, unit: "Hz", held: answer },
  ];
  return (
    <>
      <HeldAnswer held={held}>
        <p className="text-sm font-medium text-primary">
          {t(`experiments.hose.verdict.${verdictNow}`, { flow: formatNumber(flow, 0, locale) })}
        </p>
      </HeldAnswer>
      <Figures tiles={tiles} />
    </>
  );
}
