import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, RestartButton, RunPauseButton, useFrameLoop } from "@eifi1/ui-kit";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { degrees, radians } from "./simulate/python";
import {
  believedAtRad,
  believedPathDeg,
  endsM,
  figures,
  makeTrapezoid,
  mullions,
  picture,
  pictureAt,
  type Trapezoid,
  type TrapezoidFigures,
} from "./simulate/trapezoid";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The views: squares of this many units. The top views keep their lowest
 *  `BAND` for the eye, below a break: the metre or more between it and the
 *  window is not drawn to scale, the window's circle is. */
const VIEW = 320;
const PAD = 12;
const BAND = 64;
/** The tall end's colour in every view, and the believed window's. */
const TALL_HUE = 0;
const BELIEVED_HUE = 2;
/** The window starts square-on, its tall end on the right, as it hangs at rest. */
const START_DEG = 90;
/** The page's sliders. */
const TAPER = { min: 0.3, max: 1.0 };
const DISTANCE_M = { min: 0.5, max: 4.0 };
const RPM = { min: 1, max: 20 };
/** The trick's chart: points round one turn. */
const TURN_POINTS = 360;

const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));
const wrap = (deg: number) => ((deg % 360) + 360) % 360;

/**
 * The trapezoid window (`experiments.trapezoid`): a flat window, cut and
 * painted as a rectangle seen at a slant, turns on a thread; one eye's picture
 * of it is a rectangle's that swings to and fro. Drawn from above as it is and
 * as the eye takes it, and as the eye sees it, from the browser port
 * (`simulate/trapezoid.ts`, held to the engine by `simulate.test.ts`). No
 * route: the window comes with the defaults.
 */
export function TrapezoidPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuilt] = useState<Trapezoid | null>(null);
  const w = built ?? defaults.data?.trapezoid ?? null;
  const held = useHeld();
  const build = (next: Trapezoid) => {
    setBuilt(makeTrapezoid(next));
    held.show();
  };
  return (
    <ExhibitFrame
      exhibit="trapezoid"
      atTheExhibit={
        <>
          <p>{t("experiments.trapezoid.at.window")}</p>
          <p>{t("experiments.trapezoid.at.swing")}</p>
          <p>{t("experiments.trapezoid.at.eyes")}</p>
        </>
      }
      whatHappens={<TrapezoidModel />}
      computed={<TrapezoidComputed />}
      sweetSpot={w ? <TrapezoidTrick w={w} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !w ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <TrapezoidPlay w={w} onBuild={build} held={held} />
          <TrapezoidBuild w={w} onBuild={build} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The window turning from above, and as the eye takes it, swinging. */
export function TrapezoidPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.trapezoid;
  return data ? <TrapezoidPlay w={data} preview paused={paused} /> : <PreviewPending />;
}

/** Where the top views draw a place `[x, z]` from the eye: the window's circle
 *  fills the square above the band, the thread in its middle. */
function topScale(w: Trapezoid) {
  const half = w.width_m / 2;
  const k = (VIEW - BAND - 2 * PAD - 16) / (2 * half);
  const cy = (VIEW - BAND) / 2;
  return {
    k,
    cy,
    px: (x: number) => VIEW / 2 + k * x,
    py: (z: number) => cy + k * (w.distance_m - z),
  };
}

/** The band under a break, the eye in it, and the distance written beside it. */
function EyeBand({ w, entries }: { w: Trapezoid; entries: { key: string; x: number; hue?: string }[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const bottom = VIEW - BAND;
  const eye = { x: VIEW / 2, y: VIEW - 16 };
  const zig = (y: number) =>
    Array.from({ length: 17 }, (_, i) => `${i ? "L" : "M"}${(i * VIEW) / 16},${y + (i % 2 ? 3 : -3)}`).join("");
  return (
    <g>
      {entries.map(({ key, x, hue }) => (
        <line
          key={key}
          x1={eye.x}
          y1={eye.y}
          x2={x}
          y2={bottom}
          stroke={hue ?? "currentColor"}
          strokeWidth={1.2}
          strokeOpacity={0.5}
        />
      ))}
      {/* The break hides where the lines' true slope gives way to the band's. */}
      <rect x={1} y={bottom + 6} width={VIEW - 2} height={20} fill="var(--bg-surface-2)" />
      <path d={zig(bottom + 10)} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <path d={zig(bottom + 22)} fill="none" stroke="currentColor" strokeOpacity={0.6} />
      <text x={VIEW - PAD} y={bottom + 42} fontSize={10} fill="currentColor" textAnchor="end">
        {t("experiments.trapezoid.top.away", { distance: formatNumber(w.distance_m, 2, locale) })}
      </text>
      <ellipse cx={eye.x} cy={eye.y} rx={7} ry={4} fill="none" stroke="currentColor" strokeWidth={1.5} />
      <circle cx={eye.x} cy={eye.y} r={2} fill="currentColor" />
      <text x={eye.x - 12} y={eye.y + 4} fontSize={10} fill="currentColor" textAnchor="end">
        {t("experiments.trapezoid.top.eye")}
      </text>
    </g>
  );
}

/** The circle the ends turn on, and the thread in its middle. */
function Circle({ w }: { w: Trapezoid }) {
  const s = topScale(w);
  return (
    <>
      <circle
        cx={VIEW / 2}
        cy={s.cy}
        r={(s.k * w.width_m) / 2}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.35}
        strokeDasharray="2 4"
      />
      <circle cx={VIEW / 2} cy={s.cy} r={2.5} fill="currentColor" />
    </>
  );
}

/** A window from above, its tall end marked: a bar from end to end. */
function Bar({ from, to, stroke, hue }: { from: [number, number]; to: [number, number]; stroke: string; hue: string }) {
  return (
    <>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={stroke} strokeWidth={6} strokeLinecap="round" />
      <circle cx={to[0]} cy={to[1]} r={7} fill={hue} stroke="var(--bg-surface-2)" strokeWidth={1.5} />
    </>
  );
}

/**
 * The window from above as it is: its circle, the thread, the window with its
 * tall end marked, and the lines of sight from the eye to its two ends, to
 * scale above the break.
 */
function TrueView({ w, turnDeg }: { w: Trapezoid; turnDeg: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = topScale(w);
  const [tall, short] = endsM(w, radians(turnDeg));
  const bottom = VIEW - BAND;
  // A line of sight from the eye at (0, 0) through an end, from the band's
  // edge up to the end.
  const sight = (end: [number, number]) => {
    const zBottom = w.distance_m - (bottom - s.cy) / s.k;
    return { x: s.px((end[0] * zBottom) / end[1]), y: bottom, to: [s.px(end[0]), s.py(end[1])] as const };
  };
  const lines = [
    { key: "short", ...sight(short), hue: undefined },
    { key: "tall", ...sight(tall), hue: hue(TALL_HUE) },
  ];
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={t("experiments.trapezoid.view_true")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      <Circle w={w} />
      {lines.map((l) => (
        <line
          key={l.key}
          x1={l.x}
          y1={l.y}
          x2={l.to[0]}
          y2={l.to[1]}
          stroke={l.hue ?? "currentColor"}
          strokeWidth={1.2}
          strokeOpacity={0.7}
          strokeDasharray="4 3"
        />
      ))}
      <Bar
        from={[s.px(short[0]), s.py(short[1])]}
        to={[s.px(tall[0]), s.py(tall[1])]}
        stroke="currentColor"
        hue={hue(TALL_HUE)}
      />
      <EyeBand w={w} entries={lines.map((l) => ({ key: l.key, x: l.x, hue: l.hue }))} />
    </svg>
  );
}

/**
 * The window from above as the eye takes it: a rectangle turned to the
 * believed angle about the thread, at the window's own width, and the
 * stretch it swings over, if it swings.
 */
function BelievedView({ w, turnDeg, shown }: { w: Trapezoid; turnDeg: number; shown: TrapezoidFigures }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const s = topScale(w);
  const beta = believedAtRad(w, radians(turnDeg));
  const r = (s.k * w.width_m) / 2;
  // The tall end at angle β from pointing at the eye, which is down the drawing.
  const at = (b: number): [number, number] => [VIEW / 2 + r * Math.sin(b), s.cy + r * Math.cos(b)];
  const half = shown.swing_deg === null ? null : radians(shown.swing_deg / 2);
  const sector =
    half === null ? null : `M${VIEW / 2},${s.cy}L${at(-half).join(",")}A${r},${r} 0 0 0 ${at(half).join(",")}Z`;
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={t("experiments.trapezoid.view_believed")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      {sector && <path d={sector} fill={hue(BELIEVED_HUE)} fillOpacity={0.14} />}
      <Circle w={w} />
      <Bar from={at(beta + Math.PI)} to={at(beta)} stroke={hue(BELIEVED_HUE)} hue={hue(TALL_HUE)} />
      <EyeBand w={w} entries={[]} />
    </svg>
  );
}

/**
 * The window as one eye sees it: the pane's picture of it, the painted bars
 * and the middle line among its panes, the tall end's edge marked, the thread
 * above it. The scale fits the largest picture the window gives at this
 * distance, so the picture keeps its size as the window turns.
 */
function PictureView({ w, turnDeg }: { w: Trapezoid; turnDeg: number }) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const a = radians(turnDeg);
  const half = w.width_m / 2;
  const across = half / Math.sqrt(w.distance_m ** 2 - half ** 2);
  const up = w.tall_m / (2 * (w.distance_m - half));
  const k = Math.min((VIEW / 2 - PAD) / across, (VIEW / 2 - 2 * PAD) / up);
  const p = (x: number, y: number) => `${(VIEW / 2 + k * x).toFixed(2)},${(VIEW / 2 - k * y).toFixed(2)}`;
  const seen = picture(w, a);
  const outline = [
    p(seen.short_x, seen.short_h / 2),
    p(seen.tall_x, seen.tall_h / 2),
    p(seen.tall_x, -seen.tall_h / 2),
    p(seen.short_x, -seen.short_h / 2),
  ];
  const bars = mullions(w).map((share) => pictureAt(w, a, share));
  const [, middle] = pictureAt(w, a, 0.5);
  return (
    <svg
      viewBox={`0 0 ${VIEW} ${VIEW}`}
      role="img"
      aria-label={t("experiments.trapezoid.view_picture")}
      className={`${VIEW_FRAME} aspect-square`}
    >
      <line
        x1={VIEW / 2}
        y1={0}
        x2={VIEW / 2}
        y2={VIEW / 2 - (k * middle) / 2}
        stroke="currentColor"
        strokeOpacity={0.6}
      />
      <path
        d={`M${outline.join("L")}Z`}
        fill={hue(BELIEVED_HUE)}
        fillOpacity={0.12}
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
      />
      {bars.map(([x, h], i) => (
        <line
          key={i}
          x1={VIEW / 2 + k * x}
          y1={VIEW / 2 - (k * h) / 2}
          x2={VIEW / 2 + k * x}
          y2={VIEW / 2 + (k * h) / 2}
          stroke="currentColor"
          strokeWidth={1.2}
        />
      ))}
      <line
        x1={VIEW / 2 + k * seen.short_x}
        y1={VIEW / 2}
        x2={VIEW / 2 + k * seen.tall_x}
        y2={VIEW / 2}
        stroke="currentColor"
        strokeWidth={1.2}
      />
      <line
        x1={VIEW / 2 + k * seen.tall_x}
        y1={VIEW / 2 - (k * seen.tall_h) / 2}
        x2={VIEW / 2 + k * seen.tall_x}
        y2={VIEW / 2 + (k * seen.tall_h) / 2}
        stroke={hue(TALL_HUE)}
        strokeWidth={4}
        strokeLinecap="round"
      />
    </svg>
  );
}

/** What the visitor sees the window do, in words. */
function statusKey(w: Trapezoid, shown: TrapezoidFigures): string {
  if (w.taper === 1) return "rectangle";
  return shown.swings ? "swings" : "turns";
}

function TrapezoidPlay({
  w,
  onBuild,
  held,
  preview = false,
  paused = false,
}: { w: Trapezoid; onBuild?: (next: Trapezoid) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { running, setRunning } = useRunning({ preview, paused });
  const [turn, setTurn] = useState(START_DEG);
  const turned = useRef(0);
  const shown = figures(w);
  useFrameLoop(running, (dt) => {
    const step = (360 * dt) / shown.period_s;
    setTurn((now) => wrap(now + step));
    // A whole turn watched is the exhibit tried: the answer comes out.
    turned.current += step;
    if (turned.current >= 360) held?.show();
  });
  // A check case's "Set it up": the window and the eye; held at the case's
  // turn if it names one, else turning from square-on.
  useCheckSetting("trapezoid", (setting) => {
    if (preview) return false;
    onBuild?.({
      width_m: settingNumber(setting, "width_m", w.width_m),
      tall_m: settingNumber(setting, "tall_m", w.tall_m),
      taper: settingNumber(setting, "taper", w.taper),
      distance_m: settingNumber(setting, "distance_m", w.distance_m),
      rpm: settingNumber(setting, "rpm", w.rpm),
    });
    const at = settingNumber(setting, "turn_deg", Number.NaN);
    setTurn(Number.isNaN(at) ? START_DEG : at);
    setRunning(Number.isNaN(at));
    return true;
  });

  const views = (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-start">
      <figure className="space-y-1">
        <TrueView w={w} turnDeg={turn} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.trapezoid.play.caption_true")}
          </figcaption>
        )}
      </figure>
      <figure className="space-y-1">
        <BelievedView w={w} turnDeg={turn} shown={shown} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.trapezoid.play.caption_believed")}
          </figcaption>
        )}
      </figure>
      {!preview && (
        <figure className="space-y-1">
          <PictureView w={w} turnDeg={turn} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.trapezoid.play.caption_picture")}
          </figcaption>
        </figure>
      )}
    </div>
  );
  if (preview) return views;

  const seen = picture(w, radians(turn));
  const answer = !(held?.shown ?? true);
  const tiles: Tile[] = [
    { key: "turn", label: t("experiments.trapezoid.figures.turn"), value: turn, digits: 0, unit: "°" },
    {
      key: "believed",
      label: t("experiments.trapezoid.figures.believed"),
      value: degrees(believedAtRad(w, radians(turn))),
      digits: 0,
      unit: "°",
    },
    {
      key: "ratio",
      label: t("experiments.trapezoid.figures.ratio"),
      value: seen.tall_h / seen.short_h,
      digits: 2,
      unit: "×",
    },
    {
      key: "swing",
      label: t("experiments.trapezoid.figures.swing"),
      value: shown.swing_deg,
      digits: 1,
      unit: "°",
      held: answer,
    },
    {
      key: "reversal",
      label: t("experiments.trapezoid.figures.reversal"),
      value: shown.reversal_deg,
      digits: 1,
      unit: "°",
      held: answer,
    },
  ];
  return (
    <WidgetCard
      title={t("experiments.trapezoid.play.title")}
      hint={t("experiments.trapezoid.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onRunningChange={setRunning} onClick={() => setTurn(START_DEG)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.threeWithSide}`}>
        <div className={SIDE.views}>{views}</div>
        <div className={SIDE.column}>
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary" role="status">
                {t(`experiments.trapezoid.status.${statusKey(w, shown)}`)}
              </p>
            </HeldAnswer>
          )}
          <SliderField
            label={t("experiments.trapezoid.play.rpm")}
            unit={t("experiments.trapezoid.play.rpm_unit")}
            value={w.rpm}
            min={RPM.min}
            max={RPM.max}
            step={1}
            digits={0}
            hint={t("experiments.trapezoid.play.rpm_hint")}
            onChange={(v) => {
              onBuild?.({ ...w, rpm: clamp(v, RPM) });
              setRunning(true);
            }}
          />
          <Figures tiles={tiles} />
        </div>
      </div>
      <BelievedChart w={w} shown={shown} hue={hue} locale={locale} />
    </WidgetCard>
  );
}

/** The believed turn over one true turn, its turning points marked. */
function BelievedChart({
  w,
  shown,
  hue,
  locale,
}: {
  w: Trapezoid;
  shown: TrapezoidFigures;
  hue: (i: number) => string;
  locale: string;
}) {
  const { t } = useTranslation();
  const rows = useMemo(() => {
    const [turns, believed] = believedPathDeg(w);
    return turns.map((turn, i) => ({ turn, believed: believed[i] }));
  }, [w]);
  const reversal = shown.reversal_deg;
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm text-secondary">{t("experiments.trapezoid.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[{ key: "believed", label: t("experiments.trapezoid.chart.believed"), color: hue(BELIEVED_HUE) }]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.trapezoid.chart.believed")} (°)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "turn",
          title: `${t("experiments.trapezoid.chart.turn")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={
          reversal === null
            ? []
            : [
                { key: "back", axis: "x", value: reversal, label: t("experiments.trapezoid.chart.back") },
                { key: "on", axis: "x", value: 360 - reversal, label: t("experiments.trapezoid.chart.on") },
              ]
        }
      />
    </div>
  );
}

function TrapezoidBuild({ w, onBuild }: { w: Trapezoid; onBuild: (next: Trapezoid) => void }) {
  const { t } = useTranslation();
  const shown = figures(w);
  const tiles: Tile[] = [
    {
      key: "limit",
      label: t("experiments.trapezoid.figures.limit"),
      value: shown.turning_distance_m,
      digits: 2,
      unit: "m",
    },
    {
      key: "slant",
      label: t("experiments.trapezoid.figures.slant"),
      value: shown.square_on_deg,
      digits: 1,
      unit: "°",
    },
    { key: "period", label: t("experiments.trapezoid.figures.period"), value: shown.period_s, digits: 1, unit: "s" },
  ];
  return (
    <WidgetCard title={t("experiments.trapezoid.change.title")} hint={t("experiments.trapezoid.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.trapezoid.change.taper")}
          unit=""
          value={w.taper}
          min={TAPER.min}
          max={TAPER.max}
          step={0.05}
          digits={2}
          hint={t("experiments.trapezoid.change.taper_hint")}
          onChange={(v) => onBuild({ ...w, taper: clamp(v, TAPER) })}
        />
        <SliderField
          label={t("experiments.trapezoid.change.distance")}
          unit="m"
          value={w.distance_m}
          min={DISTANCE_M.min}
          max={DISTANCE_M.max}
          step={0.05}
          digits={2}
          hint={t("experiments.trapezoid.change.distance_hint")}
          onChange={(v) => onBuild({ ...w, distance_m: clamp(v, DISTANCE_M) })}
        />
      </div>
      <div className="mt-4">
        <Figures tiles={tiles} />
      </div>
    </WidgetCard>
  );
}

function TrapezoidModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.trapezoid.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.trapezoid.model.intro")}</p>
      <Equation
        tex={String.raw`y = \frac{f\,h}{z}, \qquad u = \frac{f\,x}{z}`}
        reads={t("experiments.trapezoid.model.projection")}
        symbols={[
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "u", meaning: s("u"), unit: "m" },
          { tex: "f", meaning: s("f"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} z_{1,2} = D \mp \frac{w}{2}\cos\alpha, \\ x_{1,2} = \pm\frac{w}{2}\sin\alpha \end{gathered}`}
        reads={t("experiments.trapezoid.model.ends")}
        symbols={[
          { tex: String.raw`z_1, z_2`, meaning: s("z12"), unit: "m" },
          { tex: String.raw`x_1, x_2`, meaning: s("x12"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} z' = \frac{f\,H}{y}, \\ \tan\beta = \frac{\sin\alpha}{\cos\alpha + D/D_0} \end{gathered}`}
        reads={t("experiments.trapezoid.model.rectangle")}
        symbols={[
          { tex: "z'", meaning: s("z_believed"), unit: "m" },
          { tex: "H", meaning: s("H"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: String.raw`\beta`, meaning: s("beta"), unit: "°" },
          { tex: String.raw`\alpha`, meaning: s("alpha"), unit: "°" },
          { tex: "D", meaning: s("D"), unit: "m" },
          { tex: "D_0", meaning: s("D0"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`D_0 = \frac{w}{2}\,\frac{h_1 + h_2}{h_1 - h_2}`}
        reads={t("experiments.trapezoid.model.limit")}
        symbols={[
          { tex: "D_0", meaning: s("D0"), unit: "m" },
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "h_1", meaning: s("h1"), unit: "m" },
          { tex: "h_2", meaning: s("h2"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\begin{gathered} \sin\beta_{\max} = \frac{D_0}{D}, \\ \cos\alpha_{\mathrm{u}} = -\frac{D_0}{D} \end{gathered}`}
        reads={t("experiments.trapezoid.model.swing")}
        symbols={[
          { tex: String.raw`\beta_{\max}`, meaning: s("beta_max"), unit: "°" },
          { tex: String.raw`\alpha_{\mathrm{u}}`, meaning: s("alpha_u"), unit: "°" },
          { tex: "D_0", meaning: s("D0"), unit: "m" },
          { tex: "D", meaning: s("D"), unit: "m" },
        ]}
      />
      <p>{t("experiments.trapezoid.model.numbers")}</p>
    </>
  );
}

/** How much taller the tall end appears than the short end over a turn, for
 *  the reader's window and for a rectangle as wide, as tall and as far. */
function ratioRows(w: Trapezoid): Record<string, number>[] {
  const rectangle = { ...w, taper: 1 };
  return Array.from({ length: TURN_POINTS + 1 }, (_, i) => {
    const turn = (360 * i) / TURN_POINTS;
    const a = picture(w, radians(turn));
    const b = picture(rectangle, radians(turn));
    return { turn, window: a.tall_h / a.short_h, rectangle: b.tall_h / b.short_h };
  });
}

function TrapezoidTrick({ w }: { w: Trapezoid }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => ratioRows(w), [w]);
  return (
    <>
      <p>{t("experiments.trapezoid.sweet.rule")}</p>
      <p>{t("experiments.trapezoid.sweet.never")}</p>
      <p>{t("experiments.trapezoid.sweet.near")}</p>
      <p className="text-sm text-secondary">{t("experiments.trapezoid.sweet.chart_hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "window", label: t("experiments.trapezoid.sweet.window"), color: hue(TALL_HUE) },
          { key: "rectangle", label: t("experiments.trapezoid.sweet.rectangle"), color: hue(1), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: t("experiments.trapezoid.sweet.ratio"),
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "turn",
          title: `${t("experiments.trapezoid.chart.turn")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[{ key: "equal", value: 1, label: t("experiments.trapezoid.sweet.equal") }]}
      />
    </>
  );
}

function TrapezoidComputed() {
  const { t } = useTranslation();
  const c = (key: string) => t(`experiments.trapezoid.computed.${key}`);
  return (
    <>
      <p>{c("system")}</p>
      <p>{c("drawing")}</p>
      <p>{c("left_out")}</p>
    </>
  );
}
