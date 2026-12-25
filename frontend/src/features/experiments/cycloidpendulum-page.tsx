import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CycloidpendulumRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/cycloidpendulum";
import { CycloidpendulumComputed, CycloidpendulumModel, CycloidpendulumTrick } from "./cycloidpendulum-sections";
import { RateChart, SceneView } from "./cycloidpendulum-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CHEEKS,
  figures,
  LENGTH_M,
  NARROW_DEG,
  WIDE_DEG,
  type CycloidpendulumFigures,
  type Setup,
} from "./simulate/cycloidpendulum";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Real time and four times as fast, to see the two drift apart sooner. */
const SPEEDS = [1, 4] as const;
/** The status is told every ten seconds of the clock, or a screen reader would never fall silent. */
const TELL_S = 10;
/** Below this many swings the status says "less than": four digits would print a lag of naught. */
const BARELY = 0.001;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.cycloidpendulum.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/**
 * The pendulum that always takes the same time (`experiments.cycloidpendulum`): two equal pendulums, one let go far out and
 * one close in, on free strings or between two curved cheeks, from the browser port (`simulate/cycloidpendulum.ts`, held to
 * the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CycloidpendulumPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cycloidpendulum as CycloidpendulumRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="cycloidpendulum"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.cycloidpendulum.at.two")}</p>
          <p>{t("experiments.cycloidpendulum.at.cheeks")}</p>
          <p>{t("experiments.cycloidpendulum.at.huygens")}</p>
        </>
      }
      whatHappens={<CycloidpendulumModel />}
      computed={<CycloidpendulumComputed />}
      sweetSpot={<CycloidpendulumTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CycloidpendulumPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both pendulums between Huygens' cheeks, in step, for the overview. */
export function CycloidpendulumPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.cycloidpendulum as CycloidpendulumRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((was) => was + dt));
  return <SceneView setup={{ ...start, cheeks: 1 }} seconds={seconds} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(was: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, was[key]);
  return {
    length_m: n("length_m"),
    cheeks: n("cheeks"),
    wide_deg: n("wide_deg"),
    narrow_deg: n("narrow_deg"),
  };
}

/** The cheeks' size, both swings and the strings' length. */
function CycloidpendulumSliders({ setup, onChange }: { setup: Setup; onChange: (change: Partial<Setup>) => void }) {
  const { p } = useWords();
  // The narrow swing is never wider than the wide one, so the one gives way to the other.
  const narrowest = [NARROW_DEG[0], Math.min(NARROW_DEG[1], setup.wide_deg)] as const;
  const widen = (v: number) => {
    const wide = clamp(v, WIDE_DEG);
    onChange({ wide_deg: wide, narrow_deg: Math.min(setup.narrow_deg, wide) });
  };
  return (
    <>
      <SliderField
        label={p("cheeks")}
        unit="%"
        value={setup.cheeks * 100}
        min={CHEEKS[0] * 100}
        max={CHEEKS[1] * 100}
        step={5}
        digits={0}
        marks={[100]}
        hint={p("cheeks_hint")}
        onChange={(v) => onChange({ cheeks: clamp(Math.round(v) / 100, CHEEKS) })}
      />
      <SliderField
        label={p("wide")}
        unit="°"
        value={setup.wide_deg}
        min={WIDE_DEG[0]}
        max={WIDE_DEG[1]}
        step={1}
        digits={0}
        marks={[50]}
        hint={p("wide_hint")}
        onChange={(v) => widen(Math.round(v))}
      />
      <SliderField
        label={p("narrow")}
        unit="°"
        value={setup.narrow_deg}
        min={narrowest[0]}
        max={narrowest[1]}
        step={1}
        digits={0}
        hint={p("narrow_hint")}
        onChange={(v) => onChange({ narrow_deg: clamp(Math.round(v), narrowest) })}
      />
      <SliderField
        label={p("length")}
        unit="m"
        value={setup.length_m}
        min={LENGTH_M[0]}
        max={LENGTH_M[1]}
        step={0.05}
        digits={2}
        onChange={(v) => onChange({ length_m: clamp(v, LENGTH_M) })}
      />
    </>
  );
}

/** Both swings' times, what a clock on each would be off a day, and what a tenth less swing changes. */
function CycloidpendulumTiles({ shown }: { shown: CycloidpendulumFigures }) {
  const { p } = useWords();
  const { wide, narrow } = shown;
  return (
    <Figures
      tiles={[
        { key: "wide_period", label: p("wide_period"), value: wide.period_s, digits: 3, unit: "s" },
        { key: "narrow_period", label: p("narrow_period"), value: narrow.period_s, digits: 3, unit: "s" },
        {
          key: "wide_rate",
          label: p("wide_rate"),
          value: wide.rate_s_day,
          digits: 1,
          unit: "s",
          note: p("rate_note"),
        },
        {
          key: "narrow_rate",
          label: p("narrow_rate"),
          value: narrow.rate_s_day,
          digits: 1,
          unit: "s",
          note: p("rate_note"),
        },
        { key: "wide_sag", label: p("wide_sag"), value: wide.sag_s_day, digits: 1, unit: "s", note: p("sag_note") },
        {
          key: "narrow_sag",
          label: p("narrow_sag"),
          value: narrow.sag_s_day,
          digits: 1,
          unit: "s",
          note: p("sag_note"),
        },
        { key: "free", label: p("free"), value: wide.free_m, digits: 2, unit: "m" },
        {
          key: "touch",
          label: p("touch"),
          value: narrow.touch_x_m * 1000,
          digits: 2,
          unit: "mm",
          note: p("touch_note"),
        },
        {
          key: "opposed",
          label: p("opposed"),
          value: shown.opposed_s,
          digits: 0,
          unit: "s",
          note: shown.opposed_s === null ? p("never") : undefined,
        },
      ]}
    />
  );
}

/** What the reader is told: the question, that both swing, and every ten seconds whether they still agree. */
function useStatus(setup: Setup, seconds: number) {
  const { p, n } = useWords();
  if (seconds === 0) return p("status.wait", { wide: n(setup.wide_deg, 0), narrow: n(setup.narrow_deg, 0) });
  if (seconds < TELL_S) return p("status.go");
  const told = Math.floor(seconds / TELL_S) * TELL_S;
  const { behind, wide } = figures(setup, told);
  if (behind === 0) return p("status.step", { seconds: n(told, 0), period: n(wide.period_s, 3) });
  const lag = Math.abs(behind);
  if (lag < BARELY) return p("status.barely", { seconds: n(told, 0), lag: n(BARELY, 3) });
  return p(behind > 0 ? "status.behind" : "status.ahead", {
    seconds: n(told, 0),
    lag: n(lag, lag < 0.1 ? 4 : 2),
  });
}

function CycloidpendulumPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const { p } = useWords();
  // Both pendulums wait to be let go, so that the reader can guess.
  const { running, setRunning } = useRunning({ initially: false });
  const [setup, setSetup] = useState<Setup>(start);
  const [seconds, setSeconds] = useState(0);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const shown = useMemo(() => figures(setup, 0), [setup]);
  const says = useStatus(setup, seconds);

  useFrameLoop(running, (dt) => setSeconds((was) => was + dt * speed));

  /** Another setup: both are let go anew, a running pair at once. */
  const change = (next: Partial<Setup>) => {
    setSetup((was) => ({ ...was, ...next }));
    setSeconds(0);
  };

  // A check case's "Set it up": its strings, cheeks and swings, held still at the moment it asks about.
  useCheckSetting("cycloidpendulum", (setting) => {
    setSetup(setupFrom(setup, setting));
    setSeconds(settingNumber(setting, "seconds", 0));
    setRunning(false);
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} started={seconds > 0} onRunningChange={setRunning} />
          <RestartButton onClick={() => setSeconds(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" aria-label={p("minute")} onClick={() => setSeconds((was) => was + 60)}>
            {p("minute_short")}
          </Button>
          <Button size="sm" onClick={() => change({ cheeks: setup.cheeks > 0 ? 0 : 1 })}>
            {p(setup.cheeks > 0 ? "remove" : "add")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView setup={setup} seconds={seconds} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <RateChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.cycloidpendulum.rate.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {says}
          </p>
          <CycloidpendulumSliders setup={setup} onChange={change} />
          <CycloidpendulumTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
