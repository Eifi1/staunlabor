import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MassspecRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/massspec";
import { ExhibitFrame } from "./exhibit-frame";
import { MassspecComputed, MassspecModel, MassspecTrick } from "./massspec-sections";
import { FULL_S, PlateChart, SceneView, flightOf } from "./massspec-views";
import { startsRunning, useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ELEMENTS,
  MOST_IONS,
  SLIT_MM,
  TESLA,
  VOLTS,
  figures,
  ion,
  type Element,
  type Look,
  type MassspecFigures,
} from "./simulate/massspec";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's stretch of the play, seconds: atoms in the air from its first picture on. */
const PREVIEW = { from: 6, to: 30 } as const;

const ELEMENT_NAMES = Object.keys(ELEMENTS) as Element[];

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/** The look a check case asks for, over the reader's. */
function lookFrom(current: Look, setting: CheckSetting): Look {
  return {
    element: ELEMENT_NAMES.find((name) => name === setting.element) ?? current.element,
    volts: settingNumber(setting, "volts", current.volts),
    tesla: settingNumber(setting, "tesla", current.tesla),
    slit_mm: settingNumber(setting, "slit_mm", current.slit_mm),
  };
}

/**
 * The scales for atoms (`experiments.massspec`): a voltage speeds atoms up, a
 * magnet bends them into half circles, and on the plate the light ones land
 * nearer than the heavy ones, from the browser port (`simulate/massspec.ts`,
 * held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults.
 */
export function MassspecPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.massspec as MassspecRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="massspec"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.massspec.at.scales")}</p>
          <p>{t("experiments.massspec.at.page")}</p>
        </>
      }
      whatHappens={<MassspecModel />}
      computed={<MassspecComputed />}
      sweetSpot={<MassspecTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MassspecPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Neon's atoms flying and their lines growing, for the overview. */
export function MassspecPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.massspec as MassspecRequest | undefined;
  return start ? <MassspecPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

function MassspecSliders({ look, onChange }: { look: Look; onChange: (next: Partial<Look>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.massspec.play.${key}`);
  return (
    <>
      <SliderField
        label={p("tesla")}
        unit="T"
        value={look.tesla}
        min={TESLA[0]}
        max={TESLA[1]}
        step={0.01}
        digits={2}
        hint={p("tesla_hint")}
        onChange={(v) => onChange({ tesla: clamp(v, TESLA) })}
      />
      <SliderField
        label={p("volts")}
        unit="V"
        value={look.volts}
        min={VOLTS[0]}
        max={VOLTS[1]}
        step={1}
        digits={0}
        hint={p("volts_hint")}
        onChange={(v) => onChange({ volts: clamp(v, VOLTS) })}
      />
      <SliderField
        label={p("slit")}
        unit="mm"
        value={look.slit_mm}
        min={SLIT_MM[0]}
        max={SLIT_MM[1]}
        step={0.1}
        digits={1}
        log
        marks={[1]}
        hint={p("slit_hint")}
        onChange={(v) => onChange({ slit_mm: clamp(v, SLIT_MM) })}
      />
    </>
  );
}

function MassspecTiles({ shown }: { shown: MassspecFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.massspec.play.${key}`);
  return (
    <Figures
      tiles={[
        {
          key: "landing",
          label: p("landing_tile"),
          value: shown.landing_cm,
          digits: 1,
          unit: "cm",
          note: p("frequent"),
        },
        { key: "weighed", label: p("weighed_tile"), value: shown.weighed_u, digits: 2, unit: "u", note: p("frequent") },
        { key: "mean", label: p("mean_tile"), value: shown.mean_u, digits: 2, unit: "u", note: p("mean_note") },
        {
          key: "gap",
          label: p("gap_tile"),
          value: shown.gap_mm,
          digits: 1,
          unit: "mm",
          note: shown.gap_mm === null ? p("no_gap") : undefined,
        },
        {
          key: "resolving",
          label: p("resolving_tile"),
          value: shown.resolving,
          digits: 0,
          note: p("resolving_note"),
        },
        { key: "speed", label: p("speed_tile"), value: shown.speed_km_s, digits: 0, unit: "km/s" },
        { key: "half", label: p("half_tile"), value: shown.half_turn_us, digits: 1, unit: "µs" },
        { key: "tube", label: p("tube_tile"), value: shown.tube_us, digits: 1, unit: "µs", note: p("tube_note") },
      ]}
    />
  );
}

/** The element that is weighed, above the views. */
function ElementChoice({ value, onChange }: { value: Element; onChange: (next: Element) => void }) {
  const { t } = useTranslation();
  return (
    <ToggleGroup
      label={t("experiments.massspec.play.element")}
      labelPlacement="above"
      size="sm"
      value={value}
      onChange={onChange}
      options={ELEMENT_NAMES.map((name) => ({ value: name, label: t(`experiments.massspec.element.${name}`) }))}
    />
  );
}

function MassspecPlay({ start, preview = false, paused = false }: { start: MassspecRequest } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused });
  const [look, setLook] = useState<Look>(() => ({
    element: start.element,
    volts: start.volts,
    tesla: start.tesla,
    slit_mm: start.slit_mm,
  }));
  // For a reader who asked for reduced motion the plate is full from the start.
  const [clock, setClock] = useState<number>(() => (preview ? PREVIEW.from : startsRunning() ? 0 : FULL_S));
  const shown = useMemo(() => figures(look), [look]);
  const atoms = useMemo(() => Array.from({ length: MOST_IONS }, (_, k) => ion(look.element, k)), [look.element]);
  const { flying, done } = flightOf(look.element, atoms, clock);

  useFrameLoop(running, (dt) => {
    const next = clock + dt;
    if (preview) setClock(next > PREVIEW.to ? PREVIEW.from : next);
    else {
      setClock(Math.min(FULL_S, next));
      if (next >= FULL_S) setRunning(false);
    }
  });

  const change = (next: Partial<Look>) => setLook({ ...look, ...next });
  const fill = () => {
    setRunning(false);
    setClock(FULL_S);
  };

  // A check case's "Set it up": its element, voltage, field and slit, and the plate full.
  useCheckSetting("massspec", (setting) => {
    if (preview) return false;
    setLook(lookFrom(look, setting));
    fill();
    return true;
  });

  const scene = <SceneView look={look} flying={flying} done={done} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.massspec.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(next) => {
              // A full plate starts anew.
              if (next && clock >= FULL_S) setClock(0);
              setRunning(next);
            }}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          <Button variant="secondary" size="sm" disabled={clock >= FULL_S} onClick={fill}>
            {p("all")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ElementChoice value={look.element} onChange={(element) => change({ element })} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <PlateChart look={look} done={done} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.massspec.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <MassspecSliders look={look} onChange={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.massspec.play.status.${shown.state}`, {
              element: t(`experiments.massspec.element.${look.element}`),
              lines: formatNumber(shown.lines, 0, locale),
              isotopes: formatNumber(shown.isotopes, 0, locale),
              slit: formatNumber(look.slit_mm, 1, locale),
            })}
          </p>
          <MassspecTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
