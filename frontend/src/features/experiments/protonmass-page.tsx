import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, splitPowerOfTen, superscriptNumber, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { ProtonmassRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/protonmass";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ProtonmassComputed, ProtonmassModel, ProtonmassTrick } from "./protonmass-sections";
import { massText, ScalesView } from "./protonmass-views";
import {
  figures,
  MASS_KG,
  STAGES,
  THINGS,
  type ProtonmassFigures,
  type Setup,
  type Stage,
  type Thing,
} from "./simulate/protonmass";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const NAMES = Object.keys(THINGS) as Thing[];
/** How long the preview rests at each stage, s. */
const PREVIEW_S = 2.5;

const clampMass = (kg: number) => Math.min(MASS_KG[1], Math.max(MASS_KG[0], kg));

/** What a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    thing: NAMES.find((name) => name === setting.thing) ?? current.thing,
    mass_kg: settingNumber(setting, "mass_kg", current.mass_kg),
    stage: STAGES.find((stage) => stage === setting.stage) ?? current.stage,
  };
}

/**
 * Mass that is not in the parts (`experiments.protonmass`): a thing on the scales, whole, as atoms, as nucleons and as quarks, from
 * the browser port (`simulate/protonmass.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function ProtonmassPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.protonmass as ProtonmassRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start ?? null;
  return (
    <ExhibitFrame
      exhibit="protonmass"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.protonmass.at.scales")}</p>
          <p>{t("experiments.protonmass.at.play")}</p>
        </>
      }
      whatHappens={<ProtonmassModel />}
      computed={<ProtonmassComputed />}
      sweetSpot={<ProtonmassTrick setup={setup} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <ProtonmassPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** A person taken apart step by step, for the overview. */
export function ProtonmassPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.protonmass as ProtonmassRequest | undefined;
  return start ? <ProtonmassLoop start={start} paused={paused} /> : <PreviewPending />;
}

function ProtonmassLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((now) => now + dt));
  const stage = STAGES[Math.floor(clock / PREVIEW_S) % STAGES.length];
  return <ScalesView setup={{ ...start, stage }} />;
}

function useStatus(setup: Setup, shown: ProtonmassFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const values: Record<string, string> = {
    mass: massText(setup.mass_kg, locale),
    now: massText(shown.shown_kg, locale),
    gained: massText(shown.gained_kg, locale),
    missing: massText(shown.missing_kg, locale),
    share: formatNumber(100 * shown.missing_share, 1, locale),
  };
  return t(`experiments.protonmass.play.status.${setup.stage}`, values);
}

/** A number of particles as a power of ten. */
function count(value: number): Pick<Tile, "value" | "digits" | "unit"> {
  const { mantissa, exponent } = splitPowerOfTen(value, { digits: 1 });
  return { value: mantissa, digits: 1, unit: `· 10${superscriptNumber(exponent)}` };
}

/** A mass in the unit its text has. */
function mass(kg: number): Pick<Tile, "value" | "digits" | "unit"> {
  if (kg < 1) return { value: 1000 * kg, digits: kg < 0.01 ? 1 : 0, unit: "g" };
  return { value: kg, digits: kg < 10 ? 2 : 1, unit: "kg" };
}

/** What is counted and weighed, each figure from the stage on at which it lies on the scales. */
function ProtonmassTiles({ setup, shown }: { setup: Setup; shown: ProtonmassFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.protonmass.play.${key}`, values);
  const reached = STAGES.indexOf(setup.stage);
  const error = massText(shown.quark_error_kg, locale);
  const tiles: Tile[] = [];
  if (reached >= 1) tiles.push({ key: "atoms", label: p("atoms"), ...count(shown.atoms) });
  if (reached >= 2)
    tiles.push(
      { key: "protons", label: p("protons"), ...count(shown.protons), note: p("protons_note") },
      { key: "neutrons", label: p("neutrons"), ...count(shown.neutrons) },
    );
  if (reached >= 3)
    tiles.push(
      { key: "quarks", label: p("quarks"), ...mass(shown.quark_kg), note: p("quarks_note", { error }) },
      { key: "electrons", label: p("electrons"), ...mass(shown.electron_kg) },
      { key: "missing", label: p("missing"), ...mass(shown.missing_kg) },
    );
  return tiles.length > 0 ? <Figures tiles={tiles} /> : null;
}

function ProtonmassSetting({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.protonmass.play.${key}`);
  return (
    <>
      <ToggleGroup<Stage>
        label={p("stage")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.stage}
        onChange={(stage) => onChange({ stage })}
        options={STAGES.map((stage) => ({ value: stage, label: p(`stages.${stage}`) }))}
      />
      <ToggleGroup<Thing>
        label={p("thing")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={setup.thing}
        onChange={(thing) => onChange({ thing })}
        options={NAMES.map((thing) => ({ value: thing, label: p(`things.${thing}`) }))}
      />
      <SliderField
        label={p("mass")}
        unit="kg"
        value={setup.mass_kg}
        min={MASS_KG[0]}
        max={MASS_KG[1]}
        step={0.5}
        digits={1}
        onChange={(kg) => onChange({ mass_kg: clampMass(kg) })}
      />
    </>
  );
}

function ProtonmassPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.protonmass.play.${key}`);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const change = (next: Partial<Setup>) => onSetup({ ...setup, ...next });
  const at = STAGES.indexOf(setup.stage);

  // A check case's "Set it up": its thing, its mass and how far it is taken apart.
  useCheckSetting("protonmass", (setting) => {
    onSetup(setupFrom(setup, setting));
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" disabled={at === STAGES.length - 1} onClick={() => change({ stage: STAGES[at + 1] })}>
            {p("apart")}
          </Button>
          <Button variant="secondary" size="sm" disabled={at === 0} onClick={() => change({ stage: STAGES[0] })}>
            {p("together")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <ScalesView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="min-h-[4lh] text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ProtonmassSetting setup={setup} onChange={change} />
          <ProtonmassTiles setup={setup} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
