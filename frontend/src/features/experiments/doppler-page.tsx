import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, holdTouch, svgPoint, useFrameLoop, RestartButton, RunPauseButton } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { useGlidingTones } from "./doppler-sound";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { SoundSwitch, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  KMH_PER_M_S,
  ROAD_M,
  SOUND_M_S,
  figures,
  fronts,
  heard,
  positionM,
  windowS,
  type Heard,
  type Pass,
} from "./simulate/doppler";
import { SIDE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** The road from above, at true scale: `ROAD_M` either side of the listener's
 *  foot across the width, the road `road` from the top, the listener below it. */
const SCENE = { width: 400, height: 200, margin: 10, road: 56 } as const;
const PX_PER_M = (SCENE.width - 2 * SCENE.margin) / (2 * ROAD_M);
/** How far out the fronts are drawn, m: past every corner of the scene. */
const REACH_M = 2 * ROAD_M;
/** The pitch heard over the pass. */
const PITCH = { width: 400, height: 132, left: 46, right: 392, top: 10, bottom: 104 } as const;
const PITCH_POINTS = 600;
/** The listener stands at most this far from the road, m (the drawing's height). */
const MOST_DISTANCE_M = 100;
/** The speed slider's end: half again the speed of sound, in km/h. */
const MOST_KMH = 1.5 * SOUND_M_S * KMH_PER_M_S;
const SPEEDS = [1, 0.25, 0.1] as const;
type Speed = (typeof SPEEDS)[number];
/** The status calls it the boom for this long after the cone has passed, s of the twin's time. */
const BOOM_SHOWN_S = 0.05;
/** The preview: half again as fast as sound, at a tenth of real time, again and again. */
const PREVIEW_MACH = 1.5;
const PREVIEW_SPEED: Speed = 0.1;
/** The trick's three listeners, m from the road. */
const TRICK_DISTANCES = [5, 20, 80];
const TRICK_HUES = [4, 0, 2];
const CAR_HUE = 0;
const YOU_HUE = 2;
const COMING_HUE = 4;

const kmh = (p: Pass) => p.speed_m_s * KMH_PER_M_S;
const sceneX = (m: number) => SCENE.width / 2 + m * PX_PER_M;
const sceneY = (m: number) => SCENE.road + m * PX_PER_M;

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

/**
 * The road from above: the fronts in the air, the cone they touch above the
 * speed of sound, the car and the listener. Given `onDistance`, the listener is
 * taken by mouse or finger and moved away from the road or towards it.
 */
function RoadView({ pass, t, onDistance }: { pass: Pass; t: number; onDistance?: (m: number) => void }) {
  const { t: tr } = useTranslation();
  const hue = useChartHue();
  const id = useId();
  const clip = `${id}-scene`;
  const [held, setHeld] = useState(false);
  const holding = useRef(false);
  const car = positionM(pass, t);
  const drawn = fronts(pass, t, REACH_M);
  const shown = figures(pass);
  const you = sceneY(pass.distance_m);
  const follow = (svg: SVGSVGElement, clientX: number, clientY: number) => {
    const p = svgPoint(svg, clientX, clientY);
    if (!p || !onDistance) return;
    onDistance(Math.round(Math.min(MOST_DISTANCE_M, Math.max(0, (p[1] - SCENE.road) / PX_PER_M))));
  };
  const release = () => {
    holding.current = false;
    setHeld(false);
  };
  // Above the speed of sound, the cone's two edges in the plane of the drawing,
  // from the car back at its half-angle, long enough to leave the scene.
  const coneDeg = shown.cone_deg;
  const cone =
    coneDeg === null
      ? []
      : [-1, 1].map((side) => {
          const a = (coneDeg * Math.PI) / 180;
          const length = 2 * SCENE.width;
          return [sceneX(car) - length * Math.cos(a), SCENE.road + side * length * Math.sin(a)] as const;
        });
  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      role="img"
      aria-label={tr("experiments.doppler.view")}
      className={`${VIEW_FRAME} ${onDistance ? "select-none" : ""}`}
      onPointerMove={(e: PointerEvent<SVGSVGElement>) => {
        if (holding.current) follow(e.currentTarget, e.clientX, e.clientY);
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <clipPath id={clip}>
        <rect x={0} y={0} width={SCENE.width} height={SCENE.height} rx={8} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect x={0} y={SCENE.road - 5} width={SCENE.width} height={10} fill="currentColor" fillOpacity={0.15} />
        <line
          x1={0}
          y1={SCENE.road}
          x2={SCENE.width}
          y2={SCENE.road}
          stroke="currentColor"
          strokeOpacity={0.35}
          strokeDasharray="6 6"
        />
        {drawn.map(([centre, radius]) => (
          <circle
            key={centre - radius}
            cx={sceneX(centre)}
            cy={SCENE.road}
            r={radius * PX_PER_M}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.55 * (1 - radius / REACH_M)}
            strokeWidth={1}
          />
        ))}
        {cone.map(([x, y]) => (
          <line
            key={y}
            x1={sceneX(car)}
            y1={SCENE.road}
            x2={x}
            y2={y}
            stroke={hue(COMING_HUE)}
            strokeWidth={1.5}
            strokeDasharray="5 3"
          />
        ))}
        <rect x={sceneX(car) - 7} y={SCENE.road - 4} width={14} height={8} rx={2} fill={hue(CAR_HUE)} />
      </g>
      <g
        ref={onDistance ? holdTouch : undefined}
        onPointerDown={(e: PointerEvent<SVGGElement>) => {
          const svg = e.currentTarget.ownerSVGElement;
          if (!onDistance || !svg) return;
          svg.setPointerCapture?.(e.pointerId);
          holding.current = true;
          setHeld(true);
        }}
        className={onDistance ? (held ? "cursor-grabbing" : "cursor-grab") : undefined}
      >
        {/* A larger, unseen target around the listener, for a finger. */}
        <circle cx={sceneX(0)} cy={you} r={14} fill="transparent" />
        <circle cx={sceneX(0)} cy={you} r={5} fill={hue(YOU_HUE)} stroke="currentColor" strokeWidth={1} />
      </g>
      <text x={sceneX(0) + 9} y={Math.min(you + 4, SCENE.height - 4)} fontSize={11} fill="currentColor">
        {tr("experiments.doppler.play.you")}
      </text>
    </svg>
  );
}

/** The notes heard at `t`, as the chart's two lines take them: the one sent
 *  while the car went (or the only one), and the one sent while it came
 *  faster than sound, heard backwards. */
function lines(pass: Pass, t: number): { going: Heard | null; coming: Heard | null } {
  const bits = heard(pass, t);
  if (bits.length === 2) return { going: bits[1], coming: bits[0] };
  return { going: bits[0] ?? null, coming: null };
}

/** The pitch chart's axes: the pass's window across, and up from below the
 *  far pitch going to above the far pitch coming, at most three times the horn's. */
function pitchAxes(pass: Pass) {
  const [start, end] = windowS(pass);
  const shown = figures(pass);
  const lo = Math.min(shown.recede_hz, pass.tone_hz) * 0.85;
  const hi = Math.min(3 * pass.tone_hz, Math.max(shown.approach_hz ?? 3 * pass.tone_hz, pass.tone_hz) * 1.08);
  return {
    start,
    end,
    hi,
    x: (s: number) => PITCH.left + ((PITCH.right - PITCH.left) * (s - start)) / (end - start),
    // Held just above the top, so a pitch without bound at a cone draws no line miles off.
    y: (hz: number) => PITCH.bottom - ((PITCH.bottom - PITCH.top) * (Math.min(hz, hi * 1.05) - lo)) / (hi - lo),
  };
}

/** The two lines of the pitch over the pass, each broken where nothing is heard. */
function pitchPaths(pass: Pass): { going: string; coming: string } {
  const { start, end, x, y } = pitchAxes(pass);
  const going: string[] = [];
  const coming: string[] = [];
  let wasGoing = false;
  let wasComing = false;
  for (let k = 0; k <= PITCH_POINTS; k++) {
    const s = start + ((end - start) * k) / PITCH_POINTS;
    const now = lines(pass, s);
    if (now.going) going.push(`${wasGoing ? "L" : "M"} ${x(s)} ${y(now.going.hz)}`);
    if (now.coming) coming.push(`${wasComing ? "L" : "M"} ${x(s)} ${y(now.coming.hz)}`);
    wasGoing = now.going !== null;
    wasComing = now.coming !== null;
  }
  return { going: going.join(" "), coming: coming.join(" ") };
}

/** The pitch the listener hears over the pass, now marked; the horn's own dashed. */
function PitchView({ pass, t }: { pass: Pass; t: number }) {
  const { t: tr } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const id = useId();
  const clip = `${id}-pitch`;
  const { start, end, hi, x, y } = pitchAxes(pass);
  const paths = useMemo(() => pitchPaths(pass), [pass]);
  const label = (hz: number) => `${formatNumber(hz, 0, locale)} Hz`;
  return (
    <svg
      viewBox={`0 0 ${PITCH.width} ${PITCH.height}`}
      role="img"
      aria-label={tr("experiments.doppler.pitch_view")}
      className={VIEW_FRAME}
    >
      <clipPath id={clip}>
        <rect x={PITCH.left} y={PITCH.top} width={PITCH.right - PITCH.left} height={PITCH.bottom - PITCH.top} />
      </clipPath>
      <line
        x1={PITCH.left}
        y1={PITCH.bottom}
        x2={PITCH.right}
        y2={PITCH.bottom}
        stroke="currentColor"
        strokeOpacity={0.4}
      />
      <line
        x1={PITCH.left}
        y1={y(pass.tone_hz)}
        x2={PITCH.right}
        y2={y(pass.tone_hz)}
        stroke="currentColor"
        strokeOpacity={0.5}
        strokeDasharray="4 3"
      />
      {start < 0 && end > 0 && (
        <line
          x1={x(0)}
          y1={PITCH.top}
          x2={x(0)}
          y2={PITCH.bottom}
          stroke="currentColor"
          strokeOpacity={0.35}
          strokeDasharray="2 3"
        />
      )}
      <g clipPath={`url(#${clip})`}>
        <path d={paths.coming} fill="none" stroke={hue(COMING_HUE)} strokeWidth={1.5} strokeDasharray="5 3" />
        <path d={paths.going} fill="none" stroke={hue(CAR_HUE)} strokeWidth={1.8} />
      </g>
      {t >= start && t <= end && (
        <line x1={x(t)} y1={PITCH.top} x2={x(t)} y2={PITCH.bottom} stroke="currentColor" strokeWidth={1.5} />
      )}
      <text x={PITCH.left - 4} y={y(pass.tone_hz) + 4} fontSize={10} fill="currentColor" textAnchor="end">
        {label(pass.tone_hz)}
      </text>
      <text x={PITCH.left - 4} y={PITCH.top + 8} fontSize={10} fill="currentColor" textAnchor="end">
        {label(hi)}
      </text>
      <text x={PITCH.left} y={PITCH.height - 12} fontSize={10} fill="currentColor">
        {`${formatNumber(start, 1, locale)} s`}
      </text>
      {start < 0 && end > 0 && (
        <text x={x(0)} y={PITCH.height - 12} fontSize={10} fill="currentColor" textAnchor="middle">
          {tr("experiments.doppler.play.passes")}
        </text>
      )}
      <text x={PITCH.right} y={PITCH.height - 12} fontSize={10} fill="currentColor" textAnchor="end">
        {`${formatNumber(end, 1, locale)} s`}
      </text>
    </svg>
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
          <RestartButton
            onClick={() => {
              setTime(start);
              setRunning(true);
            }}
          />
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

function DopplerBuild({ pass, onPass }: { pass: Pass; onPass: (next: Pass) => void }) {
  const { t } = useTranslation();
  const shown = figures(pass);
  return (
    <WidgetCard title={t("experiments.doppler.change.title")} hint={t("experiments.doppler.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.doppler.change.distance")}
          unit="m"
          value={pass.distance_m}
          min={0}
          max={MOST_DISTANCE_M}
          step={1}
          digits={0}
          hint={t("experiments.doppler.change.distance_hint")}
          onChange={(v) => onPass({ ...pass, distance_m: Math.min(MOST_DISTANCE_M, Math.max(0, v)) })}
        />
      </div>
      <Figures
        tiles={[
          {
            key: "approach",
            label: shown.approach_reversed
              ? t("experiments.doppler.figures.approach_reversed")
              : t("experiments.doppler.figures.approach"),
            value: shown.approach_hz,
            digits: 1,
            unit: "Hz",
          },
          {
            key: "recede",
            label: t("experiments.doppler.figures.recede"),
            value: shown.recede_hz,
            digits: 1,
            unit: "Hz",
          },
          { key: "cents", label: t("experiments.doppler.figures.cents"), value: shown.cents, digits: 0, unit: "ct" },
          {
            key: "own_m",
            label: t("experiments.doppler.figures.own_m"),
            value: shown.own_pitch_m,
            digits: 1,
            unit: "m",
          },
          { key: "cone", label: t("experiments.doppler.figures.cone"), value: shown.cone_deg, digits: 1, unit: "°" },
          { key: "boom", label: t("experiments.doppler.figures.boom"), value: shown.boom_s, digits: 3, unit: "s" },
        ]}
      />
    </WidgetCard>
  );
}

function DopplerModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.doppler.symbols.${key}`);
  const f = { tex: "f", meaning: s("f"), unit: "Hz" };
  const c = { tex: "c", meaning: s("c"), unit: "m/s" };
  const v = { tex: "v", meaning: s("v"), unit: "m/s" };
  return (
    <>
      <p>{t("experiments.doppler.model.intro")}</p>
      <Equation
        tex={String.raw`f' = f\,\frac{c}{c - v\cos\theta}`}
        reads={t("experiments.doppler.model.pitch")}
        symbols={[
          { tex: "f'", meaning: s("f_heard"), unit: "Hz" },
          f,
          c,
          v,
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`f_+ = f\,\frac{c}{c - v}, \qquad f_- = f\,\frac{c}{c + v}`}
        reads={t("experiments.doppler.model.far")}
        symbols={[
          { tex: "f_+", meaning: s("f_coming"), unit: "Hz" },
          { tex: "f_-", meaning: s("f_going"), unit: "Hz" },
        ]}
      />
      <Equation
        tex={String.raw`t = \tau + \frac{\sqrt{(v\tau)^2 + d^2}}{c}`}
        reads={t("experiments.doppler.model.arrival")}
        symbols={[
          { tex: "t", meaning: s("t"), unit: "s" },
          { tex: String.raw`\tau`, meaning: s("tau"), unit: "s" },
          { tex: "d", meaning: s("d"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\sin\alpha = \frac{c}{v} = \frac{1}{M}`}
        reads={t("experiments.doppler.model.cone")}
        symbols={[
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "M", meaning: s("M"), unit: "1" },
        ]}
      />
    </>
  );
}

function DopplerTrick({ start }: { start: Pass }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: 241 }, (_, k) => {
        const s = -6 + (12 * k) / 240;
        const row: Record<string, number> = { s };
        TRICK_DISTANCES.forEach((d) => {
          row[`d${d}`] = heard({ ...start, distance_m: d }, s)[0].hz;
        });
        return row;
      }),
    [start],
  );
  return (
    <>
      <p>{t("experiments.doppler.sweet.later")}</p>
      <p>{t("experiments.doppler.sweet.near")}</p>
      <p>{t("experiments.doppler.sweet.cone")}</p>
      <p className="text-sm text-secondary">{t("experiments.doppler.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={TRICK_DISTANCES.map((d, i) => ({
          key: `d${d}`,
          label: `${formatNumber(d, 0, locale)} m`,
          color: hue(TRICK_HUES[i]),
        }))}
        axes={[
          { id: "y", title: `${t("experiments.doppler.chart.pitch")} (Hz)`, format: (v) => formatNumber(v, 0, locale) },
        ]}
        x={{ key: "s", title: `${t("experiments.doppler.chart.time")} (s)`, format: (v) => formatNumber(v, 0, locale) }}
      />
    </>
  );
}

function DopplerComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.doppler.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("check")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
