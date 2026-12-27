import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { prefersReducedMotion, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber, formatSig } from "@/shared/lib/format";
import type { VanishingdotsRequest } from "@/shared/types/experiments";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { CHECKS } from "./checks/vanishingdots";
import { ExhibitFrame } from "./exhibit-frame";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, minute, type Setup } from "./simulate/vanishingdots";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";
import { VanishingdotsRun, type Done } from "./vanishingdots-run";
import { VanishingdotsComputed, VanishingdotsModel, VanishingdotsTrick } from "./vanishingdots-sections";
import { SceneView, ShareChart, TimesView } from "./vanishingdots-views";

/** The overview's pattern turns once in 12 s: a small card needs no more. */
const PREVIEW_DEG_S = 30;

/**
 * The dots that vanish (`experiments.vanishingdots`): still, bright dots in front of a turning pattern; the reader looks at the
 * middle and tells when a dot is gone, and beside it stands what a laboratory's persons told, from the browser port
 * (`simulate/vanishingdots.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults; the
 * reader's results stay on the page.
 */
export function VanishingdotsPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.vanishingdots as VanishingdotsRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="vanishingdots"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.vanishingdots.at.look")}</p>
          <p>{t("experiments.vanishingdots.at.hold")}</p>
          <p>{t("experiments.vanishingdots.at.own")}</p>
        </>
      }
      whatHappens={<VanishingdotsModel />}
      computed={<VanishingdotsComputed />}
      sweetSpot={<VanishingdotsTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <Play start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The picture with its pattern turning at an easy pace, for the overview. */
export function VanishingdotsPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.vanishingdots as VanishingdotsRequest | undefined;
  const [angle_deg, setAngle] = useState(12);
  useFrameLoop(!paused, (dt) => setAngle((deg) => (deg + PREVIEW_DEG_S * dt) % 360));
  if (!start) return <PreviewPending />;
  return <SceneView setup={start} angle_deg={angle_deg} />;
}

/** Both cards: the reader's run, and the laboratory's numbers. */
function Play({ start }: { start: Setup }) {
  // Whoever asked his system for less motion begins with the slow pattern; the fast one stays a choice.
  const [setup, setSetup] = useState<Setup>(() => (prefersReducedMotion() ? { ...start, pattern: "slow" } : start));
  const [done, setDone] = useState<readonly Done[]>([]);
  return (
    <>
      <VanishingdotsRun setup={setup} done={done} onSetup={setSetup} onDone={setDone} />
      <StudyCard setup={setup} done={done} />
    </>
  );
}

/** The laboratory at this setting: a run by lot beside the reader's, and the share of the time over the brightness. */
function StudyCard({ setup, done }: { setup: Setup; done: readonly Done[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, values?: Record<string, string>) => t(`experiments.vanishingdots.study.${key}`, values);
  const [seed, setSeed] = useState(1);
  const shown = useMemo(() => figures(setup), [setup]);
  const lots = useMemo(() => minute(setup, seed), [setup, seed]);
  const last = done.at(-1) ?? null;
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <IconAction icon={Shuffle} variant="secondary" label={p("again")} onClick={() => setSeed((s) => s + 1)} />
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <TimesView own={last} lots={lots} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.vanishingdots.times.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <ShareChart setup={setup} own={done.filter((d) => d.setup.dots === setup.dots)} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.vanishingdots.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm">
            {p(setup.dots === 1 ? "one" : "three", {
              pct: formatNumber(100 * shown.share, 0, locale),
              rate: formatNumber(shown.per_min, 1, locale),
              all: formatSig(100 * shown.all_share, locale, 2),
            })}
          </p>
          <Figures
            title={p("lab")}
            tiles={[
              { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 0, unit: "%" },
              { key: "rate", label: p("rate_tile"), value: shown.per_min, digits: 1, unit: "/min" },
              { key: "gone", label: p("gone_tile"), value: shown.gone_s, digits: 1, unit: "s" },
              { key: "seen", label: p("seen_tile"), value: shown.seen_s, digits: 1, unit: "s" },
            ]}
          />
          <Figures
            title={p("own")}
            tiles={[
              { key: "share", label: p("share_tile"), value: last && 100 * last.reading.share, digits: 0, unit: "%" },
              { key: "rate", label: p("rate_tile"), value: last && last.reading.per_min, digits: 1, unit: "/min" },
              { key: "gone", label: p("gone_tile"), value: last && last.reading.gone_s, digits: 1, unit: "s" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
