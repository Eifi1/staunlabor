import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { HydrometerRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/hydrometer";
import { ExhibitFrame } from "./exhibit-frame";
import { HydrometerComputed, HydrometerModel, HydrometerTrick } from "./hydrometer-sections";
import { SceneView } from "./hydrometer-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, type Dip, type HydrometerFigures } from "./simulate/hydrometer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the sugar, g/L; the stem's width, mm; the temperature, °C. */
const SUGAR = { min: 120, max: 300, step: 1 } as const;
const STEM = { min: 4, max: 10, step: 0.5 } as const;
const CELSIUS = { min: 10, max: 30, step: 1 } as const;
/** How long the preview's juice takes from the least sweet to the sweetest and back, s. */
const PREVIEW_S = 8;

/** A typed number is kept by the field even beyond the slider's ends; the page takes the nearest it can be. */
const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

/**
 * The float that reads the sugar (`experiments.hydrometer`): the same float in water and in grape juice, from the browser port
 * (`simulate/hydrometer.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function HydrometerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hydrometer as HydrometerRequest | undefined;
  const [chosen, setChosen] = useState<Dip | null>(null);
  const dip = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="hydrometer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.hydrometer.at.float")}</p>
          <p>{t("experiments.hydrometer.at.set")}</p>
        </>
      }
      whatHappens={<HydrometerModel />}
      computed={<HydrometerComputed />}
      sweetSpot={<HydrometerTrick />}
    >
      {defaults.isPending || !dip ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <HydrometerPlay dip={dip} onDip={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The juice growing sweeter and less sweet again, the float rising and sinking with it, for the overview. */
export function HydrometerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.hydrometer as HydrometerRequest | undefined;
  return start ? <HydrometerLoop start={start} paused={paused} /> : <PreviewPending />;
}

function HydrometerLoop({ start, paused = false }: { start: Dip; paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => (c + dt) % PREVIEW_S));
  const share = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW_S)) / 2;
  const sugar_g_l = clamp(SUGAR.min + share * (SUGAR.max - SUGAR.min), SUGAR);
  return <SceneView dip={{ ...start, sugar_g_l }} />;
}

/** What is read off the float: right at 20 °C, off the mark at another temperature, nothing where the whole scale is out. */
function useStatus(dip: Dip, shown: HydrometerFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.hydrometer.play.status.${key}`, values);
  const reads = n(shown.reads, 1);
  const right = n(shown.oechsle, 1);
  const sugar = n(shown.sugar_read, 0);
  const real = n(dip.sugar_g_l, 0);
  if (!shown.on_scale) return s("off", { last: n(shown.last_oe, 0) });
  if (sugar !== real && reads !== right)
    return s("temperature", { celsius: n(dip.celsius, 0), reads, right, sugar, real });
  return s("read", { mm: n(shown.risen_mm, 0), reads, sugar });
}

function HydrometerControls({
  dip,
  shown,
  onChange,
}: {
  dip: Dip;
  shown: HydrometerFigures;
  onChange: (next: Partial<Dip>) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hydrometer.play.${key}`);
  const status = useStatus(dip, shown);
  return (
    <>
      {/* Three lines kept free: the sentences are of different lengths, and the sliders below would jump. */}
      <p className="min-h-[3lh] text-sm font-medium text-primary" role="status">
        {status}
      </p>
      <SliderField
        label={p("sugar")}
        unit="g/L"
        value={dip.sugar_g_l}
        {...SUGAR}
        digits={1}
        onChange={(v) => onChange({ sugar_g_l: clamp(v, SUGAR) })}
      />
      <SliderField
        label={p("stem")}
        unit="mm"
        value={dip.stem_mm}
        {...STEM}
        digits={1}
        hint={p("stem_hint")}
        onChange={(v) => onChange({ stem_mm: clamp(v, STEM) })}
      />
      <SliderField
        label={p("celsius")}
        unit="°C"
        value={dip.celsius}
        {...CELSIUS}
        digits={0}
        marks={[20]}
        hint={p("celsius_hint")}
        onChange={(v) => onChange({ celsius: Math.round(clamp(v, CELSIUS)) })}
      />
      <Figures
        tiles={[
          { key: "reads", label: p("reads"), value: shown.on_scale ? shown.reads : null, digits: 1, unit: "°Oe" },
          {
            key: "sugar_read",
            label: p("sugar_read"),
            value: shown.on_scale ? shown.sugar_read : null,
            digits: 0,
            unit: "g/L",
          },
          { key: "water_reads", label: p("water_reads"), value: shown.water_reads, digits: 1, unit: "°Oe" },
          { key: "density", label: p("density"), value: shown.density, digits: 4, unit: "g/cm³" },
          { key: "displaced", label: p("displaced"), value: shown.displaced_cm3, digits: 1, unit: "cm³" },
          { key: "degree", label: p("degree"), value: shown.degree_mm, digits: 2, unit: "mm" },
          { key: "alcohol", label: p("alcohol"), value: shown.alcohol, digits: 1, unit: "% vol" },
        ]}
      />
    </>
  );
}

function HydrometerPlay({ dip, onDip }: { dip: Dip; onDip: (next: Dip) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.hydrometer.play.${key}`);
  const shown = figures(dip);

  // A check case's "Set it up": its juice, stem and temperature.
  useCheckSetting("hydrometer", (setting) => {
    onDip({
      sugar_g_l: settingNumber(setting, "sugar_g_l", dip.sugar_g_l),
      stem_mm: settingNumber(setting, "stem_mm", dip.stem_mm),
      celsius: settingNumber(setting, "celsius", dip.celsius),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView dip={dip} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <HydrometerControls dip={dip} shown={shown} onChange={(next) => onDip({ ...dip, ...next })} />
        </div>
      </div>
    </WidgetCard>
  );
}
