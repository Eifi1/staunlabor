import { useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyRound, Lock } from "lucide-react";
import { Button, prefersReducedMotion, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import type { PadlockRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/padlock";
import { ExhibitFrame } from "./exhibit-frame";
import { LongCard, RaceCard } from "./padlock-break";
import { PadlockComputed, PadlockModel, PadlockTrick } from "./padlock-sections";
import { END_S, LOCKED_S, LockView, StepsView, type KeyKind } from "./padlock-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { E, figures, PRIMES, type PadlockFigures } from "./simulate/padlock";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The two secret primes, the number locked up and the key to turn. */
interface Setup {
  p: number;
  q: number;
  m: number;
  turned: KeyKind;
}

const KEYS: readonly KeyKind[] = ["secret", "public"];
/** The preview shows the open lock this long, and the opened one at the end, s. */
const PREVIEW_OPEN_S = 0.8;
const PREVIEW_HOLD_S = 2.4;

/** The next prime from `from` towards `to` that the other one is not: a slider's step lands on a prime. */
function primeTowards(from: number, to: number, other: number): number {
  const free = PRIMES.filter((prime) => prime !== other);
  if (to > from) return free.find((prime) => prime >= to) ?? free[free.length - 1];
  return [...free].reverse().find((prime) => prime <= to) ?? free[0];
}

/** The number brought under the lock's `n`. */
const under = (setup: Setup): Setup => ({
  ...setup,
  m: Math.min(setup.p * setup.q - 1, Math.max(0, Math.round(setup.m))),
});

/** The lock a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: "p" | "q" | "m") => settingNumber(setting, key, current[key]);
  const turned = KEYS.find((kind) => kind === setting.key) ?? current.turned;
  return under({ p: n("p"), q: n("q"), m: n("m"), turned });
}

/**
 * The padlock anyone can close (`experiments.padlock`): a number locked with a public power and opened with a secret
 * one, a burglar who has only the public half, and locks too long for him, from the browser port
 * (`simulate/padlock.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 * Nothing is held back: the buttons themselves answer the page's question.
 */
export function PadlockPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.padlock as PadlockRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="padlock"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.padlock.at.lock")}</p>
          <p>{t("experiments.padlock.at.play")}</p>
          <p>{t("experiments.padlock.at.small")}</p>
        </>
      }
      whatHappens={<PadlockModel />}
      computed={<PadlockComputed />}
      sweetSpot={<PadlockTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <LockCard start={start} />
          <RaceCard digits={start.digits} />
          <LongCard length={start.length} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The lock shut and opened again, over and over, for the overview. */
export function PadlockPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  const round = PREVIEW_OPEN_S + END_S + PREVIEW_HOLD_S;
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % round));
  const start = defaults.data?.padlock as PadlockRequest | undefined;
  if (!start) return <PreviewPending />;
  const { p, q, m } = start;
  const at = Math.min(END_S, Math.max(0, clock - PREVIEW_OPEN_S));
  return <LockView p={p} q={q} m={m} shown={figures(p, q, m)} clock={at} turned="secret" />;
}

/** What is to be seen: the open lock, the number shut in, or what the key turned makes of it. */
function statusKey({ m, turned }: Setup, shown: PadlockFigures, clock: number): string {
  if (clock < LOCKED_S) return "open";
  if (clock < END_S) return shown.c === m ? "same" : "locked";
  // Both keys are one: badly chosen primes, whichever was turned.
  if (shown.d === E) return "alike";
  if (turned === "secret") return "opened";
  return shown.twice === m ? "lucky" : "wrong";
}

/** The lock's clock: it runs to `goal` and stops there, at once for a reader who asked for reduced motion. */
function useLockClock() {
  const [clock, setClock] = useState(LOCKED_S);
  const [goal, setGoal] = useState(LOCKED_S);
  useFrameLoop(clock < goal, (dt) => setClock((c) => Math.min(goal, c + dt)));
  const jump = (to: number) => {
    setClock(to);
    setGoal(to);
  };
  const play = (from: number, to: number) => {
    setClock(prefersReducedMotion(false) ? to : from);
    setGoal(to);
  };
  return { clock, jump, play };
}

function LockCard({ start }: { start: PadlockRequest }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>({ p: start.p, q: start.q, m: start.m, turned: "secret" });
  const { clock, jump, play } = useLockClock();
  const { p, q, m, turned } = setup;
  const shown = figures(p, q, m);
  useCheckSetting("padlock", (setting) => {
    if (!("p" in setting)) return false;
    setSetup(setupFrom(setup, setting));
    jump(END_S);
    return true;
  });
  /** The reader's change: the number is shut in anew, no key turned yet. */
  const change = (next: Partial<Setup>) => {
    setSetup(under({ ...setup, ...next }));
    jump(LOCKED_S);
  };
  const w = (key: string, values?: Record<string, number>) => t(`experiments.padlock.play.${key}`, values);
  const result = turned === "secret" ? shown.opened : shown.twice;
  const done = clock >= END_S;
  return (
    <WidgetCard
      title={w("title")}
      hint={w("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => play(0, LOCKED_S)}>
            <Lock className="size-4" aria-hidden />
            {w("shut")}
          </Button>
          <Button size="sm" onClick={() => play(LOCKED_S, END_S)}>
            <KeyRound className="size-4" aria-hidden />
            {w("turn")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={w("key")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={turned}
            onChange={(next: KeyKind) => change({ turned: next })}
            options={KEYS.map((kind) => ({ value: kind, label: w(`keys.${kind}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <LockView p={p} q={q} m={m} shown={shown} clock={clock} turned={turned} />
            <figcaption className="text-center text-caption text-muted">{w("caption")}</figcaption>
          </figure>
          <StepsView label={w("steps_shut", { e: E, n: shown.n })} base={m} steps={shown.lock_steps} />
          {done && turned === "secret" && (
            <StepsView label={w("steps_open", { d: shown.d, n: shown.n })} base={shown.c} steps={shown.open_steps} />
          )}
        </div>
        <div className={SIDE.column}>
          <LockSliders setup={setup} n={shown.n} onChange={change} />
          <StatusLine>
            {w(`status.${statusKey(setup, shown, clock)}`, { m, c: shown.c, n: shown.n, d: shown.d, e: E, result })}
          </StatusLine>
          <Figures
            tiles={[
              { key: "n", label: w("n_tile"), value: shown.n, digits: 0 },
              { key: "c", label: w("c_tile"), value: shown.c, digits: 0 },
              { key: "period", label: w("period_tile"), value: shown.period, digits: 0 },
              { key: "d", label: w("d_tile"), value: shown.d, digits: 0 },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}

/** The number to lock up and the two primes. */
function LockSliders({ setup, n, onChange }: { setup: Setup; n: number; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const w = (key: string) => t(`experiments.padlock.play.${key}`);
  const prime = (key: "p" | "q", other: number) => (
    <SliderField
      label={w(key)}
      unit=""
      value={setup[key]}
      min={PRIMES[0]}
      max={PRIMES[PRIMES.length - 1]}
      step={1}
      digits={0}
      hint={w("prime_hint")}
      onChange={(v) => onChange({ [key]: primeTowards(setup[key], Math.round(v), other) })}
    />
  );
  return (
    <>
      <SliderField
        label={w("m")}
        unit=""
        value={setup.m}
        min={0}
        max={n - 1}
        step={1}
        digits={0}
        hint={w("m_hint")}
        onChange={(m) => onChange({ m })}
      />
      {prime("p", setup.q)}
      {prime("q", setup.p)}
    </>
  );
}
