import { useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, ToggleGroup } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BlindspotComputed, BlindspotModel, BlindspotTrick } from "./blindspot-sections";
import { CardRectangle, TARGETS, TestCard, TopView, fittingSeparationMm, type Target } from "./blindspot-views";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/blindspot";
import { ExhibitFrame } from "./exhibit-frame";
import { HeldAnswer, useHeld, type Held } from "./held";
import { PreviewPending } from "./preview-mode";
import {
  EYES,
  angleDeg,
  covered,
  figures,
  guessedCardPx,
  makeBlindSpot,
  mmPerPx,
  vanishDistanceMm,
  type BlindSpot,
  type Eye,
} from "./simulate/blindspot";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The page's sliders, as a screen allows: the separation in cm, the dot in
 *  mm, the eye's distance in the view from above in cm, the rectangle in px. */
const SEPARATION_CM = { min: 2, max: 15 };
const DOT_MM = { min: 1, max: 30 };
const EYE_CM = { min: 5, max: 100 };
const CARD_PX = { min: 150, max: 1000 };
const clamp = (v: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, v));

/** The screen's measure: the rectangle's long side, px; whether the reader
 *  has matched it to a card (else it is CSS's inch, a guess); and whether it
 *  stands upright. In the page's state only: nothing of it is stored. */
interface Measure {
  px: number;
  measured: boolean;
  upright: boolean;
}

/**
 * The blind spot (`experiments.blindspot`): one eye on a cross, and at one
 * distance the dot beside it vanishes. The reader first measures the screen
 * against a bank card, then tries the test card drawn at its true size; the
 * view from above shows where the dot's picture falls on the retina. From the
 * browser port (`simulate/blindspot.ts`, held to the engine by
 * `simulate.test.ts`). No route: the card comes with the defaults.
 */
export function BlindspotPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const [built, setBuilt] = useState<BlindSpot | null>(null);
  const b = built ?? defaults.data?.blindspot ?? null;
  return (
    <ExhibitFrame
      exhibit="blindspot"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.blindspot.at.cross")}</p>
          <p>{t("experiments.blindspot.at.vanish")}</p>
          <p>{t("experiments.blindspot.at.fill")}</p>
        </>
      }
      whatHappens={<BlindspotModel />}
      computed={<BlindspotComputed />}
      sweetSpot={b ? <BlindspotTrick b={b} /> : <LoadingState className="py-6" label={t("common.loading")} />}
    >
      {defaults.isPending || !b ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <BlindspotPlay b={b} onBuild={setBuilt} />
      )}
    </ExhibitFrame>
  );
}

/** The eye from above with the dot gone, its picture on the optic disc. */
export function BlindspotPreview() {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.blindspot;
  return data ? <TopView b={data} distanceMm={vanishDistanceMm(data.separation_mm)} /> : <PreviewPending />;
}

/** The width of `box` in CSS pixels, followed as it changes; 0 until measured. */
function useWidthPx(box: HTMLElement | null): number {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    if (!box || typeof ResizeObserver !== "function") return;
    const observer = new ResizeObserver(() => setWidth(box.clientWidth));
    observer.observe(box);
    return () => observer.disconnect();
  }, [box]);
  return width;
}

/** The largest separation the slider offers, cm: what fits the card's box
 *  (`fitMm`), down to the slider's half centimetre, within its range. */
const mostCm = (fitMm: number) => clamp(Math.floor(fitMm / 5) / 2, SEPARATION_CM);

/** The card as the screen can show it: the separation at most `most` cm and
 *  the dot clear of the cross. */
function fitted(b: BlindSpot, most: number): BlindSpot {
  const separation = clamp(b.separation_mm, { min: 10 * SEPARATION_CM.min, max: 10 * most });
  return { ...b, separation_mm: separation, dot_mm: Math.min(b.dot_mm, separation - 1) };
}

/** Where the eye starts in the view from above: twice as far as the dot vanishes, as the visitor starts. */
const startEyeMm = (b: BlindSpot) => Math.min(10 * EYE_CM.max, 10 * Math.round(vanishDistanceMm(b.separation_mm) / 5));

function BlindspotPlay({ b, onBuild }: { b: BlindSpot; onBuild: (next: BlindSpot) => void }) {
  const [measure, setMeasure] = useState<Measure>({ px: guessedCardPx(), measured: false, upright: false });
  const [target, setTarget] = useState<Target>("dot");
  const [eyeMm, setEyeMm] = useState<number | null>(null);
  const held = useHeld();
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const boxPx = useWidthPx(box);
  const scale = mmPerPx(measure.px);
  const most = mostCm(boxPx > 0 ? fittingSeparationMm(boxPx * scale, b.dot_mm) : Infinity);
  const shown = fitted(b, most);
  const distance = eyeMm ?? startEyeMm(shown);
  // A check case's "Set it up": the card and the eye, the eye's distance in
  // the view from above, and the rectangle if the case names one (CSS's
  // inch, so the guess); the answer comes out with it.
  useCheckSetting("blindspot", (setting) => {
    const eye = EYES.find((e) => e === setting.eye) ?? b.eye;
    onBuild(
      makeBlindSpot({
        separation_mm: settingNumber(setting, "separation_mm", b.separation_mm),
        dot_mm: settingNumber(setting, "dot_mm", b.dot_mm),
        eye,
      }),
    );
    const at = settingNumber(setting, "distance_mm", Number.NaN);
    if (!Number.isNaN(at)) setEyeMm(at);
    const px = settingNumber(setting, "card_px", Number.NaN);
    if (!Number.isNaN(px)) setMeasure((now) => ({ ...now, px, measured: false }));
    held.show();
    return true;
  });
  const moveEye = (mm: number) => {
    setEyeMm(mm);
    // The dot gone in the view from above is the exhibit tried: the answer comes out.
    if (covered(shown, mm) === "gone") held.show();
  };
  return (
    <>
      <MeasureCard measure={measure} onMeasure={setMeasure} />
      <TestPanel
        b={shown}
        asked={b}
        onBuild={onBuild}
        scale={scale}
        target={target}
        onTarget={setTarget}
        held={held}
        most={most}
        onBox={setBox}
      />
      <EyePanel b={shown} distanceMm={distance} onDistance={moveEye} />
    </>
  );
}

/** First the screen measured: the rectangle matched to a bank card held against it. */
function MeasureCard({ measure, onMeasure }: { measure: Measure; onMeasure: (next: Measure) => void }) {
  const { t } = useTranslation();
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const boxPx = useWidthPx(box);
  const scale = mmPerPx(measure.px);
  const tiles: Tile[] = [
    { key: "per_mm", label: t("experiments.blindspot.figures.per_mm"), value: 1 / scale, digits: 2, unit: "px" },
    { key: "per_px", label: t("experiments.blindspot.figures.per_px"), value: scale, digits: 3, unit: "mm" },
  ];
  const tooWide = !measure.upright && boxPx > 0 && measure.px > boxPx;
  return (
    <WidgetCard title={t("experiments.blindspot.calibrate.title")} hint={t("experiments.blindspot.calibrate.hint")}>
      <div ref={setBox} className="overflow-x-auto py-1">
        <CardRectangle px={measure.px} mmPerPx={scale} upright={measure.upright} />
      </div>
      <p className={`text-sm font-medium ${measure.measured ? "text-primary" : "text-warning"}`} role="status">
        {t(`experiments.blindspot.calibrate.${measure.measured ? "measured" : "guess"}`)}
      </p>
      {tooWide && <p className="text-sm text-secondary">{t("experiments.blindspot.calibrate.wide")}</p>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderField
          label={t("experiments.blindspot.calibrate.size")}
          unit="px"
          value={measure.px}
          min={CARD_PX.min}
          max={CARD_PX.max}
          step={1}
          digits={0}
          hint={t("experiments.blindspot.calibrate.size_hint")}
          onChange={(v) => onMeasure({ ...measure, px: clamp(v, CARD_PX), measured: true })}
        />
        <ToggleGroup
          label={t("experiments.blindspot.calibrate.orientation")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={measure.upright ? "upright" : "lying"}
          onChange={(v: string) => onMeasure({ ...measure, upright: v === "upright" })}
          options={["lying", "upright"].map((v) => ({ value: v, label: t(`experiments.blindspot.calibrate.${v}`) }))}
        />
      </div>
      <Figures tiles={tiles} />
    </WidgetCard>
  );
}

/** Then the test: the card at its true size, the eye, what stands in the
 *  spot, the separation and the dot; and, once tried, where it vanishes. */
function TestPanel({
  b,
  asked,
  onBuild,
  scale,
  target,
  onTarget,
  held,
  most,
  onBox,
}: {
  b: BlindSpot;
  asked: BlindSpot;
  onBuild: (next: BlindSpot) => void;
  scale: number;
  target: Target;
  onTarget: (next: Target) => void;
  held: Held;
  /** The largest separation that fits the screen, cm. */
  most: number;
  onBox: (box: HTMLDivElement | null) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const shown = figures(b);
  const cm = (mm: number | null) => (mm === null ? null : mm / 10);
  const tiles: Tile[] = [
    {
      key: "vanish",
      label: t("experiments.blindspot.figures.vanish"),
      value: cm(shown.vanish_mm),
      digits: 1,
      unit: "cm",
    },
    { key: "near", label: t("experiments.blindspot.figures.near"), value: cm(shown.near_mm), digits: 1, unit: "cm" },
    { key: "far", label: t("experiments.blindspot.figures.far"), value: cm(shown.far_mm), digits: 1, unit: "cm" },
  ];
  const build = (next: Partial<BlindSpot>) => onBuild(makeBlindSpot({ ...asked, ...next }));
  return (
    <WidgetCard title={t("experiments.blindspot.test.title")} hint={t(`experiments.blindspot.test.hint_${b.eye}`)}>
      <div ref={onBox} className="overflow-x-auto py-1">
        <TestCard b={b} mmPerPx={scale} target={target} />
      </div>
      {b.separation_mm < asked.separation_mm && (
        <p className="text-sm text-secondary">
          {t("experiments.blindspot.test.clamped", { cm: formatNumber(b.separation_mm / 10, 1, locale) })}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <ToggleGroup
          label={t("experiments.blindspot.test.eye")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={b.eye}
          onChange={(eye: Eye) => build({ eye })}
          options={EYES.map((eye) => ({ value: eye, label: t(`experiments.blindspot.test.eyes.${eye}`) }))}
        />
        <ToggleGroup
          label={t("experiments.blindspot.test.target")}
          labelPlacement="above"
          size="sm"
          overflow="wrap"
          value={target}
          onChange={onTarget}
          options={TARGETS.map((v) => ({ value: v, label: t(`experiments.blindspot.test.targets.${v}`) }))}
        />
        <SliderField
          label={t("experiments.blindspot.test.separation")}
          unit="cm"
          value={b.separation_mm / 10}
          min={SEPARATION_CM.min}
          max={most}
          step={0.5}
          digits={1}
          hint={t("experiments.blindspot.test.separation_hint")}
          onChange={(v) => {
            const separation = 10 * clamp(v, { min: SEPARATION_CM.min, max: most });
            build({ separation_mm: separation, dot_mm: Math.min(asked.dot_mm, separation - 1) });
          }}
        />
        <SliderField
          label={t("experiments.blindspot.test.dot")}
          unit="mm"
          value={b.dot_mm}
          min={DOT_MM.min}
          max={DOT_MM.max}
          step={0.5}
          digits={1}
          hint={t("experiments.blindspot.test.dot_hint")}
          onChange={(v) => build({ dot_mm: Math.min(clamp(v, DOT_MM), b.separation_mm - 1) })}
        />
      </div>
      <HeldAnswer held={held}>
        <Figures tiles={tiles} />
        {shown.near_mm === null && (
          <p className="text-sm font-medium text-primary" role="status">
            {t("experiments.blindspot.test.too_wide", { cm: formatNumber(shown.largest_dot_mm / 10, 1, locale) })}
          </p>
        )}
      </HeldAnswer>
    </WidgetCard>
  );
}

/** And inside the eye: the view from above, the eye's distance to try. */
function EyePanel({
  b,
  distanceMm,
  onDistance,
}: {
  b: BlindSpot;
  distanceMm: number;
  onDistance: (mm: number) => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  const tiles: Tile[] = [
    {
      key: "angle",
      label: t("experiments.blindspot.figures.angle"),
      value: angleDeg(b.separation_mm, distanceMm),
      digits: 1,
      unit: "°",
    },
  ];
  return (
    <WidgetCard title={t("experiments.blindspot.eye.title")} hint={t("experiments.blindspot.eye.hint")}>
      <div className={`${SIDE.grid} ${SIDE.own} ${SIDE.cap.md}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-md`}>
          <figure className="space-y-2">
            <TopView b={b} distanceMm={distanceMm} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.blindspot.eye.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SliderField
            label={t("experiments.blindspot.eye.distance")}
            unit="cm"
            value={distanceMm / 10}
            min={EYE_CM.min}
            max={EYE_CM.max}
            step={0.5}
            digits={1}
            hint={t("experiments.blindspot.eye.distance_hint")}
            onChange={(v) => onDistance(10 * clamp(v, EYE_CM))}
          />
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.blindspot.status.${covered(b, distanceMm)}`, {
              angle: formatNumber(angleDeg(b.separation_mm, distanceMm), 1, locale),
            })}
          </p>
          <Figures tiles={tiles} />
        </div>
      </div>
    </WidgetCard>
  );
}
