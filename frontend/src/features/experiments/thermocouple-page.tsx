import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ThermocoupleRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/thermocouple";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { COLDS_C, HOTS_C, PAIRS, figures, type Couple, type CoupleFigures, type Pair } from "./simulate/thermocouple";
import { SIDE } from "./stage";
import { ThermocoupleComputed, ThermocoupleModel, ThermocoupleTrick } from "./thermocouple-sections";
import { FurnaceView, TableChart } from "./thermocouple-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's furnace: between these temperatures and back in so many seconds. */
const PREVIEW = { least: 300, most: 1200, loop_s: 12 } as const;
/** A reading off by less than this, °C, is shown as right: the display's one decimal. */
const SHOWN_C = 0.05;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** What the meter does with the cold end. */
type Counting = "without" | "with";
const COUNTINGS: readonly Counting[] = ["without", "with"];

/** The pair a check case asks for, over the reader's. */
function coupleFrom(current: Couple, setting: CheckSetting): Couple {
  return {
    pair: PAIRS.find((pair) => pair === setting.pair) ?? current.pair,
    hot_c: settingNumber(setting, "hot_c", current.hot_c),
    cold_c: settingNumber(setting, "cold_c", current.cold_c),
  };
}

/**
 * Two wires measure a glow (`experiments.thermocouple`): a thermocouple between a furnace and a terminal, from the
 * browser port (`simulate/thermocouple.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with
 * the defaults. Nothing moves by itself, so there is nothing to stop.
 */
export function ThermocouplePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.thermocouple as ThermocoupleRequest | undefined) ?? null;
  const [chosen, setCouple] = useState<Couple | null>(null);
  const couple = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="thermocouple"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.thermocouple.at.wires")}</p>
          <p>{t("experiments.thermocouple.at.page")}</p>
        </>
      }
      whatHappens={<ThermocoupleModel />}
      computed={<ThermocoupleComputed />}
      sweetSpot={<ThermocoupleTrick />}
    >
      {defaults.isPending || !couple ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ThermocouplePlay couple={couple} onCouple={setCouple} />
      )}
    </ExhibitFrame>
  );
}

/** A furnace that gets hotter and cooler, for the overview. */
export function ThermocouplePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.thermocouple as ThermocoupleRequest | undefined;
  return start ? <HeatingFurnace couple={start} paused={paused} /> : <PreviewPending />;
}

function HeatingFurnace({ couple, paused = false }: { couple: Couple; paused?: boolean }) {
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((c) => c + dt));
  const middle = (PREVIEW.least + PREVIEW.most) / 2;
  const swing = (PREVIEW.most - PREVIEW.least) / 2;
  const now: Couple = { ...couple, hot_c: middle + swing * Math.sin((2 * Math.PI * clock) / PREVIEW.loop_s) };
  return <FurnaceView couple={now} shown={figures(now)} counted />;
}

/** What the reader is told: what the meter shows and whether its degrees are the furnace's. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  couple: Couple,
  shown: CoupleFigures,
  counting: Counting,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.thermocouple.play.status.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const alone = shown.uncorrected_c;
  if (alone === null) return s("same");
  const volts = n(shown.volts_mv, 2);
  const hot = n(couple.hot_c, 0);
  if (counting === "with") return s("counted", { u: volts, cold: n(shown.cold_mv, 2), hot });
  if (shown.volts_mv === 0) return s("level", { hot });
  const off = couple.hot_c - alone;
  if (off < SHOWN_C) return s("ice", { u: volts, hot });
  return s("alone", { u: volts, read: n(alone, 1), off: n(off, 1) });
}

/** The furnace's temperature and the terminal's. */
function EndSliders({ couple, onCouple }: { couple: Couple; onCouple: (next: Couple) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.thermocouple.play.${key}`);
  return (
    <>
      <SliderField
        label={p("hot")}
        unit="°C"
        value={couple.hot_c}
        min={HOTS_C[0]}
        max={HOTS_C[1]}
        step={10}
        digits={0}
        marks={[1000]}
        hint={p("hot_hint")}
        onChange={(v) => onCouple({ ...couple, hot_c: clamp(v, HOTS_C) })}
      />
      <SliderField
        label={p("cold")}
        unit="°C"
        value={couple.cold_c}
        min={COLDS_C[0]}
        max={COLDS_C[1]}
        step={1}
        digits={0}
        marks={[20]}
        hint={p("cold_hint")}
        onChange={(v) => onCouple({ ...couple, cold_c: clamp(v, COLDS_C) })}
      />
    </>
  );
}

/** The voltages and what the table makes of them. */
function CoupleTiles({ shown }: { shown: CoupleFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.thermocouple.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "volts", label: p("volts"), value: shown.volts_mv, digits: 3, unit: "mV" },
        { key: "cold_mv", label: p("cold_mv"), value: shown.cold_mv, digits: 3, unit: "mV" },
        { key: "hot_mv", label: p("hot_mv"), value: shown.hot_mv, digits: 3, unit: "mV" },
        { key: "slope", label: p("slope"), value: shown.slope_uv, digits: 1, unit: "µV/K" },
        { key: "uncorrected", label: p("uncorrected"), value: shown.uncorrected_c, digits: 1, unit: "°C" },
        { key: "added", label: p("added"), value: shown.added_c, digits: 1, unit: "°C" },
      ]}
    />
  );
}

function ThermocouplePlay({ couple, onCouple }: { couple: Couple; onCouple: (next: Couple) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [counting, setCounting] = useState<Counting>("without");
  const shown = useMemo(() => figures(couple), [couple]);

  // A check case's "Set it up": its pair and its two ends.
  useCheckSetting("thermocouple", (setting) => {
    onCouple(coupleFrom(couple, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.thermocouple.play.${key}`);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <ToggleGroup<Pair>
            label={p("pair")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={couple.pair}
            onChange={(pair) => onCouple({ ...couple, pair })}
            options={PAIRS.map((pair) => ({ value: pair, label: p(`pairs.${pair}`) }))}
          />
          <ToggleGroup<Counting>
            label={p("counting")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={counting}
            onChange={setCounting}
            options={COUNTINGS.map((way) => ({ value: way, label: p(`countings.${way}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <FurnaceView couple={couple} shown={shown} counted={counting === "with"} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <TableChart couple={couple} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.thermocouple.chart_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <EndSliders couple={couple} onCouple={onCouple} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, couple, shown, counting, locale)}
          </p>
          <CoupleTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
