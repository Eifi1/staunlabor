import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CorrugatedRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/corrugated";
import { CorrugatedComputed, CorrugatedModel, CorrugatedTrick } from "./corrugated-sections";
import { CarryChart, ChartLegend, SheetView, gramText } from "./corrugated-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  ANGLE_DEG,
  GRAMMAGE,
  LOAD_G,
  SPAN_MM,
  WALLS,
  bestWalls,
  figures,
  type FoldedFigures,
  type Setup,
} from "./simulate/corrugated";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How steeply the button folds the walls, degrees. */
const FOLDED_DEG = 60;
/** A sag below this, mm, is told as less than it. */
const LEAST_MM = 0.01;
const NBSP = "\u00a0";
/** The preview: flat for a moment, folded up, the book laid on, held; seconds. */
const PREVIEW = { flat: 0.7, folded: 2.5, laden: 3.2, loop: 7.5 } as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * A sheet of paper carries a book (`experiments.corrugated`): an A4 sheet across a gap, flat or folded, from the browser port
 * (`simulate/corrugated.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function CorrugatedPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.corrugated as CorrugatedRequest | undefined) ?? null;
  const [chosen, setChosen] = useState<Setup | null>(null);
  const setup = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="corrugated"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.corrugated.at.sheet")}</p>
          <p>{t("experiments.corrugated.at.fold")}</p>
        </>
      }
      whatHappens={<CorrugatedModel />}
      computed={<CorrugatedComputed />}
      sweetSpot={<CorrugatedTrick start={start} />}
    >
      {defaults.isPending || !setup ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <CorrugatedPlay setup={setup} onSetup={setChosen} />
      )}
    </ExhibitFrame>
  );
}

/** The flat sheet hanging in the gap, folding up and carrying its book, for the overview. */
export function CorrugatedPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.corrugated as CorrugatedRequest | undefined;
  return start ? <CorrugatedLoop start={start} paused={paused} /> : <PreviewPending />;
}

function CorrugatedLoop({ start, paused = false }: { start: Setup } & Omit<PreviewMode, "preview">) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const now = clock % PREVIEW.loop;
  const share = clamp((now - PREVIEW.flat) / (PREVIEW.folded - PREVIEW.flat), [0, 1]);
  const setup = { ...start, angle_deg: start.angle_deg * share, load_g: now >= PREVIEW.laden ? start.load_g : 0 };
  return <SheetView setup={setup} shown={figures(setup)} />;
}

/** Whether the sheet holds, how far it sags and what it carries; or how it gave way. */
function useStatus(setup: Setup, shown: FoldedFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.corrugated.play.${key}`, values);
  if (shown.carries_g === 0) return p("status.own");
  const carries = gramText(shown.carries_g, locale);
  const load = formatNumber(setup.load_g, 0, locale);
  if (!shown.holds) return p(`status.${shown.limit}`, { load, carries });
  const sag = shown.own_sag_mm + shown.load_sag_mm;
  const mm = (value: number, digits: number) => `${formatNumber(value, digits, locale)}${NBSP}mm`;
  const values = {
    load,
    carries,
    sag: sag < LEAST_MM ? p("less", { least: mm(LEAST_MM, 2) }) : mm(sag, sag < 1 ? 2 : 1),
    times: formatNumber(shown.times, shown.times < 10 ? 1 : 0, locale),
  };
  return p(setup.load_g > 0 ? "status.holds" : "status.empty", values);
}

function CorrugatedSliders({ setup, onChange }: { setup: Setup; onChange: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.corrugated.play.${key}`);
  return (
    <>
      <SliderField
        label={p("walls")}
        unit=""
        value={setup.walls}
        min={WALLS[0]}
        max={WALLS[1]}
        step={1}
        digits={0}
        hint={p("walls_hint")}
        onChange={(v) => onChange({ walls: Math.round(clamp(v, WALLS)) })}
      />
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE_DEG[0]}
        max={ANGLE_DEG[1]}
        step={1}
        digits={0}
        hint={p("angle_hint")}
        onChange={(v) => onChange({ angle_deg: clamp(v, ANGLE_DEG) })}
      />
      <SliderField
        label={p("load")}
        unit="g"
        value={setup.load_g}
        min={LOAD_G[0]}
        max={LOAD_G[1]}
        step={10}
        digits={0}
        hint={p("load_hint")}
        onChange={(v) => onChange({ load_g: clamp(v, LOAD_G) })}
      />
      <SliderField
        label={p("span")}
        unit="mm"
        value={setup.span_mm}
        min={SPAN_MM[0]}
        max={SPAN_MM[1]}
        step={5}
        digits={0}
        onChange={(v) => onChange({ span_mm: clamp(v, SPAN_MM) })}
      />
      <SliderField
        label={p("paper")}
        unit="g/m²"
        value={setup.grammage}
        min={GRAMMAGE[0]}
        max={GRAMMAGE[1]}
        step={5}
        digits={0}
        hint={p("paper_hint")}
        onChange={(v) => onChange({ grammage: clamp(v, GRAMMAGE) })}
      />
    </>
  );
}

function CorrugatedTiles({ shown }: { shown: FoldedFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.corrugated.play.${key}`, values);
  const digits = (value: number) => (value < 10 ? 1 : 0);
  const best = formatNumber(shown.best_wall_mm, 1, locale);
  return (
    <Figures
      tiles={[
        { key: "carries", label: p("carries"), value: shown.carries_g, digits: digits(shown.carries_g), unit: "g" },
        { key: "sheet", label: p("sheet"), value: shown.sheet_g, digits: 1, unit: "g" },
        { key: "stiffer", label: p("stiffer"), value: shown.stiffer, digits: digits(shown.stiffer), unit: "×" },
        { key: "height", label: p("height"), value: shown.height_mm, digits: 1, unit: "mm" },
        {
          key: "wall",
          label: p("wall"),
          value: shown.wall_mm,
          digits: 1,
          unit: "mm",
          note: p("wall_note", { best: `${best}${NBSP}mm` }),
        },
        {
          key: "stress",
          label: p("stress"),
          value: shown.stress_mpa,
          digits: 1,
          unit: "MPa",
          note: shown.stress_mpa === null ? p("stress_none") : undefined,
        },
      ]}
    />
  );
}

function CorrugatedPlay({ setup, onSetup }: { setup: Setup; onSetup: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.corrugated.play.${key}`);
  const shown = figures(setup);
  const status = useStatus(setup, shown);
  const change = (next: Partial<Setup>) => onSetup({ ...setup, ...next });
  const flat = setup.angle_deg === 0;
  const best = bestWalls(setup);

  // A check case's "Set it up": the folds, the gap, the load and the paper.
  useCheckSetting("corrugated", (setting) => {
    onSetup({
      walls: Math.round(settingNumber(setting, "walls", setup.walls)),
      angle_deg: settingNumber(setting, "angle_deg", setup.angle_deg),
      span_mm: settingNumber(setting, "span_mm", setup.span_mm),
      load_g: settingNumber(setting, "load_g", setup.load_g),
      grammage: settingNumber(setting, "grammage", setup.grammage),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => change({ angle_deg: flat ? FOLDED_DEG : 0 })}>
            {p(flat ? "fold" : "flatten")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={flat || setup.walls === best}
            onClick={() => change({ walls: best })}
          >
            {p("best")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <SheetView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1">
            <CarryChart setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.corrugated.chart.caption")}
            </figcaption>
            <ChartLegend />
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <CorrugatedSliders setup={setup} onChange={change} />
          <CorrugatedTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
