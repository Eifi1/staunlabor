import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { OxygenRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting, type CheckSetting } from "./check-setting";
import { CHECKS } from "./checks/oxygen";
import { ExhibitFrame } from "./exhibit-frame";
import { CARRIERS, CARRIER_NAMES, carrierOf, type CarrierName } from "./oxygen-carriers";
import { OxygenComputed, OxygenModel, OxygenTrick } from "./oxygen-sections";
import { BloodView, ClimbView, CurveView } from "./oxygen-views";
import { useRunning } from "./play";
import { RunPauseButton } from "./play-controls";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BOHR, figures, type Blood, type OxygenFigures } from "./simulate/oxygen";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** The sliders' ends: the height, the breath, the tissue's pressure and pH, the carrier. */
const HEIGHT = { lowest: 0, highest: 8848 } as const;
const BREATH = { lowest: 1, highest: 6 } as const;
const TISSUE = { lowest: 5, highest: 100 } as const;
const PH = { lowest: 7, highest: 7.4 } as const;
const P50 = { lowest: 2, highest: 70 } as const;
const HILL = { lowest: 1, highest: 4 } as const;
/** A muscle at work, and Everest's summit with the breath West's climbers had there. */
const WORK = { tissue_mmhg: 20, tissue_ph: 7.2 } as const;
const EVEREST = { height_m: 8848, breathing: 40 / 7.5, tissue_mmhg: 20, tissue_ph: 7.4 } as const;
/** How much of its round the blood runs in a second. */
const ROUNDS_A_SECOND = 1 / 16;
/** Pressures nearer than this, mmHg, are the same to the status. */
const SAME = 0.05;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The blood a check case asks for, over the reader's. */
function setupFrom(current: Blood, setting: CheckSetting): Blood {
  const n = (key: keyof Blood) => settingNumber(setting, key, current[key]);
  return {
    height_m: n("height_m"),
    breathing: n("breathing"),
    tissue_mmhg: n("tissue_mmhg"),
    tissue_ph: n("tissue_ph"),
    p50_mmhg: n("p50_mmhg"),
    hill: n("hill"),
    bohr: n("bohr"),
  };
}

/**
 * How blood loads and unloads oxygen (`experiments.oxygen`): haemoglobin on its
 * way between the lung and the tissue, its seats filling and emptying by Hill's
 * curve; the reader climbs, breathes harder, lets the muscle work and changes
 * the carrier. From the browser port (`simulate/oxygen.ts`, held to the engine
 * by `simulate.test.ts`). No route: the start comes with the defaults.
 */
export function OxygenPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = (defaults.data?.oxygen as OxygenRequest | undefined) ?? null;
  const [chosen, setBlood] = useState<Blood | null>(null);
  const blood = chosen ?? start;
  return (
    <ExhibitFrame
      exhibit="oxygen"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.oxygen.at.blood")}</p>
          <p>{t("experiments.oxygen.at.play")}</p>
          <p>{t("experiments.oxygen.at.end")}</p>
        </>
      }
      whatHappens={<OxygenModel />}
      computed={<OxygenComputed />}
      sweetSpot={<OxygenTrick b={blood} />}
    >
      {defaults.isPending || !start || !blood ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <OxygenPlay blood={blood} rest={start} onBlood={setBlood} />
      )}
    </ExhibitFrame>
  );
}

/** The blood on its way round, again and again, for the overview. */
export function OxygenPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.oxygen as OxygenRequest | undefined;
  return start ? <OxygenPlay blood={start} preview paused={paused} /> : <PreviewPending />;
}

type Say = (key: string, o?: Record<string, string>) => string;

/** What the reader is told: what is loaded, what is left, and what was handed over. */
function statusOf(s: Say, shown: OxygenFigures, locale: string): string {
  const n = (v: number, digits: number) => formatNumber(v, digits, locale);
  if (shown.lung_mmhg === 0 || shown.given_share === null) return s("breathless");
  if (shown.given_ml < SAME) return s("level", { p: n(shown.lung_mmhg, 0) });
  const less = shown.rest_at_mmhg === null || shown.tissue_mmhg > shown.rest_at_mmhg + SAME;
  return s(less ? "gives_less" : "gives", {
    lung: n(shown.lung_mmhg, 0),
    loaded: n(100 * shown.loaded, 0),
    tissue: n(shown.tissue_mmhg, 0),
    left: n(100 * shown.left, 0),
    ml: n(shown.given_ml, 0),
    share: n(100 * shown.given_share, 0),
  });
}

type Change = (change: Partial<Blood>) => void;

/** Where one breathes and where the blood gives: four sliders. */
function PlaceSliders({ b, change }: { b: Blood; change: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oxygen.play.${key}`);
  return (
    <>
      <SliderField
        label={p("height")}
        unit="m"
        value={b.height_m}
        min={HEIGHT.lowest}
        max={HEIGHT.highest}
        step={1}
        digits={0}
        marks={[3454, 8848]}
        hint={p("height_hint")}
        onChange={(v) => change({ height_m: clamp(v, HEIGHT.lowest, HEIGHT.highest) })}
      />
      <SliderField
        label={p("breathing")}
        unit="×"
        value={b.breathing}
        min={BREATH.lowest}
        max={BREATH.highest}
        step={0.1}
        digits={1}
        hint={p("breathing_hint")}
        onChange={(v) => change({ breathing: clamp(v, BREATH.lowest, BREATH.highest) })}
      />
      <SliderField
        label={p("tissue")}
        unit="mmHg"
        value={b.tissue_mmhg}
        min={TISSUE.lowest}
        max={TISSUE.highest}
        step={1}
        digits={0}
        marks={[20, 40]}
        hint={p("tissue_hint")}
        onChange={(v) => change({ tissue_mmhg: clamp(v, TISSUE.lowest, TISSUE.highest) })}
      />
      <SliderField
        label={p("ph")}
        unit=""
        value={b.tissue_ph}
        min={PH.lowest}
        max={PH.highest}
        step={0.01}
        digits={2}
        disabled={b.bohr === 0}
        hint={p("ph_hint")}
        onChange={(v) => change({ tissue_ph: clamp(v, PH.lowest, PH.highest) })}
      />
    </>
  );
}

/** The carrier's two sliders. Seats on their own are not shifted by acid here. */
function CarrierSliders({ b, change }: { b: Blood; change: Change }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.oxygen.play.${key}`);
  return (
    <>
      <SliderField
        label={p("p50")}
        unit="mmHg"
        value={b.p50_mmhg}
        min={P50.lowest}
        max={P50.highest}
        step={0.1}
        digits={1}
        marks={[26.6]}
        hint={p("p50_hint")}
        onChange={(v) => change({ p50_mmhg: clamp(v, P50.lowest, P50.highest) })}
      />
      <SliderField
        label={p("hill")}
        unit=""
        value={b.hill}
        min={HILL.lowest}
        max={HILL.highest}
        step={0.1}
        digits={1}
        marks={[2.7]}
        hint={p("hill_hint")}
        onChange={(v) => {
          const hill = clamp(v, HILL.lowest, HILL.highest);
          change({ hill, bohr: hill > 1 ? BOHR : 0 });
        }}
      />
    </>
  );
}

/** The sliders, the status and the figures, beside the views. */
function OxygenControls({ b, change, shown }: { b: Blood; change: Change; shown: OxygenFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const p = (key: string) => t(`experiments.oxygen.play.${key}`);
  const say: Say = (key, o) => t(`experiments.oxygen.play.status.${key}`, o);
  return (
    <>
      <PlaceSliders b={b} change={change} />
      <CarrierSliders b={b} change={change} />
      <p className="text-sm font-medium text-primary" role="status">
        {statusOf(say, shown, locale)}
      </p>
      <Figures
        tiles={[
          { key: "air", label: p("air_tile"), value: shown.air_mmhg, digits: 0, unit: "mmHg" },
          { key: "lung", label: p("lung_tile"), value: shown.lung_mmhg, digits: 1, unit: "mmHg" },
          { key: "loaded", label: p("loaded_tile"), value: 100 * shown.loaded, digits: 1, unit: "%" },
          { key: "left", label: p("left_tile"), value: 100 * shown.left, digits: 1, unit: "%" },
          { key: "given", label: p("given_tile"), value: shown.given_ml, digits: 1, unit: "ml" },
          { key: "lone", label: p("lone_tile"), value: shown.lone_ml, digits: 1, unit: "ml" },
          { key: "rest", label: p("rest_tile"), value: shown.rest_at_mmhg, digits: 1, unit: "mmHg" },
        ]}
      />
    </>
  );
}

function OxygenPlay({
  blood,
  rest,
  onBlood,
  preview = false,
  paused = false,
}: { blood: Blood; rest?: Blood; onBlood?: (next: Blood) => void } & PreviewMode) {
  const { t } = useTranslation();
  const { running, setRunning } = useRunning({ preview, paused });
  const [turned, setTurned] = useState(0);
  const shown = figures(blood);

  useFrameLoop(running, (dt) => setTurned((u) => (u + dt * ROUNDS_A_SECOND) % 1));

  // A check case's "Set it up": its blood, the clock left as it is.
  useCheckSetting("oxygen", (setting) => {
    if (preview || !onBlood) return false;
    onBlood(setupFrom(blood, setting));
    return true;
  });

  const scene = <BloodView b={blood} shown={shown} turned={turned} />;
  if (preview || !onBlood) return scene;

  const p = (key: string) => t(`experiments.oxygen.play.${key}`);
  const change: Change = (next) => onBlood({ ...blood, ...next });
  return (
    <WidgetCard
      title={p("title")}
      hint={p("hint")}
      actions={
        <>
          <RunPauseButton running={running} onRunningChange={setRunning} started={turned > 0} />
          <Button variant="secondary" size="sm" onClick={() => rest && onBlood(rest)}>
            {p("at_rest")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change(WORK)}>
            {p("at_work")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => change(EVEREST)}>
            {p("everest")}
          </Button>
        </>
      }
    >
      <div className={`${SIDE.grid} ${SIDE.cap["3xl"]}`}>
        <div className={SIDE.top}>
          <ToggleGroup
            label={p("carrier")}
            labelPlacement="above"
            size="sm"
            overflow="wrap"
            value={carrierOf(blood) ?? ""}
            onChange={(name: string) => change(CARRIERS[name as CarrierName])}
            options={CARRIER_NAMES.map((name) => ({ value: name as string, label: p(`carriers.${name}`) }))}
          />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-3xl`}>
          <figure className="mx-auto w-full max-w-xl space-y-2">
            {scene}
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <CurveView b={blood} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.oxygen.curve.caption")}
            </figcaption>
          </figure>
          <figure className="mx-auto w-full max-w-xl space-y-1">
            <ClimbView b={blood} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.oxygen.climb.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <OxygenControls b={blood} change={change} shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
