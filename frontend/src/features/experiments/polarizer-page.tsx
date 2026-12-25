import { startTransition, useState } from "react";
import { useTranslation } from "react-i18next";
import { LoadingState, Switch, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/polarizer";
import { ExhibitFrame } from "./exhibit-frame";
import { PolarizerBuild, PolarizerComputed, PolarizerModel, PolarizerTrick, percent } from "./polarizer-sections";
import { StackView, type Station, halfTurn } from "./polarizer-views";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { IDEAL, POLAROID, through, type Sheet } from "./simulate/polarizer";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The preview's middle filter turns half a turn in this long, s: four bright spells. */
const PREVIEW_HALF_TURN_S = 10;

/**
 * The third polarising filter (`experiments.polarizer`): two crossed filters,
 * a third slid between them, ideal sheets or real ones, from the browser port
 * (`simulate/polarizer.ts`, held to the engine by `simulate.test.ts`). No
 * route: the real sheet comes with the defaults.
 */
export function PolarizerPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.polarizer;
  const [built, setSheet] = useState<Sheet | null>(null);
  const [middleDeg, setMiddleDeg] = useState(45);
  const sheet = built ?? data ?? null;
  return (
    <ExhibitFrame
      exhibit="polarizer"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.polarizer.at.lamp")}</p>
          <p>{t("experiments.polarizer.at.third")}</p>
        </>
      }
      whatHappens={<PolarizerModel />}
      computed={<PolarizerComputed />}
      sweetSpot={
        sheet ? (
          <PolarizerTrick sheet={sheet} middleDeg={middleDeg} />
        ) : (
          <LoadingState className="py-6" label={t("common.loading")} />
        )
      }
    >
      {defaults.isPending || !sheet || !data ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <>
          <PolarizerPlay
            sheet={sheet}
            middleDeg={middleDeg}
            onMiddleDeg={setMiddleDeg}
            onSheet={() => setSheet(POLAROID)}
          />
          <PolarizerBuild sheet={sheet} onChange={setSheet} />
        </>
      )}
    </ExhibitFrame>
  );
}

/** The middle filter turning between the crossed pair: dark, bright, dark, four times a turn. */
export function PolarizerPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const data = defaults.data?.polarizer;
  return data ? <PolarizerPlay sheet={data} middleDeg={45} preview paused={paused} /> : <PreviewPending />;
}

function PolarizerPlay({
  sheet,
  middleDeg,
  onMiddleDeg,
  onSheet,
  preview = false,
  paused = false,
}: {
  sheet: Sheet;
  middleDeg: number;
  onMiddleDeg?: (deg: number) => void;
  /** Back to Polaroid's sheet (the engine's, which the defaults also send), for a check case that names it. */
  onSheet?: () => void;
} & PreviewMode) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [middleIn, setMiddleIn] = useState(false);
  // The middle filter's angle is the play's own, so a hand turning it redraws
  // the play alone; the page, whose trick names it, hears of it as a
  // transition, put off while the hand moves. As the page's own state, every
  // move redrew the whole page, both charts and every equation: some 200 ms a
  // move against 57 for the back filter (Marcel, 2026-12-04: "hakelt es
  // spürbar beim Ziehen mit der Maus").
  const [middleHere, setMiddleHere] = useState(middleDeg);
  const setMiddle = (deg: number) => {
    setMiddleHere(deg);
    startTransition(() => onMiddleDeg?.(deg));
  };
  const [lastDeg, setLastDeg] = useState(90);
  const [real, setReal] = useState(false);
  // A check case's "Set it up" for the stack: the middle filter in or out and
  // its angle, the back one's, the sheet. The count between is the build's.
  useCheckSetting("polarizer", (setting) => {
    if (preview || !("middle" in setting)) return false;
    setMiddleIn(setting.middle === "in");
    setMiddle(settingNumber(setting, "middle_deg", middleHere));
    setLastDeg(settingNumber(setting, "last_deg", lastDeg));
    setReal(setting.sheet === "polaroid");
    if (setting.sheet === "polaroid") onSheet?.();
    return true;
  });
  const [time, setTime] = useState(0);
  // Only a preview runs a clock, for its auto mode; on the page the reader turns the filters.
  useFrameLoop(preview && !paused, (dt) => setTime((s) => s + dt));
  const shownIn = preview || middleIn;
  const shownMiddle = preview ? halfTurn((180 * time) / PREVIEW_HALF_TURN_S) : middleHere;
  const used = real && !preview ? sheet : IDEAL;
  const angles = shownIn ? [0, shownMiddle, lastDeg] : [0, lastDeg];
  const light = through(angles, used);
  const stages: [number, number, number] = shownIn ? [light[0], light[1], light[2]] : [light[0], light[0], light[1]];
  const turn = (station: Station, deg: number) => (station === "middle" ? setMiddle(deg) : setLastDeg(deg));
  const view = (
    <StackView
      middleIn={shownIn}
      middleDeg={shownMiddle}
      lastDeg={lastDeg}
      light={stages}
      onTurn={preview ? undefined : turn}
    />
  );
  if (preview) return view;

  const out = stages[2];
  // Under two thousandths of the lamp: what a crossed Polaroid pair lets through.
  const status =
    out < 0.002
      ? t("experiments.polarizer.play.status_dark")
      : t("experiments.polarizer.play.status_light", { share: formatNumber(percent(out), 1, locale) });
  return (
    <WidgetCard title={t("experiments.polarizer.play.title")} hint={t("experiments.polarizer.play.hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={`${SIDE.top} space-y-4`}>
          <Switch
            label={t("experiments.polarizer.play.middle")}
            description={t("experiments.polarizer.play.middle_hint")}
            checked={middleIn}
            onCheckedChange={setMiddleIn}
          />
          {middleIn && (
            <SliderField
              label={t("experiments.polarizer.play.middle_deg")}
              unit="°"
              value={middleHere}
              min={0}
              max={180}
              step={1}
              digits={0}
              hint={t("experiments.polarizer.play.middle_deg_hint")}
              onChange={setMiddle}
            />
          )}
          <SliderField
            label={t("experiments.polarizer.play.last_deg")}
            unit="°"
            value={lastDeg}
            min={0}
            max={180}
            step={1}
            digits={0}
            hint={t("experiments.polarizer.play.last_deg_hint")}
            onChange={setLastDeg}
          />
          <Switch
            label={t("experiments.polarizer.play.real")}
            description={t("experiments.polarizer.play.real_hint")}
            checked={real}
            onCheckedChange={setReal}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="space-y-2">
            {view}
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.polarizer.play.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <p className="text-sm font-medium text-primary" role="status">
            {status}
          </p>
          <Figures
            tiles={[
              {
                key: "front",
                label: t("experiments.polarizer.figures.front"),
                value: percent(stages[0]),
                digits: 1,
                unit: "%",
              },
              ...(middleIn
                ? [
                    {
                      key: "middle",
                      label: t("experiments.polarizer.figures.middle"),
                      value: percent(stages[1]),
                      digits: 1,
                      unit: "%",
                    },
                  ]
                : []),
              {
                key: "out",
                label: t("experiments.polarizer.figures.out"),
                value: percent(out),
                digits: out < 0.01 ? 2 : 1,
                unit: "%",
              },
            ]}
          />
        </div>
      </div>
    </WidgetCard>
  );
}
