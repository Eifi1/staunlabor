import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw, Zap } from "lucide-react";
import {
  Button,
  LoadingState,
  StaticLegend,
  Switch,
  ToggleGroup,
  seriesLegendEntries,
  useFrameLoop,
} from "@eifi1/ui-kit";
import { logAxis } from "@eifi1/ui-kit/chart";
import { Equation } from "@eifi1/ui-kit/math";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, useTakeCheckRequest } from "./check-setting";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { useRunning } from "./play";
import { SpeedToggle } from "./play-controls";
import { G } from "./simulate/constants";
import {
  PRESS_S,
  RAMP_S,
  STEP_S,
  advance,
  close,
  figures,
  floatHeightM,
  lagDeg,
  letGo,
  massKg,
  rest,
  steady,
  type Coil,
  type Ring,
  type State,
} from "./simulate/ring";
import { SIDE, STAGE, VIEW_FRAME } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The exhibit's four rings, in the order the defaults give them. */
const KINDS = ["aluminium", "copper", "slit", "cold"] as const;
type Kind = (typeof KINDS)[number];

/** Real time, a quarter, and a twentieth: at that the mains' 50 Hz is 2.5 Hz,
 *  and the currents' directions can be followed in the close-up. */
const SPEEDS = [1, 0.25, 0.05] as const;
type Speed = (typeof SPEEDS)[number];

/** The hues: the coil's current, the ring's, and each ring's line. */
const HUE = { coil: 1, ring: 0, aluminium: 2, copper: 3, slit: 6, cold: 4 } as const;

/** The tall view: up to this height above the coil, m. */
const FLIGHT_TOP_M = 3;
/** The close-up: this far above the coil's top, m. */
const CLOSE_TOP_M = 0.16;
/** The voltage slider, V. */
const VOLTS = { min: 20, max: 230 } as const;

/** The scope: a point every this many steps (0.5 ms), the last this many
 *  points kept, two cycles of 50 Hz shown from a rising zero of the coil's
 *  current, as an oscilloscope triggers. */
const SCOPE_EVERY = 5;
const SCOPE_KEPT = 200;
const SCOPE_SHOWN = 80;
/** One cycle of points, for the rms tiles. */
const CYCLE_POINTS = 40;
/** The scope redraws at most this often, s: a chart is no 60-frame drawing. */
const SCOPE_REDRAW_S = 0.1;
/** The most steps a frame takes, so a tab come back to does not hang. */
const MOST_STEPS = 4000;
/** Below this current in the ring, A, with the switch open and the ring on the
 *  coil, nothing is left to draw: the clock stops. */
const QUIET_A = 1e-3;

/** The preview: the rings in turn, each pressed, flown, landed and rested. */
const PREVIEW_ORDER: Kind[] = ["aluminium", "copper", "cold", "slit"];
const PREVIEW_REST_S = 0.8;

/** The trick's chart: heights from the coil's top, cm, and the rings that
 *  feel a push (the slit ring feels none, nothing a logarithmic axis can draw). */
const CHART_CM = Array.from({ length: 81 }, (_, k) => k * 0.2);
const LIFTING = ["aluminium", "copper", "cold"] as const;

type Mode = "idle" | "press" | "hold";

interface Scope {
  t: number[];
  coil: number[];
  ring: number[];
}

/** The play's state between frames. */
interface Sim {
  state: State;
  mode: Mode;
  /** Steps owed to the clock, a fraction of one carried over. */
  owed: number;
  /** Steps since the page opened, the scope's clock. */
  steps: number;
  /** The highest the ring has come since the last press or hold. */
  peak: number;
  scope: Scope;
  /** Since the scope was last drawn, s. */
  drawn: number;
  /** The preview: the ring in turn, and how long it has rested. */
  turn: number;
  rested: number;
}

const fresh = (): Sim => ({
  state: rest(),
  mode: "idle",
  owed: 0,
  steps: 0,
  peak: 0,
  scope: { t: [], coil: [], ring: [] },
  drawn: 0,
  turn: 0,
  rested: 0,
});

/** What a frame shows. */
interface Shown {
  z: number;
  peak: number;
  closed: boolean;
  opening: boolean;
  mode: Mode;
  since: number;
  coil: number;
  ring: number;
  scope: Scope;
}

const shownOf = (sim: Sim): Shown => ({
  z: sim.state.z_m,
  peak: sim.peak,
  closed: sim.state.closed,
  opening: sim.state.opening,
  mode: sim.mode,
  since: sim.state.since_s,
  coil: sim.state.coil_a,
  ring: sim.state.ring_a,
  scope: { t: [...sim.scope.t], coil: [...sim.scope.coil], ring: [...sim.scope.ring] },
});

/** Two cycles of the scope from its latest rising zero of the coil's current
 *  that has two cycles after it; the last two cycles where there is none. */
function triggered(scope: Scope): { ms: number; coil: number; ring: number }[] {
  const n = scope.t.length;
  if (n < 2) return [];
  let from = Math.max(0, n - SCOPE_SHOWN);
  for (let k = n - SCOPE_SHOWN; k > 0; k--) {
    if (scope.coil[k - 1] < 0 && scope.coil[k] >= 0) {
      from = k;
      break;
    }
  }
  return scope.t.slice(from, from + SCOPE_SHOWN).map((t, j) => ({
    ms: (t - scope.t[from]) * 1000,
    coil: scope.coil[from + j],
    ring: scope.ring[from + j] / 1000,
  }));
}

/** The rms of the last cycle the scope holds. */
function rms(values: number[]): number {
  const last = values.slice(-CYCLE_POINTS);
  return last.length ? Math.sqrt(last.reduce((s, v) => s + v * v, 0) / last.length) : 0;
}

/**
 * The jumping ring (`experiments.ring`): a coil and a ring coupled through an
 * iron core, both circuits and the ring's flight stepped by the browser port
 * (`simulate/ring.ts`, held to the engine by `simulate.test.ts`) 200 times a
 * cycle of the mains; the float heights and the trick's chart are the port's
 * phasors. No route.
 */
export function RingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.ring;
  const [voltage, setVoltage] = useState<number | null>(null);
  const [kind, setKind] = useState<Kind>("aluminium");
  const coil: Coil | null = data ? { ...data.coil, voltage_v: voltage ?? data.coil.voltage_v } : null;
  const rings = (data?.rings ?? null) as Ring[] | null;
  // A check case's "Set it up": the mains' voltage here; the ring and the
  // switch are the twin's.
  useTakeCheckRequest("ring", coil, (s, built) => setVoltage(settingNumber(s, "voltage_v", built.voltage_v)));
  return (
    <ExhibitFrame
      exhibit="ring"
      atTheExhibit={
        <>
          <p>{t("experiments.ring.at.build")}</p>
          <p>{t("experiments.ring.at.press")}</p>
          <p>{t("experiments.ring.at.float")}</p>
        </>
      }
      whatHappens={<RingModel />}
      computed={<RingComputed />}
      sweetSpot={
        coil && rings ? (
          <RingTrick coil={coil} rings={rings} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !coil || !rings ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          {/* Another voltage is another exhibit: the ring goes back on the coil. */}
          <RingPlay key={coil.voltage_v} coil={coil} rings={rings} kind={kind} onKind={setKind} />
          <RingBuild coil={coil} ring={rings[KINDS.indexOf(kind)]} kind={kind} onVoltage={setVoltage} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The four rings pressed in turn, flying and landing, again and again. */
export function RingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.ring;
  return data ? (
    <RingPlay coil={data.coil} rings={data.rings as Ring[]} kind="aluminium" preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

/** A ring's colour in the drawings. */
function ringFill(kind: Kind, hue: (i: number) => string): string {
  return kind === "slit" ? hue(HUE.aluminium) : hue(HUE[kind]);
}

/** The coil with its core standing up out of it and the ring, up to three
 *  metres, with the highest point of this flight. */
function FlightView({ kind, z, peak }: { kind: Kind; z: number; peak: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const ground = 200;
  const scale = 174 / FLIGHT_TOP_M;
  const top = ground - 12;
  const y = (m: number) => top - Math.min(m, FLIGHT_TOP_M) * scale;
  const above = z > FLIGHT_TOP_M;
  return (
    <svg
      viewBox="0 0 160 210"
      role="img"
      aria-label={t("experiments.ring.view")}
      className={`${VIEW_FRAME} ${STAGE.wide}`}
    >
      {[0, 1, 2, 3].map((m) => (
        <g key={m}>
          <line x1={26} x2={30} y1={y(m)} y2={y(m)} stroke="currentColor" vectorEffect="non-scaling-stroke" />
          <text x={23} y={y(m) + 3} fontSize={8} textAnchor="end" fill="currentColor">
            {`${m} m`}
          </text>
        </g>
      ))}
      <line x1={30} x2={30} y1={y(0)} y2={y(FLIGHT_TOP_M)} stroke="currentColor" strokeOpacity={0.4} />
      <line x1={8} x2={152} y1={ground} y2={ground} stroke="currentColor" />
      {/* The core, a long iron rod, and the coil round its foot. */}
      <rect x={75} y={y(0.6)} width={10} height={ground - y(0.6)} className="fill-current" fillOpacity={0.3} />
      <rect x={62} y={top} width={36} height={ground - top} rx={1.5} fill={hue(HUE.coil)} fillOpacity={0.55} />
      {peak > 0.005 && (
        <g>
          <line
            x1={40}
            x2={150}
            y1={y(peak)}
            y2={y(peak)}
            stroke="currentColor"
            strokeDasharray="3 2"
            vectorEffect="non-scaling-stroke"
          />
          <text x={150} y={y(peak) - 3} fontSize={8} textAnchor="end" fill="currentColor">
            {`${formatNumber(peak, 2, locale)} m`}
          </text>
        </g>
      )}
      {/* The ring edge on; the slit one in two pieces, its cut a gap. */}
      {(kind === "slit"
        ? [
            [64, 21],
            [87, 9],
          ]
        : [[64, 32]]
      ).map(([x, width]) => (
        <rect
          key={x}
          x={x}
          y={y(z) - 4}
          width={width}
          height={4}
          rx={1}
          fill={ringFill(kind, hue)}
          stroke="currentColor"
          strokeWidth={0.6}
        />
      ))}
      {above && (
        <text x={80} y={y(FLIGHT_TOP_M) - 8} fontSize={8} textAnchor="middle" fill="currentColor">
          {`↑ ${formatNumber(z, 2, locale)} m`}
        </text>
      )}
    </svg>
  );
}

/** The coil's top, the core and the ring up close, the ring's float height
 *  dashed; in slow motion the currents' directions, out of the page (•) or
 *  into it (×), the coil's on the left of its windings and the ring's beside it. */
function CloseUp({
  kind,
  z,
  float,
  coilA,
  ringA,
  directions,
}: {
  kind: Kind;
  z: number;
  float: number | null;
  coilA: number;
  ringA: number;
  directions: boolean;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  // 750 px a metre, the coil's top at 170.
  const scale = 750;
  const top = 170;
  const y = (m: number) => top - m * scale;
  const ringY = y(Math.min(z, CLOSE_TOP_M + 0.05));
  const ringH = 0.02 * scale;
  const mark = (x: number, cy: number, current: number, color: string) =>
    Math.abs(current) > 1e-9 ? (
      <text x={x} y={cy + 3} fontSize={9} textAnchor="middle" fill={color} fontWeight={700}>
        {current > 0 ? "•" : "×"}
      </text>
    ) : null;
  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label={t("experiments.ring.closeup")}
      className={`aspect-square ${VIEW_FRAME}`}
    >
      {[0, 5, 10, 15].map((cm) => (
        <g key={cm}>
          <line x1={14} x2={18} y1={y(cm / 100)} y2={y(cm / 100)} stroke="currentColor" />
          <text x={12} y={y(cm / 100) + 3} fontSize={7} textAnchor="end" fill="currentColor">
            {`${cm}`}
          </text>
        </g>
      ))}
      <text x={4} y={8} fontSize={7} fill="currentColor">
        cm
      </text>
      {/* The core, through the coil and out of the picture. */}
      <rect x={88} y={0} width={24} height={200} className="fill-current" fillOpacity={0.25} />
      {/* The coil's windings either side of the core, its top at the ring's zero. */}
      {[62.5, 112.75].map((x) => (
        <rect key={x} x={x} y={top} width={24.75} height={30} fill={hue(HUE.coil)} fillOpacity={0.55} />
      ))}
      {directions && (
        <>
          {mark(75, top + 15, coilA, hue(HUE.coil))}
          {mark(125, top + 15, -coilA, hue(HUE.coil))}
        </>
      )}
      {float !== null && float <= CLOSE_TOP_M && (
        <g>
          <line
            x1={30}
            x2={196}
            y1={y(float)}
            y2={y(float)}
            stroke="currentColor"
            strokeDasharray="3 2"
            vectorEffect="non-scaling-stroke"
          />
          <text x={196} y={y(float) - 3} fontSize={7} textAnchor="end" fill="currentColor">
            {`${formatNumber(float * 100, 1, locale)} cm`}
          </text>
        </g>
      )}
      {z <= CLOSE_TOP_M + 0.05 ? (
        <>
          {[80.5, 113.5].map((x) => (
            <rect
              key={x}
              x={x}
              y={ringY - ringH}
              width={6}
              height={ringH}
              fill={ringFill(kind, hue)}
              stroke="currentColor"
              strokeWidth={0.6}
            />
          ))}
          {directions && kind !== "slit" && (
            <>
              {mark(83.5, ringY - ringH / 2, ringA, hue(HUE.ring))}
              {mark(116.5, ringY - ringH / 2, -ringA, hue(HUE.ring))}
            </>
          )}
        </>
      ) : (
        <text x={100} y={12} fontSize={8} textAnchor="middle" fill="currentColor">
          {`↑ ${formatNumber(z, 2, locale)} m`}
        </text>
      )}
    </svg>
  );
}

/** The two currents on a scope, triggered on the coil's: amperes in the coil,
 *  kiloamperes in the ring. */
function ScopeChart({ rows, lag }: { rows: { ms: number; coil: number; ring: number }[]; lag: number | null }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const series = [
    { key: "coil", label: t("experiments.ring.scope.coil"), color: hue(HUE.coil), axis: "coil" },
    { key: "ring", label: t("experiments.ring.scope.ring"), color: hue(HUE.ring), axis: "ring" },
  ];
  return (
    <figure className="space-y-1">
      <SeriesChart
        rows={rows}
        series={series}
        axes={[
          {
            id: "coil",
            title: `${t("experiments.ring.scope.coil_axis")} (A)`,
            orientation: "left",
            format: (v) => formatNumber(v, 0, locale),
          },
          {
            id: "ring",
            title: `${t("experiments.ring.scope.ring_axis")} (kA)`,
            orientation: "right",
            format: (v) => formatNumber(v, 1, locale),
          },
        ]}
        x={{
          key: "ms",
          title: `${t("experiments.ring.scope.time")} (ms)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
      />
      <StaticLegend entries={seriesLegendEntries(series)} />
      <figcaption className="text-caption text-muted">
        {lag === null
          ? t("experiments.ring.scope.none")
          : t("experiments.ring.scope.caption", { lag: formatNumber(90 + lag, 0, locale) })}
      </figcaption>
    </figure>
  );
}

function RingPlay({
  coil,
  rings,
  kind,
  onKind,
  preview = false,
  paused = false,
}: { coil: Coil; rings: Ring[]; kind: Kind; onKind?: (next: Kind) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The first frame from a fresh sim of its own: the ref is not read in a render.
  const [first] = useState<Sim>(fresh);
  const sim = useRef<Sim>(first);
  const [shown, setShown] = useState<Shown>(() => shownOf(first));
  const [scopeRows, setScopeRows] = useState<{ ms: number; coil: number; ring: number }[]>([]);
  const [best, setBest] = useState<Record<Kind, number | null>>({
    aluminium: null,
    copper: null,
    slit: null,
    cold: null,
  });
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? 1 : speedHere;
  const [previewKind, setPreviewKind] = useState<Kind>(PREVIEW_ORDER[0]);
  const here = preview ? previewKind : kind;
  const ring = rings[KINDS.indexOf(here)];
  const float = useMemo(() => floatHeightM(coil, ring), [coil, ring]);
  const lag = useMemo(() => lagDeg(coil, ring), [coil, ring]);

  const draw = (rows: boolean) => {
    setShown(shownOf(sim.current));
    if (rows) setScopeRows(triggered(sim.current.scope));
  };
  const press = () => {
    const s = sim.current;
    if (s.state.closed) return;
    s.state = close(s.state, 0.0);
    s.mode = "press";
    s.peak = s.state.z_m;
    setRunning(true);
    draw(false);
  };
  const hold = (on: boolean) => {
    const s = sim.current;
    if (on && !s.state.closed) {
      s.state = close(s.state, RAMP_S);
      s.mode = "hold";
      s.peak = s.state.z_m;
      setRunning(true);
    } else if (!on) {
      s.state = letGo(s.state);
    }
    draw(false);
  };
  const reset = () => {
    sim.current = fresh();
    draw(true);
    setRunning(false);
  };
  const choose = (next: Kind) => {
    sim.current = fresh();
    draw(true);
    setRunning(false);
    onKind?.(next);
  };

  useFrameLoop(running, (dt) => {
    const s = sim.current;
    if (preview && s.mode === "idle") {
      // The preview presses the next ring once the last has rested.
      s.rested += dt;
      if (s.rested < PREVIEW_REST_S) return;
      s.rested = 0;
      const next = PREVIEW_ORDER[s.turn % PREVIEW_ORDER.length];
      s.turn += 1;
      s.state = close(rest(), 0.0);
      s.mode = "press";
      s.peak = 0;
      setPreviewKind(next);
      return;
    }
    s.owed += (dt * speed) / STEP_S;
    const steps = Math.min(Math.floor(s.owed), MOST_STEPS);
    s.owed = Math.min(s.owed - steps, 1);
    for (let n = 0; n < steps; n++) {
      if (s.mode === "press" && s.state.closed && !s.state.opening && s.state.since_s >= PRESS_S) {
        s.state = letGo(s.state);
      }
      s.state = advance(coil, ring, s.state);
      s.steps += 1;
      s.peak = Math.max(s.peak, s.state.z_m);
      if (s.steps % SCOPE_EVERY === 0) {
        s.scope.t.push(s.steps * STEP_S);
        s.scope.coil.push(s.state.coil_a);
        s.scope.ring.push(s.state.ring_a);
        if (s.scope.t.length > SCOPE_KEPT) {
          s.scope.t.shift();
          s.scope.coil.shift();
          s.scope.ring.shift();
        }
      }
    }
    const st = s.state;
    const quiet = !st.closed && st.z_m === 0 && st.v_m_s === 0 && Math.abs(st.ring_a) < QUIET_A;
    if (s.mode === "press" && !preview) {
      const reached = s.peak;
      setBest((b) => ((b[kind] ?? -1) < reached ? { ...b, [kind]: reached } : b));
    }
    if (quiet && s.mode !== "idle") {
      s.mode = "idle";
      if (!preview) setRunning(false);
    }
    s.drawn += dt;
    const rows = s.drawn >= SCOPE_REDRAW_S || s.mode === "idle";
    if (rows) s.drawn = 0;
    draw(rows);
  });

  // A check case's "Set it up": the case's ring, then a press or the switch held.
  useCheckSetting("ring", (setting) => {
    // Another voltage builds the twin anew (the page's key): that twin takes it.
    if (preview || settingNumber(setting, "voltage_v", coil.voltage_v) !== coil.voltage_v) return false;
    const wanted = KINDS.find((k) => k === setting.ring) ?? kind;
    // A new ring starts on the coil, the switch open; the steps that follow
    // take the new ring from the next frame on.
    if (wanted !== kind) choose(wanted);
    if (setting.start === "press") press();
    else if (setting.start === "hold") hold(true);
    return true;
  });

  const views = (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <figure className="space-y-1">
        <FlightView kind={here} z={shown.z} peak={shown.peak} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.ring.play.flight_caption")}
          </figcaption>
        )}
      </figure>
      {!preview && (
        <figure className="space-y-1">
          <CloseUp kind={here} z={shown.z} float={float} coilA={shown.coil} ringA={shown.ring} directions={speed < 1} />
          <figcaption className="text-center text-caption text-muted">
            {float === null
              ? t("experiments.ring.play.close_none")
              : t("experiments.ring.play.close_caption", { cm: formatNumber(float * 100, 1, locale) })}
          </figcaption>
        </figure>
      )}
    </div>
  );
  if (preview) return views;

  const held = shown.mode === "hold";
  let status = t("experiments.ring.play.waiting");
  if (kind === "slit" && shown.mode !== "idle") status = t("experiments.ring.play.still");
  else if (held && !shown.closed) status = t("experiments.ring.play.released");
  else if (held && shown.since < RAMP_S) status = t("experiments.ring.play.ramping");
  else if (held && float === null) status = t("experiments.ring.play.too_heavy");
  else if (held && float !== null)
    status = t("experiments.ring.play.floating", { cm: formatNumber(float * 100, 1, locale) });
  else if (shown.peak > 0) status = t("experiments.ring.play.flew", { m: formatNumber(shown.peak, 2, locale) });
  return (
    <WidgetCard
      title={t("experiments.ring.play.title")}
      hint={t("experiments.ring.play.hint")}
      actions={
        <>
          <Button variant="accent" size="sm" disabled={shown.closed} onClick={press}>
            <Zap className="size-4" aria-hidden />
            {t("experiments.ring.play.press")}
          </Button>
          <Button variant="secondary" size="sm" onClick={reset}>
            <RotateCcw className="size-4" aria-hidden />
            {t("experiments.ring.play.reset")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap gap-4`}>
          <ToggleGroup
            label={t("experiments.ring.play.ring")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={kind}
            onChange={(v: string) => choose(KINDS.find((k) => k === v) ?? kind)}
            options={KINDS.map((k) => ({ value: k, label: t(`experiments.ring.kinds.${k}`) }))}
          />
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          {views}
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ScopeChart rows={scopeRows} lag={lag} />
        </div>
        <div className={SIDE.column}>
          <Switch
            label={t("experiments.ring.play.hold")}
            description={t("experiments.ring.play.hold_hint")}
            checked={held && shown.closed && !shown.opening}
            disabled={shown.mode === "press"}
            onCheckedChange={hold}
          />
          <Figures
            tiles={[
              { key: "z", label: t("experiments.ring.figures.z"), value: shown.z * 100, digits: 1, unit: "cm" },
              { key: "peak", label: t("experiments.ring.figures.peak"), value: shown.peak, digits: 2, unit: "m" },
              {
                key: "coil",
                label: t("experiments.ring.figures.coil"),
                value: rms(shown.scope.coil),
                digits: 1,
                unit: "A",
              },
              {
                key: "ring",
                label: t("experiments.ring.figures.ring"),
                value: rms(shown.scope.ring) / 1000,
                digits: 2,
                unit: "kA",
              },
            ]}
          />
          <Figures
            title={t("experiments.ring.play.best")}
            tiles={KINDS.map((k) => ({
              key: k,
              label: t(`experiments.ring.kinds.${k}`),
              value: best[k],
              digits: 2,
              unit: "m",
            }))}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

function RingBuild({
  coil,
  ring,
  kind,
  onVoltage,
}: {
  coil: Coil;
  ring: Ring;
  kind: Kind;
  onVoltage: (next: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(coil, ring), [coil, ring]);
  return (
    <WidgetCard title={t("experiments.ring.change.title")} hint={t("experiments.ring.change.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.ring.change.voltage")}
          unit="V"
          value={coil.voltage_v}
          min={VOLTS.min}
          max={VOLTS.max}
          step={5}
          digits={0}
          hint={t("experiments.ring.change.voltage_hint")}
          onChange={onVoltage}
        />
      </div>
      <p className="text-sm font-medium text-primary" role="status">
        {shown.float_height_m === null
          ? t(kind === "slit" ? "experiments.ring.change.slit" : "experiments.ring.change.heavy", {
              ring: t(`experiments.ring.kinds.${kind}`),
            })
          : t("experiments.ring.change.status", {
              ring: t(`experiments.ring.kinds.${kind}`),
              m: formatNumber(shown.launch_height_m, 2, locale),
              cm: formatNumber(shown.float_height_m * 100, 1, locale),
            })}
      </p>
      <Figures
        tiles={[
          { key: "mass", label: t("experiments.ring.figures.mass"), value: shown.mass_kg * 1000, digits: 0, unit: "g" },
          {
            key: "resistance",
            label: t("experiments.ring.figures.resistance"),
            value: shown.resistance_ohm === null ? null : shown.resistance_ohm * 1e6,
            digits: 1,
            unit: "µΩ",
          },
          {
            key: "inductance",
            label: t("experiments.ring.figures.inductance"),
            value: shown.self_inductance_h * 1e6,
            digits: 3,
            unit: "µH",
          },
          { key: "lag", label: t("experiments.ring.figures.lag"), value: shown.lag_deg, digits: 1, unit: "°" },
          {
            key: "push",
            label: t("experiments.ring.figures.push"),
            value: shown.push_per_weight,
            digits: 0,
            unit: "×",
          },
          {
            key: "float",
            label: t("experiments.ring.figures.float"),
            value: shown.float_height_m === null ? null : shown.float_height_m * 100,
            digits: 1,
            unit: "cm",
          },
          {
            key: "launch",
            label: t("experiments.ring.figures.launch"),
            value: shown.launch_height_m,
            digits: 2,
            unit: "m",
          },
          {
            key: "tau",
            label: t("experiments.ring.figures.tau"),
            value: shown.time_constant_s === null ? null : shown.time_constant_s * 1000,
            digits: 1,
            unit: "ms",
          },
        ]}
      />
    </WidgetCard>
  );
}

function RingModel() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.ring.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.ring.model.intro")}</p>
      <Equation
        tex={String.raw`L_2\,\frac{dI_2}{dt} + R\,I_2 = -M\,\frac{dI_1}{dt}`}
        reads={t("experiments.ring.model.ring")}
        symbols={[
          { tex: "I_1", meaning: s("i1"), unit: "A" },
          { tex: "I_2", meaning: s("i2"), unit: "A" },
          { tex: "L_2", meaning: s("l2"), unit: "H" },
          { tex: "R", meaning: s("r"), unit: "Ω" },
          { tex: "M", meaning: s("m_mutual"), unit: "H" },
          { tex: "t", meaning: s("t"), unit: "s" },
        ]}
      />
      <Equation
        tex={String.raw`\varphi = \arctan\frac{\omega\,L_2}{R}`}
        reads={t("experiments.ring.model.lag")}
        symbols={[
          { tex: String.raw`\varphi`, meaning: s("phi"), unit: "°" },
          { tex: String.raw`\omega`, meaning: s("omega"), unit: "1/s" },
        ]}
      />
      <Equation
        tex={String.raw`F = I_1\,I_2\,\frac{dM}{dz}`}
        reads={t("experiments.ring.model.force")}
        symbols={[
          { tex: "F", meaning: s("f"), unit: "N" },
          { tex: "z", meaning: s("z"), unit: "m" },
        ]}
      />
      <Equation
        tex={String.raw`\langle F\rangle = I_1^2\,\frac{\omega^2 L_2\,M\,\left(-\frac{dM}{dz}\right)}{R^2 + \omega^2 L_2^2}`}
        reads={t("experiments.ring.model.mean")}
        symbols={[
          { tex: String.raw`\langle F\rangle`, meaning: s("mean"), unit: "N" },
          { tex: "I_1", meaning: s("i1_rms"), unit: "A" },
        ]}
      />
      <Equation
        tex={String.raw`M(z) = k\,\sqrt{L_1 L_2}\;e^{-z/\ell}, \qquad \langle F\rangle(z_s) = m\,g`}
        reads={t("experiments.ring.model.float")}
        symbols={[
          { tex: "k", meaning: s("k"), unit: "1" },
          { tex: "L_1", meaning: s("l1"), unit: "H" },
          { tex: String.raw`\ell`, meaning: s("ell"), unit: "m" },
          { tex: "z_s", meaning: s("zs"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: "g", meaning: s("g"), unit: "m/s²" },
        ]}
      />
      <Equation
        tex={String.raw`R = \rho\,\frac{2\pi a}{w\,h}`}
        reads={t("experiments.ring.model.cold")}
        symbols={[
          { tex: String.raw`\rho`, meaning: s("rho"), unit: "Ω·m" },
          { tex: "a", meaning: s("a"), unit: "m" },
          { tex: "w", meaning: s("w"), unit: "m" },
          { tex: "h", meaning: s("h"), unit: "m" },
        ]}
      />
    </>
  );
}

/** How the engine computes the press: both circuits and the ring as one system. */
function RingComputed() {
  const { t } = useTranslation();
  const s = (key: string) => t(`experiments.ring.symbols.${key}`);
  return (
    <>
      <p>{t("experiments.ring.computed.intro")}</p>
      <Equation
        tex={String.raw`\begin{aligned} L_1\dot I_1 + M\dot I_2 &= u(t) - R_1 I_1 - M'\,v\,I_2 \\ M\dot I_1 + L_2\dot I_2 &= -R\,I_2 - M'\,v\,I_1 \end{aligned}`}
        reads={t("experiments.ring.computed.circuits")}
        symbols={[
          { tex: "u", meaning: s("u"), unit: "V" },
          { tex: "R_1", meaning: s("r1"), unit: "Ω" },
          { tex: "M'", meaning: s("m_prime"), unit: "H/m" },
          { tex: "v", meaning: s("v"), unit: "m/s" },
        ]}
      />
      <Equation
        tex={String.raw`\dot z = v, \qquad m\,\dot v = I_1 I_2\,M'(z) - m\,g - \mu\,m\,g\,\operatorname{sgn} v`}
        reads={t("experiments.ring.computed.motion")}
        symbols={[
          { tex: "z", meaning: s("z"), unit: "m" },
          { tex: "m", meaning: s("m"), unit: "kg" },
          { tex: String.raw`\mu`, meaning: s("mu"), unit: "1" },
        ]}
      />
      <p>{t("experiments.ring.computed.switch")}</p>
      <p>{t("experiments.ring.computed.build")}</p>
      <p>{t("experiments.ring.computed.left_out")}</p>
    </>
  );
}

/** The trick: the held ring's average push over its weight against its height,
 *  on a logarithmic scale; where a line crosses 1 the ring floats. */
function RingTrick({ coil, rings }: { coil: Coil; rings: Ring[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(
    () =>
      CHART_CM.map((cm) => {
        const row: Record<string, number | null> = { cm };
        for (const k of LIFTING) {
          const ring = rings[KINDS.indexOf(k)];
          // The kit's logarithmic axis takes the logarithm: 0 is the weight.
          const share = steady(coil, ring, cm / 100).force_n / (massKg(ring) * G);
          row[k] = share > 0 ? Math.log10(share) : null;
        }
        return row;
      }),
    [coil, rings],
  );
  const series = LIFTING.map((k) => ({ key: k, label: t(`experiments.ring.kinds.${k}`), color: hue(HUE[k]) }));
  return (
    <>
      <p>{t("experiments.ring.sweet.lag")}</p>
      <p>{t("experiments.ring.sweet.copper")}</p>
      <p>{t("experiments.ring.sweet.cold")}</p>
      <figure className="space-y-1">
        <SeriesChart
          rows={rows}
          series={series}
          axes={[logAxis({ id: "y", title: t("experiments.ring.chart.push"), locale })]}
          x={{
            key: "cm",
            title: `${t("experiments.ring.chart.height")} (cm)`,
            format: (v) => formatNumber(v, 0, locale),
          }}
          references={[{ axis: "y", value: 0, label: t("experiments.ring.chart.weight") }]}
        />
        <StaticLegend entries={seriesLegendEntries(series)} />
        <figcaption className="text-center text-caption text-muted">
          {t("experiments.ring.chart.caption", { v: formatNumber(coil.voltage_v, 0, locale) })}
        </figcaption>
      </figure>
    </>
  );
}
