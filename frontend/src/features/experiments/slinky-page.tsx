import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, LoadingState, StaticLegend, seriesLegendEntries, useFrameLoop } from "@eifi1/ui-kit";
import { Hand, RotateCcw } from "lucide-react";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CHECKS } from "./checks/slinky";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { sameBuild, settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { HeldAnswer, useHeld, type Held } from "./held";
import { rk4SecondOrder } from "./simulate/numerics";
import { G } from "./simulate/constants";
import {
  accelerations,
  bottomLeavesS,
  centreM,
  collapseS,
  hanging,
  hangingCentreM,
  hangingLengthM,
  openShare,
  PIECES,
  run,
  stepS,
  TURNS,
  type Slinky,
  type SlinkyRun,
} from "./simulate/slinky";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { Equation } from "@eifi1/ui-kit/math";

const SPEEDS = [0.1, 0.05, 1] as const;
type Speed = (typeof SPEEDS)[number];

/** How long a fall is shown, in collapse times: past the collapse, the
 *  slinky falling as one. */
const RUN_COLLAPSES = 1.5;

/** The hues of the top, the centre of mass and the bottom, in the drawing and
 *  in the charts; the stone's in the trick; the closed turns' in the drawing. */
const HUE = { top: 2, centre: 0, bottom: 6, stone: 4, closed: 3 } as const;

/** The sliders: the mass in grams, the stiffness in N/m. */
const MASS_G = { min: 100, max: 300 } as const;
const STIFFNESS = { min: 0.5, max: 2.0 } as const;

/** How often the growing chart is drawn anew over a fall: a chart redrawn
 *  every frame costs more than the slinky. */
const CHART_STAGES = 40;

/** The preview: hanging, then the fall at a tenth of real time, then the
 *  slinky held where it got to, in real seconds. */
const PREVIEW_HANG_S = 0.8;
const PREVIEW_SPEED = 0.1;
const PREVIEW_HOLD_S = 1.2;

/** A check case's build: the slinky's mass and stiffness. */
function caseBuild(s: Slinky, setting: CheckSetting): Slinky {
  return {
    ...s,
    mass_kg: settingNumber(setting, "mass_kg", s.mass_kg),
    stiffness_n_m: settingNumber(setting, "stiffness_n_m", s.stiffness_n_m),
  };
}

/** What a build shows, worked out once: the fall as the port runs it, when
 *  its bottom moves, and the drawing's span. */
interface Fall {
  run: SlinkyRun;
  end: number;
  leaves: number;
  /** The lowest the bottom gets in the fall, m below the hand. */
  span: number;
}

/** The last build's fall: the play card and the trick ask for the same one,
 *  and each costs some thousand steps of the chain twice over. */
let lastFall: { key: string; fall: Fall } | null = null;

function fallOf(s: Slinky): Fall {
  const key = JSON.stringify(s);
  if (lastFall?.key !== key) {
    const end = RUN_COLLAPSES * collapseS(s);
    const r = run(s, end);
    lastFall = { key, fall: { run: r, end, leaves: bottomLeavesS(s), span: Math.max(...r.bottom_m) } };
  }
  return lastFall.fall;
}

/**
 * The falling slinky (`experiments.slinky`): the chain of 44 joints stepped by
 * the browser port (`simulate/slinky.ts`, held to the engine by
 * `simulate.test.ts`), let go by a button and drawn turn by turn in slow
 * motion, its top, centre of mass and bottom plotted as they fall; the
 * hanging length and when the bottom moves read off the port: no route.
 */
export function SlinkyPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<Slinky | null>(null);
  const held = useHeld();
  const s = build ?? defaults.data?.slinky ?? null;
  useTakeCheckRequest("slinky", s, (setting, current) => {
    const next = caseBuild(current, setting);
    if (!sameBuild(next, current)) setBuild(next);
  });
  return (
    <ExhibitFrame
      exhibit="slinky"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.slinky.at.hang")}</p>
          <p>{t("experiments.slinky.at.drop")}</p>
        </>
      }
      whatHappens={<SlinkyModel />}
      computed={<SlinkyComputed />}
      sweetSpot={<SlinkyTrick s={s} />}
    >
      {defaults.isPending || !s ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <SlinkyPlay key={JSON.stringify(s)} s={s} held={held} />
          <SlinkyBuild s={s} onChange={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Let go, at a tenth of real time, and hung up again, over and over. */
export function SlinkyPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const s = defaults.data?.slinky;
  return s ? <SlinkyPlay s={s} preview paused={paused} /> : <PreviewPending />;
}

/** The drawing's units: the slinky's axis at 0, the hand's grip at `TOP`. */
const VIEW = { width: 160, height: 300, top: 26, bottom: 12, radius: 20, tilt: 2.5, perTurn: 8 } as const;

/** Where turn `u` (0 at the top, `TURNS` at the bottom) is, m below the hand:
 *  two turns to a piece, between its joints in a straight line. */
function turnAt(x: readonly number[], u: number): number {
  const p = (u * PIECES) / TURNS;
  const j = Math.min(PIECES - 1, Math.floor(p));
  return x[j] + (p - j) * (x[j + 1] - x[j]);
}

/** The coils as three paths: the halves behind the axis, and those in front,
 *  apart where their piece is open and where its turns touch (`closed`, the
 *  piece no longer than its turns closed, with a hair's room for their
 *  give). Each turn an ellipse seen a little from above, cut where it crosses
 *  the axis' left and right edges. */
function coils(
  x: readonly number[],
  y: (m: number) => number,
  closed: number,
): { back: string; open: string; shut: string } {
  const back: string[] = [];
  const open: string[] = [];
  const shut: string[] = [];
  const point = (u: number) => {
    const angle = 2 * Math.PI * u;
    return `${(VIEW.radius * Math.sin(angle)).toFixed(2)},${(y(turnAt(x, u)) + VIEW.tilt * Math.cos(angle)).toFixed(2)}`;
  };
  for (let from = -0.25; from < TURNS; from += 0.5) {
    const a = Math.max(0, from);
    const b = Math.min(TURNS, from + 0.5);
    const n = Math.max(1, Math.round((b - a) * VIEW.perTurn));
    const points = Array.from({ length: n + 1 }, (_, k) => point(a + ((b - a) * k) / n));
    const piece = Math.min(PIECES - 1, Math.floor((((a + b) / 2) * PIECES) / TURNS));
    const into = Math.cos(Math.PI * (a + b)) < 0 ? back : x[piece + 1] - x[piece] <= 1.05 * closed ? shut : open;
    into.push(`M${points.join(" L")}`);
  }
  return { back: back.join(" "), open: open.join(" "), shut: shut.join(" ") };
}

/**
 * The slinky from the side, the hand above it: its turns at the joints' places
 * `x` (m below the hand), the top and bottom turn marked, the centre of mass a
 * dot, and a dashed line where the bottom hung.
 */
export function SlinkyView({
  s,
  x,
  span,
  clock,
  holding,
}: {
  s: Slinky;
  x: readonly number[];
  span: number;
  clock: number | null;
  holding: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const scale = (VIEW.height - VIEW.top - VIEW.bottom - 2 * VIEW.tilt) / span;
  const y = (m: number) => VIEW.top + VIEW.tilt + m * scale;
  const rest = useMemo(() => hanging(s)[PIECES], [s]);
  const { back, open, shut } = coils(x, y, s.closed_m / PIECES);
  const centre = centreM(s, x);
  return (
    <svg
      viewBox={`${-VIEW.width / 2} 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={t("experiments.slinky.view")}
      className={`${STAGE.wide} ${VIEW_FRAME}`}
    >
      {/* The hand: a fist round the top turn while it holds, open once let go. */}
      <g transform={`translate(0 ${VIEW.top - 12})`}>
        <rect
          x={holding ? -14 : -18}
          y={0}
          width={holding ? 28 : 36}
          height={12}
          rx={5}
          fill="currentColor"
          fillOpacity={0.25}
          stroke="currentColor"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
        />
        <line x1={0} y1={0} x2={0} y2={-12} stroke="currentColor" strokeWidth={3} vectorEffect="non-scaling-stroke" />
      </g>
      <line
        x1={-VIEW.width / 2 + 8}
        y1={y(rest)}
        x2={VIEW.width / 2 - 8}
        y2={y(rest)}
        stroke={hue(HUE.bottom)}
        strokeDasharray="4 3"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={back}
        fill="none"
        stroke="currentColor"
        strokeOpacity={0.4}
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
      <path d={open} fill="none" stroke="currentColor" strokeWidth={1.3} vectorEffect="non-scaling-stroke" />
      <path d={shut} fill="none" stroke={hue(HUE.closed)} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      <circle cx={0} cy={y(x[0]) + VIEW.tilt} r={3} fill={hue(HUE.top)} />
      <circle cx={0} cy={y(x[PIECES]) + VIEW.tilt} r={3} fill={hue(HUE.bottom)} />
      <circle
        cx={0}
        cy={y(centre)}
        r={4}
        fill={hue(HUE.centre)}
        stroke="var(--bg-surface)"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
      {clock !== null && (
        <text x={-VIEW.width / 2 + 6} y={14} fontSize={10} fill="currentColor">
          {t("experiments.slinky.play.clock", { t: formatNumber(clock, 3, locale) })}
        </text>
      )}
    </svg>
  );
}

/** The play's state between frames: the joints, their speeds, the clock. */
interface Sim {
  x: number[];
  v: number[];
  clock: number;
  owed: number;
  /** The clock a check case stops at, if any. */
  stopAt: number | null;
}

function SlinkyPlay({ s, held, preview = false, paused = false }: { s: Slinky; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const fall = useMemo(() => fallOf(s), [s]);
  const a = useMemo(() => accelerations(s), [s]);
  const h = useMemo(() => stepS(s), [s]);
  const start = useMemo(() => hanging(s), [s]);
  const sim = useRef<Sim>({ x: start, v: start.map(() => 0), clock: 0, owed: 0, stopAt: null });
  // The preview's phase: how long it has hung, or held its end, in real seconds.
  const wait = useRef(0);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(0.1);
  const [x, setX] = useState<number[]>(start);
  const [clock, setClock] = useState(0);
  const [released, setReleased] = useState(false);
  const speed = preview ? PREVIEW_SPEED : speedHere;
  const show = held?.show;

  const advance = (dt: number) => {
    const state = sim.current;
    const end = Math.min(fall.end, state.stopAt ?? fall.end);
    state.owed += (dt * speed) / h;
    const steps = Math.min(Math.floor(state.owed), Math.max(0, Math.round((end - state.clock) / h)));
    state.owed -= Math.floor(state.owed);
    for (let k = 0; k < steps; k++) {
      [state.x, state.v] = rk4SecondOrder(a, state.x, state.v, h);
      state.clock += h;
    }
    setX(state.x);
    setClock(state.clock);
    if (state.clock >= fall.leaves) show?.();
    return state.clock >= end - h / 2;
  };

  const hangUp = () => {
    sim.current = { x: start, v: start.map(() => 0), clock: 0, owed: 0, stopAt: null };
    setX(start);
    setClock(0);
    setReleased(false);
  };

  useFrameLoop(running, (dt) => {
    if (!preview) {
      if (advance(dt)) setRunning(false);
      return;
    }
    // The preview: hang, fall, hold, and again.
    if (!released) {
      wait.current += dt;
      if (wait.current >= PREVIEW_HANG_S) {
        wait.current = 0;
        setReleased(true);
      }
    } else if (sim.current.clock < fall.end - h / 2) {
      advance(dt);
    } else {
      wait.current += dt;
      if (wait.current >= PREVIEW_HOLD_S) {
        wait.current = 0;
        hangUp();
      }
    }
  });

  const letGo = (stopAt: number | null = null) => {
    sim.current = { x: start, v: start.map(() => 0), clock: 0, owed: 0, stopAt };
    setX(start);
    setClock(0);
    setReleased(true);
    setRunning(true);
  };
  useCheckSetting("slinky", (setting) => {
    if (preview) return false;
    if (!sameBuild(caseBuild(s, setting), s)) return false;
    const at = setting.time_s;
    letGo(typeof at === "number" ? at : null);
    return true;
  });

  if (preview) return <SlinkyView s={s} x={x} span={fall.span} clock={null} holding={!released} />;
  return (
    <WidgetCard title={t("experiments.slinky.play.title")} hint={t("experiments.slinky.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-2`}>
          <Button variant={released ? "secondary" : "accent"} size="sm" onClick={() => letGo()}>
            <Hand className="size-4" aria-hidden />
            {t("experiments.slinky.play.let_go")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!released}
            onClick={() => {
              setRunning(false);
              hangUp();
            }}
          >
            <RotateCcw className="size-4" aria-hidden />
            {t("experiments.slinky.play.hang")}
          </Button>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <SlinkyView s={s} x={x} span={fall.span} clock={clock} holding={!released} />
          <SlinkyHeights fall={fall} clock={released ? clock : 0} collapse={held?.shown ? collapseS(s) : null} />
        </div>
        <div className={SIDE.column}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
          <SlinkyFigures s={s} fall={fall} held={!held?.shown} />
          {held && <HeldAnswer held={held}>{null}</HeldAnswer>}
        </div>
      </div>
    </WidgetCard>
  );
}

/** The top, the centre of mass and the bottom as heights over the hand, drawn
 *  as far as the clock has come; the collapse time marked once it is out. */
function SlinkyHeights({ fall, clock, collapse }: { fall: Fall; clock: number; collapse: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // Drawn anew at `CHART_STAGES` steps over the fall, not every frame.
  const stage = Math.min(CHART_STAGES, Math.ceil((clock / fall.end) * CHART_STAGES - 1e-9));
  const shownTo = (stage / CHART_STAGES) * fall.end;
  const floor = Math.ceil(fall.span * 10) / 10;
  return useMemo(() => {
    const r = fall.run;
    const rows = r.t.map((time, i) =>
      time <= shownTo + 1e-12
        ? { t: time, top: -r.top_m[i], centre: -r.centre_m[i], bottom: -r.bottom_m[i] }
        : { t: time, top: null, centre: null, bottom: null },
    );
    const series = [
      { key: "top", label: t("experiments.slinky.play.top"), color: hue(HUE.top) },
      { key: "centre", label: t("experiments.slinky.play.centre"), color: hue(HUE.centre) },
      { key: "bottom", label: t("experiments.slinky.play.bottom"), color: hue(HUE.bottom) },
    ];
    return (
      <>
        <SeriesChart
          rows={rows}
          series={series}
          axes={[
            {
              id: "y",
              title: `${t("experiments.slinky.chart.height")} (m)`,
              format: (v) => formatNumber(v, 1, locale),
              domain: [-floor, 0],
            },
          ]}
          x={{
            key: "t",
            title: `${t("experiments.slinky.chart.time")} (s)`,
            format: (v) => formatNumber(v, 2, locale),
          }}
          references={
            collapse === null ? [] : [{ axis: "x", value: collapse, label: t("experiments.slinky.chart.collapse") }]
          }
          animationMs={0}
        />
        <StaticLegend entries={seriesLegendEntries(series)} />
      </>
    );
  }, [fall, shownTo, floor, collapse, t, locale, hue]);
}

/** `held`: when the bottom moves answers the page's question; the hanging
 *  length and the closed turns lead to it. */
function SlinkyFigures({ s, fall, held }: { s: Slinky; fall: Fall; held: boolean }) {
  const { t } = useTranslation();
  return (
    <Figures
      tiles={[
        {
          key: "length",
          label: t("experiments.slinky.figures.length"),
          value: hangingLengthM(s),
          digits: 2,
          unit: "m",
        },
        {
          key: "closed",
          label: t("experiments.slinky.figures.closed"),
          value: (1 - openShare(s)) * TURNS,
          digits: 0,
        },
        { key: "waits", label: t("experiments.slinky.figures.waits"), value: fall.leaves, digits: 2, unit: "s", held },
      ]}
    />
  );
}

function SlinkyBuild({ s, onChange }: { s: Slinky; onChange: (next: Slinky) => void }) {
  const { t } = useTranslation();
  return (
    <WidgetCard title={t("experiments.slinky.change.title")} hint={t("experiments.slinky.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.slinky.change.mass")}
          unit="g"
          value={s.mass_kg * 1000}
          min={MASS_G.min}
          max={MASS_G.max}
          step={0.5}
          digits={1}
          onChange={(m) => onChange({ ...s, mass_kg: m / 1000 })}
        />
        <SliderField
          label={t("experiments.slinky.change.stiffness")}
          unit="N/m"
          value={s.stiffness_n_m}
          min={STIFFNESS.min}
          max={STIFFNESS.max}
          step={0.01}
          digits={2}
          onChange={(k) => onChange({ ...s, stiffness_n_m: k })}
        />
      </div>
    </WidgetCard>
  );
}

function SlinkyModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.slinky.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.slinky.model.intro")}</p>
      <Equation
        tex={String.raw`m\,g\,(1 - \xi_1) = f_1`}
        reads={t("experiments.slinky.model.open")}
        symbols={[
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
          { tex: String.raw`\xi_1`, meaning: s("xi1") },
          { tex: "f_1", meaning: s("f1"), unit: "N" },
        ]}
      />
      <Equation
        tex={String.raw`X_B = \ell_1 + \frac{m\,g\,\xi_1^2}{2k}`}
        reads={t("experiments.slinky.model.length")}
        symbols={[
          { tex: "X_B", meaning: s("XB"), unit: "m" },
          { tex: String.raw`\ell_1`, meaning: s("l1"), unit: "m" },
          { tex: "k", meaning: s("k"), unit: "N/m" },
        ]}
      />
      <p>{t("experiments.slinky.model.release")}</p>
      <Equation
        tex={String.raw`t_c = \sqrt{\frac{m\,\xi_1^3}{3k}}`}
        reads={t("experiments.slinky.model.collapse")}
        symbols={[{ tex: "t_c", meaning: s("tc"), unit: "s" }]}
      />
      <Equation
        tex={String.raw`x_S(t) = X_S + \tfrac12\,g\,t^2`}
        reads={t("experiments.slinky.model.centre")}
        symbols={[
          { tex: "x_S", meaning: s("xS"), unit: "m" },
          { tex: "X_S", meaning: s("XS"), unit: "m" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <p>{t("experiments.slinky.model.left")}</p>
    </>
  );
}

/** How far a stone falls from rest in `time`, m. */
const dropM = (time: number) => 0.5 * G * time * time;

function SlinkyTrick({ s }: { s: Slinky | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const fall = useMemo(() => (s ? fallOf(s) : null), [s]);
  if (!s || !fall) return <LoadingState className="py-6" label={t("common.loading")} />;
  const r = fall.run;
  const rows = r.t.map((time, i) => ({
    t: time,
    top: -r.top_m[i],
    centre: -r.centre_m[i],
    bottom: -r.bottom_m[i],
    // A stone let go where the centre of mass hangs (Eq. 12): it falls on the
    // centre's own line.
    stone: -(hangingCentreM(s) + dropM(time)),
  }));
  const tc = collapseS(s);
  const series = [
    { key: "top", label: t("experiments.slinky.play.top"), color: hue(HUE.top) },
    { key: "stone", label: t("experiments.slinky.chart.stone"), color: hue(HUE.stone), dashed: true },
    { key: "centre", label: t("experiments.slinky.play.centre"), color: hue(HUE.centre) },
    { key: "bottom", label: t("experiments.slinky.play.bottom"), color: hue(HUE.bottom) },
  ];
  return (
    <>
      <p>{t("experiments.slinky.sweet.stone")}</p>
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "y",
            title: `${t("experiments.slinky.chart.height")} (m)`,
            format: (v) => formatNumber(v, 1, locale),
          },
        ]}
        x={{
          key: "t",
          title: `${t("experiments.slinky.chart.time")} (s)`,
          format: (v) => formatNumber(v, 2, locale),
        }}
        references={[{ axis: "x", value: tc, label: t("experiments.slinky.chart.collapse") }]}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <p>
        {t("experiments.slinky.sweet.wait", {
          tc: formatNumber(tc, 3, locale),
          chain: formatNumber(fall.leaves, 3, locale),
          stone: formatNumber(dropM(tc), 2, locale),
        })}
      </p>
      <p>{t("experiments.slinky.sweet.heavier")}</p>
    </>
  );
}

/** How the engine computes the slinky: a chain of joints, stepped together. */
function SlinkyComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.slinky.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`m_i\,\ddot x_i = m_i\,g - F_i + F_{i+1}, \qquad F_i = f_1 + n\,k\,\bigl(d_i - \ell_1/n\bigr) - P_i, \qquad d_i = x_i - x_{i-1}`}
        reads={t("experiments.slinky.computed.chain")}
        symbols={[
          { tex: "x_i", meaning: s("xi"), unit: "m" },
          { tex: "m_i", meaning: s("mi"), unit: "kg" },
          { tex: "F_i", meaning: s("Fi"), unit: "N" },
          { tex: "d_i", meaning: s("di"), unit: "m" },
          { tex: "n", meaning: s("n") },
        ]}
      />
      <Equation
        tex={String.raw`P_i = \max\bigl(0,\; k_c\,(\ell_1/n - d_i) - c_c\,\dot d_i\bigr) \quad (d_i < \ell_1/n), \qquad P_i = 0 \quad (d_i \ge \ell_1/n)`}
        reads={t("experiments.slinky.computed.contact")}
        symbols={[
          { tex: "P_i", meaning: s("Pi"), unit: "N" },
          { tex: "k_c", meaning: s("kc"), unit: "N/m" },
          { tex: "c_c", meaning: s("cc"), unit: "N·s/m" },
        ]}
      />
      <p>{t("experiments.slinky.computed.step")}</p>
    </>
  );
}
