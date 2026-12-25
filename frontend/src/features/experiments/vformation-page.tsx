import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { VformationRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/vformation";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  figures,
  leastGapM,
  LEAST_BEHIND_M,
  LEAST_SPAN_M,
  MOST_BEHIND_M,
  MOST_GAP_M,
  MOST_GEESE,
  MOST_SPAN_M,
  type Flock,
  type FormationFigures,
} from "./simulate/vformation";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VformationComputed, VformationModel, VformationTrick } from "./vformation-sections";
import { SceneView, SideChart } from "./vformation-views";

/** The preview's wedge draws together and apart: its narrowest and widest gap in cm, and the seconds of a round. */
const PREVIEW = { narrow: -14, wide: 100, round: 9 } as const;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The flock with `next` in it and its gap back inside what so many geese of such a span can fly. */
function changed(flock: Flock, next: Partial<Flock>): Flock {
  const all = { ...flock, ...next };
  return { ...all, gap_m: clamp(all.gap_m, leastGapM(all.geese, all.span_m), MOST_GAP_M) };
}

/**
 * Why geese fly in a wedge (`experiments.vformation`): geese from above with the air they leave behind, how much of their
 * induced drag each is spared, over the gap, the distance behind and their number, from the browser port
 * (`simulate/vformation.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function VformationPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.vformation as VformationRequest | undefined) ?? null;
  const [chosen, setFlock] = useState<Flock | null>(null);
  const flock = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="vformation"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.vformation.at.wedge")}</p>
          <p>{t("experiments.vformation.at.air")}</p>
          <p>{t("experiments.vformation.at.try")}</p>
        </>
      }
      whatHappens={<VformationModel />}
      computed={<VformationComputed />}
      sweetSpot={<VformationTrick flock={start} />}
    >
      {defaults.isPending || !flock ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <VformationPlay flock={flock} onFlock={setFlock} />
      )}
    </ExhibitFrame>
  );
}

/** The wedge drawing together and apart, for the overview; for a reader who asked for reduced motion it stands. */
export function VformationPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vformation as VformationRequest | undefined;
  return start ? <MovingWedge start={start} paused={paused} /> : <PreviewPending />;
}

function MovingWedge({ start, paused }: { start: Flock; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const apart = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW.round)) / 2;
  // By the centimetre: the air's grid is worked out anew only when the drawing would show it.
  const gapCm = Math.round(PREVIEW.narrow + (PREVIEW.wide - PREVIEW.narrow) * apart);
  const flock = changed(start, { gap_m: gapCm / 100 });
  return <SceneView flock={flock} savings={figures(flock).savings} roomGapM={PREVIEW.wide / 100} />;
}

/** What the reader is told: two geese, the second spared or paying; a wedge, its mean and who is spared the least. */
function statusOf(
  t: (key: string, o?: Record<string, string>) => string,
  flock: Flock,
  shown: FormationFigures,
  locale: string,
) {
  const n = (share: number) => formatNumber(Math.abs(100 * share), 0, locale);
  const s = (key: string, values: Record<string, string>) => t(`experiments.vformation.play.status.${key}`, values);
  if (flock.geese === 2) {
    return s(shown.rear < 0 ? "pays" : "spared", { rear: n(shown.rear), front: n(shown.front) });
  }
  const mean = s("mean", { geese: String(flock.geese), mean: n(shown.mean) });
  const least = { least: n(shown.least), row: String(shown.hardest_row + 1) };
  return `${mean} ${s(shown.hardest_row === 0 ? "first_least" : "row_least", least)}`;
}

/** The sliders: how many geese, the gap, the distance behind and the span. */
function VformationSliders({ flock, onFlock }: { flock: Flock; onFlock: (next: Flock) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vformation.play.${key}`);
  const change = (next: Partial<Flock>) => onFlock(changed(flock, next));
  return (
    <>
      <SliderField
        label={p("gap")}
        unit="cm"
        value={flock.gap_m * 100}
        min={Math.round(leastGapM(flock.geese, flock.span_m) * 100)}
        max={MOST_GAP_M * 100}
        step={1}
        digits={0}
        marks={[0]}
        hint={p("gap_hint")}
        onChange={(v) => change({ gap_m: v / 100 })}
      />
      <SliderField
        label={p("behind")}
        unit="m"
        value={flock.behind_m}
        min={LEAST_BEHIND_M}
        max={MOST_BEHIND_M}
        step={0.1}
        digits={1}
        hint={p("behind_hint")}
        onChange={(v) => change({ behind_m: clamp(v, LEAST_BEHIND_M, MOST_BEHIND_M) })}
      />
      <SliderField
        label={p("geese")}
        unit=""
        value={flock.geese}
        min={2}
        max={MOST_GEESE}
        step={1}
        digits={0}
        hint={p("geese_hint")}
        onChange={(v) => change({ geese: clamp(Math.round(v), 2, MOST_GEESE) })}
      />
      <SliderField
        label={p("span")}
        unit="cm"
        value={flock.span_m * 100}
        min={LEAST_SPAN_M * 100}
        max={MOST_SPAN_M * 100}
        step={1}
        digits={0}
        hint={p("span_hint")}
        onChange={(v) => change({ span_m: clamp(v / 100, LEAST_SPAN_M, MOST_SPAN_M) })}
      />
    </>
  );
}

function VformationFigureTiles({ shown }: { shown: FormationFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.vformation.play.${key}`);
  const share = (key: string, value: number) => ({ key, label: p(key), value: 100 * value, digits: 0, unit: "%" });
  return (
    <Figures
      tiles={[
        share("mean_tile", shown.mean),
        share("first_tile", shown.savings[0]),
        share("most_tile", shown.most),
        share("rear_tile", shown.rear),
        share("front_tile", shown.front),
        { key: "best_gap", label: p("best_gap_tile"), value: 100 * shown.best_gap_m, digits: 0, unit: "cm" },
        share("best_tile", shown.best),
        share("straight_tile", shown.straight_behind),
        { key: "air", label: p("air_tile"), value: shown.air_second, digits: 2, note: p("air_note") },
      ]}
    />
  );
}

function VformationPlay({ flock, onFlock }: { flock: Flock; onFlock: (next: Flock) => void }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(flock);
  const p = (key: string) => t(`experiments.vformation.play.${key}`);

  // A check case's "Set it up": its geese, their gap, distance and span.
  useCheckSetting("vformation", (setting) => {
    const n = (key: keyof Flock) => settingNumber(setting, key, flock[key]);
    onFlock(
      changed(flock, {
        geese: Math.round(n("geese")),
        gap_m: n("gap_m"),
        behind_m: n("behind_m"),
        span_m: n("span_m"),
      }),
    );
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <Button
            size="sm"
            onClick={() => onFlock(changed(flock, { gap_m: Math.round(100 * shown.best_gap_m) / 100 }))}
          >
            {p("best_place")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onFlock(changed(flock, { geese: 2, gap_m: -flock.span_m }))}
          >
            {p("straight")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            <SceneView flock={flock} savings={shown.savings} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <SideChart flock={flock} rear={shown.rear} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.vformation.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <VformationSliders flock={flock} onFlock={onFlock} />
          <p className="text-sm font-medium text-primary" role="status">
            {statusOf(t, flock, shown, locale)}
          </p>
          <VformationFigureTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
