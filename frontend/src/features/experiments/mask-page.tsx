import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { DISTANCE_M, MaskBuild, MaskComputed, MaskModel, MaskTrick, clamp } from "./mask-sections";
import { BELIEVED_HUE, FaceView, PlanView, VISITOR_HUE, clampView } from "./mask-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ARC_DEG, LIGHTS, makeMask, seen, turnPathDeg, type Mask } from "./simulate/mask";
import { SIDE, STAGE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The visitor starts straight before the mask. */
const START_DEG = 0;
/** The preview: the visitor walks to either end of this swing and back in this long, s. */
const PREVIEW_SWING_DEG = 30;
const PREVIEW_WALK_S = 6;
const SIDES = ["hollow", "raised"] as const;

/**
 * The hollow face (`experiments.mask`): the inside of a mask seen as a raised
 * face, which turns after the visitor walking past it, twice as far. Drawn
 * from above with the visitor on their arc, and as the visitor sees it, from
 * the browser port (`simulate/mask.ts`, held to the engine by
 * `simulate.test.ts`). No route: the mask comes with the defaults.
 */
export function MaskPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuilt] = useState<Mask | null>(null);
  const [view, setView] = useState(START_DEG);
  const m = built ?? defaults.data?.mask ?? null;
  const held = useHeld();
  const build = (next: Mask) => {
    setBuilt(makeMask(next));
    held.show();
  };
  return (
    <ExhibitFrame
      exhibit="mask"
      atTheExhibit={
        <>
          <p>{t("experiments.mask.at.mask")}</p>
          <p>{t("experiments.mask.at.walk")}</p>
          <p>{t("experiments.mask.at.close")}</p>
        </>
      }
      whatHappens={<MaskModel />}
      computed={<MaskComputed />}
      sweetSpot={<MaskTrick viewDeg={view} />}
    >
      {defaults.isPending || !m ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <MaskPlay m={m} viewDeg={view} onView={setView} onBuild={build} held={held} />
          <MaskBuild m={m} viewDeg={view} onBuild={build} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The visitor walking to and fro before the mask, the face turning after them. */
export function MaskPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.mask;
  return data ? <MaskPlay m={data} viewDeg={START_DEG} preview paused={paused} /> : <PreviewPending />;
}

/** What the visitor sees the face do, in words. */
function statusKey(m: Mask, viewDeg: number): string {
  if (!m.hollow) return "raised";
  return Math.abs(viewDeg) < 0.5 ? "front" : "hollow";
}

function MaskPlay({
  m,
  viewDeg,
  onView,
  onBuild,
  held,
  preview = false,
  paused = false,
}: {
  m: Mask;
  viewDeg: number;
  onView?: (deg: number) => void;
  onBuild?: (next: Mask) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [time, setTime] = useState(0);
  // Only a preview runs a clock: the visitor walks to and fro.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  const at = preview ? PREVIEW_SWING_DEG * Math.sin((2 * Math.PI * time) / PREVIEW_WALK_S) : viewDeg;
  const now = seen(m, at);
  // A check case's "Set it up": the visitor's place, the eye's distance, the
  // mask's side and the lamp if the case names one; the answer comes out.
  useCheckSetting("mask", (setting) => {
    if (preview) return false;
    const side = SIDES.find((s) => s === setting.side);
    const light = LIGHTS.find((l) => l === setting.light) ?? m.light;
    onBuild?.({
      distance_m: clamp(settingNumber(setting, "distance_m", m.distance_m), DISTANCE_M),
      hollow: side === undefined ? m.hollow : side === "hollow",
      light,
    });
    onView?.(clampView(settingNumber(setting, "view_deg", viewDeg)));
    held?.show();
    return true;
  });
  const walk = (deg: number) => {
    onView?.(deg);
    // A step along the arc is the exhibit tried: the answer comes out.
    held?.show();
  };
  const views = (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
      <figure className="space-y-1">
        <PlanView m={m} viewDeg={at} turnDeg={now.apparent_deg} onView={preview ? undefined : walk} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.mask.play.caption_plan")}
          </figcaption>
        )}
      </figure>
      <figure className="space-y-1">
        <FaceView m={m} viewDeg={at} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.mask.play.caption_face")}
          </figcaption>
        )}
      </figure>
    </div>
  );
  if (preview) return views;

  const answer = !(held?.shown ?? true);
  const tiles: Tile[] = [
    {
      key: "turn",
      label: t("experiments.mask.figures.turn"),
      value: now.apparent_deg,
      digits: 1,
      unit: "°",
      held: answer,
    },
    {
      key: "past",
      label: t("experiments.mask.figures.past"),
      value: now.past_deg,
      digits: 1,
      unit: "°",
      held: answer,
    },
  ];
  const words = {
    view: formatNumber(Math.abs(viewDeg), 0, locale),
    turn: formatNumber(Math.abs(now.apparent_deg), 0, locale),
    past: formatNumber(Math.abs(now.past_deg), 0, locale),
  };
  return (
    <WidgetCard title={t("experiments.mask.play.title")} hint={t("experiments.mask.play.hint")}>
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.views}>{views}</div>
        <div className={SIDE.column}>
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary" role="status">
                {t(`experiments.mask.status.${statusKey(m, viewDeg)}`, words)}
              </p>
            </HeldAnswer>
          )}
          <ToggleGroup
            label={t("experiments.mask.play.side")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={m.hollow ? "hollow" : "raised"}
            onChange={(v: string) => onBuild?.({ ...m, hollow: v === "hollow" })}
            options={SIDES.map((v) => ({ value: v, label: t(`experiments.mask.play.sides.${v}`) }))}
          />
          <SliderField
            label={t("experiments.mask.play.view")}
            unit="°"
            value={viewDeg}
            min={-ARC_DEG}
            max={ARC_DEG}
            step={1}
            digits={0}
            hint={t("experiments.mask.play.view_hint")}
            onChange={(v) => walk(clampView(v))}
          />
          <Figures tiles={tiles} />
        </div>
      </div>
      <TurnChart m={m} viewDeg={viewDeg} />
    </WidgetCard>
  );
}

/** The turn the eye reads against the visitor's place: the hollow mask's, the
 *  raised face's, and the visitor's own direction for comparison. */
function TurnChart({ m, viewDeg }: { m: Mask; viewDeg: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const rows = useMemo(() => {
    const [views, hollow, raised] = turnPathDeg(m.distance_m);
    return views.map((view, i) => ({ view, hollow: hollow[i], raised: raised[i], you: view }));
  }, [m.distance_m]);
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm text-secondary">{t("experiments.mask.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[
          { key: "hollow", label: t("experiments.mask.chart.hollow"), color: hue(BELIEVED_HUE) },
          { key: "raised", label: t("experiments.mask.chart.raised"), color: hue(1) },
          { key: "you", label: t("experiments.mask.chart.you"), color: hue(VISITOR_HUE), dashed: true },
        ]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.mask.chart.turn")} (°)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "view",
          title: `${t("experiments.mask.chart.view")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[{ key: "now", axis: "x", value: viewDeg, label: t("experiments.mask.chart.now") }]}
      />
    </div>
  );
}
