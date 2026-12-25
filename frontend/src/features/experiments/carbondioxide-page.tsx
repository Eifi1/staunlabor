import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CarbondioxideRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CarbondioxideComputed, CarbondioxideModel, CarbondioxideTrick } from "./carbondioxide-sections";
import { GlowChart, MoleculeView } from "./carbondioxide-views";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/carbondioxide";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  CELSIUS,
  figures,
  MOLECULES,
  swing,
  WAVELENGTH_UM,
  type Light,
  type LightFigures,
  type Molecule,
} from "./simulate/carbondioxide";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How many femtoseconds pass in a second on the screen: a swing of the bend takes 1.25 s. */
const FS_A_SECOND = 40;
/** Where the clock stands for a reader whose page does not move, and where the overview begins: the light has long been on, and
 *  the bend stands at its widest. */
const SWUNG_FS = 812;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
const isMolecule = (v: unknown): v is Molecule => MOLECULES.some((molecule) => molecule === v);

/** The page's words, and a number in the reader's language. */
function useWords() {
  const { t } = useTranslation();
  const locale = useLocale();
  return {
    p: (key: string, o?: Record<string, string>) => t(`experiments.carbondioxide.play.${key}`, o),
    n: (value: number, digits: number) => formatNumber(value, digits, locale),
  };
}

/** A share as per cent, with a decimal while it is small. */
const digitsOf = (percent: number) => (percent < 9.95 ? 1 : 0);

/**
 * The gas that swallows heat (`experiments.carbondioxide`): a molecule of carbon dioxide, nitrogen or oxygen in a heat ray of the
 * reader's wavelength, from the browser port (`simulate/carbondioxide.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults.
 */
export function CarbondioxidePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.carbondioxide as CarbondioxideRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="carbondioxide"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.carbondioxide.at.air")}</p>
          <p>{t("experiments.carbondioxide.at.page")}</p>
        </>
      }
      whatHappens={<CarbondioxideModel />}
      computed={<CarbondioxideComputed />}
      sweetSpot={<CarbondioxideTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CarbondioxidePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Carbon dioxide bending in the light of its note, for the overview. */
export function CarbondioxidePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.carbondioxide as CarbondioxideRequest | undefined;
  return start ? <PreviewPlay start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewPlay({ start, paused = false }: { start: Light } & PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(SWUNG_FS);
  useFrameLoop(running, (dt) => setClock((was) => was + dt * FS_A_SECOND));
  return <MoleculeView light={start} shown={figures(start)} swung={swing(start, clock, false)} femtoseconds={clock} />;
}

/** What the light does with the molecule, in words. */
function useStatus(light: Light, shown: LightFigures): string {
  const { p, n } = useWords();
  const percent = 100 * shown.catch;
  if (light.molecule === "n2" || light.molecule === "o2") return p(shown.note ? "status.pair" : "status.pair_beside");
  return p(`status.${shown.note ?? "beside"}`, { percent: n(percent, digitsOf(percent)) });
}

type Change = (change: Partial<Light>) => void;

/** The molecule and its notes, to set the light on. */
function Choices({ light, shown, onChange }: { light: Light; shown: LightFigures; onChange: Change }) {
  const { p, n } = useWords();
  return (
    <div className="space-y-3">
      <ToggleGroup
        label={p("molecule")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={light.molecule}
        onChange={(molecule: Molecule) => onChange({ molecule })}
        options={MOLECULES.map((value) => ({ value, label: p(`molecules.${value}`) }))}
      />
      <div className="flex flex-wrap items-center gap-2">
        {shown.modes.map((mode) => (
          <Button
            key={mode.key}
            variant="secondary"
            size="sm"
            onClick={() => onChange({ wavelength_um: Number(mode.wavelength_um.toFixed(2)) })}
          >
            {`${p(`modes.${mode.key}`)}: ${n(mode.wavelength_um, 2)}\u00a0µm`}
          </Button>
        ))}
      </div>
    </div>
  );
}

function CarbondioxideControls({ light, shown, onChange }: { light: Light; shown: LightFigures; onChange: Change }) {
  const { p } = useWords();
  const caught = 100 * shown.catch;
  return (
    <>
      <SliderField
        label={p("wavelength")}
        unit="µm"
        value={light.wavelength_um}
        min={WAVELENGTH_UM[0]}
        max={WAVELENGTH_UM[1]}
        step={0.01}
        digits={2}
        log
        hint={p("wavelength_hint")}
        onChange={(v) => onChange({ wavelength_um: clamp(v, WAVELENGTH_UM) })}
      />
      <SliderField
        label={p("celsius")}
        unit="°C"
        value={light.celsius}
        min={CELSIUS[0]}
        max={CELSIUS[1]}
        step={1}
        digits={0}
        marks={[15]}
        hint={p("celsius_hint")}
        onChange={(v) => onChange({ celsius: clamp(v, CELSIUS) })}
      />
      <Figures
        tiles={[
          { key: "catch", label: p("catch_tile"), value: caught, digits: digitsOf(caught), unit: "%" },
          { key: "terahertz", label: p("terahertz_tile"), value: shown.terahertz, digits: 1, unit: "THz" },
          {
            key: "glow",
            label: p("glow_tile"),
            value: 100 * shown.glow,
            digits: digitsOf(100 * shown.glow),
            unit: "%",
          },
          {
            key: "wait",
            label: p("wait_tile"),
            value: shown.wait_s,
            digits: 1,
            unit: "s",
            note: shown.wait_s === null ? p("never") : undefined,
          },
          {
            key: "share",
            label: p("share_tile"),
            value: shown.bend_share === null ? null : 100 * shown.bend_share,
            digits: 0,
            unit: "%",
          },
        ]}
      />
    </>
  );
}

function CarbondioxidePlay({ start }: { start: Light }) {
  const { t } = useTranslation();
  const { p } = useWords();
  const { running, setRunning } = useRunning({});
  const [light, setLight] = useState<Light>(start);
  const [knocked, setKnocked] = useState(false);
  const [clock, setClock] = useState(running ? 0 : SWUNG_FS);
  const shown = useMemo(() => figures(light), [light]);
  const status = useStatus(light, shown);
  useFrameLoop(running, (dt) => setClock((was) => was + dt * FS_A_SECOND));

  /** The light from its beginning, or, where nothing moves, once the molecule has swung up. */
  const begin = () => {
    setKnocked(false);
    setClock(running ? 0 : SWUNG_FS);
  };
  const change: Change = (next) => {
    setLight((was) => ({ ...was, ...next }));
    // Along the slider the molecule keeps swinging, or it would stand still as long as the reader pulls.
    if (next.molecule || knocked) begin();
  };
  const knock = () => {
    setKnocked(true);
    setClock(0);
  };

  // A check case's "Set it up": its molecule, its light and its ground.
  useCheckSetting("carbondioxide", (setting) => {
    setLight({
      molecule: isMolecule(setting.molecule) ? setting.molecule : light.molecule,
      wavelength_um: settingNumber(setting, "wavelength_um", light.wavelength_um),
      celsius: settingNumber(setting, "celsius", light.celsius),
    });
    begin();
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button size="sm" variant="secondary" onClick={knock}>
            {p("knock")}
          </Button>
          <RunPauseButton running={running} onRunningChange={setRunning} started={clock > 0} />
          <RestartButton onClick={begin} onRunningChange={setRunning} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <Choices light={light} shown={shown} onChange={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <MoleculeView light={light} shown={shown} swung={swing(light, clock, knocked)} femtoseconds={clock} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <GlowChart light={light} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.carbondioxide.glow.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CarbondioxideControls light={light} shown={shown} onChange={change} />
        </div>
      </div>
    </WidgetCard>
  );
}
