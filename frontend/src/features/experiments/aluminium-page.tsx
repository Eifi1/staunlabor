import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { AluminiumRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { AluminiumComputed, AluminiumModel, AluminiumTrick } from "./aluminium-sections";
import { CellLegend, CellView, EnergyView } from "./aluminium-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/aluminium";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BATH_CM, DAY_H, figures, type AluminiumFigures, type Cell } from "./simulate/aluminium";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the current in kA, the carbon's distance in cm, the share of the current in metal in %. */
const CURRENT = { lowest: 50, highest: 500 } as const;
const GAP = { lowest: 2, highest: 6 } as const;
const YIELD = { lowest: 70, highest: 100 } as const;
/** Where the carbon hangs in an ordinary cell, "typically about 4 cm–5 cm" (the report, section 5.4.3). */
const USUAL = { from: 4, to: 5 } as const;
/** An hour of the cell in a second; the preview starts at half a day. */
const HOURS_PER_S = 1;
const PREVIEW_START_H = 12;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const cellOf = ({ current_ka, gap_cm, yield_pct }: AluminiumRequest): Cell => ({ current_ka, gap_cm, yield_pct });

/** The cell a check case asks for, over the reader's. */
function cellFrom(current: Cell, setting: CheckSetting): Cell {
  return {
    current_ka: settingNumber(setting, "current_ka", current.current_ka),
    gap_cm: settingNumber(setting, "gap_cm", current.gap_cm),
    yield_pct: settingNumber(setting, "yield_pct", current.yield_pct),
  };
}

/**
 * The metal that current sets free (`experiments.aluminium`): the cell aluminium comes from, the carbon to raise and lower,
 * and what a kilogram takes, from the browser port (`simulate/aluminium.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function AluminiumPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.aluminium as AluminiumRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="aluminium"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.aluminium.at.cell")}</p>
          <p>{t("experiments.aluminium.at.gold")}</p>
          <p>{t("experiments.aluminium.at.play")}</p>
        </>
      }
      whatHappens={<AluminiumModel />}
      computed={<AluminiumComputed />}
      sweetSpot={<AluminiumTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <AluminiumPlay start={cellOf(start)} />
      )}
    </ExhibitFrame>
  );
}

/** The cell at work, day after day, for the overview. */
export function AluminiumPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.aluminium as AluminiumRequest | undefined;
  return start ? <AluminiumPlay start={cellOf(start)} preview paused={paused} /> : <PreviewPending />;
}

/** The three sliders, what a kilogram takes in words, and the figures, beside the views. */
function AluminiumControls({
  cell,
  onCell,
  shown,
}: {
  cell: Cell;
  onCell: (c: Cell) => void;
  shown: AluminiumFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.aluminium.play.${key}`, o);
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const place = cell.gap_cm < USUAL.from ? "near" : cell.gap_cm > USUAL.to ? "far" : "usual";
  const heat = Math.round(100 * (1 - shown.needed));
  return (
    <>
      <SliderField
        label={p("gap")}
        unit="cm"
        value={cell.gap_cm}
        min={GAP.lowest}
        max={GAP.highest}
        step={0.01}
        digits={2}
        marks={[USUAL.from, BATH_CM, USUAL.to]}
        hint={p("gap_hint")}
        onChange={(v) => onCell({ ...cell, gap_cm: clamp(v, GAP.lowest, GAP.highest) })}
      />
      <SliderField
        label={p("yield")}
        unit="%"
        value={cell.yield_pct}
        min={YIELD.lowest}
        max={YIELD.highest}
        step={0.5}
        digits={1}
        marks={[95]}
        hint={p("yield_hint")}
        onChange={(v) => onCell({ ...cell, yield_pct: clamp(v, YIELD.lowest, YIELD.highest) })}
      />
      <SliderField
        label={p("current")}
        unit="kA"
        value={cell.current_ka}
        min={CURRENT.lowest}
        max={CURRENT.highest}
        step={0.5}
        digits={1}
        marks={[300]}
        hint={p("current_hint")}
        onChange={(v) => onCell({ ...cell, current_ka: clamp(v, CURRENT.lowest, CURRENT.highest) })}
      />
      <p className="text-sm font-medium text-primary" role="status">
        {`${p("status.energy", { kwh: n(shown.kwh_per_kg, 1), heat: n(heat, 0) })} ${p(`status.${place}`)}`}
      </p>
      <Figures
        tiles={[
          { key: "each", label: p("each_tile"), value: shown.kwh_per_kg, digits: 2, unit: "kWh/kg" },
          { key: "volts", label: p("volts_tile"), value: shown.volts, digits: 2, unit: "V" },
          { key: "bath", label: p("bath_tile"), value: shown.bath_v, digits: 2, unit: "V" },
          { key: "power", label: p("power_tile"), value: shown.power_kw, digits: 0, unit: "kW" },
          { key: "heat", label: p("heat_tile"), value: shown.heat_kw, digits: 0, unit: "kW" },
          { key: "metal", label: p("metal_tile"), value: shown.metal_kg, digits: 0, unit: "kg" },
          { key: "spent", label: p("spent_tile"), value: shown.kwh, digits: 0, unit: "kWh" },
          { key: "carbon", label: p("carbon_tile"), value: shown.carbon_kg, digits: 0, unit: "kg" },
          {
            key: "dioxide",
            label: p("dioxide_tile"),
            value: shown.dioxide_kg,
            digits: 0,
            unit: "kg",
            note: p("dioxide_note"),
          },
          { key: "can", label: p("can_tile"), value: shown.can_wh, digits: 0, unit: "Wh" },
        ]}
      />
    </>
  );
}

function AluminiumPlay({ start, preview = false, paused = false }: { start: Cell } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [cell, setCell] = useState(start);
  const [hours, setHours] = useState(preview ? PREVIEW_START_H : 0);
  const shown = figures(cell, hours);
  const over = hours >= DAY_H;

  useFrameLoop(running, (dt) => {
    const next = hours + dt * HOURS_PER_S;
    // The preview begins its day anew; the page stops at the end of it.
    setHours(next < DAY_H ? next : preview ? 0 : DAY_H);
    if (!preview && next >= DAY_H) setRunning(false);
  });

  // A check case's "Set it up": its cell, stopped at the case's hour.
  useCheckSetting("aluminium", (setting) => {
    if (preview) return false;
    setCell(cellFrom(cell, setting));
    setHours(clamp(settingNumber(setting, "hours", DAY_H), 0, DAY_H));
    setRunning(false);
    return true;
  });

  const scene = <CellView cell={cell} shown={shown} hours={hours} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.aluminium.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={(on) => {
              // The day is over: a new one begins.
              if (on && over) setHours(0);
              setRunning(on);
            }}
            started={hours > 0}
          />
          <RestartButton onClick={() => setHours(0)} onRunningChange={setRunning} />
          <Button
            variant="secondary"
            size="sm"
            disabled={over}
            onClick={() => {
              setHours(DAY_H);
              setRunning(false);
            }}
          >
            {p("day")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <CellLegend />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1" data-no-dock>
            <EnergyView shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.aluminium.energy.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <AluminiumControls cell={cell} onCell={setCell} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
