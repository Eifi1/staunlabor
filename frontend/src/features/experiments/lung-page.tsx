import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { LungRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { StatusLine, type Room } from "@/shared/ui/status-line";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/lung";
import { ExhibitFrame } from "./exhibit-frame";
import { LungComputed, LungModel, LungTrick } from "./lung-sections";
import { SceneView, SpeedChart } from "./lung-views";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  CHEAPEST,
  figures,
  LUNG_L,
  MOST_DEPTH,
  PER_END,
  REST_ML_S,
  SACS_L,
  type Lung,
  type LungFigures,
} from "./simulate/lung";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The widest numbers the status line comes to from the start, so that its line breaks stay (measured 2026-12-27). */
const ROOM: Room = {
  at: "experiments.lung",
  widest: {
    "scene.divisions": { depth: "00" },
    "play.status.smooth": { depth: "00", area: "0.00", share: "0.00" },
  },
};

/** The sliders' ends: the shrink factor, the air through the windpipe in mL/s. */
const SHRINK = { lowest: 0.65, highest: 0.9 } as const;
const FLOW = { lowest: 50, highest: 3000 } as const;
/** The shrink factor a later look at Weibel's data gave (2009). */
const FOUND = 0.85;
/** How long the tube waits before it divides again, s: on the page, in the preview; and the preview's rest. */
const EACH_S = 0.8;
const PREVIEW = { each: 0.3, rest: 5 } as const;

/** As many decimals as a figure needs that runs from ten-thousandths to thousands, so none reads as nought. */
const finely = (v: number) => (v < 0.01 ? 4 : v < 0.1 ? 3 : v < 10 ? 2 : 0);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The tree a check case asks for, over the reader's. */
function lungFrom(current: Lung, setting: CheckSetting): Lung {
  return {
    shrink: settingNumber(setting, "shrink", current.shrink),
    depth: Math.round(settingNumber(setting, "depth", current.depth)),
    alveoli: settingNumber(setting, "alveoli", current.alveoli ? 1 : 0) === 1,
    flow_ml_s: settingNumber(setting, "flow_ml_s", current.flow_ml_s),
  };
}

/**
 * Half a tennis court in the chest (`experiments.lung`): a tube that divides in
 * two again and again, and the walls of the little chambers at its ends, laid
 * out on a tennis court; the reader divides it, cuts the ends into alveoli and
 * sets how fast the tubes narrow. From the browser port (`simulate/lung.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function LungPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.lung as LungRequest | undefined) ?? null;
  const [chosen, setLung] = useState<Lung | null>(null);
  const lung = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="lung"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.lung.at.tube")}</p>
          <p>{t("experiments.lung.at.play")}</p>
        </>
      }
      whatHappens={<LungModel />}
      computed={<LungComputed />}
      sweetSpot={<LungTrick lung={lung} />}
    >
      {defaults.isPending || !lung ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LungPlay lung={lung} onLung={setLung} />
      )}
    </ExhibitFrame>
  );
}

/** The tube dividing down to its alveoli, again and again, for the overview. */
export function LungPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.lung as LungRequest | undefined;
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  if (!start) return <PreviewPending />;
  const round = MOST_DEPTH * PREVIEW.each + PREVIEW.rest;
  const depth = clamp(1 + Math.floor((clock % round) / PREVIEW.each), 1, MOST_DEPTH);
  const lung = { ...start, depth, alveoli: true };
  return <SceneView lung={lung} shown={figures(lung)} />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: the ends and their walls, whether it fits, and how far the air runs. */
function statusOf(s: Say, lung: Lung, shown: LungFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  const share = 100 * shown.court;
  const ends = s(lung.alveoli ? "alveoli" : "smooth", {
    depth: String(lung.depth),
    ends: n(shown.ends, 0),
    each: n(PER_END, 0),
    area: n(shown.surface_m2, shown.surface_m2 < 1 ? 2 : 1),
    share: n(share, share < 1 ? 2 : share < 10 ? 1 : 0),
  });
  const room = shown.fits
    ? ""
    : ` ${s("too_wide", { tubes: n(shown.tubes_l, 1), sacs: n(SACS_L, 1), lung: n(LUNG_L, 1) })}`;
  const turn = shown.turn === null ? s("carried") : s("spreads", { turn: String(shown.turn) });
  return `${ends}${room} ${turn}`;
}

/** The shrink factor, the breath, what is seen and the figures, in the column beside the views. */
function LungControls({
  lung,
  change,
  shown,
}: {
  lung: Lung;
  change: (next: Partial<Lung>) => void;
  shown: LungFigures;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.lung.play.${key}`, o);
  const status: Say = (key, o) => p(`status.${key}`, o);
  return (
    <>
      <SliderField
        label={p("shrink")}
        unit=""
        value={lung.shrink}
        min={SHRINK.lowest}
        max={SHRINK.highest}
        step={0.001}
        digits={3}
        marks={[CHEAPEST, FOUND]}
        hint={p("shrink_hint")}
        onChange={(v) => change({ shrink: clamp(v, SHRINK.lowest, SHRINK.highest) })}
      />
      <SliderField
        label={p("flow")}
        unit="mL/s"
        value={lung.flow_ml_s}
        min={FLOW.lowest}
        max={FLOW.highest}
        step={10}
        digits={0}
        marks={[REST_ML_S]}
        hint={p("flow_hint")}
        onChange={(v) => change({ flow_ml_s: clamp(v, FLOW.lowest, FLOW.highest) })}
      />
      <StatusLine room={ROOM}>{statusOf(status, lung, shown, locale)}</StatusLine>
      <Figures
        tiles={[
          { key: "surface", label: p("surface"), value: shown.surface_m2, digits: 2, unit: "m²" },
          { key: "piece", label: p("piece"), value: shown.piece_mm, digits: 2, unit: "mm" },
          { key: "last", label: p("last"), value: shown.last_mm, digits: finely(shown.last_mm), unit: "mm" },
          { key: "tubes", label: p("tubes"), value: shown.tubes_l, digits: 2, unit: "L" },
          { key: "walls", label: p("walls"), value: shown.tubes_m2, digits: 2, unit: "m²" },
          { key: "cost", label: p("cost"), value: 100 * (shown.cost - 1), digits: 1, unit: "%", note: p("cost_note") },
          {
            key: "speed",
            label: p("speed"),
            value: shown.last_mm_s,
            digits: finely(shown.last_mm_s),
            unit: "mm/s",
            note: p("speed_note", { table: formatNumber(shown.table_mm_s, finely(shown.table_mm_s), locale) }),
          },
          {
            key: "peclet",
            label: p("peclet"),
            value: shown.last_peclet,
            digits: finely(shown.last_peclet),
            note: p("peclet_note"),
          },
        ]}
      />
    </>
  );
}

function LungPlay({ lung, onLung }: { lung: Lung; onLung: (next: Lung) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  // The page waits: the divisions are the reader's.
  const { running, setRunning } = useRunning({ initially: false });
  const [due, setDue] = useState(0);
  const full = lung.depth >= MOST_DEPTH;
  const shown = figures(lung);
  const change = (next: Partial<Lung>) => onLung({ ...lung, ...next });

  useFrameLoop(running && !full, (dt) => {
    const waited = due + dt;
    if (waited < EACH_S) return setDue(waited);
    setDue(0);
    change({ depth: lung.depth + 1 });
  });

  /** So many divisions, set by hand: the clock stops. */
  const divide = (depth: number) => {
    setRunning(false);
    setDue(0);
    change({ depth: clamp(depth, 1, MOST_DEPTH) });
  };

  // A check case's "Set it up": its tree and its breath.
  useCheckSetting("lung", (setting) => {
    setRunning(false);
    onLung(lungFrom(lung, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.lung.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running && !full}
            onRunningChange={(next) => {
              if (next && full) change({ depth: 1 });
              setRunning(next);
            }}
            started={lung.depth > 1 && !full}
          />
          <RestartButton onClick={() => divide(1)} disabled={lung.depth === 1} />
          <Button size="sm" aria-label={p("divide")} disabled={full} onClick={() => divide(lung.depth + 1)}>
            +{formatNumber(1, 0, locale)}
          </Button>
          <Button variant="secondary" size="sm" disabled={full} onClick={() => divide(MOST_DEPTH)}>
            {p("all")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("ends")}
            labelPlacement="above"
            size="sm"
            value={lung.alveoli ? "alveoli" : "smooth"}
            onChange={(next: string) => change({ alveoli: next === "alveoli" })}
            options={[
              { value: "smooth", label: p("ends_smooth") },
              { value: "alveoli", label: p("ends_alveoli") },
            ]}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <SceneView lung={lung} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SpeedChart lung={lung} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.lung.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <LungControls lung={lung} change={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
