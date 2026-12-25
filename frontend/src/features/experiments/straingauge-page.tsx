import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { StraingaugeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/straingauge";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  GAUGES,
  MASS_KG,
  TEMP_C,
  THICK_MM,
  TRIM,
  balance,
  figures,
  type Scale,
  type ScaleFigures,
} from "./simulate/straingauge";
import { SIDE } from "./stage";
import { StraingaugeComputed, StraingaugeModel, StraingaugeTrick } from "./straingauge-sections";
import { BarView, BridgeView } from "./straingauge-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The visitor the button puts on the scale, kg. */
const VISITOR_KG = 75;
/** The preview's round, seconds: stood on, off again, empty, on again; and how long a step on or off takes. */
const ROUND = { on: 2.5, off: 4, step: 0.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The figures as the display and the meter show them: under half its last digit a reading is nought, never "−0.0". */
function read(scale: Scale): ScaleFigures {
  const now = figures(scale);
  const snap = (v: number, least: number) => (Math.abs(v) < least ? 0 : v);
  return {
    ...now,
    shown_kg: snap(now.shown_kg, 0.05),
    empty_kg: snap(now.empty_kg, 0.05),
    bridge_v: snap(now.bridge_v, 5e-6),
  };
}

/**
 * Weighed by a wire (`experiments.straingauge`): one bar of a bathroom scale with its strain gauges and the
 * Wheatstone bridge they stand in, from the browser port (`simulate/straingauge.ts`, held to the engine by
 * `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function StraingaugePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.straingauge as StraingaugeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="straingauge"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.straingauge.at.step")}</p>
          <p>{t("experiments.straingauge.at.wire")}</p>
          <p>{t("experiments.straingauge.at.page")}</p>
        </>
      }
      whatHappens={<StraingaugeModel />}
      computed={<StraingaugeComputed />}
      sweetSpot={<StraingaugeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <StraingaugePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Somebody steps on the balanced scale and off again. */
export function StraingaugePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.straingauge as StraingaugeRequest | undefined;
  return start ? <Stepping start={start} paused={paused} /> : <PreviewPending />;
}

function Stepping({ start, paused }: { start: Scale; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const at = clock % ROUND.off;
  // Full at the round's start, off after `on`, back on just before the next round.
  const share = Math.max(
    clamp((ROUND.on + ROUND.step - at) / ROUND.step, [0, 1]),
    clamp((at - ROUND.off + ROUND.step) / ROUND.step, [0, 1]),
  );
  const scale: Scale = { ...start, trim: balance(start), mass_kg: VISITOR_KG * share };
  return <BarView scale={scale} shown={read(scale)} />;
}

/** What stands on the scale, what it shows, and why the two differ where they do. */
function useStatus(scale: Scale, shown: ScaleFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.straingauge.play.status.${key}`, values);
  const kg = (v: number) => formatNumber(v, 1, locale);
  const values = { mass: kg(scale.mass_kg), shown: kg(shown.shown_kg) };
  if (scale.mass_kg === 0) return shown.empty_kg === 0 ? s("empty_zero") : s("empty_off", { shown: values.shown });
  if (shown.empty_kg !== 0) return s("offset", { ...values, empty: kg(shown.empty_kg) });
  // One gauge alone bends the bridge's line; two and four keep it straight, and only the temperature tilts it.
  if (values.mass !== values.shown) return s(scale.gauges === 1 ? "curve" : "scale", values);
  return s("right", {
    ...values,
    strain: formatNumber(1e6 * shown.strain, 0, locale),
    mv: formatNumber(1000 * shown.bridge_v, 2, locale),
  });
}

function StraingaugeTiles({ shown }: { shown: ScaleFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.straingauge.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "shown", label: p("shown"), value: shown.shown_kg, digits: 1, unit: "kg" },
        { key: "strain", label: p("strain"), value: 1e6 * shown.strain, digits: 0, unit: "10⁻⁶" },
        { key: "change", label: p("change"), value: shown.change_ohm, digits: 2, unit: "Ω" },
        { key: "bridge", label: p("bridge"), value: 1000 * shown.bridge_v, digits: 2, unit: "mV" },
        { key: "per_kg", label: p("per_kg"), value: 1e6 * shown.per_kg_v, digits: 0, unit: "µV" },
        { key: "noise", label: p("noise"), value: shown.noise_g, digits: 1, unit: "g" },
      ]}
    />
  );
}

/** The gauges, the trim, the weight, the temperature and the bar, with what they give, beside the views. */
function StraingaugeControls({
  scale,
  shown,
  onChange,
}: {
  scale: Scale;
  shown: ScaleFigures;
  onChange: (next: Partial<Scale>) => void;
}) {
  const { t } = useTranslation();
  const status = useStatus(scale, shown);
  const p = (key: string) => t(`experiments.straingauge.play.${key}`);
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <ToggleGroup
        label={p("gauges")}
        labelPlacement="above"
        size="sm"
        value={String(scale.gauges)}
        onChange={(v: string) => onChange({ gauges: Number(v) })}
        options={GAUGES.map((n) => ({ value: String(n), label: String(n) }))}
      />
      <SliderField
        label={p("trim")}
        unit="‰"
        value={1000 * scale.trim}
        min={1000 * TRIM[0]}
        max={1000 * TRIM[1]}
        step={0.01}
        digits={2}
        marks={[0]}
        hint={p("trim_hint")}
        onChange={(v) => onChange({ trim: clamp(v / 1000, TRIM) })}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={scale.mass_kg}
        min={MASS_KG[0]}
        max={MASS_KG[1]}
        step={0.1}
        digits={1}
        marks={[VISITOR_KG]}
        onChange={(v) => onChange({ mass_kg: clamp(v, MASS_KG) })}
      />
      <SliderField
        label={p("temp")}
        unit="°C"
        value={scale.temp_c}
        min={TEMP_C[0]}
        max={TEMP_C[1]}
        step={1}
        digits={0}
        marks={[20]}
        onChange={(v) => onChange({ temp_c: clamp(v, TEMP_C) })}
      />
      <SliderField
        label={p("thick")}
        unit="mm"
        value={scale.thick_mm}
        min={THICK_MM[0]}
        max={THICK_MM[1]}
        step={0.5}
        digits={1}
        marks={[9]}
        hint={p("thick_hint")}
        onChange={(v) => onChange({ thick_mm: clamp(v, THICK_MM) })}
      />
      <StraingaugeTiles shown={shown} />
    </>
  );
}

function StraingaugePlay({ start }: { start: Scale }) {
  const { t } = useTranslation();
  const [scale, setScale] = useState<Scale>(start);
  const shown = read(scale);
  const p = (key: string) => t(`experiments.straingauge.play.${key}`);
  const change = (next: Partial<Scale>) => setScale((now) => ({ ...now, ...next }));

  // A check case's "Set it up": its load, gauges, bar, temperature and trim.
  useCheckSetting("straingauge", (setting) => {
    const gauges = settingNumber(setting, "gauges", scale.gauges);
    change({
      mass_kg: settingNumber(setting, "mass_kg", scale.mass_kg),
      gauges: GAUGES.includes(gauges) ? gauges : scale.gauges,
      thick_mm: settingNumber(setting, "thick_mm", scale.thick_mm),
      temp_c: settingNumber(setting, "temp_c", scale.temp_c),
      trim: settingNumber(setting, "trim", scale.trim),
    });
    return true;
  });

  const loaded = scale.mass_kg > 0;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" onClick={() => change({ mass_kg: loaded ? 0 : VISITOR_KG })}>
            {p(loaded ? "step_off" : "step_on")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change({ mass_kg: 0, trim: balance(scale) })}>
            {p("zero")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <BarView scale={scale} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.straingauge.scene.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <BridgeView scale={scale} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.straingauge.bridge.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <StraingaugeControls scale={scale} shown={shown} onChange={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
