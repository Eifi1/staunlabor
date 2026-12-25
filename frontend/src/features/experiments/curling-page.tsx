import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CurlingRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/curling";
import { CurlingComputed, CurlingModel, CurlingTrick } from "./curling-sections";
import { RingView, SceneView } from "./curling-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CURL_M,
  GLASS_RPM,
  HEIGHT_MM,
  STONE_RPM,
  figures,
  track,
  type CurlingFigures,
  type Moment,
  type Setup,
} from "./simulate/curling";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Each thing's usual turning, turns a minute, and how fast its run can be shown; the first is the start's. */
const USUAL = {
  stone: { rpm: 7.5, speeds: [5, 1] },
  glass: { rpm: 200, speeds: [0.25, 1] },
} as const;
/** The preview: how many times faster than real, and the rest before it starts anew, s. */
const PREVIEW = { pace: 5, rest: 2 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The run at `clock`, between its two nearest steps. */
function momentAt(run: readonly Moment[], clock: number): Moment {
  const next = run.findIndex((m) => m.t_s >= clock);
  if (next === 0) return run[0];
  if (next < 0) return run[run.length - 1];
  const [a, b] = [run[next - 1], run[next]];
  const share = (clock - a.t_s) / (b.t_s - a.t_s);
  const mix = (key: keyof Moment) => a[key] + share * (b[key] - a[key]);
  return { t_s: clock, forward_m: mix("forward_m"), right_m: mix("right_m"), angle: mix("angle") };
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "rpm" | "back" | "height_mm") => settingNumber(setting, key, current[key]);
  return {
    thing: setting.thing === "glass" ? "glass" : "stone",
    way: setting.way === "ccw" ? "ccw" : "cw",
    grip: setting.grip === "point" ? "point" : "ring",
    rpm: n("rpm"),
    back: n("back"),
    height_mm: n("height_mm"),
  };
}

/**
 * The curling stone and the glass (`experiments.curling`): a ring slides and turns, and friction that is stronger in
 * front or at the back pushes it aside. From the browser port (`simulate/curling.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CurlingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.curling as CurlingRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="curling"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.curling.at.glass")}</p>
          <p>{t("experiments.curling.at.stone")}</p>
          <p>{t("experiments.curling.at.page")}</p>
        </>
      }
      whatHappens={<CurlingModel />}
      computed={<CurlingComputed />}
      sweetSpot={<CurlingTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CurlingPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The stone gripped at the back, sliding to its rest again and again, for the overview. */
export function CurlingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.curling as CurlingRequest | undefined;
  return start ? <PreviewPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, preview = false, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const setup = useMemo<Setup>(() => ({ ...start, back: 1 }), [start]);
  const run = useMemo(() => track(setup), [setup]);
  const loop = run[run.length - 1].t_s / PREVIEW.pace + PREVIEW.rest;
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % loop));
  return <SceneView setup={setup} run={run} now={momentAt(run, clock * PREVIEW.pace)} />;
}

/** What slides, which way it turns, where the ice grips the stone, and how fast time goes. */
function CurlingChoices({
  setup,
  onChange,
  onThing,
  pace,
  onPace,
}: {
  setup: Setup;
  onChange: (next: Partial<Setup>) => void;
  onThing: (thing: Setup["thing"]) => void;
  pace: number;
  onPace: (next: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.curling.play.${key}`);
  const speeds: readonly number[] = USUAL[setup.thing].speeds;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("thing")}
        labelPlacement="above"
        size="sm"
        value={setup.thing}
        onChange={onThing}
        options={(["glass", "stone"] as const).map((value) => ({ value, label: p(value) }))}
      />
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.way}
        onChange={(way: Setup["way"]) => onChange({ way })}
        options={(["cw", "ccw"] as const).map((value) => ({ value, label: p(value) }))}
      />
      {setup.thing === "stone" && (
        <ToggleGroup
          label={p("grip")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={setup.grip}
          onChange={(grip: Setup["grip"]) => onChange({ grip })}
          options={(["ring", "point"] as const).map((value) => ({ value, label: p(value) }))}
        />
      )}
      <SpeedToggle speeds={speeds} value={pace} onChange={onPace} />
    </div>
  );
}

/** The turning, and where the friction is: set for the stone, for the glass by how high its middle is. */
function CurlingSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.curling.play.${key}`);
  const stone = setup.thing === "stone";
  const rpm = stone ? STONE_RPM : GLASS_RPM;
  return (
    <>
      <SliderField
        label={p("rpm")}
        unit={p("rpm_unit")}
        value={setup.rpm}
        min={rpm[0]}
        max={rpm[1]}
        step={stone ? 0.5 : 5}
        digits={stone ? 1 : 0}
        marks={[USUAL[setup.thing].rpm]}
        readoutClassName="w-44"
        hint={p(`rpm_hint_${setup.thing}`)}
        onChange={(v) => onChange({ rpm: clamp(v, rpm) })}
      />
      {stone ? (
        <SliderField
          label={p("back")}
          unit="%"
          value={100 * setup.back}
          min={-100}
          max={100}
          step={5}
          digits={0}
          marks={[0]}
          disabled={setup.grip === "point"}
          hint={p("back_hint")}
          onChange={(v) => onChange({ back: clamp(v, [-100, 100]) / 100 })}
        />
      ) : (
        <SliderField
          label={p("height")}
          unit="mm"
          value={setup.height_mm}
          min={HEIGHT_MM[0]}
          max={HEIGHT_MM[1]}
          step={1}
          digits={0}
          hint={p("height_hint")}
          onChange={(v) => onChange({ height_mm: clamp(v, HEIGHT_MM) })}
        />
      )}
    </>
  );
}

/** What the reader is told of the run: where the thing comes to rest, and for the stone how real ones compare. */
function useStatus(): (setup: Setup, shown: CurlingFigures) => string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, o?: Record<string, string>) => t(`experiments.curling.play.status.${key}`, o);
  return (setup, shown) => {
    const { thing } = setup;
    if (setup.rpm === 0) return s(`still_${thing}`);
    const ring = thing === "glass" || setup.grip === "ring";
    if (ring && (thing === "glass" ? setup.height_mm : setup.back) === 0) return s(`even_${thing}`);
    const far = Math.abs(shown.right_m);
    const right = shown.right_m > 0;
    const values = {
      cm: formatNumber(100 * far, far < 0.01 ? 2 : 1, locale),
      turns: formatNumber(shown.turns, 1, locale),
      low: formatNumber(100 * CURL_M[0], 0, locale),
      high: formatNumber(100 * CURL_M[1], 0, locale),
    };
    const drift = s(`${thing}_${right ? "right" : "left"}`, values);
    if (right !== (setup.way === "cw")) return `${drift} ${s(`against_${thing}`)}`;
    const compared = far < CURL_M[0] ? "less" : far <= CURL_M[1] ? "reached" : "beyond";
    return `${drift} ${s(compared, values)}`;
  };
}

function CurlingTiles({ shown }: { shown: CurlingFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.curling.play.${key}`);
  const straight = Math.abs(shown.right_m) < 1e-9;
  return (
    <Figures
      tiles={[
        {
          key: "drift",
          label: p("drift"),
          value: 100 * Math.abs(shown.right_m),
          digits: 1,
          unit: "cm",
          note: straight ? undefined : p(shown.right_m > 0 ? "to_right" : "to_left"),
        },
        { key: "turns", label: p("turns"), value: shown.turns, digits: 1 },
        { key: "rim", label: p("rim"), value: 100 * shown.rim_m, digits: 0, unit: "cm" },
        { key: "share", label: p("share"), value: 100 * shown.rim_share, digits: 1, unit: "%" },
        { key: "time", label: p("time"), value: shown.time_s, digits: 1, unit: "s" },
        { key: "speed", label: p("speed"), value: shown.speed_ms, digits: 2, unit: "m/s" },
        { key: "friction", label: p("friction"), value: shown.friction, digits: 4 },
        { key: "lean", label: p("lean"), value: 100 * shown.lean, digits: 1, unit: "%" },
        { key: "push", label: p("push"), value: 100 * Math.abs(shown.push), digits: 1, unit: "%" },
      ]}
    />
  );
}

function CurlingPlay({ start }: { start: CurlingRequest }) {
  const { t } = useTranslation();
  const statusOf = useStatus();
  const { running, setRunning } = useRunning({});
  const [setup, setSetup] = useState<Setup>(start);
  const [pace, setPace] = useState<number>(USUAL[start.thing].speeds[0]);
  const [clock, setClock] = useState(0);
  const run = useMemo(() => track(setup), [setup]);
  const shown = useMemo(() => figures(setup, run), [setup, run]);
  const stop = shown.time_s;
  const done = clock >= stop;

  useFrameLoop(running && !done, (dt) => setClock((c) => Math.min(stop, c + dt * pace)));

  /** Every change sends the thing off anew. */
  const change = (next: Setup) => {
    setSetup(next);
    setClock(0);
  };
  const pick = (thing: Setup["thing"]) => {
    if (thing === setup.thing) return;
    change({ ...setup, thing, rpm: USUAL[thing].rpm });
    setPace(USUAL[thing].speeds[0]);
  };
  /** Run at the end of a run starts it anew. */
  const go = (on: boolean) => {
    if (on && done) setClock(0);
    setRunning(on);
  };

  // A check case's "Set it up": the case's thing, held where the hand lets go.
  useCheckSetting("curling", (setting) => {
    const next = setupFrom(setup, setting);
    change(next);
    setPace(USUAL[next.thing].speeds[0]);
    setRunning(false);
    return true;
  });

  const p = (key: string) => t(`experiments.curling.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running && !done} onRunningChange={go} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <CurlingChoices
            setup={setup}
            onChange={(next) => change({ ...setup, ...next })}
            onThing={pick}
            pace={pace}
            onPace={setPace}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} run={run} now={momentAt(run, clock)} />
            <figcaption className="text-center text-caption text-muted">{p(`caption_${setup.thing}`)}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-md space-y-1">
            <RingView setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.curling.ring.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(setup, shown)}
          </p>
          <CurlingSliders setup={setup} onChange={(next) => change({ ...setup, ...next })} />
          <CurlingTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
