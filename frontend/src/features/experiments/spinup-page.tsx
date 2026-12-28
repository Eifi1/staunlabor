import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, numberWidth } from "@/shared/lib/format";
import type { SpinupRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/spinup";
import { ExhibitFrame } from "./exhibit-frame";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton, SpeedToggle } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { moment, outcome, type Discs, type Outcome } from "./simulate/spinup";
import { SpinupComputed, SpinupModel, SpinupTrick } from "./spinup-sections";
import { DiscsView, SpeedChart } from "./spinup-views";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Slow motion only: in real time ten turns a second would be a blur. A quarter keeps the painted sector under three turns a second. */
type Speed = 0.1 | 0.25;
const SPEEDS: readonly Speed[] = [0.1, 0.25];
const SECOND_KG = { lowest: 0.2, highest: 20 } as const;
const FIRST_RPM = { lowest: 100, highest: 600 } as const;
const SECOND_RPM = { lowest: -600, highest: 600 } as const;
const PRESS_N = { lowest: 10, highest: 200 } as const;
/** The buttons: the second disc standing, turning along at half the first one's speed, and turning against it as fast. */
const STARTS = [
  ["still", 0],
  ["along", 0.5],
  ["against", -1],
] as const;
/** The clock runs from before the touch until after the discs turn as one, by this share of the rubbing; of 0.4 s if nothing rubs. */
const AROUND = 0.25;
const NOTHING_RUBS_S = 0.4;
/** The preview: a fifth of real time; the discs' 1.4 s of rubbing and what stands round it take 11 s. */
const PREVIEW_SPEED = 0.2;
/** A common speed below this is standing still, turns a minute: the rounding's. */
const STANDS_RPM = 1e-6;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The clock before the touch and at the end. */
function clockOf(shown: Outcome) {
  const lead = AROUND * (shown.time_s || NOTHING_RUBS_S);
  return { lead, end: shown.time_s + lead };
}

/** The discs a check case asks for, over the reader's. */
function setupFrom(current: Discs, setting: CheckSetting): Discs {
  const n = (key: keyof Discs) => settingNumber(setting, key, current[key]);
  return { second_kg: n("second_kg"), first_rpm: n("first_rpm"), second_rpm: n("second_rpm"), press_n: n("press_n") };
}

/** Decimals for energies and shares: one, but three for what is less than one. */
const fine = (v: number) => (Math.abs(v) < 1 && v !== 0 ? 3 : 1);

/** What is happening: at rest, not yet touching, rubbing, or turning as one. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  discs: Discs,
  shown: Outcome,
  clock: number | null,
  locale: string,
): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const say = (key: string, values?: Record<string, string>) => t(`experiments.spinup.play.status.${key}`, values);
  if (shown.time_s === 0) return say("same", { n: n(discs.first_rpm, 0) });
  if (clock === null) {
    return discs.second_rpm === 0
      ? say("ready_still", { n1: n(discs.first_rpm, 0) })
      : say("ready", { n1: n(discs.first_rpm, 0), n2: n(discs.second_rpm, 0) });
  }
  if (clock < 0) return say("apart");
  const heat = n(shown.heat_j, fine(shown.heat_j));
  if (clock < shown.time_s) {
    const now = moment(discs, clock);
    const warm = n(now.heat_j, fine(shown.heat_j));
    return say("rubbing", { n1: n(now.first_rpm, 0), n2: n(now.second_rpm, 0), heat: warm });
  }
  const time = n(shown.time_s, 2);
  if (Math.abs(shown.common_rpm) < STANDS_RPM) return say("stopped", { time, heat });
  return say("done", { time, n: n(shown.common_rpm, 0), share: n(100 * shown.share, fine(100 * shown.share)), heat });
}

/** The widest numbers of the sentence that runs with the clock: the speeds at its two ends, and all of the heat. */
function roomOf(discs: Discs, shown: Outcome, locale: string): Room {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const end = n(shown.common_rpm, 0);
  const wider = (start: string) => (numberWidth(start) > numberWidth(end) ? start : end);
  return {
    at: "experiments.spinup.play.status",
    widest: {
      rubbing: {
        n1: wider(n(discs.first_rpm, 0)),
        n2: wider(n(discs.second_rpm, 0)),
        heat: n(shown.heat_j, fine(shown.heat_j)),
      },
    },
  };
}

/**
 * Half of it stays in the rubbing (`experiments.spinup`): a turning disc and a second one pressed together until they turn as one, from
 * the browser port (`simulate/spinup.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function SpinupPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.spinup as SpinupRequest | undefined) ?? null;
  const [chosen, setDiscs] = useState<Discs | null>(null);
  const discs = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="spinup"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.spinup.at.discs")}</p>
          <p>{t("experiments.spinup.at.press")}</p>
        </>
      }
      whatHappens={<SpinupModel />}
      computed={<SpinupComputed />}
      sweetSpot={<SpinupTrick discs={start} />}
    >
      {defaults.isPending || !discs ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SpinupPlay discs={discs} onDiscs={setDiscs} />
      )}
    </ExhibitFrame>
  );
}

/** The discs pressed together, again and again, in slow motion, for the overview. */
export function SpinupPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.spinup as SpinupRequest | undefined;
  return start ? <SpinupPlay discs={start} preview paused={paused} /> : <PreviewPending />;
}

/** The discs' sliders, what is happening and the figures, in the column beside the views. */
function SpinupControls({
  discs,
  onDiscs,
  status,
  shown,
}: {
  discs: Discs;
  onDiscs: (next: Discs) => void;
  status: string;
  shown: Outcome;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.spinup.play.${key}`);
  const slider = (key: keyof Discs, unit: string, range: { lowest: number; highest: number }) => ({
    label: p(key),
    hint: p(`${key}_hint`),
    unit,
    min: range.lowest,
    max: range.highest,
    value: discs[key],
    // To a tenth, as the readout writes it: the logarithmic track gives more digits.
    onChange: (v: number) => onDiscs({ ...discs, [key]: Math.round(10 * clamp(v, range.lowest, range.highest)) / 10 }),
  });
  const tile = (key: string, value: number, digits: number, unit: string) => ({
    key,
    label: p(key),
    value,
    digits,
    unit,
  });
  return (
    <>
      <SliderField {...slider("press_n", "N", PRESS_N)} step={5} digits={0} marks={[20]} />
      <SliderField {...slider("second_kg", "kg", SECOND_KG)} log step={0.1} digits={1} marks={[2]} />
      <SliderField {...slider("first_rpm", p("rpm"), FIRST_RPM)} step={10} digits={0} />
      <SliderField {...slider("second_rpm", p("rpm"), SECOND_RPM)} step={10} digits={0} marks={[0]} />
      {/* Three lines kept free: the sentences differ in length, and the figures below would jump. */}
      <StatusLine className="min-h-[3lh] text-sm font-medium text-primary" room={roomOf(discs, shown, locale)}>
        {status}
      </StatusLine>
      <Figures
        tiles={[
          tile("common", shown.common_rpm, 0, p("rpm")),
          tile("time", shown.time_s, 2, "s"),
          tile("slipped", shown.slipped, 1, ""),
          tile("heat", shown.heat_j, fine(shown.heat_j), "J"),
          tile("first_change", shown.first_change_j, fine(shown.first_change_j), "J"),
          tile("second_change", shown.second_change_j, fine(shown.second_change_j), "J"),
          tile("warming", shown.warming_k, 3, "°C"),
        ]}
      />
    </>
  );
}

function SpinupPlay({
  discs,
  onDiscs,
  preview = false,
  paused = false,
}: { discs: Discs; onDiscs?: (next: Discs) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = outcome(discs);
  const { lead, end } = clockOf(shown);
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState<number | null>(preview ? -lead : null);
  const [speed, setSpeed] = useState<Speed>(0.1);

  useFrameLoop(running, (dt) => {
    const next = (clock ?? -lead) + dt * (preview ? PREVIEW_SPEED : speed);
    if (preview) {
      setClock(next >= end ? -lead : next);
      return;
    }
    if (next >= end) setRunning(false);
    setClock(Math.min(next, end));
  });

  /** Pressed together: the clock from before the touch; for a reader who asked for reduced motion, straight to the end. */
  const press = () => {
    const moves = startsRunning();
    setClock(moves ? -lead : end);
    setRunning(moves);
  };
  const run = (next: boolean) => {
    if (next && (clock === null || clock >= end)) press();
    else setRunning(next);
  };
  /** Any change to the discs: apart again. */
  const change = (next: Discs) => {
    setRunning(false);
    setClock(null);
    onDiscs?.(next);
  };

  // A check case's "Set it up": its discs.
  useCheckSetting("spinup", (setting) => {
    if (preview || !onDiscs) return false;
    change(setupFrom(discs, setting));
    return true;
  });

  const scene = <DiscsView discs={discs} shown={shown} clock={clock} lead={lead} />;
  if (preview || !onDiscs) return scene;

  const p = (key: string) => t(`experiments.spinup.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={press}>
            {p("press")}
          </Button>
          <RunPauseButton running={running} onRunningChange={run} started={clock !== null && clock < end} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} flex flex-wrap items-end gap-3`}>
          <SpeedToggle speeds={SPEEDS} value={speed} onChange={setSpeed} />
          <div className="flex flex-wrap gap-2">
            {STARTS.map(([key, by]) => (
              <Button
                key={key}
                size="sm"
                variant="secondary"
                onClick={() => change({ ...discs, second_rpm: by * discs.first_rpm })}
              >
                {p(`starts.${key}`)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <SpeedChart discs={discs} shown={shown} clock={clock} lead={lead} end={end} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.spinup.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SpinupControls
            discs={discs}
            onDiscs={change}
            status={statusOf(t, discs, shown, clock, locale)}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
