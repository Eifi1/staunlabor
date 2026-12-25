import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUpToLine, Hand } from "lucide-react";
import { Button, Switch, useDebounce, useFrameLoop } from "@eifi1/ui-kit";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { CHECKS } from "./checks/kapitza";
import { ExhibitFrame } from "./exhibit-frame";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, useTakeCheckRequest } from "./check-setting";
import { HeldAnswer, useHeld, type Held } from "./held";
import { KapitzaBuild, KapitzaComputed, KapitzaModel, KapitzaTrick } from "./kapitza-sections";
import { KapitzaView } from "./kapitza-views";
import { useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  advance,
  kapitzaFrequencyHz,
  leastFrequencyHz,
  MAX_SHARE,
  pivotM,
  refusal,
  stable,
  startState,
  stepFor,
  type KapitzaPendulum,
} from "./simulate/kapitza";
import { TO_DEG } from "./simulate/python";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, and slow enough that the shaking itself can be seen. */
const SPEEDS = [1, 0.1, 0.05] as const;
type Speed = (typeof SPEEDS)[number];

/** Where "Upright" sets the rod: three degrees off the top, so a top that
 *  does not hold shows it at once. */
const UPRIGHT_DEG = 177;

/** A nudge: this much angular speed, rad/s, one way and then the other. At the
 *  page's drive it takes the rod some 20° off the top and back. */
const NUDGE_RAD_S = 2;

/** The motor has held (or not held) the rod for this long, seconds, before the
 *  answer to the page's question comes out. */
const TRIED_AFTER_S = 3;

/** Above this many shakes a second on the screen, the pivot is drawn as the
 *  blur of its travel: at 60 frames a second a faster one would strobe. */
const BLUR_HZ = 6;

/** The drives the play card offers by name: fine and fast (the page's own),
 *  wide and slow, and twice the rod's own frequency, from hanging. */
const PRESETS = {
  fast: { amplitude_m: 0.01, frequency_hz: 40, start_deg: UPRIGHT_DEG },
  slow: { amplitude_m: 0.04, frequency_hz: 9, start_deg: UPRIGHT_DEG },
  swing: { amplitude_m: 0.01, frequency_hz: 2.23, start_deg: 5 },
} as const;
type Preset = keyof typeof PRESETS;

/** The rod's state and its own clock, counted in steps, which starts again
 *  whenever the drive changes, so the drive's phase stays the engine's
 *  `cos ωt` at `t = n·h`, as in the engine's `run`. */
interface Sim {
  y: number[];
  n: number;
  owed: number;
  /** Time since the rod was last set upright with the motor running. */
  upright: number | null;
  /** Which way the next nudge goes. */
  side: 1 | -1;
}

/**
 * Kapitza's pendulum (`experiments.kapitza`): the rod stepped by the browser
 * port (`simulate/kapitza.ts`, held to the engine by `simulate.test.ts`), at a
 * hundredth of the drive's period, a hand nudging it or holding it out; the
 * Floquet multipliers and the least drive asked of the same port. No route.
 */
export function KapitzaPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [build, setBuild] = useState<KapitzaPendulum | null>(null);
  const [motor, setMotor] = useState(false);
  // A new play for a check case or a preset: its start comes with it.
  const [session, setSession] = useState({ n: 0, start: UPRIGHT_DEG, run: false });
  const k = build ?? defaults.data?.kapitza ?? null;
  const held = useHeld();
  useTakeCheckRequest("kapitza", k, (setting, current) => {
    const frequency = settingNumber(setting, "frequency_hz", current.frequency_hz);
    setBuild({
      ...current,
      length_m: settingNumber(setting, "length_m", current.length_m),
      amplitude_m: settingNumber(setting, "amplitude_m", current.amplitude_m),
      frequency_hz: frequency > 0 ? frequency : current.frequency_hz,
      damping_per_s: settingNumber(setting, "damping_per_s", current.damping_per_s),
    });
    setMotor(frequency > 0);
    setSession((s) => ({ n: s.n + 1, start: settingNumber(setting, "start_deg", UPRIGHT_DEG), run: false }));
  });
  const preset = (name: Preset) => {
    if (!k) return;
    const p = PRESETS[name];
    setBuild({
      ...k,
      amplitude_m: Math.min(p.amplitude_m, MAX_SHARE * k.length_m),
      frequency_hz: p.frequency_hz,
    });
    setMotor(true);
    setSession((s) => ({ n: s.n + 1, start: p.start_deg, run: true }));
  };
  // One object per build and switch: the play starts its drive's clock again
  // when this changes, so not on every render of the page.
  const driven = useMemo(() => k && { ...k, frequency_hz: motor ? k.frequency_hz : 0 }, [k, motor]);
  return (
    <ExhibitFrame
      exhibit="kapitza"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.kapitza.at.rod")}</p>
          <p>{t("experiments.kapitza.at.motor")}</p>
        </>
      }
      whatHappens={<KapitzaModel />}
      computed={<KapitzaComputed />}
      sweetSpot={<KapitzaTrick k={k && !refusal(k) ? k : null} />}
    >
      {defaults.isPending || !k || !driven ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <KapitzaPlay
            key={session.n}
            k={driven}
            dial={k}
            motor={motor}
            startDeg={session.start}
            startRunning={session.run}
            onMotor={setMotor}
            onDial={setBuild}
            onPreset={preset}
            held={held}
          />
          <KapitzaBuild k={k} onChange={setBuild} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The rod standing on the page's drive, nudged now and then, for the overview. */
export function KapitzaPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const k = defaults.data?.kapitza;
  return k ? (
    <KapitzaPlay k={k} dial={k} motor startDeg={UPRIGHT_DEG} startRunning preview paused={paused} />
  ) : (
    <PreviewPending />
  );
}

function KapitzaPlay({
  k,
  dial,
  motor,
  startDeg,
  startRunning,
  onMotor,
  onDial,
  onPreset,
  held,
  preview = false,
  paused = false,
}: {
  /** The pendulum as it is driven: the dial's, at 0 Hz with the motor off. */
  k: KapitzaPendulum;
  /** The motor's dial, whether it runs or not. */
  dial: KapitzaPendulum;
  motor: boolean;
  startDeg: number;
  startRunning: boolean;
  onMotor?: (on: boolean) => void;
  onDial?: (next: KapitzaPendulum) => void;
  onPreset?: (name: Preset) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const begin = (deg: number): Sim => ({ y: startState(deg), n: 0, owed: 0, upright: null, side: 1 });
  const sim = useRef<Sim>(begin(startDeg));
  const drive = useRef<KapitzaPendulum>(k);
  const grabbed = useRef(false);
  const { running, setRunning } = useRunning({ preview, paused, initially: startRunning });
  const [speedHere, setSpeed] = useState<Speed>(1);
  const [frame, setFrame] = useState(() => ({ theta: startState(startDeg)[0], pivot: pivotM(k, 0) }));
  const speed = preview ? 1 : speedHere;
  const show = held?.show;
  const h = useMemo(() => stepFor(k), [k]);
  const blurred = k.frequency_hz * speed > BLUR_HZ;

  const draw = () => setFrame({ theta: sim.current.y[0], pivot: pivotM(k, sim.current.n * h) });
  useFrameLoop(running, (dt) => {
    const s = sim.current;
    // A new drive: its clock from naught, the rod where it is.
    if (drive.current !== k) {
      drive.current = k;
      s.n = 0;
      s.owed = 0;
    }
    if (grabbed.current) return;
    s.owed += (dt * speed) / h;
    const steps = Math.floor(s.owed);
    s.owed -= steps;
    s.y = advance(k, s.y, s.n, steps, h);
    s.n += steps;
    if (s.upright !== null && k.frequency_hz > 0) {
      s.upright += dt * speed;
      if (s.upright > TRIED_AFTER_S) show?.();
    }
    // The preview nudges its rod every few seconds, one way then the other.
    if (preview && s.n * h > 4) {
      sim.current = { ...begin(UPRIGHT_DEG), y: [s.y[0], s.y[1] + s.side * NUDGE_RAD_S], side: s.side === 1 ? -1 : 1 };
    }
    draw();
  });
  useCheckSetting("kapitza", () => {
    if (preview) return false;
    sim.current = begin(startDeg);
    draw();
    setRunning(true);
    return true;
  });

  const view = (
    <KapitzaView
      k={k}
      theta={frame.theta}
      pivot={frame.pivot}
      blurred={blurred}
      onHold={
        preview
          ? undefined
          : (theta) => {
              grabbed.current = true;
              sim.current = { ...sim.current, y: [theta, 0], upright: null };
              draw();
            }
      }
      onLetGo={() => {
        grabbed.current = false;
        setRunning(true);
      }}
    />
  );
  if (preview) return view;
  const upright = () => {
    sim.current = { ...begin(UPRIGHT_DEG), upright: 0 };
    draw();
    setRunning(true);
  };
  const nudge = () => {
    const s = sim.current;
    sim.current = { ...s, y: [s.y[0], s.y[1] + s.side * NUDGE_RAD_S], side: s.side === 1 ? -1 : 1 };
    setRunning(true);
  };
  return (
    <WidgetCard
      title={t("experiments.kapitza.play.title")}
      hint={t("experiments.kapitza.play.hint")}
      actions={
        <>
          <Button variant="accent" size="sm" onClick={upright}>
            <ArrowUpToLine className="size-4" aria-hidden />
            {t("experiments.kapitza.play.upright")}
          </Button>
          <Button variant="secondary" size="sm" onClick={nudge}>
            <Hand className="size-4" aria-hidden />
            {t("experiments.kapitza.play.nudge")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.md}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <Switch
            label={t("experiments.kapitza.play.motor")}
            description={t("experiments.kapitza.play.motor_hint")}
            checked={motor}
            onCheckedChange={(on: boolean) => {
              onMotor?.(on);
              if (on && sim.current.upright === null && Math.abs(Math.cos(sim.current.y[0])) > 0.95)
                sim.current.upright = 0;
            }}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          {view}
          <p className="text-sm text-secondary">{t("experiments.kapitza.play.drag_hint")}</p>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.kapitza.play.frequency")}
            unit="Hz"
            value={dial.frequency_hz}
            min={1}
            max={200}
            step={0.5}
            digits={1}
            onChange={(v) => onDial?.({ ...dial, frequency_hz: v })}
          />
          <SliderField
            label={t("experiments.kapitza.play.amplitude")}
            unit="mm"
            value={dial.amplitude_m * 1000}
            min={1}
            max={Math.min(40, Math.floor(MAX_SHARE * dial.length_m * 1000))}
            step={0.5}
            digits={1}
            onChange={(v) => onDial?.({ ...dial, amplitude_m: v / 1000 })}
          />
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="space-y-2">
            <p className="text-sm text-secondary">{t("experiments.kapitza.play.presets_label")}</p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PRESETS) as Preset[]).map((name) => (
                <Button key={name} variant="secondary" size="sm" onClick={() => onPreset?.(name)}>
                  {t(`experiments.kapitza.play.presets.${name}`)}
                </Button>
              ))}
            </div>
          </div>
          <KapitzaFigures k={dial} motor={motor} angleDeg={frame.theta * TO_DEG} held={held} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The figures beside the rod: its angle, and, once tried, the drive the top
 *  needs by Floquet and by Kapitza and whether the dial's drive holds it. */
function KapitzaFigures({
  k,
  motor,
  angleDeg,
  held,
}: {
  k: KapitzaPendulum;
  motor: boolean;
  angleDeg: number;
  held?: Held;
}) {
  const { t } = useTranslation();
  // The multipliers for the dial's drive: a period of stepping each, the least
  // drive forty such halvings, so once the sliders hold still.
  const settled = useDebounce(k, 200, { key: JSON.stringify(k) });
  const answer = useMemo(() => {
    if (refusal(settled)) return null;
    return {
      least: leastFrequencyHz(settled),
      kapitza: kapitzaFrequencyHz(settled),
      holds: stable(settled, "top"),
      swings: !stable(settled, "bottom"),
    };
  }, [settled]);
  // From the top, the shorter way round: 0° upright.
  const fromTop = ((((angleDeg - 180) % 360) + 540) % 360) - 180;
  const verdict = answer && (
    <p className="text-sm font-medium text-primary">
      {motor
        ? answer.holds
          ? t("experiments.kapitza.play.holds")
          : answer.swings
            ? t("experiments.kapitza.play.swings")
            : t("experiments.kapitza.play.falls")
        : t("experiments.kapitza.play.off")}
    </p>
  );
  return (
    <>
      {held ? <HeldAnswer held={held}>{verdict}</HeldAnswer> : verdict}
      <Figures
        tiles={[
          { key: "angle", label: t("experiments.kapitza.figures.angle"), value: fromTop, digits: 0, unit: "°" },
          {
            key: "least",
            label: t("experiments.kapitza.figures.least"),
            value: answer?.least,
            digits: 1,
            unit: "Hz",
            held: held ? !held.shown : false,
          },
          {
            key: "kapitza",
            label: t("experiments.kapitza.figures.kapitza"),
            value: answer?.kapitza,
            digits: 1,
            unit: "Hz",
            held: held ? !held.shown : false,
          },
        ]}
      />
    </>
  );
}
