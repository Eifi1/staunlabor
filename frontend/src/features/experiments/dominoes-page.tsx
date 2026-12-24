import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { DominoesRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { DominoesComputed, DominoesModel, DominoesTrick } from "./dominoes-sections";
import { EnergyChart, RowView } from "./dominoes-views";
import { massOf, powerOf, sizeOf, written } from "./dominoes-words";
import { CHECKS } from "./checks/dominoes";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  FACTOR,
  figures,
  FIRST_M,
  GAP,
  KNOCK,
  stages,
  STONES,
  THICKNESS,
  type DominoFigures,
  type Row,
} from "./simulate/dominoes";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** How long a fall lasts on the screen, seconds: as long as in the model, but never shorter or longer than this. */
const SHOWN_S = [3, 8] as const;
/** The preview's rest with the row down, seconds. */
const REST_S = 2;
/** The factors the buttons set: equal stones, the page's row, a step too big. */
const STEPS = [1, 1.5, 1.8] as const;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * The row of growing dominoes (`experiments.dominoes`): a knock on the smallest, and every stone topples a
 * larger one, from the browser port (`simulate/dominoes.ts`, held to the engine by `simulate.test.ts`). No
 * route: the start comes with the defaults.
 */
export function DominoesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.dominoes as DominoesRequest | undefined) ?? null;
  const [chosen, setRow] = useState<Row | null>(null);
  const row = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="dominoes"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.dominoes.at.row")}</p>
          <p>{t("experiments.dominoes.at.you")}</p>
          <p>{t("experiments.dominoes.at.history")}</p>
        </>
      }
      whatHappens={<DominoesModel />}
      computed={<DominoesComputed />}
      sweetSpot={<DominoesTrick row={row} />}
    >
      {defaults.isPending || !start || !row ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <DominoesPlay start={start} row={row} onRow={setRow} />
      )}
    </ExhibitFrame>
  );
}

/** The page's row falling again and again, for the overview. */
export function DominoesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.dominoes as DominoesRequest | undefined;
  return start ? <DominoesPlay start={start} row={start} preview paused={paused} /> : <PreviewPending />;
}

/** What the reader is told: the row stands, falls, or how it ended. */
function useStatus(row: Row, shown: DominoFigures, moving: "stands" | "falls" | "ended"): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.dominoes.play.status.${key}`, values);
  if (moving !== "ended") return s(moving, { n: String(row.stones) });
  if (shown.outcome === "all") {
    return s("all", {
      n: String(row.stones),
      height: written(sizeOf(shown.last_m), locale),
      times: written(powerOf(shown.gain), locale),
    });
  }
  if (shown.outcome === "short") return s("short");
  if (shown.fell === 0) return s("weak");
  // Below the limit a running row would go on: here the knock did not get it running.
  const stopped = row.factor < shown.limit ? "feeble" : "stops";
  return s(stopped, { n: String(shown.fell + 1), limit: formatNumber(shown.limit, 2, locale) });
}

/** The row's stones: their step, their gap, their thickness, the first one's height and how many. */
function DominoesSliders({ row, onRow }: { row: Row; onRow: (next: Row) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dominoes.play.${key}`);
  return (
    <>
      <SliderField
        label={p("factor")}
        unit=""
        value={row.factor}
        min={FACTOR[0]}
        max={FACTOR[1]}
        step={0.01}
        digits={2}
        marks={[1.5]}
        hint={p("factor_hint")}
        onChange={(v) => onRow({ ...row, factor: clamp(v, FACTOR) })}
      />
      <SliderField
        label={p("gap")}
        unit="%"
        value={row.gap * 100}
        min={GAP[0] * 100}
        max={GAP[1] * 100}
        step={1}
        digits={0}
        marks={[35]}
        hint={p("gap_hint")}
        onChange={(v) => onRow({ ...row, gap: clamp(v / 100, GAP) })}
      />
      <SliderField
        label={p("thickness")}
        unit="%"
        value={row.thickness * 100}
        min={THICKNESS[0] * 100}
        max={THICKNESS[1] * 100}
        step={0.5}
        digits={1}
        marks={[12.5]}
        hint={p("thickness_hint")}
        onChange={(v) => onRow({ ...row, thickness: clamp(v / 100, THICKNESS) })}
      />
      <SliderField
        label={p("first")}
        unit="mm"
        value={row.first_m * 1000}
        min={FIRST_M[0] * 1000}
        max={FIRST_M[1] * 1000}
        step={1}
        digits={0}
        marks={[8]}
        hint={p("first_hint")}
        onChange={(v) => onRow({ ...row, first_m: clamp(v / 1000, FIRST_M) })}
      />
      <SliderField
        label={p("stones")}
        unit=""
        value={row.stones}
        min={STONES[0]}
        max={STONES[1]}
        step={1}
        digits={0}
        marks={[13]}
        hint={p("stones_hint")}
        onChange={(v) => onRow({ ...row, stones: Math.round(clamp(v, STONES)) })}
      />
      <SliderField
        label={p("knock")}
        unit="×"
        value={row.knock}
        min={KNOCK[0]}
        max={KNOCK[1]}
        step={0.1}
        digits={1}
        log
        marks={[1]}
        hint={p("knock_hint")}
        onChange={(v) => onRow({ ...row, knock: clamp(v, KNOCK) })}
      />
    </>
  );
}

function DominoesTiles({ shown }: { shown: DominoFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.dominoes.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "last", label: p("last_tile"), ...sizeOf(shown.last_m) },
        { key: "mass", label: p("mass_tile"), ...massOf(shown.last_kg) },
        { key: "knock", label: p("knock_tile"), ...powerOf(shown.knock_j, "J") },
        { key: "energy", label: p("energy_tile"), ...powerOf(shown.last_j, "J") },
        { key: "pays", label: p("pays_tile"), value: shown.pays, digits: 0, unit: "×" },
        {
          key: "limit",
          label: p("limit_tile"),
          value: shown.limit,
          digits: 2,
          note: p("limit_note"),
        },
        {
          key: "kept",
          label: p("kept_tile"),
          value: shown.kept === null ? null : 100 * shown.kept,
          digits: 0,
          unit: "%",
          note: shown.kept === null ? p("no_hit") : undefined,
        },
        {
          key: "speed",
          label: p("speed_tile"),
          value: shown.speed_m_s,
          digits: 2,
          unit: "m/s",
          note: shown.speed_m_s === null ? p("no_speed") : undefined,
        },
      ]}
    />
  );
}

function DominoesPlay({
  start,
  row,
  onRow,
  preview = false,
  paused = false,
}: { start: Row; row: Row; onRow?: (next: Row) => void } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const { running, setRunning } = useRunning({ preview, paused, initially: false });
  const [clock, setClock] = useState(0);
  const run = useMemo(() => stages(row), [row]);
  const shown = useMemo(() => figures(row), [row]);
  const lasts = clamp(shown.seconds, SHOWN_S);
  const ended = clock >= lasts;
  const status = useStatus(row, shown, ended ? "ended" : clock > 0 ? "falls" : "stands");

  useFrameLoop(running, (dt) => {
    const next = clock + dt;
    if (preview) setClock(next > lasts + REST_S ? 0 : next);
    else if (next < lasts) setClock(next);
    else {
      setClock(lasts);
      setRunning(false);
    }
  });

  /** Another row: its stones stand again. */
  const change = (next: Row) => {
    setClock(0);
    setRunning(false);
    onRow?.(next);
  };

  // A check case's "Set it up": its row, standing.
  useCheckSetting("dominoes", (setting) => {
    if (preview || !onRow) return false;
    change({
      factor: settingNumber(setting, "factor", row.factor),
      gap: settingNumber(setting, "gap", row.gap),
      thickness: settingNumber(setting, "thickness", row.thickness),
      first_m: settingNumber(setting, "first_m", row.first_m),
      stones: Math.round(settingNumber(setting, "stones", row.stones)),
      knock: settingNumber(setting, "knock", row.knock),
    });
    return true;
  });

  const scene = <RowView row={row} run={run} t={Math.min(1, clock / lasts) * shown.seconds} />;
  if (preview || !onRow) return scene;

  const p = (key: string, o?: Record<string, string>) => t(`experiments.dominoes.play.${key}`, o);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            started={clock > 0 && !ended}
            onRunningChange={(on) => {
              if (on && ended) setClock(0);
              setRunning(on);
            }}
          />
          <RestartButton onClick={() => setClock(0)} onRunningChange={setRunning} />
          {STEPS.map((factor) => {
            const times = formatNumber(factor, factor === 1 ? 0 : 1, locale);
            return (
              <Button
                key={factor}
                variant="secondary"
                size="sm"
                aria-label={p("step", { times })}
                onClick={() => change({ ...start, factor })}
              >
                {`× ${times}`}
              </Button>
            );
          })}
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <EnergyChart row={row} fell={ended ? shown.fell : 0} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.dominoes.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <DominoesSliders row={row} onRow={change} />
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <DominoesTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
