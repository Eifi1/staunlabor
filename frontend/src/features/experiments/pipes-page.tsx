import { useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { RunPauseButton, Switch, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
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
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COLDEST_C,
  CUT_UP,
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
  cutUpM,
  figures,
  makePipe,
  modeHz,
  motionShare,
  mouthEndM,
  note,
  openEndM,
  partial,
  pressureShare,
  soundMS,
  speaking,
  waves,
  windowPa,
  type Pipe,
} from "./simulate/pipes";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** What the defaults carry: the wooden pipe the page starts with, the four tin
 *  pipes and the bellows' pressure. */
interface PipesStart {
  pipe: Pipe;
  tin: Pipe[];
  pressure_pa: number;
}

/** What the drawing shows above the pipe: the pressure's swing or the air's. */
type Shown = "pressure" | "motion";

/** The bellows' slider, Pa, logarithmic: from too little for any pipe here to
 *  past the third resonance of the page's wooden pipe. */
const LEAST_PA = 5;
const MOST_SLIDER_PA = 3000;
/** The standing wave drawn slowed down to this many swings a second, as a
 *  strobe lamp a little off the tone would show it. */
const STROBE_HZ = 0.5;
/** The pipe's drawing, in its own units: the sound's column from its end
 *  beyond the mouth (`left`) to its end beyond the top (`right`), the wave
 *  above the pipe, the pipe drawn wider than it is, the ruler under it. */
const VIEW = {
  width: 320,
  height: 176,
  left: 44,
  right: 306,
  waveY: 50,
  amp: 30,
  tubeTop: 102,
  tubeBottom: 126,
  rulerY: 146,
  foot: 30,
};
const WAVE_POINTS = 96;
/** The air in the pipe: dots this far apart, swinging at most this far. */
const DOT_SPACING = 9;
const DOT_SWING = 4;
/** The mouth drawn at least this wide, and the jet swinging this far at the lip. */
const MOUTH_DRAWN = 10;
const JET_SWING = 3.5;
/** The ladder's and the trick's drawings: a pressure axis, logarithmic, under a
 *  tone axis or a count of wavelengths, logarithmic too. */
const CHART = { width: 320, height: 196, left: 44, right: 310, top: 12, base: 162 };
const CHART_POINTS = 240;
/** The trick's count of wavelengths on the cut-up, and its resonances drawn. */
const TRICK_WAVES = [0.05, 5] as const;
const TRICK_MODES = 4;
const PRESSURE_HUE = 0;
const MOTION_HUE = 3;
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

/** Pressures spread evenly on the slider's logarithmic scale. */
function logPressures(count: number): number[] {
  return Array.from({ length: count + 1 }, (_, j) => LEAST_PA * (MOST_SLIDER_PA / LEAST_PA) ** (j / count));
}

/** A path through `points`. */
const pathOf = (points: [number, number][]) =>
  points.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");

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

/** The pipe from the side, the mouth on the left, stretched to the drawing's
 *  width: above it the standing wave of the resonance that sounds, dashed
 *  beyond the pipe's ends to where the sound's column ends; in it the air,
 *  swinging to and fro; under it a ruler in centimetres. */
function PipeView({ pipe, mode, shown, phase }: { pipe: Pipe; mode: number | null; shown: Shown; phase: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const mouth = mouthEndM(pipe);
  const top = pipe.length_m + openEndM(pipe);
  const scale = (VIEW.right - VIEW.left) / (top + mouth);
  const px = (x: number) => VIEW.left + (x + mouth) * scale;
  const swing = Math.sin(phase);
  const share = shown === "pressure" ? pressureShare : motionShare;
  const colour = hue(shown === "pressure" ? PRESSURE_HUE : MOTION_HUE);
  const xs = Array.from({ length: WAVE_POINTS + 1 }, (_, j) => -mouth + ((top + mouth) * j) / WAVE_POINTS);
  const along = (x: number) => (mode === null ? 0 : share(pipe, mode, Math.min(top, Math.max(-mouth, x))));
  const curve = (from: number, to: number) =>
    pathOf(
      [from, ...xs.filter((x) => x > from && x < to), to].map((x) => [px(x), VIEW.waveY - VIEW.amp * along(x) * swing]),
    );
  const envelope = [
    ...xs.map((x): [number, number] => [px(x), VIEW.waveY - VIEW.amp * Math.abs(along(x))]),
    ...[...xs].reverse().map((x): [number, number] => [px(x), VIEW.waveY + VIEW.amp * Math.abs(along(x))]),
  ];
  // The mouth drawn at least this wide, as the pipe is drawn thicker than it is.
  const cut = Math.max(MOUTH_DRAWN, cutUpM(pipe) * scale);
  const mid = (VIEW.tubeTop + VIEW.tubeBottom) / 2;
  const dots = Math.max(2, Math.floor((px(pipe.length_m) - px(0) - 6) / DOT_SPACING));
  const ruler = pipe.length_m * 100 <= 30 ? 5 : pipe.length_m * 100 <= 70 ? 10 : 20;
  const jet = mode === null ? 0 : JET_SWING * swing;
  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.pipes.view_pipe", {
        state: t(pipe.stopped ? "experiments.pipes.state_stopped" : "experiments.pipes.state_open"),
      })}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {/* The standing wave: its reach faint, its swing as a strobe shows it,
          dashed where the sound's column runs past the pipe's ends. */}
      <line x1={px(-mouth)} y1={VIEW.waveY} x2={px(top)} y2={VIEW.waveY} stroke="currentColor" strokeOpacity={0.4} />
      {mode !== null && (
        <>
          <path d={`${pathOf(envelope)} Z`} fill={colour} fillOpacity={0.15} />
          <path d={curve(-mouth, 0)} fill="none" stroke={colour} strokeWidth={1.5} strokeDasharray="3 2" />
          <path d={curve(0, pipe.length_m)} fill="none" stroke={colour} strokeWidth={2} />
          {!pipe.stopped && (
            <path d={curve(pipe.length_m, top)} fill="none" stroke={colour} strokeWidth={1.5} strokeDasharray="3 2" />
          )}
        </>
      )}
      <text
        x={(px(-mouth) + px(0)) / 2}
        y={VIEW.waveY + VIEW.amp + 12}
        fontSize={9}
        textAnchor="middle"
        className="fill-current"
      >
        M
      </text>
      {!pipe.stopped && (
        <text x={px(top) + 4} y={VIEW.waveY + VIEW.amp + 12} fontSize={9} textAnchor="end" className="fill-current">
          Δ
        </text>
      )}
      <line x1={px(-mouth)} y1={VIEW.waveY - 4} x2={px(-mouth)} y2={VIEW.waveY + 4} stroke="currentColor" />
      <line x1={px(top)} y1={VIEW.waveY - 4} x2={px(top)} y2={VIEW.waveY + 4} stroke="currentColor" />
      {/* The foot: wind from the bellows comes in at its toe. */}
      <path
        d={`M ${px(0)} ${VIEW.tubeTop + 4} L ${px(0) - VIEW.foot} ${mid - 3} L ${px(0) - VIEW.foot} ${mid + 3} L ${px(0)} ${VIEW.tubeBottom} Z`}
        className="fill-current"
        fillOpacity={0.15}
        stroke="currentColor"
      />
      <path
        d={`M ${px(0) - VIEW.foot - 12} ${mid} L ${px(0) - VIEW.foot - 2} ${mid} M ${px(0) - VIEW.foot - 6} ${mid - 3} L ${px(0) - VIEW.foot - 2} ${mid} L ${px(0) - VIEW.foot - 6} ${mid + 3}`}
        fill="none"
        stroke="currentColor"
      />
      {/* The body: its walls, the mouth a gap in the upper one, the upper lip's edge. */}
      <rect
        x={px(0)}
        y={VIEW.tubeTop}
        width={px(pipe.length_m) - px(0)}
        height={VIEW.tubeBottom - VIEW.tubeTop}
        className="fill-current"
        fillOpacity={0.06}
      />
      <line
        x1={px(0)}
        y1={VIEW.tubeBottom}
        x2={px(pipe.length_m)}
        y2={VIEW.tubeBottom}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <line
        x1={px(0) + cut}
        y1={VIEW.tubeTop}
        x2={px(pipe.length_m)}
        y2={VIEW.tubeTop}
        stroke="currentColor"
        strokeWidth={1.5}
      />
      <line x1={px(0)} y1={VIEW.tubeTop + 4} x2={px(0)} y2={VIEW.tubeBottom} stroke="currentColor" strokeWidth={1.5} />
      {/* The upper lip's sharp edge, and the jet from the flue swinging in
          and out across the mouth. */}
      <path
        d={`M ${px(0) + cut} ${VIEW.tubeTop} L ${px(0) + cut - 2} ${VIEW.tubeTop + 4} L ${px(0) + cut + 6} ${VIEW.tubeTop + 4} Z`}
        className="fill-current"
      />
      <path
        d={`M ${px(0)} ${VIEW.tubeTop + 2} Q ${px(0) + cut / 2} ${VIEW.tubeTop + 2 - jet / 2} ${px(0) + cut + 2} ${VIEW.tubeTop + 1 + jet}`}
        fill="none"
        stroke={hue(MOTION_HUE)}
        strokeWidth={2}
        strokeLinecap="round"
      />
      {pipe.stopped && (
        <rect
          x={px(pipe.length_m)}
          y={VIEW.tubeTop - 3}
          width={4}
          height={VIEW.tubeBottom - VIEW.tubeTop + 6}
          className="fill-current"
        />
      )}
      {/* The air: its parcels swing to and fro, bunching where it is compressed. */}
      {[VIEW.tubeTop + 7, VIEW.tubeBottom - 7].map((y) =>
        Array.from({ length: dots }, (_, i) => {
          const x = ((i + 0.5) / dots) * pipe.length_m;
          const moved = mode === null ? 0 : DOT_SWING * motionShare(pipe, mode, x) * swing;
          return (
            <circle key={`${y}-${i}`} cx={px(x) + moved} cy={y} r={1.6} className="fill-current" fillOpacity={0.7} />
          );
        }),
      )}
      {/* The ruler, in centimetres from the mouth. */}
      <line x1={px(0)} y1={VIEW.rulerY} x2={px(pipe.length_m)} y2={VIEW.rulerY} stroke="currentColor" />
      {Array.from({ length: Math.floor((pipe.length_m * 100) / ruler + 1e-9) + 1 }, (_, i) => i * ruler).map((cm) => (
        <g key={cm}>
          <line x1={px(cm / 100)} y1={VIEW.rulerY} x2={px(cm / 100)} y2={VIEW.rulerY + 4} stroke="currentColor" />
          <text x={px(cm / 100)} y={VIEW.rulerY + 13} fontSize={8} textAnchor="middle" className="fill-current">
            {cm}
          </text>
        </g>
      ))}
      <text x={VIEW.left - 4} y={VIEW.rulerY + 13} fontSize={8} textAnchor="end" className="fill-current">
        cm
      </text>
    </svg>
  );
}

/** The tone over the bellows' pressure, both logarithmic: each resonance's
 *  window a pale band, what the pipe sounds thick, the bellows a dot. */
function LadderView({ pipe, pressure }: { pipe: Pipe; pressure: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const plot = useId();
  const sampled = logPressures(CHART_POINTS).map((pa) => ({ pa, mode: speaking(pipe, pa) }));
  const highest = Math.max(3, ...sampled.map((s) => s.mode ?? 1));
  const lowHz = modeHz(pipe, 1) / 1.3;
  const highHz = modeHz(pipe, highest) * 1.3;
  const x = (pa: number) =>
    CHART.left + ((CHART.right - CHART.left) * Math.log(pa / LEAST_PA)) / Math.log(MOST_SLIDER_PA / LEAST_PA);
  const y = (hz: number) => CHART.base - ((CHART.base - CHART.top) * Math.log(hz / lowHz)) / Math.log(highHz / lowHz);
  const steps: string[] = [];
  let run: [number, number][] = [];
  for (const s of sampled) {
    if (s.mode === null) {
      if (run.length) steps.push(pathOf(run));
      run = [];
      continue;
    }
    const hz = modeHz(pipe, s.mode);
    if (run.length) run.push([x(s.pa), run[run.length - 1][1]]);
    run.push([x(s.pa), y(hz)]);
  }
  if (run.length) steps.push(pathOf(run));
  const now = speaking(pipe, pressure);
  const hzTicks = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].filter((hz) => hz >= lowHz && hz <= highHz);
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pipes.view_ladder")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={plot}>
          <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top} />
        </clipPath>
      </defs>
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[10, 100, 1000].map((pa) => (
        <text key={pa} x={x(pa)} y={CHART.base + 12} fontSize={8} textAnchor="middle" className="fill-current">
          {formatNumber(pa, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 25} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.pipes.ladder.pressure")}
      </text>
      {hzTicks.map((hz) => (
        <text key={hz} x={CHART.left - 4} y={y(hz) + 3} fontSize={8} textAnchor="end" className="fill-current">
          {formatNumber(hz, 0, locale)}
        </text>
      ))}
      <text x={CHART.left + 4} y={CHART.top + 8} fontSize={8} className="fill-current">
        Hz
      </text>
      <g clipPath={`url(#${plot})`}>
        {Array.from({ length: Math.min(MODES, highest) }, (_, i) => i + 1).map((n) => {
          const [from, to] = windowPa(pipe, n);
          return (
            <line
              key={n}
              x1={x(Math.max(LEAST_PA / 2, from))}
              y1={y(modeHz(pipe, n))}
              x2={x(Math.min(MOST_SLIDER_PA * 2, to))}
              y2={y(modeHz(pipe, n))}
              stroke={hue(n - 1)}
              strokeOpacity={0.3}
              strokeWidth={7}
              strokeLinecap="round"
            />
          );
        })}
        {steps.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" />
        ))}
        <line
          x1={x(pressure)}
          y1={CHART.top}
          x2={x(pressure)}
          y2={CHART.base}
          stroke="currentColor"
          strokeDasharray="2 3"
        />
        {now !== null && <circle cx={x(pressure)} cy={y(modeHz(pipe, now))} r={4} fill={hue(now - 1)} />}
      </g>
    </svg>
  );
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

function PipesBuild({ pipe, onChange }: { pipe: Pipe; onChange: (next: Pipe) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.pipes.change.${key}`);
  const [from, to] = windowPa(pipe, 1);
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={c("diameter")}
          unit="cm"
          value={pipe.diameter_m * 100}
          min={NARROWEST_M * 100}
          max={WIDEST_M * 100}
          step={0.1}
          digits={1}
          marks={[6]}
          hint={c("diameter_hint")}
          onChange={(v) => onChange({ ...pipe, diameter_m: v / 100 })}
        />
        <SliderField
          label={c("cut_up")}
          unit="%"
          value={pipe.cut_up * 100}
          min={LOWEST_CUT_UP * 100}
          max={HIGHEST_CUT_UP * 100}
          step={1}
          digits={0}
          marks={[CUT_UP * 100]}
          hint={c("cut_up_hint")}
          onChange={(v) => onChange({ ...pipe, cut_up: v / 100 })}
        />
        <SliderField
          label={c("air")}
          unit="°C"
          value={pipe.air_c}
          min={COLDEST_C}
          max={WARMEST_C}
          step={1}
          digits={0}
          marks={[20]}
          hint={c("air_hint")}
          onChange={(v) => onChange({ ...pipe, air_c: v })}
        />
      </div>
      <Figures
        tiles={[
          { key: "mouth", label: c("mouth_end"), value: mouthEndM(pipe) * 100, digits: 1, unit: "cm" },
          { key: "top", label: c("open_end"), value: openEndM(pipe) * 100, digits: 1, unit: "cm" },
          { key: "sound", label: c("sound"), value: soundMS(pipe.air_c), digits: 1, unit: "m/s" },
          { key: "from", label: c("from"), value: from, digits: 0, unit: "Pa" },
          { key: "to", label: c("to"), value: to, digits: 0, unit: "Pa" },
        ]}
      />
    </WidgetCard>
  );
}

function PipesModel() {
  const { t } = useTranslation();
  const m = (key: string) => t(`experiments.pipes.model.${key}`);
  const s = (key: string) => t(`experiments.pipes.symbols.${key}`);
  return (
    <>
      <p>{m("intro")}</p>
      <p>{m("open")}</p>
      <Equation
        tex={String.raw`f_n = n\,\frac{c}{2L'}, \qquad L' = l + M + \Delta`}
        reads={m("open_eq")}
        symbols={[
          { tex: "f_n", meaning: s("f_n"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "L'", meaning: s("L_prime"), unit: "m" },
          { tex: "l", meaning: s("l"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "m" },
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "m" },
        ]}
      />
      <p>{m("stopped")}</p>
      <Equation
        tex={String.raw`f_n = (2n - 1)\,\frac{c}{4L'}, \qquad L' = l + M`}
        reads={m("stopped_eq")}
        symbols={[
          { tex: "f_n", meaning: s("f_n"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "L'", meaning: s("L_prime"), unit: "m" },
        ]}
      />
      <p>{m("ends")}</p>
      <Equation
        tex={String.raw`\begin{gathered} \Delta = 0.6133\,r \\ M = \frac{0.6\,d^2}{\sqrt{w\,h}} \end{gathered}`}
        reads={m("ends_eq")}
        symbols={[
          { tex: String.raw`\Delta`, meaning: s("Delta"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "M", meaning: s("M"), unit: "m" },
          { tex: "d", meaning: s("d"), unit: "m" },
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{m("jet")}</p>
      <Equation
        tex={String.raw`U = \sqrt{\frac{2p}{\rho}}`}
        reads={m("jet_eq")}
        symbols={[
          { tex: "U", meaning: s("U"), unit: "m/s" },
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
        ]}
      />
      <p>{m("window")}</p>
      <Equation
        tex={String.raw`\frac{1}{4} \le N_n = \frac{h\,f_n}{U/2} \le \frac{3}{4}`}
        reads={m("window_eq")}
        symbols={[
          { tex: "N_n", meaning: s("N") },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "f_n", meaning: s("f_n"), unit: "Hz" },
          { tex: "U", meaning: s("U"), unit: "m/s" },
        ]}
      />
      <p>{m("jump")}</p>
      <Equation
        tex={String.raw`\begin{gathered} p_n^{\text{from}} = \frac{\rho}{2}\left(\frac{8\,h\,f_n}{3}\right)^2 \\ p_n^{\text{to}} = \frac{\rho}{2}\,(8\,h\,f_n)^2 = 9\,p_n^{\text{from}} \end{gathered}`}
        reads={m("jump_eq")}
        symbols={[
          { tex: String.raw`p_n^{\text{from}}`, meaning: s("p_from"), unit: "Pa" },
          { tex: String.raw`p_n^{\text{to}}`, meaning: s("p_to"), unit: "Pa" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "f_n", meaning: s("f_n"), unit: "Hz" },
        ]}
      />
    </>
  );
}

function PipesComputed() {
  const { t } = useTranslation();
  const locale = useLocale();
  const c = (key: string) => t(`experiments.pipes.computed.${key}`);
  const s = (key: string) => t(`experiments.pipes.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\begin{gathered} c = 331.3\ \tfrac{\text{m}}{\text{s}}\,\sqrt{1 + \frac{\theta}{273.15\ \text{°C}}} \\ \rho = \frac{p_0}{R\,(\theta + 273.15\ \text{K})} \end{gathered}`}
        reads={c("air")}
        symbols={[
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "°C" },
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "kg/m³" },
          { tex: "p_0", meaning: s("p0"), unit: "Pa" },
          { tex: "R", meaning: s("R"), unit: "J/(kg·K)" },
        ]}
      />
      <p>{c("rule")}</p>
      <Equation
        tex={String.raw`q = 69 + 12\,\log_2\frac{f}{440\ \text{Hz}}, \qquad c_q = 100\,\big(q - \operatorname{round}(q)\big)`}
        reads={c("note")}
        symbols={[
          { tex: "q", meaning: s("q") },
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: "c_q", meaning: s("cents"), unit: "Cent" },
        ]}
      />
      <p>{c("sound")}</p>
      <p>{t("experiments.pipes.computed.drawing", { seconds: formatNumber(1 / STROBE_HZ, 0, locale) })}</p>
      <p>{t("experiments.pipes.computed.left_out", { modes: MODES })}</p>
    </>
  );
}

/** The wavelengths on the cut-up over the bellows' pressure, both
 *  logarithmic: each of the first resonances a falling line, the window from a
 *  quarter to three quarters shaded, the stretch where each sounds thick. */
function WindowLines({ pipe }: { pipe: Pipe }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const plot = useId();
  const x = (pa: number) =>
    CHART.left + ((CHART.right - CHART.left) * Math.log(pa / LEAST_PA)) / Math.log(MOST_SLIDER_PA / LEAST_PA);
  const y = (n: number) =>
    CHART.base - ((CHART.base - CHART.top) * Math.log(n / TRICK_WAVES[0])) / Math.log(TRICK_WAVES[1] / TRICK_WAVES[0]);
  const sampled = logPressures(CHART_POINTS).map((pa) => ({ pa, mode: speaking(pipe, pa) }));
  return (
    <svg
      viewBox={`0 0 ${CHART.width} ${CHART.height}`}
      role="img"
      aria-label={t("experiments.pipes.view_trick")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={plot}>
          <rect x={CHART.left} y={CHART.top} width={CHART.right - CHART.left} height={CHART.base - CHART.top} />
        </clipPath>
      </defs>
      <rect
        x={CHART.left}
        y={y(0.75)}
        width={CHART.right - CHART.left}
        height={y(0.25) - y(0.75)}
        className="fill-current"
        fillOpacity={0.1}
      />
      <line x1={CHART.left} y1={CHART.base} x2={CHART.right} y2={CHART.base} stroke="currentColor" />
      <line x1={CHART.left} y1={CHART.top} x2={CHART.left} y2={CHART.base} stroke="currentColor" />
      {[10, 100, 1000].map((pa) => (
        <text key={pa} x={x(pa)} y={CHART.base + 12} fontSize={8} textAnchor="middle" className="fill-current">
          {formatNumber(pa, 0, locale)}
        </text>
      ))}
      <text x={CHART.right} y={CHART.base + 25} fontSize={8} textAnchor="end" className="fill-current">
        {t("experiments.pipes.trick.pressure")}
      </text>
      {[0.1, 0.25, 0.75, 2].map((n) => (
        <text key={n} x={CHART.left - 4} y={y(n) + 3} fontSize={8} textAnchor="end" className="fill-current">
          {formatNumber(n, n < 1 ? 2 : 0, locale)}
        </text>
      ))}
      <g clipPath={`url(#${plot})`}>
        {Array.from({ length: TRICK_MODES }, (_, i) => i + 1).map((n) => {
          const sounding = sampled.filter((s) => s.mode === n);
          return (
            <g key={n}>
              <line
                x1={x(LEAST_PA)}
                y1={y(waves(pipe, n, LEAST_PA))}
                x2={x(MOST_SLIDER_PA)}
                y2={y(waves(pipe, n, MOST_SLIDER_PA))}
                stroke={hue(n - 1)}
                strokeWidth={1}
              />
              {sounding.length > 1 && (
                <line
                  x1={x(sounding[0].pa)}
                  y1={y(waves(pipe, n, sounding[0].pa))}
                  x2={x(sounding[sounding.length - 1].pa)}
                  y2={y(waves(pipe, n, sounding[sounding.length - 1].pa))}
                  stroke={hue(n - 1)}
                  strokeWidth={3.5}
                />
              )}
            </g>
          );
        })}
      </g>
      {/* The resonances' harmonics as a key, low on the left where the lines
          leave the band. */}
      {Array.from({ length: TRICK_MODES }, (_, i) => i + 1).map((n) => (
        <text
          key={n}
          x={CHART.right - 8 - 14 * (TRICK_MODES - n)}
          y={CHART.top + 10}
          fontSize={9}
          textAnchor="middle"
          fontWeight={600}
          fill={hue(n - 1)}
        >
          {partial(pipe, n)}
        </text>
      ))}
    </svg>
  );
}

function PipesTrick({ pipe }: { pipe: Pipe | null }) {
  const { t } = useTranslation();
  return (
    <>
      <p>{t("experiments.pipes.sweet.trick")}</p>
      <p>{t("experiments.pipes.sweet.numbers")}</p>
      <p>{t("experiments.pipes.sweet.sources")}</p>
      {pipe && (
        <figure className="space-y-1">
          <WindowLines pipe={pipe} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.pipes.trick.caption")}
          </figcaption>
        </figure>
      )}
    </>
  );
}
