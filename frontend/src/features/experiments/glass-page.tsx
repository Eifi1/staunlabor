import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { RunPauseButton, Switch, holdTouch, svgPoint, useFrameLoop } from "@eifi1/ui-kit";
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
import { SoundSwitch } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { THINNEST, figures, nodesRad, swing, toneHz, type Glass } from "./simulate/glass";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

/** The answer comes out once the reader has rubbed the glass nearly empty and
 *  nearly full: the museum's question is which of the two sings higher. */
const LOW_FILL = 0.2;
const HIGH_FILL = 0.8;
/** The drawing from above, in its own units: the rim's radius, not to scale,
 *  and how far its swing is drawn, as a share of that radius (a real rim
 *  swings some micrometres). */
const RIM = 60;
const WIDEN = 0.12;
const RIM_POINTS = 144;
/** The swing drawn slowed down to this many times a second, as a strobe lamp
 *  a little off the tone shows it; the finger goes round this many times a
 *  second, the pattern with it. */
const STROBE_HZ = 1.2;
const FINGER_HZ = 0.35;
/** How fast the drawn swing grows when the finger rubs and dies when it lifts,
 *  s: the drawing's, not computed. */
const RISE_S = 0.35;
const FALL_S = 1.2;
/** The side view, in millimetres: a stem this long under the bowl, a table
 *  under its foot. True to scale. */
const STEM_MM = 50;
const TABLE_Y = 222;
/** The preview pours and empties the glass once in this many seconds. */
const PREVIEW_POUR_S = 10;
/** The chart's points, a hundredth of the bowl's height apart. */
const CHART_POINTS = 100;
/** Half full, the share of the full glass's added term: (1/2)⁴. */
const HALF_SHARE = 0.5 ** 4;
const WATER_HUE = 0;
const RIM_HUE = 3;
const TONE_HUE = 0;
const SHARE_HUE = 3;

/** The engine's bounds, kept as the reader moves one slider: a wall at most an
 *  eighth of the rim's radius, a bowl at least as tall as that radius. */
function fitted(next: Glass): Glass {
  return {
    ...next,
    wall_m: Math.min(next.wall_m, THINNEST * next.radius_m),
    height_m: Math.max(next.height_m, next.radius_m),
  };
}

/**
 * The singing glass (`experiments.glass`): a wine glass rubbed on its rim,
 * water poured in. From the browser port (`simulate/glass.ts`, held to the
 * engine by `simulate.test.ts`): the tone, a closed form. No route.
 */
export function GlassPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.glass as Glass | undefined) ?? null;
  const [built, setBuilt] = useState<Glass | null>(null);
  const glass = built ?? start;
  return (
    <ExhibitFrame
      exhibit="glass"
      atTheExhibit={
        <>
          <p>{t("experiments.glass.at.table")}</p>
          <p>{t("experiments.glass.at.rub")}</p>
        </>
      }
      whatHappens={<GlassModel />}
      computed={<GlassComputed />}
      sweetSpot={<GlassTrick />}
    >
      {defaults.isPending || !glass || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <GlassPlay glass={glass} start={start} onChange={(next) => setBuilt(fitted(next))} />
          <GlassBuild glass={glass} onChange={(next) => setBuilt(fitted(next))} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The glass being filled and emptied while the finger goes round, for the overview. */
export function GlassPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const glass = defaults.data?.glass as Glass | undefined;
  if (!glass) return <PreviewPending />;
  return <GlassPlay glass={glass} start={glass} preview paused={paused} />;
}

/** The glass from the side, true to scale: its bowl, stem and foot, the water
 *  in it and, given `onPour`, a grip on the water's surface to drag it up and
 *  down. */
function SideView({ glass, fill, onPour }: { glass: Glass; fill: number; onPour?: (fill: number) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const svg = useRef<SVGSVGElement>(null);
  const held = useRef(false);
  const r = glass.radius_m * 1000;
  const h = glass.height_m * 1000;
  const bottom = TABLE_Y - STEM_MM;
  const rim = bottom - h;
  // The drawing starts a little above the rim, so a short glass is not drawn
  // under an empty sky; the scale stays a millimetre a unit.
  const top = rim - 16;
  const round = Math.min(0.8 * r, 0.6 * h);
  const bowl = `M ${-r} ${rim} L ${-r} ${bottom - round} A ${r} ${round} 0 0 0 ${r} ${bottom - round} L ${r} ${rim}`;
  const surface = bottom - fill * h;
  const foot = Math.max(25, 0.8 * r);
  const clip = useId();
  const pour = (e: PointerEvent<SVGElement>) => {
    const p = svg.current ? svgPoint(svg.current, e.clientX, e.clientY) : null;
    if (p && onPour) onPour(Math.min(1, Math.max(0, (bottom - p[1]) / h)));
  };
  return (
    <svg
      ref={svg}
      viewBox={`-75 ${top} 150 ${TABLE_Y + 8 - top}`}
      role={onPour ? "group" : "img"}
      aria-label={t("experiments.glass.view_side")}
      className={`${VIEW_FRAME} ${STAGE.wide} ${onPour ? "select-none" : ""}`}
      onPointerMove={(e) => {
        if (held.current) pour(e);
      }}
      onPointerUp={() => {
        held.current = false;
      }}
      onPointerCancel={() => {
        held.current = false;
      }}
    >
      <defs>
        <clipPath id={clip}>
          <path d={`${bowl} Z`} />
        </clipPath>
      </defs>
      <line x1={-75} y1={TABLE_Y} x2={75} y2={TABLE_Y} stroke="currentColor" strokeWidth={1.5} />
      <path
        d={`M ${-foot} ${TABLE_Y} Q 0 ${TABLE_Y - 9} ${foot} ${TABLE_Y} Z`}
        className="fill-current"
        fillOpacity={0.3}
      />
      <rect x={-2.5} y={bottom} width={5} height={STEM_MM - 4} className="fill-current" fillOpacity={0.3} />
      {fill > 0 && (
        <rect
          x={-r}
          y={surface}
          width={2 * r}
          height={bottom - surface + 1}
          fill={hue(WATER_HUE)}
          fillOpacity={0.35}
          clipPath={`url(#${clip})`}
        />
      )}
      <path d={bowl} fill="none" stroke="currentColor" strokeWidth={glass.wall_m * 1000} />
      <g
        ref={onPour ? holdTouch : undefined}
        className={onPour ? "cursor-ns-resize" : undefined}
        onPointerDown={(e) => {
          if (!onPour) return;
          svg.current?.setPointerCapture?.(e.pointerId);
          held.current = true;
          pour(e);
        }}
      >
        <line
          x1={-r}
          y1={surface}
          x2={r + 10}
          y2={surface}
          stroke={hue(WATER_HUE)}
          strokeWidth={1.5}
          strokeDasharray={fill > 0 ? undefined : "3 3"}
        />
        {onPour && <circle cx={r + 14} cy={surface} r={5} fill={hue(WATER_HUE)} />}
        {/* A larger target than the grip, for a finger. */}
        {onPour && <rect x={-r} y={surface - 12} width={2 * r + 34} height={24} fill="transparent" />}
      </g>
      <text x={-72} y={top + 10} fontSize={8} className="fill-current text-secondary">
        {`h = ${formatNumber(fill * glass.height_m * 100, 1, locale)} cm`}
      </text>
    </svg>
  );
}

/** The rim from above, not to scale: at rest dashed, swinging in its four
 *  lobes (widened, slowed down), the finger and the four still places with
 *  it, and on the water the ripples where the rim swings. The drawing's own
 *  clock turns here, so a frame redraws only this view. */
function TopView({
  fill,
  rubbing,
  running,
  preview,
}: {
  fill: number;
  rubbing: boolean;
  running: boolean;
  preview: boolean;
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const water = useId();
  const [state, setState] = useState(() => ({ phase: 0, finger: -Math.PI / 2, amp: preview ? 1 : 0 }));
  useFrameLoop(running, (dt) =>
    setState((s) => {
      const target = rubbing ? 1 : 0;
      const pace = rubbing ? RISE_S : FALL_S;
      return {
        phase: (s.phase + 2 * Math.PI * STROBE_HZ * dt) % (2 * Math.PI),
        finger: rubbing ? (s.finger + 2 * Math.PI * FINGER_HZ * dt) % (2 * Math.PI) : s.finger,
        amp: target + (s.amp - target) * Math.exp(-dt / pace),
      };
    }),
  );
  const { phase, finger, amp } = state;
  const breath = amp * Math.cos(phase);
  const outline = Array.from({ length: RIM_POINTS }, (_, k) => {
    const a = (2 * Math.PI * k) / RIM_POINTS;
    const radius = RIM * (1 + WIDEN * breath * swing(a, finger));
    return `${radius * Math.cos(a)},${radius * Math.sin(a)}`;
  }).join(" ");
  // The ripples: where the wall swings, the stronger the higher the water
  // stands, the wall's swing growing towards the rim.
  const ripple = amp * fill * fill;
  const drift = phase / (2 * Math.PI);
  const loud = nodesRad(finger).map((node) => node + Math.PI / 4);
  return (
    <svg
      viewBox="-80 -80 160 160"
      role="img"
      aria-label={t("experiments.glass.view_top")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      <defs>
        <clipPath id={water}>
          <circle r={RIM - 2} />
        </clipPath>
      </defs>
      {fill > 0 && <circle r={RIM - 2} fill={hue(WATER_HUE)} fillOpacity={0.2 + 0.2 * fill} />}
      {ripple > 0.02 && (
        <g clipPath={`url(#${water})`} fill="none" stroke={hue(WATER_HUE)} strokeWidth={1.5}>
          {loud.flatMap((a) =>
            [0, 1, 2].map((j) => {
              const reach = 6 + 9 * ((j + drift) % 3);
              return (
                <circle
                  key={`${a}-${j}`}
                  cx={RIM * Math.cos(a)}
                  cy={RIM * Math.sin(a)}
                  r={reach}
                  strokeOpacity={Math.min(1, ripple) * (1 - reach / 34)}
                />
              );
            }),
          )}
        </g>
      )}
      <circle r={RIM} fill="none" stroke="currentColor" strokeDasharray="3 4" strokeWidth={1} />
      <polygon points={outline} fill="none" stroke={hue(RIM_HUE)} strokeWidth={3} strokeLinejoin="round" />
      {nodesRad(finger).map((a) => (
        <line
          key={a}
          x1={(RIM - 7) * Math.cos(a)}
          y1={(RIM - 7) * Math.sin(a)}
          x2={(RIM + 7) * Math.cos(a)}
          y2={(RIM + 7) * Math.sin(a)}
          stroke="currentColor"
          strokeWidth={2}
        />
      ))}
      {rubbing && (
        <circle
          cx={(RIM + 9) * Math.cos(finger)}
          cy={(RIM + 9) * Math.sin(finger)}
          r={6}
          className="fill-current text-brand"
        />
      )}
    </svg>
  );
}

function GlassPlay({
  glass,
  start,
  onChange,
  preview = false,
  paused = false,
}: { glass: Glass; start: Glass; onChange?: (next: Glass) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const [fill, setFill] = useState(0);
  const [rubbing, setRubbing] = useState(preview);
  const [soundOn, setSound] = useState(false);
  const [volume, setVolume] = useState(50);
  const [clock, setClock] = useState(0);
  const held = useHeld();
  const heard = useRef({ low: false, high: false });
  const { running, setRunning } = useRunning({ preview, paused });

  // The preview pours and empties the glass, the finger always on the rim.
  useFrameLoop(preview && running, (dt) => setClock((c) => (c + dt) % PREVIEW_POUR_S));
  const level = preview ? 0.5 - 0.5 * Math.cos((2 * Math.PI * clock) / PREVIEW_POUR_S) : fill;

  /** Notes a level heard: once nearly empty and nearly full, the answer is out. */
  const hear = (at: number, on: boolean) => {
    if (!on) return;
    if (at <= LOW_FILL) heard.current.low = true;
    if (at >= HIGH_FILL) heard.current.high = true;
    if (heard.current.low && heard.current.high) held.show();
  };
  const pour = (next: number) => {
    const at = Math.min(1, Math.max(0, next));
    setFill(at);
    hear(at, rubbing);
  };
  const rub = (on: boolean) => {
    setRubbing(on);
    if (on) setRunning(true);
    hear(fill, on);
  };

  // A check case's "Set it up": the page's glass with the case's liquid,
  // filled as the case says, the finger on the rim.
  useCheckSetting("glass", (setting) => {
    if (preview) return false;
    onChange?.({ ...start, liquid_kg_m3: settingNumber(setting, "liquid_kg_m3", start.liquid_kg_m3) });
    setFill(Math.min(1, Math.max(0, settingNumber(setting, "fill", fill))));
    setRubbing(true);
    setRunning(true);
    return true;
  });

  const shown = useMemo(() => figures(glass, level), [glass, level]);
  const tones = useGlidingTones(soundOn && !preview, [{ hz: shown.tone_hz, level: rubbing ? 1 : 0 }], volume / 100);
  const rows = useMemo(() => {
    if (preview) return [];
    const grid = [...Array.from({ length: CHART_POINTS + 1 }, (_, k) => k / CHART_POINTS), fill].sort((a, b) => a - b);
    return grid.map((x) => ({ fill: x * 100, tone: toneHz(glass, x) }));
  }, [glass, fill, preview]);

  const views = (
    <div className="view-group mx-auto grid w-full max-w-[18rem] grid-cols-1 gap-4 sm:max-w-none sm:grid-cols-2">
      <SideView glass={glass} fill={level} onPour={preview ? undefined : pour} />
      <TopView fill={level} rubbing={rubbing} running={running} preview={preview} />
    </div>
  );
  if (preview) return views;

  return (
    <WidgetCard
      title={t("experiments.glass.play.title")}
      hint={t("experiments.glass.play.hint")}
      actions={<RunPauseButton running={running} onRunningChange={setRunning} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-1">
            {views}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.glass.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.glass.play.fill")}
            unit="%"
            value={fill * 100}
            min={0}
            max={100}
            step={1}
            digits={0}
            hint={t("experiments.glass.play.fill_hint")}
            onChange={(v) => pour(v / 100)}
          />
          <Switch
            label={t("experiments.glass.play.rub")}
            description={t("experiments.glass.play.rub_hint")}
            checked={rubbing}
            onCheckedChange={rub}
          />
          <SoundSwitch
            checked={soundOn}
            onChange={setSound}
            available={tones.available}
            hint={t("experiments.glass.play.sound_hint")}
          />
          {soundOn && (
            <SliderField
              label={t("experiments.glass.play.volume")}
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
              { key: "tone", label: t("experiments.glass.play.tone"), value: shown.tone_hz, digits: 1, unit: "Hz" },
              { key: "empty", label: t("experiments.glass.play.empty"), value: shown.empty_hz, digits: 1, unit: "Hz" },
              {
                key: "level",
                label: t("experiments.glass.play.level"),
                value: fill * glass.height_m * 100,
                digits: 1,
                unit: "cm",
              },
            ]}
          />
        </div>
      </div>
      <HeldAnswer held={held}>
        <p className="text-sm font-medium text-primary" role="status">
          {t("experiments.glass.play.verdict", {
            full: formatNumber(shown.full_hz, 0, locale),
            empty: formatNumber(shown.empty_hz, 0, locale),
            cents: formatNumber(shown.full_cents, 0, locale),
          })}
        </p>
        <Figures
          tiles={[
            { key: "cents", label: t("experiments.glass.play.cents"), value: shown.cents, digits: 0, unit: "Cent" },
            { key: "half", label: t("experiments.glass.play.half"), value: shown.half_hz, digits: 1, unit: "Hz" },
            { key: "full", label: t("experiments.glass.play.full"), value: shown.full_hz, digits: 1, unit: "Hz" },
          ]}
        />
        <figure className="space-y-1">
          <SeriesChart
            rows={rows}
            series={[{ key: "tone", label: t("experiments.glass.chart.tone"), color: hue(TONE_HUE) }]}
            axes={[
              {
                id: "y",
                title: `${t("experiments.glass.chart.tone")} (Hz)`,
                format: (v) => formatNumber(v, 0, locale),
                includeZero: true,
              },
            ]}
            x={{
              key: "fill",
              title: `${t("experiments.glass.chart.fill")} (%)`,
              format: (v) => formatNumber(v, 0, locale),
            }}
            references={[{ axis: "x", value: fill * 100 }]}
            markers={[{ x: fill * 100, y: shown.tone_hz, label: t("experiments.glass.chart.here") }]}
          />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.glass.chart.caption")}
          </figcaption>
        </figure>
      </HeldAnswer>
    </WidgetCard>
  );
}

function GlassBuild({ glass, onChange }: { glass: Glass; onChange: (next: Glass) => void }) {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.glass.change.${key}`);
  const shown = figures(glass, 1);
  return (
    <WidgetCard title={c("title")} hint={c("hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={c("radius")}
          unit="cm"
          value={glass.radius_m * 100}
          min={2}
          max={6}
          step={0.1}
          digits={1}
          hint={c("radius_hint")}
          onChange={(v) => onChange({ ...glass, radius_m: Math.min(0.06, Math.max(0.02, v / 100)) })}
        />
        <SliderField
          label={c("wall")}
          unit="mm"
          value={glass.wall_m * 1000}
          min={0.5}
          max={4}
          step={0.1}
          digits={1}
          hint={c("wall_hint")}
          onChange={(v) => onChange({ ...glass, wall_m: Math.min(0.004, Math.max(0.0005, v / 1000)) })}
        />
        <SliderField
          label={c("height")}
          unit="cm"
          value={glass.height_m * 100}
          min={4}
          max={16}
          step={0.5}
          digits={1}
          hint={c("height_hint")}
          onChange={(v) => onChange({ ...glass, height_m: Math.min(0.16, Math.max(0.04, v / 100)) })}
        />
        <SliderField
          label={c("liquid")}
          unit="kg/m³"
          value={glass.liquid_kg_m3}
          min={600}
          max={1600}
          step={10}
          digits={0}
          marks={[790, 1000]}
          hint={c("liquid_hint")}
          onChange={(v) => onChange({ ...glass, liquid_kg_m3: Math.min(1600, Math.max(600, v)) })}
        />
      </div>
      <Figures
        tiles={[
          { key: "ring", label: c("ring"), value: shown.ring_hz, digits: 1, unit: "Hz" },
          { key: "empty", label: c("empty"), value: shown.empty_hz, digits: 1, unit: "Hz" },
          { key: "full", label: c("full"), value: shown.full_hz, digits: 1, unit: "Hz" },
          { key: "full_cents", label: c("full_cents"), value: shown.full_cents, digits: 0, unit: "Cent" },
        ]}
      />
    </WidgetCard>
  );
}

function GlassModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.glass.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.glass.model.intro")}</p>
      <Equation
        tex={String.raw`\omega_n = \frac{n\,(n^2 - 1)}{\sqrt{n^2 + 1}}\,\sqrt{\frac{E\,I}{\rho_g A\,R^4}}, \qquad \frac{I}{A} = \frac{a^2}{12}, \qquad n = 2:\ \frac{6}{\sqrt 5}`}
        reads={t("experiments.glass.model.ring")}
        symbols={[
          { tex: String.raw`\omega_n = 2\pi f`, meaning: s("omega"), unit: "1/s" },
          { tex: "n", meaning: s("n") },
          { tex: "E", meaning: s("e"), unit: "Pa" },
          { tex: "I", meaning: s("i"), unit: "m⁴" },
          { tex: "A", meaning: s("a_cross"), unit: "m²" },
          { tex: String.raw`\rho_g`, meaning: s("rho_g"), unit: "kg/m³" },
          { tex: "R", meaning: s("r"), unit: "m" },
          { tex: "a", meaning: s("a"), unit: "m" },
        ]}
      />
      <p>{t("experiments.glass.model.shell")}</p>
      <Equation
        tex={String.raw`f_0 = \frac{1}{2\pi}\sqrt{\frac{3E}{5\rho_g}}\;\frac{a}{R^2}\,\sqrt{1 + \frac{4}{3}\left(\frac{R}{H}\right)^4}`}
        reads={t("experiments.glass.model.empty")}
        symbols={[
          { tex: "f_0", meaning: s("f0"), unit: "Hz" },
          { tex: "H", meaning: s("h_bowl"), unit: "m" },
        ]}
      />
      <p>{t("experiments.glass.model.water")}</p>
      <Equation
        tex={String.raw`\left(\frac{f_0}{f}\right)^2 = 1 + \frac{\alpha}{5}\,\frac{\rho_l}{\rho_g}\,\frac{R}{a}\left(\frac{h}{H}\right)^4, \qquad \alpha \approx 1.25`}
        reads={t("experiments.glass.model.loaded")}
        symbols={[
          { tex: "f", meaning: s("f"), unit: "Hz" },
          { tex: String.raw`\alpha`, meaning: s("alpha") },
          { tex: String.raw`\rho_l`, meaning: s("rho_l"), unit: "kg/m³" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
      <p>{t("experiments.glass.model.finger")}</p>
    </>
  );
}

function GlassComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.glass.computed.${key}`);
  const s = (key: string) => t(`experiments.glass.symbols.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <Equation
        tex={String.raw`\omega^2 = \frac{U}{K + W(h)}, \qquad \frac{W(h)}{K} = \frac{\alpha}{5}\,\frac{\rho_l}{\rho_g}\,\frac{R}{a}\left(\frac{h}{H}\right)^4`}
        reads={c("oscillator")}
        symbols={[
          { tex: String.raw`\omega = 2\pi f`, meaning: s("omega_f"), unit: "1/s" },
          { tex: "U", meaning: s("u"), unit: "J" },
          { tex: "K", meaning: s("k"), unit: "J·s²" },
          { tex: "W(h)", meaning: s("w_h"), unit: "J·s²" },
        ]}
      />
      <Equation
        tex={String.raw`w(\theta, t) = A_w\,\sin\big(n\,(\theta - \varphi)\big)\cos(\omega t), \qquad \theta_{\text{still}} = \varphi + k\,\frac{\pi}{n}, \quad k = 0, \ldots, 2n - 1`}
        reads={c("swing")}
        symbols={[
          { tex: String.raw`w(\theta, t)`, meaning: s("w"), unit: "m" },
          { tex: String.raw`\theta`, meaning: s("theta"), unit: "rad" },
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "rad" },
          { tex: "A_w", meaning: s("amp"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}

function GlassTrick() {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_POINTS + 1 }, (_, k) => k / CHART_POINTS).map((x) => ({
        fill: x * 100,
        share: x ** 4 * 100,
      })),
    [],
  );
  return (
    <>
      <p>{t("experiments.glass.sweet.trick")}</p>
      <p>{t("experiments.glass.sweet.numbers")}</p>
      <p>{t("experiments.glass.sweet.sources")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={[{ key: "share", label: t("experiments.glass.trick.share"), color: hue(SHARE_HUE) }]}
          axes={[
            {
              id: "y",
              title: `${t("experiments.glass.trick.share")} (%)`,
              format: (v) => formatNumber(v, 0, locale),
              includeZero: true,
            },
          ]}
          x={{
            key: "fill",
            title: `${t("experiments.glass.trick.fill")} (%)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
          references={[{ axis: "x", value: 50, label: `${formatNumber(HALF_SHARE * 100, 2, locale)} %` }]}
        />
        <figcaption className="text-center text-caption text-muted">{t("experiments.glass.trick.caption")}</figcaption>
      </figure>
    </>
  );
}
