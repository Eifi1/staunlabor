import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { GunshotRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/gunshot";
import { ExhibitFrame } from "./exhibit-frame";
import { GunshotComputed, GunshotModel, GunshotTrick } from "./gunshot-sections";
import { GapChart, SceneView } from "./gunshot-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ALONG_M,
  BESIDE_M,
  figures,
  moment,
  MUZZLE_M_S,
  TEMPERATURE_C,
  type Air,
  type Setup,
  type ShotFigures,
} from "./simulate/gunshot";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Speed = 0.1 | 0.25 | 1;
const SPEEDS: readonly Speed[] = [0.1, 0.25, 1];
/** How long the clock runs on past the gun's bang, as a share of its time. */
const AFTER = 0.08;
/** The preview: a quarter of the real pace, and how much of the shot's time it rests at the end, s. */
const PREVIEW = { speed: 0.25, rest: 0.5 } as const;

const clamp = (v: number, [least, most]: readonly [number, number]) => Math.min(most, Math.max(least, v));
/** Whole numbers as such; a check case's 6.3 m with its tenth. */
const digitsOf = (v: number) => (Number.isInteger(v) ? 0 : 1);
/** Milliseconds, the finer the shorter: 549, 4.3, 0.03. */
const fineness = (ms: number) => (ms >= 10 ? 0 : ms >= 1 ? 1 : 2);

/** The shot a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: string, fallback: number) => settingNumber(setting, key, fallback);
  return {
    along_m: n("along_m", current.along_m),
    beside_m: n("beside_m", current.beside_m),
    muzzle_m_s: n("muzzle_m_s", current.muzzle_m_s),
    temperature_c: n("temperature_c", current.temperature_c),
    air: setting.air === "even" ? "even" : setting.air === "brakes" ? "brakes" : current.air,
  };
}

/**
 * The crack before the shot (`experiments.gunshot`): a bullet faster than sound, the gun it came from and a microphone that hears both, from
 * the browser port (`simulate/gunshot.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function GunshotPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gunshot as GunshotRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="gunshot"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.gunshot.at.shot")}</p>
          <p>{t("experiments.gunshot.at.page")}</p>
        </>
      }
      whatHappens={<GunshotModel />}
      computed={<GunshotComputed />}
      sweetSpot={<GunshotTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <GunshotPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The shot again and again in slow motion, for the overview. */
export function GunshotPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.gunshot as GunshotRequest | undefined;
  return start ? <GunshotPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which sentence the end of the shot has: both bangs, both from beyond the bullet's supersonic way, or the gun's alone, and why. */
function endOf(setup: Setup, shown: ShotFigures): "done" | "done_far" | "done_slow" | "done_aside" {
  if (shown.gap_s !== null) return shown.reach_m !== null && setup.along_m > shown.reach_m ? "done_far" : "done";
  return shown.reach_m === 0 ? "done_slow" : "done_aside";
}

/** What the microphone has heard by now, and the sentences of the way with the widest numbers they come to. */
function useStatus(setup: Setup, shown: ShotFigures, clock: number): { status: string; widest: string[] } {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.gunshot.play.status.${key}`, values);
  const flying = (s: number) => say("flying", { s: n(s, 2), m: n(moment(setup, s).bullet_m, 0) });
  const widest = [flying(shown.crack_s ?? shown.blast_s)];
  const crack = n(shown.crack_s ?? 0, 2);
  if (clock === 0) return { status: say("ready"), widest };
  if (clock < shown.blast_s) {
    const cracked = shown.crack_s !== null && clock >= shown.crack_s;
    return { status: cracked ? say("cracked", { s: crack }) : flying(clock), widest };
  }
  const gap = 1000 * (shown.gap_s ?? 0);
  const end = { gap: n(gap, fineness(gap)), s: n(shown.blast_s, 2), m: n(shown.gun_m, digitsOf(setup.along_m)) };
  return { status: say(endOf(setup, shown), end), widest };
}

/** The microphone's place, the bullet's speed and the air. */
function Controls({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gunshot.play.${key}`);
  const slider = (key: Exclude<keyof Setup, "air">, unit: string, range: readonly [number, number]) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range[0],
    max: range[1],
    value: setup[key],
    digits: digitsOf(setup[key]),
    onChange: (v: number) => onChange({ ...setup, [key]: clamp(v, range) }),
  });
  return (
    <>
      <SliderField {...slider("along_m", "m", ALONG_M)} step={1} marks={[100, 400]} />
      <SliderField {...slider("beside_m", "m", BESIDE_M)} step={1} marks={[20]} />
      <SliderField {...slider("muzzle_m_s", "m/s", MUZZLE_M_S)} step={1} marks={[840]} />
      <SliderField {...slider("temperature_c", "°C", TEMPERATURE_C)} step={1} marks={[20]} />
      <ToggleGroup
        label={p("air")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.air}
        onChange={(air: Air) => onChange({ air })}
        options={[
          { value: "brakes", label: p("air_brakes") },
          { value: "even", label: p("air_even") },
        ]}
      />
    </>
  );
}

function Tiles({ shown }: { shown: ShotFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.gunshot.play.tiles.${key}`);
  const tile = (key: string, value: number | null, digits: number, unit: string, note = p("none")) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
    note: value === null ? note : undefined,
  });
  const ms = (s: number | null) => (s === null ? null : 1000 * s);
  const metres = (m: number | null) => (m !== null && m < 10 ? 2 : 0);
  return (
    <Figures
      tiles={[
        tile("gap", ms(shown.gap_s), (shown.gap_s ?? 1) < 0.01 ? 2 : 0, "ms"),
        tile("estimate", shown.estimate_m, metres(shown.estimate_m), "m"),
        tile("shortcut", shown.shortcut_m, metres(shown.shortcut_m), "m"),
        tile("crack", ms(shown.crack_s), 0, "ms"),
        tile("sent", shown.sent_m, metres(shown.sent_m), "m"),
        tile("apart", shown.apart_deg, 0, "°"),
        tile("cone", shown.cone_deg, 1, "°"),
        tile("passing", shown.passing_m_s, 0, "m/s", p("slower")),
        tile("reach", shown.reach_m, 0, "m", p("all_the_way")),
      ]}
    />
  );
}

function GunshotPlay({ start, preview = false, paused = false }: { start: GunshotRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  /** Seconds since the shot, of the shot's own time. */
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<Speed>(0.25);
  const shown = figures(setup);
  const end = shown.blast_s * (1 + AFTER);
  const { status, widest } = useStatus(setup, shown, clock);

  useFrameLoop(running, (dt) => {
    if (preview) {
      setClock((c) => (c >= end + PREVIEW.rest ? 0 : c + dt * PREVIEW.speed));
      return;
    }
    const next = Math.min(end, clock + dt * speed);
    setClock(next);
    if (next >= end) setRunning(false);
  });

  /** Fires, runs on or stops; from the end it begins anew. For a reader who asked for reduced motion it goes straight to the end. */
  const go = (on: boolean) => {
    if (on && !startsRunning()) {
      setClock(end);
      return;
    }
    if (on && clock >= end) setClock(0);
    setRunning(on);
  };
  /** Another shot: not fired yet. */
  const change = (next: Partial<Setup>) => {
    setRunning(false);
    setClock(0);
    setSetup({ ...setup, ...next });
  };

  // A check case's "Set it up": its shot, heard to the end, so that its figures and both directions stand in the picture.
  useCheckSetting("gunshot", (setting) => {
    if (preview) return false;
    const next = setupFrom(setup, setting);
    setRunning(false);
    setSetup(next);
    setClock(figures(next).blast_s * (1 + AFTER));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} t={Math.min(clock, end)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.gunshot.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && clock < end} onRunningChange={go} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={go} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <GapChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine widest={widest}>{status}</StatusLine>
          <Controls setup={setup} onChange={change} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
