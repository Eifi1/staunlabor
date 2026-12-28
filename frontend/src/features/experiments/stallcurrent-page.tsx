import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StallcurrentRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/stallcurrent";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  COLD,
  figures,
  LIMIT_C,
  LOAD_MNM,
  outlook,
  run,
  SECONDS,
  VOLTS,
  type Heat,
  type MotorFigures,
  type Outlook,
  type Setup,
} from "./simulate/stallcurrent";
import { StallcurrentComputed, StallcurrentModel, StallcurrentTrick } from "./stallcurrent-sections";
import { MotorView, SpeedChart } from "./stallcurrent-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The drum turns so many times slower than the motor; the dashes on the wires come so far a second for each ampere. */
const SLOWER = 100;
const PER_AMPERE = 8;
/** In the preview the shaft is held after so many seconds, and the hot motor stays in sight for so many. */
const HELD_AFTER_S = 3;
const HOT_S = 1.5;
/** The widest numbers of the sentences that run with the clock. */
const STANDS = { current: "0.00", heat: "00.0", temp: "000" };
const TURNS = { back: "00.0", current: "0.00", temp: "000" };
const ROOM: Room = {
  at: "experiments.stallcurrent.play.status",
  widest: { held: STANDS, cool: STANDS, heavy: STANDS, turning: TURNS, over: TURNS },
};
const SHAFT = ["free", "held"] as const;
type Shaft = (typeof SHAFT)[number];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** What the clock moves: the motor's heat, the drum's turns and the way of the wires' dashes. */
interface Motion {
  heat: Heat;
  turn: number;
  flow: number;
}
const AT_REST: Motion = { heat: COLD, turn: 0, flow: 0 };

/** The setup a check case asks for, over the reader's; its time is run off at once. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    volts: settingNumber(setting, "volts", current.volts),
    load_mnm: settingNumber(setting, "load_mnm", current.load_mnm),
    held: settingNumber(setting, "held", current.held ? 1 : 0) === 1,
    seconds: settingNumber(setting, "seconds", 0),
  };
}

/**
 * The blocked motor gets hot (`experiments.stallcurrent`): a small motor on twelve volts whose shaft the reader holds or lets go, from the
 * browser port (`simulate/stallcurrent.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StallcurrentPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stallcurrent as StallcurrentRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="stallcurrent"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.stallcurrent.at.motor")}</p>
          <p>{t("experiments.stallcurrent.at.page")}</p>
        </>
      }
      whatHappens={<StallcurrentModel />}
      computed={<StallcurrentComputed />}
      sweetSpot={<StallcurrentTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StallcurrentPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The motor turning and then held until it is hot, again and again, for the overview. */
export function StallcurrentPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.stallcurrent as StallcurrentRequest | undefined;
  return start ? <StallcurrentPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

const atLimit = (heat: Heat) => heat.winding_c >= LIMIT_C;

/** Which of the page's sentences fits the motor just now. */
function phaseOf(setup: Setup, shown: MotorFigures, heat: Heat, look: Outlook): string {
  if (atLimit(heat)) return "limit";
  if (setup.held) return look.settled_c === null ? "held" : "cool";
  if (shown.too_heavy) return "heavy";
  return look.settled_c === null ? "over" : "turning";
}

/** What the motor does, what its own voltage leaves over, and how warm the winding is. */
function useStatus(setup: Setup, shown: MotorFigures, heat: Heat, look: Outlook): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (value: number, digits: number) => formatNumber(value, digits, locale);
  const words: Record<string, string> = {
    volts: n(setup.volts, 1),
    back: n(shown.back_v, 1),
    current: n(shown.current_a, 2),
    heat: n(shown.heat_w, 1),
    temp: n(heat.winding_c, 0),
    lasting: n(look.lasting_a, 2),
    limit: n(LIMIT_C, 0),
    time: n(heat.seconds, 1),
  };
  return t(`experiments.stallcurrent.play.status.${phaseOf(setup, shown, heat, look)}`, words);
}

type Change = (next: Partial<Setup>) => void;

/** The supply's voltage and the load on the shaft. */
function Controls({ setup, stopsAt, onChange }: { setup: Setup; stopsAt: number; onChange: Change }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.stallcurrent.play.${key}`, values);
  return (
    <>
      <SliderField
        label={p("volts")}
        unit="V"
        value={setup.volts}
        min={VOLTS[0]}
        max={VOLTS[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ volts: clamp(v, VOLTS) })}
      />
      <SliderField
        label={p("load_mnm")}
        unit="mN·m"
        value={setup.load_mnm}
        min={LOAD_MNM[0]}
        max={LOAD_MNM[1]}
        step={1}
        digits={0}
        hint={p("load_hint", { n: formatNumber(stopsAt, 0, locale) })}
        // Whole numbers, or a current a hair over what the winding bears would read the same as it.
        onChange={(v) => onChange({ load_mnm: Math.round(clamp(v, LOAD_MNM)) })}
      />
    </>
  );
}

/** Where the power goes just now, and what becomes of a cold motor left as it is. */
function PowerTiles({ shown, look }: { shown: MotorFigures; look: Outlook }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.stallcurrent.play.${key}`);
  const tile = (key: string, value: number | null, digits: number, unit: string, note?: string): Tile => ({
    key,
    label: w(`tiles.${key}`),
    value,
    digits,
    unit: value === null ? undefined : unit,
    note: value === null ? note : undefined,
  });
  return (
    <Figures
      tiles={[
        tile("in", shown.in_w, 1, "W"),
        tile("heat", shown.heat_w, 1, "W"),
        tile("out", shown.out_w, 1, "W"),
        tile("efficiency", 100 * shown.efficiency, 0, "%"),
        tile("limit", look.limit_s, 1, "s", w("not_soon")),
        tile("settled", look.settled_c, 0, "°C", w("too_hot")),
      ]}
    />
  );
}

/** The motor a frame later. */
function moved(setup: Setup, now: Motion, dt: number): Motion {
  const shown = figures(setup, now.heat.winding_c);
  return {
    heat: run(setup, now.heat, dt),
    turn: (now.turn + (shown.speed_rpm / 60 / SLOWER) * dt) % 1,
    flow: now.flow + PER_AMPERE * shown.current_a * dt,
  };
}

/** Where a run begins: where the motor is, or cold if it can get no further from there. */
function beginning(setup: Setup, now: Motion): Motion {
  const over = now.heat.seconds >= SECONDS[1] || (atLimit(now.heat) && atLimit(run(setup, now.heat, 0.05)));
  return over ? AT_REST : now;
}

function StallcurrentPlay({ start, preview = false, paused = false }: { start: StallcurrentRequest } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [setup, setSetup] = useState<Setup>(start);
  const [motion, setMotion] = useState<Motion>(AT_REST);
  /** In the preview: how long the hot motor has been in sight. */
  const [hot, setHot] = useState(0);
  const { heat } = motion;
  const { volts, load_mnm, held } = setup;
  // What becomes of the motor does not hang on the clock: worked out anew only when the reader changes something.
  const look = useMemo(() => outlook({ volts, load_mnm, held, seconds: 0 }), [volts, load_mnm, held]);
  const shown = figures(setup, heat.winding_c);
  const status = useStatus(setup, shown, heat, look);

  useFrameLoop(running, (dt) => {
    if (preview && atLimit(heat)) {
      const over = hot + dt >= HOT_S;
      setHot(over ? 0 : hot + dt);
      if (over) {
        setMotion(AT_REST);
        setSetup(start);
      }
      return;
    }
    const next = moved(setup, motion, dt);
    setMotion(next);
    if (preview) {
      if (!setup.held && next.heat.seconds >= HELD_AFTER_S) setSetup({ ...setup, held: true });
      return;
    }
    if (atLimit(next.heat) || next.heat.seconds >= SECONDS[1]) setRunning(false);
  });

  /** Starts or stops; a motor at its limit that would stay there begins anew, cold. */
  const go = (on: boolean) => {
    if (on) setMotion(beginning(setup, motion));
    setRunning(on);
  };
  /** Holding the shaft or letting it go sets the clock going: the reader wants to see what comes of it. */
  const hold = (shaft: Shaft) => {
    const next = { ...setup, held: shaft === "held" };
    setSetup(next);
    setMotion(beginning(next, motion));
    setRunning(true);
  };

  // A check case's "Set it up": its motor from cold after its time, at rest.
  useCheckSetting("stallcurrent", (setting) => {
    if (preview) return false;
    const next = setupFrom(setup, setting);
    setRunning(false);
    setSetup({ ...next, seconds: 0 });
    setMotion({ ...AT_REST, heat: run(next, COLD, next.seconds) });
    return true;
  });

  const scene = <MotorView setup={setup} shown={shown} heat={heat} turn={motion.turn} flow={motion.flow} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.stallcurrent.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={heat.seconds > 0} onRunningChange={go} />
          <RestartButton onClick={() => setMotion(AT_REST)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("shaft")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={(held ? "held" : "free") as Shaft}
            onChange={hold}
            options={SHAFT.map((shaft) => ({ value: shaft, label: p(`shafts.${shaft}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <SpeedChart setup={setup} shown={shown} heat={heat} lasting={look.lasting_a} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StatusLine room={ROOM}>{status}</StatusLine>
          <Controls setup={setup} stopsAt={shown.stall_mnm} onChange={(next) => setSetup({ ...setup, ...next })} />
          <PowerTiles shown={shown} look={look} />
        </div>
      </div>
    </WidgetCard>
  );
}
