import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUpFromLine, Hand, Power } from "lucide-react";
import { Button, ToggleGroup, useDebounce, useFrameLoop } from "@eifi1/ui-kit";
import { SliderField } from "@/shared/ui/slider-field";
import { WidgetCard } from "@/shared/ui/widget";
import type { CartPoleExhibitRequest } from "@/shared/types/experiments";
import { BuildPending } from "./build-pending";
import { CartPoleFigures, LimitsMap, MotionChart, type MotionRow } from "./cartpole-charts";
import { CartPoleComputed, CartPoleModel, CartPoleTrick } from "./cartpole-sections";
import { CartPoleView } from "./cartpole-views";
import { settingNumber, useCheckSetting, useTakeCheckRequest, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cartpole";
import { ExhibitFrame } from "./exhibit-frame";
import { useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { IconAction, RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  delay,
  design,
  fallen,
  LATENCY_MAX_S,
  RATE_MAX_HZ,
  RATE_MIN_HZ,
  topWeight,
  type Chain,
  type Controller,
} from "./simulate/cartpole";
import { atSample, between, nudged, swung, upright, type Twin } from "./simulate/cartpole-run";
import { tracking, type SwingPath } from "./simulate/cartpole-swing";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, and a quarter of it, where a swing-up can be followed. */
const SPEEDS = [1, 0.25] as const;
type Speed = (typeof SPEEDS)[number];
/** The chart's samples, s apart, and how much of the past it keeps, s. */
const ROW_EVERY_S = 0.05;
const KEPT_S = 10;
/** A nudge has played this long, s, before the answer to the page's question comes out. */
const TRIED_AFTER_S = 3;
/** The preview nudges its links this often, s. */
const PREVIEW_NUDGE_S = 4;

type Links = 1 | 2 | 3;
const LINKS: readonly Links[] = [1, 2, 3];

/** What the reader has set: how many links, the controller's rate and latency. */
interface Setup {
  links: Links;
  ctrl: Controller;
}

/** How a new play starts: balanced and nudged, or swinging up. */
type Start = "nudge" | "swing";

/** The loop's state, kept between frames. */
interface Live {
  twin: Twin;
  owed: number;
  clock: number;
  rows: MotionRow[];
  /** Sim time since the last nudge, s; `null` before the first. */
  since: number | null;
  /** Where the finger holds the top weight, m; `null` while it does not. */
  finger: [number, number] | null;
}

/** The finger's pull on the top weight: a spring of this stiffness, N/m, and
 *  this damping, N·s/m, from where the finger is to where the weight is. */
const FINGER_N_M = 20;
const FINGER_N_S_M = 1.5;

/** The finger's force on the top weight at the state `y`, N. */
function fingerForce(chain: Chain, finger: [number, number]) {
  return (y: readonly number[]): [number, number] => {
    const n = chain.links;
    const [x, h] = topWeight(chain, y);
    let vx = y[n + 1];
    let vh = 0;
    for (let k = 0; k < n; k++) {
      vx += chain.length_m * Math.cos(y[1 + k]) * y[n + 2 + k];
      vh -= chain.length_m * Math.sin(y[1 + k]) * y[n + 2 + k];
    }
    return [FINGER_N_M * (finger[0] - x) - FINGER_N_S_M * vx, FINGER_N_M * (finger[1] - h) - FINGER_N_S_M * vh];
  };
}

const linksOf = (value: number): Links => (value === 2 ? 2 : value === 3 ? 3 : 1);

function chainOf(data: CartPoleExhibitRequest, links: Links): Chain {
  return { links, length_m: data.chain.length_m, weight_kg: data.chain.weight_kg };
}

function pathOf(data: CartPoleExhibitRequest, links: Links): SwingPath | null {
  const path = data.paths.find((p) => p.links === links);
  return path ? { duration_s: path.duration_s, harmonics: path.harmonics, coefficients: path.coefficients } : null;
}

/** Whether the play is the check case's: its links, rate and latency. */
function isSetUp(setting: CheckSetting, setup: Setup): boolean {
  return (
    settingNumber(setting, "links", setup.links) === setup.links &&
    settingNumber(setting, "rate_hz", setup.ctrl.rate_hz) === setup.ctrl.rate_hz &&
    settingNumber(setting, "latency_ms", setup.ctrl.latency_s * 1000) / 1000 === setup.ctrl.latency_s
  );
}

/** The twin with as many inputs in flight as the controller's latency asks. */
function fitted(twin: Twin, ctrl: Controller): Twin {
  const d = delay(ctrl);
  if (twin.inFlight.length === d) return twin;
  const flight = twin.inFlight.slice(-d);
  return { ...twin, inFlight: [...new Array<number>(Math.max(0, d - flight.length)).fill(0), ...flight] };
}

function startOf(chain: Chain, ctrl: Controller, start: Start, nudgeNs: number): Twin {
  return start === "swing" ? swung(chain, ctrl) : nudged(chain, upright(chain, ctrl), nudgeNs);
}

/**
 * The inverted pendulum (`experiments.cartpole`): one, two or three links on
 * a cart, the controller's rate and latency as sliders, stepped sample by
 * sample by the browser port (`simulate/cartpole-run.ts`, held to the engine
 * by `simulate.test.ts`); the verdict and the closed loop's eigenvalue from
 * the same port, the swing-up paths and the map from the defaults. No route.
 */
export function CartPolePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.cartpole ?? null;
  const [chosen, setSetup] = useState<Setup | null>(null);
  const [session, setSession] = useState<{ n: number; start: Start }>({ n: 0, start: "nudge" });
  const held = useHeld();
  const setup =
    chosen ?? (data ? { links: 1 as Links, ctrl: { rate_hz: data.rate_hz, latency_s: data.latency_s } } : null);
  useTakeCheckRequest("cartpole", setup, (setting, current) => {
    const latency = settingNumber(setting, "latency_ms", current.ctrl.latency_s * 1000) / 1000;
    setSetup({
      links: linksOf(settingNumber(setting, "links", current.links)),
      ctrl: { rate_hz: settingNumber(setting, "rate_hz", current.ctrl.rate_hz), latency_s: latency },
    });
    setSession((s) => ({ n: s.n + 1, start: setting.start === "swing" ? "swing" : "nudge" }));
  });
  return (
    <ExhibitFrame
      exhibit="cartpole"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cartpole.at.cart")}</p>
          <p>{t("experiments.cartpole.at.push")}</p>
          <p>{t("experiments.cartpole.at.here")}</p>
        </>
      }
      whatHappens={<CartPoleModel />}
      computed={<CartPoleComputed />}
      sweetSpot={data ? <CartPoleTrick data={data} /> : null}
    >
      {defaults.isPending || !data || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CartPolePlay
          key={`${session.n}:${setup.links}`}
          data={data}
          setup={setup}
          start={session.n > 0 ? session.start : null}
          onSetup={setSetup}
          held={held}
        />
      )}
    </ExhibitFrame>
  );
}

/** One link balanced at the page's controller, nudged now and then, for the overview. */
export function CartPolePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.cartpole;
  return data ? (
    <CartPolePlay
      data={data}
      setup={{ links: 2, ctrl: { rate_hz: data.rate_hz, latency_s: data.latency_s } }}
      start="nudge"
      preview
      paused={paused}
    />
  ) : (
    <PreviewPending />
  );
}

/** The play's loop: the twin sample by sample, the finger's pull, the chart's rows. */
function useCartPole(
  data: CartPoleExhibitRequest,
  setup: Setup,
  start: Start | null,
  running: boolean,
  speed: number,
  held?: Held,
  preview = false,
) {
  const chain = useMemo(() => chainOf(data, setup.links), [data, setup.links]);
  const { ctrl } = setup;
  const dz = useMemo(() => design(chain, ctrl), [chain, ctrl]);
  const path = useMemo(() => pathOf(data, setup.links), [data, setup.links]);
  const [swinging, setSwinging] = useState(start === "swing");
  const track = useMemo(
    () => (swinging && path && chain.links > 1 ? tracking(chain, path, ctrl) : null),
    [swinging, path, chain, ctrl],
  );
  const [first] = useState(() => (start ? startOf(chain, ctrl, start, data.nudge_n_s) : upright(chain, ctrl)));
  const live = useRef<Live>({
    twin: first,
    owed: 0,
    clock: 0,
    rows: [],
    since: start === "nudge" ? 0 : null,
    finger: null,
  });
  const [frame, setFrame] = useState({ y: first.y, twin: first, rows: [] as MotionRow[] });
  const show = (l: Live) => setFrame({ y: l.twin.y, twin: l.twin, rows: l.rows });
  useFrameLoop(running, (dt) => {
    const l = live.current;
    l.twin = fitted(l.twin, ctrl);
    l.owed += dt * speed * ctrl.rate_hz;
    const force = l.finger ? fingerForce(chain, l.finger) : ([0, 0] as const);
    for (; l.owed >= 1; l.owed -= 1) {
      const [next, applied] = atSample(chain, ctrl, l.twin, dz, track);
      l.twin = between(chain, ctrl, next, applied, force);
      l.clock += 1 / ctrl.rate_hz;
      const last = l.rows[l.rows.length - 1];
      if (!last || l.clock - last.t >= ROW_EVERY_S) {
        const angles = l.twin.y
          .slice(1, chain.links + 1)
          .map((a) => (Math.atan2(Math.sin(a), Math.cos(a)) * 180) / Math.PI);
        l.rows = [...l.rows, { t: l.clock, a1: angles[0], a2: angles[1], a3: angles[2], x: 100 * l.twin.y[0] }].filter(
          (row) => row.t > l.clock - KEPT_S,
        );
      }
    }
    if (l.since !== null) {
      l.since += dt * speed;
      if (l.since > TRIED_AFTER_S) held?.show();
      if (preview && l.since > PREVIEW_NUDGE_S) {
        l.twin = fallen(chain, l.twin.y) ? upright(chain, ctrl) : nudged(chain, l.twin, data.nudge_n_s);
        l.since = 0;
      }
    }
    show(l);
  });
  const set = (twin: Twin, since: number | null = live.current.since) => {
    live.current = { ...live.current, twin, since };
    show(live.current);
  };
  return {
    chain,
    ctrl,
    frame,
    swingUp: () => {
      setSwinging(true);
      set(swung(chain, ctrl), null);
    },
    nudge: () => set(nudged(chain, live.current.twin, data.nudge_n_s), 0),
    upright: () => set(upright(chain, ctrl)),
    power: () => {
      const twin = live.current.twin;
      const on = twin.mode !== "off";
      set({ ...twin, mode: on || fallen(chain, twin.y) ? "off" : "balance", failed: "" });
    },
    hold: (point: [number, number] | null) => {
      live.current.finger = point;
    },
  };
}

function CartPolePlay({
  data,
  setup,
  start,
  onSetup,
  held,
  preview = false,
  paused = false,
}: {
  data: CartPoleExhibitRequest;
  setup: Setup;
  start: Start | null;
  onSetup?: (next: Setup) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const play = useCartPole(data, setup, start, running, preview ? 1 : speedHere, held, preview);
  const settled = useDebounce(setup, 250, { key: JSON.stringify(setup) });
  // Only once the page has set the case's links and controller: the page takes the request first.
  useCheckSetting("cartpole", (setting) => {
    if (preview || !isSetUp(setting, setup)) return false;
    setRunning(true);
    return true;
  });
  const view = (
    <CartPoleView
      chain={play.chain}
      y={play.frame.y}
      onHold={preview ? undefined : (point) => play.hold(point)}
      onLetGo={() => play.hold(null)}
    />
  );
  if (preview) return view;
  const act = (f: () => void) => () => {
    f();
    setRunning(true);
  };
  const p = (key: string) => t(`experiments.cartpole.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="accent" size="sm" onClick={act(play.swingUp)}>
            <ArrowUpFromLine className="size-4" aria-hidden />
            {p("swing")}
          </Button>
          <Button variant="secondary" size="sm" onClick={act(play.nudge)}>
            <Hand className="size-4" aria-hidden />
            {p("nudge")}
          </Button>
          <IconAction
            icon={Power}
            label={play.frame.twin.mode === "off" ? p("on") : p("off")}
            variant="secondary"
            onClick={act(play.power)}
          />
          <RestartButton labels={{ restart: p("upright") }} onClick={act(play.upright)} />
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.withSide}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("links")}
            labelPlacement="above"
            size="sm"
            value={String(setup.links)}
            onChange={(v: string) => onSetup?.({ ...setup, links: linksOf(Number(v)) })}
            options={LINKS.map((n) => ({ value: String(n), label: t(`experiments.cartpole.links.${n}`) }))}
          />
        </div>
        <div className={SIDE.views}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={p("rate")}
            unit="Hz"
            value={setup.ctrl.rate_hz}
            min={RATE_MIN_HZ}
            max={RATE_MAX_HZ}
            step={1}
            digits={0}
            log
            hint={p("rate_hint")}
            onChange={(v) =>
              onSetup?.({ ...setup, ctrl: { ...setup.ctrl, rate_hz: Math.min(RATE_MAX_HZ, Math.max(RATE_MIN_HZ, v)) } })
            }
          />
          <SliderField
            label={p("latency")}
            unit="ms"
            value={setup.ctrl.latency_s * 1000}
            min={0}
            max={LATENCY_MAX_S * 1000}
            step={1}
            digits={0}
            hint={p("latency_hint")}
            onChange={(v) =>
              onSetup?.({
                ...setup,
                ctrl: { ...setup.ctrl, latency_s: Math.min(LATENCY_MAX_S, Math.max(0, v / 1000)) },
              })
            }
          />
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
          <CartPoleFigures chain={play.chain} ctrl={settled.ctrl} y={play.frame.y} twin={play.frame.twin} held={held} />
        </div>
      </div>
      <div className="mt-4 space-y-4">
        <MotionChart rows={play.frame.rows} links={setup.links} />
        {(held?.shown ?? true) && <LimitsMap data={data} ctrl={setup.ctrl} />}
      </div>
    </WidgetCard>
  );
}
