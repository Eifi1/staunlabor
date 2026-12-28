import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MagnitudeRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/magnitude";
import { ExhibitFrame } from "./exhibit-frame";
import { MagnitudeComputed, MagnitudeModel, MagnitudeTrick } from "./magnitude-sections";
import { asArea, asEnergy, asSlip, asYearly, times } from "./magnitude-units";
import { OftenChart, QuakeView, type Shown } from "./magnitude-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { figures, MAGNITUDES, type Quake, type Setup } from "./simulate/magnitude";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

const SHOWN: readonly Shown[] = ["energy", "swing"];
/** The preview's pictures, how far the second quake is below the first in each, and how long each stands, s. */
const TOUR: readonly { apart: number; shown: Shown }[] = [
  { apart: 1, shown: "energy" },
  { apart: 2, shown: "energy" },
  { apart: 1, shown: "swing" },
  { apart: 2, shown: "swing" },
];
const SHOWS_S = 2.5;

/** A magnitude as the field shows it: whole tenths within the slider's range. */
const rounded = (value: number) => Math.round(10 * Math.min(MAGNITUDES[1], Math.max(MAGNITUDES[0], value))) / 10;

/**
 * One step, thirty-two times as much (`experiments.magnitude`): two earthquakes side by side, their energies as squares or their swings on a
 * seismograph, from the browser port (`simulate/magnitude.ts`, held to the engine by `simulate.test.ts`). No route: the start comes with the
 * defaults. Nothing moves by itself on the page; only the preview goes from picture to picture.
 */
export function MagnitudePage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.magnitude as MagnitudeRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="magnitude"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.magnitude.at.news")}</p>
          <p>{t("experiments.magnitude.at.page")}</p>
        </>
      }
      whatHappens={<MagnitudeModel />}
      computed={<MagnitudeComputed />}
      sweetSpot={<MagnitudeTrick />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <MagnitudePlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** An 8 beside a 7 and beside a 6, as energies and then as swings, for the overview. */
export function MagnitudePreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.magnitude as MagnitudeRequest | undefined;
  return start ? <MagnitudeTour start={start} preview paused={paused} /> : <PreviewPending />;
}

function MagnitudeTour({ start, preview, paused }: { start: MagnitudeRequest } & PreviewMode) {
  const { running } = useRunning({ preview, paused, initially: false });
  const [seconds, setSeconds] = useState(0);
  useFrameLoop(running, (dt) => setSeconds((now) => (now + dt) % (SHOWS_S * TOUR.length)));
  const { apart, shown } = TOUR[Math.floor(seconds / SHOWS_S) % TOUR.length];
  return <QuakeView setup={{ first: start.first, second: rounded(start.first - apart) }} shown={shown} />;
}

/** The setup a check case asks for, over the reader's. */
function setupFrom(current: Setup, setting: CheckSetting): Setup {
  return {
    first: rounded(settingNumber(setting, "first", current.first)),
    second: rounded(settingNumber(setting, "second", current.second)),
  };
}

/** What is compared, and the two magnitudes. */
function Controls({
  setup,
  shown,
  onSetup,
  onShown,
}: {
  setup: Setup;
  shown: Shown;
  onSetup: (next: Partial<Setup>) => void;
  onShown: (next: Shown) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.magnitude.play.${key}`);
  const slider = (key: "first" | "second") => (
    <SliderField
      label={p(key)}
      unit=""
      value={setup[key]}
      min={MAGNITUDES[0]}
      max={MAGNITUDES[1]}
      step={0.1}
      digits={1}
      marks={[5, 6, 7, 8, 9]}
      hint={p(`${key}_hint`)}
      onChange={(v) => onSetup({ [key]: rounded(v) })}
    />
  );
  return (
    <>
      <ToggleGroup
        label={p("compare")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={shown}
        onChange={onShown}
        options={SHOWN.map((value) => ({ value, label: p(`shown.${value}`) }))}
      />
      {slider("first")}
      {slider("second")}
    </>
  );
}

function MagnitudePlay({ start }: { start: MagnitudeRequest }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [setup, setSetup] = useState<Setup>(start);
  const [shown, setShown] = useState<Shown>("energy");
  const now = figures(setup);

  // A check case's "Set it up": its two magnitudes.
  useCheckSetting("magnitude", (setting) => {
    setSetup((current) => setupFrom(current, setting));
    return true;
  });

  const p = (key: string) => t(`experiments.magnitude.play.${key}`);
  const quakes: { key: "first" | "second"; is: Quake }[] = [
    { key: "first", is: now.first },
    { key: "second", is: now.second },
  ];
  const said: Record<string, string> = {
    big: formatNumber(Math.max(setup.first, setup.second), 1, locale),
    small: formatNumber(Math.min(setup.first, setup.second), 1, locale),
    energy: times(now.energy_ratio, locale),
    swing: times(now.swing_ratio, locale),
  };
  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            <QuakeView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p(`caption.${shown}`)}</figcaption>
          </figure>
          <figure className="space-y-2" data-no-dock>
            <OftenChart setup={setup} />
            <figcaption className="text-center text-caption text-muted">{p("chart_caption")}</figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {t(`experiments.magnitude.play.status.${setup.first === setup.second ? "same" : "apart"}`, said)}
          </p>
          <Controls
            setup={setup}
            shown={shown}
            onSetup={(next) => setSetup((current) => ({ ...current, ...next }))}
            onShown={setShown}
          />
          {quakes.map(({ key, is }) => (
            <Figures
              key={key}
              title={p(`tiles.${key}`)}
              tiles={[
                { key: "energy", label: p("tiles.energy"), ...asEnergy(is.energy_j) },
                { key: "area", label: p("tiles.area"), ...asArea(is.area_m2) },
                { key: "slip", label: p("tiles.slip"), ...asSlip(is.slip_m) },
                { key: "yearly", label: p("tiles.yearly"), ...asYearly(is.per_year) },
              ]}
            />
          ))}
        </div>
      </div>
    </WidgetCard>
  );
}
