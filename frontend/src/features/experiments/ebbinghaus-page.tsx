import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { EbbinghausRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/ebbinghaus";
import { EbbinghausRun, NO_TRIES, type Tries } from "./ebbinghaus-run";
import { EbbinghausComputed, EbbinghausModel, EbbinghausTrick } from "./ebbinghaus-sections";
import { GapChart, MatchView, PairView, RINGS } from "./ebbinghaus-views";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import type { PreviewProps } from "./preview-mode";
import { GAP_WIDTHS, figures, turningGap, type EbbinghausFigures, type Ring, type Setup } from "./simulate/ebbinghaus";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** An error smaller than this is told as none: half of the last digit shown. */
const NONE = 0.0005;
/** The preview: both rings go in and out between these two distances, in widths, there and back in so many seconds. */
const PREVIEW = { middle: 0.75, swing: 0.5, period_s: 9 } as const;
/** The size both discs are counted in: the disc among the circles is 100. */
const GIVEN = 100;

const clampGap = (v: number) => Math.min(GAP_WIDTHS[1], Math.max(GAP_WIDTHS[0], v));

/**
 * Among giants (`experiments.ebbinghaus`): the visitor sets a bare disc as large as one among circles looks, then
 * measures; beside it what twelve people saw, over the distance of the circles, which turns the effect of small ones
 * round. From the browser port (`simulate/ebbinghaus.ts`, held to the engine by `simulate.test.ts`). No route: the
 * start comes with the defaults; the visitor's settings stay on the page.
 */
export function EbbinghausPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.ebbinghaus as EbbinghausRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="ebbinghaus"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.ebbinghaus.at.figure")}</p>
          <p>{t("experiments.ebbinghaus.at.do")}</p>
          <p>{t("experiments.ebbinghaus.at.private")}</p>
        </>
      }
      whatHappens={<EbbinghausModel />}
      computed={<EbbinghausComputed />}
      sweetSpot={<EbbinghausTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <Play start={start} />
      )}
    </ExhibitFrame>
  );
}

/** Both cards, and the visitor's settings, which the second one's chart shows too. */
function Play({ start }: { start: Setup }) {
  const [tries, setTries] = useState<Tries>(NO_TRIES);
  return (
    <>
      <EbbinghausRun tries={tries} onTries={setTries} />
      <CurveCard start={start} tries={tries} />
    </>
  );
}

/** One disc among small and among large circles, which come closer and go off, for the overview. */
export function EbbinghausPreview({ paused }: PreviewProps) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const swing = PREVIEW.swing * Math.cos((2 * Math.PI * clock) / PREVIEW.period_s);
  return <PairView gaps={{ small: PREVIEW.middle - swing, large: PREVIEW.middle + swing }} />;
}

/** What the reader is told of the curves: how large the disc looks among these circles. */
function useCurveStatus(setup: Setup, shown: EbbinghausFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const way = Math.abs(shown.error) < NONE ? "same" : shown.error > 0 ? "larger" : "smaller";
  return t(`experiments.ebbinghaus.play.status.${setup.ring}_${way}`, {
    gap: formatNumber(setup.gap, 2, locale),
    error: formatNumber(100 * Math.abs(shown.error), 1, locale),
  });
}

/** What twelve people saw: the circles and their distance to choose, the match the curves give, and the chart. */
function CurveCard({ start, tries }: { start: Setup; tries: Tries }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.ebbinghaus.play.${key}`);
  const [setup, setSetup] = useState<Setup>({ ring: start.ring, gap: start.gap });
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useCurveStatus(setup, shown);
  const percent = (share: number) => `${formatNumber(100 * share, 1, locale)} %`;

  // A check case's "Set it up": the circles and their distance.
  useCheckSetting("ebbinghaus", (setting) => {
    setSetup({ ring: setting.ring as Ring, gap: settingNumber(setting, "gap", setup.gap) });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("ring")}
            labelPlacement="above"
            size="sm"
            value={setup.ring}
            onChange={(ring: Ring) => setSetup({ ...setup, ring })}
            options={RINGS.map((ring) => ({ value: ring, label: p(`ring_${ring}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <MatchView
              label={t(`experiments.ebbinghaus.view.said_${setup.ring}`)}
              setup={setup}
              given={GIVEN}
              match={GIVEN * (1 + shown.error)}
              told={[percent(1), percent(1 + shown.error)]}
            />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <GapChart setup={setup} tries={tries} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.ebbinghaus.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SliderField
            label={p("gap")}
            unit=""
            value={setup.gap}
            min={GAP_WIDTHS[0]}
            max={GAP_WIDTHS[1]}
            step={0.01}
            digits={2}
            marks={[1, 2, 3]}
            hint={p("gap_hint")}
            onChange={(v) => setSetup({ ...setup, gap: clampGap(v) })}
          />
          <Figures
            tiles={[
              { key: "error", label: p("error_tile"), value: 100 * shown.error, digits: 1, unit: "%" },
              {
                key: "between",
                label: p("between_tile"),
                value: 100 * shown.between,
                digits: 1,
                unit: "%",
                note: p("between_note"),
              },
              { key: "turn", label: p("turn_tile"), value: turningGap(), digits: 2, unit: "", note: p("turn_note") },
              {
                key: "gap",
                label: p("degrees_tile"),
                value: shown.gap_deg,
                digits: 2,
                unit: "°",
                note: p("degrees_note"),
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
