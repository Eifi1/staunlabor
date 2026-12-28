import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { BrokenlineRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BrokenlineRun } from "./brokenline-run";
import { BrokenlineComputed, BrokenlineModel, BrokenlineTrick } from "./brokenline-sections";
import { AngleChart, LIFTED, ModelView } from "./brokenline-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/brokenline";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { figures, type BrokenlineFigures, type Setup } from "./simulate/brokenline";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends, the engine's own. */
const ANGLE = { lowest: 30, highest: 70 } as const;
const WIDTH = { lowest: 20, highest: 100 } as const;
const TURN = { lowest: -5, highest: 15 } as const;
/** An offset smaller than this is told as none: half of the last digit shown. */
const NONE = 0.05;
/** The preview: the bar is lifted and laid back in so many seconds. */
const PREVIEW_PERIOD_S = 8;

const clamp = (v: number, { lowest, highest }: { lowest: number; highest: number }) =>
  Math.min(highest, Math.max(lowest, v));

/**
 * The line behind the bar (`experiments.brokenline`): the visitor joins two pieces of a line by eye, with
 * a bar between them and without, and reads by how much his hidden piece is turned; beside it the rule
 * that makes a turn into an offset. From the browser port (`simulate/brokenline.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults; the settings stay on the page.
 */
export function BrokenlinePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.brokenline as BrokenlineRequest | undefined) ?? null;
  const [own, setOwn] = useState<number | null>(null);
  return (
    <ExhibitFrame
      exhibit="brokenline"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.brokenline.at.figure")}</p>
          <p>{t("experiments.brokenline.at.do")}</p>
          <p>{t("experiments.brokenline.at.private")}</p>
        </>
      }
      whatHappens={<BrokenlineModel />}
      computed={<BrokenlineComputed />}
      sweetSpot={<BrokenlineTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <BrokenlineRun onMean={setOwn} />
          <ModelCard start={start} own={own} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The straight line and the one the eye expects, as the bar is lifted and laid back, for the overview. */
export function BrokenlinePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.brokenline as BrokenlineRequest | undefined;
  return start ? <PreviewLift start={start} paused={paused} /> : <PreviewPending />;
}

function PreviewLift({ start, paused }: { start: Setup; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const shown = useMemo(() => figures(start), [start]);
  const laid = (1 - Math.cos((2 * Math.PI * clock) / PREVIEW_PERIOD_S)) / 2;
  return <ModelView setup={start} shown={shown} veil={LIFTED + (1 - LIFTED) * laid} />;
}

/** What the reader is told of the rule: how far off the far piece has to be to look right. */
function useModelStatus(shown: BrokenlineFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  if (Math.abs(shown.offset) < NONE) return t("experiments.brokenline.play.status.none");
  return t(`experiments.brokenline.play.status.${shown.offset > 0 ? "lower" : "higher"}`, {
    offset: formatNumber(Math.abs(shown.offset), 1, locale),
    share: formatNumber(100 * Math.abs(shown.share), 1, locale),
  });
}

function ModelSliders({ setup, onSetup }: { setup: Setup; onSetup: (next: Partial<Setup>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.brokenline.play.${key}`);
  return (
    <>
      <SliderField
        label={p("angle")}
        unit="°"
        value={setup.angle_deg}
        min={ANGLE.lowest}
        max={ANGLE.highest}
        step={1}
        digits={0}
        marks={[45]}
        hint={p("angle_hint")}
        onChange={(v) => onSetup({ angle_deg: clamp(v, ANGLE) })}
      />
      <SliderField
        label={p("width")}
        unit=""
        value={setup.width}
        min={WIDTH.lowest}
        max={WIDTH.highest}
        step={1}
        digits={0}
        hint={p("width_hint")}
        onChange={(v) => onSetup({ width: clamp(v, WIDTH) })}
      />
      <SliderField
        label={p("turn")}
        unit="°"
        value={setup.turn_deg}
        min={TURN.lowest}
        max={TURN.highest}
        step={0.5}
        digits={1}
        marks={[0, 7]}
        hint={p("turn_hint")}
        onChange={(v) => onSetup({ turn_deg: clamp(v, TURN) })}
      />
    </>
  );
}

/** The rule: the straight line, the one the eye expects, and the gap between them. */
function ModelCard({ start, own }: { start: Setup; own: number | null }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.brokenline.play.${key}`);
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const status = useModelStatus(shown);

  // A check case's "Set it up": the line's angle, the bar's width and the turn.
  useCheckSetting("brokenline", (setting) => {
    const n = (key: keyof Setup) => settingNumber(setting, key, setup[key]);
    setSetup({ angle_deg: n("angle_deg"), width: n("width"), turn_deg: n("turn_deg") });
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
          onClick={() => own !== null && setSetup({ ...setup, turn_deg: clamp(Math.round(own * 10) / 10, TURN) })}
        >
          {p("own")}
        </Button>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <ModelView setup={setup} shown={shown} veil={LIFTED} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <AngleChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.brokenline.chart.caption")}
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
              { key: "height", label: p("height_tile"), value: shown.height, digits: 1, unit: "" },
              { key: "expected", label: p("expected_tile"), value: shown.expected, digits: 1, unit: "" },
              { key: "offset", label: p("offset_tile"), value: shown.offset, digits: 1, unit: "" },
              { key: "share", label: p("share_tile"), value: 100 * shown.share, digits: 1, unit: "%" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
