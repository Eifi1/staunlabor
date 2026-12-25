import { useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { DopplerBuild, DopplerComputed, DopplerModel, DopplerTrick } from "./doppler-sections";
import { useGlidingTones } from "./doppler-sound";
import { PitchView, RoadView, lines } from "./doppler-views";
import { CHECKS } from "./checks/doppler";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SoundSwitch, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { KMH_PER_M_S, SOUND_M_S, figures, heard, positionM, windowS, type Pass } from "./simulate/doppler";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The speed slider's end: half again the speed of sound, in km/h. */
const MOST_KMH = 1.5 * SOUND_M_S * KMH_PER_M_S;
const SPEEDS = [1, 0.25, 0.1] as const;
type Speed = (typeof SPEEDS)[number];
/** The status calls it the boom for this long after the cone has passed, s of the twin's time. */
const BOOM_SHOWN_S = 0.05;
/** The preview: half again as fast as sound, at a tenth of real time, again and again. */
const PREVIEW_MACH = 1.5;
const PREVIEW_SPEED: Speed = 0.1;

const kmh = (p: Pass) => p.speed_m_s * KMH_PER_M_S;

/**
 * Doppler and the sonic boom (`experiments.doppler`): a car with a horn drives
 * past a listener beside the road, its fronts drawn from above and the pitch
 * heard drawn over time and played if the reader turns the sound on. From the
 * browser port (`simulate/doppler.ts`, held to the engine by
 * `simulate.test.ts`). No route.
 */
export function DopplerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.doppler;
  const [built, setPass] = useState<Pass | null>(null);
  const pass = built ?? data ?? null;
  return (
    <ExhibitFrame
      exhibit="doppler"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.doppler.at.road")}</p>
          <p>{t("experiments.doppler.at.faster")}</p>
        </>
      }
      whatHappens={<DopplerModel />}
      computed={<DopplerComputed />}
      sweetSpot={data ? <DopplerTrick start={data} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !pass ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <DopplerPlay pass={pass} onPass={setPass} />
          <DopplerBuild pass={pass} onPass={setPass} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Half again as fast as sound, slowed down: the fronts crowd into a cone behind the car. */
export function DopplerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.doppler;
  return data ? (
    <DopplerPlay pass={{ ...data, speed_m_s: PREVIEW_MACH * data.sound_m_s }} preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function DopplerPlay({
  pass,
  onPass,
  preview = false,
  paused = false,
}: { pass: Pass; onPass?: (next: Pass) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speed, setSpeed] = useState<Speed>(preview ? PREVIEW_SPEED : 1);
  const [time, setTime] = useState(() => windowS(pass)[0]);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  // The question is the pitch as the car passes: held until the horn's own
  // pitch has been heard, after the car went by, or the reader asks.
  const held = useHeld();
  const [start, end] = windowS(pass);
  const shown = figures(pass);

  useFrameLoop(running, (dt) => {
    const next = time + dt * speed;
    if (next > end) {
      setTime(start);
      return;
    }
    if (!held.shown && time < shown.own_pitch_s && next >= shown.own_pitch_s) held.show();
    setTime(next);
  });

  // A check case's "Set it up": the car, the horn and the listener; the clock
  // stopped at the case's moment, if it names one.
  useCheckSetting("doppler", (setting) => {
    if (preview) return false;
    const next = {
      ...pass,
      speed_m_s: settingNumber(setting, "speed_m_s", pass.speed_m_s),
      tone_hz: settingNumber(setting, "tone_hz", pass.tone_hz),
      distance_m: settingNumber(setting, "distance_m", pass.distance_m),
    };
    onPass?.(next);
    if ("at_s" in setting) {
      setTime(settingNumber(setting, "at_s", 0));
      setRunning(false);
    } else {
      setTime(windowS(next)[0]);
    }
    return true;
  });

  const now = lines(pass, time);
  const notes = heard(pass, time);
  const tones = useGlidingTones(
    soundOn && !preview,
    notes.map((bit) => ({ hz: bit.hz, level: bit.level })),
    volume / 100,
  );
  const view = (
    <RoadView pass={pass} t={time} onDistance={preview ? undefined : (m) => onPass?.({ ...pass, distance_m: m })} />
  );
  if (preview) return view;

  const setKmh = (value: number) => {
    const next = { ...pass, speed_m_s: Math.min(MOST_KMH, Math.max(0, value)) / KMH_PER_M_S };
    onPass?.(next);
    const [from, to] = windowS(next);
    if (time < from || time > to) setTime(from);
  };
  const hz = (value: number) => formatNumber(value, 1, locale);
  const tone = hz(pass.tone_hz);
  const status =
    notes.length === 0
      ? shown.boom_s !== null && time < shown.boom_s
        ? t("experiments.doppler.play.silent")
        : t("experiments.doppler.play.nothing")
      : shown.boom_s !== null && time >= shown.boom_s && time < shown.boom_s + BOOM_SHOWN_S
        ? t("experiments.doppler.play.boom")
        : notes.length === 2
          ? t("experiments.doppler.play.two", { going: hz(notes[1].hz), coming: hz(notes[0].hz) })
          : hz(notes[0].hz) === tone
            ? t("experiments.doppler.play.same", { hz: tone })
            : notes[0].hz > pass.tone_hz
              ? t("experiments.doppler.play.higher", { hz: hz(notes[0].hz), tone })
              : t("experiments.doppler.play.lower", { hz: hz(notes[0].hz), tone });
  return (
    <WidgetCard
      title={t("experiments.doppler.play.title")}
      hint={t("experiments.doppler.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onRunningChange={setRunning} onClick={() => setTime(start)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <SliderField
            label={t("experiments.doppler.play.speed")}
            unit="km/h"
            value={kmh(pass)}
            min={0}
            max={MOST_KMH}
            step={1}
            digits={0}
            hint={t("experiments.doppler.play.speed_hint", {
              sound: formatNumber(pass.sound_m_s * KMH_PER_M_S, 1, locale),
            })}
            onChange={setKmh}
          />
          <SliderField
            label={t("experiments.doppler.play.tone")}
            unit="Hz"
            value={pass.tone_hz}
            min={100}
            max={1000}
            step={10}
            digits={0}
            hint={t("experiments.doppler.play.tone_hint")}
            onChange={(v) => onPass?.({ ...pass, tone_hz: Math.min(1000, Math.max(100, v)) })}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            {view}
            <PitchView pass={pass} t={time} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.doppler.play.caption")}
            </figcaption>
          </figure>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
        </div>
        <div className={SIDE.column}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={tones.available}
            hint={t("experiments.doppler.play.sound_hint")}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.doppler.play.volume")}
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
              { key: "mach", label: t("experiments.doppler.figures.mach"), value: shown.mach, digits: 2 },
              {
                key: "heard",
                label: t("experiments.doppler.figures.heard"),
                value: now.going?.hz ?? null,
                digits: 1,
                unit: "Hz",
              },
              {
                key: "car",
                label: t("experiments.doppler.figures.car"),
                value: positionM(pass, time),
                digits: 0,
                unit: "m",
              },
              {
                key: "passing",
                label: t("experiments.doppler.figures.passing"),
                value: shown.passing_hz,
                digits: 1,
                unit: "Hz",
                held: !held.shown,
              },
              {
                key: "own",
                label: t("experiments.doppler.figures.own"),
                value: shown.own_pitch_s,
                digits: 3,
                unit: "s",
                held: !held.shown,
              },
            ]}
          />
          <HeldAnswer held={held}>{null}</HeldAnswer>
        </div>
      </div>
    </WidgetCard>
  );
}
