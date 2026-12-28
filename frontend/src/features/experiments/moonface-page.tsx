import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import type { MoonfaceRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/moonface";
import { ExhibitFrame } from "./exhibit-frame";
import { RUN_S, facing, onward, type Play } from "./moonface-motion";
import { MoonfaceComputed, MoonfaceModel, MoonfaceTrick } from "./moonface-sections";
import { LockChart, SceneView, ratioText, timeText, turnText } from "./moonface-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { DISTANCE, MOONS, TURN_H, figures, type Moon, type MoonfaceFigures, type Setup } from "./simulate/moonface";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Where the drawing's round begins, in turns: the moon to the upper right of its planet. */
const FROM = 0.1;
/** Seconds the preview goes on with the locked moon before it starts anew. */
const PREVIEW_REST_S = 6;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * The Moon's one face (`experiments.moonface`): a moon that turns too fast, braked by its planet until it turns once a round, from
 * above and as its planet sees it, from the browser port (`simulate/moonface.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function MoonfacePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.moonface as MoonfaceRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="moonface"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.moonface.at.moon")}</p>
          <p>{t("experiments.moonface.at.page")}</p>
        </>
      }
      whatHappens={<MoonfaceModel />}
      computed={<MoonfaceComputed />}
      sweetSpot={<MoonfaceTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MoonfacePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The Moon braked until it keeps its face to the earth, again and again, for the overview. */
export function MoonfacePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.moonface as MoonfaceRequest | undefined;
  return start ? <MoonfacePlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: when it is, how often the moon turns a round, and what the planet sees of it. */
function useStatus(): (setup: Setup) => string {
  const { t } = useTranslation();
  const locale = useLocale();
  return (setup) => {
    const shown = figures(setup);
    const s = (key: string, values?: Record<string, string>) => t(`experiments.moonface.play.status.${key}`, values);
    // Not within the time there has been; Iapetus where it is in truth has locked all the same, and the line says so.
    const late = figures({ ...setup, gone: 1 }).state === "unlocked";
    const real = late && setup.moon === "iapetus" && setup.distance === 1;
    return s(real ? "iapetus" : late && shown.state === "fast" ? "late" : shown.state, {
      moon: t(`experiments.moonface.play.moons.${setup.moon}`),
      when: setup.gone === 0 ? s("start") : s("after", { time: timeText(shown.time_a, t, locale) }),
      ratio: ratioText(shown, locale),
      turn: turnText(shown.turn_h, t, locale),
      lock: timeText(shown.lock_a, t, locale),
    });
  };
}

function MoonfaceSliders({ now, onChange }: { now: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.moonface.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("moon")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={now.moon}
        // Another moon starts at its real distance, still turning.
        onChange={(v: string) =>
          onChange({ ...now, moon: MOONS.find((m) => m === v) ?? now.moon, distance: 1, gone: 0 })
        }
        options={MOONS.map((moon) => ({ value: moon, label: p(`moons.${moon}`) }))}
      />
      <SliderField
        label={p("gone")}
        unit="%"
        value={100 * now.gone}
        min={0}
        max={100}
        step={1}
        digits={0}
        hint={p("gone_hint")}
        onChange={(v) => onChange({ ...now, gone: clamp(v / 100, [0, 1]) })}
      />
      <SliderField
        label={p("distance")}
        unit="×"
        value={now.distance}
        min={DISTANCE[0]}
        max={DISTANCE[1]}
        step={0.01}
        digits={2}
        log
        marks={[1 / 3, 1]}
        hint={p("distance_hint")}
        onChange={(v) => onChange({ ...now, distance: clamp(Math.round(100 * v) / 100, DISTANCE) })}
      />
      <SliderField
        label={p("turn")}
        unit="h"
        value={now.turn_h}
        min={TURN_H[0]}
        max={TURN_H[1]}
        step={0.5}
        digits={1}
        marks={[12]}
        hint={p("turn_hint")}
        onChange={(v) => onChange({ ...now, turn_h: clamp(v, TURN_H) })}
      />
    </>
  );
}

function MoonfaceTiles({ shown }: { shown: MoonfaceFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.moonface.play.${key}`);
  const hours = shown.turn_h < 48.05;
  return (
    <>
      {/* The status line's other sentences say it themselves. */}
      {shown.state === "locked" && (
        <p className="text-sm text-secondary">
          {t("experiments.moonface.play.lock", { lock: timeText(shown.lock_a, t, locale) })}
        </p>
      )}
      <Figures
        tiles={[
          {
            key: "turn",
            label: p("turn_tile"),
            value: hours ? shown.turn_h : shown.turn_h / 24,
            digits: 1,
            unit: hours ? "h" : t("experiments.moonface.time.days"),
          },
          {
            key: "round",
            label: p("round_tile"),
            value: shown.round_d,
            digits: shown.round_d < 10 ? 2 : 1,
            unit: t("experiments.moonface.time.days"),
          },
          {
            key: "distance",
            label: p("distance_tile"),
            value: shown.distance_km / 1000,
            digits: 0,
            unit: p("km_1000"),
          },
          { key: "lift", label: p("lift_tile"), value: shown.lift_km, digits: 1, unit: "km" },
          {
            key: "give",
            label: p("give_tile"),
            value: 1e6 * shown.give,
            digits: shown.give < 1e-5 ? 2 : 0,
            unit: "× 10⁻⁶",
          },
        ]}
      />
    </>
  );
}

/** A case's setting taken over: its moon where it names one of the page's. */
function setupOf(setting: CheckSetting, now: Setup): Setup {
  return {
    moon: MOONS.find((m: Moon) => m === setting.moon) ?? now.moon,
    distance: settingNumber(setting, "distance", now.distance),
    turn_h: settingNumber(setting, "turn_h", now.turn_h),
    gone: settingNumber(setting, "gone", now.gone),
  };
}

function MoonfacePlay({ start, preview = false, paused = false }: { start: MoonfaceRequest } & PreviewMode) {
  const { t } = useTranslation();
  // Waits for Run: the first thing a reader sees is a moon that still turns.
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [play, setPlay] = useState<Play>(() => ({ setup: { ...start }, rounds: FROM, drift: 0 }));
  const [rested, setRested] = useState(0);
  const { setup } = play;
  const shown = useMemo(() => figures(setup), [setup]);
  const statusOf = useStatus();

  useFrameLoop(running, (dt) => {
    if (preview && rested > PREVIEW_REST_S) {
      setRested(0);
      setPlay({ setup: { ...start }, rounds: FROM, drift: 0 });
      return;
    }
    if (preview && setup.gone >= 1) setRested(rested + dt);
    setPlay(onward(play, dt));
  });

  /** Another setting: the clock stands. */
  const set = (next: Setup) => {
    setRunning(false);
    setPlay({ ...play, setup: next });
  };

  // A check case's "Set it up".
  useCheckSetting("moonface", (setting) => {
    if (preview) return false;
    set(setupOf(setting, setup));
    return true;
  });

  const scene = <SceneView setup={setup} shown={shown} round={play.rounds} turned={facing(play, shown)} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.moonface.play.${key}`);
  // The widest the running numbers get: a second after the start and one before the end.
  const widest = shown.state === "locked" ? [] : [1, RUN_S - 1].map((s) => statusOf({ ...setup, gone: s / RUN_S }));
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => setPlay({ setup: { ...setup, gone: 0 }, rounds: FROM, drift: 0 })}
            onRunningChange={setRunning}
          />
          <Button variant="secondary" size="sm" onClick={() => set({ ...setup, gone: 1 })}>
            {p("end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LockChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.moonface.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          {/* The clock moves one of them: it stands once the reader is in a field, or it would type over him. */}
          <div className="space-y-4" onFocusCapture={() => setRunning(false)}>
            <MoonfaceSliders now={setup} onChange={set} />
          </div>
          <StatusLine widest={widest}>{statusOf(setup)}</StatusLine>
          <MoonfaceTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
