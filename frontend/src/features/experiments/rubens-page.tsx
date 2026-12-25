import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { useGlidingTones } from "./doppler-sound";
import { CHECKS } from "./checks/rubens";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld } from "./held";
import { useRunning } from "./play";
import { RunPauseButton, SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  GASES,
  LOWEST_FLOW,
  LOWEST_RATIO,
  START_HZ,
  TURN_RATIO,
  amplitudePa,
  burns,
  figures,
  flames,
  flow,
  holesM,
  modeHz,
  pressure,
  pressurePa,
  soundMS,
  wavenumber,
  type Gas,
  type Tube,
} from "./simulate/rubens";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** The loudspeaker's tone on its slider, Hz. */
const TONE_MIN = 50;
const TONE_MAX = 1000;
/** The wave the loudspeaker sends, Pa, on a logarithmic slider: from hardly a
 *  ripple in the flames to far past their turn. */
const DRIVE_MIN = 2;
const DRIVE_MAX = 300;
/** The tone the preview plays: the pipe's sixth. */
const PREVIEW_MODE = 6;
/** The strobe lamp's slip: the pressure drawn as a lamp this many hertz off the
 *  tone shows it. */
const STROBE_HZ = 0.5;
/** A tone found: the cap swings at least this share of its swing in tune. */
const FOUND = 0.5;
/** Places along the pipe the drawing reads. */
const POINTS = 161;
/** The drawing, in its own units: the pipe's length, its inside's height, a
 *  flame without sound, and the tallest flame the drawing makes room for. */
const PIPE_W = 800;
const PIPE_H = 70;
const FLAME_H = 80;
const ROOM = 1.8;
/** The resonance chart's points. */
const CHART_POINTS = 800;
/** The trick's chart: the swing, as a share of the gas pressure, up to this. */
const TRICK_MAX = 8;
const TRICK_POINTS = 400;
/** Flames in their own colours, the same in light and dark: a propane flame's
 *  yellow-orange and its brighter core. */
const FLAME_OUTER = "#f59e0b";
const FLAME_INNER = "#fde68a";
const BAND_HUE = 0;
const LINE_HUE = 3;
const CAP_HUE = 0;

/** How far the cap swings in tune, `P₀/sinh(bL)`: the drawing's scale for the
 *  sound inside the pipe, so the band fills the pipe at a tone of the pipe. */
function inTunePa(tube: Tube, hz: number): number {
  return tube.drive_pa / Math.sinh(-wavenumber(tube, hz)[1] * tube.length_m);
}

/** A tone of the pipe found: the cap swings at least half its swing in tune. */
const found = (tube: Tube, hz: number) => amplitudePa(tube, hz, tube.length_m) >= FOUND * inTunePa(tube, hz);

/**
 * Rubens' flame tube (`experiments.rubens`): a pipe of gas with a row of
 * flames, a loudspeaker at one end. From the browser port
 * (`simulate/rubens.ts`, held to the engine by `simulate.test.ts`): the sound
 * along the pipe and the flames it feeds, a closed form. No route.
 */
export function RubensPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.rubens as Tube | undefined) ?? null;
  const [built, setBuilt] = useState<Tube | null>(null);
  const tube = built ?? start;
  return (
    <ExhibitFrame
      exhibit="rubens"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rubens.at.pipe")}</p>
          <p>{t("experiments.rubens.at.tone")}</p>
        </>
      }
      whatHappens={<RubensModel />}
      computed={<RubensComputed />}
      sweetSpot={<RubensTrick />}
    >
      {defaults.isPending || !tube || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <RubensPlay tube={tube} start={start} onChange={setBuilt} />
          <RubensBuild tube={tube} onChange={setBuilt} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The pipe at its sixth tone, flames standing in waves, for the overview. */
export function RubensPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const tube = defaults.data?.rubens as Tube | undefined;
  if (!tube) return <PreviewPending />;
  return <RubensPlay tube={tube} start={tube} preview paused={paused} />;
}

/** A flame `h` drawing units tall at `x`, `w` wide at its foot: a teardrop. */
function flamePath(x: number, w: number, h: number): string {
  const half = w / 2;
  return (
    `M ${x - half} 0 C ${x - half} ${-0.35 * h} ${x - w / 6} ${-0.62 * h} ${x} ${-h} ` +
    `C ${x + w / 6} ${-0.62 * h} ${x + half} ${-0.35 * h} ${x + half} 0 Z`
  );
}

/** The loudspeaker, the pipe with its row of flames, and inside it the sound:
 *  its swing along the pipe, the pressure as a strobe shows it, and the gas
 *  pressure dashed. The strobe's phase turns here, so a frame redraws only
 *  the drawing, not the card's figures and chart. */
function PipeView({ tube, tone, running }: { tube: Tube; tone: number; running: boolean }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [phase, setPhase] = useState(0);
  useFrameLoop(running, (dt) => setPhase((p) => (p + 2 * Math.PI * STROBE_HZ * dt) % (2 * Math.PI)));
  const holes = useMemo(() => holesM(tube), [tube]);
  const row = useMemo(() => (burns(tube) ? flames(tube, tone) : null), [tube, tone]);
  const xs = useMemo(() => Array.from({ length: POINTS }, (_, k) => (tube.length_m * k) / (POINTS - 1)), [tube]);
  const sound = useMemo(() => xs.map((x) => pressure(tube, tone, x)), [tube, tone, xs]);
  const drawX = (x: number) => (x / tube.length_m) * PIPE_W;
  const middle = PIPE_H / 2;
  const reach = middle - 4;
  const scale = reach / inTunePa(tube, tone);
  const swings = sound.map(([re, im]) => scale * Math.hypot(re, im));
  const band = [
    ...xs.map((x, k) => `${drawX(x)},${middle - swings[k]}`),
    ...xs.map((x, k) => `${drawX(x)},${middle + swings[k]}`).reverse(),
  ].join(" ");
  const line = xs.map((x) => `${drawX(x)},${middle - scale * pressurePa(tube, tone, x, phase)}`).join(" ");
  const gas = scale * tube.gas_pa;
  const width = Math.min(16, (0.85 * PIPE_W) / holes.length);
  // A flame taller than the drawing has room for (a loud tone on a pipe
  // with hardly any losses) stands at its top rather than being cut off.
  const tall = (h: number) => FLAME_H * Math.min(h, ROOM);
  const top = -FLAME_H * ROOM - 8;
  return (
    <svg
      viewBox={`-70 ${top} ${PIPE_W + 90} ${PIPE_H + 36 - top}`}
      role="img"
      aria-label={t("experiments.rubens.view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {row &&
        holes.map((x, j) => (
          <g key={j}>
            <path d={flamePath(drawX(x), width, tall(row[j]))} fill={FLAME_OUTER} fillOpacity={0.9} />
            <path d={flamePath(drawX(x), width * 0.5, tall(row[j]) * 0.55)} fill={FLAME_INNER} />
          </g>
        ))}
      <rect x={-62} y={-6} width={52} height={PIPE_H + 12} rx={6} className="fill-current" opacity={0.45} />
      <path
        d={`M -10 ${middle - 22} L 0 ${middle - 30} L 0 ${middle + 30} L -10 ${middle + 22} Z`}
        fill="currentColor"
      />
      <rect x={0} y={0} width={PIPE_W} height={PIPE_H} fill="none" stroke="currentColor" strokeWidth={3} />
      {gas < reach &&
        [middle - gas, middle + gas].map((y) => (
          <line
            key={y}
            x1={0}
            y1={y}
            x2={PIPE_W}
            y2={y}
            stroke="currentColor"
            strokeDasharray="6 5"
            strokeWidth={1}
            opacity={0.6}
          />
        ))}
      <polygon points={band} fill={hue(BAND_HUE)} fillOpacity={0.25} stroke="none" />
      <polyline points={line} fill="none" stroke={hue(LINE_HUE)} strokeWidth={2.5} strokeLinejoin="round" />
      <rect x={PIPE_W} y={-4} width={8} height={PIPE_H + 8} className="fill-current" />
      {holes.map((x) => (
        <line key={x} x1={drawX(x)} y1={-2} x2={drawX(x)} y2={2} stroke="currentColor" strokeWidth={2} />
      ))}
      <text x={-64} y={PIPE_H + 26} fontSize={20} textAnchor="start" className="fill-current text-secondary">
        {`${formatNumber(tone, 0, locale)} Hz`}
      </text>
      <text x={PIPE_W} y={PIPE_H + 26} fontSize={20} textAnchor="end" className="fill-current text-secondary">
        {`${formatNumber(tube.length_m, 2, locale)} m`}
      </text>
    </svg>
  );
}

function RubensPlay({
  tube,
  start,
  onChange,
  preview = false,
  paused = false,
}: { tube: Tube; start: Tube; onChange?: (next: Tube) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [tone, setTone] = useState(() => (preview ? modeHz(tube, PREVIEW_MODE) : START_HZ));
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const held = useHeld();
  const { running, setRunning } = useRunning({ preview, paused });

  const tune = (hz: number) => {
    const next = Math.min(TONE_MAX, Math.max(TONE_MIN, hz));
    setTone(next);
    if (found(tube, next)) held.show();
  };

  // A check case's "Set it up": the page's pipe with the case's gas, the
  // loudspeaker's wave and its tone.
  useCheckSetting("rubens", (setting) => {
    if (preview) return false;
    const gas = GASES.find((g) => g === setting.gas) ?? start.gas;
    onChange?.({ ...start, gas, drive_pa: settingNumber(setting, "drive_pa", start.drive_pa) });
    setTone(settingNumber(setting, "tone_hz", tone));
    setRunning(true);
    return true;
  });

  const tones = useGlidingTones(soundOn && !preview, [{ hz: tone, level: 1 }], volume / 100);
  const shown = useMemo(() => figures(tube, tone), [tube, tone]);
  const marks = useMemo(() => {
    const out: number[] = [];
    for (let n = 1; modeHz(tube, n) <= TONE_MAX; n++) if (modeHz(tube, n) >= TONE_MIN) out.push(modeHz(tube, n));
    return out;
  }, [tube]);
  const rows = useMemo(() => {
    if (preview) return [];
    const grid = [
      ...Array.from({ length: CHART_POINTS + 1 }, (_, k) => TONE_MIN + ((TONE_MAX - TONE_MIN) * k) / CHART_POINTS),
      ...marks,
    ].sort((a, b) => a - b);
    return grid.map((hz) => ({ hz, cap: amplitudePa(tube, hz, tube.length_m) }));
  }, [tube, marks, preview]);

  const view = <PipeView tube={tube} tone={tone} running={running} />;
  if (preview) return view;

  const burning = burns(tube);
  const verdict = !burning
    ? t("experiments.rubens.play.no_flames")
    : shown.tall_at_nodes
      ? t("experiments.rubens.play.verdict.nodes")
      : t("experiments.rubens.play.verdict.antinodes");
  return (
    <WidgetCard
      title={t("experiments.rubens.play.title")}
      hint={t("experiments.rubens.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.rubens.play.caption")}
            </figcaption>
          </figure>
          {!burning && (
            <p className="text-sm font-medium text-primary" role="status">
              {t("experiments.rubens.play.no_flames")}
            </p>
          )}
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.rubens.play.tone")}
            unit="Hz"
            value={tone}
            min={TONE_MIN}
            max={TONE_MAX}
            step={0.5}
            digits={1}
            marks={marks}
            hint={t("experiments.rubens.play.tone_hint")}
            onChange={tune}
          />
          <SliderField
            label={t("experiments.rubens.play.drive")}
            unit="Pa"
            value={tube.drive_pa}
            min={DRIVE_MIN}
            max={DRIVE_MAX}
            step={0.1}
            digits={1}
            log
            hint={t("experiments.rubens.play.drive_hint")}
            onChange={(v) => onChange?.({ ...tube, drive_pa: Math.min(2000, Math.max(0.1, v)) })}
          />
          <ToggleGroup
            label={t("experiments.rubens.play.gas")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={tube.gas}
            onChange={(v: Gas) => onChange?.({ ...tube, gas: v })}
            options={GASES.map((g) => ({ value: g, label: t(`experiments.rubens.play.gases.${g}`) }))}
          />
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={tones.available}
            hint={t("experiments.rubens.play.sound_hint")}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.rubens.play.volume")}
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
              {
                key: "nearest",
                label: t("experiments.rubens.play.nearest", { n: shown.nearest }),
                value: shown.nearest_hz,
                digits: 1,
                unit: "Hz",
              },
              {
                key: "half",
                label: t("experiments.rubens.play.half_wave"),
                value: shown.half_wave_m * 100,
                digits: 1,
                unit: "cm",
              },
              { key: "cap", label: t("experiments.rubens.play.cap"), value: shown.end_pa, digits: 0, unit: "Pa" },
              { key: "level", label: t("experiments.rubens.play.level"), value: shown.end_db, digits: 0, unit: "dB" },
              {
                key: "speed",
                label: t("experiments.rubens.play.speed"),
                value: soundMS(tube),
                digits: 2,
                unit: "m/s",
              },
            ]}
          />
        </div>
      </div>
      <HeldAnswer held={held}>
        {burning && (
          <>
            <p className="text-sm font-medium text-primary" role="status">
              {verdict}
            </p>
            <Figures
              tiles={[
                {
                  key: "tallest",
                  label: t("experiments.rubens.play.tallest"),
                  value: (shown.tallest ?? 0) * 100,
                  digits: 1,
                  unit: "%",
                },
                {
                  key: "shortest",
                  label: t("experiments.rubens.play.shortest"),
                  value: (shown.shortest ?? 0) * 100,
                  digits: 1,
                  unit: "%",
                },
                { key: "tall", label: t("experiments.rubens.play.tall"), value: shown.tall, digits: 0 },
              ]}
            />
          </>
        )}
        <figure className="space-y-1">
          <SeriesChart
            rows={rows}
            series={[{ key: "cap", label: t("experiments.rubens.chart.cap"), color: hue(CAP_HUE) }]}
            axes={[
              {
                id: "y",
                title: `${t("experiments.rubens.chart.cap")} (Pa)`,
                format: (v) => formatNumber(v, 0, locale),
                includeZero: true,
              },
            ]}
            x={{
              key: "hz",
              title: `${t("experiments.rubens.chart.tone")} (Hz)`,
              format: (v) => formatNumber(v, 0, locale),
            }}
            references={[{ axis: "x", value: tone }]}
          />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.rubens.chart.caption")}
          </figcaption>
        </figure>
      </HeldAnswer>
    </WidgetCard>
  );
}

function RubensBuild({ tube, onChange }: { tube: Tube; onChange: (next: Tube) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rubens.change.${key}`);
  const nearly = (2 * soundMS(tube) * tube.drive_pa) / (tube.damping_per_s * tube.length_m);
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <SliderField
          label={c("length")}
          unit="m"
          value={tube.length_m}
          min={0.5}
          max={5}
          step={0.05}
          digits={2}
          hint={c("length_hint")}
          onChange={(v) => onChange({ ...tube, length_m: Math.min(5, Math.max(0.5, v)) })}
        />
        <SliderField
          label={c("damping")}
          unit="1/s"
          value={tube.damping_per_s}
          min={5}
          max={200}
          step={1}
          digits={0}
          log
          hint={c("damping_hint")}
          onChange={(v) => onChange({ ...tube, damping_per_s: Math.min(400, Math.max(1, v)) })}
        />
        <SliderField
          label={c("gas_pa")}
          unit="Pa"
          value={tube.gas_pa}
          min={20}
          max={1000}
          step={1}
          digits={0}
          log
          hint={c("gas_pa_hint")}
          onChange={(v) => onChange({ ...tube, gas_pa: Math.min(5000, Math.max(10, v)) })}
        />
      </div>
      <Figures
        tiles={[
          { key: "f1", label: c("f1"), value: modeHz(tube, 1), digits: 1, unit: "Hz" },
          { key: "in_tune", label: c("in_tune"), value: nearly, digits: 0, unit: "Pa" },
          { key: "turn", label: c("turn"), value: TURN_RATIO * tube.gas_pa, digits: 0, unit: "Pa" },
        ]}
      />
    </WidgetCard>
  );
}

function RubensModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.rubens.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.rubens.model.intro")}</p>
      <Equation
        tex={String.raw`f_n = \frac{n\,c}{2L}, \qquad \lambda_n = \frac{2L}{n}, \qquad n = 1, 2, 3, \ldots`}
        reads={t("experiments.rubens.model.tones")}
        symbols={[
          { tex: "f_n", meaning: s("fn"), unit: "Hz" },
          { tex: "n", meaning: s("n") },
          { tex: "c", meaning: s("c"), unit: "m/s" },
          { tex: "L", meaning: s("l"), unit: "m" },
          { tex: String.raw`\lambda_n`, meaning: s("lambda"), unit: "m" },
        ]}
      />
      <p>{t("experiments.rubens.model.speeds")}</p>
      <Equation
        tex={String.raw`\hat p(x) = -i\,P_0\,\frac{\cos\big(k\,(L - x)\big)}{\sin(kL)}, \qquad k = \frac{\omega}{c}\sqrt{1 - \frac{i\gamma}{\omega}}`}
        reads={t("experiments.rubens.model.sound")}
        symbols={[
          { tex: String.raw`\hat p(x)`, meaning: s("p_hat"), unit: "Pa" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "P_0", meaning: s("p0"), unit: "Pa" },
          { tex: "k", meaning: s("k"), unit: "1/m" },
          { tex: String.raw`\omega = 2\pi f`, meaning: s("omega"), unit: "1/s" },
          { tex: String.raw`\gamma`, meaning: s("gamma"), unit: "1/s" },
        ]}
      />
      <p>{t("experiments.rubens.model.flames_intro")}</p>
      <Equation
        tex={String.raw`\frac{h}{h_0} = \frac{\bar Q}{Q_0} = \Big\langle \sqrt{\max\big(0,\ 1 + r\sin\theta\big)} \Big\rangle_\theta, \qquad r = \frac{|\hat p(x)|}{p_g}`}
        reads={t("experiments.rubens.model.flames")}
        symbols={[
          { tex: String.raw`h, h_0`, meaning: s("h"), unit: "m" },
          { tex: String.raw`\bar Q, Q_0`, meaning: s("q"), unit: "m³/s" },
          { tex: "r", meaning: s("r") },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: "p_g", meaning: s("pg"), unit: "Pa" },
        ]}
      />
    </>
  );
}

function RubensTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const grid = [
      ...Array.from({ length: TRICK_POINTS + 1 }, (_, k) => (TRICK_MAX * k) / TRICK_POINTS),
      1,
      LOWEST_RATIO,
      TURN_RATIO,
    ].sort((a, b) => a - b);
    return grid.map((r) => ({ r, flame: flow(r) * 100 }));
  }, []);
  return (
    <>
      <p>{t("experiments.rubens.sweet.trick")}</p>
      <p>{t("experiments.rubens.sweet.numbers")}</p>
      <p>{t("experiments.rubens.sweet.turn")}</p>
      <p>{t("experiments.rubens.sweet.sources")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={[{ key: "flame", label: t("experiments.rubens.trick.flame"), color: hue(BAND_HUE) }]}
          axes={[
            {
              id: "y",
              title: `${t("experiments.rubens.trick.flame")} (%)`,
              format: (v) => formatNumber(v, 0, locale),
            },
          ]}
          x={{
            key: "r",
            title: t("experiments.rubens.trick.ratio"),
            format: (v) => formatNumber(v, 1, locale),
          }}
          references={[
            { axis: "y", value: 100 },
            {
              axis: "x",
              value: LOWEST_RATIO,
              label: `${formatNumber(LOWEST_RATIO, 2, locale)}: ${formatNumber(LOWEST_FLOW * 100, 1, locale)} %`,
            },
            { axis: "x", value: TURN_RATIO, label: formatNumber(TURN_RATIO, 2, locale) },
          ]}
        />
        <figcaption className="text-center text-caption text-muted">{t("experiments.rubens.trick.caption")}</figcaption>
      </figure>
    </>
  );
}

function RubensComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.rubens.computed.${key}`);
  const s = (key: string) => t(`experiments.rubens.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\frac{\partial^2 p}{\partial t^2} + \gamma\,\frac{\partial p}{\partial t} = c^2\,\frac{\partial^2 p}{\partial x^2}, \qquad \frac{\partial \hat p}{\partial x}(0) = -ik\,P_0, \qquad \frac{\partial p}{\partial x}(L) = 0`}
        reads={c("wave")}
        symbols={[
          { tex: "p", meaning: s("p"), unit: "Pa" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\Big\langle \sqrt{\max(0,\ 1 + r\sin\theta)} \Big\rangle_\theta = \begin{cases} \dfrac{2}{\pi}\sqrt{1 + r}\;E(m), & r \le 1,\quad m = \dfrac{2r}{1 + r}, \\[2ex] \dfrac{2}{\pi}\sqrt{2r}\,\big(E(q) - (1 - q)\,K(q)\big), & r > 1,\quad q = \dfrac{1 + r}{2r} \end{cases}`}
        reads={c("average")}
        symbols={[
          { tex: String.raw`K, E`, meaning: s("ke") },
          { tex: String.raw`m, q`, meaning: s("m") },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
