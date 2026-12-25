import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { FuseRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/fuse";
import { ExhibitFrame } from "./exhibit-frame";
import { FuseComputed, FuseModel, FuseTrick } from "./fuse-sections";
import { SceneView, timeText, TimesChart } from "./fuse-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LASTING_C,
  LEAST_A,
  MOST_A,
  temperatures,
  THICKEST_MM,
  THINNEST_MM,
  type CableSize,
  type FuseFigures,
  type Setup,
} from "./simulate/fuse";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What a run takes on the screen, s, however long it lasts: from a hundredth of a second to minutes. */
const PLAY_S = 5;
/** How long the preview shows the end before it begins again, s. */
const HOLD_S = 2;
/** The longest stretch one frame makes up for, s: a tab that was away does not jump. */
const MOST_FRAME_S = 0.1;

const CABLE_SIZES: readonly CableSize[] = [1.5, 2.5];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const cable = settingNumber(setting, "cable_mm2", current.cable_mm2);
  return {
    wire_mm: settingNumber(setting, "wire_mm", current.wire_mm),
    cable_mm2: CABLE_SIZES.find((size) => size === cable) ?? current.cable_mm2,
    current_a: settingNumber(setting, "current_a", current.current_a),
  };
}

/**
 * The wire that gives itself up (`experiments.fuse`): one current warms the thin wire of a fuse and the cable behind it,
 * and the first at its limit ends the run, from the browser port (`simulate/fuse.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function FusePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.fuse as FuseRequest | undefined) ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="fuse"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.fuse.at.wire")}</p>
          <p>{t("experiments.fuse.at.cable")}</p>
          <p>{t("experiments.fuse.at.you")}</p>
        </>
      }
      whatHappens={<FuseModel />}
      computed={<FuseComputed />}
      sweetSpot={<FuseTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <FusePlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The wire heating up until it melts, over and over, for the overview. */
export function FusePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.fuse as FuseRequest | undefined;
  return start ? <FusePlay setup={start} preview paused={paused} /> : <PreviewPending />;
}

/** Which line says how it stands. */
function statusKey(on: boolean, done: boolean, shown: FuseFigures): string {
  if (!on) return "off";
  if (!done) return "warms";
  if (shown.first !== "none") return shown.first;
  return (shown.cable_rest_c ?? 0) > LASTING_C ? "rests_hot" : "rests";
}

/** The current, the wire's thickness and the cable behind it. */
function FuseSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.fuse.play.${key}`);
  return (
    <>
      <SliderField
        label={p("current")}
        unit="A"
        value={setup.current_a}
        min={LEAST_A}
        max={MOST_A}
        step={1}
        digits={0}
        log
        marks={[10, 100]}
        hint={p("current_hint")}
        onChange={(v) => onSetup({ current_a: Math.round(clamp(v, LEAST_A, MOST_A)) })}
      />
      <SliderField
        label={p("wire")}
        unit="mm"
        value={setup.wire_mm}
        min={THINNEST_MM}
        max={THICKEST_MM}
        step={0.01}
        digits={2}
        marks={[0.5, 0.8]}
        hint={p("wire_hint")}
        onChange={(v) => onSetup({ wire_mm: clamp(v, THINNEST_MM, THICKEST_MM) })}
      />
    </>
  );
}

/** How it stands, in words, and what the two bear, in numbers. */
function FuseReadout({ setup, shown, on, done }: { setup: Setup; shown: FuseFigures; on: boolean; done: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.fuse.play.${key}`, o);
  const [wire, cable] = temperatures(setup, shown.over_s);
  const whole = (v: number) => formatNumber(v, 0, locale);
  /** A time as a tile shows it: in seconds, a word where it never comes. */
  const tile = (key: string, seconds: number | null) => ({
    key,
    label: p(key),
    value: seconds === null ? null : seconds < 0.0995 ? 1000 * seconds : seconds,
    digits: seconds !== null && (seconds >= 9.95 || (seconds < 0.0995 && seconds >= 0.00995)) ? 0 : 1,
    unit: seconds !== null && seconds < 0.0995 ? "ms" : "s",
    note: seconds === null ? p("never") : undefined,
  });
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(on, done, shown)}`, {
          time: timeText(shown.over_s, locale),
          wire: whole(wire),
          cable: whole(cable),
          amps: whole(setup.current_a),
        })}
      </p>
      <Figures
        tiles={[
          { key: "bears", label: p("bears"), value: shown.wire_bears_a, digits: 1, unit: "A", note: p("bears_note") },
          {
            key: "lasting",
            label: p("lasting"),
            value: shown.cable_lasting_a,
            digits: 1,
            unit: "A",
            note: p("lasting_note"),
          },
          tile("melts", shown.melt_s),
          tile("burns", shown.cable_s),
          { key: "melt_a2s", label: p("melt_a2s"), value: shown.melt_a2s, digits: 0, unit: "A²s" },
          { key: "cable_a2s", label: p("cable_a2s"), value: shown.cable_a2s, digits: 0, unit: "A²s" },
        ]}
      />
    </>
  );
}

/** How the screen's time stands to the real one. */
function Pace({ overS }: { overS: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const times = PLAY_S / overS;
  if (Math.abs(times - 1) < 0.05) return <>{t("experiments.fuse.play.real_time")}</>;
  const quick = times < 1;
  const n = formatSig(quick ? 1 / times : times, locale, 2);
  return <>{t(`experiments.fuse.play.${quick ? "faster" : "slower"}`, { n })}</>;
}

function FusePlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  /** The screen's seconds since the switch, `null` while it is off. */
  const [played, setPlayed] = useState<number | null>(preview ? 0 : null);
  const shown = useMemo(() => figures(setup), [setup]);
  const on = played !== null;
  const done = on && played >= PLAY_S;
  const seconds = shown.over_s * Math.min(1, (played ?? 0) / PLAY_S);

  useFrameLoop(running && on && (preview || !done), (dt) => {
    const next = (played ?? 0) + Math.min(dt, MOST_FRAME_S);
    setPlayed(preview && next > PLAY_S + HOLD_S ? 0 : next);
  });

  /** Switches the current on: in motion, or for reduced motion straight to the end. */
  const switchOn = () => {
    const moves = startsRunning();
    setPlayed(moves ? 0 : PLAY_S);
    if (moves) setRunning(true);
  };
  /** Another current, wire or cable is a new trial: all cold again, the switch off. */
  const change = (part: Partial<Setup>) => {
    setPlayed(null);
    onSetup?.({ ...setup, ...part });
  };

  useCheckSetting("fuse", (setting) => {
    if (preview || !onSetup) return false;
    onSetup(setupFrom(setup, setting));
    switchOn();
    return true;
  });

  const scene = <SceneView setup={setup} seconds={seconds} on={on} melted={done && shown.first === "wire"} />;
  if (preview || !onSetup) return scene;

  const p = (key: string) => t(`experiments.fuse.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={on && !done} onClick={switchOn}>
            {p("switch_on")}
          </Button>
          <RunPauseButton running={running && on && !done} disabled={!on || done} onRunningChange={setRunning} />
          <RestartButton onClick={() => setPlayed(null)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("cable")}
            labelPlacement="above"
            size="sm"
            value={String(setup.cable_mm2)}
            onChange={(v: string) => change({ cable_mm2: CABLE_SIZES.find((size) => String(size) === v) })}
            options={CABLE_SIZES.map((size) => ({ value: String(size), label: p(`cable_${10 * size}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-2xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p("caption")} <Pace overS={shown.over_s} />
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TimesChart
              setup={setup}
              wires={[setup.wire_mm]}
              label={t("experiments.fuse.view_times")}
              seconds={on ? seconds : 0}
            />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.fuse.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <FuseSliders setup={setup} onSetup={change} />
          <FuseReadout setup={setup} shown={shown} on={on} done={done} />
        </div>
      </div>
    </WidgetCard>
  );
}
