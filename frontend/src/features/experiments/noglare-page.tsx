import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { NoglareRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/noglare";
import { ExhibitFrame } from "./exhibit-frame";
import { NoglareComputed, NoglareModel, NoglareTrick } from "./noglare-sections";
import { ColoursChart, GlassesView, WavesView } from "./noglare-views";
import { startsRunning, useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { GLASS_N, LAYER_N, THICKNESS_NM, WAVE_NM, figures, type NoglareFigures, type Setup } from "./simulate/noglare";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

type Ends = readonly [number, number];
type Stuff = "fluoride" | "ideal" | "titania";

/** The layer's materials to choose: magnesium fluoride's index and titanium dioxide's; the ideal one goes with the glass. */
const FLUORIDE = 1.38;
const TITANIA = 2.4;
/** How long the layer grows to a quarter of a wave, seconds, and the preview's round. */
const GROW_S = 5;
const PREVIEW_S = 8;

const clamp = (v: number, [lo, hi]: Ends) => Math.min(hi, Math.max(lo, v));
/** A quarter of a wave in a layer of this index, as the slider writes it: to a tenth of a nanometre. */
const quarter = (s: Setup) => Math.round((10 * s.wave_nm) / (4 * s.layer_n)) / 10;
/** The index that leaves nothing on this glass, as the slider writes it. */
const idealFor = (glass_n: number) => Math.round(1000 * Math.sqrt(glass_n)) / 1000;

/**
 * Glasses without a glare (`experiments.noglare`): a clear layer growing on one of two lenses, from the browser port
 * (`simulate/noglare.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function NoglarePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.noglare as NoglareRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="noglare"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.noglare.at.glasses")}</p>
          <p>{t("experiments.noglare.at.layer")}</p>
        </>
      }
      whatHappens={<NoglareModel />}
      computed={<NoglareComputed />}
      sweetSpot={<NoglareTrick />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <NoglarePlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The layer growing and the mirrored window fading, again and again, for the overview. */
export function NoglarePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.noglare as NoglareRequest | undefined;
  return start ? <NoglareLoop start={start} paused={paused} /> : <PreviewPending />;
}

function NoglareLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const grown = Math.min(1, (clock % PREVIEW_S) / GROW_S);
  return <GlassesView shown={figures({ ...start, thickness_nm: grown * quarter(start) })} />;
}

/** What comes back at the light followed and of the daylight, in words that hold at every setting. */
function useStatus(setup: Setup, shown: NoglareFigures, growing: boolean): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.noglare.play.status.${key}`, values);
  const percent = (share: number) => formatNumber(100 * share, 2, locale);
  if (growing) return s("growing");
  return s(shown.does, {
    wave: formatNumber(setup.wave_nm, 0, locale),
    share: percent(shown.share),
    bare: percent(shown.bare),
    visible: percent(shown.visible),
  });
}

function NoglareTiles({ shown }: { shown: NoglareFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.noglare.play.${key}`);
  const second = Math.hypot(shown.second_re, shown.second_im);
  return (
    <Figures
      tiles={[
        { key: "share", label: p("share"), value: 100 * shown.share, digits: 2, unit: "%" },
        { key: "bare", label: p("bare"), value: 100 * shown.bare, digits: 2, unit: "%" },
        { key: "visible", label: p("visible"), value: 100 * shown.visible, digits: 2, unit: "%" },
        { key: "mean", label: p("mean"), value: 100 * shown.mean, digits: 2, unit: "%" },
        { key: "first", label: p("first"), value: 100 * Math.abs(shown.first), digits: 1, unit: "%" },
        { key: "second", label: p("second"), value: 100 * second, digits: 1, unit: "%" },
        { key: "behind", label: p("behind"), value: shown.behind, digits: 2 },
        { key: "quarter", label: p("quarter_tile"), value: shown.quarter_nm, digits: 1, unit: "nm" },
        { key: "ideal", label: p("ideal_tile"), value: shown.ideal_n, digits: 3 },
      ]}
    />
  );
}

function NoglareSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.noglare.play.${key}`);
  return (
    <>
      <SliderField
        label={p("thickness")}
        unit="nm"
        value={setup.thickness_nm}
        min={THICKNESS_NM[0]}
        max={THICKNESS_NM[1]}
        step={1}
        digits={1}
        marks={[quarter(setup)]}
        hint={p("thickness_hint")}
        onChange={(v) => onChange({ thickness_nm: clamp(v, THICKNESS_NM) })}
      />
      <SliderField
        label={p("layer")}
        unit=""
        value={setup.layer_n}
        min={LAYER_N[0]}
        max={LAYER_N[1]}
        step={0.01}
        digits={3}
        marks={[idealFor(setup.glass_n), setup.glass_n]}
        hint={p("layer_hint")}
        onChange={(v) => onChange({ layer_n: clamp(v, LAYER_N) })}
      />
      <SliderField
        label={p("glass")}
        unit=""
        value={setup.glass_n}
        min={GLASS_N[0]}
        max={GLASS_N[1]}
        step={0.01}
        digits={2}
        hint={p("glass_hint")}
        onChange={(v) => onChange({ glass_n: clamp(v, GLASS_N) })}
      />
      <SliderField
        label={p("wave")}
        unit="nm"
        value={setup.wave_nm}
        min={WAVE_NM[0]}
        max={WAVE_NM[1]}
        step={5}
        digits={0}
        hint={p("wave_hint")}
        onChange={(v) => onChange({ wave_nm: clamp(Math.round(v), WAVE_NM) })}
      />
    </>
  );
}

function NoglarePlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.noglare.play.${key}`);
  /** For how long the layer has been growing; null while it does not. */
  const [grown, setGrown] = useState<number | null>(null);
  const shown = figures(setup);
  const status = useStatus(setup, shown, grown !== null);
  const full = quarter(setup);

  useFrameLoop(grown !== null, (dt) => {
    if (grown === null) return;
    const next = grown + dt;
    const done = next >= GROW_S;
    setGrown(done ? null : next);
    onSetup({ ...setup, thickness_nm: done ? full : (full * next) / GROW_S });
  });

  /** Any change by hand stops the growth where it is, as does stepping into a field: the next frame would write over it. */
  const change = (next: Partial<Setup>) => {
    setGrown(null);
    onSetup({ ...setup, ...next });
  };
  /** Grows the layer from nothing to a quarter of a wave, for a reader who asked for reduced motion at once. */
  const grow = () => {
    if (startsRunning()) setGrown(0);
    else change({ thickness_nm: full });
  };

  const indexOf: Record<Stuff, number> = { fluoride: FLUORIDE, ideal: idealFor(setup.glass_n), titania: TITANIA };
  const stuffs = Object.keys(indexOf) as Stuff[];
  const laid: string = stuffs.find((stuff) => indexOf[stuff] === setup.layer_n) ?? "none";
  /** A material on the glass, its layer a quarter of a wave thick. */
  const cover = (stuff: string) => {
    const layer_n = indexOf[stuff as Stuff];
    change({ layer_n, thickness_nm: quarter({ ...setup, layer_n }) });
  };

  // A check case's "Set it up": the layer, the glass and the light.
  useCheckSetting("noglare", (setting) => {
    change({
      layer_n: settingNumber(setting, "layer_n", setup.layer_n),
      thickness_nm: settingNumber(setting, "thickness_nm", setup.thickness_nm),
      glass_n: settingNumber(setting, "glass_n", setup.glass_n),
      wave_nm: settingNumber(setting, "wave_nm", setup.wave_nm),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={grown !== null} onClick={grow}>
            {p("grow")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={grown !== null || setup.thickness_nm === full}
            onClick={() => change({ thickness_nm: full })}
          >
            {p("quarter")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={grown === null && setup.thickness_nm === 0}
            onClick={() => change({ thickness_nm: 0 })}
          >
            {p("strip")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("stuff")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={laid}
            onChange={cover}
            options={stuffs.map((stuff): { value: string; label: string } => ({ value: stuff, label: p(stuff) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <GlassesView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <WavesView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("waves_caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            <ColoursChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column} onFocus={() => setGrown(null)}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <NoglareSliders setup={setup} onChange={change} />
          <NoglareTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
