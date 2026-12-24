import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { InrushRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/inrush";
import { ExhibitFrame } from "./exhibit-frame";
import { InrushComputed, InrushModel, InrushTrick } from "./inrush-sections";
import { BulbView, CurveChart, inMs, momentAt } from "./inrush-views";
import { startsRunning, useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  MELTS_K,
  POWERS,
  ROOM_K,
  spanS,
  switchOn,
  type InrushFigures,
  type Run,
  type Setup,
} from "./simulate/inrush";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the diameter gone in %, the voltage's rise in s, the wire before in K. */
const THINNER = { lowest: 0, highest: 40 } as const;
const RAMP_S = { lowest: 0, highest: 1 } as const;
const START_K = { lowest: ROOM_K, highest: 1500 } as const;
/** How long the page takes over the time it shows, however short that is, in seconds. */
const PLAYS_S = 10;
/** The preview shows this part of the time, until just after the thin place has melted, and
 *  starts, and stands still, shortly before that. */
const PREVIEW = { part: 0.1, from: 0.65 } as const;

type Say = (key: string, o?: Record<string, string>) => string;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const setupOf = ({ power_w, thinner, ramp_s, start_k }: InrushRequest): Setup => ({
  power_w,
  thinner,
  ramp_s,
  start_k,
});

/** The start a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  const n = (key: keyof Setup) => settingNumber(setting, key, current[key]);
  return { power_w: n("power_w"), thinner: n("thinner"), ramp_s: n("ramp_s"), start_k: n("start_k") };
}

/**
 * The bulb at switching on (`experiments.inrush`): a cold filament that takes many times
 * its current, and a thin place on it that melts before the rest is hot, from the browser
 * port (`simulate/inrush.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults.
 */
export function InrushPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const sent = defaults.data?.inrush as InrushRequest | undefined;
  const start = useMemo(() => (sent ? setupOf(sent) : null), [sent]);
  return (
    <ExhibitFrame
      exhibit="inrush"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.inrush.at.bulb")}</p>
          <p>{t("experiments.inrush.at.play")}</p>
        </>
      }
      whatHappens={<InrushModel />}
      computed={<InrushComputed />}
      sweetSpot={<InrushTrick start={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <InrushPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The lamp switched on again and again until its thin place melts, for the overview. */
export function InrushPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.from);
  const sent = defaults.data?.inrush as InrushRequest | undefined;
  const setup = useMemo(() => (sent ? setupOf(sent) : null), [sent]);
  const run = useMemo(() => (setup ? switchOn(setup) : null), [setup]);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt / PLAYS_S) % 1));
  if (!setup || !run) return <PreviewPending />;
  return <BulbView setup={setup} now={momentAt(setup, run, clock * PREVIEW.part * spanS(setup))} />;
}

/** What the reader is told: off, on its way, melted, or held. */
function statusOf(s: Say, setup: Setup, run: Run, shown: InrushFigures, tS: number, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const now = momentAt(setup, run, tS);
  if (tS <= 0) return s("off", { k: n(setup.start_k, 0) });
  if (now.parted && run.melts_s !== null) {
    const melted = s("melted", { ms: inMs(run.melts_s, locale), wire: n(shown.wire_then_k, 0) });
    const steady = { spot: n(shown.spot_steady_k, 0) };
    return `${melted} ${shown.spot_steady_k < MELTS_K ? s("would_hold", steady) : s("never_holds")}`;
  }
  if (tS < spanS(setup)) {
    return s("rising", {
      ms: inMs(tS, locale),
      a: n(now.amps, 2),
      wire: n(now.wire_k, 0),
      spot: n(now.spot_k, 0),
    });
  }
  if (setup.thinner === 0) return s("even", { wire: n(shown.steady_k, 0) });
  return s("held", { peak: n(shown.spot_peak_k, 0), spot: n(shown.spot_steady_k, 0) });
}

/** The thin place, how gently the voltage comes, the wire before, and the time looked at. */
function InrushSliders({
  setup,
  onSetup,
  shown,
  tS,
  onTime,
}: {
  setup: Setup;
  onSetup: (next: Setup) => void;
  shown: InrushFigures;
  tS: number;
  onTime: (next: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.inrush.play.${key}`);
  const spanMs = spanS(setup) * 1000;
  return (
    <>
      <SliderField
        label={p("thinner")}
        unit="%"
        value={setup.thinner * 100}
        min={THINNER.lowest}
        max={THINNER.highest}
        step={0.1}
        digits={1}
        marks={[100 * shown.limit]}
        hint={p("thinner_hint")}
        onChange={(v) => onSetup({ ...setup, thinner: clamp(v, THINNER.lowest, THINNER.highest) / 100 })}
      />
      <SliderField
        label={p("ramp")}
        unit="s"
        value={setup.ramp_s}
        min={RAMP_S.lowest}
        max={RAMP_S.highest}
        step={0.01}
        digits={2}
        hint={p("ramp_hint")}
        onChange={(v) => onSetup({ ...setup, ramp_s: clamp(v, RAMP_S.lowest, RAMP_S.highest) })}
      />
      <SliderField
        label={p("start")}
        unit="K"
        value={setup.start_k}
        min={START_K.lowest}
        max={START_K.highest}
        step={1}
        digits={0}
        marks={[800]}
        hint={p("start_hint")}
        onChange={(v) => onSetup({ ...setup, start_k: clamp(v, START_K.lowest, START_K.highest) })}
      />
      <SliderField
        label={p("time")}
        unit="ms"
        value={tS * 1000}
        min={0}
        max={spanMs}
        step={0.1}
        digits={1}
        hint={p("time_hint")}
        onChange={(v) => onTime(clamp(v, 0, spanMs) / 1000)}
      />
    </>
  );
}

/** What is seen in words, and the figures. */
function InrushReadout({ status, shown }: { status: string; shown: InrushFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p: Say = (key, o) => t(`experiments.inrush.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const percent = (v: number) => `${n(100 * v, 0)} %`;
  // One digit after the point only where the number is small.
  const times = (v: number) => (v < 100 ? 1 : 0);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <Figures
        tiles={[
          {
            key: "current",
            label: p("current_tile"),
            value: shown.peak_a,
            digits: shown.peak_a < 10 ? 2 : 1,
            unit: "A",
            note: p("current_note", { times: n(shown.peak_a / shown.steady_a, 1), a: n(shown.steady_a, 2) }),
          },
          {
            key: "resistance",
            label: p("resistance_tile"),
            value: shown.cold_ohm,
            digits: 1,
            unit: "Ω",
            note: p("resistance_note", { ohm: n(shown.hot_ohm, 0) }),
          },
          { key: "peak", label: p("peak_tile"), value: shown.spot_peak_k, digits: 0, unit: "K" },
          { key: "steady", label: p("steady_tile"), value: shown.spot_steady_k, digits: 0, unit: "K" },
          {
            key: "limit",
            label: p("limit_tile"),
            value: 100 * shown.limit,
            digits: 1,
            unit: "%",
            note: p("limit_note", { share: percent(shown.steady_limit) }),
          },
          {
            key: "lit",
            label: p("lit_tile"),
            value: shown.lit_s === null ? null : 1000 * shown.lit_s,
            digits: 0,
            unit: "ms",
            note: shown.lit_s === null ? p("never_lit") : undefined,
          },
          {
            key: "wear",
            label: p("wear_tile"),
            value: shown.steady_wear,
            digits: times(shown.steady_wear),
            unit: "×",
            note: p("wear_note", { times: n(shown.peak_wear, times(shown.peak_wear)) }),
          },
          { key: "life", label: p("life_tile"), value: 100 * shown.life, digits: shown.life < 0.1 ? 1 : 0, unit: "%" },
        ]}
      />
    </>
  );
}

function InrushPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState(start);
  const [tS, setTime] = useState(0);
  const { running, setRunning } = useRunning({ initially: false });
  const run = useMemo(() => switchOn(setup), [setup]);
  const shown = useMemo(() => figures(setup), [setup]);
  const span = spanS(setup);
  const now = momentAt(setup, run, tS);

  useFrameLoop(running, (dt) => {
    const next = Math.min(span, tS + (dt * span) / PLAYS_S);
    setTime(next);
    if (next >= span) setRunning(false);
  });

  /** Another lamp or another start: the lamp is off again, or already burning long. */
  const change = (next: Setup, at: "off" | "end" = "off") => {
    setRunning(false);
    setSetup(next);
    setTime(at === "off" ? 0 : spanS(next));
  };
  /** From cold; for a reader who asked for reduced motion straight to the end. */
  const switchLamp = () => {
    const moves = startsRunning();
    setTime(moves ? 0 : span);
    setRunning(moves);
  };

  // A check case's "Set it up": its lamp, thin place and start, once all has happened.
  useCheckSetting("inrush", (setting) => {
    change(setupFrom(setup, setting), "end");
    return true;
  });

  const p: Say = (key, o) => t(`experiments.inrush.play.${key}`, o);
  const said: Say = (key, o) => p(`status.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={switchLamp}>
            {p("switch_on")}
          </Button>
          <RunPauseButton
            running={running}
            onRunningChange={(next) => {
              if (next && tS >= span) setTime(0);
              setRunning(next);
            }}
            started={tS > 0}
          />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup
            label={p("lamp")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={String(setup.power_w)}
            onChange={(v: string) => change({ ...setup, power_w: Number(v) })}
            options={POWERS.map((watts) => ({ value: String(watts), label: `${watts} W` }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <BulbView setup={setup} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {p("caption", { times: formatNumber(PLAYS_S / span, 0, locale) })}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <CurveChart setup={setup} run={run} shown={shown} now={now} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.inrush.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <InrushSliders
            setup={setup}
            onSetup={change}
            shown={shown}
            tS={tS}
            onTime={(next) => {
              setRunning(false);
              setTime(next);
            }}
          />
          {/* While it runs the line holds still: a screen reader would read every frame. */}
          <InrushReadout
            status={running ? said("running") : statusOf(said, setup, run, shown, tS, locale)}
            shown={shown}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
