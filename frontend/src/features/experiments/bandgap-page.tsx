import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, formatPowerOfTen, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BandgapRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BandgapComputed, BandgapModel, BandgapTrick } from "./bandgap-sections";
import { ChainView, GapView } from "./bandgap-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/bandgap";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ATOMS,
  GAP_EV,
  LIGHT_NM,
  SPACING_NM,
  WARMTH_C,
  figures,
  type BandgapFigures,
  type Setup,
} from "./simulate/bandgap";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The gaps of the four solids the page offers, eV (Wikipedia, "List of semiconductor materials" and "Band gap"). */
const SOLIDS = { germanium: 0.67, silicon: 1.12, diamond: 5.47, silica: 9 } as const;
/** The preview's atoms move apart and together: the middle and the swing, nm, how long it takes, s, and where it starts, close together. */
const PREVIEW = { middle: 0.5, swing: 0.28, period: 12, start: 6.7 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Why copper conducts and glass does not (`experiments.bandgap`): the levels of a row of atoms that spread to bands as it is pushed
 * together, and what warmth and light do at the gap of real solids, from the browser port (`simulate/bandgap.ts`, held to the
 * engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function BandgapPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bandgap as BandgapRequest | undefined;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="bandgap"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.bandgap.at.atoms")}</p>
          <p>{t("experiments.bandgap.at.page")}</p>
        </>
      }
      whatHappens={<BandgapModel />}
      computed={<BandgapComputed />}
      sweetSpot={<BandgapTrick setup={setup ?? null} />}
    >
      {defaults.isPending || !setup || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BandgapPlay setup={setup} start={start} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** Eight atoms with two electrons each, drifting together and apart, for the overview. */
export function BandgapPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.bandgap as BandgapRequest | undefined;
  return start ? <DriftingRow start={start} paused={paused} /> : <PreviewPending />;
}

function DriftingRow({ start, paused = false }: { start: Setup; paused?: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState<number>(PREVIEW.start);
  useFrameLoop(running, (dt) => setClock((now) => (now + dt) % PREVIEW.period));
  const spacing = PREVIEW.middle + PREVIEW.swing * Math.cos((2 * Math.PI * clock) / PREVIEW.period);
  return <ChainView setup={{ ...start, electrons: 2, spacing_nm: clamp(spacing, SPACING_NM) }} />;
}

interface CardProps {
  setup: Setup;
  shown: BandgapFigures;
  onChange: (next: Partial<Setup>) => void;
}

function BandgapPlay({ setup, start, onSetup }: { setup: Setup; start: Setup; onSetup: (next: Setup) => void }) {
  const shown = useMemo(() => figures(setup), [setup]);
  const change = (next: Partial<Setup>) => onSetup({ ...setup, ...next });

  // A check case's "Set it up": the row, or the solid with its warmth and light.
  useCheckSetting("bandgap", (setting) => {
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    onSetup({
      atoms: n("atoms"),
      spacing_nm: n("spacing_nm"),
      electrons: n("electrons"),
      gap_ev: n("gap_ev"),
      warmth_c: n("warmth_c"),
      light_nm: n("light_nm"),
    });
    return true;
  });

  return (
    <>
      <ChainCard setup={setup} shown={shown} onChange={change} start={start} />
      <SolidCard setup={setup} shown={shown} onChange={change} />
    </>
  );
}

/** What a long row of these atoms does, and why. */
function useStatus(setup: Setup, shown: BandgapFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const key = setup.atoms === 1 ? "one" : shown.state;
  const values: Record<string, string> = { gap: formatNumber(shown.left_ev, 2, locale) };
  return t(`experiments.bandgap.status.${key}`, values);
}

/** The atoms pushed together: their levels, the electrons on them, and whether a long row conducts. */
function ChainCard({ setup, shown, onChange, start }: CardProps & { start: Setup }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.bandgap.play.${key}`);
  const status = useStatus(setup, shown);
  const row = { atoms: start.atoms, spacing_nm: start.spacing_nm, electrons: start.electrons };
  const untouched =
    setup.atoms === row.atoms && setup.spacing_nm === row.spacing_nm && setup.electrons === row.electrons;
  const tiles: Tile[] = [
    { key: "spread", label: p("spread_tile"), value: shown.spread_ev, digits: 2, unit: "eV" },
    { key: "step", label: p("step_tile"), value: shown.step_ev, digits: 2, unit: "eV" },
  ];
  if (shown.left_ev > 0) {
    tiles.push({ key: "left", label: p("left_tile"), value: shown.left_ev, digits: 2, unit: "eV" });
  }
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<RestartButton disabled={untouched} onClick={() => onChange(row)} />}
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("electrons")}
            labelPlacement="above"
            size="sm"
            value={`${setup.electrons}`}
            onChange={(v: string) => onChange({ electrons: v === "2" ? 2 : 1 })}
            options={["1", "2"].map((value) => ({ value, label: p(`electrons_${value}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <ChainView setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SliderField
            label={p("spacing")}
            unit="nm"
            value={setup.spacing_nm}
            min={SPACING_NM[0]}
            max={SPACING_NM[1]}
            step={0.01}
            digits={2}
            hint={p("spacing_hint")}
            onChange={(v) => onChange({ spacing_nm: clamp(v, SPACING_NM) })}
          />
          <SliderField
            label={p("atoms")}
            unit=""
            value={setup.atoms}
            min={ATOMS[0]}
            max={ATOMS[1]}
            step={1}
            digits={0}
            hint={p("atoms_hint")}
            onChange={(v) => onChange({ atoms: Math.round(clamp(v, ATOMS)) })}
          />
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}

/** A real solid's gap: what warmth lifts across it, and whether the light is taken up. */
function SolidCard({ setup, shown, onChange }: CardProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.bandgap.solid.${key}`, values);
  const held = p(shown.carriers_lg < 0 ? "none" : "some", { n: formatPowerOfTen(10 ** shown.carriers_lg, { locale }) });
  const light = p(shown.taken ? "taken" : "passes", { ev: formatNumber(shown.quantum_ev, 2, locale) });
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <p className="mb-1 text-sm">{p("stuff")}</p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(SOLIDS).map(([key, gap]) => (
              <Button
                key={key}
                size="sm"
                variant={setup.gap_ev === gap ? "default" : "secondary"}
                aria-pressed={setup.gap_ev === gap}
                onClick={() => onChange({ gap_ev: gap })}
              >
                {p(key)}
              </Button>
            ))}
          </div>
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <GapView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" data-testid="solid">
            {`${held} ${light}`}
          </p>
          <SliderField
            label={p("gap")}
            unit="eV"
            value={setup.gap_ev}
            min={GAP_EV[0]}
            max={GAP_EV[1]}
            step={0.01}
            digits={2}
            hint={p("gap_hint")}
            onChange={(v) => onChange({ gap_ev: clamp(v, GAP_EV) })}
          />
          <SliderField
            label={p("warmth")}
            unit="°C"
            value={setup.warmth_c}
            min={WARMTH_C[0]}
            max={WARMTH_C[1]}
            step={1}
            digits={0}
            hint={p("warmth_hint")}
            onChange={(v) => onChange({ warmth_c: clamp(v, WARMTH_C) })}
          />
          <SliderField
            label={p("light")}
            unit="nm"
            value={setup.light_nm}
            min={LIGHT_NM[0]}
            max={LIGHT_NM[1]}
            step={1}
            digits={0}
            log
            hint={p("light_hint")}
            onChange={(v) => onChange({ light_nm: clamp(v, LIGHT_NM) })}
          />
          <Figures
            tiles={[
              {
                key: "warmer",
                label: p("warmer_tile"),
                value: shown.warmer,
                digits: shown.warmer < 100 ? 2 : 0,
              },
              { key: "tenth", label: p("tenth_tile"), value: shown.tenth_ev, digits: 3, unit: "eV" },
              { key: "edge", label: p("edge_tile"), value: shown.edge_nm, digits: 0, unit: "nm" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
