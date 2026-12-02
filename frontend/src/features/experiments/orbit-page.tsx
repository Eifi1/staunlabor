import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, LoadingState, StaticLegend, seriesLegendEntries } from "@eifi1/ui-kit";
import { Eraser, Flame } from "lucide-react";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/use-locale";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { Equation } from "./equation";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { HeldAnswer, useHeld, type Held } from "./held";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { useFrameLoop, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import {
  advance,
  begin,
  circularSpeedMS,
  EARTH_RADIUS_M,
  escapeSpeedMS,
  FAR_M,
  farSideM,
  groundM,
  heightM,
  periodS,
  radiusM,
  refusal,
  speedMS,
  STEP_S,
  type Cannon,
  type Flight,
  type Lap,
} from "./simulate/orbit";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Seconds of flight a second on the screen: a low orbit in 9 s at the middle
 *  one, a wide ellipse in some seconds at the fastest. */
const PACES = [120, 600, 3600] as const;
type Pace = (typeof PACES)[number];

/** The hues of the ball and its path, and of the trick's two lines. */
const HUE = { ball: 0, low: 6, high: 2 } as const;

/** A point of the path every this many steps (seconds of flight), and at
 *  most this many: a ball circling for ever draws its circle once. */
const TRAIL_EVERY = 10;
const TRAIL_KEEP = 3000;
/** Earlier shots kept faintly in the picture. */
const KEPT = 4;
/** The sliders: the speed in km/s, the mountain in km. */
const SPEED_KM_S = { min: 0, max: 13 } as const;
const HEIGHT_KM = { min: 0, max: 2000 } as const;
/** The picture's room round what it fits. */
const MARGIN = 1.1;

/** The preview: Newton's own picture, shot after shot from the page's
 *  mountain, faster each time, and again; seconds of flight a second. */
const PREVIEW_PACE = 1500;
const PREVIEW_SPEEDS_KM_S = [5, 6.5, 7.4, null, 9] as const;
const PREVIEW_REST_S = 1.5;

/** One shot: its cannon, the points of its path, and how it ended. */
interface Shot {
  c: Cannon;
  points: Array<[number, number]>;
  flight: Flight;
}

/** The play's state between frames. */
interface Sim {
  shot: Shot;
  owed: number;
  steps: number;
  lastLap: Lap | null;
  /** Whether it was fired, not only aimed. */
  fired: boolean;
}

function aimed(c: Cannon): Sim {
  const flight = begin(c);
  return { shot: { c, points: [[flight.y[0], flight.y[1]]], flight }, owed: 0, steps: 0, lastLap: null, fired: false };
}

/** Where a picture's edges stand, m, in the drawing's terms: y down. */
interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** What a shot's path takes of the picture: the Earth and the mountain while
 *  it is only aimed or comes down within a lap; a whole ellipse, which rises
 *  on the far side, below the Earth, as wide as √(r·r₂); and the picture's
 *  bound of six Earth radii all round for one that leaves it. */
function boxOf(c: Cannon, fired: boolean): Box {
  const r0 = radiusM(c);
  const far = fired ? farSideM(c) : r0;
  if (far === null || far >= FAR_M) return { left: -FAR_M, right: FAR_M, top: -FAR_M, bottom: FAR_M };
  if (far <= r0) return { left: -r0, right: r0, top: -r0, bottom: r0 };
  const half = Math.sqrt(r0 * far);
  return { left: -half, right: half, top: -r0, bottom: far };
}

/** The square picture round every box, with room: its centre and half-width. */
function frameOf(boxes: Box[]): { x: number; y: number; half: number } {
  const left = Math.min(...boxes.map((b) => b.left));
  const right = Math.max(...boxes.map((b) => b.right));
  const top = Math.min(...boxes.map((b) => b.top));
  const bottom = Math.max(...boxes.map((b) => b.bottom));
  return { x: (left + right) / 2, y: (top + bottom) / 2, half: (MARGIN * Math.max(right - left, bottom - top)) / 2 };
}

/** `count` steps of `sim`, the path's points kept; whether it completed a lap. */
function step(sim: Sim, count: number): boolean {
  let lapped = false;
  for (let i = 0; i < count && sim.shot.flight.outcome === "flying"; i++) {
    const [next, lap] = advance(sim.shot.flight);
    sim.shot.flight = next;
    sim.steps += 1;
    if (sim.steps % TRAIL_EVERY === 0 || next.outcome !== "flying") {
      sim.shot.points.push([next.y[0], next.y[1]]);
      if (sim.shot.points.length > TRAIL_KEEP) sim.shot.points.shift();
    }
    if (lap) {
      sim.lastLap = lap;
      lapped = true;
    }
  }
  return lapped;
}

/**
 * Newton's cannon (`experiments.orbit`): a ball fired level from a mountain
 * above the air, flown by the browser port (`simulate/orbit.ts`, held to the
 * engine's `newton_cannon.py` by `simulate.test.ts`) a second at a time as a
 * time-lapse; the marks for the circle and the escape and the trick's chart
 * are the port's closed forms. No route.
 */
export function OrbitPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<Cannon | null>(null);
  const held = useHeld();
  const c = build ?? defaults.data?.orbit ?? null;
  return (
    <ExhibitFrame
      exhibit="orbit"
      atTheExhibit={
        <>
          <p>{t("experiments.orbit.at.mountain")}</p>
          <p>{t("experiments.orbit.at.faster")}</p>
        </>
      }
      whatHappens={<OrbitModel />}
      computed={<OrbitComputed />}
      sweetSpot={<OrbitTrick c={c} />}
    >
      {defaults.isPending || !c ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OrbitPlay c={c} onChange={setBuild} held={held} />
      )}
    </ExhibitFrame>
  );
}

/** Shot after shot, faster each time, as in Newton's own drawing. */
export function OrbitPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const c = defaults.data?.orbit;
  return c ? <OrbitPlay c={c} preview paused={paused} /> : <PreviewPending />;
}

/** The preview's shots from the page's mountain; `null` is the circle. */
const previewShots = (c: Cannon): Cannon[] =>
  PREVIEW_SPEEDS_KM_S.map((v) => ({ ...c, speed_m_s: v === null ? circularSpeedMS(c.height_m) : v * 1000 }));

/**
 * The Earth, the mountain with its cannon, the earlier shots faint and the
 * present one with its ball, in the picture `frame` (m, y down): the mountain
 * on top, the shots going round clockwise.
 */
function OrbitView({
  c,
  past,
  shot,
  frame,
}: {
  c: Cannon;
  past: Shot[];
  shot: Shot;
  frame: { x: number; y: number; half: number };
}) {
  const { t } = useTranslation();
  const hue = useChartHue();
  const R = EARTH_RADIUS_M;
  const top = radiusM(c);
  // The mountain to scale, as wide at its foot as it is high, and a cannon a
  // fixed share of the picture, so it is seen at any height.
  const foot = Math.min(c.height_m / (2 * R), 0.35);
  const span = frame.half;
  const gun = span * 0.025;
  const line = (points: Array<[number, number]>) => points.map(([x, y]) => `${x},${-y}`).join(" ");
  const [bx, by] = shot.flight.y;
  return (
    <svg
      viewBox={`${frame.x - span} ${frame.y - span} ${2 * span} ${2 * span}`}
      role="img"
      aria-label={t("experiments.orbit.view")}
      className={`aspect-square ${VIEW_FRAME} ${STAGE.wide}`}
    >
      <circle r={R} className="fill-current" fillOpacity={0.12} />
      <circle r={R} fill="none" stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
      {c.height_m > 0 && (
        <polygon
          points={`${-R * Math.sin(foot)},${-R * Math.cos(foot)} 0,${-top} ${R * Math.sin(foot)},${-R * Math.cos(foot)}`}
          className="fill-current"
          fillOpacity={0.3}
          stroke="currentColor"
          vectorEffect="non-scaling-stroke"
        />
      )}
      <rect
        x={-gun * 0.4}
        y={-top - gun * 0.5}
        width={gun * 1.4}
        height={gun * 0.5}
        rx={gun * 0.15}
        fill="currentColor"
      />
      {past.map((p, i) => (
        <polyline
          key={i}
          points={line(p.points)}
          fill="none"
          stroke={hue(HUE.ball)}
          strokeOpacity={0.35}
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <polyline
        points={line(shot.points)}
        fill="none"
        stroke={hue(HUE.ball)}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={bx} cy={-by} r={span * 0.014} fill={hue(HUE.ball)} />
    </svg>
  );
}

function OrbitPlay({
  c,
  onChange,
  held,
  preview = false,
  paused = false,
}: { c: Cannon; onChange?: (next: Cannon) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The preview fires its first shot at once; the page waits for "Fire".
  const [first] = useState<Sim>(() => (preview ? { ...aimed(previewShots(c)[0]), fired: true } : aimed(c)));
  const sim = useRef<Sim>(first);
  const [past, setPast] = useState<Shot[]>([]);
  const [frame, setFrame] = useState<{ shot: Shot; lastLap: Lap | null; fired: boolean }>(() => ({
    shot: first.shot,
    lastLap: null,
    fired: first.fired,
  }));
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [paceHere, setPace] = useState<Pace>(600);
  const pace = preview ? PREVIEW_PACE : paceHere;
  // The preview's next shot in its round, and how long the last one has rested.
  const round = useRef({ at: 1, rest: 0 });
  const show = held?.show;

  const draw = () => {
    const s = sim.current;
    setFrame({ shot: { ...s.shot, points: [...s.shot.points] }, lastLap: s.lastLap, fired: s.fired });
  };
  /** The shot in the picture put aside, faint, if it flew at all. */
  const keep = (into: Shot[]) => {
    const s = sim.current;
    return s.fired ? [...into, { ...s.shot, points: [...s.shot.points] }].slice(-KEPT) : into;
  };
  const fire = (shotC: Cannon, earlier: Shot[]) => {
    setPast(keep(earlier));
    sim.current = { ...aimed(shotC), fired: true };
    draw();
    setRunning(true);
  };
  const aim = (next: Cannon) => {
    setPast(keep(past));
    sim.current = aimed(next);
    draw();
    setRunning(false);
  };
  /** A fresh start: no shot in the picture, the ball in the cannon. */
  const reset = (next: Cannon) => {
    setPast([]);
    sim.current = aimed(next);
    draw();
    setRunning(false);
  };

  useFrameLoop(running, (dt) => {
    const s = sim.current;
    // A preview shot is over once it lands, leaves or has gone round once, as
    // in Newton's drawing; it rests a moment, the round's last one longer,
    // then the next is fired, and after the last the picture is cleared.
    if (preview && (s.shot.flight.outcome !== "flying" || s.lastLap)) {
      const shots = previewShots(c);
      round.current.rest += dt;
      if (round.current.rest < (round.current.at === 0 ? PREVIEW_REST_S : PREVIEW_REST_S / 4)) return;
      round.current.rest = 0;
      setPast(round.current.at === 0 ? [] : (earlier) => [...earlier, { ...s.shot, points: [...s.shot.points] }]);
      sim.current = { ...aimed(shots[round.current.at]), fired: true };
      round.current.at = (round.current.at + 1) % shots.length;
      draw();
      return;
    }
    s.owed += (dt * pace) / STEP_S;
    const steps = Math.floor(s.owed);
    s.owed -= steps;
    const lapped = step(s, steps);
    if (lapped || s.shot.flight.outcome === "away") show?.();
    if (!preview && s.shot.flight.outcome !== "flying") setRunning(false);
    draw();
  });

  // A check case's "Set it up": the mountain and the shot, and fired at once.
  useCheckSetting("orbit", (setting) => {
    if (preview) return false;
    const next = {
      height_m: settingNumber(setting, "height_m", c.height_m),
      speed_m_s: settingNumber(setting, "speed_m_s", c.speed_m_s),
    };
    onChange?.(next);
    fire(next, next.height_m === c.height_m ? past : []);
    return true;
  });

  // Fitted to the shots in it as they are fired, not to the slider as it
  // moves: a picture that widened as the speed passed the circle's would
  // give the answer away.
  const picture = useMemo(
    () =>
      frameOf([
        boxOf(c, false),
        ...(preview ? previewShots(c) : past.map((p) => p.c)).map((shotC) => boxOf(shotC, true)),
        boxOf(frame.shot.c, frame.fired),
      ]),
    [preview, c, past, frame.fired, frame.shot.c],
  );

  const view = <OrbitView c={frame.shot.c} past={past} shot={frame.shot} frame={picture} />;
  if (preview) return view;

  const refused = refusal(c) !== null;
  const { flight } = frame.shot;
  const circle = circularSpeedMS(c.height_m);
  const escape = escapeSpeedMS(c.height_m);
  const answered = held?.shown ?? false;
  let status: string | null = null;
  if (frame.fired && flight.outcome === "landed") {
    status = t("experiments.orbit.play.landed", {
      t: formatNumber(flight.t / 60, 1, locale),
      km: formatNumber(groundM(flight) / 1000, 0, locale),
    });
  } else if (flight.outcome === "away") {
    const back = periodS(frame.shot.c);
    status =
      back === null
        ? t("experiments.orbit.play.away_gone")
        : t("experiments.orbit.play.away_back", { h: formatNumber(back / 3600, 1, locale) });
  }
  return (
    <WidgetCard
      title={t("experiments.orbit.play.title")}
      hint={t("experiments.orbit.play.hint")}
      actions={
        <>
          <Button variant="accent" size="sm" disabled={refused} onClick={() => fire(c, past)}>
            <Flame className="size-4" aria-hidden />
            {t("experiments.orbit.play.fire")}
          </Button>
          <Button variant="secondary" size="sm" disabled={past.length === 0 && !frame.fired} onClick={() => reset(c)}>
            <Eraser className="size-4" aria-hidden />
            {t("experiments.orbit.play.clear")}
          </Button>
          <RunPauseButton
            running={running}
            onToggle={() => setRunning(!running)}
            disabled={!frame.fired || flight.outcome !== "flying"}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-4`}>
          <SpeedToggle
            speeds={PACES}
            value={paceHere}
            onChange={setPace}
            label={t("experiments.orbit.play.pace")}
            labelOf={(v) => t(`experiments.orbit.play.paces.${v}`)}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          {view}
          {status && (
            <p className="text-sm font-medium text-primary" role="status">
              {status}
            </p>
          )}
          {refused && (
            <p className="text-sm text-secondary" role="status">
              {t("experiments.orbit.play.refused")}
            </p>
          )}
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.orbit.play.speed")}
            unit="km/s"
            value={c.speed_m_s / 1000}
            min={SPEED_KM_S.min}
            max={SPEED_KM_S.max}
            step={0.01}
            digits={2}
            hint={t("experiments.orbit.play.speed_hint")}
            marks={
              answered
                ? [
                    { value: circle / 1000, label: t("experiments.orbit.play.circle") },
                    { value: escape / 1000, label: t("experiments.orbit.play.escape") },
                  ]
                : undefined
            }
            onChange={(v) => {
              const next = { ...c, speed_m_s: v * 1000 };
              onChange?.(next);
              aim(next);
            }}
          />
          <SliderField
            label={t("experiments.orbit.play.height")}
            unit="km"
            value={c.height_m / 1000}
            min={HEIGHT_KM.min}
            max={HEIGHT_KM.max}
            step={10}
            digits={0}
            hint={t("experiments.orbit.play.height_hint")}
            onChange={(v) => {
              const next = { ...c, height_m: v * 1000 };
              onChange?.(next);
              // Earlier shots started from another mountain: they go.
              reset(next);
            }}
          />
          <Figures
            tiles={[
              {
                key: "speed",
                label: t("experiments.orbit.figures.speed"),
                value: speedMS(flight) / 1000,
                digits: 2,
                unit: "km/s",
              },
              {
                key: "height",
                label: t("experiments.orbit.figures.height"),
                value: Math.max(0, heightM(flight)) / 1000,
                digits: 0,
                unit: "km",
              },
              { key: "time", label: t("experiments.orbit.figures.time"), value: flight.t / 60, digits: 1, unit: "min" },
              {
                key: "ground",
                label: t("experiments.orbit.figures.ground"),
                value: groundM(flight) / 1000,
                digits: 0,
                unit: "km",
              },
              { key: "laps", label: t("experiments.orbit.figures.laps"), value: flight.laps, digits: 0 },
              {
                key: "lap",
                label: t("experiments.orbit.figures.lap"),
                value: frame.lastLap ? frame.lastLap.period_s / 60 : null,
                digits: 1,
                unit: "min",
              },
              {
                key: "circle",
                label: t("experiments.orbit.figures.circle"),
                value: circle / 1000,
                digits: 2,
                unit: "km/s",
                held: !answered,
              },
              {
                key: "escape",
                label: t("experiments.orbit.figures.escape"),
                value: escape / 1000,
                digits: 2,
                unit: "km/s",
                held: !answered,
              },
            ]}
          />
          {held && <HeldAnswer held={held}>{null}</HeldAnswer>}
        </div>
      </div>
    </WidgetCard>
  );
}

/** The trick's chart: how low and how high the path goes, fired level at
 *  each speed from the reader's mountain, from a dropped ball to the escape. */
const CHART_SPEEDS = 160;
/** The chart's top: the picture's edge. */
const CHART_TOP_KM = (FAR_M - EARTH_RADIUS_M) / 1000;

function OrbitTrick({ c }: { c: Cannon | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const height = c?.height_m ?? null;
  const chart = useMemo(() => {
    if (height === null) return null;
    const escape = escapeSpeedMS(height);
    const rows = Array.from({ length: CHART_SPEEDS }, (_, i) => {
      const v = (escape * i) / CHART_SPEEDS;
      const r0 = EARTH_RADIUS_M + height;
      const far = farSideM({ height_m: height, speed_m_s: v }) ?? Infinity;
      const high = (Math.max(r0, far) - EARTH_RADIUS_M) / 1000;
      return {
        v: v / 1000,
        low: (Math.min(r0, far) - EARTH_RADIUS_M) / 1000,
        high: high <= CHART_TOP_KM ? high : null,
      };
    });
    const series = [
      { key: "high", label: t("experiments.orbit.chart.high"), color: hue(HUE.high) },
      { key: "low", label: t("experiments.orbit.chart.low"), color: hue(HUE.low) },
    ];
    return (
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={series}
          axes={[
            {
              id: "y",
              title: `${t("experiments.orbit.chart.height")} (km)`,
              format: (v) => formatNumber(v, 0, locale),
              domain: [-EARTH_RADIUS_M / 1000, CHART_TOP_KM],
            },
          ]}
          x={{
            key: "v",
            title: `${t("experiments.orbit.chart.speed")} (km/s)`,
            format: (v) => formatNumber(v, 1, locale),
          }}
          references={[
            { axis: "y", value: 0, label: t("experiments.orbit.chart.ground") },
            { axis: "x", value: circularSpeedMS(height) / 1000, label: t("experiments.orbit.chart.circle") },
          ]}
        />
        <StaticLegend entries={seriesLegendEntries(series)} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.orbit.chart.caption", { km: formatNumber(height / 1000, 0, locale) })}
        </figcaption>
      </figure>
    );
  }, [height, t, hue, locale]);
  if (!chart) return <LoadingState className="py-6" label={t("common.loading")} />;
  return (
    <>
      <p>{t("experiments.orbit.sweet.fall")}</p>
      <p>{t("experiments.orbit.sweet.lands")}</p>
      {chart}
      <p>{t("experiments.orbit.sweet.ellipse")}</p>
    </>
  );
}

function OrbitModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.orbit.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.orbit.model.intro")}</p>
      <Equation
        tex={String.raw`a = \frac{GM}{r^2}`}
        reads={t("experiments.orbit.model.gravity")}
        symbols={[
          { tex: "a", meaning: s("a"), unit: "m/s²" },
          { tex: "GM", meaning: s("gm"), unit: "m³/s²" },
          { tex: "r", meaning: s("r"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\frac{v_c^2}{r} = \frac{GM}{r^2} \quad\Rightarrow\quad v_c = \sqrt{\frac{GM}{r}}`}
        reads={t("experiments.orbit.model.circle")}
        symbols={[{ tex: "v_c", meaning: s("vc"), unit: "m/s" }]}
      />
      <Equation
        tex={String.raw`T = 2\pi\sqrt{\frac{r^3}{GM}}`}
        reads={t("experiments.orbit.model.period")}
        symbols={[{ tex: "T", meaning: s("t"), unit: "s" }]}
      />
      <Equation
        tex={String.raw`\varepsilon = \tfrac12\,v^2 - \frac{GM}{r}`}
        reads={t("experiments.orbit.model.energy")}
        symbols={[
          { tex: String.raw`\varepsilon`, meaning: s("eps"), unit: "J/kg" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`v_e = \sqrt{\frac{2\,GM}{r}} = \sqrt{2}\;v_c`}
        reads={t("experiments.orbit.model.escape")}
        symbols={[{ tex: "v_e", meaning: s("ve"), unit: "m/s" }]}
      />
    </>
  );
}

/** How the engine computes the shot: two coordinates, stepped together. */
function OrbitComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.orbit.symbols.${key}`);
  return (
    <>
      <Equation
        tex={String.raw`\ddot x = -\frac{GM\,x}{r^3}, \qquad \ddot y = -\frac{GM\,y}{r^3}, \qquad r = \sqrt{x^2 + y^2}`}
        reads={t("experiments.orbit.computed.system")}
        symbols={[
          { tex: "x", meaning: s("x"), unit: "m" },
          { tex: "y", meaning: s("y"), unit: "m" },
          { tex: "r", meaning: s("r"), unit: "m" },
          { tex: "GM", meaning: s("gm"), unit: "m³/s²" },
        ]}
      />
      <p>{t("experiments.orbit.computed.left_out")}</p>
    </>
  );
}
