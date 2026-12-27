import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BolasRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BolasComputed, BolasModel, BolasTrick } from "./bolas-sections";
import { SceneView, TurnsChart } from "./bolas-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bolas";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  CORD_M,
  figures,
  LONGEST_S,
  POST_M,
  SPEED_M_S,
  SPIN_S,
  type BolasFigures,
  type Setup,
} from "./simulate/bolas";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time, a quarter and a tenth of it: in real time all is over in two seconds. */
const SPEEDS = [1, 0.25, 0.1] as const;
/** The preview: the run again and again at a quarter of the speed, with a rest at the end, s of the bola's time. */
const PREVIEW = { speed: 0.25, rest: 0.4 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.bolas.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The bola round a post (`experiments.bolas`): three balls on cords fly at a post, which stops the knot; each goes round it
 * at the speed its cord leaves it, two one way and one the other, from the browser port (`simulate/bolas.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BolasPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bolas as BolasRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="bolas"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bolas.at.bola")}</p>
          <p>{t("experiments.bolas.at.guess")}</p>
        </>
      }
      whatHappens={<BolasModel />}
      computed={<BolasComputed />}
      sweetSpot={<BolasTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BolasPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The flight, the strike and the winding, again and again, for the overview. */
export function BolasPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bolas as BolasRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const shown = useMemo(() => figures(start), [start]);
  useFrameLoop(running, (dt) => setClock((was) => was + dt * PREVIEW.speed));
  const round = shown.before_s + shown.run_s + PREVIEW.rest;
  return <SceneView setup={start} shown={shown} seconds={Math.min(shown.run_s, (clock % round) - shown.before_s)} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, was[key]);
  return {
    speed_m_s: n("speed_m_s"),
    spin_s: n("spin_s"),
    cord_m: n("cord_m"),
    post_m: n("post_m"),
    angle_deg: n("angle_deg"),
  };
}

/** The flight, the spin, the first cord's angle, the cord and the post. */
function BolasSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  return (
    <>
      <SliderField
        label={p("spin")}
        unit="1/s"
        value={setup.spin_s}
        min={SPIN_S[0]}
        max={SPIN_S[1]}
        step={0.1}
        digits={1}
        hint={p("spin_hint")}
        onChange={(v) => onChange({ spin_s: clamp(v, SPIN_S) })}
      />
      <SliderField
        label={p("speed")}
        unit="m/s"
        value={setup.speed_m_s}
        min={SPEED_M_S[0]}
        max={SPEED_M_S[1]}
        step={0.5}
        digits={1}
        hint={p("speed_hint")}
        onChange={(v) => onChange({ speed_m_s: clamp(v, SPEED_M_S) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={5}
        digits={0}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
      <SliderField
        label={p("cord")}
        unit="m"
        value={setup.cord_m}
        min={CORD_M[0]}
        max={CORD_M[1]}
        step={0.05}
        digits={2}
        hint={p("cord_hint")}
        onChange={(v) => onChange({ cord_m: clamp(v, CORD_M) })}
      />
      <SliderField
        label={p("post")}
        unit="cm"
        value={setup.post_m * 200}
        min={POST_M[0] * 200}
        max={POST_M[1] * 200}
        step={1}
        digits={0}
        hint={p("post_hint")}
        onChange={(v) => onChange({ post_m: clamp(v / 200, POST_M) })}
      />
    </>
  );
}

/** Each ball's speed across its cord, the laps, how they quicken, and the energy left. */
function BolasTiles({ shown }: { shown: BolasFigures }) {
  const { p } = useWords();
  // The energy left counts all three balls: one that flies into the post never has its cord pull taut.
  const allTaut = shown.balls.every((ball) => ball.fate !== "strikes");
  return (
    <Figures
      tiles={[
        ...shown.balls.map((ball, k) => ({
          key: `ball_${k + 1}`,
          label: p("ball_tile", { number: String(k + 1) }),
          value: Math.abs(ball.across_m_s),
          digits: 1,
          unit: "m/s",
        })),
        { key: "turns", label: p("turns_tile"), value: shown.turns, digits: 1, unit: "" },
        { key: "quicker", label: p("quicker_tile"), value: shown.quicker, digits: 1, unit: "×" },
        { key: "half", label: p("half_tile"), value: shown.half_time * 100, digits: 0, unit: "%" },
        {
          key: "kept",
          label: p("kept_tile"),
          value: allTaut ? shown.kept * 100 : null,
          digits: 0,
          unit: "%",
          note: allTaut ? undefined : p("kept_note"),
        },
      ]}
    />
  );
}

/** What the line under the drawing says: nothing of the outcome before the end, then each way's count and what went amiss. */
function useStatus(shown: BolasFigures, seconds: number, done: boolean): string {
  const { p, n } = useWords();
  if (!done) return p(seconds >= 0 ? "status.winding" : seconds > -shown.before_s ? "status.flying" : "status.guess");
  const count = (fate: string) => shown.balls.filter((b) => b.fate === fate).length;
  const under = shown.left + shown.right - shown.wound;
  const says = [p("status.ways", { left: String(shown.left), right: String(shown.right) })];
  if (shown.wound > 0) says.push(p("status.turns", { turns: n(shown.turns, 1) }));
  if (under > 0) says.push(p("status.under_way", { balls: String(under), seconds: n(LONGEST_S, 0) }));
  if (count("strikes") > 0) says.push(p("status.strikes", { balls: String(count("strikes")) }));
  if (count("hangs") > 0) says.push(p("status.hangs", { balls: String(count("hangs")) }));
  const sagging = shown.balls.filter((b) => b.sags).length;
  if (sagging > 0) says.push(p("status.sags", { balls: String(sagging) }));
  return says.join(" ");
}

function BolasPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  // The bola waits before the post, so that the reader can guess.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  /** Since the bola started, so that a new setup's longer way to the post begins at its beginning too. */
  const [clock, setClock] = useState(0);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(0.25);
  const end = shown.before_s + shown.run_s;
  const done = clock >= end;
  const seconds = done ? shown.run_s : clock - shown.before_s;
  const says = useStatus(shown, seconds, done);

  useFrameLoop(running, (dt) => {
    const next = clock + dt * speed;
    setClock(Math.min(next, end));
    if (next >= end) setRunning(false);
  });

  /** Another throw begins before the post; a running one starts over. */
  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setClock(0);
  };

  /** Throws the bola; for a reader who asked for reduced motion it is round the post at once. */
  const go = (next: Setup) => {
    const moves = startsRunning();
    const { before_s, run_s } = figures(next);
    setSetup(next);
    setClock(moves ? 0 : before_s + run_s);
    setRunning(moves);
  };

  // A check case's "Set it up": its bola and post, and off it flies.
  useCheckSetting("bolas", (setting) => {
    go(setupFrom(setup, setting));
    return true;
  });

  const run = (on: boolean) => {
    if (on && (done || !startsRunning())) go(setup);
    else setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={clock > 0 && !done} onRunningChange={run} />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} shown={shown} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TurnsChart setup={setup} shown={shown} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.bolas.turns.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <BolasSliders setup={setup} onChange={change} />
          <BolasTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
