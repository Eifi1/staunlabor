import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { SugarlightRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard, type Tile } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/sugarlight";
import { ExhibitFrame } from "./exhibit-frame";
import { useRunning } from "./play";
import { RestartButton, RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import {
  figures,
  LEAST_CM,
  LIGHTS,
  MOST_CM,
  MOST_G,
  pairNm,
  SUGARS,
  type Light,
  type Sugar,
  type SugarlightFigures,
  type Tube,
} from "./simulate/sugarlight";
import { SIDE } from "./stage";
import { SugarlightComputed, SugarlightModel, SugarlightTrick } from "./sugarlight-sections";
import { TubeView, TurnView } from "./sugarlight-views";
import { useExperimentsDefaults } from "./use-experiments";

/** How fast the first filter turns, ° a second: to the left, so that a right-turning tube's stripes leave the lamp. */
const FILTER_DEG_S = 20;

const SUGAR_KEYS = Object.keys(SUGARS) as Sugar[];
const LIGHT_KEYS: readonly Light[] = ["white", ...(Object.keys(LIGHTS) as Exclude<Light, "white">[])];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const tenth = (v: number) => Math.round(10 * v) / 10;
/** The filter after `dt` more seconds; half a turn on it stands as before. */
const turned = (deg: number, dt: number) => (((deg - FILTER_DEG_S * dt) % 180) + 180) % 180;

/** The tube a check case asks for, over the reader's; its filters stand as they do at the start. */
function tubeFrom(start: Tube, current: Tube, setting: CheckSetting): Tube {
  const sugar = SUGAR_KEYS.find((key) => key === setting.sugar) ?? current.sugar;
  const light = LIGHT_KEYS.find((key) => key === setting.light) ?? current.light;
  return {
    sugar,
    light,
    g_per_100ml: settingNumber(setting, "g_per_100ml", current.g_per_100ml),
    mirror_percent: settingNumber(setting, "mirror_percent", current.mirror_percent),
    cm: settingNumber(setting, "cm", current.cm),
    filter_deg: start.filter_deg,
    eyepiece_deg: start.eyepiece_deg,
  };
}

/**
 * Sugar turns the light (`experiments.sugarlight`): white polarised light through a tube of
 * sugar water, in coloured stripes from the side and in one colour through a second filter.
 * From the browser port (`simulate/sugarlight.ts`, held to the engine by `simulate.test.ts`).
 * No route: the start comes with the defaults.
 */
export function SugarlightPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.sugarlight as SugarlightRequest | undefined) ?? null;
  return (
    <ExhibitFrame
      exhibit="sugarlight"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.sugarlight.at.tube")}</p>
          <p>{t("experiments.sugarlight.at.play")}</p>
          <p>{t("experiments.sugarlight.at.use")}</p>
        </>
      }
      whatHappens={<SugarlightModel />}
      computed={<SugarlightComputed />}
      sweetSpot={<SugarlightTrick tube={start} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <SugarlightPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The filter turning and the stripes moving along, for the overview. */
export function SugarlightPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.sugarlight as SugarlightRequest | undefined;
  return start ? <SugarlightPlay start={start} preview paused={paused} /> : <PreviewPending />;
}

/** Decimals for a turn: whole degrees, and enough of them that a small turn never reads as none. */
function turnDigits(deg: number): number {
  const size = Math.abs(deg);
  if (size === 0 || size >= 10) return 0;
  return size >= 1 ? 1 : size >= 0.1 ? 2 : 3;
}

/** Which sentence the status is: nothing to turn it, both hands alike, or to the right or left. */
function statusKey(tube: Tube, now: SugarlightFigures): string {
  if (tube.g_per_100ml === 0) return "water";
  if (now.red_deg === 0) return "even";
  return `${now.red_deg > 0 ? "right" : "left"}_${tube.light === "white" ? "white" : "line"}`;
}

/** The sugar and the light, above the views. */
function SugarlightChoices({ tube, onTube }: { tube: Tube; onTube: (next: Partial<Tube>) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sugarlight.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("sugar")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={tube.sugar}
        onChange={(sugar: Sugar) => onTube({ sugar, g_per_100ml: Math.min(tube.g_per_100ml, MOST_G[sugar]) })}
        options={SUGAR_KEYS.map((value) => ({ value, label: p(`sugar_${value}`) }))}
      />
      <ToggleGroup
        label={p("light")}
        labelPlacement="above"
        size="sm"
        overflow="wrap"
        value={tube.light}
        onChange={(light: Light) => onTube({ light })}
        options={LIGHT_KEYS.map((value) => ({ value, label: p(`light_${value}`) }))}
      />
    </div>
  );
}

/** The sliders: how much sugar, how long a tube, how many mirror molecules, and both filters. */
function SugarlightSliders({
  tube,
  onTube,
  onFilter,
}: {
  tube: Tube;
  onTube: (next: Partial<Tube>) => void;
  onFilter: (deg: number) => void;
}) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.sugarlight.play.${key}`);
  const slider = (
    key: "g_per_100ml" | "cm" | "mirror_percent" | "filter_deg" | "eyepiece_deg",
    unit: string,
    lo: number,
    hi: number,
    marks: number[],
    set: (v: number) => void = (v) => onTube({ [key]: v }),
  ) => (
    <SliderField
      label={p(key)}
      unit={unit}
      value={tube[key]}
      min={lo}
      max={hi}
      step={1}
      digits={key === "g_per_100ml" ? 1 : 0}
      marks={marks}
      hint={p(`${key}_hint`)}
      onChange={(v) => set(tenth(clamp(v, lo, hi)))}
    />
  );
  return (
    <>
      {slider("g_per_100ml", "g", 0, MOST_G[tube.sugar], [26])}
      {slider("cm", "cm", LEAST_CM, MOST_CM, [20])}
      {slider("mirror_percent", "%", 0, 100, [50])}
      {slider("filter_deg", "°", 0, 180, [90], onFilter)}
      {slider("eyepiece_deg", "°", 0, 180, [90])}
    </>
  );
}

/** What is seen, in words and in figures: red's and blue's in white light, else the one colour's. */
function SugarlightReadout({ tube, now }: { tube: Tube; now: SugarlightFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string, o?: Record<string, string>) => t(`experiments.sugarlight.play.${key}`, o);
  const deg = (v: number) => formatNumber(Math.abs(v), turnDigits(v), locale);
  const [red, blue] = pairNm(tube.light);
  const turn = (key: string, value: number, nm: number): Tile => ({
    key,
    label: p("turn_tile", { nm: formatNumber(nm, 0, locale) }),
    value,
    digits: turnDigits(value),
    unit: "°",
  });
  const stripe = (key: string, value: number | null, nm: number): Tile => ({
    key,
    label: p("stripe_tile", { nm: formatNumber(nm, 0, locale) }),
    value,
    digits: 0,
    unit: "cm",
    note: value === null ? p("no_stripes") : undefined,
  });
  const white = tube.light === "white";
  return (
    <>
      <p className="text-sm font-medium text-primary" role="status">
        {p(`status.${statusKey(tube, now)}`, { red: deg(now.red_deg), blue: deg(now.blue_deg) })}
      </p>
      <Figures
        tiles={[
          turn("red", now.red_deg, red),
          ...(white ? [turn("blue", now.blue_deg, blue)] : []),
          stripe("red_stripe", now.red_stripe_cm, red),
          ...(white ? [stripe("blue_stripe", now.blue_stripe_cm, blue)] : []),
          { key: "through", label: p("through_tile"), value: 100 * now.through, digits: 0, unit: "%" },
        ]}
      />
    </>
  );
}

function SugarlightPlay({ start, preview = false, paused = false }: { start: Tube } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [tube, setTube] = useState(start);
  const now = useMemo(() => figures(tube), [tube]);
  const change = (next: Partial<Tube>) => setTube((current) => ({ ...current, ...next }));

  useFrameLoop(running, (dt) => setTube((current) => ({ ...current, filter_deg: turned(current.filter_deg, dt) })));

  // A check case's "Set it up": its tube, the filters as at the start and standing still.
  useCheckSetting("sugarlight", (setting) => {
    if (preview) return false;
    setRunning(false);
    setTube((current) => tubeFrom(start, current, setting));
    return true;
  });

  const scene = <TubeView tube={tube} />;
  if (preview) return scene;

  const p = (key: string) => t(`experiments.sugarlight.play.${key}`);
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton
            running={running}
            onRunningChange={setRunning}
            started={tube.filter_deg !== start.filter_deg}
          />
          <RestartButton onClick={() => change({ filter_deg: start.filter_deg })} onRunningChange={setRunning} />
          <Button
            size="sm"
            disabled={tube.mirror_percent === 50}
            onClick={() => change({ mirror_percent: 100 - tube.mirror_percent })}
          >
            {p("mirror")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["2xl"]}`}>
        <div className={SIDE.top}>
          <SugarlightChoices tube={tube} onTube={change} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-2xl`}>
          <figure className="space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <TurnView tube={tube} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.sugarlight.chart.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <SugarlightSliders
            tube={tube}
            onTube={change}
            onFilter={(filter_deg) => {
              setRunning(false);
              change({ filter_deg });
            }}
          />
          <SugarlightReadout tube={tube} now={now} />
        </div>
      </div>
    </WidgetCard>
  );
}
