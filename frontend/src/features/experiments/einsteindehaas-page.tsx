import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EinsteindehaasRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/einsteindehaas";
import { EinsteindehaasComputed, EinsteindehaasModel, EinsteindehaasTrick } from "./einsteindehaas-sections";
import {
  BeatChart,
  SceneView,
  TraceChart,
  bandNow,
  blurred,
  lengthText,
  measure,
  trackS,
  type Moment,
} from "./einsteindehaas-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  BEATS,
  BERLIN,
  DIAMETERS_MM,
  EXTRAS_PCT,
  FADES_S,
  G_OF,
  MAGNETS_KA_M,
  REST,
  SCALES_M,
  SWINGS_S,
  advance,
  figures,
  reachRad,
  reverse,
  type Bearer,
  type Rod,
  type RodFigures,
  type Swing,
} from "./simulate/einsteindehaas";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const BEARERS: readonly Bearer[] = ["iron", "orbit", "spin"];
/** The chart keeps this many moments of the time it shows. */
const KEPT = 800;
/** The preview opens on a rod already reversed this often: the swing is near its widest. */
const PREVIEW_REVERSALS = 14;
/** Past the last reversal of a run set up, so that no rounding leaves it out. */
const JUST_AFTER_S = 1e-6;
/** A beat this near the swing's own counts as in time. */
const IN_TIME = 5e-4;

const clamp = (value: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, value));

/** The rod now, its track for the chart, and what its last reversal did: the swing after it and the one before it. */
interface Run {
  now: Swing;
  track: Moment[];
  after: number;
  before: number;
}

const momentOf = (rod: Rod, now: Swing): Moment => ({
  t: now.t,
  angle: now.angle,
  reach: reachRad(rod, now),
  up: now.up,
});

const hanging = (rod: Rod): Run => ({ now: REST, track: [momentOf(rod, REST)], after: 0, before: 0 });

/** The run with `now` as its last moment; between moments closer than the chart shows, only the newest is kept. */
function follow(rod: Rod, run: Run, now: Swing): Run {
  const span = trackS(rod);
  const dense =
    run.track.length > 1 && run.track[run.track.length - 1].t - run.track[run.track.length - 2].t < (0.9 * span) / KEPT;
  const track = dense ? run.track.slice(0, -1) : run.track;
  const turned = now.count !== run.now.count;
  return {
    now,
    track: [...track, momentOf(rod, now)].filter((m) => m.t >= now.t - span),
    after: turned ? reachRad(rod, now) : run.after,
    before: turned ? run.after : run.before,
  };
}

/** The rod `seconds` later; one never reversed hangs still, and its clock waits. */
function swingOn(rod: Rod, run: Run, seconds: number, inTime: boolean): Run {
  return !inTime && run.now.count === 0 ? run : follow(rod, run, advance(rod, run.now, seconds, inTime));
}

/** The run of a rod reversed that many times in its beat, just after the last. */
function reversed(rod: Rod, reversals: number): Run {
  if (reversals < 1) return hanging(rod);
  const end = ((reversals - 1) * rod.swing_s) / (2 * rod.beat) + JUST_AFTER_S;
  const early = Math.max(0, end - trackS(rod));
  const now = advance(rod, REST, early, true);
  let run: Run = { now, track: [momentOf(rod, now)], after: reachRad(rod, now), before: 0 };
  for (let k = 0; k < KEPT; k++) run = swingOn(rod, run, (end - early) / KEPT, true);
  return run;
}

/**
 * The magnet that turns (`experiments.einsteindehaas`): an iron rod on a thread in a coil; each reversal of its magnetism
 * gives it a small kick, from the browser port (`simulate/einsteindehaas.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function EinsteindehaasPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.einsteindehaas as EinsteindehaasRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="einsteindehaas"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.einsteindehaas.at.rod")}</p>
          <p>{t("experiments.einsteindehaas.at.light")}</p>
          <p>{t("experiments.einsteindehaas.at.berlin")}</p>
        </>
      }
      whatHappens={<EinsteindehaasModel />}
      computed={<EinsteindehaasComputed />}
      sweetSpot={<EinsteindehaasTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <EinsteindehaasPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The rod reversed in time, its light swinging near its widest, for the overview. */
export function EinsteindehaasPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.einsteindehaas as EinsteindehaasRequest | undefined;
  return start ? <EinsteindehaasPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: what the last reversal did, or where the swing goes in the chosen beat. */
function useStatus(rod: Rod, run: Run, inTime: boolean, stopped: boolean, shown: RodFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.einsteindehaas.play.status.${key}`, o);
  const { count, up } = run.now;
  const band = lengthText(4 * run.after * rod.scale_m, locale);
  const settled = lengthText(shown.settled_m, locale);
  const rate = formatNumber((2 * rod.beat) / rod.swing_s, 0, locale);
  if (inTime) {
    const beat = Math.abs(rod.beat - 1) < IN_TIME ? s("in_time") : s("beside");
    if (blurred(rod)) return `${beat} ${s("fast", { rate, settled })}`;
    return `${beat} ${count === 0 ? s("ready", { settled }) : s("grows", { n: String(count), band, settled })}`;
  }
  if (count === 0) return s("rest");
  if (stopped) return s("fades");
  const pole = up ? s("north_up") : s("north_down");
  if (count === 1) return `${s("first", { once: lengthText(shown.once_m, locale) })} ${pole}`;
  return `${s(run.after > run.before ? "more" : "less", { n: String(count), band })} ${pole}`;
}

/** What carries the magnetism, who reverses it, and the apparatus of 1915. */
function EinsteindehaasChoices({
  rod,
  inTime,
  onBearer,
  onTime,
  onBerlin,
}: {
  rod: Rod;
  inTime: boolean;
  onBearer: (next: Bearer) => void;
  onTime: (next: boolean) => void;
  onBerlin: () => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.einsteindehaas.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("who")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={inTime ? "time" : "hand"}
        onChange={(v: string) => onTime(v === "time")}
        options={[
          { value: "hand", label: p("by_hand") },
          { value: "time", label: p("in_time") },
        ]}
      />
      <ToggleGroup
        label={p("bearer")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={rod.bearer}
        onChange={(v: string) => onBearer(BEARERS.find((b) => b === v) ?? rod.bearer)}
        options={BEARERS.map((bearer) => ({ value: bearer, label: p(`bearers.${bearer}`) }))}
      />
      <Button size="sm" variant="secondary" onClick={onBerlin}>
        {p("berlin")}
      </Button>
    </div>
  );
}

function EinsteindehaasSliders({
  rod,
  onRod,
  onBeat,
}: {
  rod: Rod;
  onRod: (next: Partial<Rod>) => void;
  onBeat: (beat: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.einsteindehaas.play.${key}`);
  return (
    <>
      <SliderField
        label={p("beat")}
        unit="%"
        value={rod.beat * 100}
        min={BEATS[0] * 100}
        max={BEATS[1] * 100}
        step={0.1}
        digits={1}
        marks={[100]}
        hint={p("beat_hint")}
        onChange={(v) => onBeat(clamp(v / 100, BEATS))}
      />
      <SliderField
        label={p("diameter")}
        unit="mm"
        value={rod.diameter_mm}
        min={DIAMETERS_MM[0]}
        max={DIAMETERS_MM[1]}
        step={0.1}
        digits={1}
        hint={p("diameter_hint")}
        onChange={(v) => onRod({ diameter_mm: clamp(v, DIAMETERS_MM) })}
      />
      <SliderField
        label={p("magnet")}
        unit="kA/m"
        value={rod.magnet_ka_m}
        min={MAGNETS_KA_M[0]}
        max={MAGNETS_KA_M[1]}
        step={1}
        digits={0}
        hint={p("magnet_hint")}
        onChange={(v) => onRod({ magnet_ka_m: clamp(v, MAGNETS_KA_M) })}
      />
      <SliderField
        label={p("swing")}
        unit="s"
        value={rod.swing_s}
        min={SWINGS_S[0]}
        max={SWINGS_S[1]}
        step={0.01}
        digits={2}
        log
        hint={p("swing_hint")}
        onChange={(v) => onRod({ swing_s: clamp(v, SWINGS_S) })}
      />
      <SliderField
        label={p("fade")}
        unit="s"
        value={rod.fade_s}
        min={FADES_S[0]}
        max={FADES_S[1]}
        step={0.1}
        digits={1}
        log
        hint={p("fade_hint")}
        onChange={(v) => onRod({ fade_s: clamp(v, FADES_S) })}
      />
      <SliderField
        label={p("scale")}
        unit="m"
        value={rod.scale_m}
        min={SCALES_M[0]}
        max={SCALES_M[1]}
        step={0.05}
        digits={2}
        log
        hint={p("scale_hint")}
        onChange={(v) => onRod({ scale_m: clamp(v, SCALES_M) })}
      />
      <SliderField
        label={p("extra")}
        unit="%"
        value={rod.extra_pct}
        min={EXTRAS_PCT[0]}
        max={EXTRAS_PCT[1]}
        step={0.5}
        digits={1}
        hint={p("extra_hint")}
        onChange={(v) => onRod({ extra_pct: clamp(v, EXTRAS_PCT) })}
      />
    </>
  );
}

function EinsteindehaasTiles({ shown }: { shown: RodFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.einsteindehaas.play.${key}`);
  const minutes = shown.turn_s / 60;
  return (
    <Figures
      tiles={[
        { key: "kick", label: p("kick_tile"), value: shown.kick_rad_s * 1000, digits: 2, unit: "mrad/s" },
        { key: "turn", label: p("turn_tile"), value: minutes, digits: minutes < 10 ? 1 : 0, unit: "min" },
        { key: "once", label: p("once_tile"), ...measure(shown.once_m) },
        { key: "settled", label: p("settled_tile"), ...measure(shown.settled_m) },
        { key: "orbit", label: p("orbit_tile"), ...measure(shown.orbit_m) },
        { key: "share", label: p("share_tile"), value: 100 * shown.spin_share, digits: 0, unit: "%" },
      ]}
    />
  );
}

/** The rod a check case asks for, over the reader's. */
function rodFrom(rod: Rod, setting: CheckSetting): Rod {
  const n = (key: Exclude<keyof Rod, "bearer">) => settingNumber(setting, key, rod[key]);
  const { bearer } = setting;
  return {
    diameter_mm: n("diameter_mm"),
    magnet_ka_m: n("magnet_ka_m"),
    bearer: typeof bearer === "string" && bearer in G_OF ? (bearer as Bearer) : rod.bearer,
    extra_pct: n("extra_pct"),
    swing_s: n("swing_s"),
    fade_s: n("fade_s"),
    scale_m: n("scale_m"),
    beat: n("beat"),
  };
}

function EinsteindehaasPlay({
  start,
  preview = false,
  paused = false,
}: { start: EinsteindehaasRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [rod, setRod] = useState<Rod>(start);
  const [timed, setTimed] = useState(preview);
  const [stopped, setStopped] = useState(false);
  const [run, setRun] = useState<Run>(() => (preview ? reversed(start, PREVIEW_REVERSALS) : hanging(start)));
  const shown = useMemo(() => figures(rod), [rod]);
  const status = useStatus(rod, run, timed, stopped, shown);

  useFrameLoop(running, (dt) => setRun((was) => swingOn(rod, was, dt, timed)));

  /** Another rod hangs still at first: the old one's swing means nothing on its scale. */
  const hang = (next: Rod) => {
    setRod(next);
    setStopped(false);
    setRun(hanging(next));
  };
  const reverseNow = () => {
    // The swing as it was without this push, to tell whether the push made it wider.
    const before = reachRad(rod, run.now);
    setRun({ ...follow(rod, run, reverse(rod, run.now)), before });
    setStopped(false);
    setRunning(true);
  };
  const setTime = (next: boolean) => {
    setTimed(next);
    setStopped(!next && run.now.count > 0);
    if (next) setRunning(true);
  };

  // A check case's "Set it up": its rod, reversed in time as often as the case says, and stopped there.
  useCheckSetting("einsteindehaas", (setting) => {
    if (preview) return false;
    const next = rodFrom(rod, setting);
    setRod(next);
    setTimed(true);
    setStopped(false);
    setRunning(false);
    setRun(reversed(next, settingNumber(setting, "reversals", 1)));
    return true;
  });

  const scene = <SceneView rod={rod} now={run.now} band={bandNow(rod, run.track, run.now)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.einsteindehaas.${key}`);
  return (
    <WidgetCard
      title={p("play.title")}
      hint={p("play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={run.now.t > 0} />
          <RestartButton onClick={() => hang(rod)} onRunningChange={setRunning} />
          <Button size="sm" disabled={timed} onClick={reverseNow}>
            {p("play.reverse")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <EinsteindehaasChoices
            rod={rod}
            inTime={timed}
            onBearer={(bearer) => setRod({ ...rod, bearer })}
            onTime={setTime}
            onBerlin={() => {
              hang({ ...BERLIN, bearer: rod.bearer });
              setTime(true);
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("play.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TraceChart rod={rod} track={run.track} />
            <figcaption className="text-center text-caption text-muted">{p("trace.caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <BeatChart rod={rod} />
            <figcaption className="text-center text-caption text-muted">{p("beat.caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <EinsteindehaasSliders
            rod={rod}
            onRod={(next) => hang({ ...rod, ...next })}
            onBeat={(beat) => setRod({ ...rod, beat })}
          />
          <EinsteindehaasTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
