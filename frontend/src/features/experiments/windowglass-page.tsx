import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatSig } from "@/shared/lib/format";
import type { WindowglassRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/windowglass";
import { ExhibitFrame } from "./exhibit-frame";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CUTS_MM,
  HEIGHTS_M,
  NOTICED,
  SETTLED_C,
  SPANS_S,
  TEMPERATURES_C,
  figures,
  type Cut,
  type Pane,
  type PaneFigures,
  type Span,
} from "./simulate/windowglass";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { WindowglassComputed, WindowglassModel, WindowglassTrick } from "./windowglass-sections";
import { duration, length, powers, written } from "./windowglass-units";
import { PaneView, ViscosityChart } from "./windowglass-views";

/** The preview's pane, an hour each time: between these temperatures and back in so many seconds. */
const PREVIEW = { least: 620, most: 695, loop_s: 12 } as const;
/** An atom's width, m: of that order. */
const ATOM_M = 1e-10;

const SPANS = Object.keys(SPANS_S) as Span[];
const CUTS = Object.keys(CUTS_MM) as Cut[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The pane a check case asks for, over the reader's. */
function paneFrom(current: Pane, setting: CheckSetting): Pane {
  return {
    temperature_c: settingNumber(setting, "temperature_c", current.temperature_c),
    span: SPANS.find((span) => span === setting.span) ?? current.span,
    height_m: settingNumber(setting, "height_m", current.height_m),
    cut: CUTS.find((cut) => cut === setting.cut) ?? current.cut,
  };
}

/**
 * The old pane with the thick foot (`experiments.windowglass`): a pane of glass under its own weight, from the browser
 * port (`simulate/windowglass.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults. Nothing moves by itself, so there is nothing to stop.
 */
export function WindowglassPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.windowglass as WindowglassRequest | undefined) ?? null;
  const [chosen, setPane] = useState<Pane | null>(null);
  const pane = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="windowglass"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.windowglass.at.pane")}</p>
          <p>{t("experiments.windowglass.at.page")}</p>
        </>
      }
      whatHappens={<WindowglassModel />}
      computed={<WindowglassComputed />}
      sweetSpot={<WindowglassTrick />}
    >
      {defaults.isPending || !pane ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <WindowglassPlay pane={pane} onPane={setPane} />
      )}
    </ExhibitFrame>
  );
}

/** A pane that is heated until its foot swells, and cooled again, for the overview. */
export function WindowglassPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.windowglass as WindowglassRequest | undefined;
  return start ? <HeatedPane pane={start} paused={paused} /> : <PreviewPending />;
}

function HeatedPane({ pane, paused = false }: { pane: Pane; paused?: boolean }) {
  const [clock, setClock] = useState(0);
  useFrameLoop(!paused, (dt) => setClock((c) => c + dt));
  const middle = (PREVIEW.least + PREVIEW.most) / 2;
  const swing = (PREVIEW.most - PREVIEW.least) / 2;
  const warm = Math.round(middle - swing * Math.cos((2 * Math.PI * clock) / PREVIEW.loop_s));
  const now: Pane = { ...pane, span: "hour", temperature_c: warm };
  return <PaneView pane={now} shown={figures(now)} />;
}

/** What the reader is told: how much thicker the foot got and whether anyone would see it. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  pane: Pane,
  shown: PaneFigures,
  locale: string,
) {
  const s = (key: string, values?: Record<string, string>) => t(`experiments.windowglass.play.status.${key}`, values);
  const after = t(`experiments.windowglass.play.after.${pane.span}`);
  const warm = formatSig(pane.temperature_c, locale);
  const { gain_m: gain } = shown;
  if (gain === null) return s("run_down", { after, t: warm });
  const values = { after, t: warm, gain: written(length(gain), locale) };
  if (gain >= (NOTICED * CUTS_MM[pane.cut][1]) / 1000) return s("seen", values);
  const said = s(gain < ATOM_M ? "atom" : "unseen", values);
  return pane.cut === "even" ? said : `${said} ${s(`cut_${pane.cut}`)}`;
}

/** How long the pane stands and how it was cut. */
function PaneToggles({ pane, onPane }: { pane: Pane; onPane: (next: Pane) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.windowglass.play.${key}`);
  return (
    <>
      <ToggleGroup<Span>
        label={p("span")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={pane.span}
        onChange={(span) => onPane({ ...pane, span })}
        options={SPANS.map((span) => ({ value: span, label: p(`spans.${span}`) }))}
      />
      <ToggleGroup<Cut>
        label={p("cut")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={pane.cut}
        onChange={(cut) => onPane({ ...pane, cut })}
        options={CUTS.map((cut) => ({ value: cut, label: p(`cuts.${cut}`) }))}
      />
    </>
  );
}

/** How warm the pane is and how tall. */
function PaneSliders({ pane, onPane }: { pane: Pane; onPane: (next: Pane) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.windowglass.play.${key}`);
  return (
    <>
      <SliderField
        label={p("temperature")}
        unit="°C"
        value={pane.temperature_c}
        min={TEMPERATURES_C[0]}
        max={TEMPERATURES_C[1]}
        step={5}
        digits={1}
        marks={[SETTLED_C]}
        hint={p("temperature_hint")}
        onChange={(v) => onPane({ ...pane, temperature_c: clamp(v, TEMPERATURES_C) })}
      />
      <SliderField
        label={p("height")}
        unit="m"
        value={pane.height_m}
        min={HEIGHTS_M[0]}
        max={HEIGHTS_M[1]}
        step={0.1}
        digits={1}
        hint={p("height_hint")}
        onChange={(v) => onPane({ ...pane, height_m: clamp(v, HEIGHTS_M) })}
      />
    </>
  );
}

/** The viscosity, the weight on the foot, and what became of the pane. */
function PaneTiles({ shown }: { shown: PaneFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.windowglass.play.${key}`);
  const words = { days: t("experiments.windowglass.days"), years: t("experiments.windowglass.years") };
  const long = (m: number | null) => (m === null ? { value: null, digits: 0 } : length(m));
  const tiles: Tile[] = [
    { key: "viscosity", label: p("viscosity"), ...powers(10 ** shown.log_viscosity, "Pa·s") },
    { key: "pressure", label: p("pressure"), value: shown.pressure_pa / 1000, digits: 1, unit: "kPa" },
    { key: "gain", label: p("gain"), ...long(shown.gain_m) },
    { key: "lost", label: p("lost"), ...long(shown.lost_m) },
    { key: "noticed", label: p("noticed"), ...duration(shown.noticed_s, words) },
    { key: "noticed_c", label: p("noticed_c"), value: shown.noticed_c, digits: 0, unit: "°C" },
  ];
  return <Figures tiles={tiles} />;
}

function WindowglassPlay({ pane, onPane }: { pane: Pane; onPane: (next: Pane) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = useMemo(() => figures(pane), [pane]);

  // A check case's "Set it up": its temperature, its time and its pane.
  useCheckSetting("windowglass", (setting) => {
    onPane(paneFrom(pane, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.windowglass.play.${key}`);
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-3`}>
          <PaneToggles pane={pane} onPane={onPane} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <PaneView pane={pane} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <ViscosityChart pane={pane} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.windowglass.chart_caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <PaneSliders pane={pane} onPane={onPane} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, pane, shown, locale)}
          </p>
          <PaneTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
