import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MorphoRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/morpho";
import { ExhibitFrame } from "./exhibit-frame";
import { MorphoComputed, MorphoModel, MorphoTrick } from "./morpho-sections";
import { SpectrumChart, StackView, WingsView } from "./morpho-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { FILLINGS, GAP_NM, INDEX, LAYERS, TILT_DEG, figures, type Wing, type WingFigures } from "./simulate/morpho";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** Under this share, %, the layers send back too little to name a colour. */
const HARDLY_PCT = 10;
/** The preview: a drop lies for a while, dries and leaves the wing dry for a moment, s; methanol and liquid nitrogen in turn. */
const DROP = { lies: 3, dries: 2.5, rests: 1.5 } as const;
const ROUND_S = DROP.lies + DROP.dries + DROP.rests;
const PREVIEW_INDEX = [1.326, 1.2] as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * Blue without a dye (`experiments.morpho`): a Morpho butterfly's wing lit from the front and held against the light, its stack of chitin
 * layers and the light that turns back, with air or a liquid in the gaps, from the browser port (`simulate/morpho.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function MorphoPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.morpho as MorphoRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="morpho"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.morpho.at.wing")}</p>
          <p>{t("experiments.morpho.at.drop")}</p>
        </>
      }
      whatHappens={<MorphoModel />}
      computed={<MorphoComputed />}
      sweetSpot={<MorphoTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MorphoPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** A drop on the wing that dries, then the next, for the overview. */
export function MorphoPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.morpho as MorphoRequest | undefined;
  return start ? <MorphoLoop start={start} paused={paused} /> : <PreviewPending />;
}

function MorphoLoop({ start, paused = false }: { start: Wing; paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const index = PREVIEW_INDEX[Math.floor(clock / ROUND_S) % PREVIEW_INDEX.length];
  const spread = clamp(1 - ((clock % ROUND_S) - DROP.lies) / DROP.dries, [0, 1]);
  return <WingsView wing={{ ...start, index }} spread={spread} />;
}

/** What comes back in step, in a sentence that holds at every setting. */
function useStatus(wing: Wing, shown: WingFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.morpho.play.status.${key}`, values);
  if (wing.layers === 1) return s("one");
  if (shown.centre_pct < HARDLY_PCT) return s("hardly");
  const wave = formatNumber(shown.centre_nm, 0, locale);
  if (shown.band === "ultraviolet") return s("unseen", { wave });
  return s("seen", {
    wave,
    colour: t(`experiments.morpho.play.colours.${shown.band}`),
    share: formatNumber(shown.centre_pct, 0, locale),
  });
}

function MorphoSliders({ wing, onChange }: { wing: Wing; onChange: (next: Partial<Wing>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.morpho.play.${key}`);
  return (
    <>
      <SliderField
        label={p("index")}
        unit=""
        value={wing.index}
        min={INDEX[0]}
        max={INDEX[1]}
        step={0.01}
        digits={3}
        hint={p("index_hint")}
        onChange={(v) => onChange({ index: clamp(v, INDEX) })}
      />
      <SliderField
        label={p("gap")}
        unit="nm"
        value={wing.gap_nm}
        min={GAP_NM[0]}
        max={GAP_NM[1]}
        step={1}
        digits={0}
        hint={p("gap_hint")}
        onChange={(v) => onChange({ gap_nm: clamp(v, GAP_NM) })}
      />
      <SliderField
        label={p("tilt")}
        unit="°"
        value={wing.tilt_deg}
        min={TILT_DEG[0]}
        max={TILT_DEG[1]}
        step={1}
        digits={0}
        hint={p("tilt_hint")}
        onChange={(v) => onChange({ tilt_deg: clamp(v, TILT_DEG) })}
      />
      <SliderField
        label={p("layers")}
        unit=""
        value={wing.layers}
        min={LAYERS[0]}
        max={LAYERS[1]}
        step={1}
        digits={0}
        hint={p("layers_hint")}
        onChange={(v) => onChange({ layers: clamp(Math.round(v), LAYERS) })}
      />
    </>
  );
}

function MorphoTiles({ shown }: { shown: WingFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.morpho.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "centre", label: p("centre_tile"), value: shown.centre_nm, digits: 0, unit: "nm" },
        { key: "share", label: p("share_tile"), value: shown.centre_pct, digits: 1, unit: "%" },
        { key: "layer", label: p("layer_tile"), value: shown.layer_way_nm, digits: 0, unit: "nm" },
        { key: "gap", label: p("gap_tile"), value: shown.gap_way_nm, digits: 0, unit: "nm" },
      ]}
    />
  );
}

function MorphoPlay({ start }: { start: MorphoRequest }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.morpho.play.${key}`);
  const [wing, setWing] = useState<Wing>(() => ({ ...start }));
  const shown = useMemo(() => figures(wing), [wing]);
  const status = useStatus(wing, shown);
  const change = (next: Partial<Wing>) => setWing({ ...wing, ...next });
  const filling = FILLINGS.find(([, index]) => index === wing.index)?.[0] ?? "none";

  // A check case's "Set it up".
  useCheckSetting("morpho", (setting) => {
    change({
      index: settingNumber(setting, "index", wing.index),
      gap_nm: settingNumber(setting, "gap_nm", wing.gap_nm),
      tilt_deg: settingNumber(setting, "tilt_deg", wing.tilt_deg),
      layers: settingNumber(setting, "layers", wing.layers),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("filling")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={filling}
            onChange={(name: string) => change({ index: FILLINGS.find(([key]) => key === name)?.[1] ?? wing.index })}
            options={FILLINGS.map(([name]) => ({ value: name, label: p(`fillings.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <WingsView wing={wing} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <StackView wing={wing} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.morpho.stack.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <SpectrumChart wing={wing} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.morpho.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <MorphoSliders wing={wing} onChange={change} />
          <MorphoTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
