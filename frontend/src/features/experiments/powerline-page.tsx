import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { PowerlineRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/powerline";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PowerlineComputed, PowerlineModel, PowerlineTrick } from "./powerline-sections";
import { inVolts, inWatts, LEVELS_V, LossChart, SceneView } from "./powerline-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, HOT_W_M, ohmPerKmOf, WIRE_MM2, WIRE_OHM_KM, type Line, type LineFigures } from "./simulate/powerline";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the voltage in kV, the town's power in MW, the length in km, each wire's aluminium in mm². */
const KV = { lowest: 0.4, highest: 800 } as const;
const MW = { lowest: 0.01, highest: 1000 } as const;
const KM = { lowest: 1, highest: 500 } as const;
const MM2 = { lowest: 10, highest: 2000 } as const;
/** The preview: held at the start's voltage, then up to the highest level, then held there; in seconds. */
const PREVIEW = { hold: 2, climb: 3, loop: 7 } as const;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));
/** Decimals for a quantity over several powers of ten: three figures that count, at most three decimals. */
const decimals = (v: number) => Math.min(3, Math.max(0, 2 - Math.floor(Math.log10(v))));

/** The line a check case asks for, over the reader's. */
function lineFrom(line: Line, setting: CheckSetting): Line {
  const n = (key: keyof Line) => settingNumber(setting, key, line[key]);
  return {
    voltage_v: n("voltage_v"),
    power_w: n("power_w"),
    length_km: n("length_km"),
    ohm_per_km: n("ohm_per_km"),
  };
}

/**
 * Why the power goes so high (`experiments.powerline`): a station, a line and a
 * small town, at any voltage, from the browser port (`simulate/powerline.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function PowerlinePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.powerline as PowerlineRequest | undefined) ?? null;
  const [chosen, setLine] = useState<Line | null>(null);
  const line = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="powerline"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.powerline.at.line")}</p>
          <p>{t("experiments.powerline.at.levels")}</p>
          <p>{t("experiments.powerline.at.history")}</p>
        </>
      }
      whatHappens={<PowerlineModel />}
      computed={<PowerlineComputed />}
      sweetSpot={<PowerlineTrick line={start} />}
    >
      {defaults.isPending || !line ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <PowerlinePlay line={line} onLine={setLine} />
      )}
    </ExhibitFrame>
  );
}

/** The voltage climbing and the glow going out, for the overview. */
export function PowerlinePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.powerline as PowerlineRequest | undefined;
  return start ? <PreviewScene start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewScene({ start, paused = false }: { start: Line } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % PREVIEW.loop));
  const risen = Math.min(1, Math.max(0, (clock - PREVIEW.hold) / PREVIEW.climb));
  const line = { ...start, voltage_v: start.voltage_v * (LEVELS_V[3] / start.voltage_v) ** risen };
  return <SceneView line={line} shown={figures(line)} />;
}

/** What the reader is told: what gets lost, or that the town stays dark, or that the wire gets too hot. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  line: Line,
  shown: LineFigures,
  locale: string,
) {
  const s = (key: string, values: Record<string, string>) => t(`experiments.powerline.play.status.${key}`, values);
  const power = inWatts(line.power_w, locale);
  if (shown.lost_w === null || shown.lost_share === null || shown.heat_w_m === null) {
    return s("dead", { volts: inVolts(line.voltage_v, locale), limit: inWatts(shown.limit_w, locale), power });
  }
  const share = formatSig(100 * shown.lost_share, locale, 2);
  if (shown.hot) {
    const [heat, most] = [formatSig(shown.heat_w_m, locale, 3), formatSig(HOT_W_M, locale, 2)];
    return s("hot", { power, share, heat, most });
  }
  return s("arrives", { power, share, lost: inWatts(shown.lost_w, locale) });
}

/** The voltage and what the line has to do: all four tracks are logarithmic. */
function PowerlineSliders({ line, onLine }: { line: Line; onLine: (next: Line) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.powerline.play.${key}`);
  const area = (WIRE_OHM_KM * WIRE_MM2) / line.ohm_per_km;
  return (
    <>
      <SliderField
        label={p("voltage")}
        unit="kV"
        value={line.voltage_v / 1000}
        min={KV.lowest}
        max={KV.highest}
        log
        step={0.1}
        digits={decimals(line.voltage_v / 1000)}
        marks={LEVELS_V.map((v) => v / 1000)}
        hint={p("voltage_hint")}
        onChange={(v) => onLine({ ...line, voltage_v: clamp(v, KV) * 1000 })}
      />
      <SliderField
        label={p("power")}
        unit="MW"
        value={line.power_w / 1e6}
        min={MW.lowest}
        max={MW.highest}
        log
        step={0.1}
        digits={decimals(line.power_w / 1e6)}
        marks={[10, 300]}
        hint={p("power_hint")}
        onChange={(v) => onLine({ ...line, power_w: clamp(v, MW) * 1e6 })}
      />
      <SliderField
        label={p("length")}
        unit="km"
        value={line.length_km}
        min={KM.lowest}
        max={KM.highest}
        log
        step={1}
        digits={0}
        marks={[50]}
        hint={p("length_hint")}
        onChange={(v) => onLine({ ...line, length_km: clamp(v, KM) })}
      />
      <SliderField
        label={p("wire")}
        unit="mm²"
        value={area}
        min={MM2.lowest}
        max={MM2.highest}
        log
        step={1}
        digits={0}
        marks={[WIRE_MM2]}
        hint={p("wire_hint")}
        onChange={(v) => onLine({ ...line, ohm_per_km: ohmPerKmOf(clamp(v, MM2)) })}
      />
    </>
  );
}

/** What is seen, and the figures, under the sliders. */
function PowerlineReadout({ line, shown }: { line: Line; shown: LineFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.powerline.play.${key}`);
  const never = shown.arrives ? undefined : p("never");
  const tile = (key: string, value: number | null, unit: string, note?: string) => ({
    key,
    label: p(key),
    value,
    digits: value ? decimals(Math.abs(value)) : 0,
    unit,
    note,
  });
  const per = (value: number | null, by: number) => (value === null ? null : value * by);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(t, line, shown, locale)}
      </p>
      <Figures
        tiles={[
          tile("lost", per(shown.lost_share, 100), "%", never),
          tile("current", shown.current_a, "A", never),
          tile("arriving", per(shown.arriving_v, 1e-3), "kV", never),
          tile("heat", shown.heat_w_m, "W/m", never),
          tile("limit", shown.limit_w / 1e6, "MW"),
          tile("ohms", shown.resistance_ohm, "Ω"),
          tile("bird", shown.bird_mv, "mV", never),
        ]}
      />
    </>
  );
}

function PowerlinePlay({ line, onLine }: { line: Line; onLine: (next: Line) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(line);

  // A check case's "Set it up": its line.
  useCheckSetting("powerline", (setting) => {
    onLine(lineFrom(line, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.powerline.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          {LEVELS_V.map((voltage_v) => (
            <Button
              key={voltage_v}
              variant={voltage_v === line.voltage_v ? undefined : "secondary"}
              size="sm"
              aria-pressed={voltage_v === line.voltage_v}
              onClick={() => onLine({ ...line, voltage_v })}
            >
              {inVolts(voltage_v, locale)}
            </Button>
          ))}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView line={line} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <LossChart line={line} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.powerline.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PowerlineSliders line={line} onLine={onLine} />
          <PowerlineReadout line={line} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
