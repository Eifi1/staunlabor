import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, useFrameLoop } from "@eifi1/ui-kit";
import { SeriesChart } from "@/shared/charts/series-chart";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { useChartHue } from "@/shared/state/palette-store";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/trapezoid";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { degrees, radians } from "./simulate/python";
import {
  believedAtRad,
  believedPathDeg,
  figures,
  makeTrapezoid,
  picture,
  type Trapezoid,
  type TrapezoidFigures,
} from "./simulate/trapezoid";
import { SIDE, STAGE } from "./stage";
import { TrapezoidBuild, TrapezoidComputed, TrapezoidModel, TrapezoidTrick, clamp } from "./trapezoid-sections";
import { BELIEVED_HUE, BelievedView, PictureView, TrueView } from "./trapezoid-views";
import { useExperimentsDefaults } from "./use-experiments";
import { RestartButton, RunPauseButton } from "./play-controls";

/** The window starts square-on, its tall end on the right, as it hangs at rest. */
const START_DEG = 90;
const RPM = { min: 1, max: 20 };
const wrap = (deg: number) => ((deg % 360) + 360) % 360;

/**
 * The trapezoid window (`experiments.trapezoid`): a flat window, cut and
 * painted as a rectangle seen at a slant, turns on a thread; one eye's picture
 * of it is a rectangle's that swings to and fro. Drawn from above as it is and
 * as the eye takes it, and as the eye sees it, from the browser port
 * (`simulate/trapezoid.ts`, held to the engine by `simulate.test.ts`). No
 * route: the window comes with the defaults.
 */
export function TrapezoidPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuilt] = useState<Trapezoid | null>(null);
  const w = built ?? defaults.data?.trapezoid ?? null;
  const held = useHeld();
  const build = (next: Trapezoid) => {
    setBuilt(makeTrapezoid(next));
    held.show();
  };
  return (
    <ExhibitFrame
      exhibit="trapezoid"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.trapezoid.at.window")}</p>
          <p>{t("experiments.trapezoid.at.swing")}</p>
          <p>{t("experiments.trapezoid.at.eyes")}</p>
        </>
      }
      whatHappens={<TrapezoidModel />}
      computed={<TrapezoidComputed />}
      sweetSpot={w ? <TrapezoidTrick w={w} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !w ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <TrapezoidPlay w={w} onBuild={build} held={held} />
          <TrapezoidBuild w={w} onBuild={build} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The window turning from above, and as the eye takes it, swinging. */
export function TrapezoidPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.trapezoid;
  return data ? <TrapezoidPlay w={data} preview paused={paused} /> : <PreviewPending />;
}

/** What the visitor sees the window do, in words. */
function statusKey(w: Trapezoid, shown: TrapezoidFigures): string {
  if (w.taper === 1) return "rectangle";
  return shown.swings ? "swings" : "turns";
}

function TrapezoidPlay({
  w,
  onBuild,
  held,
  preview = false,
  paused = false,
}: { w: Trapezoid; onBuild?: (next: Trapezoid) => void; held?: Held } & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const hue = useChartHue();
  const { running, setRunning } = useRunning({ preview, paused });
  const [turn, setTurn] = useState(START_DEG);
  const turned = useRef(0);
  const shown = figures(w);
  useFrameLoop(running, (dt) => {
    const step = (360 * dt) / shown.period_s;
    setTurn((now) => wrap(now + step));
    // A whole turn watched is the exhibit tried: the answer comes out.
    turned.current += step;
    if (turned.current >= 360) held?.show();
  });
  // A check case's "Set it up": the window and the eye; held at the case's
  // turn if it names one, else turning from square-on.
  useCheckSetting("trapezoid", (setting) => {
    if (preview) return false;
    onBuild?.({
      width_m: settingNumber(setting, "width_m", w.width_m),
      tall_m: settingNumber(setting, "tall_m", w.tall_m),
      taper: settingNumber(setting, "taper", w.taper),
      distance_m: settingNumber(setting, "distance_m", w.distance_m),
      rpm: settingNumber(setting, "rpm", w.rpm),
    });
    const at = settingNumber(setting, "turn_deg", Number.NaN);
    setTurn(Number.isNaN(at) ? START_DEG : at);
    setRunning(Number.isNaN(at));
    return true;
  });

  const views = (
    <div className="view-group grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-start">
      <figure className="space-y-1">
        <TrueView w={w} turnDeg={turn} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.trapezoid.play.caption_true")}
          </figcaption>
        )}
      </figure>
      <figure className="space-y-1">
        <BelievedView w={w} turnDeg={turn} shown={shown} />
        {!preview && (
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.trapezoid.play.caption_believed")}
          </figcaption>
        )}
      </figure>
      {!preview && (
        <figure className="space-y-1">
          <PictureView w={w} turnDeg={turn} />
          <figcaption className="text-center text-caption text-muted">
            {t("experiments.trapezoid.play.caption_picture")}
          </figcaption>
        </figure>
      )}
    </div>
  );
  if (preview) return views;

  const seen = picture(w, radians(turn));
  const answer = !(held?.shown ?? true);
  const tiles: Tile[] = [
    { key: "turn", label: t("experiments.trapezoid.figures.turn"), value: turn, digits: 0, unit: "°" },
    {
      key: "believed",
      label: t("experiments.trapezoid.figures.believed"),
      value: degrees(believedAtRad(w, radians(turn))),
      digits: 0,
      unit: "°",
    },
    {
      key: "ratio",
      label: t("experiments.trapezoid.figures.ratio"),
      value: seen.tall_h / seen.short_h,
      digits: 2,
      unit: "×",
    },
    {
      key: "swing",
      label: t("experiments.trapezoid.figures.swing"),
      value: shown.swing_deg,
      digits: 1,
      unit: "°",
      held: answer,
    },
    {
      key: "reversal",
      label: t("experiments.trapezoid.figures.reversal"),
      value: shown.reversal_deg,
      digits: 1,
      unit: "°",
      held: answer,
    },
  ];
  return (
    <WidgetCard
      title={t("experiments.trapezoid.play.title")}
      hint={t("experiments.trapezoid.play.hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} />
          <RestartButton onRunningChange={setRunning} onClick={() => setTurn(START_DEG)} />
        </>
      }
    >
      <div className={`${SIDE.grid} ${STAGE.threeWithSide}`}>
        <div className={SIDE.views}>{views}</div>
        <div className={SIDE.column}>
          {held && (
            <HeldAnswer held={held}>
              <p className="text-sm font-medium text-primary" role="status">
                {t(`experiments.trapezoid.status.${statusKey(w, shown)}`)}
              </p>
            </HeldAnswer>
          )}
          <SliderField
            label={t("experiments.trapezoid.play.rpm")}
            unit={t("experiments.trapezoid.play.rpm_unit")}
            value={w.rpm}
            min={RPM.min}
            max={RPM.max}
            step={1}
            digits={0}
            hint={t("experiments.trapezoid.play.rpm_hint")}
            onChange={(v) => {
              onBuild?.({ ...w, rpm: clamp(v, RPM) });
              setRunning(true);
            }}
          />
          <Figures tiles={tiles} />
        </div>
      </div>
      <BelievedChart w={w} shown={shown} hue={hue} locale={locale} />
    </WidgetCard>
  );
}

/** The believed turn over one true turn, its turning points marked. */
function BelievedChart({
  w,
  shown,
  hue,
  locale,
}: {
  w: Trapezoid;
  shown: TrapezoidFigures;
  hue: (i: number) => string;
  locale: string;
}) {
  const { t } = useTranslation();
  const rows = useMemo(() => {
    const [turns, believed] = believedPathDeg(w);
    return turns.map((turn, i) => ({ turn, believed: believed[i] }));
  }, [w]);
  const reversal = shown.reversal_deg;
  return (
    <div className="mt-4 space-y-2">
      <p className="text-sm text-secondary">{t("experiments.trapezoid.chart.hint")}</p>
      <SeriesChart
        rows={rows}
        series={[{ key: "believed", label: t("experiments.trapezoid.chart.believed"), color: hue(BELIEVED_HUE) }]}
        axes={[
          {
            id: "y",
            title: `${t("experiments.trapezoid.chart.believed")} (°)`,
            format: (v) => formatNumber(v, 0, locale),
            includeZero: true,
          },
        ]}
        x={{
          key: "turn",
          title: `${t("experiments.trapezoid.chart.turn")} (°)`,
          format: (v) => formatNumber(v, 0, locale),
        }}
        references={
          reversal === null
            ? []
            : [
                { key: "back", axis: "x", value: reversal, label: t("experiments.trapezoid.chart.back") },
                { key: "on", axis: "x", value: 360 - reversal, label: t("experiments.trapezoid.chart.on") },
              ]
        }
      />
    </div>
  );
}
