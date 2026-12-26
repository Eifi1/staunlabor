import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MoonillusionRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/moonillusion";
import { ExhibitFrame } from "./exhibit-frame";
import { MoonMatch } from "./moonillusion-run";
import { MoonillusionComputed, MoonillusionModel, MoonillusionTrick } from "./moonillusion-sections";
import { HeightChart, MoonView, RisingView } from "./moonillusion-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { ALTITUDE_DEG, DISTANCE_KM, figures, type Moon, type MoonFigures } from "./simulate/moonillusion";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: up and down again in so many seconds. */
const PREVIEW_S = 14;
/** Less than this, per cent, is told as nothing: half of the last digit shown. */
const NARROWER_SHOWN = 0.05;
const FLATTER_SHOWN = 0.5;

const clamp = (v: number, [lowest, highest]: readonly [number, number]) => Math.min(highest, Math.max(lowest, v));

/**
 * The big moon on the horizon (`experiments.moonillusion`): the visitor sets two moons in a picture equal by eye, with a
 * landscape and without, then moves the real moon from the horizon to overhead and measures it. From the browser port
 * (`simulate/moonillusion.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the defaults; the
 * visitor's settings stay on the page.
 */
export function MoonillusionPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.moonillusion as MoonillusionRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="moonillusion"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.moonillusion.at.sky")}</p>
          <p>{t("experiments.moonillusion.at.do")}</p>
          <p>{t("experiments.moonillusion.at.private")}</p>
        </>
      }
      whatHappens={start && <MoonillusionModel moon={start} />}
      computed={<MoonillusionComputed />}
      sweetSpot={start && <MoonillusionTrick moon={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <MoonMatch />
          <MeasureCard start={start} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The moon goes up and leaves its place marked four times, always equally wide, for the overview. */
export function MoonillusionPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  return defaults.data ? <PreviewRise paused={paused} /> : <PreviewPending />;
}

function PreviewRise({ paused = false }: PreviewMode) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => was + dt));
  return <RisingView part={(1 - Math.cos((2 * Math.PI * clock) / PREVIEW_S)) / 2} />;
}

/** How wide the moon is against the same moon overhead, and what the air does to its height. */
function useMeasured(moon: Moon, shown: MoonFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.moonillusion.play.status.${key}`, values);
  const width = formatNumber(shown.width_arcmin, 1, locale);
  const wide =
    shown.narrower_pct < NARROWER_SHOWN
      ? s("top", { width })
      : s("low", {
          altitude: formatNumber(moon.altitude_deg, moon.altitude_deg < 10 ? 2 : 0, locale),
          width,
          pct: formatNumber(shown.narrower_pct, 1, locale),
        });
  const flat =
    shown.flatter_pct < FLATTER_SHOWN ? s("round") : s("squashed", { pct: formatNumber(shown.flatter_pct, 0, locale) });
  return `${wide} ${flat}`;
}

/** The real moon, its height and its distance to choose. */
function MeasureCard({ start }: { start: Moon }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.moonillusion.play.${key}`);
  const [moon, setMoon] = useState<Moon>(start);
  const shown = useMemo(() => figures(moon), [moon]);
  const status = useMeasured(moon, shown);

  // A check case's "Set it up": the moon's height and its distance.
  useCheckSetting("moonillusion", (setting) => {
    setMoon({
      altitude_deg: settingNumber(setting, "altitude_deg", moon.altitude_deg),
      distance_km: settingNumber(setting, "distance_km", moon.distance_km),
    });
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <MoonView shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <HeightChart moon={moon} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.moonillusion.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <SliderField
            label={p("altitude")}
            unit="°"
            value={moon.altitude_deg}
            min={ALTITUDE_DEG[0]}
            max={ALTITUDE_DEG[1]}
            step={0.25}
            digits={2}
            log
            hint={p("altitude_hint")}
            onChange={(v) => setMoon({ ...moon, altitude_deg: clamp(v, ALTITUDE_DEG) })}
          />
          <SliderField
            label={p("distance")}
            unit="km"
            value={moon.distance_km}
            min={DISTANCE_KM[0]}
            max={DISTANCE_KM[1]}
            step={100}
            digits={0}
            marks={[start.distance_km]}
            hint={p("distance_hint")}
            readoutClassName="w-36"
            onChange={(v) => setMoon({ ...moon, distance_km: clamp(v, DISTANCE_KM) })}
          />
          <Figures
            tiles={[
              { key: "width", label: p("width_tile"), value: shown.width_arcmin, digits: 1, unit: "′" },
              { key: "height", label: p("height_tile"), value: shown.height_arcmin, digits: 1, unit: "′" },
              { key: "range", label: p("range_tile"), value: shown.range_km, digits: 0, unit: "km" },
              { key: "farther", label: p("farther_tile"), value: shown.farther_pct, digits: 1, unit: "%" },
              { key: "lift", label: p("lift_tile"), value: shown.lift_arcmin, digits: 1, unit: "′" },
              { key: "cover", label: p("cover_tile"), value: shown.cover_mm, digits: 1, unit: "mm" },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
