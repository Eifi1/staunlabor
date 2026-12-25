import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Shuffle } from "lucide-react";
import { Select, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { TwopointRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/twopoint";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { IconAction } from "./play-controls";
import { PreviewPending, type PreviewProps } from "./preview-mode";
import { GAP_MM, PLACES, figures, isPlace, landing, type Touch, type TouchFigures } from "./simulate/twopoint";
import { SIDE } from "./stage";
import { TwopointComputed, TwopointModel, TwopointTrick } from "./twopoint-sections";
import { PlacesView, SkinView } from "./twopoint-views";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview: the same gap at one place after another, how long at each, seconds. */
const TOUR = ["palm", "forearm", "fingertip", "lower_back"] as const;
const TOUR_GAP_MM = 8;
const TOUR_S = 2.5;

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));

/**
 * Two points, one touch (`experiments.twopoint`): the skin under two blunt points at eleven places of the
 * body, from the browser port (`simulate/twopoint.ts`, held to the engine by `simulate.test.ts`). No route:
 * the start comes with the defaults. Nothing is measured on the visitor, stored or sent.
 */
export function TwopointPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twopoint as TwopointRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="twopoint"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.twopoint.at.points")}</p>
          <p>{t("experiments.twopoint.at.page")}</p>
          <p>{t("experiments.twopoint.at.home")}</p>
        </>
      }
      whatHappens={<TwopointModel />}
      computed={<TwopointComputed />}
      sweetSpot={<TwopointTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <TwopointPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The same two points set down on one place after another. */
export function TwopointPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.twopoint as TwopointRequest | undefined;
  return start ? <Tour start={start} paused={paused} /> : <PreviewPending />;
}

function Tour({ start, paused }: { start: Touch; paused: boolean }) {
  const { running } = useRunning({ preview: true, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((c) => c + dt));
  const touch: Touch = { ...start, place: TOUR[Math.floor(clock / TOUR_S) % TOUR.length], gap_mm: TOUR_GAP_MM };
  return <SkinView touch={touch} shown={figures(touch)} />;
}

/** What people felt there at this gap, and what the rule says of it. */
function useStatus(touch: Touch, shown: TouchFigures): string {
  const { t } = useTranslation();
  const locale = useLocale();
  const s = (key: string, values?: Record<string, string>) => t(`experiments.twopoint.play.status.${key}`, values);
  const people = s(shown.felt ? "enough" : "too_close", {
    place: t(`experiments.twopoint.places.${touch.place}`),
    gap: formatNumber(touch.gap_mm, 1, locale),
    needed: formatNumber(shown.measured_mm, 1, locale),
  });
  // A share that rounds to all or none is still not all or none.
  const share = Math.min(99, Math.max(1, Math.round(100 * shown.chance)));
  const rule =
    shown.chance === 1
      ? s("always")
      : shown.chance === 0
        ? s("never")
        : s("some", { share: formatNumber(share, 0, locale) });
  return `${people} ${rule}`;
}

function TwopointTiles({ shown }: { shown: TouchFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.twopoint.play.${key}`);
  return (
    <Figures
      tiles={[
        { key: "measured", label: p("measured"), value: shown.measured_mm, digits: 1, unit: "mm" },
        { key: "sure", label: p("sure"), value: shown.sure_mm, digits: 1, unit: "mm" },
        { key: "spacing", label: p("spacing"), value: shown.spacing_mm, digits: 2, unit: "mm" },
        { key: "density", label: p("density"), value: shown.per_cm2, digits: 1, unit: "1/cm²" },
        { key: "needed", label: p("needed"), value: shown.needed, digits: 1 },
        { key: "places", label: p("places"), value: shown.places, digits: 0 },
      ]}
    />
  );
}

function TwopointPlay({ start }: { start: Touch }) {
  const { t } = useTranslation();
  const [touch, setTouch] = useState<Touch>(start);
  const [touches, setTouches] = useState(0);
  const shown = figures(touch);
  const status = useStatus(touch, shown);
  const p = (key: string) => t(`experiments.twopoint.play.${key}`);
  const change = (next: Partial<Touch>) => setTouch((now) => ({ ...now, ...next }));

  /** The same two points a little further along: the fibres lie differently under them. */
  const elsewhere = () => {
    change({ shift: landing(touches) });
    setTouches(touches + 1);
  };

  // A check case's "Set it up": its place and its gap.
  useCheckSetting("twopoint", (setting) => {
    const place = String(setting.place);
    change({
      place: isPlace(place) ? place : touch.place,
      gap_mm: settingNumber(setting, "gap_mm", touch.gap_mm),
    });
    return true;
  });

  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={<IconAction icon={Shuffle} label={p("elsewhere")} variant="secondary" onClick={elsewhere} />}
    >
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-1">
            <SkinView touch={touch} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.twopoint.scene.caption")}
            </figcaption>
          </figure>
          <figure className="space-y-1">
            <PlacesView touch={touch} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.twopoint.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Select
            label={p("place")}
            value={touch.place}
            onChange={(e) => isPlace(e.target.value) && change({ place: e.target.value })}
          >
            {Object.keys(PLACES).map((key) => (
              <option key={key} value={key}>
                {t(`experiments.twopoint.places.${key}`)}
              </option>
            ))}
          </Select>
          <SliderField
            label={p("gap")}
            unit="mm"
            value={touch.gap_mm}
            min={GAP_MM[0]}
            max={GAP_MM[1]}
            step={0.1}
            digits={1}
            log
            marks={[2.5, 10]}
            hint={p("gap_hint")}
            onChange={(v) => change({ gap_mm: clamp(v, GAP_MM) })}
          />
          <TwopointTiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
