import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/terrella";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  MAX_ENERGY_EV,
  MAX_FIELD_T,
  MIN_ENERGY_EV,
  MIN_FIELD_T,
  MOST_TILT_DEG,
  SEED,
  figures,
  fly,
  frame,
  latitudeDeg,
  launch,
  type Frame,
  type Terrella,
  type Vec,
} from "./simulate/terrella";
import { SIDE } from "./stage";
import { TerrellaComputed, TerrellaModel, TerrellaTrick } from "./terrella-sections";
import { LatitudeView, PoleView, SideView, type Strike, type Trail } from "./terrella-views";
import { useExperimentsDefaults } from "./use-experiments";
import { RestartButton, RunPauseButton } from "./play-controls";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.terrella.play.status",
  widest: {
    flying: { sent: "0'000" },
    struck: { struck: "000", sent: "00'000" },
  },
};

/** Electrons sent a second, and at most this many in one frame (a tab in the background). */
const RATE = 1000;
const MOST_PER_FRAME = 60;
/** The stream stops after this many. */
const MOST_SENT = 100_000;
/** How fast the drawing's electrons fly, globe radii a second: their real speed is some 20 000 km/s. */
const SPEED = 10;
/** A drawn electron's tail, globe radii; its path kept every this many steps. */
const TAIL = 5;
const KEEP = 4;
/** At most this many drawn at once, this many of them striking; of the others every this-many-th is drawn. */
const MOST_TRAILS = 24;
const MOST_STRIKING = 10;
const DRAW_EVERY = 40;

interface Flying {
  /** Whether it ends on the globe. */
  hit: boolean;
  path: Vec[];
  /** The length flown to each kept point, globe radii. */
  along: number[];
  start: number;
}

interface Sim {
  setup: Terrella;
  f: Frame;
  clock: number;
  sent: number;
  owed: number;
  flying: Flying[];
  pending: { at: number; strike: Strike }[];
  strikes: Strike[];
  lowest: number | null;
}

/** What the drawing and the figures show of a frame, and the setup it was flown for. */
interface Shown {
  setup: Terrella;
  trails: Trail[];
  strikes: Strike[];
  sent: number;
  lowest: number | null;
}

function freshSim(setup: Terrella): Sim {
  return { setup, f: frame(setup), clock: 0, sent: 0, owed: 0, flying: [], pending: [], strikes: [], lowest: null };
}

function flying(hit: boolean, path: Vec[], start: number): Flying {
  const along = [0];
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]];
    along.push(along[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  return { hit, path, along, start };
}

/** Electron `n` sent: flown; a strike waits for its arrival; some are drawn. */
function send(sim: Sim, n: number): void {
  const [start, direction] = launch(sim.f, SEED, n);
  const flight = fly(sim.f, start, direction);
  const striking = sim.flying.filter((fl) => fl.hit).length;
  if (flight.strike) {
    const strike = { at: flight.strike, lat: latitudeDeg(sim.f, flight.strike) };
    sim.pending.push({ at: sim.clock + flight.length / SPEED, strike });
  }
  const drawn = flight.strike ? striking < MOST_STRIKING : n % DRAW_EVERY === 0;
  if (drawn && sim.flying.length < MOST_TRAILS)
    sim.flying.push(flying(flight.strike !== null, fly(sim.f, start, direction, KEEP).path, sim.clock));
}

/** One frame: electrons sent at `RATE`, strikes arrived, finished trails gone. */
function stepSim(sim: Sim, dt: number): void {
  sim.clock += dt;
  sim.owed += RATE * dt;
  const count = Math.min(Math.floor(sim.owed), MOST_PER_FRAME, MOST_SENT - sim.sent);
  sim.owed = Math.min(sim.owed - count, MOST_PER_FRAME);
  for (let i = 0; i < count; i++) send(sim, sim.sent++);
  const arrived = sim.pending.filter((p) => p.at <= sim.clock);
  if (arrived.length) {
    sim.pending = sim.pending.filter((p) => p.at > sim.clock);
    sim.strikes = [...sim.strikes, ...arrived.map((p) => p.strike)];
    const lowest = Math.min(...arrived.map((p) => Math.abs(p.strike.lat)));
    sim.lowest = sim.lowest === null ? lowest : Math.min(sim.lowest, lowest);
  }
  sim.flying = sim.flying.filter((fl) => (sim.clock - fl.start) * SPEED < fl.along[fl.along.length - 1] + TAIL);
}

/** The part of each drawn path flown in the last `TAIL` globe radii. */
function trailsOf(sim: Sim): Trail[] {
  return sim.flying.map((fl) => {
    const head = (sim.clock - fl.start) * SPEED;
    return { points: fl.path.filter((_, i) => fl.along[i] <= head && fl.along[i] >= head - TAIL) };
  });
}

const shownOf = (sim: Sim): Shown => ({
  setup: sim.setup,
  trails: trailsOf(sim),
  strikes: sim.strikes,
  sent: sim.sent,
  lowest: sim.lowest,
});

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Terrella, setting: CheckSetting): Terrella {
  return {
    field_t: settingNumber(setting, "field_t", current.field_t),
    energy_ev: settingNumber(setting, "energy_ev", current.energy_ev),
    tilt_deg: settingNumber(setting, "tilt_deg", current.tilt_deg),
  };
}

/**
 * The terrella (`experiments.terrella`): electrons from the left flown through
 * the field of the magnet in the globe by the browser port
 * (`simulate/terrella.ts`, held to the engine bit for bit by
 * `simulate.test.ts`), their strikes glowing where they land. No route: the
 * build comes with the defaults.
 */
export function TerrellaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [chosen, setChosen] = useState<Terrella | null>(null);
  const setup = chosen ?? defaults.data?.terrella ?? null;
  useCheckSetting("terrella", (setting) => {
    if (!setup) return false;
    setChosen(setupFrom(setup, setting));
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="terrella"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.terrella.at.globe")}</p>
          <p>{t("experiments.terrella.at.stream")}</p>
          <p>{t("experiments.terrella.at.magnet")}</p>
        </>
      }
      whatHappens={<TerrellaModel />}
      computed={<TerrellaComputed />}
      sweetSpot={setup ? <TerrellaTrick setup={setup} /> : null}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TerrellaPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The page's start, the electrons flying in and the first strikes glowing, for the overview. */
export function TerrellaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const setup = defaults.data?.terrella;
  return setup ? <TerrellaPlay setup={setup} preview paused={paused} /> : <PreviewPending />;
}

const sameSetup = (a: Terrella, b: Terrella) =>
  a.field_t === b.field_t && a.energy_ev === b.energy_ev && a.tilt_deg === b.tilt_deg;

/** The stream in a ref, stepped each frame, what it shows in state; a new
 *  setup starts a new stream, its strikes belonging to the old magnet. */
function useStream(setup: Terrella, running: boolean) {
  const sim = useRef<Sim | null>(null);
  const [shown, setShown] = useState<Shown>(() => shownOf(freshSim(setup)));
  useFrameLoop(running, (dt) => {
    if (!sim.current || !sameSetup(sim.current.setup, setup)) sim.current = freshSim(setup);
    stepSim(sim.current, dt);
    setShown(shownOf(sim.current));
  });
  const restart = () => {
    sim.current = freshSim(setup);
    setShown(shownOf(sim.current));
  };
  // Until the first frame of a new setup, nothing of the old magnet's stream.
  return { shown: sameSetup(shown.setup, setup) ? shown : shownOf(freshSim(setup)), restart };
}

function TerrellaPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Terrella; onSetup?: (next: Terrella) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const { shown, restart } = useStream(setup, running);
  const f = useMemo(() => frame(setup), [setup]);
  const fig = useMemo(() => figures(setup), [setup]);
  const p = (key: string) => t(`experiments.terrella.play.${key}`);
  const side = (
    <SideView
      frame={f}
      stormer={f.stormer}
      trails={shown.trails}
      strikes={shown.strikes}
      label={t("experiments.terrella.play.side_view", { struck: String(shown.strikes.length) })}
    />
  );
  if (preview || !onSetup) return side;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton
            onClick={() => {
              restart();
              setRunning(true);
            }}
            labels={{ restart: p("restart") }}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {/* The side view sticks on a phone, the poles from above dock beside it (`phone-stage.ts`). */}
            <div className="view-group grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              {side}
              <PoleView frame={f} strikes={shown.strikes} limitDeg={fig.stormer_latitude_deg} label={p("pole_view")} />
            </div>
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LatitudeView strikes={shown.strikes} limitDeg={fig.stormer_latitude_deg} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.terrella.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <TerrellaControls setup={setup} onSetup={onSetup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The magnet, the electrons' energy, the tilt, what has happened and the figures. */
function TerrellaControls({
  setup,
  onSetup,
  shown,
}: {
  setup: Terrella;
  onSetup: (next: Terrella) => void;
  shown: Shown;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.terrella.play.${key}`, values);
  const fig = figures(setup);
  const limit = fig.stormer_latitude_deg;
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const status =
    shown.lowest === null
      ? p("status.flying", { sent: n(shown.sent, 0) })
      : p(limit > 0 ? "status.struck" : "status.open", {
          struck: n(shown.strikes.length, 0),
          sent: n(shown.sent, 0),
          lowest: n(shown.lowest, 1),
          limit: n(limit, 1),
        });
  const tiles: Tile[] = [
    { key: "gyro", label: p("gyro"), value: fig.gyroradius_m * 1000, digits: 2, unit: "mm" },
    { key: "stormer", label: p("stormer"), value: fig.stormer_m * 100, digits: 1, unit: "cm" },
    { key: "limit", label: p("limit"), value: limit, digits: 1, unit: "°" },
    { key: "lowest", label: p("lowest"), value: shown.lowest, digits: 1, unit: "°" },
    { key: "sent", label: p("sent"), value: shown.sent, digits: 0 },
    { key: "struck", label: p("struck"), value: shown.strikes.length, digits: 0 },
  ];
  return (
    <>
      <SliderField
        label={p("field")}
        unit="mT"
        value={setup.field_t * 1000}
        min={MIN_FIELD_T * 1000}
        max={MAX_FIELD_T * 1000}
        step={0.1}
        digits={1}
        log
        marks={[34]}
        hint={p("field_hint")}
        onChange={(mt) => onSetup({ ...setup, field_t: clamp(mt, MIN_FIELD_T * 1000, MAX_FIELD_T * 1000) / 1000 })}
      />
      <SliderField
        label={p("energy")}
        unit="keV"
        value={setup.energy_ev / 1000}
        min={MIN_ENERGY_EV / 1000}
        max={MAX_ENERGY_EV / 1000}
        step={0.01}
        digits={2}
        log
        marks={[1]}
        hint={p("energy_hint")}
        onChange={(kev) => onSetup({ ...setup, energy_ev: clamp(kev * 1000, MIN_ENERGY_EV, MAX_ENERGY_EV) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={setup.tilt_deg}
        min={-MOST_TILT_DEG}
        max={MOST_TILT_DEG}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("tilt_hint")}
        onChange={(deg) => onSetup({ ...setup, tilt_deg: clamp(Math.round(deg), -MOST_TILT_DEG, MOST_TILT_DEG) })}
      />
      <StatusLine room={ROOM}>{status}</StatusLine>
      <Figures tiles={tiles} />
    </>
  );
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
