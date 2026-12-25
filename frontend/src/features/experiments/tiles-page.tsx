import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SeriesChart } from "@/shared/charts/series-chart";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/tiles";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { MORTAR_MAX, MORTAR_MIN, figures, tiltPathDeg, type Wall } from "./simulate/tiles";
import { SIDE, STAGE } from "./stage";
import { TilesBuild, TilesComputed, TilesModel, TilesTrick, clamp } from "./tiles-sections";
import { LEAN_HUE, RULER_LINES, WallView, ZoomView } from "./tiles-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's offset slider: stripes to a chessboard, in tiles. */
const OFFSET = { min: 0, max: 1 } as const;
/** Below this, degrees, the model's line counts as straight in the words. */
const STRAIGHT_DEG = 0.05;
/** The preview: the mortar's grey swings from black to white and back in this long, s. */
const PREVIEW_SWING_S = 8;

/**
 * The slanting mortar lines (`experiments.tiles`, the café wall): straight
 * mortar lines between staggered rows of black and white tiles look slanted,
 * but only while the mortar is grey. The wall as it hangs, and its mortar up
 * close as the eye's first cells filter it, from the browser port
 * (`simulate/tiles.ts`, held to the engine by `simulate.test.ts`). No route:
 * the wall comes with the defaults.
 */
export function TilesPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuilt] = useState<Wall | null>(null);
  const w = built ?? defaults.data?.tiles ?? null;
  const held = useHeld();
  const build = (next: Wall) => {
    setBuilt(next);
    // A change to the wall is the exhibit tried: the answer comes out.
    held.show();
  };
  return (
    <ExhibitFrame
      exhibit="tiles"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.tiles.at.wall")}</p>
          <p>{t("experiments.tiles.at.change")}</p>
          <p>{t("experiments.tiles.at.ruler")}</p>
        </>
      }
      whatHappens={<TilesModel />}
      computed={<TilesComputed />}
      sweetSpot={w ? <TilesTrick wall={w} /> : null}
    >
      {defaults.isPending || !w ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <TilesPlay w={w} onBuild={build} held={held} />
          <TilesBuild wall={w} onBuild={build} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The mortar's grey swinging from black to white: the pieces come and go. */
export function TilesPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.tiles;
  return data ? <TilesPlay w={data} preview paused={paused} /> : <PreviewPending />;
}

/** What the model's line does, in words. */
function statusKey(tiltDeg: number): string {
  if (Math.abs(tiltDeg) < STRAIGHT_DEG) return "straight";
  return tiltDeg > 0 ? "rises" : "falls";
}

function TilesPlay({
  w,
  onBuild,
  held,
  preview = false,
  paused = false,
}: {
  w: Wall;
  onBuild?: (next: Wall) => void;
  held?: Held;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [time, setTime] = useState(0);
  const [filtered, setFiltered] = useState(true);
  const [ruler, setRuler] = useState<number | null>(null);
  // Only a preview runs a clock: the mortar's grey swings.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  const wall = useMemo(
    () => (preview ? { ...w, grey: 0.5 - 0.5 * Math.cos((2 * Math.PI * time) / PREVIEW_SWING_S) } : w),
    [preview, time, w],
  );
  const shown = useMemo(() => figures(wall), [wall]);
  // A check case's "Set it up": the offset, the grey and the width it names.
  useCheckSetting("tiles", (setting) => {
    if (preview) return false;
    onBuild?.({
      offset: clamp(settingNumber(setting, "offset", w.offset), OFFSET.min, OFFSET.max),
      grey: clamp(settingNumber(setting, "grey", w.grey), 0, 1),
      mortar: clamp(settingNumber(setting, "mortar", w.mortar), MORTAR_MIN, MORTAR_MAX),
    });
    return true;
  });
  const views = (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-start">
      <figure className="space-y-1">
        <WallView wall={wall} ruler={preview ? null : ruler} onRuler={preview ? undefined : setRuler} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.tiles.play.caption_wall")}
          </figcaption>
        )}
      </figure>
      <figure className="space-y-1">
        <ZoomView wall={wall} filtered={filtered} tiltDeg={shown.tilt_deg} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t(filtered ? "experiments.tiles.play.caption_filtered" : "experiments.tiles.play.caption_close")}
          </figcaption>
        )}
      </figure>
    </div>
  );
  if (preview) return views;

  const tiles: Tile[] = [
    { key: "tilt", label: t("experiments.tiles.figures.tilt"), value: shown.tilt_deg, digits: 2, unit: "°" },
    { key: "wedge", label: t("experiments.tiles.figures.wedge"), value: shown.wedge_deg, digits: 2, unit: "°" },
  ];
  return (
    <WidgetCard title={t("experiments.tiles.play.title")} hint={t("experiments.tiles.play.hint")}>
      <div className={`${SIDE.grid} ${STAGE.twoWithSide}`}>
        <div className={SIDE.views}>{views}</div>
        <div className={SIDE.column}>
          <Switch
            label={t("experiments.tiles.play.filtered")}
            description={t("experiments.tiles.play.filtered_hint")}
            checked={filtered}
            onCheckedChange={setFiltered}
          />
          <Switch
            label={t("experiments.tiles.play.ruler")}
            description={t("experiments.tiles.play.ruler_hint")}
            checked={ruler !== null}
            onCheckedChange={(on: boolean) => setRuler(on ? RULER_LINES[2] : null)}
          />
          <SliderField
            label={t("experiments.tiles.play.offset")}
            unit={t("experiments.tiles.play.tile_unit")}
            value={w.offset}
            min={OFFSET.min}
            max={OFFSET.max}
            step={0.05}
            digits={2}
            hint={t("experiments.tiles.play.offset_hint")}
            onChange={(v) => onBuild?.({ ...w, offset: clamp(v, OFFSET.min, OFFSET.max) })}
          />
          <SliderField
            label={t("experiments.tiles.play.grey")}
            unit="%"
            value={100 * w.grey}
            min={0}
            max={100}
            step={5}
            digits={0}
            hint={t("experiments.tiles.play.grey_hint")}
            onChange={(v) => onBuild?.({ ...w, grey: clamp(v / 100, 0, 1) })}
          />
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary" role="status">
                {t(`experiments.tiles.status.${statusKey(shown.tilt_deg)}`, {
                  tilt: formatNumber(Math.abs(shown.tilt_deg), 2, locale),
                })}
              </p>
              <Figures tiles={tiles} />
            </HeldAnswer>
          )}
        </div>
      </div>
      {/* The chart answers the page's question too: out with the answer,
          whose one button stands in the column above. */}
      {held?.shown && <GreyChart wall={w} />}
    </WidgetCard>
  );
}

/** The model's tilt against the mortar's grey, black to white, for the
 *  reader's offset and width; the reader's grey marked. */
function GreyChart({ wall }: { wall: Wall }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const late = useDeferredValue(wall);
  const rows = useMemo(() => {
    const [greys, tilts] = tiltPathDeg(late.offset, late.mortar);
    return greys.map((g, i) => ({ grey: 100 * g, tilt: tilts[i] }));
  }, [late.offset, late.mortar]);
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm text-secondary">{t("experiments.tiles.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[{ key: "tilt", label: t("experiments.tiles.chart.tilt"), color: hue(LEAN_HUE) }]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.tiles.chart.tilt")} (°)`,
            format: (v) => formatNumber(v, 1, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "grey",
          title: `${t("experiments.tiles.chart.grey")} (%)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={[{ key: "now", axis: "x", value: 100 * wall.grey, label: t("experiments.tiles.chart.now") }]}
      />
    </div>
  );
}
