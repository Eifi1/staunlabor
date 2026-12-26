import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TyrepressureRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tyrepressure";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BIKE, figures, type Kind, type Rig, type TyrepressureFigures } from "./simulate/tyrepressure";
import { SIDE } from "./stage";
import { TyrepressureComputed, TyrepressureModel, TyrepressureTrick } from "./tyrepressure-sections";
import { PatchView, UnderView, areaDigits, areaText } from "./tyrepressure-views";
import { useExperimentsDefaults } from "./use-experiments";

type Ends = readonly [number, number];

/** The sliders' ends for each vehicle: everything on the wheels, kg, and the tyres' overpressure, bar. */
const ENDS: Readonly<Record<Kind, { mass: Ends; bar: Ends }>> = {
  car: { mass: [900, 2200], bar: [1, 3.5] },
  bike: { mass: [15, 150], bar: [3, 9] },
};
/** What the button "load" makes of the mass. */
const LOADED = 1.25;

/** The preview: the air let out of the car's tyres and back in, so many seconds a round, between so many bar. */
const PREVIEW = { round_s: 8, least_bar: 1, most_bar: 3.5 } as const;

/** Two digits where they hold the pressure exactly, else one: half of 2.3 bar is 1.15 and not 1.2. */
const barDigits = (bar: number) => {
  const millionths = Math.round(bar * 1e6);
  return millionths % 1e4 === 0 && millionths % 1e5 !== 0 ? 2 : 1;
};

const clamp = (v: number, [lo, hi]: Ends) => Math.min(hi, Math.max(lo, v));

/**
 * A car on four postcards (`experiments.tyrepressure`): how large the patch under a tyre is, from the browser port
 * (`simulate/tyrepressure.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function TyrepressurePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tyrepressure as TyrepressureRequest | undefined;
  const [chosen, setChosen] = useState<Rig | null>(null);
  const rig = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="tyrepressure"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tyrepressure.at.glass")}</p>
          <p>{t("experiments.tyrepressure.at.set")}</p>
        </>
      }
      whatHappens={<TyrepressureModel />}
      computed={<TyrepressureComputed />}
      sweetSpot={<TyrepressureTrick rig={rig} />}
    >
      {defaults.isPending || !rig || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TyrepressurePlay rig={rig} start={start} onRig={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The car from below, its patches growing and shrinking with the air, for the overview. */
export function TyrepressurePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.tyrepressure as TyrepressureRequest | undefined;
  return start ? <TyrepressureLoop start={start} paused={paused} /> : <PreviewPending />;
}

function TyrepressureLoop({ start, paused = false }: { start: Rig } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const share = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.round_s)) / 2;
  const rig = { ...start, bar: PREVIEW.least_bar + (PREVIEW.most_bar - PREVIEW.least_bar) * share };
  return <UnderView rig={rig} shown={figures(rig)} />;
}

/** How large each patch is, in postcards too, and how hard it presses on the ground. */
function useStatus(rig: Rig, shown: TyrepressureFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  return t(`experiments.tyrepressure.play.status.${rig.kind}`, {
    area: areaText(shown.patch_cm2, locale),
    cards: formatNumber(shown.postcards, 2, locale),
    bar: `${formatNumber(rig.bar, barDigits(rig.bar), locale)}\u00a0bar`,
  });
}

function TyrepressureSliders({ rig, onChange }: { rig: Rig; onChange: (next: Partial<Rig>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tyrepressure.play.${key}`);
  const ends = ENDS[rig.kind];
  return (
    <>
      <SliderField
        label={p("bar")}
        unit="bar"
        value={rig.bar}
        min={ends.bar[0]}
        max={ends.bar[1]}
        step={0.1}
        digits={barDigits(rig.bar)}
        hint={p("bar_hint")}
        onChange={(v) => onChange({ bar: clamp(v, ends.bar) })}
      />
      <SliderField
        label={p(rig.kind === "car" ? "mass_car" : "mass_bike")}
        unit="kg"
        value={rig.mass_kg}
        min={ends.mass[0]}
        max={ends.mass[1]}
        step={rig.kind === "car" ? 10 : 1}
        digits={0}
        hint={p("mass_hint")}
        onChange={(v) => onChange({ mass_kg: clamp(v, ends.mass) })}
      />
    </>
  );
}

function TyrepressureTiles({ shown }: { shown: TyrepressureFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tyrepressure.play.${key}`);
  const area = (cm2: number) => ({ value: cm2, digits: areaDigits(cm2), unit: "cm²" });
  return (
    <Figures
      tiles={[
        { key: "patch", label: p("patch"), ...area(shown.patch_cm2) },
        { key: "total", label: p("total"), ...area(shown.total_cm2) },
        { key: "load", label: p("load_n"), value: shown.load_n, digits: 0, unit: "N" },
        { key: "long", label: p("long"), value: shown.long_cm, digits: 1, unit: "cm" },
        { key: "wide", label: p("wide"), value: shown.wide_cm, digits: 1, unit: "cm" },
        { key: "shoes", label: p("shoes"), value: shown.times_shoes, digits: 1 },
      ]}
    />
  );
}

function TyrepressurePlay({
  rig,
  start,
  onRig,
}: {
  rig: Rig;
  /** The page's start, what the car begins with again. */
  start: Rig;
  onRig: (next: Rig) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.tyrepressure.play.${key}`);
  const shown = figures(rig);
  const status = useStatus(rig, shown);
  const ends = ENDS[rig.kind];
  const change = (next: Partial<Rig>) => onRig({ ...rig, ...next });

  // A check case's "Set it up": the vehicle, its mass and its tyres' pressure.
  useCheckSetting("tyrepressure", (setting) => {
    onRig({
      kind: setting.kind === "bike" ? "bike" : "car",
      mass_kg: settingNumber(setting, "mass_kg", rig.mass_kg),
      bar: settingNumber(setting, "bar", rig.bar),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            variant="secondary"
            size="sm"
            disabled={rig.bar / 2 < ends.bar[0]}
            onClick={() => change({ bar: rig.bar / 2 })}
          >
            {p("halve")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={rig.mass_kg * LOADED > ends.mass[1]}
            onClick={() => change({ mass_kg: rig.mass_kg * LOADED })}
          >
            {p("more")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <UnderView rig={rig} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-2">
            <PatchView rig={rig} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("patch_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ToggleGroup
            label={p("kind")}
            labelPlacement="above"
            size="sm"
            value={rig.kind}
            onChange={(v: Kind) => onRig(v === "bike" ? BIKE : start)}
            options={[
              { value: "car", label: p("kind_car") },
              { value: "bike", label: p("kind_bike") },
            ]}
          />
          <TyrepressureSliders rig={rig} onChange={change} />
          <TyrepressureTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
