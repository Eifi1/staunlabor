import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TetherballRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tetherball";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CORD_M,
  cordAt,
  endS,
  figures,
  LEFT,
  MASS_KG,
  POLE_M,
  SPEED_M_S,
  type Setup,
  type TetherballFigures,
} from "./simulate/tetherball";
import { SIDE } from "./stage";
import { TetherballComputed, TetherballModel, TetherballTrick } from "./tetherball-sections";
import { PairView, SpeedChart } from "./tetherball-views";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time and a quarter of it. */
const SPEEDS = [1, 0.25] as const;
/** The preview: the run again and again, begun on the way, with a rest at the end. */
const PREVIEW = { from: 5, rest: 1.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.tetherball.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The cord that winds up (`experiments.tetherball`): two balls circle on cords that get shorter alike, one pulled in through
 * a tube, one wound round a pole, from the browser port (`simulate/tetherball.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TetherballPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tetherball as TetherballRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="tetherball"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tetherball.at.balls")}</p>
          <p>{t("experiments.tetherball.at.guess")}</p>
        </>
      }
      whatHappens={<TetherballModel />}
      computed={<TetherballComputed />}
      sweetSpot={<TetherballTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TetherballPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both balls, again and again, for the overview. */
export function TetherballPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tetherball as TetherballRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  const seconds = clock % (endS(start) + PREVIEW.rest);
  return <PairView setup={start} shown={figures(start, cordAt(start, seconds))} seconds={seconds} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, was[key]);
  return {
    mass_kg: n("mass_kg"),
    cord_m: n("cord_m"),
    pole_m: n("pole_m"),
    speed_m_s: n("speed_m_s"),
    left: n("left"),
  };
}

/** How much cord is left at the end, the cord, the pole, the speed and the ball. */
function TetherballSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("left")}
        unit="%"
        value={setup.left * 100}
        min={LEFT[0] * 100}
        max={LEFT[1] * 100}
        step={5}
        digits={0}
        marks={[50]}
        hint={p("left_hint")}
        onChange={(v) => onChange({ left: clamp(v / 100, LEFT) })}
      />
      <SliderField
        label={p("cord")}
        unit="m"
        value={setup.cord_m}
        min={CORD_M[0]}
        max={CORD_M[1]}
        step={0.1}
        digits={1}
        onChange={(v) => onChange({ cord_m: clamp(v, CORD_M) })}
      />
      <SliderField
        label={p("pole")}
        unit="cm"
        value={setup.pole_m * 200}
        min={POLE_M[0] * 200}
        max={POLE_M[1] * 200}
        step={1}
        digits={0}
        hint={p("pole_hint")}
        onChange={(v) => onChange({ pole_m: clamp(v / 200, POLE_M) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={setup.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={0.5}
        digits={1}
        onChange={(v) => onChange({ speed_m_s: clamp(v, SPEED_M_S) })}
      />
      <SliderField
        label={p("mass")}
        unit="g"
        value={setup.mass_kg * 1000}
        min={MASS_KG[0] * 1000}
        max={MASS_KG[1] * 1000}
        step={10}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_kg: clamp(v / 1000, MASS_KG) })}
      />
    </>
  );
}

/** The hand's work, and each ball's energy, angular momentum and turns a second. */
function TetherballTiles({ shown }: { shown: TetherballFigures }) {
  const { p } = useWords();
  const { tube, pole } = shown;
  return (
    <Figures
      tiles={[
        { key: "work", label: p("work_tile"), value: shown.work_j, digits: 1, unit: "J" },
        { key: "tube_energy", label: p("tube_energy"), value: tube.energy_j, digits: 1, unit: "J" },
        { key: "pole_energy", label: p("pole_energy"), value: pole.energy_j, digits: 1, unit: "J" },
        { key: "tube_momentum", label: p("tube_momentum"), value: tube.momentum, digits: 2, unit: "kg·m²/s" },
        { key: "pole_momentum", label: p("pole_momentum"), value: pole.momentum, digits: 2, unit: "kg·m²/s" },
        { key: "tube_turns", label: p("tube_turns"), value: tube.turns_s, digits: 2, unit: "1/s" },
        { key: "pole_turns", label: p("pole_turns"), value: pole.turns_s, digits: 2, unit: "1/s" },
      ]}
    />
  );
}

function TetherballPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p, n } = useWords();
  // Both balls wait at the start, so that the reader can guess.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [seconds, setSeconds] = useState(0);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const end = endS(setup);
  const done = seconds >= end;
  const cord = cordAt(setup, seconds);
  const shown = useMemo(() => figures(setup, cord), [setup, cord]);

  useFrameLoop(running, (dt) => {
    const next = seconds + dt * speed;
    setSeconds(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** Another run begins with the whole cord; a running one starts over. */
  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setSeconds(0);
  };

  /** Shortens both cords; for a reader who asked for reduced motion they are short at once. */
  const go = (next: Setup) => {
    const moves = startsRunning();
    setSetup(next);
    setSeconds(moves ? 0 : endS(next));
    setRunning(moves);
  };

  // A check case's "Set it up": its ball, cord and pole, and off they go.
  useCheckSetting("tetherball", (setting) => {
    go(setupFrom(setup, setting));
    return true;
  });

  const run = (on: boolean) => {
    if (on && (done || !startsRunning())) go(setup);
    else setRunning(on);
  };
  const says = done
    ? p("status.done", {
        cord: n(cord, 2),
        tube: n(shown.tube.speed_m_s, 1),
        pole: n(shown.pole.speed_m_s, 1),
        work: n(shown.work_j, 1),
      })
    : seconds > 0
      ? p("status.running")
      : p("status.guess", { speed: n(setup.speed_m_s, 1) });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > 0 && !done} onRunningChange={run} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <PairView setup={setup} shown={shown} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart setup={setup} cord={cord} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.tetherball.speed.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <TetherballSliders setup={setup} onChange={change} />
          <TetherballTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
