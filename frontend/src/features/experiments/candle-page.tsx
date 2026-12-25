import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CandleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CandleComputed, CandleModel, CandleTrick } from "./candle-sections";
import { SceneView } from "./candle-views";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/candle";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CANDLE,
  GLASS,
  LIMIT,
  RATE,
  WAXES,
  WAYS,
  figures,
  type Candle,
  type CandleFigures,
  type Wax,
  type Way,
} from "./simulate/candle";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The clock: ten minutes a second for a whole candle, five seconds under a glass. */
const FAST = 600;
const CLOSED = 5;
/** How often a molecule rises while it runs, times a second. */
const RISES = 0.4;
/** The preview: with the fumes caught, begun again after three hours. */
const PREVIEW_S = 3 * 3600;

const HOUR = 3600;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The candle a check case asks for, over the reader's. */
function candleFrom(current: Candle, setting: CheckSetting): Candle {
  const n = (key: "rate_g_h" | "candle_g" | "glass_l" | "limit_pct" | "time_s") =>
    settingNumber(setting, key, current[key]);
  return {
    wax: typeof setting.wax === "string" && setting.wax in WAXES ? (setting.wax as Wax) : current.wax,
    way: WAYS.find((way) => way === setting.way) ?? current.way,
    rate_g_h: n("rate_g_h"),
    candle_g: n("candle_g"),
    glass_l: n("glass_l"),
    limit_pct: n("limit_pct"),
    time_s: n("time_s"),
  };
}

/**
 * Where the wax goes (`experiments.candle`): a candle burns down on a balance,
 * which falls in the open, rises where the fumes are caught, by the oxygen they
 * took from the air, and stands still under a closed glass, where the flame goes
 * out. From the browser port (`simulate/candle.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CandlePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.candle as CandleRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="candle"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.candle.at.balance")}</p>
          <p>{t("experiments.candle.at.caught")}</p>
          <p>{t("experiments.candle.at.glass")}</p>
        </>
      }
      whatHappens={<CandleModel />}
      computed={<CandleComputed />}
      sweetSpot={<CandleTrick candle={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CandlePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Three hours of a candle whose fumes are caught, the balance rising, again and again, for the overview. */
export function CandlePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.candle as CandleRequest | undefined;
  return start ? <CandlePlay start={{ ...start, way: "caught" }} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: what the balance shows and why, and when the flame is out. */
function statusOf(s: Say, candle: Candle, f: CandleFigures, locale: string): string {
  if (candle.time_s === 0) return s("start");
  const closed = candle.way === "closed";
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  return s(f.out ? `${candle.way}_out` : candle.way, {
    burnt: n(f.burnt_g, closed ? 3 : 2),
    left: n(f.left_g, 1),
    oxygen: n(f.oxygen_g, 2),
    fumes: n(f.co2_g + f.water_g, 2),
    percent: n(f.oxygen_pct, 1),
    seconds: n(f.end_s, f.end_s < 20 ? 1 : 0),
  });
}

/** How the candle stands on the balance and what it is made of. */
function CandleChoices({ candle, onCandle }: { candle: Candle; onCandle: (next: Candle) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.candle.play.${key}`);
  return (
    <>
      <ToggleGroup
        label={p("way")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={candle.way}
        onChange={(way: Way) => onCandle({ ...candle, way })}
        options={WAYS.map((way) => ({ value: way, label: p(`ways.${way}`) }))}
      />
      <ToggleGroup
        label={p("wax")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={candle.wax}
        onChange={(wax: Wax) => onCandle({ ...candle, wax })}
        options={(Object.keys(WAXES) as Wax[]).map((wax) => ({ value: wax, label: p(`waxes.${wax}`) }))}
      />
    </>
  );
}

/** The time alight: hours for a whole candle, seconds under the glass. */
function TimeSlider({ candle, end, onTime }: { candle: Candle; end: number; onTime: (time: number) => void }) {
  const { t } = useTranslation();
  const closed = candle.way === "closed";
  const unit = closed ? 1 : HOUR;
  const step = closed ? (end < 20 ? 0.1 : 1) : 0.05;
  return (
    <SliderField
      label={t("experiments.candle.play.time")}
      unit={closed ? "s" : "h"}
      value={candle.time_s / unit}
      min={0}
      max={Math.ceil(end / unit / step) * step}
      step={step}
      digits={closed ? (end < 20 ? 1 : 0) : 2}
      hint={t(`experiments.candle.play.${closed ? "seconds_hint" : "hours_hint"}`)}
      onChange={(v) => onTime(clamp(v * unit, 0, end))}
    />
  );
}

/** The two sliders that count here: the candle's weight in the open, the glass and its last oxygen when closed. */
function OwnSliders({ candle, onCandle }: { candle: Candle; onCandle: (next: Candle) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.candle.play.${key}`);
  if (candle.way !== "closed") {
    return (
      <SliderField
        label={p("candle")}
        unit="g"
        value={candle.candle_g}
        min={CANDLE[0]}
        max={CANDLE[1]}
        step={1}
        digits={0}
        onChange={(v) => onCandle({ ...candle, candle_g: clamp(v, ...CANDLE) })}
      />
    );
  }
  return (
    <>
      <SliderField
        label={p("glass")}
        unit="L"
        value={candle.glass_l}
        min={GLASS[0]}
        max={GLASS[1]}
        step={0.1}
        digits={2}
        log
        hint={p("glass_hint")}
        onChange={(v) => onCandle({ ...candle, glass_l: clamp(v, ...GLASS) })}
      />
      <SliderField
        label={p("limit")}
        unit="%"
        value={candle.limit_pct}
        min={LIMIT[0]}
        max={LIMIT[1]}
        step={0.5}
        digits={1}
        hint={p("limit_hint")}
        onChange={(v) => onCandle({ ...candle, limit_pct: clamp(v, ...LIMIT) })}
      />
    </>
  );
}

/** The time, the candle and the glass, what the balance says and the figures, beside the view. */
function CandleControls({
  candle,
  onCandle,
  onTime,
  shown,
}: {
  candle: Candle;
  onCandle: (next: Candle) => void;
  onTime: (time: number) => void;
  shown: CandleFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.candle.play.${key}`, o);
  const closed = candle.way === "closed";
  const digits = closed ? 3 : 2;
  return (
    <>
      <TimeSlider candle={candle} end={shown.end_s} onTime={onTime} />
      <SliderField
        label={p("rate")}
        unit="g/h"
        value={candle.rate_g_h}
        min={RATE[0]}
        max={RATE[1]}
        step={0.1}
        digits={1}
        hint={p("rate_hint")}
        onChange={(v) => onCandle({ ...candle, rate_g_h: clamp(v, ...RATE) })}
      />
      <OwnSliders candle={candle} onCandle={onCandle} />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf((key, o) => p(`status.${key}`, o), candle, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "burnt", label: p("burnt_tile"), value: shown.burnt_g, digits, unit: "g" },
          { key: "oxygen", label: p("oxygen_tile"), value: shown.oxygen_g, digits, unit: "g" },
          { key: "co2", label: p("co2_tile"), value: shown.co2_g, digits, unit: "g" },
          { key: "water", label: p("water_tile"), value: shown.water_g, digits, unit: "g" },
          closed
            ? { key: "share", label: p("share_tile"), value: shown.oxygen_pct, digits: 1, unit: "%" }
            : { key: "air", label: p("air_tile"), value: shown.air_l, digits: 0, unit: "L" },
          { key: "power", label: p("power_tile"), value: shown.power_w, digits: 0, unit: "W" },
          {
            key: "end",
            label: p("end_tile"),
            value: closed ? shown.end_s : shown.end_s / HOUR,
            digits: 1,
            unit: closed ? "s" : "h",
          },
        ]}
      />
    </>
  );
}

function CandlePlay({ start, preview = false, paused = false }: { start: Candle } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [choice, setChoice] = useState<Candle>(start);
  const [phase, setPhase] = useState(0);
  const end = figures(choice).end_s;
  // A quicker flame or a smaller glass may end before the time that was set.
  const candle: Candle = { ...choice, time_s: Math.min(choice.time_s, end) };
  const shown = figures(candle);

  useFrameLoop(running, (dt) => {
    const next = candle.time_s + dt * (candle.way === "closed" ? CLOSED : FAST);
    setPhase((phase + dt * RISES) % 1);
    if (preview) {
      setChoice({ ...choice, time_s: next > PREVIEW_S ? 0 : next });
      return;
    }
    setChoice({ ...choice, time_s: Math.min(next, end) });
    if (next >= end) setRunning(false);
  });

  /** A time by hand: the clock stops. */
  const setTime = (time_s: number) => {
    setRunning(false);
    setChoice({ ...choice, time_s });
  };
  /** Another candle: it is lit afresh where the clock is another one. */
  const change = (next: Candle) => {
    const clockChanged = (next.way === "closed") !== (choice.way === "closed");
    if (clockChanged) setRunning(false);
    setChoice(clockChanged ? { ...next, time_s: 0 } : next);
  };

  // A check case's "Set it up": its candle at its time.
  useCheckSetting("candle", (setting) => {
    if (preview) return false;
    setRunning(false);
    setChoice(candleFrom(candle, setting));
    return true;
  });

  const scene = <SceneView candle={candle} shown={shown} phase={phase} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.candle.play.${key}`);
  /** Once it is out, a fresh candle. */
  const run = (on: boolean) => {
    if (on && shown.out) setChoice({ ...choice, time_s: 0 });
    setRunning(on);
  };
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={run} started={candle.time_s > 0} />
          <RestartButton onClick={() => setChoice({ ...choice, time_s: 0 })} onRunningChange={setRunning} />
          <Button size="sm" disabled={shown.out} onClick={() => setTime(end)}>
            {p("to_end")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <CandleChoices candle={candle} onCandle={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">
              {p(candle.way === "closed" ? "caption_closed" : "caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <CandleControls candle={candle} onCandle={change} onTime={setTime} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
