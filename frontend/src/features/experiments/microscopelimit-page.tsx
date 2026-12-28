import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, ToggleGroup, useFrameLoop } from "@eifi1/ui-kit";
import { useLocale } from "@/shared/i18n/index";
import { formatNumber } from "@/shared/lib/format";
import type { MicroscopelimitRequest } from "@/shared/types/experiments";
import { SliderField } from "@/shared/ui/slider-field";
import { Figures, WidgetCard } from "@/shared/ui/widget";
import { BuildPending } from "./build-pending";
import { settingNumber, useCheckSetting } from "./check-setting";
import { CHECKS } from "./checks/microscopelimit";
import { ExhibitFrame } from "./exhibit-frame";
import { MicroscopelimitComputed, MicroscopelimitModel, MicroscopelimitTrick } from "./microscopelimit-sections";
import { LensView, PictureView } from "./microscopelimit-views";
import { useRunning } from "./play";
import { PreviewPending, type PreviewMode, type PreviewProps } from "./preview-mode";
import { BOUNDS, figures, INDEX, type LimitFigures, type Medium, type Setup } from "./simulate/microscopelimit";
import { SIDE } from "./stage";
import { useExperimentsDefaults } from "./use-experiments";

/** A round flu virus, nm across. */
const VIRUS_NM = 120;
/** The preview: the points go to and fro about a middle distance, nm, once in so many seconds. */
const SWAY = { middle_nm: 300, swing_nm: 180, seconds: 8 } as const;

const clamp = (v: number, [low, high]: readonly [number, number]) => Math.min(high, Math.max(low, v));

/**
 * What an ordinary light microscope does not see (`experiments.microscopelimit`): two glowing points under a faultless lens and the picture it makes
 * of them, from the browser port (`simulate/microscopelimit.ts`, held to the engine by `simulate.test.ts`). No route: the start comes
 * with the defaults.
 */
export function MicroscopelimitPage() {
  const { t } = useTranslation();
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.microscopelimit as MicroscopelimitRequest | undefined;
  return (
    <ExhibitFrame
      exhibit="microscopelimit"
      checks={CHECKS}
      atTheExhibit={
        <>
          <p>{t("experiments.microscopelimit.at.stage")}</p>
          <p>{t("experiments.microscopelimit.at.you")}</p>
        </>
      }
      whatHappens={<MicroscopelimitModel />}
      computed={<MicroscopelimitComputed />}
      sweetSpot={<MicroscopelimitTrick start={start ?? null} />}
    >
      {defaults.isPending || !start ? (
        <BuildPending pending={defaults.isPending} error={defaults.error} />
      ) : (
        <LimitPlay start={start} />
      )}
    </ExhibitFrame>
  );
}

/** The two points going apart until they are two in the picture, and together again, for the overview. */
export function MicroscopelimitPreview({ paused }: PreviewProps) {
  const defaults = useExperimentsDefaults();
  const start = defaults.data?.microscopelimit as MicroscopelimitRequest | undefined;
  return start ? <Swaying start={start} preview paused={paused} /> : <PreviewPending />;
}

function Swaying({ start, preview, paused }: { start: Setup } & PreviewMode) {
  const { running } = useRunning({ preview, paused });
  const [clock, setClock] = useState(0);
  useFrameLoop(running, (dt) => setClock((was) => (was + dt) % SWAY.seconds));
  const apart_nm = SWAY.middle_nm + SWAY.swing_nm * Math.sin((2 * Math.PI * clock) / SWAY.seconds);
  const setup = useMemo(() => ({ ...start, apart_nm }), [start, apart_nm]);
  const shown = useMemo(() => figures(setup), [setup]);
  return <PictureView setup={setup} shown={shown} />;
}

/** What is seen; the distances named are the next whole nanometre, so that the line agrees with a distance set to it. */
function Status({ setup, shown }: { setup: Setup; shown: LimitFigures }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const n = (v: number, digits = 0) => formatNumber(v, digits, locale);
  const pct = 100 * shown.dent;
  const values: Record<string, string> = {
    apart: n(setup.apart_nm),
    first: n(Math.ceil(shown.sparrow_nm)),
    two: n(Math.ceil(shown.rayleigh_nm)),
    dent: pct < 0.1 ? `< ${n(0.1, 1)}` : n(pct, 1),
  };
  return (
    <p className="text-sm font-medium text-primary" role="status">
      {t(`experiments.microscopelimit.play.status.${shown.state}`, values)}
    </p>
  );
}

/** A slider's setting: its key, unit, step, digits and marks. */
interface SliderRow {
  key: keyof typeof BOUNDS;
  unit: string;
  step: number;
  digits: number;
  marks: number[];
}

const SLIDERS: SliderRow[] = [
  { key: "apart_nm", unit: "nm", step: 1, digits: 0, marks: [VIRUS_NM] },
  { key: "half_angle_deg", unit: "°", step: 0.5, digits: 1, marks: [67.5] },
  { key: "light_nm", unit: "nm", step: 1, digits: 0, marks: [450, 550, 650] },
];

function Sliders({ setup, onChange }: { setup: Setup; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  return SLIDERS.map(({ key, unit, step, digits, marks }) => (
    <SliderField
      key={key}
      label={t(`experiments.microscopelimit.play.${key}`)}
      unit={unit}
      value={setup[key]}
      min={BOUNDS[key][0]}
      max={BOUNDS[key][1]}
      step={step}
      digits={digits}
      marks={marks}
      hint={t(`experiments.microscopelimit.play.${key}_hint`)}
      onChange={(v) => onChange({ ...setup, [key]: clamp(v, BOUNDS[key]) })}
    />
  ));
}

function Tiles({ shown }: { shown: LimitFigures }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.microscopelimit.play.${key}`);
  // The three limits with a decimal: the line beside the drawing names the next whole nanometre.
  const length = (key: string, value: number, digits = 1) => ({ key, label: p(key), value, digits, unit: "nm" });
  return (
    <Figures
      tiles={[
        { key: "aperture", label: p("aperture"), value: shown.aperture, digits: 2 },
        length("disc", shown.disc_nm, 0),
        length("sparrow", shown.sparrow_nm),
        length("abbe", shown.abbe_nm),
        length("rayleigh", shown.rayleigh_nm),
        { key: "dent", label: p("dent"), value: 100 * shown.dent, digits: 1, unit: "%" },
        { key: "waves", label: p("waves"), value: shown.waves, digits: 2, unit: "λ" },
        { key: "glass", label: p("glass"), value: shown.glass_deg, digits: 1, unit: "°" },
      ]}
    />
  );
}

/** What fills the gap before the lens, and two buttons for the points' distance. */
function Choices({ setup, shown, onChange }: { setup: Setup; shown: LimitFigures; onChange: (next: Setup) => void }) {
  const { t } = useTranslation();
  const p = (key: string) => t(`experiments.microscopelimit.play.${key}`);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <ToggleGroup
        label={p("medium")}
        labelPlacement="above"
        size="sm"
        value={setup.medium}
        onChange={(medium: Medium) => onChange({ ...setup, medium })}
        options={(Object.keys(INDEX) as Medium[]).map((value) => ({ value, label: p(`media.${value}`) }))}
      />
      <Button variant="secondary" size="sm" onClick={() => onChange({ ...setup, apart_nm: VIRUS_NM })}>
        {p("set_virus")}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => onChange({ ...setup, apart_nm: clamp(Math.ceil(shown.rayleigh_nm), BOUNDS.apart_nm) })}
      >
        {p("set_two")}
      </Button>
    </div>
  );
}

function LimitPlay({ start }: { start: Setup }) {
  const { t } = useTranslation();
  const [setup, setSetup] = useState<Setup>(start);
  const shown = useMemo(() => figures(setup), [setup]);
  const p = (key: string) => t(`experiments.microscopelimit.play.${key}`);

  // A check case's "Set it up": its points, lens, light and what fills the gap.
  useCheckSetting("microscopelimit", (setting) => {
    const next = { ...setup };
    for (const { key } of SLIDERS) next[key] = clamp(settingNumber(setting, key, setup[key]), BOUNDS[key]);
    if (typeof setting.medium === "string" && setting.medium in INDEX) next.medium = setting.medium as Medium;
    setSetup(next);
    return true;
  });

  return (
    <WidgetCard title={p("title")} hint={p("hint")}>
      <div className={`${SIDE.grid} ${SIDE.cap.xl}`}>
        <div className={SIDE.top}>
          <Choices setup={setup} shown={shown} onChange={setSetup} />
        </div>
        <div className={`${SIDE.views} mx-auto w-full max-w-xl`}>
          <figure className="space-y-2">
            <PictureView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">{p("caption")}</figcaption>
          </figure>
          <figure className="space-y-1" data-no-dock>
            <LensView setup={setup} shown={shown} />
            <figcaption className="text-center text-caption text-muted">
              {t("experiments.microscopelimit.lens.caption")}
            </figcaption>
          </figure>
        </div>
        <div className={SIDE.column}>
          <Status setup={setup} shown={shown} />
          <Sliders setup={setup} onChange={setSetup} />
          <Tiles shown={shown} />
        </div>
      </div>
    </WidgetCard>
  );
}
