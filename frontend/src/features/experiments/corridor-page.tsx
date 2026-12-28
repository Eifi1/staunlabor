import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { CorridorRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/corridor";
import { CorridorRun } from "./corridor-run";
import { CorridorComputed, CorridorModel, CorridorTrick } from "./corridor-sections";
import { DistanceChart, ModelView, RunView } from "./corridor-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import type { PreviewProps } from "./preview-mode";
import { NEAR_M, RUN_FAR_M, figures, reading, type CorridorFigures, type Setup } from "./simulate/corridor";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, the engine's own; the index is set in per cent. */
const FAR = { lowest: NEAR_M, highest: 9 } as const;
const INDEX = { lowest: 0, highest: 100 } as const;
/** The preview: the corridor fades away and comes back in so many seconds, behind two figures of one height. */
const PREVIEW_PERIOD_S = 8;
const PREVIEW_TALL = 75;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * The giant at the end of the corridor (`experiments.corridor`): the visitor makes two figures equally tall by
 * eye, before a drawn corridor, before its edges and before nothing; beside it what the drawing says of the far
 * one's height and how much of that the eye goes along with. From the browser port (`simulate/corridor.ts`, held
 * to the engine by `simulate.test.ts`). No route: the start comes with the defaults; the settings stay on the page.
 */
export function CorridorPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.corridor as CorridorRequest | undefined) ?? null;
  const [own, setOwn] = useState<number | null>(null);
  return (
    <ExhibitFrame
      exhibit="corridor"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.corridor.at.figure")}</p>
          <p>{t("experiments.corridor.at.do")}</p>
          <p>{t("experiments.corridor.at.private")}</p>
        </>
      }
      whatHappens={<CorridorModel />}
      computed={<CorridorComputed />}
      sweetSpot={<CorridorTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <CorridorRun onMean={setOwn} />
          <ModelCard start={start} own={own} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** Two figures of one height while the corridor behind them fades away and comes back, for the overview. */
export function CorridorPreview({ paused }: PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const there = (1 + Math.cos((2 * Math.PI * clock) / PREVIEW_PERIOD_S)) / 2;
  return <RunView kind="whole" near={PREVIEW_TALL} far={PREVIEW_TALL} told={false} opacity={there} />;
}

/** What the reader is told: how tall the corridor makes the far figure, and how much of it the eye sees. */
function useModelStatus(setup: Setup, shown: CorridorFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.corridor.play.status.${key}`, values);
  if (setup.far_m === NEAR_M) return s("beside");
  const height = formatNumber(shown.height_m, 2, locale);
  if (setup.index === 0) return s("flat", { height });
  return s(setup.index === 1 ? "real" : "between", { height, larger: formatNumber(shown.larger_pct, 1, locale) });
}

function ModelSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.corridor.play.${key}`);
  return (
    <>
      <SliderField
        label={p("far")}
        unit="m"
        value={setup.far_m}
        min={FAR.lowest}
        max={FAR.highest}
        step={0.5}
        digits={1}
        hint={p("far_hint")}
        onChange={(v) => onSetup({ far_m: clamp(v, FAR) })}
      />
      <SliderField
        label={p("index")}
        unit="%"
        value={Math.round(100 * setup.index)}
        min={INDEX.lowest}
        max={INDEX.highest}
        step={1}
        digits={0}
        marks={[14]}
        hint={p("index_hint")}
        onChange={(v) => onSetup({ index: Math.round(clamp(v, INDEX)) / 100 })}
      />
    </>
  );
}

/** The visitor's mean as an index the slider can take: whole per cent, and naught for a far one that looked smaller. */
const ownIndex = (largerPct: number) =>
  clamp(Math.round(100 * reading(RUN_FAR_M, 1 / (1 + largerPct / 100)).index), INDEX) / 100;

/** The rule: the giant the drawing shows, and how much of him the eye sees. */
function ModelCard({ start, own }: { start: Setup; own: number | null }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.corridor.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useModelStatus(setup, shown);

  // A check case's "Set it up": the far figure's distance and the index.
  useCheckSetting("corridor", (setting) => {
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    setSetup({ far_m: n("far_m"), index: n("index") });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <Button
          size="sm"
          variant="secondary"
          disabled={own === null}
          onClick={() => own !== null && setSetup({ far_m: RUN_FAR_M, index: ownIndex(own) })}
        >
          {p("own")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ModelView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <DistanceChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.corridor.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <ModelSliders setup={setup} onSetup={(next) => setSetup({ ...setup, ...next })} />
          <Figures
            tiles={[
              { key: "height", label: p("height_tile"), value: shown.height_m, digits: 2, unit: "m" },
              { key: "seen", label: p("seen_tile"), value: shown.seen, digits: 2, unit: "×" },
              { key: "believed", label: p("believed_tile"), value: shown.believed_m, digits: 2, unit: "m" },
              { key: "match", label: p("match_tile"), value: shown.match_pct, digits: 1, unit: "%" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
