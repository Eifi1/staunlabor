import { useDeferredValue, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BucklingBuild, BucklingComputed, BucklingModel, BucklingTrick, topKg } from "./buckling-sections";
import { RULER_HUE, RulerView } from "./buckling-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/buckling";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import {
  ENDS,
  FEWEST_PIECES,
  MOST_PIECES,
  PIECES,
  criticalKg,
  criticalN,
  gridLoadsN,
  posture,
  type Ends,
  type Ruler,
} from "./simulate/buckling";
import { G } from "./simulate/constants";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview loads the ruler to this share of the critical load and back. */
const PREVIEW_RATIO = 1.25;
const PREVIEW_LOOP_S = 8;
/** The grid's chart: pieces from the fewest to these. */
const CHART_PIECES = 60;

/** The slider's step, g: two hundred to the track. */
const stepG = (top: number) => (top * 1000) / 200;

/** A load the engine takes: at most the slider's end, never below nothing. */
const clampKg = (kg: number, ruler: Ruler, ends: Ends) => Math.max(0, Math.min(kg, topKg(ruler, ends)));

/**
 * The buckling ruler (`experiments.buckling`): a steel ruler loaded on its
 * top end, straight up to Euler's critical load and bowed past it, from the
 * browser port (`simulate/buckling.ts`, held to the engine by
 * `simulate.test.ts`). No route: the ruler comes with the defaults.
 */
export function BucklingPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.buckling;
  const [build, setBuild] = useState<Ruler | null>(null);
  const ruler = build ?? data ?? null;
  const [ends, setEnds] = useState<Ends>("clamped_free");
  const [loadKg, setLoadKg] = useState(0);
  const [side, setSide] = useState<1 | -1>(1);
  const [pieces, setPieces] = useState(PIECES);
  // The critical load answers the page's question: the slider's mark, the
  // figure and Euler's in the grid wait until the ruler has buckled once.
  const held = useHeld();
  const load = (kg: number, r: Ruler = ruler!, e: Ends = ends) => {
    const next = clampKg(kg, r, e);
    setLoadKg(next);
    if (next * G > criticalN(r, e)) held.show();
  };
  // A check case's "Set it up": the exhibit's own ruler, its ends, the grid's
  // pieces and the load on top.
  useCheckSetting("buckling", (setting) => {
    if (!data) return false;
    const e = ENDS.find((x) => x === setting.ends) ?? ends;
    setBuild(null);
    setEnds(e);
    setPieces(Math.round(settingNumber(setting, "pieces", pieces)));
    load(settingNumber(setting, "load_n", loadKg * G) / G, data, e);
    return true;
  });
  return (
    <ExhibitFrame
      exhibit="buckling"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.buckling.at.ruler")}</p>
          <p>{t("experiments.buckling.at.snap")}</p>
          <p>{t("experiments.buckling.at.stiff")}</p>
        </>
      }
      whatHappens={<BucklingModel />}
      computed={<BucklingComputed />}
      sweetSpot={ruler ? <BucklingTrick ruler={ruler} ends={ends} /> : null}
    >
      {defaults.isPending || !ruler ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <BucklingPlay
            ruler={ruler}
            ends={ends}
            loadKg={loadKg}
            side={side}
            held={held}
            onEnds={(e) => {
              setEnds(e);
              load(loadKg, ruler, e);
            }}
            onLoad={(kg) => load(kg)}
            onPush={() => setSide((s) => (s === 1 ? -1 : 1))}
          />
          <BucklingGrid ruler={ruler} ends={ends} pieces={pieces} held={held} onPieces={setPieces} />
          <BucklingBuild
            ruler={ruler}
            held={held}
            onChange={(r) => {
              setBuild(r);
              load(loadKg, r, ends);
            }}
          />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The exhibit's ruler loaded past its critical load and back, again and again. */
export function BucklingPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const ruler = defaults.data?.buckling;
  const [time, setTime] = useState(0);
  useFrameLoop(!paused, (dt) => setTime((s) => s + dt));
  if (!ruler) return <PreviewPending />;
  const phase = (time % PREVIEW_LOOP_S) / PREVIEW_LOOP_S;
  const ratio = PREVIEW_RATIO * (0.5 - 0.5 * Math.cos(2 * Math.PI * phase));
  const kg = ratio * criticalKg(ruler, "clamped_free");
  return (
    <RulerView
      ruler={ruler}
      ends="clamped_free"
      shape={posture(ruler, "clamped_free", kg * G)}
      loadKg={kg}
      topKg={topKg(ruler, "clamped_free")}
    />
  );
}

function BucklingPlay({
  ruler,
  ends,
  loadKg,
  side,
  held,
  onEnds,
  onLoad,
  onPush,
}: {
  ruler: Ruler;
  ends: Ends;
  loadKg: number;
  side: 1 | -1;
  held: Held;
  onEnds: (ends: Ends) => void;
  onLoad: (kg: number) => void;
  onPush: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const top = topKg(ruler, ends);
  const critical = criticalKg(ruler, ends);
  // A weight dragged along asks for a new shape at every notch: the drag
  // must not wait for each.
  const shownKg = useDeferredValue(loadKg);
  const shape = useMemo(() => posture(ruler, ends, shownKg * G, side), [ruler, ends, shownKg, side]);
  return (
    <WidgetCard
      title={t("experiments.buckling.play.title")}
      hint={t("experiments.buckling.play.hint")}
      actions={
        <>
          <Button variant="secondary" size="sm" disabled={!shape.bowed} onClick={onPush}>
            {t("experiments.buckling.play.push")}
          </Button>
          <Button variant="secondary" size="sm" disabled={loadKg === 0} onClick={() => onLoad(0)}>
            {t("experiments.buckling.play.unload")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={t("experiments.buckling.play.ends")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={ends}
            onChange={(v: Ends) => onEnds(v)}
            options={ENDS.map((v) => ({ value: v, label: t(`experiments.buckling.ends.${v}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <RulerView ruler={ruler} ends={ends} shape={shape} loadKg={shownKg} topKg={top} onLoad={onLoad} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.buckling.play.caption", {
                length: formatNumber(ruler.length_m * 100, 0, locale),
                width: formatNumber(ruler.width_m * 1000, 0, locale),
                thickness: formatNumber(ruler.thickness_m * 1000, 1, locale),
              })}
            </figcaption>
          </figure>
          <p className={`text-sm font-medium ${shape.bowed ? "text-danger" : "text-primary"}`} role="status">
            {shape.bowed
              ? t("experiments.buckling.play.bowed", { cm: formatNumber(shape.sideways_m * 100, 1, locale) })
              : t("experiments.buckling.play.straight")}
          </p>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.buckling.play.load")}
            unit="g"
            value={loadKg * 1000}
            min={0}
            max={top * 1000}
            step={stepG(top)}
            digits={0}
            hint={t("experiments.buckling.play.load_hint")}
            marks={held.shown ? [{ value: critical * 1000, label: t("experiments.buckling.play.mark") }] : undefined}
            onChange={(g) => onLoad(g / 1000)}
          />
          <Figures
            tiles={[
              {
                key: "critical",
                label: t("experiments.buckling.figures.critical"),
                value: critical * 1000,
                digits: 0,
                unit: "g",
                held: !held.shown,
              },
              {
                key: "ratio",
                label: t("experiments.buckling.figures.ratio"),
                value: shape.ratio * 100,
                digits: 0,
                unit: "%",
                held: !held.shown,
              },
              {
                key: "sideways",
                label: t("experiments.buckling.figures.sideways"),
                value: shape.sideways_m * 100,
                digits: 1,
                unit: "cm",
              },
              {
                key: "drop",
                label: t("experiments.buckling.figures.drop"),
                value: shape.drop_m * 100,
                digits: 1,
                unit: "cm",
              },
            ]}
          />
          <HeldAnswer held={held}>{null}</HeldAnswer>
        </div>
      </div>
    </WidgetCard>
  );
}

/** The critical load as the grid's smallest eigenvalue, against Euler's. */
function BucklingGrid({
  ruler,
  ends,
  pieces,
  held,
  onPieces,
}: {
  ruler: Ruler;
  ends: Ends;
  pieces: number;
  held: Held;
  onPieces: (pieces: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const shownPieces = useDeferredValue(pieces);
  const [first, second] = useMemo(() => gridLoadsN(ruler, ends, shownPieces, 2), [ruler, ends, shownPieces]);
  const euler = criticalN(ruler, ends);
  const rows = useMemo(
    () =>
      Array.from({ length: CHART_PIECES - FEWEST_PIECES + 1 }, (_, i) => {
        const n = FEWEST_PIECES + i;
        return { n, share: (gridLoadsN(ruler, ends, n, 1)[0] / criticalN(ruler, ends)) * 100 };
      }),
    [ruler, ends],
  );
  return (
    <WidgetCard title={t("experiments.buckling.grid.title")} hint={t("experiments.buckling.grid.hint")}>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
        <div className="space-y-4">
          <SliderField
            label={t("experiments.buckling.grid.pieces")}
            unit=""
            value={pieces}
            min={FEWEST_PIECES}
            max={MOST_PIECES}
            step={1}
            digits={0}
            hint={t("experiments.buckling.grid.pieces_hint")}
            onChange={(n) => onPieces(Math.max(FEWEST_PIECES, Math.min(MOST_PIECES, Math.round(n))))}
          />
          <Figures
            tiles={[
              {
                key: "first",
                label: t("experiments.buckling.grid.first"),
                value: (first / G) * 1000,
                digits: 1,
                unit: "g",
              },
              {
                key: "euler",
                label: t("experiments.buckling.grid.euler"),
                value: (euler / G) * 1000,
                digits: 1,
                unit: "g",
                held: !held.shown,
              },
              {
                key: "gap",
                label: t("experiments.buckling.grid.gap"),
                value: ((euler - first) / euler) * 100,
                digits: 4,
                unit: "%",
              },
              {
                key: "second",
                label: t("experiments.buckling.grid.second"),
                value: second / first,
                digits: 3,
                unit: "×",
              },
            ]}
          />
        </div>
        <div className="min-w-0 space-y-2">
          <p className="text-sm text-secondary">{t("experiments.buckling.grid.chart_hint")}</p>
          <SeriesChart
            rows={rows}
            series={[{ key: "share", label: t("experiments.buckling.grid.chart_share"), color: hue(RULER_HUE) }]}
            axes={[
              {
                id: "y",
                title: `${t("experiments.buckling.grid.chart_share")} (%)`,
                format: (v) => formatNumber(v, 1, locale),
              },
            ]}
            references={[{ value: 100, tone: "muted" as const }]}
            x={{
              key: "n",
              title: t("experiments.buckling.grid.pieces"),
              format: (v) => formatNumber(v, 0, locale),
            }}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
