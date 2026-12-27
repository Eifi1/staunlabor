import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { IonwindRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ionwind";
import { ExhibitFrame } from "./exhibit-frame";
import { IonwindComputed, IonwindModel, IonwindTrick } from "./ionwind-sections";
import { amountOf, BlowerView, WindChart } from "./ionwind-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { AREAS_CM2, figures, GAPS_MM, ONSETS_KV, VOLTAGES_KV, type Blower, type WindFigures } from "./simulate/ionwind";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How the ions and the air are drawn: crossings a second for each m/s, both far slower than they are. */
const DRAWN = { ions: 0.008, air: 0.12 } as const;
/** The preview's voltage goes up to this and back in so many seconds. */
const PREVIEW = { highest_kv: 28, loop_s: 9 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The blower a check case asks for, over the reader's. */
function blowerFrom(current: Blower, setting: CheckSetting): Blower {
  const n = (key: keyof Blower) => settingNumber(setting, key, current[key]);
  return { voltage_kv: n("voltage_kv"), gap_mm: n("gap_mm"), onset_kv: n("onset_kv"), area_cm2: n("area_cm2") };
}

/**
 * Wind without a fan (`experiments.ionwind`): thin wires at a high voltage, an earthed grid behind them and the wind that
 * leans a candle's flame, from the browser port (`simulate/ionwind.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function IonwindPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.ionwind as IonwindRequest | undefined) ?? null;
  const [chosen, setBlower] = useState<Blower | null>(null);
  const blower = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="ionwind"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ionwind.at.wires")}</p>
          <p>{t("experiments.ionwind.at.page")}</p>
        </>
      }
      whatHappens={<IonwindModel />}
      computed={<IonwindComputed />}
      sweetSpot={<IonwindTrick start={start} />}
    >
      {defaults.isPending || !blower ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <IonwindPlay blower={blower} onBlower={setBlower} />
      )}
    </ExhibitFrame>
  );
}

/** The voltage going up and down and the flame leaning with it, for the overview. */
export function IonwindPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.ionwind as IonwindRequest | undefined;
  return start ? <IonwindPlay blower={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: how strong the wind is and what it costs, or why there is none. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  blower: Blower,
  shown: WindFigures,
  locale: string,
) {
  const s = (key: string, values: Record<string, string>) => t(`experiments.ionwind.play.status.${key}`, values);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (shown.state === "spark") {
    return s("spark", {
      kv: n(blower.voltage_kv, 1),
      gap: n(blower.gap_mm, 0),
      limit: n(shown.spark_kv, 0),
    });
  }
  if (shown.state === "off") return s("off", { onset: n(blower.onset_kv, 1) });
  return s("wind", {
    wind: amountOf(shown.wind_m_s, locale),
    force: amountOf(shown.force_mn, locale),
    grams: amountOf(shown.lift_g, locale),
    power: amountOf(shown.power_w, locale),
  });
}

/** Voltage, gap, onset and face. */
function BlowerSliders({ blower, onBlower }: { blower: Blower; onBlower: (next: Blower) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ionwind.play.${key}`);
  return (
    <>
      <SliderField
        label={p("voltage")}
        unit="kV"
        value={blower.voltage_kv}
        min={VOLTAGES_KV[0]}
        max={VOLTAGES_KV[1]}
        step={0.5}
        digits={1}
        marks={[20]}
        hint={p("voltage_hint")}
        onChange={(v) => onBlower({ ...blower, voltage_kv: clamp(v, VOLTAGES_KV) })}
      />
      <SliderField
        label={p("gap")}
        unit="mm"
        value={blower.gap_mm}
        min={GAPS_MM[0]}
        max={GAPS_MM[1]}
        step={1}
        digits={0}
        marks={[30]}
        hint={p("gap_hint")}
        onChange={(v) => onBlower({ ...blower, gap_mm: clamp(v, GAPS_MM) })}
      />
      <SliderField
        label={p("onset")}
        unit="kV"
        value={blower.onset_kv}
        min={ONSETS_KV[0]}
        max={ONSETS_KV[1]}
        step={0.5}
        digits={1}
        marks={[7]}
        hint={p("onset_hint")}
        onChange={(v) => onBlower({ ...blower, onset_kv: clamp(v, ONSETS_KV) })}
      />
      <SliderField
        label={p("area")}
        unit="cm²"
        value={blower.area_cm2}
        min={AREAS_CM2[0]}
        max={AREAS_CM2[1]}
        step={25}
        digits={0}
        marks={[100]}
        hint={p("area_hint")}
        onChange={(v) => onBlower({ ...blower, area_cm2: clamp(v, AREAS_CM2) })}
      />
    </>
  );
}

/** The current, what it costs and what it gives. */
function WindTiles({ shown }: { shown: WindFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.ionwind.play.tiles.${key}`);
  return (
    <Figures
      tiles={[
        { key: "wind", label: p("wind"), value: shown.wind_m_s, digits: 2, unit: "m/s" },
        { key: "ions", label: p("ions"), value: shown.ion_m_s, digits: 0, unit: "m/s" },
        { key: "force", label: p("force"), value: shown.force_mn, digits: 1, unit: "mN" },
        { key: "current", label: p("current"), value: shown.current_ua, digits: 0, unit: "µA" },
        { key: "power", label: p("power"), value: shown.power_w, digits: 2, unit: "W" },
        { key: "economy", label: p("economy"), value: shown.n_per_kw, digits: 1, unit: "N/kW" },
        { key: "share", label: p("share"), value: shown.wind_pct, digits: 2, unit: "%" },
      ]}
    />
  );
}

function IonwindPlay({
  blower,
  onBlower,
  preview = false,
  paused = false,
}: { blower: Blower; onBlower?: (next: Blower) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  const [moved, setMoved] = useState({ ions: 0, air: 0 });
  const voltage_kv = preview
    ? (PREVIEW.highest_kv / 2) * (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.loop_s))
    : blower.voltage_kv;
  const now = useMemo(() => ({ ...blower, voltage_kv }), [blower, voltage_kv]);
  const shown = useMemo(() => figures(now), [now]);

  useFrameLoop(running, (dt) => {
    setClock((c) => c + dt);
    setMoved((at) => ({
      ions: (at.ions + dt * DRAWN.ions * shown.ion_m_s) % 1,
      air: (at.air + dt * DRAWN.air * shown.wind_m_s) % 1,
    }));
  });

  // A check case's "Set it up": its voltage, gap, onset and face.
  useCheckSetting("ionwind", (setting) => {
    if (preview || !onBlower) return false;
    onBlower(blowerFrom(blower, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.ionwind.play.${key}`);
  const scene = <BlowerView blower={now} shown={shown} ions={moved.ions} air={moved.air} />;
  if (preview || !onBlower) return scene;

  const edge = Math.min(VOLTAGES_KV[1], shown.spark_kv);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <Button
            variant="secondary"
            size="sm"
            disabled={blower.voltage_kv === edge}
            onClick={() => onBlower({ ...blower, voltage_kv: edge })}
          >
            {p("edge")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <WindChart blower={blower} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ionwind.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <BlowerSliders blower={blower} onBlower={onBlower} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, blower, shown, locale)}
          </p>
          <WindTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
