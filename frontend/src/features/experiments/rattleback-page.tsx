import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw, RotateCw } from "lucide-react";
import { Button, LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/rattleback";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { IconAction, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { SpinChart, type Row } from "./rattleback-charts";
import { RattlebackComputed, RattlebackModel, RattlebackTrick } from "./rattleback-sections";
import { StoneView } from "./rattleback-views";
import { G } from "./simulate/constants";
import {
  START_SPIN,
  advance,
  figures,
  makeStone,
  mostSpinRadS,
  spun,
  tapped,
  type RattlebackFigures,
  type State,
  type Stone,
} from "./simulate/rattleback";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How the stone was set going: spun anticlockwise or clockwise (seen from above), or tapped. */
type Kick = "ccw" | "cw" | "end" | "side";

/** What the reader sets: the stone (its skew and its size) and how fast a spin starts, turns a second. */
interface Setup {
  stone: Stone;
  spin_hz: number;
}

/** The twin since the last kick: the stone's state, the chart's samples, their spacing. */
interface Twin {
  kick: Kick | null;
  state: State;
  rows: Row[];
  every_s: number;
}

const SPEEDS = [0.25, 1, 5] as const;
type Speed = (typeof SPEEDS)[number];
const SKEW = { lowest: -6, highest: 6 } as const;
const HEIGHT_CM = { lowest: 0.5, highest: 20 } as const;
const SLOWEST_HZ = 0.05;
/** The chart samples every this many time units, every other one dropped once it holds `MOST_ROWS`. */
const SAMPLE_UNITS = 1;
const MOST_ROWS = 2000;
/** Below this, turns a second, the stone hardly turns. */
const HARDLY_HZ = 0.005;
/** The preview spins the stone the wrong way and starts again after this long. */
const PREVIEW_S = 6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const unitOf = (stone: Stone) => Math.sqrt(stone.height_m / G);
const startHz = (stone: Stone) => (START_SPIN * Math.sqrt(G / stone.height_m)) / (2 * Math.PI);
const mostHz = (stone: Stone) => mostSpinRadS(stone) / (2 * Math.PI);

const REST: State = {
  t_s: 0,
  u: [0, 0, -1],
  w: [0, 0, 0],
  turned_rad: 0,
  push: 0,
  back_s: null,
  back_rad: null,
  peak_deg: 0,
};

const rowOf = (stone: Stone, state: State): Row => {
  const f = figures(stone, state);
  return { t: state.t_s, spin: f.spin_hz, rocking: 100 * f.rocking };
};

function kicked(setup: Setup, kick: Kick): Twin {
  const { stone } = setup;
  const spin = 2 * Math.PI * Math.min(setup.spin_hz, mostHz(stone));
  let state: State;
  if (kick === "ccw") state = spun(stone, spin);
  else if (kick === "cw") state = spun(stone, -spin);
  else state = tapped(stone, kick);
  return { kick, state, rows: [rowOf(stone, state)], every_s: SAMPLE_UNITS * unitOf(stone) };
}

const still = (stone: Stone): Twin => ({ kick: null, state: REST, rows: [], every_s: SAMPLE_UNITS * unitOf(stone) });

/** The twin `dt` seconds on: the stone advanced, a sample taken when one is due. */
function onwards(stone: Stone, twin: Twin, dt: number): Twin {
  if (twin.kick === null || dt <= 0) return twin;
  const state = advance(stone, twin.state, dt);
  const last = twin.rows[twin.rows.length - 1];
  if (last && state.t_s - last.t < twin.every_s) return { ...twin, state };
  let { rows, every_s } = twin;
  rows = [...rows, rowOf(stone, state)];
  if (rows.length > MOST_ROWS) [rows, every_s] = [rows.filter((_, k) => k % 2 === 0), 2 * every_s];
  return { ...twin, state, rows, every_s };
}

function startOf(start: Stone): Setup {
  const stone = makeStone(start);
  return { stone, spin_hz: startHz(stone) };
}

/**
 * The rattleback (`experiments.rattleback`): a stone that, spun one way, turns
 * on, and spun the other, rocks, stops and turns back; stepped by the browser
 * port (`simulate/rattleback.ts`, held to the engine by `simulate.test.ts`).
 * No route: the stone comes with the defaults.
 */
export function RattlebackPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rattleback;
  const [chosen, setSetup] = useState<Setup | null>(null);
  // Built once per answer of the defaults: the trick runs its stone 50 000 steps each way.
  const initial = useMemo(() => (start ? startOf(start) : null), [start]);
  const setup = chosen ?? initial;
  return (
    <ExhibitFrame
      exhibit="rattleback"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.rattleback.at.stone")}</p>
          <p>{t("experiments.rattleback.at.back")}</p>
          <p>{t("experiments.rattleback.at.tap")}</p>
        </>
      }
      whatHappens={<RattlebackModel />}
      computed={<RattlebackComputed />}
      sweetSpot={
        initial ? (
          <RattlebackTrick stone={initial.stone} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <RattlebackPlay setup={setup} onSetup={setSetup} />
      )}
    </ExhibitFrame>
  );
}

/** The stone spun the wrong way, rocking and turning back, again and again, for the overview. */
export function RattlebackPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.rattleback;
  return start ? <RattlebackPlay setup={startOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** The setup a check case asks for: its stone's size and skew, its spin's speed. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const stone = makeStone({
    ...current.stone,
    height_m: settingNumber(setting, "height_m", current.stone.height_m),
    skew_deg: settingNumber(setting, "skew_deg", current.stone.skew_deg),
  });
  return { stone, spin_hz: Math.abs(settingNumber(setting, "spin_hz", current.spin_hz)) };
}

function kickOf(setting: CheckSetting): Kick {
  if (setting.push === "end" || setting.push === "side") return setting.push;
  return settingNumber(setting, "spin_hz", 1) < 0 ? "cw" : "ccw";
}

function RattlebackPlay({
  setup,
  onSetup,
  preview = false,
  paused = false,
}: { setup: Setup; onSetup?: (next: Setup) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [twin, setTwin] = useState<Twin>(() => (preview ? kicked(setup, "ccw") : still(setup.stone)));
  const [speedHere, setSpeed] = useState<Speed>(1);
  const speed = preview ? 1 : speedHere;
  const { stone } = setup;

  useFrameLoop(running, (dt) => {
    if (preview && twin.state.t_s > PREVIEW_S) setTwin(kicked(setup, "ccw"));
    else setTwin((now) => onwards(stone, now, dt * speed));
  });

  const kick = (how: Kick) => {
    setTwin(kicked(setup, how));
    if (startsRunning()) setRunning(true);
  };

  // A check case's "Set it up": its stone and its spin, and the case's push.
  useCheckSetting("rattleback", (setting) => {
    if (preview || !onSetup) return false;
    const next = setupFrom(setup, setting);
    onSetup(next);
    setTwin(kicked(next, kickOf(setting)));
    setRunning(true);
    return true;
  });

  const view = <StoneView stone={stone} u={twin.state.u} turned={twin.state.turned_rad} />;
  if (preview || !onSetup) return view;
  const p = (key: string) => t(`experiments.rattleback.play.${key}`);
  const shown = figures(stone, twin.state);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <IconAction icon={RotateCcw} label={p("ccw")} onClick={() => kick("ccw")} />
          <IconAction icon={RotateCw} label={p("cw")} onClick={() => kick("cw")} />
          {/* The two taps without the hand they both carried: it told them apart from nothing,
              and without it the row is one line on a phone (`docs/page.md`). */}
          <Button size="sm" variant="secondary" onClick={() => kick("end")}>
            {p("end")}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => kick("side")}>
            {p("side")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speedHere} onChange={setSpeed} />
        </div>
        <div className={SIDE.views}>
          <figure className="space-y-1">
            {view}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StoneSliders setup={setup} onSetup={onSetup} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, twin, shown, locale)}
          </p>
          <StoneFigures shown={shown} t_s={twin.state.t_s} />
        </div>
      </div>
      <SpinChart rows={twin.rows} backS={twin.state.back_s} />
    </WidgetCard>
  );
}

function StoneSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.rattleback.play.${key}`);
  const { stone } = setup;
  const most = mostHz(stone);
  const restone = (fields: Partial<Stone>) => {
    const next = makeStone({ ...stone, ...fields });
    onSetup({ stone: next, spin_hz: Math.min(setup.spin_hz, mostHz(next)) });
  };
  return (
    <>
      <SliderField
        label={p("spin")}
        unit={p("turns_unit")}
        value={setup.spin_hz}
        min={SLOWEST_HZ}
        max={most}
        step={0.01}
        digits={2}
        marks={[startHz(stone)]}
        hint={p("spin_hint")}
        onChange={(v) => onSetup({ ...setup, spin_hz: clamp(v, SLOWEST_HZ, most) })}
      />
      <SliderField
        label={p("skew")}
        unit="°"
        value={stone.skew_deg}
        min={SKEW.lowest}
        max={SKEW.highest}
        step={0.01}
        digits={2}
        marks={[-1.72, 0]}
        hint={p("skew_hint")}
        onChange={(v) => restone({ skew_deg: clamp(v, SKEW.lowest, SKEW.highest) })}
      />
      <SliderField
        label={p("height")}
        unit="cm"
        value={stone.height_m * 100}
        min={HEIGHT_CM.lowest}
        max={HEIGHT_CM.highest}
        step={0.1}
        digits={1}
        log
        marks={[1]}
        hint={p("height_hint")}
        onChange={(v) => restone({ height_m: clamp(v, HEIGHT_CM.lowest, HEIGHT_CM.highest) / 100 })}
      />
    </>
  );
}

/** Which way it turns now, as the status names it. */
function senseOf(spinHz: number): "none" | "ccw" | "cw" {
  if (Math.abs(spinHz) < HARDLY_HZ) return "none";
  return spinHz > 0 ? "ccw" : "cw";
}

/** What the reader is told: at rest; turning, and how far; turned back, after how far; tapped, and which way it goes. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  twin: Twin,
  shown: RattlebackFigures,
  locale: string,
): string {
  const s = (key: string, o?: Record<string, string>) => t(`experiments.rattleback.play.status.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (twin.kick === null) return s("rest");
  const sense = t(`experiments.rattleback.play.senses.${senseOf(shown.spin_hz)}`);
  if (twin.kick === "end" || twin.kick === "side") {
    return s(`tapped_${twin.kick}`, { sense, spin: n(Math.abs(shown.spin_hz), 2) });
  }
  if (shown.back_s === null || shown.back_turns === null) {
    return s("spinning", { sense, turns: n(Math.abs(shown.turns), 2) });
  }
  return s("back", { turns: n(Math.abs(shown.back_turns), 2), seconds: n(shown.back_s, 2), sense });
}

function StoneFigures({ shown, t_s }: { shown: RattlebackFigures; t_s: number }) {
  const { t } = useTranslation();
  const f = (key: string) => t(`experiments.rattleback.figures.${key}`);
  const unit = t("experiments.rattleback.play.turns_unit");
  return (
    <Figures
      tiles={[
        { key: "spin", label: f("spin"), value: shown.spin_hz, digits: 2, unit },
        { key: "turns", label: f("turns"), value: shown.turns, digits: 2 },
        { key: "tilt", label: f("tilt"), value: shown.tilt_deg, digits: 1, unit: "°" },
        { key: "since", label: f("since"), value: t_s, digits: 1, unit: "s" },
        { key: "pitch", label: f("pitch"), value: shown.pitch_hz, digits: 2, unit: "Hz" },
        { key: "roll", label: f("roll"), value: shown.roll_hz, digits: 2, unit: "Hz" },
      ]}
    />
  );
}
