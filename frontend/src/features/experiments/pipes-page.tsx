import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { useGlidingTones } from "./doppler-sound";
import { CHECKS } from "./checks/pipes";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { PipesBuild, PipesComputed, PipesModel, PipesTrick, STROBE_HZ } from "./pipes-sections";
import { LEAST_PA, LadderView, MOST_SLIDER_PA, PipeView, type Shown } from "./pipes-views";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COLDEST_C,
  HIGHEST_CUT_UP,
  LONGEST_M,
  LOWEST_CUT_UP,
  MODES,
  NARROWEST_M,
  SHORTEST_M,
  SLENDER,
  WARMEST_C,
  WIDEST_M,
  cents,
  figures,
  makePipe,
  modeHz,
  note,
  type Pipe,
} from "./simulate/pipes";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** What the defaults carry: the wooden pipe the page starts with, the four tin
 *  pipes and the bellows' pressure. */
interface PipesStart {
  pipe: Pipe;
  tin: Pipe[];
  pressure_pa: number;
}
/** A tin pipe's length or diameter is matched to this, m. */
const SAME = 1e-9;

/** The engine's bounds, kept as the reader moves one slider: the pipe at least
 *  four times as long as it is wide, its diameter giving way; then the port's
 *  own checks, which a pipe so fitted passes. */
function fitted(next: Pipe): Pipe {
  const length = Math.min(LONGEST_M, Math.max(SHORTEST_M, next.length_m));
  return makePipe({
    ...next,
    length_m: length,
    diameter_m: Math.min(WIDEST_M, length / SLENDER, Math.max(NARROWEST_M, next.diameter_m)),
    cut_up: Math.min(HIGHEST_CUT_UP, Math.max(LOWEST_CUT_UP, next.cut_up)),
    air_c: Math.min(WARMEST_C, Math.max(COLDEST_C, next.air_c)),
  });
}

/** The twelve notes' names, as the reader's language writes them. */
function useNotes(): string[] {
  const { t } = useTranslation();
  return t("experiments.pipes.notes")
    .split(",")
    .map((name) => name.trim());
}

/** A tone's name, its note and octave. */
function noteName(notes: string[], hz: number): string {
  const n = note(hz);
  return `${notes[n.key]}${n.octave}`;
}

/**
 * The organ pipes (`experiments.pipes`): a pipe blown from a bellows, open or
 * capped, its length and its wind the reader's. From the browser port
 * (`simulate/pipes.ts`, held to the engine by `simulate.test.ts`): the
 * resonances with their end corrections, the jet and the window each resonance
 * sounds in, closed forms. No route.
 */
export function PipesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.pipes as PipesStart | undefined) ?? null;
  const [built, setBuilt] = useState<Pipe | null>(null);
  const pipe = built ?? start?.pipe ?? null;
  return (
    <ExhibitFrame
      exhibit="pipes"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.pipes.at.pipes")}</p>
          <p>{t("experiments.pipes.at.blow")}</p>
        </>
      }
      whatHappens={<PipesModel />}
      computed={<PipesComputed />}
      sweetSpot={<PipesTrick pipe={pipe} />}
    >
      {defaults.isPending || !pipe || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <PipesPlay pipe={pipe} start={start} onChange={(next) => setBuilt(fitted(next))} />
          <PipesBuild pipe={pipe} onChange={(next) => setBuilt(fitted(next))} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The wooden pipe sounding its lowest tone, the wave swinging, for the overview. */
export function PipesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.pipes as PipesStart | undefined;
  if (!start) return <PreviewPending />;
  return <PipesPlay pipe={start.pipe} start={start} preview paused={paused} />;
}

function PipesPlay({
  pipe,
  start,
  onChange,
  preview = false,
  paused = false,
}: { pipe: Pipe; start: PipesStart; onChange?: (next: Pipe) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const notes = useNotes();
  const [pressure, setPressure] = useState(start.pressure_pa);
  const [shownWave, setShownWave] = useState<Shown>("pressure");
  const [phase, setPhase] = useState(Math.PI / 2);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const held = useHeld();
  const { running, setRunning } = useRunning({ preview, paused });
  useFrameLoop(running, (dt) => setPhase((p) => (p + 2 * Math.PI * STROBE_HZ * dt) % (2 * Math.PI)));

  const shown = useMemo(() => figures(pipe, pressure), [pipe, pressure]);
  const tones = useGlidingTones(
    soundOn && !preview,
    [{ hz: shown.tone_hz ?? shown.lowest_hz, level: shown.tone_hz === null ? 0 : 1 }],
    volume / 100,
  );

  // A check case's "Set it up": the case's pipe, open or capped, and its wind.
  useCheckSetting("pipes", (setting) => {
    if (preview) return false;
    onChange?.({
      length_m: settingNumber(setting, "length_m", start.pipe.length_m),
      diameter_m: settingNumber(setting, "diameter_m", start.pipe.diameter_m),
      cut_up: settingNumber(setting, "cut_up", start.pipe.cut_up),
      air_c: settingNumber(setting, "air_c", start.pipe.air_c),
      stopped: setting.stopped === "stopped",
    });
    setPressure(settingNumber(setting, "pressure_pa", start.pressure_pa));
    setRunning(true);
    return true;
  });

  const view = (
    <div className="mx-auto w-full max-w-xl">
      <PipeView pipe={pipe} mode={shown.mode} shown={shownWave} phase={phase} />
    </div>
  );
  if (preview) return view;

  const presets = [start.pipe, ...start.tin];
  const chosen = presets.findIndex(
    (p) =>
      Math.abs(p.length_m - pipe.length_m) < SAME &&
      Math.abs(p.diameter_m - pipe.diameter_m) < SAME &&
      Math.abs(p.cut_up - pipe.cut_up) < SAME,
  );
  const choose = (value: string) => {
    const p = presets[Number(value)];
    onChange?.({ ...pipe, length_m: p.length_m, diameter_m: p.diameter_m, cut_up: p.cut_up });
    setRunning(true);
  };
  const cap = (on: boolean) => {
    onChange?.({ ...pipe, stopped: on });
    setRunning(true);
    held.show();
  };
  const signed = (c: number) => `${c >= 0 ? "+" : "−"}${formatNumber(Math.abs(c), 0, locale)}`;
  const status =
    shown.tone_hz === null || shown.note === null || shown.partial === null
      ? shown.too_little
        ? t("experiments.pipes.play.status.little", { from: formatNumber(shown.lowest_from_pa, 0, locale) })
        : t("experiments.pipes.play.status.much", { modes: MODES })
      : t(shown.mode === 1 ? "experiments.pipes.play.status.lowest" : "experiments.pipes.play.status.over", {
          hz: formatNumber(shown.tone_hz, 1, locale),
          note: noteName(notes, shown.tone_hz),
          cents: signed(shown.note.cents),
          partial: shown.partial,
        });
  const open = modeHz({ ...pipe, stopped: false }, 1);
  const stopped = modeHz({ ...pipe, stopped: true }, 1);
  const jump = shown.lowest_to_pa;

  return (
    <WidgetCard
      title={t("experiments.pipes.play.title")}
      hint={t("experiments.pipes.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["xl"]}`}>
        {/* The pipe's figure and the ladder's stand straight in the views, so
            on a phone the pipe is the view that sticks and the ladder the
            picture that docks beside it (`app.css`, `phone-stage.ts`). */}
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {view}
            <p className="text-center text-sm font-medium text-primary" role="status">
              {status}
            </p>
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pipes.play.caption", { seconds: formatNumber(1 / STROBE_HZ, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <LadderView pipe={pipe} pressure={pressure} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.pipes.ladder.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <ToggleGroup
            label={t("experiments.pipes.play.pipe")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={chosen < 0 ? "" : String(chosen)}
            onChange={choose}
            options={presets.map((p, i) => ({
              value: String(i),
              label:
                i === 0
                  ? t("experiments.pipes.play.wood")
                  : t("experiments.pipes.play.tin", { note: noteName(notes, modeHz({ ...p, stopped: false }, 1)) }),
            }))}
          />
          <SliderField
            label={t("experiments.pipes.play.length")}
            unit="cm"
            value={pipe.length_m * 100}
            min={SHORTEST_M * 100}
            max={LONGEST_M * 100}
            step={0.5}
            digits={1}
            marks={[start.pipe.length_m * 100]}
            hint={t("experiments.pipes.play.length_hint")}
            onChange={(v) => onChange?.({ ...pipe, length_m: v / 100 })}
          />
          <Switch
            label={t("experiments.pipes.play.cap")}
            description={t("experiments.pipes.play.cap_hint")}
            checked={pipe.stopped}
            onCheckedChange={cap}
          />
          <SliderField
            label={t("experiments.pipes.play.pressure")}
            unit="Pa"
            value={pressure}
            min={LEAST_PA}
            max={MOST_SLIDER_PA}
            step={1}
            digits={0}
            log
            marks={jump >= LEAST_PA && jump <= MOST_SLIDER_PA ? [jump] : []}
            hint={t("experiments.pipes.play.pressure_hint")}
            onChange={(v) => {
              setPressure(Math.min(MOST_SLIDER_PA, Math.max(LEAST_PA, v)));
              setRunning(true);
            }}
          />
          <ToggleGroup
            label={t("experiments.pipes.play.show")}
            labelPlacement="above"
            size="sm"
            value={shownWave}
            onChange={(v: string) => setShownWave(v === "motion" ? "motion" : "pressure")}
            options={[
              { value: "pressure", label: t("experiments.pipes.play.show_pressure") },
              { value: "motion", label: t("experiments.pipes.play.show_motion") },
            ]}
          />
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={tones.available}
            hint={t("experiments.pipes.play.sound_hint")}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.pipes.play.volume")}
              unit="%"
              value={volume}
              min={0}
              max={100}
              step={5}
              digits={0}
              onChange={(v) => setVolume(Math.min(100, Math.max(0, v)))}
            />
          )}
          <Figures
            tiles={[
              { key: "tone", label: t("experiments.pipes.play.tone"), value: shown.tone_hz, digits: 1, unit: "Hz" },
              { key: "partial", label: t("experiments.pipes.play.partial"), value: shown.partial, digits: 0 },
              { key: "jet", label: t("experiments.pipes.play.jet"), value: shown.jet_m_s, digits: 1, unit: "m/s" },
              {
                key: "water",
                label: t("experiments.pipes.play.water"),
                value: shown.water_cm,
                digits: 2,
                unit: "cm",
              },
            ]}
          />
        </div>
      </div>
      <HeldAnswer held={held}>
        <p className="text-sm font-medium text-primary">{t("experiments.pipes.play.verdict")}</p>
        <Figures
          tiles={[
            { key: "open", label: t("experiments.pipes.play.open_tone"), value: open, digits: 1, unit: "Hz" },
            { key: "stopped", label: t("experiments.pipes.play.stopped_tone"), value: stopped, digits: 1, unit: "Hz" },
            {
              key: "interval",
              label: t("experiments.pipes.play.interval"),
              value: cents(stopped, open),
              digits: 0,
              unit: "Cent",
            },
          ]}
        />
      </HeldAnswer>
    </WidgetCard>
  );
}
